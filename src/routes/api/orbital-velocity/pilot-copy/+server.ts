import { json } from '@sveltejs/kit';
import { audit } from '$lib/server/audit';
import { ovRights } from '$lib/server/games/ovRights';
import { givesCopies, LONGEST_COPY, takeCopy } from '$lib/server/games/sealedCopies';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { rateLimiter } from '$lib/server/rateLimit';

const withinLimit = rateLimiter(5, 60 * 60_000);

/** Takes a copy of a pilot that the player's browser kept. It changes nothing until an admin restores it. */
export const POST = async (event) => {
	if (!givesCopies() || !ovRights(event).play) return notFound(event);
	const { user } = event.locals;
	if (!user || user.anonymous) return json({ message: 'Sign in first.' }, { status: 401 });
	if (!withinLimit(user.id))
		return json({ message: 'That’s a lot of copies. Try again in an hour.' }, { status: 429 });
	if (Number(event.request.headers.get('content-length')) > LONGEST_COPY + 1024)
		return json({ message: 'That copy is too big.' }, { status: 413 });
	const { copy } = await jsonObject(event.request);
	if (typeof copy !== 'string' || copy.length > LONGEST_COPY || !(await takeCopy(user.id, copy)))
		return json({ message: 'That copy is damaged, or it isn’t yours.' }, { status: 400 });
	await audit(event, { action: 'pilot_copy_sent' });
	return json({ sent: true });
};
