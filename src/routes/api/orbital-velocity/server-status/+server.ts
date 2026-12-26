import { json } from '@sveltejs/kit';
import { ovRights } from '$lib/server/games/ovRights';
import { serverStatus } from '$lib/server/games/ovStatus';
import { notFound } from '$lib/server/notFound';

export const GET = async (event) => {
	if (!ovRights(event).admin) return notFound(event);
	return json(await serverStatus(), { headers: { 'cache-control': 'no-store' } });
};
