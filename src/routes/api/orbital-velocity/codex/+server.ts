import { json } from '@sveltejs/kit';
import {
	applyCodexEdits,
	CODEX_EDITS,
	isEditableKind,
	readCodexEdit
} from '$lib/data/orbitalVelocity/codexEdits';
import { CODEX_RECORDS } from '$lib/data/orbitalVelocity/codex';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';

/** Saves a change to a Codex entry into the game's data. Only works on the dev machine, since it writes a source file. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const { kind, id, edit: given } = await jsonObject(event.request);
	const edit = isEditableKind(kind) ? readCodexEdit(kind, given) : null;
	if (
		!isEditableKind(kind) ||
		typeof id !== 'string' ||
		!Object.hasOwn(CODEX_RECORDS[kind], id) ||
		!edit
	)
		return json({ message: 'That change is not allowed.' }, { status: 400 });

	const kept = (CODEX_EDITS[kind] ??= {});
	kept[id] = { ...kept[id], ...edit };
	applyCodexEdits(kind, CODEX_RECORDS[kind]);
	await writeTuning('src/lib/data/orbitalVelocity/codexEdits.json', CODEX_EDITS);
	return json(kept[id]);
};
