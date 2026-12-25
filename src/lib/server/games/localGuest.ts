import type { Cookies } from '@sveltejs/kit';
import { UUID } from '$lib/server/inputs';

const COOKIE = 'orb_local_guest';

export interface LocalGuest {
	id: string;
	displayName: string;
}

const guestOf = (id: string): LocalGuest => ({
	id,
	displayName: `Guest${(parseInt(id.slice(0, 8), 16) % 9000) + 1000}`
});

/** The dev machine's signed-out player, if this browser has been one. They have no account in the database. */
export function readLocalGuest(cookies: Cookies): LocalGuest | null {
	const id = cookies.get(COOKIE);
	return id && UUID.test(id) ? guestOf(id) : null;
}

/** Like readLocalGuest, making one if needed. A cookie keeps their ID, so reconnecting finds their place again. */
export function ensureLocalGuest(cookies: Cookies): LocalGuest {
	const known = readLocalGuest(cookies);
	if (known) return known;
	const id = crypto.randomUUID();
	cookies.set(COOKIE, id, { path: '/', httpOnly: true, sameSite: 'lax', secure: false });
	return guestOf(id);
}
