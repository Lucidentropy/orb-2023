import { json } from '@sveltejs/kit';
import { ISSUE_STATUSES, readIssueReport } from '$lib/data/orbitalVelocity/issueReports';
import { ovRights } from '$lib/server/games/ovRights';
import { addReport, listReports, setReportStatus } from '$lib/server/games/reports';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { rateLimiter } from '$lib/server/rateLimit';

const GAME = 'orbital-velocity';
const withinLimit = rateLimiter(20, 60 * 60_000);

const isStatus = (value: unknown): value is (typeof ISSUE_STATUSES)[number] =>
	ISSUE_STATUSES.includes(value as (typeof ISSUE_STATUSES)[number]);

/** Lists reports for admins, open ones unless `?status=` names another or `all`. */
export const GET = async (event) => {
	if (!ovRights(event).admin) return notFound(event);
	const asked = event.url.searchParams.get('status') ?? 'open';
	if (asked !== 'all' && !isStatus(asked))
		return json({ message: 'Unknown status.' }, { status: 400 });
	const limit = Math.min(500, Math.max(1, Number(event.url.searchParams.get('limit')) || 100));
	return json(await listReports(GAME, asked === 'all' ? null : asked, limit));
};

/** Takes a report from a tester. */
export const POST = async (event) => {
	if (!ovRights(event).test) return notFound(event);
	const { user } = event.locals;
	const key = user?.id ?? event.getClientAddress();
	if (!withinLimit(key)) return json({ message: 'Too many reports for now.' }, { status: 429 });
	const body = await jsonObject(event.request);
	const report = readIssueReport(body);
	if (!report) return json({ message: 'That report is missing something.' }, { status: 400 });
	const id = await addReport(
		GAME,
		{ id: user?.id ?? null, name: user?.displayName ?? 'Guest' },
		report,
		body.mayMessage === true
	);
	return json({ id });
};

/** Marks a report fixed, or anything else in `ISSUE_STATUSES`, for admins. */
export const PATCH = async (event) => {
	if (!ovRights(event).admin) return notFound(event);
	const { id, status } = await jsonObject(event.request);
	if (!Number.isSafeInteger(id) || !isStatus(status))
		return json({ message: 'Needs an id and a known status.' }, { status: 400 });
	const changed = await setReportStatus(GAME, id as number, status);
	return changed ? json({ id, status }) : json({ message: 'No such report.' }, { status: 404 });
};
