import type { ObjectOrbit, SystemObject } from '$lib/types/orbitalVelocity';
import { reachWithCompanion } from './planets';
import { ORBIT_GROWTH, PLANET_SIZE, SYSTEM_EDGE } from './space';
import { isAllowed, type NumberControl } from './tuning';

const FULL_TURN = Math.PI * 2;
/** An orbit seen almost edge on is treated as a little rounder when working out a place on it. */
const MIN_SQUASH = 0.1;

type OrbitNumbers = Omit<ObjectOrbit, 'parent'>;

export const ORBIT_CONTROLS: Record<keyof OrbitNumbers, NumberControl> = {
	distance: { label: 'Distance (px)', min: 10, max: SYSTEM_EDGE.starless, step: 1 },
	speed: { label: 'Speed (°/s)', min: -10, max: 10, step: 0.001, degrees: true },
	start: { label: 'Place along it (°)', min: 0, max: 360, step: 1, degrees: true },
	tilt: { label: 'Tilt (°)', min: 0, max: 90, step: 1, degrees: true },
	angle: { label: 'Angle (°)', min: -180, max: 180, step: 1, degrees: true }
};

/** How an object is moving: pixels per second, and how far in front of the system's plane it is. */
interface Motion {
	vx: number;
	vy: number;
	depth: number;
}

const STILL: Motion = { vx: 0, vy: 0, depth: 0 };
const motions = new WeakMap<SystemObject, Motion>();
/** Where objects that orbit would be if they didn't, as `x` and `y` follow the orbit. */
const restingPlaces = new WeakMap<SystemObject, { x: number; y: number }>();

export function motionOf(object: SystemObject): Motion {
	return motions.get(object) ?? STILL;
}

export function restingPlace(object: SystemObject): { x: number; y: number } {
	const { x, y } = restingPlaces.get(object) ?? object;
	return { x, y };
}

/** Starts, changes or ends an object's orbit. Without one, it goes back to its own place. */
export function setOrbit(object: SystemObject, orbit: ObjectOrbit | null): void {
	if (orbit && !restingPlaces.has(object)) restingPlaces.set(object, restingPlace(object));
	if (!orbit) {
		Object.assign(object, restingPlace(object));
		restingPlaces.delete(object);
		motions.delete(object);
	}
	object.orbit = orbit;
}

function parentOf(object: SystemObject, objects: SystemObject[]): SystemObject | undefined {
	return objects.find(({ id }) => id === object.orbit?.parent);
}

/** Whether an object is `other`, or orbits it directly or through others. */
function follows(object: SystemObject, other: SystemObject, objects: SystemObject[]): boolean {
	const parent = parentOf(object, objects);
	return object === other || (!!parent && follows(parent, other, objects));
}

/** What an object can orbit: anything but itself and what orbits it. */
export function possibleParents(object: SystemObject, objects: SystemObject[]): SystemObject[] {
	return objects.filter((other) => !follows(other, object, objects));
}

/** How many times further out than its file says anything around `parent` is. */
const growthAround = (parent: SystemObject | undefined): number =>
	parent?.kind === 'planet' && parent.surface.type !== 'star'
		? 1 + (PLANET_SIZE - 1) * ORBIT_GROWTH
		: 1;

/** How far out an orbit is in the game. The orbit itself keeps the distance from its file. */
export const orbitDistance = (orbit: ObjectOrbit, parent: SystemObject | undefined): number =>
	orbit.distance * growthAround(parent);

/** A point on an orbit, from the middle of it. The near half is the lower one until it's turned. */
function pointOn(orbit: ObjectOrbit, parent: SystemObject | undefined, turned: number) {
	const { tilt, angle } = orbit;
	const distance = orbitDistance(orbit, parent);
	const across = Math.cos(turned) * distance;
	const down = Math.sin(turned) * distance * Math.cos(tilt);
	return {
		x: across * Math.cos(angle) - down * Math.sin(angle),
		y: across * Math.sin(angle) + down * Math.cos(angle),
		depth: Math.sin(turned) * distance * Math.sin(tilt)
	};
}

/**
 * Moves everything that orbits to where it is at a time in ms. It only depends on the clock, so
 * every player sees the same.
 */
export function moveObjects(objects: SystemObject[], time: number): void {
	const moved = new Set<SystemObject>();
	const move = (object: SystemObject) => {
		const { orbit } = object;
		if (!orbit || moved.has(object)) return;
		moved.add(object);
		if (!restingPlaces.has(object)) restingPlaces.set(object, restingPlace(object));
		const parent = parentOf(object, objects);
		if (parent) move(parent);
		const { x, y } = parent ?? { x: 0, y: 0 };
		const around = parent ? motionOf(parent) : STILL;
		const turned = (orbit.start + (orbit.speed * time) / 1000) % FULL_TURN;
		const place = pointOn(orbit, parent, turned);
		const ahead = pointOn(orbit, parent, turned + Math.PI / 2);
		object.x = x + place.x;
		object.y = y + place.y;
		motions.set(object, {
			vx: around.vx + ahead.x * orbit.speed,
			vy: around.vy + ahead.y * orbit.speed,
			depth: around.depth + place.depth
		});
	};
	objects.forEach(move);
}

/** A place in the system, and how far in front of its plane it is. */
export interface Place {
	x: number;
	y: number;
	depth: number;
}

