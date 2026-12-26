import { isSun } from '$lib/data/orbitalVelocity/phenomena';
import type { NumberControl } from '$lib/data/orbitalVelocity/tuning';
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
/** The most of a ship's acceleration that all the pulls together come to at a gravity of 1, so that any ship can leave. */
export const MOST_PULL = 0.15;
/** How hard a system's objects pull. Even at the most, `MOST_PULL` leaves a ship enough to get away. */
export const GRAVITY: NumberControl = { label: 'Gravity', min: 0, max: 4, step: 0.25 };
/** The least a black hole pulls, whatever the system's gravity. */
const BLACK_HOLE = 1;

export const readGravity = (value: unknown): number | null =>
	typeof value === 'number' && value >= GRAVITY.min && value <= GRAVITY.max ? value : null;

/** The gravity in a system's file, which only has one if it isn't 0. */
export const savedGravity = (file: object): number =>
	('gravity' in file && readGravity(file.gravity)) || 0;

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
 * Pulls a ship toward the large objects around it, in a system with `gravity`, and toward black
 * holes in any system. The pull is strongest at an object's edge, and fades to nothing at its
 * middle and at the end of its reach.
 */
export function pullShip(
	ship: ShipState,
	objects: SystemObject[],
	systemGravity: number,
	acceleration: number,
	dt: number
): void {
	let [ax, ay, most] = [0, 0, 0];
	for (const object of objects) {
		const blackHole = object.kind === 'phenomenon' && object.phenomenon === 'black-hole';
		const level = blackHole ? Math.max(BLACK_HOLE, systemGravity) : systemGravity;
		const gravity = level ? gravityOf(object) : null;
		if (!gravity) continue;
		const [dx, dy] = [object.x - ship.x, object.y - ship.y];
		const distance = Math.hypot(dx, dy);
		const { radius } = object;
		const past = distance - radius;
		if (!distance || past >= gravity.reach) continue;
		const share = (past > 0 ? 1 - past / gravity.reach : distance / radius) ** 2;
		ax += (dx / distance) * gravity.strength * level * share;
		ay += (dy / distance) * gravity.strength * level * share;
		most = Math.max(most, level);
	}
	const total = Math.hypot(ax, ay);
	if (!total) return;
	const kept = Math.min(1, (acceleration * MOST_PULL * most) / total);
	ship.vx += ax * kept * dt;
	ship.vy += ay * kept * dt;
}
