import { readFile } from 'node:fs/promises';
import { json } from '@sveltejs/kit';
import { readSystemLight } from '$lib/data/orbitalVelocity/lighting';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';

const SYSTEMS_FOLDER = 'src/lib/data/orbitalVelocity/systems';

/** Saves a system's light into its source file. Only works on the dev machine. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const body = await jsonObject(event.request);
	const system = findSystem(body.id);
	const light = readSystemLight(body.light);
	if (!system || !light) return json({ message: 'That light is not allowed.' }, { status: 400 });

	// The running game reads the same system, so it follows without a restart.
	system.light = light;
	const file = `${SYSTEMS_FOLDER}/${system.id}.json`;
	const all = JSON.parse(await readFile(file, 'utf8'));
	await writeTuning(file, { ...all, light });
	return json({ light });
};
