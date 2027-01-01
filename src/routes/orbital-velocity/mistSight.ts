/** Seconds a ship takes to fade into the gas or out of it. */
const FADES = 0.7;
/** How much further than it came into sight a ship has to get to be lost again. */
const KEEPS = 1.12;

/** Which ships the pilot can make out where thick gas is all around. */
export class MistSight {
	/** How much of each ship shows, 0 to 1. Those that aren't in here show in full. */
	private clear = new Map<string, number>();

	/** Moves on how well a ship shows that's this far off, with its hull, where pilots see as far as `sight`. */
	step(id: string, dt: number, away: number, sight: number): void {
		const shown = this.of(id);
		const sees = away < sight * (shown > 0.5 ? KEEPS : 1);
		const now = Math.max(0, Math.min(1, shown + (sees ? dt : -dt) / FADES));
		if (now === 1) this.clear.delete(id);
		else this.clear.set(id, now);
	}

	of(id: string): number {
		return this.clear.get(id) ?? 1;
	}

	hides(id: string): boolean {
		return this.of(id) < 0.4;
	}

	forget(): void {
		this.clear.clear();
	}
}
