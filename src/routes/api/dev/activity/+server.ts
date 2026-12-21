import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { json } from '@sveltejs/kit';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { notFound } from '$lib/server/notFound';

/** What Claude Code is doing on the dev machine, as its hook last wrote it. Only on localhost. */
export const GET = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	try {
		return json(JSON.parse(await readFile(join(tmpdir(), 'clanorb-claude-activity.json'), 'utf8')));
	} catch {
		return json({ line: '', at: 0 });
	}
};
