import { readFile } from 'node:fs/promises';
import { json } from '@sveltejs/kit';
import { readAsteroidCounts } from '$lib/data/orbitalVelocity/asteroids';
import { readSystemLight } from '$lib/data/orbitalVelocity/lighting';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import { readGroups } from '$lib/data/orbitalVelocity/traffic';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';

const SYSTEMS_FOLDER = 'src/lib/data/orbitalVelocity/systems';

/** Saves a system's light, how many asteroids it has and the ship groups it leans toward into its source file. Only works on the dev machine. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const body = await jsonObject(event.request);
	const system = findSystem(body.id);
	const light = readSystemLight(body.light);
	const counts = readAsteroidCounts(body.asteroids);
	const groups = readGroups(body.groups);
	if (!system || !light || !counts || !groups)
		return json({ message: 'Those settings are not allowed.' }, { status: 400 });

	// The running game reads the same system, so it follows without a restart.
	system.light = light;
	if (system.traffic) system.traffic.groups = groups;
	const file = `${SYSTEMS_FOLDER}/${system.id}.json`;
	const all = JSON.parse(await readFile(file, 'utf8'));
	const changed = JSON.stringify(counts) !== JSON.stringify(system.asteroids?.counts);
	if (system.asteroids) system.asteroids.counts = counts;
	const asteroids = changed ? counts : all.asteroids;
	const rest = { ...all };
	delete rest.traffic;
	const traffic = Object.keys(groups).length ? { traffic: { groups } } : {};
	await writeTuning(file, { ...rest, light, ...(asteroids && { asteroids }), ...traffic });
	return json({ light, groups });
};
