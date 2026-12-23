import type { Gateway } from '$lib/types/orbitalVelocity';

/** The hypergates. A ship that flies into one picks which of the others to come out of, as in EV Nova. */
const HYPERGATES: Gateway[] = [
	{ system: 'home', object: 'orb-gate' },
	{ system: 'sol', object: 'sol-gate' },
	{ system: 'hallamgate', object: 'hallamgate-gate' },
	{ system: 'gatehouse', object: 'gatehouse-gate' }
];

/** Where one hypergate leads: every other one. */
export function hypergate(object: string): { gateway: Gateway; gates: Gateway[] } {
	const [gateway, ...gates] = HYPERGATES.filter((gate) => gate.object !== object);
	return { gateway, gates };
}
