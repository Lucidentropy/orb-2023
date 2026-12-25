import {
	HUNTER_CHANCE,
	HUNTER_DISTANCE,
	HUNTER_FIRST_WAIT,
	HUNTER_RAID,
	HUNTER_SQUADS,
	HUNTER_WAIT,
	RAID_SQUADS,
	type HunterSquad
} from '$lib/data/orbitalVelocity/hunters';
import { browserStorage } from './browserStorage';

/** Kept in this browser only, as it's for trying out fights. */
const STORAGE_KEY = 'orbital-velocity-hunted';

const between = ([low, high]: [number, number]) => low + Math.random() * (high - low);

function stored(): boolean {
	try {
		return browserStorage().getItem(STORAGE_KEY) === '1';
	} catch {
		return false;
	}
}

/** Whether the pilot has a price on them, and when the next squad of hunters may come for them. */
export class Hunted {
	on: boolean;
	private wait = between(HUNTER_FIRST_WAIT);
	private raids = Math.floor(Math.random() * RAID_SQUADS.length);

	constructor(allowed: boolean) {
		this.on = allowed && stored();
	}

	/** Turns it on or off. Returns whether it's on now. */
	toggle(): boolean {
		this.on = !this.on;
		try {
			if (this.on) browserStorage().setItem(STORAGE_KEY, '1');
			else browserStorage().removeItem(STORAGE_KEY);
		} catch {
			// Then it only lasts until the page closes.
		}
		this.arrived();
		return this.on;
	}

	/** Starts the wait over, as on arriving in a system. */
	arrived(): void {
		this.wait = between(HUNTER_FIRST_WAIT);
	}

	/**
	 * Counts down while the player is out in space with nobody after them. Returns a squad when one
	 * turns up, and how far from the player it drops out of hyperspace. In `lawless` space squads come
	 * whether or not anyone has put a price on the player, and a `raid` brings the heavy squads, always
	 * and sooner, with the patience they have.
	 */
	step(
		dt: number,
		free: boolean,
		lawless = false,
		raid = false
	): { squad: HunterSquad; distance: number; patience?: number } | null {
		if ((!this.on && !lawless && !raid) || !free) return null;
		if (raid) this.wait = Math.min(this.wait, HUNTER_RAID.wait[1]);
		this.wait -= dt;
		if (this.wait > 0) return null;
		this.wait = between(raid ? HUNTER_RAID.wait : HUNTER_WAIT);
		if (!raid && Math.random() >= HUNTER_CHANCE) return null;
		const squads = raid ? RAID_SQUADS : HUNTER_SQUADS;
		// A raid works through its squads in turn, so each kind shows up.
		const squad =
			squads[raid ? this.raids++ % squads.length : Math.floor(Math.random() * squads.length)];
		const distance = between(HUNTER_DISTANCE);
		return raid ? { squad, distance, patience: HUNTER_RAID.patience } : { squad, distance };
	}
}
