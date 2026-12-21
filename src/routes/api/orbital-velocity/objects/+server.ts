import { readFile } from 'node:fs/promises';
import { json } from '@sveltejs/kit';
import {
	newObjectEntry,
	newObjectId,
	placeAdded,
	putBack,
	takenFrom,
	takeOut,
	type NewObject
} from '$lib/data/orbitalVelocity/addedObjects';
import { readDefenses } from '$lib/data/orbitalVelocity/defenses';
import { planetLook, readPlanetLook } from '$lib/data/orbitalVelocity/lookTuning';
import { readObjectProps, savedProps } from '$lib/data/orbitalVelocity/objectTuning';
import { phenomenonLook, readPhenomenonLook } from '$lib/data/orbitalVelocity/phenomena';
import { letGo, moveObjects, readOrbit, setOrbit } from '$lib/data/orbitalVelocity/orbits';
import { readStationLook, savedStationLook } from '$lib/data/orbitalVelocity/stationTuning';
import { PLANET_STYLES } from '$lib/data/orbitalVelocity/addedObjects';
import { PHENOMENA } from '$lib/data/orbitalVelocity/phenomena';
import { STATIONS } from '$lib/data/orbitalVelocity/stations';
import { findSystem, SYSTEMS } from '$lib/data/orbitalVelocity/systems';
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

/** An object as it's saved in its system's file, where it may have been before. */
function entryOf(object: SystemObject, before: Record<string, unknown> | undefined) {
	const look =
		object.kind === 'station'
			? savedStationLook(object)
			: object.kind === 'planet'
				? planetLook(object)
				: phenomenonLook(object);
	const { orbit } = object;
	const defenses = (object.kind === 'station' && object.defenses) || [];
	return {
		...(before?.added ? { added: before.added } : {}),
		...savedProps(object),
		...(orbit && { orbit }),
		...(look && { look }),
		...(defenses.length && { defenses })
	};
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
	const defenses = object?.kind === 'station' ? readDefenses(body.defenses) : [];
	if (!system || !object || !props || !look || orbit === undefined || !defenses)
		return json({ message: 'Those properties are not allowed.' }, { status: 400 });

	// The running game reads the same object, so it follows without a restart.
	setOrbit(object, null);
	Object.assign(object, props, look);
	if (object.kind === 'station') object.defenses = defenses;
	setOrbit(object, orbit);
	// Only this object's entry changes, so edits made to the file by hand stay.
	const file = `${SYSTEMS_FOLDER}/${system.id}.json`;
	const all = JSON.parse(await readFile(file, 'utf8'));
	all[object.id] = entryOf(object, all[object.id]);
	await writeTuning(file, all);
	return json({ props, look, orbit, defenses });
};

function readChoice(value: unknown): NewObject | null {
	if (!value || typeof value !== 'object') return null;
	const { kind, style, stationClass, phenomenon } = value as Record<string, unknown>;
	if (kind === 'planet' && typeof style === 'string' && Object.hasOwn(PLANET_STYLES, style))
		return { kind, style: style as keyof typeof PLANET_STYLES };
	if (
		kind === 'station' &&
		typeof stationClass === 'string' &&
		Object.hasOwn(STATIONS, stationClass)
	)
		return { kind, stationClass: stationClass as keyof typeof STATIONS };
	if (
		kind === 'phenomenon' &&
		typeof phenomenon === 'string' &&
		Object.hasOwn(PHENOMENA, phenomenon)
	)
		return { kind, phenomenon: phenomenon as keyof typeof PHENOMENA };
	return null;
}

/** Adds a new object to a system and its source file. Only works on the dev machine. */
export const POST = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const body = await jsonObject(event.request);
	const system = findSystem(body.system);
	const choice = readChoice(body.choice);
	const { name, x, y } = body;
	const fine =
		typeof name === 'string' &&
		name.trim().length > 0 &&
		name.length <= 60 &&
		[x, y].every((at) => typeof at === 'number' && Math.abs(at) < 100000);
	if (!system || !choice || !fine)
		return json({ message: 'That object is not allowed.' }, { status: 400 });

	const { objects } = system;
	const id = newObjectId(system.id, name, [...objects, ...takenFrom(objects)]);
	const entry = newObjectEntry(choice, name.trim(), x as number, y as number);
	const object = placeAdded(id, entry);
	if (!object) return json({ message: 'That object is not allowed.' }, { status: 400 });
	system.objects.push(object);
	const file = `${SYSTEMS_FOLDER}/${system.id}.json`;
	const all = JSON.parse(await readFile(file, 'utf8'));
	await writeTuning(file, { ...all, [id]: entry });
	return json({ id, entry });
};

/**
 * Takes an object out of its system, or puts back one that was taken out. Its settings stay in the
 * file either way. Only works on the dev machine.
 */
export const PATCH = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const { system: systemId, id, removed } = await jsonObject(event.request);
	const system = findSystem(systemId);
	const objects = system?.objects ?? [];
	const object = (removed ? objects : takenFrom(objects)).find((each) => each.id === id);
	if (!system || !object || typeof removed !== 'boolean')
		return json({ message: 'There is no such object.' }, { status: 400 });
	if (object.gateway)
		return json({ message: 'Another system leads here, so it has to stay.' }, { status: 400 });

	let moved: SystemObject[] = [];
	if (removed) {
		const now = Date.now();
		moveObjects(objects, now);
		moved = letGo(object, objects, now);
		takeOut(object, objects);
	} else putBack(object, objects);

	const file = `${SYSTEMS_FOLDER}/${system.id}.json`;
	const { removed: before, ...all } = JSON.parse(await readFile(file, 'utf8'));
	for (const each of moved) all[each.id] = entryOf(each, all[each.id]);
	const others = ((before ?? []) as string[]).filter((other) => other !== id);
	const gone = removed ? [...others, object.id] : others;
	await writeTuning(file, { ...all, ...(gone.length && { removed: gone }) });
	return json({ moved: moved.map(({ id, x, y, orbit }) => ({ id, x, y, orbit })) });
};
