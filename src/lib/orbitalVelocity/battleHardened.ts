import { HARDENED } from '$lib/data/orbitalVelocity/shipCareers';

/** How long a commander has been in combat, and the extra damage that gives. */
export class BattleHardened {
	private fighting = 0;
	private quiet = Infinity;

	/** The ship has just dealt or taken damage. */
	hit(): void {
		this.quiet = 0;
	}

	/** Moves it on by `dt` seconds, for a ship that has the bonus and can fight. */
	step(dt: number, able: boolean): void {
		this.quiet += dt;
		if (!able || this.quiet >= HARDENED.rests) this.clear();
		else this.fighting += dt;
	}

	/** The share of extra damage the ship deals. */
	get bonus(): number {
		const steps = Math.floor(this.fighting / HARDENED.every + 1e-6);
		return Math.min(HARDENED.most, steps * HARDENED.step);
	}

	clear(): void {
		this.fighting = 0;
		this.quiet = Infinity;
	}
}
