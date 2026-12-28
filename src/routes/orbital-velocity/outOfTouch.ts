/** How long the server can be silent before the ships it moves start to fade, in seconds. */
const PATIENCE = 3;
const FADE_OUT = 1.5;
const FADE_IN = 1;

/** Fades out the ships that the server moves while it can't be reached, and back in once it can. */
export class OutOfTouch {
	private silent = 0;
	/** How much shows of a ship that turns up now, 0 to 1. */
	private level = 1;
	private levels = new Map<string, number>();

	/**
	 * `waited` is how long the server has been late with an answer in seconds, or null without a
	 * connection. Ships that are `flownHere` still move, so they stay.
	 */
	step(dt: number, waited: number | null, flownHere: (id: string) => boolean): void {
		this.silent = waited ?? this.silent + dt;
		const lost = this.silent >= PATIENCE;
		const fade = (level: number, out: boolean) =>
			Math.max(0, Math.min(1, level + (out ? -dt / FADE_OUT : dt / FADE_IN)));
		this.level = fade(this.level, lost);
		for (const [id, level] of this.levels) this.levels.set(id, fade(level, lost && !flownHere(id)));
	}

	/** Starts to keep track of a ship if it's new. Returns how much of it to draw, 0 to 1. */
	see(id: string, flownHere: boolean): number {
		if (!this.levels.has(id)) this.levels.set(id, flownHere ? 1 : this.level);
		return this.levels.get(id)!;
	}

	/** How much of a ship to draw, 0 to 1. */
	shown(id: string): number {
		return this.levels.get(id) ?? this.level;
	}

	keep(ids: Set<string>): void {
		for (const id of this.levels.keys()) if (!ids.has(id)) this.levels.delete(id);
	}

	clear(): void {
		this.levels.clear();
	}
}
