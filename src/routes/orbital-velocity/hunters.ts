import {
	HUNTER_CHANCE,
	HUNTER_DISTANCE,
	HUNTER_FIRST_WAIT,
	HUNTER_SQUADS,
	HUNTER_WAIT,
	type HunterSquad
} from '$lib/data/orbitalVelocity/hunters';

/** Kept in this browser only, as it's for trying out fights. */
const STORAGE_KEY = 'orbital-velocity-hunted';

const between = ([low, high]: [number, number]) => low + Math.random() * (high - low);

function stored(): boolean {
	try {
		return localStorage.getItem(STORAGE_KEY) === '1';
	} catch {
		return false;
	}
}

/** Whether the pilot has a price on them, and when the next squad of hunters may come for them. */
export class Hunted {
	on = stored();
	private wait = between(HUNTER_FIRST_WAIT);

	/** Turns it on or off. Returns whether it's on now. */
	toggle(): boolean {
		this.on = !this.on;
		try {
			if (this.on) localStorage.setItem(STORAGE_KEY, '1');
			else localStorage.removeItem(STORAGE_KEY);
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
	 * whether or not anyone has put a price on the player.
	 */
	step(
		dt: number,
		free: boolean,
		lawless = false
	): { squad: HunterSquad; distance: number } | null {
		if ((!this.on && !lawless) || !free) return null;
		this.wait -= dt;
		if (this.wait > 0) return null;
		this.wait = between(HUNTER_WAIT);
		if (Math.random() >= HUNTER_CHANCE) return null;
		const squad = HUNTER_SQUADS[Math.floor(Math.random() * HUNTER_SQUADS.length)];
		return { squad, distance: between(HUNTER_DISTANCE) };
	}
}
