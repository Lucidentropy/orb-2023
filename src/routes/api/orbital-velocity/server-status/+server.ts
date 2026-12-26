import { json } from '@sveltejs/kit';
import { ovRights } from '$lib/server/games/ovRights';
import { serverStatus } from '$lib/server/games/ovStatus';
import { changeWorld } from '$lib/server/games/ovWorldAdmin';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';

const answer = async () => json(await serverStatus(), { headers: { 'cache-control': 'no-store' } });

export const GET = async (event) => (ovRights(event).admin ? answer() : notFound(event));

/** Changes something that everyone shares, as in `WorldChange`, and answers with how things are now. */
export const POST = async (event) => {
	if (!ovRights(event).admin) return notFound(event);
	const problem = await changeWorld(await jsonObject(event.request), event.locals.user?.id ?? null);
	return problem ? json({ message: problem }, { status: 400 }) : answer();
};
