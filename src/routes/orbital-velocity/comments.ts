import type { CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
import type { CodexComment, CodexCommentList } from '$lib/types/ovComments';

const PATH = '/api/orbital-velocity/comments';

async function ask(query: Record<string, string>): Promise<Response> {
	const res = await fetch(`${PATH}?${new URLSearchParams(query)}`, {
		signal: AbortSignal.timeout(10000)
	});
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	return res;
}

async function send(method: 'POST' | 'PATCH', body: object): Promise<void> {
	const res = await fetch(PATH, {
		method,
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body),
		signal: AbortSignal.timeout(10000)
	});
	if (res.ok) return;
	const answer = await res.json().catch(() => null);
	throw new Error(answer?.message ?? 'That didn’t work. Try again in a moment.');
}

export const loadComments = async (page: string, before?: string): Promise<CodexCommentList> =>
	(await ask(before ? { page, before } : { page })).json();

/** The page a comment is under. */
export function pageOf({ page }: CodexComment): Required<CodexPage> {
	const colon = page.indexOf(':');
	return { section: page.slice(0, colon), id: page.slice(colon + 1) };
}

/** The latest under any page. */
export const loadLatestComments = async (): Promise<CodexComment[]> => (await ask({})).json();

export const postComment = (page: string, text: string, spoiler: boolean) =>
	send('POST', { page, text, spoiler });

export const changeComment = (id: string, change: { removed: boolean } | { spoiler: boolean }) =>
	send('PATCH', { id, ...change });
