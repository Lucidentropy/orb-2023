import { redirect, type Cookies, type RequestEvent } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { sql } from '$lib/server/db';
import { audit } from '$lib/server/audit';
import { clientMeta, safeRedirectPath } from './guards';
import { createSession, generateToken, hashToken, setSessionCookie } from './session';
import { readSignedData, signData } from './signing';
import type { User } from '$lib/types/auth';
import { UUID } from '$lib/server/inputs';

const COOKIE = 'orb_2fa';
const METHODS = ['password', 'discord', 'battlenet', 'steam', 'reset'] as const;
type SignInMethod = (typeof METHODS)[number];
interface Challenge {
	aud: 'two-step';
	sub: string;
	version: number;
	nonce: string;
	next: string;
	exp: number;
	method: SignInMethod;
}

export async function completeSignIn(
	event: RequestEvent,
	user: User,
	next: string,
	method: SignInMethod
): Promise<never> {
	const result = await sql.begin(async (tx) => {
		const [current] =
			await tx`SELECT id FROM users WHERE id = ${user.id} AND auth_version = ${user.authVersion}
			AND disabled_at IS NULL FOR UPDATE`;
		if (!current) return null;
		if (!user.twoFactor) return createSession(user.id, clientMeta(event), tx);
		const challenge: Challenge = {
			aud: 'two-step',
			sub: user.id,
			version: user.authVersion,
			nonce: generateToken(),
			next: safeRedirectPath(next),
			exp: Date.now() + 300000,
			method
		};
		await tx`INSERT INTO auth_flows (id, purpose, expires_at) VALUES (${hashToken(challenge.nonce)}, 'two-step', ${new Date(challenge.exp)})`;
		return { challenge };
	});
	if (!result) {
		await audit(event, {
			action: 'sign_in_failed',
			actor: user,
			details: { method, reason: 'account_changed' }
		});
		redirect(303, '/login?error=account_disabled');
	}
	if ('challenge' in result) {
		event.cookies.set(COOKIE, signData(result.challenge), {
			path: '/',
			httpOnly: true,
			secure: !dev,
			sameSite: 'lax',
			maxAge: 300
		});
		redirect(303, '/login/two-step');
	}
	setSessionCookie(event.cookies, result.token, result.session.expiresAt);
	await audit(event, { action: 'sign_in', actor: user, details: { method } });
	redirect(303, safeRedirectPath(next));
}

export function readChallenge(cookies: Cookies): Challenge | null {
	const c = readSignedData<Challenge>(cookies.get(COOKIE) ?? '');
	return c?.aud === 'two-step' &&
		UUID.test(c.sub) &&
		Number.isSafeInteger(c.version) &&
		typeof c.nonce === 'string' &&
		typeof c.next === 'string' &&
		safeRedirectPath(c.next) === c.next &&
		METHODS.includes(c.method) &&
		Number.isSafeInteger(c.exp) &&
		c.exp > Date.now()
		? c
		: null;
}

export function clearChallenge(cookies: Cookies): void {
	cookies.delete(COOKIE, { path: '/' });
}
