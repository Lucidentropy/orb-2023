import type { PhenomenonId, StationClassId, SystemObject } from '$lib/types/orbitalVelocity';
import { PHENOMENA, placePhenomenon } from './phenomena';
import { EVERY_LOOK, placePlanet } from './planets';
import { STATIONS, placeStation, type StationPlace } from './stations';

export type PlanetStyle = keyof typeof EVERY_LOOK;

export const PLANET_STYLES: Record<PlanetStyle, string> = {
	earthlike: 'Earthlike',
	waterWorld: 'Water world',
	desert: 'Desert',
	crateredRock: 'Cratered rock',
	lava: 'Lava',
	ice: 'Ice',
	gasGiant: 'Gas giant',
	ringedGiant: 'Ringed giant',
	star: 'Star',
	redPlanet: 'Red planet',
	frozenDwarf: 'Frozen dwarf',
	eyeball: 'Eyeball planet',
	hotGiant: 'Hot giant',
	brownDwarf: 'Brown dwarf',
	stormGiant: 'Storm giant',
	hazyMoon: 'Hazy moon',
	veiledWorld: 'Veiled world',
	metalWorld: 'Metal world',
	carbonWorld: 'Carbon world',
	oceanWorld: 'Ocean world',
	saltWorld: 'Salt world',
	twoFaced: 'Two-faced moon',
	tigerMoon: 'Striped ice moon',
	basinMoon: 'Basin moon',
	iceGiant: 'Ice giant',
	paleGiant: 'Pale giant',
	volcanic: 'Volcanic moon',
	shatteredWorld: 'Shattered planet',
	redGiant: 'Red giant',
	blueGiant: 'Blue giant',
	redDwarf: 'Red dwarf',
	youngStar: 'Young star',
	flattenedStar: 'Flattened star',
	feedingPair: 'Feeding pair',
	whiteDwarf: 'White dwarf',
	dustyStar: 'Dusty star',
	twinStars: 'Twin stars',
	novaStar: 'Nova star',
	dimmingStar: 'Dimming star'
};

/** What kind of object to add, and the style it starts with. */
export type NewObject =
	| { kind: 'planet'; style: PlanetStyle }
	| { kind: 'station'; stationClass: StationClassId }
	| { kind: 'phenomenon'; phenomenon: PhenomenonId };

/** Marks an entry in a system's data file as an object added in the game, and says what it is. */
export type AddedMark =
	| { kind: 'planet' }
	| { kind: 'station'; stationClass: StationClassId }
	| { kind: 'phenomenon' };

/** The data file entry for a new object at `x`, `y`. Every setting can be changed afterwards. */
export function newObjectEntry(choice: NewObject, name: string, x: number, y: number) {
	const place = { name, x: Math.round(x), y: Math.round(y) };
	if (choice.kind === 'station')
		return {
			...place,
			description: STATIONS[choice.stationClass].description,
			added: { kind: 'station', stationClass: choice.stationClass } as AddedMark
		};
	if (choice.kind === 'phenomenon')
		return {
			...place,
			description: PHENOMENA[choice.phenomenon].description,
			radius: 60,
			look: { phenomenon: choice.phenomenon },
			added: { kind: 'phenomenon' } as AddedMark
		};
	const star = choice.style === 'star';
	return {
		...place,
		description: `A new ${PLANET_STYLES[choice.style].toLowerCase()}.`,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		radius: star ? 290 : choice.style.endsWith('Giant') ? 660 : 560,
		spin: 0.02,
		axis: [0.2, 0.9, 0.35],
		look: structuredClone(EVERY_LOOK[choice.style]),
		added: { kind: 'planet' } as AddedMark
	};
}

/** An object made from a data file entry that was added in the game, or null if it isn't one. */
export function placeAdded(id: string, entry: unknown): SystemObject | null {
	if (!entry || typeof entry !== 'object' || !('added' in entry)) return null;
	const { added, ...rest } = entry as { added: AddedMark } & Record<string, unknown>;
	if (added.kind === 'planet') return placePlanet(id, rest);
	if (added.kind === 'phenomenon') return placePhenomenon(id, rest);
	if (added.kind === 'station' && added.stationClass in STATIONS)
		return placeStation(added.stationClass, { id, ...(rest as StationPlace) });
	return null;
}

const taken = new WeakMap<SystemObject[], SystemObject[]>();

/** What was taken out of a system's objects. It stays in the system's file, so it can be put back. */
export const takenFrom = (objects: SystemObject[]): SystemObject[] => taken.get(objects) ?? [];

/** An object can't go around something that isn't there, so it goes around the middle instead. */
function checkParent({ orbit }: SystemObject, objects: SystemObject[]): void {
	if (orbit?.parent && !objects.some(({ id }) => id === orbit.parent)) orbit.parent = null;
}

export function takeOut(object: SystemObject, objects: SystemObject[]): void {
	taken.set(objects, [...takenFrom(objects), object]);
	objects.splice(objects.indexOf(object), 1);
}

export function putBack(object: SystemObject, objects: SystemObject[]): void {
	taken.set(
		objects,
		takenFrom(objects).filter((other) => other !== object)
	);
	checkParent(object, objects);
	objects.push(object);
}

/**
 * The objects added to a system in the game, after those it was made with, without the ones that
 * its file lists as removed.
 */
export function withAdded(saved: object, objects: SystemObject[]): SystemObject[] {
	const known = new Set(objects.map(({ id }) => id));
	const added = Object.entries(saved).flatMap(([id, entry]) =>
		known.has(id) ? [] : (placeAdded(id, entry) ?? [])
	);
	const all = [...objects, ...added];
	const { removed = [] } = saved as { removed?: string[] };
	const left = all.filter(({ id }) => !removed.includes(id));
	taken.set(
		left,
		all.filter(({ id }) => removed.includes(id))
	);
	for (const object of left) checkParent(object, left);
	return left;
}

/** An ID for a new object, from its name, that no object in the system has yet. */
export function newObjectId(systemId: string, name: string, objects: SystemObject[]): string {
	const slug =
		name
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '') || 'object';
	const base = `${systemId}-${slug}`;
	let id = base;
	for (let n = 2; objects.some((object) => object.id === id); n++) id = `${base}-${n}`;
	return id;
}
