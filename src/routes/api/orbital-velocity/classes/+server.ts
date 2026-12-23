import { readFile } from 'node:fs/promises';
import { json } from '@sveltejs/kit';
import { readClasses } from '$lib/data/orbitalVelocity/systemClasses';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';

/** Saves which classes a system's ports deal in to its source file. Only works on the dev machine. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const body = await jsonObject(event.request);
	const system = findSystem(body.id);
	const classes = readClasses(body.classes);
	if (!system || !classes)
		return json({ message: 'Those settings are not allowed.' }, { status: 400 });

	// The running game reads the same system, so its ports follow it from now on.
	system.classes = classes;
	const file = `src/lib/data/orbitalVelocity/systems/${system.id}.json`;
	const all = JSON.parse(await readFile(file, 'utf8'));
	await writeTuning(file, { ...all, classes });
	return json({ classes });
};
