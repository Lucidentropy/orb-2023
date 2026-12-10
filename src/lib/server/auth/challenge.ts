import { redirect, type Cookies, type RequestEvent } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { audit } from '$lib/server/audit';
import { clientMeta } from '$lib/server/auth/guards';
import { createSession, setSessionCookie } from '$lib/server/auth/session';
import { readSignedData, signData } from '$lib/server/auth/signing';
import { getUserById } from '$lib/server/auth/users';

const CHALLENGE_COOKIE = 'orb_2fa';
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

export type SignInMethod = 'password' | 'discord' | 'battlenet' | 'steam' | 'reset';

interface Challenge {
	sub: string;
	next: string;
	exp: number;
	method?: SignInMethod;
}

/** Signs the user in, or first sends them to the code page when two-step authentication is on. Always redirects. */
export async function completeSignIn(
	event: Pick<RequestEvent, 'cookies' | 'getClientAddress' | 'request' | 'locals'>,
	userId: string,
	next: string,
	method: SignInMethod
): Promise<never> {
	const user = await getUserById(userId);
	const who = user ? { id: user.id, displayName: user.displayName } : null;
	if (user?.disabled) {
		await audit(event, { action: 'sign_in_failed', actor: who, details: { method, reason: 'disabled' } });
		redirect(303, '/login?error=account_disabled');
	}
	if (user?.twoFactor) {
		const exp = Date.now() + CHALLENGE_TTL_MS;
		event.cookies.set(CHALLENGE_COOKIE, signData({ sub: userId, next, exp, method } satisfies Challenge), {
			path: '/',
			httpOnly: true,
			secure: !dev,
			sameSite: 'lax',
			maxAge: CHALLENGE_TTL_MS / 1000
		});
		redirect(303, '/login/two-step');
	}
	const { token, session } = await createSession(userId, clientMeta(event));
	setSessionCookie(event.cookies, token, session.expiresAt);
	await audit(event, { action: 'sign_in', actor: who, details: { method } });
	redirect(303, next);
}

/** The sign-in waiting on a code, or null when there's none or it has expired. */
export function readChallenge(cookies: Cookies): Challenge | null {
	const value = cookies.get(CHALLENGE_COOKIE);
	const challenge = value ? readSignedData<Challenge>(value) : null;
	return challenge && challenge.exp > Date.now() ? challenge : null;
}

export function clearChallenge(cookies: Cookies): void {
	cookies.delete(CHALLENGE_COOKIE, { path: '/' });
}
