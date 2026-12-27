import { access, writeFile } from 'node:fs/promises';
import { json } from '@sveltejs/kit';
import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { REGIONS } from '$lib/data/orbitalVelocity/regions';
import {
	ASTEROID_AMOUNTS,
	type AddedSystem,
	type SystemLayout
} from '$lib/data/orbitalVelocity/systems/layout';
import { STARTING_SYSTEM } from '$lib/data/orbitalVelocity/systems';
import { isLocalhostRequest } from '$lib/server/adminAccess';
import { jsonObject } from '$lib/server/inputs';
import { notFound } from '$lib/server/notFound';
import { writeTuning } from '$lib/server/tuningFile';

const SYSTEMS_FOLDER = 'src/lib/data/orbitalVelocity/systems';
const ID = /^[a-z][a-z0-9-]{1,30}$/;

const isObject = (value: unknown): value is Record<string, unknown> =>
	!!value && typeof value === 'object' && !Array.isArray(value);
const isName = (value: unknown): value is string =>
	typeof value === 'string' && !!value.trim() && value.length <= 40;
const isPlace = (value: unknown): value is { x: number; y: number } =>
	isObject(value) && Number.isFinite(value.x) && Number.isFinite(value.y);
const isIds = (value: unknown): value is string[] =>
	Array.isArray(value) && value.every((id) => typeof id === 'string' && ID.test(id));
const isRange = (value: unknown): value is [number, number] =>
	Array.isArray(value) &&
	value.length === 2 &&
	value.every((n) => Number.isInteger(n) && n >= 0 && n <= 12) &&
	value[0] <= value[1];

/** Whether the parts of a system that are often left out are all right. */
function isDressed({ region, faction, reference }: Record<string, unknown>): boolean {
	return (
		(region === undefined || REGIONS.some(({ id }) => id === region)) &&
		(faction === undefined || Object.keys(FACTIONS).includes(faction as string)) &&
		(reference === undefined || (typeof reference === 'string' && reference.length <= 120))
	);
}

function readAdded(value: unknown): AddedSystem | null {
	if (!isObject(value)) return null;
	const { id, name, map, links, seed, planets, stations, asteroids } = value;
	if (typeof id !== 'string' || !ID.test(id) || !isName(name) || !isPlace(map) || !isIds(links))
		return null;
	if (!isDressed(value)) return null;
	if (!Number.isInteger(seed) || !isRange(planets) || !isRange(stations)) return null;
	if (!ASTEROID_AMOUNTS.includes(asteroids as AddedSystem['asteroids'])) return null;
	return value as unknown as AddedSystem;
}

function readLayout(value: Record<string, unknown>): SystemLayout | null {
	const { edits, added, removed } = value;
	if (!isObject(edits) || !Array.isArray(added) || !isIds(removed)) return null;
	if (removed.includes(STARTING_SYSTEM.id)) return null;
	const systems = added.map(readAdded);
	if (systems.some((system) => !system)) return null;
	for (const [id, edit] of Object.entries(edits)) {
		if (!ID.test(id) || !isObject(edit)) return null;
		const { name, map, links, region, faction, reference, rocks, ...rest } = edit;
		if (Object.keys(rest).length || !isDressed({ region, faction, reference })) return null;
		if (rocks !== undefined && !(ASTEROID_AMOUNTS as unknown[]).includes(rocks)) return null;
		if ((name !== undefined && !isName(name)) || (map !== undefined && !isPlace(map))) return null;
		if (links !== undefined && !isIds(links)) return null;
	}
	return { edits: edits as SystemLayout['edits'], added: systems as AddedSystem[], removed };
}

/** Saves the map: where systems are, what links them, and those added or taken away. Only works on the dev machine. */
export const PUT = async (event) => {
	if (!isLocalhostRequest(event)) return notFound(event);
	const layout = readLayout(await jsonObject(event.request));
	if (!layout) return json({ message: 'That map is not allowed.' }, { status: 400 });

	// A new system gets its own file, as every system has one for what's edited in the game.
	for (const { id } of layout.added) {
		const file = `${SYSTEMS_FOLDER}/${id}.json`;
		await access(file).catch(() => writeFile(file, '{}\n'));
	}
	await writeTuning(`${SYSTEMS_FOLDER}/systemMap.json`, layout);
	return json(layout);
};
