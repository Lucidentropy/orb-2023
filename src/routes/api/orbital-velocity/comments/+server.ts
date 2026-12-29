import { json } from '@sveltejs/kit';
import { COMMENTS, readCommentText } from '$lib/data/orbitalVelocity/comments';
import {
	addComment,
	changeComment,
	latestComments,
	maySeePage,
	pageComments
} from '$lib/server/games/ovComments';
import { freshEdits } from '$lib/server/games/ovEdits';
import { ovRights } from '$lib/server/games/ovRights';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { rateLimiter } from '$lib/server/rateLimit';

const mayPost = rateLimiter(COMMENTS.aMinute, 60_000);
const mayChange = rateLimiter(60, 60_000);
const isId = (value: unknown): value is string =>
	typeof value === 'string' && /^\d{1,18}$/.test(value);

/** The comments under a page: `?page=ships:scout`, and `&before=` an ID for older ones. Without a page, the latest of all, for admins. */
export const GET = async (event) => {
	const { play, admin } = ovRights(event);
	const { searchParams } = event.url;
	const page = searchParams.get('page');
	const before = searchParams.get('before');
	const user = event.locals.user?.id ?? null;
	const headers = { 'cache-control': 'no-store' };
	if (page === null) return admin ? json(await latestComments(user), { headers }) : notFound(event);
	if (!play || (before !== null && !isId(before))) return notFound(event);
	await freshEdits();
	if (!maySeePage(page, admin)) return notFound(event);
	return json(await pageComments(page, user, before), { headers });
};

/** Posts a comment under a page, by whoever is signed in. */
export const POST = async (event) => {
	const { play, admin } = ovRights(event);
	if (!play) return notFound(event);
	const { user } = event.locals;
	if (!user) return json({ message: 'You need to sign in to comment.' }, { status: 401 });
	const { page, text: given, spoiler } = await jsonObject(event.request);
	await freshEdits();
	if (typeof page !== 'string' || !maySeePage(page, admin)) return notFound(event);
	const text = readCommentText(given);
	if (!text)
		return json(
			{ message: `A comment needs 1 to ${COMMENTS.length} characters.` },
			{ status: 400 }
		);
	if (!mayPost(user.id))
		return json(
			{ message: 'That’s a lot of comments at once. Try again in a minute.' },
			{ status: 429 }
		);
	await addComment(page, user.id, text, spoiler === true);
	return new Response(null, { status: 204 });
};

/** Removes a comment, brings it back or marks it as a spoiler. */
export const PATCH = async (event) => {
	const { play, admin } = ovRights(event);
	if (!play) return notFound(event);
	const user = event.locals.user?.id ?? null;
	const { id, removed, spoiler } = await jsonObject(event.request);
	const change =
		typeof removed === 'boolean' ? { removed } : typeof spoiler === 'boolean' ? { spoiler } : null;
	if (!isId(id) || !change)
		return json({ message: 'Needs an ID and what to change.' }, { status: 400 });
	if (!mayChange(user ?? 'local')) return json({ message: 'Too many changes.' }, { status: 429 });
	if (!(await changeComment(id, change, user, admin))) return notFound(event);
	return new Response(null, { status: 204 });
};
