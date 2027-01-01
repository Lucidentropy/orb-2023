import { json } from '@sveltejs/kit';
import { markUsersSeen, newUserCount } from '$lib/server/auth/users';
import { ovRights } from '$lib/server/games/ovRights';
import { notFound } from '$lib/server/notFound';

/** How many people signed up since the owner last opened the Users window. */
export const GET = async (event) => {
	if (!ovRights(event).accounts) return notFound(event);
	return json(await newUserCount(), { headers: { 'cache-control': 'no-store' } });
};

/** Starts the count over. Someone only looking, without being signed in as the owner, leaves it alone. */
export const PUT = async (event) => {
	if (!ovRights(event).accounts) return notFound(event);
	if (event.locals.user?.role === 'owner') await markUsersSeen();
	return json(await newUserCount());
};
