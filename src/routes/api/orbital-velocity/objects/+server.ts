import { readFile } from 'node:fs/promises';
import { json } from '@sveltejs/kit';
import { readPlanetLook } from '$lib/data/orbitalVelocity/lookTuning';
import { readObjectProps, savedProps } from '$lib/data/orbitalVelocity/objectTuning';
import { readPhenomenonLook } from '$lib/data/orbitalVelocity/phenomena';
import { readOrbit, setOrbit } from '$lib/data/orbitalVelocity/orbits';
import { readStationLook, savedStationLook } from '$lib/data/orbitalVelocity/stationTuning';
import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
import type { SystemObject } from '$lib/types/orbitalVelocity';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';

const SYSTEMS_FOLDER = 'src/lib/data/orbitalVelocity/systems';

function readLook(object: SystemObject, look: unknown) {
	if (object.kind === 'planet') return readPlanetLook(look);
	if (object.kind === 'station') return readStationLook(object.stationClass, look);
	const read = readPhenomenonLook(look);
	return read?.phenomenon === object.phenomenon ? read : null;
}

/** Saves an edited system object into the source file. Only works on the dev machine. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const body = await jsonObject(event.request);
	const system = SYSTEMS.find(({ objects }) => objects.some(({ id }) => id === body.id));
	const object = system?.objects.find(({ id }) => id === body.id);
	const props = readObjectProps(body.props);
	const look = object ? readLook(object, body.look) : null;
	const orbit = object ? readOrbit(body.orbit, object, system!.objects) : undefined;
	if (!system || !object || !props || !look || orbit === undefined)
		return json({ message: 'Those properties are not allowed.' }, { status: 400 });

	// The running game reads the same object, so it follows without a restart.
	setOrbit(object, null);
	Object.assign(object, props, look);
	setOrbit(object, orbit);
	// Only this object's entry changes, so edits made to the file by hand stay.
	const file = `${SYSTEMS_FOLDER}/${system.id}.json`;
	const all = JSON.parse(await readFile(file, 'utf8'));
	const savedLook = object.kind === 'station' ? savedStationLook(object) : look;
	all[object.id] = {
		...savedProps(object),
		...(orbit && { orbit }),
		...(savedLook && { look: savedLook })
	};
	await writeTuning(file, all);
	return json({ props, look, orbit });
};
