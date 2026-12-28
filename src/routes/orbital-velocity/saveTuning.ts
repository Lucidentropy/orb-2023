import { CODEX_RECORDS, type CodexEntry } from '$lib/data/orbitalVelocity/codex';
import type { CodexEdit } from '$lib/data/orbitalVelocity/codexEdits';
import { setGameEdit } from '$lib/data/orbitalVelocity/gameEdits';
import type { EditKind, EditValue, GameEdit, PastEdit } from '$lib/types/orbitalVelocity';

/** Saves a Codex entry's own fields, and changes the page's copy of the game's data to match. */
export async function saveCodexEdit({ id, edit }: CodexEntry, values: CodexEdit): Promise<void> {
	if (!edit) return;
	const res = await fetch('/api/orbital-velocity/codex', {
		method: 'PUT',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ kind: edit, id, edit: values }),
		signal: AbortSignal.timeout(10000)
	});
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	Object.assign(CODEX_RECORDS[edit][id], await res.json());
}

type Change = Omit<GameEdit, 'value' | 'was'> & { value: EditValue | null };

/** Changes a field of the game's data for everyone, or puts back the game's own value for null. */
export async function saveGameEdit(change: Change): Promise<void> {
	const res = await fetch('/api/orbital-velocity/edits', {
		method: 'PUT',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(change),
		signal: AbortSignal.timeout(10000)
	});
	const answer = await res.json().catch(() => null);
	if (!res.ok) throw new Error(answer?.message ?? `HTTP ${res.status}`);
	setGameEdit(answer);
}

async function load<T>(path: string): Promise<T> {
	const res = await fetch(`/api/orbital-velocity/${path}`, { signal: AbortSignal.timeout(10000) });
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	return res.json();
}

export const loadEditHistory = (kind: EditKind, id: string): Promise<PastEdit[]> =>
	load(`edits?${new URLSearchParams({ kind, id })}`);

/** What's written for each page of the Codex, by `section:entry`. */
export const loadStories = (): Promise<Record<string, string>> => load('stories');

/** Writes tuned values into the game's own data files. Throws if the server refuses. */
export async function saveTuning(
	what: 'ships' | 'objects' | 'lighting' | 'traffic' | 'classes' | 'weapons' | 'liveries',
	body: object
): Promise<void> {
	const res = await fetch(`/api/orbital-velocity/${what}`, {
		method: 'PUT',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(body)
	});
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