/** Where an object is at a time in ms, without moving it there. */
export function placeAt(object: SystemObject, objects: SystemObject[], time: number): Place {
	const { orbit } = object;
	if (!orbit) return { x: object.x, y: object.y, depth: 0 };
	const parent = parentOf(object, objects);
	const around = parent ? placeAt(parent, objects, time) : { x: 0, y: 0, depth: 0 };
	const place = pointOn(orbit, parent, (orbit.start + (orbit.speed * time) / 1000) % FULL_TURN);
	return {
		x: around.x + place.x,
		y: around.y + place.y,
		depth: around.depth + place.depth
	};
}

/** The orbit changed to go through a point in the system at a time in ms. */
export function orbitThrough(
	orbit: ObjectOrbit,
	objects: SystemObject[],
	point: { x: number; y: number },
	time: number
): ObjectOrbit {
	const parent = objects.find(({ id }) => id === orbit.parent);
	const { x, y } = parent ?? { x: 0, y: 0 };
	const [dx, dy] = [point.x - x, point.y - y];
	const [c, s] = [Math.cos(orbit.angle), Math.sin(orbit.angle)];
	const across = dx * c + dy * s;
	const down = (dy * c - dx * s) / Math.max(MIN_SQUASH, Math.cos(orbit.tilt));
	const { min, max } = ORBIT_CONTROLS.distance;
	const distance = Math.hypot(across, down) / growthAround(parent);
	return {
		...orbit,
		distance: Math.round(Math.min(max, Math.max(min, distance))),
		start: startFor(Math.atan2(down, across), orbit.speed, time)
	};
}

/** Where an orbit has to start to have turned this far at a time in ms. */
function startFor(turned: number, speed: number, time: number): number {
	const start = (turned - (speed * time) / 1000) % FULL_TURN;
	return Number((start < 0 ? start + FULL_TURN : start).toFixed(5)) % FULL_TURN;
}

/** Within this many pixels of the middle of the system, an object counts as being there. */
const MIDDLE = 50;

/**
 * Finds new orbits for what goes around an object that's about to be removed. They follow the path
 * that it had, stay around the middle if it was there, or stop where they are if it stood still.
 */
export function letGo(object: SystemObject, objects: SystemObject[], time: number): SystemObject[] {
	const orphans = objects.filter((other) => parentOf(other, objects) === object);
	const middle = Math.hypot(object.x, object.y) < MIDDLE;
	for (const orphan of orphans) {
		const [x, y] = [Math.round(orphan.x), Math.round(orphan.y)];
		const path = object.orbit ?? (middle ? { ...orphan.orbit!, parent: null } : null);
		setOrbit(orphan, null);
		Object.assign(orphan, { x, y });
		if (path) setOrbit(orphan, orbitThrough(path, objects, { x, y }, time));
	}
	return orphans;
}

/** The orbit at another speed, without the object jumping to another place along it. */
export function withSpeed(orbit: ObjectOrbit, speed: number, time: number): ObjectOrbit {
	const turned = orbit.start + (orbit.speed * time) / 1000;
	return { ...orbit, speed, start: startFor(turned, speed, time) };
}

/** How far anything that moves along with an object can get from its middle. */
function reachOf(object: SystemObject, objects: SystemObject[]): number {
	const orbiting = objects.filter((other) => parentOf(other, objects) === object);
	const reaches = orbiting.map(
		(other) => orbitDistance(other.orbit!, object) + reachOf(other, objects)
	);
	return Math.max(object.radius, ...reaches);
}

export interface SweptArea {
	x: number;
	y: number;
	radius: number;
	/** Whether it's a star or planet that passes through. */
	world?: boolean;
}

/** Circles covering everywhere the objects can ever be, whatever the time. */
export function sweptAreas(objects: SystemObject[]): SweptArea[] {
	return objects.flatMap((object) => {
		const { orbit } = object;
		const world = object.kind === 'planet';
		if (!orbit) return [{ x: object.x, y: object.y, radius: reachWithCompanion(object), world }];
		const parent = parentOf(object, objects);
		// Covered by the parent, which counts everything around it.
		if (parent?.orbit) return [];
		const { x, y } = parent ?? { x: 0, y: 0 };
		const radius = reachOf(object, objects);
		const steps = Math.ceil((FULL_TURN * orbitDistance(orbit, parent)) / radius) + 1;
		return Array.from({ length: steps }, (_, i) => {
			const place = pointOn(orbit, parent, (i / steps) * FULL_TURN);
			return { x: x + place.x, y: y + place.y, radius, world };
		});
	});
}

/** Reads an object's orbit from a request: null for none, or undefined if it's not allowed. */
export function readOrbit(
	value: unknown,
	object: SystemObject,
	objects: SystemObject[]
): ObjectOrbit | null | undefined {
	if (value === null) return null;
	if (!value || typeof value !== 'object') return undefined;
	const given = value as Record<string, unknown>;
	const { parent } = given;
	if (parent !== null && !possibleParents(object, objects).some(({ id }) => id === parent))
		return undefined;
	const controls = Object.entries(ORBIT_CONTROLS);
	if (!controls.every(([key, control]) => isAllowed(control, given[key]))) return undefined;
	const numbers = Object.fromEntries(controls.map(([key]) => [key, given[key]]));
	return { parent, ...numbers } as ObjectOrbit;
}
