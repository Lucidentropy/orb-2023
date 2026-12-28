import type { StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { restingPlace } from './orbits';
import { isBlackHole, isSun } from './phenomena';
import { SYSTEM_EDGE, SYSTEM_RADIUS } from './space';

/** How big a star counts as, in pixels. What's small but heavy, or a cloud, has a size of its own. */
function starSize(object: SystemObject): number {
	if (object.kind === 'phenomenon') return SYSTEM_EDGE.heavy[object.phenomenon] ?? object.radius;
	if (object.kind !== 'planet' || object.surface.type !== 'star') return object.radius;
	return object.radius * (1 + object.surface.companion);
}

/** How far from the middle of the system an object's own middle can get. */
function farthest(object: SystemObject, objects: SystemObject[]): number {
	const { orbit } = object;
	if (!orbit) {
		const { x, y } = restingPlace(object);
		return Math.hypot(x, y);
	}
	const parent = objects.find(({ id }) => id === orbit.parent);
	return orbit.distance + (parent ? farthest(parent, objects) : 0);
}

/**
 * How far from the middle of a system ships can go. The bigger its largest star, the farther, and
 * without one it's farther still. There's always some room past everything that's in it.
 */
export function systemRadius(system: StarSystem | null): number {
	if (!system) return SYSTEM_RADIUS;
	const { objects, radius } = system;
	const { usualStar, least, starless, room } = SYSTEM_EDGE;
	const stars = objects.filter((object) => isSun(object) || isBlackHole(object)).map(starSize);
	const open = stars.length
		? Math.max(least, SYSTEM_RADIUS * Math.sqrt(Math.max(...stars) / usualStar))
		: starless;
	const taken = objects.map((object) => farthest(object, objects) + object.radius + room);
	return Math.round(Math.max(radius ?? open, ...taken));
}
