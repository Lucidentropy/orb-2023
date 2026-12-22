import { dev } from '$app/environment';
import type { StarSystem } from '$lib/types/orbitalVelocity';
import { arenaSystem } from './arena';
import { ASHFALL_SYSTEM } from './ashfall';
import { HOME_SYSTEM } from './home';
import { laidOut } from './layout';
import { OUTER_SYSTEMS } from './outer';
import { RANDOM_SYSTEMS } from './random';
import { SOL_SYSTEM } from './sol';
import { testbedSystem } from './testbed';

/** Every system. Each one's data file is named after its ID. */
export const SYSTEMS: StarSystem[] = laidOut([
	HOME_SYSTEM,
	ASHFALL_SYSTEM,
	SOL_SYSTEM,
	...RANDOM_SYSTEMS,
	...OUTER_SYSTEMS,
	...(dev ? [testbedSystem(), arenaSystem()] : [])
]);

export const STARTING_SYSTEM = HOME_SYSTEM;

export function findSystem(id: unknown): StarSystem | null {
	return SYSTEMS.find((system) => system.id === id) ?? null;
}

/** The systems to jump through to get from one to another, with the fewest jumps. Null if there's no way. */
export function pathBetween(from: StarSystem, to: StarSystem): StarSystem[] | null {
	const cameFrom = new Map<StarSystem, StarSystem | null>([[from, null]]);
	for (const system of cameFrom.keys()) {
		if (system === to) break;
		for (const id of system.links) {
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
