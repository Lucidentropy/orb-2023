import type { Gateway, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { hiddenLanes, isDissonant } from '../dissonant';
import { ASHFALL_SYSTEM } from './ashfall';
import { CHARTED_SYSTEMS } from './newSystems';
import { dissonantSystem } from './dissonant';
import { FAR_SIDE_SYSTEM } from './farSide';
import { HOME_SYSTEM } from './home';
import { laidOut } from './layout';
import { OUTER_SYSTEMS } from './outer';
import { RANDOM_SYSTEMS } from './random';
import { SOL_SYSTEM } from './sol';

/** Every system. Each one's data file is named after its ID. */
export const SYSTEMS: StarSystem[] = laidOut([
	HOME_SYSTEM,
	ASHFALL_SYSTEM,
	SOL_SYSTEM,
	...RANDOM_SYSTEMS,
	...OUTER_SYSTEMS,
	...CHARTED_SYSTEMS
]);

const byId = new Map(SYSTEMS.map((system) => [system.id, system]));

export const STARTING_SYSTEM = HOME_SYSTEM;

/**
 * Everywhere flying into an object can come out. A hypergate has several, for the pilot to pick
 * from, and a wormhole that's adrift comes out of any other that is.
 */
export function exitsOf(object: SystemObject): Gateway[] {
	if (!object.gateway) return [];
	if (!object.adrift) return [object.gateway, ...(object.gates ?? [])];
	const others = SYSTEMS.flatMap((system) =>
		system.objects.flatMap((other) =>
			other.adrift && other !== object ? [{ system: system.id, object: other.id }] : []
		)
	);
	return others.length ? others : [object.gateway];
}

/** The Sandbox while it's open. It can be found by its ID, but it's on no map and leads nowhere. */
let apart: StarSystem | null = null;

export function setApart(system: StarSystem): void {
	apart = system;
}

/** The Sandbox, if a port that isn't in any other system is there. */
export const apartWith = (port: SystemObject): StarSystem | null =>
	apart?.objects.some(({ id }) => id === port.id) ? apart : null;

export function findSystem(id: unknown): StarSystem | null {
	if (id === FAR_SIDE_SYSTEM.id) return FAR_SIDE_SYSTEM;
	return byId.get(id as string) ?? (apart?.id === id ? apart : dissonantSystem(id));
}

/** The IDs of all the systems a jump away, those that aren't on the map included. */
export const lanesOf = ({ id, links }: StarSystem): string[] => [...links, ...hiddenLanes(id)];

/**
 * The systems to jump through to get from one to another, with the fewest jumps. Null if there's no
 * way. It only goes through systems that aren't on the map if their IDs are in `hidden`.
 */
export function pathBetween(
	from: StarSystem,
	to: StarSystem,
	hidden: string[] = []
): StarSystem[] | null {
	const waysFrom = (system: StarSystem) =>
		hidden.length
			? lanesOf(system).filter((id) => !isDissonant(id) || hidden.includes(id))
			: system.links;
	const cameFrom = new Map<StarSystem, StarSystem | null>([[from, null]]);
	for (const system of cameFrom.keys()) {
		if (system === to) break;
		for (const id of waysFrom(system)) {
			const next = findSystem(id);
			if (next && !cameFrom.has(next)) cameFrom.set(next, system);
		}
	}
	if (!cameFrom.has(to)) return null;
	const path: StarSystem[] = [];
	for (let at: StarSystem | null | undefined = to; at && at !== from; at = cameFrom.get(at))
		path.unshift(at);
	return path;
}

/** A system and those up to a number of jumps away from it. */
export function systemsWithin(from: StarSystem, jumps: number): StarSystem[] {
	const found = new Set([from]);
	for (let i = 0; i < jumps; i++)
		for (const { links } of [...found])
			for (const id of links) {
				const next = findSystem(id);
				if (next) found.add(next);
			}
	return [...found];
}

/** The heading from one system to another, in radians clockwise from up. */
export function bearingTo(from: StarSystem, to: StarSystem): number {
	return Math.atan2(to.map.x - from.map.x, from.map.y - to.map.y);
}
