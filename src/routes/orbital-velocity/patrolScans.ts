import { hashText } from '$lib/orbitalVelocity/random';
import { LAW } from '$lib/data/orbitalVelocity/law';
import type { FactionId, ShipState } from '$lib/types/orbitalVelocity';

interface Patrol {
	id: string;
	ship: ShipState;
	faction: FactionId;
}

/**
 * Patrols looking through the pilot's hold, as EV's warships do: one that stays close for a few
 * seconds finishes its scan, and each only bothers once a visit.
 */
export class PatrolScans {
	private watching = new Map<string, number>();
	private done = new Set<string>();

	/**
	 * Moves the scans on. `started` is a patrol that has just begun, and `finished` one that has
	 * seen everything in the hold. With `every`, no patrol lets the pilot by.
	 */
	step(
		dt: number,
		patrols: Patrol[],
		me: { x: number; y: number },
		every: boolean
	): { started: Patrol | null; finished: Patrol | null } {
		let started: Patrol | null = null;
		let finished: Patrol | null = null;
		for (const patrol of patrols) {
			const { id, ship } = patrol;
			if (this.done.has(id)) continue;
			if (!every && (hashText(`scan:${id}`) % 100) / 100 >= LAW.scans) continue;
			if (Math.hypot(ship.x - me.x, ship.y - me.y) > LAW.scanReach) {
				this.watching.delete(id);
				continue;
			}
			const before = this.watching.get(id);
			if (before === undefined) started ??= patrol;
			const now = (before ?? 0) + dt;
			this.watching.set(id, now);
			if (now < LAW.scanSeconds) continue;
			this.done.add(id);
			this.watching.delete(id);
			finished ??= patrol;
		}
		return { started, finished };
	}

	clear(): void {
		this.watching.clear();
		this.done.clear();
	}
}
