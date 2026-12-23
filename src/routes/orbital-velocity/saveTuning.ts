import { CODEX_RECORDS, type CodexEntry } from '$lib/data/orbitalVelocity/codex';
import type { CodexEdit } from '$lib/data/orbitalVelocity/codexEdits';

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
