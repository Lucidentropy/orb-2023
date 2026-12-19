import { dev } from '$app/environment';
import type { StarSystem } from '$lib/types/orbitalVelocity';
import { ASHFALL_SYSTEM } from './ashfall';
import { HOME_SYSTEM } from './home';
import { testbedSystem } from './testbed';

/** Every system. Each one's data file is named after its ID. */
export const SYSTEMS: StarSystem[] = [
	HOME_SYSTEM,
	ASHFALL_SYSTEM,
	...(dev ? [testbedSystem()] : [])
];

export const STARTING_SYSTEM = HOME_SYSTEM;

export function findSystem(id: unknown): StarSystem | null {
	return SYSTEMS.find((system) => system.id === id) ?? null;
}

/** The heading from one system to another, in radians clockwise from up. */
export function bearingTo(from: StarSystem, to: StarSystem): number {
	return Math.atan2(to.map.x - from.map.x, from.map.y - to.map.y);
}
