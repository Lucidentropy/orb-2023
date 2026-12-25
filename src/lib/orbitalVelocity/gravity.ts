import { isSun } from '$lib/data/orbitalVelocity/phenomena';
import type { ShipState, SystemObject } from '$lib/types/orbitalVelocity';

/** The smallest planet or star that pulls on ships, in pixels. */
const LARGE = 80;
/** The pull at the edge of a planet and of a star. Those smaller than `FULL_SIZE` pull less. */
const PLANET = 10;
const STAR = 18;
const FULL_SIZE = 400;
/** What pulls harder than its size says. `reach` is the least it reaches past its edge, in pixels. */
const DENSE = { strength: 32, reach: 600 };
/** How far past its edge an object pulls, in its radii. */
const REACH = 2;
/** The most of a ship's acceleration that all the pulls together come to, so that any ship can leave. */
export const MOST_PULL = 0.15;

/** Pixels per second squared at an object's edge, and how far past the edge it pulls. */
function gravityOf(object: SystemObject): { strength: number; reach: number } | null {
	const { radius } = object;
	if (object.kind === 'phenomenon') {
		const { phenomenon } = object;
		if (phenomenon !== 'black-hole' && phenomenon !== 'neutron-star') return null;
		return { strength: DENSE.strength, reach: Math.max(DENSE.reach, radius * REACH) };
	}
	if (object.kind !== 'planet' || (radius < LARGE && !isSun(object))) return null;
	const size = Math.sqrt(Math.min(1, radius / FULL_SIZE));
	return { strength: (isSun(object) ? STAR : PLANET) * size, reach: radius * REACH };
}

/**
 * Pulls a ship toward the large objects around it. The pull is strongest at an object's edge, and
 * fades to nothing at its middle and at the end of its reach.
 */
export function pullShip(
	ship: ShipState,
	objects: SystemObject[],
	acceleration: number,
	dt: number
): void {
	let [ax, ay] = [0, 0];
	for (const object of objects) {
		const gravity = gravityOf(object);
		if (!gravity) continue;
		const [dx, dy] = [object.x - ship.x, object.y - ship.y];
		const distance = Math.hypot(dx, dy);
		const { radius } = object;
		const past = distance - radius;
		if (!distance || past >= gravity.reach) continue;
		const share = (past > 0 ? 1 - past / gravity.reach : distance / radius) ** 2;
		ax += (dx / distance) * gravity.strength * share;
		ay += (dy / distance) * gravity.strength * share;
	}
	const total = Math.hypot(ax, ay);
	if (!total) return;
	const kept = Math.min(1, (acceleration * MOST_PULL) / total);
	ship.vx += ax * kept * dt;
	ship.vy += ay * kept * dt;
}
