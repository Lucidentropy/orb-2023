import { json } from '@sveltejs/kit';
import { isEditKind } from '$lib/data/orbitalVelocity/gameEdits';
import { editHistory, isOpen, saveEdit } from '$lib/server/games/ovEdits';
import { ovRights } from '$lib/server/games/ovRights';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { rateLimiter } from '$lib/server/rateLimit';

const withinLimit = rateLimiter(120, 60_000);

/** The latest changes to a record: `?kind=ship&id=scout`. */
export const GET = async (event) => {
	const { create, admin } = ovRights(event);
	const kind = event.url.searchParams.get('kind');
	const id = event.url.searchParams.get('id') ?? '';
	if (!create || !isEditKind(kind) || (!admin && !isOpen(kind, id))) return notFound(event);
	return json(await editHistory(kind, id), { headers: { 'cache-control': 'no-store' } });
};

/** Changes one field of the game's data for everyone, or puts back the game's own value for null. */
export const PUT = async (event) => {
	const { create, admin } = ovRights(event);
	if (!create) return notFound(event);
	const user = event.locals.user;
	if (!withinLimit(user?.id ?? 'local'))
		return json({ message: 'Too many changes.' }, { status: 429 });
	const { kind, id, field, value } = await jsonObject(event.request);
	const saved = await saveEdit({ kind, id, field, value }, user?.id ?? null, admin);
	return saved ? json(saved) : json({ message: 'That change is not allowed.' }, { status: 400 });
};
