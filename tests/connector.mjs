import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

const database = new URL(process.env.CONNECTOR_TEST_DATABASE_URL);
assert.equal(database.hostname, '127.0.0.1');
assert.match(database.pathname, /^\/connector_test_[a-z0-9_]+$/);
const modules = {
	'$env/static/private':
		'export const DATABASE_URL = process.env.CONNECTOR_TEST_DATABASE_URL; export const STEAM = "", BLIZZARD_CLIENT_ID = "", BLIZZARD_CLIENT_SECRET = ""',
	'$env/dynamic/private': 'export const env = { AUTH_SECRET: "connector-test" }',
	'$app/environment': 'export const dev = false; export const building = false;'
};
const vite = await createServer({
	configFile: false,
	envDir: false,
	appType: 'custom',
	cacheDir: path.resolve('node_modules/.vite-connector-test'),
	optimizeDeps: { noDiscovery: true },
	resolve: { alias: { $lib: path.resolve('src/lib') } },
	server: { middlewareMode: true, hmr: false, ws: false, watch: null },
	plugins: [
		{
			name: 'connector-test-env',
			resolveId: (id) => (id in modules ? '\0' + id : undefined),
			load: (id) => modules[id.slice(1)]
		}
	]
});
const load = (file) => vite.ssrLoadModule(`/src/lib/server/${file}.ts`);
const { sql } = await load('db');
const connector = await load('auth/connector');
const { isCrossSiteForm } = await load('crossSite');

const VERIFIER = 'v'.repeat(43);
const CLIENT = 'https://claude.ai/oauth/client';
const asked = {
	response_type: 'code',
	client_id: CLIENT,
	redirect_uri: 'https://claude.ai/api/mcp/auth_callback',
	code_challenge: createHash('sha256').update(VERIFIER).digest('base64url'),
	code_challenge_method: 'S256',
	resource: 'https://clanorb.com/api/mcp',
	state: 'a b&c'
};
const read = (changes = {}) =>
	connector.readConnectRequest(
		new URL(`https://clanorb.com/connect?${new URLSearchParams({ ...asked, ...changes })}`)
	);
const as = ({ access_token }) => connector.connectorUser(`Bearer ${access_token}`);
let admin, player;

const addUser = async (name, flags) => {
	const [{ id, authVersion }] = await sql`
		INSERT INTO users (display_name, flags) VALUES (${name}, ${sql.json(flags)})
		RETURNING id, auth_version AS "authVersion"`;
	return { id, authVersion };
};
const connect = async (user) =>
	connector.tradeCode(await connector.createConnectCode(user, read()), CLIENT, VERIFIER);

before(async () => {
	await (await load('migrate')).runMigrations();
	admin = await addUser('Admin', { OV_ADMIN: true });
	player = await addUser('Player', { OV_ACCESS: true, OV_TESTER: true });
});
after(async () => {
	await sql.end();
	await vite.close();
});

test('only Claude can ask, and only to be answered at its own address', () => {
	assert.equal(read().clientId, CLIENT);
	for (const change of [
		{ client_id: 'https://claude.ai.example.com/x' },
		{ client_id: 'http://claude.ai/x' },
		{ client_id: 'claude' },
		{ redirect_uri: 'https://claude.ai/api/mcp/auth_callback/' },
		{ redirect_uri: 'https://example.com/' },
		{ response_type: 'token' },
		{ code_challenge_method: 'plain' },
		{ code_challenge: 'short' },
		{ resource: 'https://example.com/api/mcp' }
	])
		assert.equal(read(change), null, JSON.stringify(change));
	const back = new URL(connector.connectAnswer(read(), { code: 'x' }));
	assert.equal(back.origin + back.pathname, asked.redirect_uri);
	assert.deepEqual(Object.fromEntries(back.searchParams), { code: 'x', state: asked.state });
});

test('a code works once, for whoever asked for it, and not after a minute', async () => {
	const code = await connector.createConnectCode(admin, read());
	const [first, second] = await Promise.all([
		connector.tradeCode(code, CLIENT, VERIFIER),
		connector.tradeCode(code, CLIENT, VERIFIER)
	]);
	assert.equal([first, second].filter(Boolean).length, 1);
	assert.equal((await as(first ?? second)).displayName, 'Admin');

	for (const [client, verifier] of [
		[CLIENT, 'w'.repeat(43)],
		['https://claude.ai/other', VERIFIER]
	])
		assert.equal(
			await connector.tradeCode(await connector.createConnectCode(admin, read()), client, verifier),
			null
		);
	const late = await connector.createConnectCode(admin, read());
	await sql`UPDATE connector_grants SET expires_at = now() WHERE kind = 'code'`;
	assert.equal(await connector.tradeCode(late, CLIENT, VERIFIER), null);
});

test('each kind of token only does its own job, and a refresh token works once', async () => {
	const tokens = await connect(admin);
	assert.equal(await as({ access_token: tokens.refresh_token }), null);
	assert.equal(await connector.tradeRefresh(tokens.access_token, CLIENT), null);
	assert.equal(await connector.connectorUser(null), null);
	assert.equal(await as({ access_token: 'x'.repeat(27) }), null);
	const next = await connector.tradeRefresh(tokens.refresh_token, CLIENT);
	assert.equal((await as(next)).displayName, 'Admin');
	assert.equal(await connector.tradeRefresh(tokens.refresh_token, CLIENT), null);
	const [{ stored }] = await sql`
		SELECT count(*)::int AS stored FROM connector_grants
		WHERE id IN ${sql([next.access_token, next.refresh_token])}`;
	assert.equal(stored, 0);
});

test('nobody but an admin gets in, and losing the right or changing a password ends it', async () => {
	assert.equal(await connect(player), null);
	const tokens = await connect(admin);
	await sql`UPDATE users SET flags = '{}' WHERE id = ${admin.id}`;
	assert.equal(await as(tokens), null);
	await sql`UPDATE users SET flags = '{"OV_ADMIN": true}' WHERE id = ${admin.id}`;
	assert.equal((await as(tokens)).displayName, 'Admin');
	await sql`UPDATE users SET password_hash = 'changed' WHERE id = ${admin.id}`;
	assert.equal(await as(tokens), null);
	assert.equal(await connector.tradeRefresh(tokens.refresh_token, CLIENT), null);
});

test('forms from other sites are refused, except where Claude sends its codes', () => {
	const sent = (address, origin, type = 'application/x-www-form-urlencoded', method = 'POST') => {
		const url = new URL(address, 'https://clanorb.com');
		const headers = { 'content-type': type, ...(origin && { origin }) };
		return isCrossSiteForm(new Request(url, { method, headers }), url);
	};
	assert.equal(sent('/login', 'https://clanorb.com'), false);
	for (const type of [
		undefined,
		'multipart/form-data; boundary=x',
		'text/plain',
		'Application/X-SvelteKit-FormData'
	])
		assert.equal(sent('/login', 'https://example.com', type), true);
	assert.equal(sent('/login', null), true);
	assert.equal(sent('/connect', 'null'), true);
	assert.equal(sent('/api/x', 'https://example.com', 'application/json'), false);
	assert.equal(sent('/api/connect/token', null), false);
	assert.equal(sent('/api/connect/token/', null), true);
});
