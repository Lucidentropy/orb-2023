import { motionOf, placeAt, type Place } from '$lib/data/orbitalVelocity/orbits';
import { isBlackHole } from '$lib/data/orbitalVelocity/phenomena';
import type { SystemObject } from '$lib/types/orbitalVelocity';

/** How far ahead to look for a port to come back into view, in seconds. */
const LONGEST = 900;

/** Whether nothing shows through an object. Stations are too open to hide much. */
const isSolid = (object: SystemObject): boolean => object.kind === 'planet' || isBlackHole(object);

const placeOf = (object: SystemObject): Place => ({
	x: object.x,
	y: object.y,
	depth: motionOf(object).depth
});

function hiddenBy(
	port: SystemObject,
	objects: SystemObject[],
	where: (object: SystemObject) => Place
): SystemObject | null {
	const { x, y, depth } = where(port);
	return (
		objects.find((object) => {
			if (object === port || !isSolid(object) || object.radius < port.radius) return false;
			const at = where(object);
			return at.depth > depth && Math.hypot(at.x - x, at.y - y) < object.radius;
		}) ?? null
	);
}

/** The planet, star or black hole that a port is behind, once it covers the middle of it. */
export const occluderOf = (port: SystemObject, objects: SystemObject[]): SystemObject | null =>
	hiddenBy(port, objects, placeOf);

/** The way from the middle of `front` to where a port comes out from behind it, or null if it won't for long. */
export function wayOut(
	port: SystemObject,
	front: SystemObject,
	objects: SystemObject[],
	now: number
): { x: number; y: number } | null {
	for (let seconds = 1; seconds <= LONGEST; seconds++) {
		const where = (object: SystemObject) => placeAt(object, objects, now + seconds * 1000);
		if (hiddenBy(port, objects, where)) continue;
		const [from, to] = [where(front), where(port)];
		const [x, y] = [to.x - from.x, to.y - from.y];
		const length = Math.hypot(x, y) || 1;
		return { x: x / length, y: y / length };
	}
	return null;
}
