export const INSPECTIONS = {
	/** Seconds after the pilot is out in space before the first patrol jumps in, and between the rest. */
	first: 1,
	gap: 6,
	/** Seconds a patrol gets to finish, and how long it stays after that. */
	patience: 25,
	lingers: 2,
	/** How far off one arrives, in pixels. */
	arrives: 700
};

/** What should happen now: another patrol comes, or the one that's here leaves. */
type InspectionCue = { do: 'come' } | { do: 'leave'; id: string };

/**
 * Patrols that come up to the pilot one after the other to look through the hold, on a job where they
 * always do. The pilot can't jump out before the first one in a system is done.
 */
export class Inspections {
	private sent = 0;
	private wait = INSPECTIONS.first;
	private here: { id: string; left: number; done: boolean } | null = null;
	private due = false;
	private told = '';

	/** Moves things on. `most` is how many patrols come in this system. */
	step(dt: number, most: number): InspectionCue | null {
		this.due = this.sent < Math.min(1, most);
		if (this.here) {
			this.here.left -= dt;
			if (this.here.left > 0) return null;
			const { id } = this.here;
			this.here = null;
			this.wait = INSPECTIONS.gap;
			return { do: 'leave', id };
		}
		if (this.sent >= most) return null;
		this.wait -= dt;
		return this.wait > 0 ? null : { do: 'come' };
	}

	came(id: string): void {
		this.sent++;
		this.due = false;
		this.here = { id, left: INSPECTIONS.patience, done: false };
	}

	/** Whether a patrol is looking for the first time, and not again after losing the pilot. */
	began(id: string): boolean {
		if (this.told === id) return false;
		this.told = id;
		return true;
	}

	/** A patrol has seen all there is to see. */
	finished(id: string): void {
		if (this.here?.id !== id) return;
		this.here.done = true;
		this.here.left = INSPECTIONS.lingers;
	}

	/** Whether the pilot has to wait for the first patrol here. */
	get holding(): boolean {
		return this.due || (this.sent === 1 && !!this.here && !this.here.done);
	}

	clear(): void {
		this.sent = 0;
		this.wait = INSPECTIONS.first;
		this.here = null;
		this.due = false;
	}
}
