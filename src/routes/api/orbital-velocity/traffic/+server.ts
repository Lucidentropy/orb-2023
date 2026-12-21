import { readFile } from 'node:fs/promises';
import { json } from '@sveltejs/kit';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import { readTraffic } from '$lib/data/orbitalVelocity/traffic';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';

/** Saves which ships visit a system, and how many, into its source file. Only works on the dev machine. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const body = await jsonObject(event.request);
	const system = findSystem(body.id);
	const traffic = readTraffic(body.traffic);
	if (!system || !traffic)
		return json({ message: 'Those settings are not allowed.' }, { status: 400 });

	// The running game reads the same system, so whoever arrives next follows it.
	system.traffic = traffic;
	const file = `src/lib/data/orbitalVelocity/systems/${system.id}.json`;
	const all = JSON.parse(await readFile(file, 'utf8'));
	await writeTuning(file, { ...all, traffic });
	return json({ traffic });
};
