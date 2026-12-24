import { motionOf } from '$lib/data/orbitalVelocity/orbits';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { internalsAfter } from '$lib/data/orbitalVelocity/shipLoss';
import type { ShipState, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { launchPod, POD, stepPod } from './escapePod';
import { closestLandable } from './targeting';

/** Seconds from the ship's last blast until the pilot can respawn, and the longest the blast is waited for. */
const MOURNED = 1.6;
const LONGEST_BREAKUP = 10;
/** How far off the edge of a port a ship comes back. */
const PORT_ROOM = 60;

/** The own ship from when it starts to break up until the pilot respawns. */
export class OwnDeath {
	/** What the pilot left in, if the ship had one. */
	readonly pod: ShipState | null;
	private age = 0;
	/** Seconds since the last blast, or null until it goes off. */
	private since: number | null = null;

	constructor(ship: ShipState, hasPod: boolean) {
		this.pod = hasPod ? launchPod(ship) : null;
	}

	/** One from an earlier visit that the pilot hadn't respawned from, with the pod at rest. */
	static over(ship: ShipState, hasPod: boolean): OwnDeath {
		const death = new OwnDeath(ship, hasPod);
		if (death.pod) Object.assign(death.pod, { vx: 0, vy: 0, thrust: false });
		death.age = POD.seconds;
		death.since = MOURNED;
		return death;
	}

	/** The last blast has gone off, so there's no ship left. */
	get gone(): boolean {
		return this.since !== null;
	}

	/** The breakup is over, and the pod has flown clear if there is one. */
	get ready(): boolean {
		return (this.since ?? 0) >= MOURNED && (!this.pod || this.age >= POD.seconds);
	}

	get internals(): number {
		return internalsAfter(!!this.pod);
	}

	blast(): void {
		this.since ??= 0;
	}

	step(dt: number): void {
		this.age += dt;
		if (this.since !== null) this.since += dt;
		else if (this.age > LONGEST_BREAKUP) this.blast();
		if (this.pod) stepPod(this.pod, this.age, dt);
	}
}

/** The closest port to a place that `allows` the pilot to land, or null if the system has none. */
export function portToReturnTo(
	objects: SystemObject[],
	from: ShipState,
	allows: (port: SystemObject) => boolean
): SystemObject | null {
	return closestLandable(
		objects.filter((object) => object.landable && !object.gateway && allows(object)),
		from
	);
}

export interface ReturnPlace {
	system: StarSystem;
	port: SystemObject;
}

/**
 * Where a pilot comes back: a pod makes for the closest port, and without one it's the last port
 * they landed at. Either stands in for the other when there isn't one.
 */
export const placeToReturnTo = (
	hasPod: boolean,
	closest: ReturnPlace | null,
	last: ReturnPlace | null
): ReturnPlace | null => (hasPod ? (closest ?? last) : (last ?? closest));

/** Puts a ship just off a port, on the side it was on, keeping up with it. */
export function putBeside(ship: ShipState, port: SystemObject): void {
	const angle = Math.atan2(ship.x - port.x, port.y - ship.y);
	const off = port.radius + SHIPS[ship.shipClass].stats.length / 2 + PORT_ROOM;
	const { vx, vy } = motionOf(port);
	Object.assign(ship, {
		x: port.x + Math.sin(angle) * off,
		y: port.y - Math.cos(angle) * off,
		vx,
		vy
	});
}
