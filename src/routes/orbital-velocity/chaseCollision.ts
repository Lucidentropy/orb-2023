import { motionOf } from '$lib/data/orbitalVelocity/orbits';
import type { Planet, ShipState, SystemObject } from '$lib/types/orbitalVelocity';

type Point = Pick<ShipState, 'x' | 'y'>;

/** Stops the inward component of a sweep against a planet, including a step that crosses it. */
export function stopAtPlanet(
	ship: ShipState,
	from: Point,
	objects: SystemObject[],
	clearance: (planet: Planet) => number
): void {
	const dx = ship.x - from.x;
	const dy = ship.y - from.y;
	const travel = dx * dx + dy * dy;
	if (!travel) return;
	let first: Planet | null = null;
	let fraction = 1;
	for (const object of objects) {
		if (object.kind !== 'planet' || object.gateway) continue;
		const x = from.x - object.x;
		const y = from.y - object.y;
		const toward = x * dx + y * dy;
		if (toward >= 0) continue;
		const outer = object.radius + clearance(object);
		// If chase view starts inside a body, allow the ship to fly back out from where it is.
		const outside = Math.max(0, x * x + y * y - outer * outer);
		const crossing = toward * toward - travel * outside;
		if (crossing <= 0) continue;
		const at = outside / (-toward + Math.sqrt(crossing));
		if (at >= fraction) continue;
		first = object;
		fraction = at;
	}
	if (!first) return;
	const x = from.x + dx * fraction;
	const y = from.y + dy * fraction;
	const gap = Math.hypot(x - first.x, y - first.y);
	const nx = (x - first.x) / gap;
	const ny = (y - first.y) / gap;
	const travelIn = Math.min(0, dx * nx + dy * ny);
	ship.x = x + (dx - travelIn * nx) * (1 - fraction);
	ship.y = y + (dy - travelIn * ny) * (1 - fraction);
	const motion = motionOf(first);
	const velocityIn = Math.min(0, (ship.vx - motion.vx) * nx + (ship.vy - motion.vy) * ny);
	ship.vx -= velocityIn * nx;
	ship.vy -= velocityIn * ny;
}
