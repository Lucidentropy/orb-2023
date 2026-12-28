import { ownRadius } from '$lib/data/orbitalVelocity/planets';
import type { AnomalyId, PhenomenonId, SystemObject } from '$lib/types/orbitalVelocity';

/** How badly something throws a ship's instruments off at its middle, 0 to 1, and how far out it starts, in pixels. */
interface Distorting {
	strength: number;
	reach: number;
}

/** How far a black hole's effect reaches from its middle, in the radii its file has. */
const HOLE_REACH = 3;
const PHENOMENA: Partial<Record<PhenomenonId, (radius: number) => Distorting>> = {
	'black-hole': (radius) => ({ strength: 1, reach: radius * HOLE_REACH }),
	microquasar: (radius) => ({ strength: 1, reach: radius * HOLE_REACH }),
	'neutron-star': () => ({ strength: 0.75, reach: 900 })
};
/** How much faster than evenly it grows on the way in, so that it's only bad up close. */
const CURVE = 1.5;

const ANOMALY: Distorting = { strength: 0.65, reach: 1500 };
const MILD: Partial<Record<AnomalyId, number>> = { echo: 0.35, whale: 0.45, delorean: 0.5 };
/** The share of an anomaly that instruments feel, for those that are mostly over before they end. */
const FELT: Partial<Record<AnomalyId, number>> = { delorean: 0.38 };
/** The share of an anomaly that it takes to build up, and to fade again. */
const EASE = 0.25;

interface Place {
	x: number;
	y: number;
}

const between = (ship: Place, from: Place) => Math.hypot(from.x - ship.x, from.y - ship.y);

const felt = (away: number, { strength, reach }: Distorting) =>
	strength * Math.max(0, 1 - away / reach) ** CURVE;

/** How far from its middle a ship would be if an object had the radius in its file, and its edge was as close. */
function awayFrom(ship: Place, object: SystemObject): number {
	const [away, own] = [between(ship, object), ownRadius(object)];
	return away < object.radius ? (away * own) / object.radius : away - object.radius + own;
}

/** How badly black holes and neutron stars throw a ship's instruments off where it is, 0 to 1. */
export function distortionNear(ship: Place, objects: SystemObject[]): number {
	let most = 0;
	for (const object of objects) {
		const distorting = object.kind === 'phenomenon' && PHENOMENA[object.phenomenon];
		if (distorting)
			most = Math.max(most, felt(awayFrom(ship, object), distorting(ownRadius(object))));
	}
	return most;
}

/** The same for an anomaly at `from` that's `age` of the way through, 0 to 1. */
export function distortionOf(id: AnomalyId, ship: Place, from: Place, age: number): number {
	const through = age / (FELT[id] ?? 1);
	const now = Math.max(0, Math.min(1, through / EASE, (1 - through) / EASE));
	return now * felt(between(ship, from), { ...ANOMALY, strength: MILD[id] ?? ANOMALY.strength });
}
