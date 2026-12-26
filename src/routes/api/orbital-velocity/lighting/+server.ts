import { readFile } from 'node:fs/promises';
import { json } from '@sveltejs/kit';
import { readRocks } from '$lib/data/orbitalVelocity/asteroidSetups';
import { readSystemLight } from '$lib/data/orbitalVelocity/lighting';
import { findSystem } from '$lib/data/orbitalVelocity/systems';
import { readGravity } from '$lib/orbitalVelocity/gravity';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';

const SYSTEMS_FOLDER = 'src/lib/data/orbitalVelocity/systems';

/** Saves a system's light, its gravity and what its asteroids are like into its source file. Only works on the dev machine. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const body = await jsonObject(event.request);
	const system = findSystem(body.id);
	const light = readSystemLight(body.light);
	const gravity = readGravity(body.gravity);
	const rocks = readRocks(body.asteroids);
	if (!system || !light || gravity === null || (system.asteroids && !rocks))
		return json({ message: 'Those settings are not allowed.' }, { status: 400 });

	// The running game reads the same system, so it follows without a restart.
	system.light = light;
	system.gravity = gravity;
	const file = `${SYSTEMS_FOLDER}/${system.id}.json`;
	const all = JSON.parse(await readFile(file, 'utf8'));
	const before =
		system.asteroids && readRocks({ layers: { back: 1, level: 1, front: 1 }, ...system.asteroids });
	const changed = JSON.stringify(rocks) !== JSON.stringify(before);
	if (system.asteroids && rocks) Object.assign(system.asteroids, rocks);
	const asteroids = changed ? rocks : all.asteroids;
	await writeTuning(file, {
		...all,
		light,
		gravity: gravity || undefined,
		...(asteroids && { asteroids })
	});
	return json({ light });
};
