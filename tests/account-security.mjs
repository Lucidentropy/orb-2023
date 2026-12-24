import assert from 'node:assert/strict';
import { randomBytes, createHmac } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createServer } from 'vite';

const url = new URL(process.env.ACCOUNT_TEST_DATABASE_URL);
assert.equal(url.hostname, '127.0.0.1');
assert.match(url.pathname, /^\/account_test_[a-z0-9_]+$/);
const settings = { AUTH_SECRET: randomBytes(32).toString('hex') };
const modules = {
	'$env/static/private':
		'export const DATABASE_URL = process.env.ACCOUNT_TEST_DATABASE_URL; export const STEAM = "", BLIZZARD_CLIENT_ID = "", BLIZZARD_CLIENT_SECRET = ""',
	'$env/dynamic/private': 'export const env = ' + JSON.stringify(settings),
	'$app/environment': 'export const dev = false; export const building = false;'
};
const vite = await createServer({
	configFile: false,
	envDir: false,
	appType: 'custom',
	resolve: { alias: { $lib: path.resolve('src/lib') } },
	server: { middlewareMode: true, hmr: false, watch: null },
	plugins: [
		{
			name: 'isolated-account-test-env',
			resolveId(id) {
				if (id in modules) return '\0' + id;
			},
			load(id) {
				return modules[id.slice(1)];
			}
		}
	]
});
const load = (p) => vite.ssrLoadModule('/src/' + p + '.ts');
const { sql } = await load('lib/server/db');
const meta = { ip: null, userAgent: 'account regression test' };
function event(locals = { user: null, session: null }) {
	return {
		locals,
		cookies: new Map(),
		url: new URL('https://example.invalid/'),
		request: new Request('https://example.invalid/'),
		getClientAddress: () => '127.0.0.1'
	};
}
async function redirectTo(fn, location) {
	await assert.rejects(fn, (e) => e.status === 303 && e.location === location);
}
try {
	assert.equal(
		(await sql`SELECT tablename FROM pg_tables WHERE schemaname = current_schema()`).length,
		0
	);
	await sql`CREATE TABLE schema_migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())`;
	for (const file of (await readdir('migrations')).filter((f) => /^00\d_/.test(f)).sort()) {
		await sql.unsafe(await readFile('migrations/' + file, 'utf8'));
		await sql`INSERT INTO schema_migrations(name) VALUES (${file})`;
	}
	const oldSeed = 'JBSWY3DPEHPK3PXP';
	await sql`INSERT INTO users(display_name, totp_secret) VALUES ('Legacy One', ${oldSeed}), ('Legacy-One', NULL), ('...', NULL)`;
	await (await load('lib/server/migrate')).runMigrations();
	const legacy = await sql`SELECT id, handle, totp_secret FROM users`;
	assert.equal(new Set(legacy.map((r) => r.handle)).size, 3);
	assert(legacy.every((r) => r.handle.length));
	const seeded = legacy.find((r) => r.totp_secret);
	assert.match(seeded.totp_secret, /^v1\./);
	const seeds = await load('lib/server/auth/totpSeed');
	assert.equal(seeds.openSeed(seeded.totp_secret, seeded.id), oldSeed);
	console.log('PASS legacy migration, unique handles and encrypted authenticator seeds');

	const users = await load('lib/server/auth/users');
	const sessions = await load('lib/server/auth/session');
	const tokens = await load('lib/server/auth/tokens');
	const passwords = await load('lib/server/auth/password');
	const timingHash = await passwords.hashPassword('timing-comparison-fixture');
	assert.equal(
		await passwords.verifyLoginPassword(null, 'timing-comparison-fixture', async () => timingHash),
		false
	);
	const form = await load('routes/login/+page.server');
	const email = 'fixture@example.invalid';
	const user = await users.createUser({ displayName: 'Fixture User', email });
	const login = event();
	login.request = new Request(login.url, {
		method: 'POST',
		body: new URLSearchParams({ email, password: 'fixture-input' })
	});
	assert.equal((await form.actions.default(login)).status, 400);
	assert.equal(login.cookies.size, 0);
	const stale = await tokens.createEmailToken(user.id, 'reset', email);
	const active = await sessions.createSession(user.id, meta);
	await users.setUnconfirmedEmail(user.id, 'changed@example.invalid');
	assert.equal(await tokens.resetPassword(stale, 'fixture-password'), null);
	assert(await sessions.validateSessionToken(active.token));
	const [a, b] = await Promise.all(
		[1, 2].map(() => tokens.createEmailToken(user.id, 'reset', 'changed@example.invalid'))
	);
	const valid = (await tokens.peekEmailToken(a, 'reset')) ? a : b;
	assert.equal((await sql`SELECT id FROM email_tokens WHERE user_id = ${user.id}`).length, 1);
	const attempts = await Promise.all(
		[1, 2].map(() => tokens.resetPassword(valid, 'fixture-password'))
	);
	assert.equal(attempts.filter(Boolean).length, 1);
	assert.equal(await sessions.validateSessionToken(active.token), null);
	const account = await users.getUserById(user.id);
	assert(await passwords.verifyPassword(account.passwordHash, 'fixture-password'));
	const successful = event();
	successful.request = new Request(successful.url, {
		method: 'POST',
		body: new URLSearchParams({ email: account.email, password: 'fixture-password' })
	});
	await redirectTo(() => form.actions.default(successful), '/');
	assert(await sessions.validateSessionToken(successful.cookies.get(sessions.SESSION_COOKIE)));
	console.log(
		'PASS password-only authorization, stale mailbox, concurrent issuance and reset, session invalidation'
	);

	const provider = await load('lib/server/auth/providerFlow');
	const guest = await users.createGuestUser();
	const old = await sessions.createSession(guest.id, meta);
	const linking = event({ user: guest, session: old.session });
	const state = await provider.startProvider(linking, 'steam');
	linking.url.searchParams.set('state', state);
	const copied = new Map(linking.cookies);
	await provider.consumeProvider(linking, 'steam');
	linking.cookies = copied;
	await redirectTo(
		() => provider.consumeProvider(linking, 'steam'),
		'/?notice=steam_failed#account'
	);
	const identity = { id: 'fixture', username: 'Fixture', name: 'Guest Upgrade' };
	await redirectTo(
		() => provider.finishProvider(linking, 'steam', identity, '/', '/failed'),
		'/?notice=steam_linked#account'
	);
	assert.equal(await sessions.validateSessionToken(old.token), null);
	const upgraded = await sessions.validateSessionToken(
		linking.cookies.get(sessions.SESSION_COOKIE)
	);
	assert.equal(upgraded.user.id, guest.id);
	assert.equal(upgraded.user.anonymous, false);
	const relink = event(upgraded);
	await redirectTo(
		() =>
			provider.finishProvider(relink, 'steam', { ...identity, id: 'replacement' }, '/', '/failed'),
		'/?notice=steam_linked#account'
	);
	assert.equal(
		(await sql`SELECT provider_user_id FROM oauth_accounts WHERE user_id = ${guest.id}`)[0]
			.provider_user_id,
		'replacement'
	);
	console.log('PASS single-use provider flow, atomic guest rotation and provider replacement');

	const factors = await load('lib/server/auth/twoFactor');
	const { secret } = await factors.startTwoFactorSetup(user.id, 'fixture');
	const bits = [...secret]
		.map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0'))
		.join('');
	const bytes = Buffer.from(bits.match(/.{8}/g).map((s) => parseInt(s, 2)));
	const counter = Buffer.alloc(8);
	counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
	const digest = createHmac('sha1', bytes).update(counter).digest();
	const code = String((digest.readUInt32BE(digest.at(-1) & 15) & 0x7fffffff) % 1000000).padStart(
		6,
		'0'
	);
	const codes = await factors.confirmTwoFactorSetup(user.id, code);
	assert.equal(codes.length, 10);
	assert.equal(await factors.confirmTwoFactorSetup(user.id, code), null);
	const challenge = await load('lib/server/auth/challenge');
	const step = await load('routes/login/two-step/+page.server');
	const pending = event();
	const enrolled = await users.getUserById(user.id);
	await redirectTo(
		() => challenge.completeSignIn(pending, enrolled, '/', 'password'),
		'/login/two-step'
	);
	const waiting = new Map(pending.cookies);
	pending.request = new Request(pending.url, {
		method: 'POST',
		body: new URLSearchParams({ code: codes[0] })
	});
	await redirectTo(() => step.actions.default(pending), '/?notice=recovery_used#account');
	pending.cookies = waiting;
	pending.request = new Request(pending.url, {
		method: 'POST',
		body: new URLSearchParams({ code: codes[1] })
	});
	assert.equal((await step.actions.default(pending)).status, 400);
	assert.equal(await factors.recoveryCodesLeft(user.id), 9);
	await redirectTo(
		() => challenge.completeSignIn(pending, enrolled, '/', 'password'),
		'/login/two-step'
	);
	await users.changePassword(
		user.id,
		enrolled.passwordHash,
		await passwords.hashPassword('another-fixture-password'),
		''
	);
	pending.request = new Request(pending.url, {
		method: 'POST',
		body: new URLSearchParams({ code: codes[1] })
	});
	assert.equal((await step.actions.default(pending)).status, 400);
	assert.equal(await factors.recoveryCodesLeft(user.id), 9);
	console.log(
		'PASS enrollment, single-use challenge, reset invalidation and recovery-code preservation'
	);

	const profiles = await load('lib/server/members/profiles');
	await profiles.saveProfileSettings(user.id, {
		visibility: 'private',
		games: [],
		tribesName: 'Fixture',
		gtaCrew: null
	});
	await assert.rejects(
		() => profiles.saveProfileSettings(user.id, { games: [] }),
		(e) => e.status === 400
	);
	assert.equal((await profiles.getProfileSettings(user.id)).visibility, 'private');
	assert(!(await profiles.listMembers(null, 1)).some((p) => p.handle === account.handle));
	assert((await profiles.listMembers(account, 1)).some((p) => p.handle === account.handle));
	const admin = await load('lib/server/admin/userDetail');
	assert.equal((await admin.getAdminUserDetail(user.id)).handle, account.handle);
	assert.equal(
		(
			await admin.adminUpdateAccount(user.id, undefined, {
				displayName: 'Renamed',
				email: account.email
			})
		).after.displayName,
		'Renamed'
	);
	const { analyticsPath } = await load('lib/analyticsPath');
	assert.equal(analyticsPath('/reset-password/inert-marker'), null);
	assert.equal(analyticsPath('/verify-email?token=inert-marker'), null);
	assert.equal(analyticsPath('/members?q=inert-marker'), '/members');
	console.log('PASS profile privacy, directory filtering, admin updates and analytics redaction');

	const { handle } = await load('hooks.server');
	const adminSession = await sessions.createSession(guest.id, meta);
	const protectedEvent = event();
	protectedEvent.route = { id: '/api/admin/analytics/live' };
	protectedEvent.params = {};
	protectedEvent.fetch = async () => new Response('Not found', { status: 404 });
	const guarded = () =>
		handle({ event: protectedEvent, resolve: async () => new Response('allowed') });
	assert.equal((await guarded()).status, 404);
	protectedEvent.cookies.set(sessions.SESSION_COOKIE, adminSession.token);
	for (const role of ['guest', 'member', 'officer', 'admin', 'owner']) {
		await sql`UPDATE users SET role = ${role} WHERE id = ${guest.id}`;
		for (const route of ['/admin/dashboard/users', '/api/admin/cache/tree', '/styleguide']) {
			protectedEvent.route.id = route;
			if (role === 'admin' || role === 'owner') assert.equal((await guarded()).status, 200);
			else assert.equal((await guarded()).status, 404, `${role} at ${route}`);
		}
	}
	const change = await load('routes/api/account/+server');
	const sensitive = event({
		user: upgraded.user,
		session: { ...adminSession.session, createdAt: new Date(0) }
	});
	sensitive.setHeaders = () => {};
	sensitive.request = new Request(sensitive.url, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ action: 'twoFactorStart' })
	});
	assert.equal((await change.POST(sensitive)).status, 403);
	const switched = event(upgraded);
	const state2 = await provider.startProvider(switched, 'discord');
	switched.url.searchParams.set('state', state2);
	switched.locals = { user: null, session: null };
	await redirectTo(
		() => provider.consumeProvider(switched, 'discord'),
		'/login?error=discord_failed'
	);
	console.log(
		'PASS matched-route admin roles, stale-session security changes and switched provider sessions'
	);
	const { safeRedirectPath } = await load('lib/server/auth/guards');
	assert.equal(safeRedirectPath('https://example.invalid'), '/');
	assert.equal(safeRedirectPath('/members?page=2'), '/members?page=2');
	const game = await load('lib/server/auth/gameTokens');
	const minted = game.mintGameToken({
		sub: user.id,
		name: user.displayName,
		game: 'fixture',
		guest: false,
		rights: []
	});
	assert(game.verifyGameToken(minted.token, 'fixture'));
	assert.equal(game.verifyGameToken(minted.token, 'another-game'), null);
	assert.equal(game.verifyGameToken(minted.token + '.extra', 'fixture'), null);
	assert.equal(challenge.readChallenge(new Map([['orb_2fa', minted.token]])), null);
	console.log('PASS return destinations, token purpose and framing');
} finally {
	await sql.end();
	await vite.close();
}
