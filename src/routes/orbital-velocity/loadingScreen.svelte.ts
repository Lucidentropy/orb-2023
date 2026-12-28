import { untrack } from 'svelte';
import { isCalm } from './graphics';

/** Milliseconds it takes to go black, to show the full bar at the end, and to clear again. */
export const DARKEN_MS = 400;
const FULL_MS = 500;
export const CLEAR_MS = 700;
/** The longest to wait for the screen to say it's black. */
const DARKEN_AT_MOST_MS = 2500;
/** A few frames in a row have to come this fast before the screen clears, unless that takes too long. */
const SMOOTH_MS = 40;
const SMOOTH_FRAMES = 4;
const PATIENCE_MS = 1000;

/** Something that's loading behind the loading screen. */
export interface Cover {
	/** Resolves once nothing behind the screen can be seen, which is when the slow work should start. */
	black: Promise<void>;
	/** Says how far along it is, from 0 to 1, and what it's doing if that has changed. */
	report: (share: number, label?: string) => void;
	/** It's done, or was called off. Calling it again does nothing. */
	lift: () => void;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Waits until the browser draws without stutters. */
async function smooth() {
	let waiting = true;
	const frames = new Promise<void>((resolve) => {
		let last = performance.now();
		let good = 0;
		requestAnimationFrame(function check(now) {
			good = now - last < SMOOTH_MS ? good + 1 : 0;
			last = now;
			if (good >= SMOOTH_FRAMES) resolve();
			else if (waiting) requestAnimationFrame(check);
		});
	});
	await Promise.race([frames, wait(PATIENCE_MS)]);
	waiting = false;
}

/** The one loading screen of the game. It stays black for as long as anything has it covered. */
class LoadingScreen {
	phase = $state<'off' | 'darkening' | 'black' | 'clearing'>('off');
	label = $state('');
	progress = $state(0);
	#shares = new Map<Cover, number>();
	#black = Promise.resolve();
	/** Called by the screen once it has finished going black. */
	darkened = () => {};
	/** Goes up whenever the screen has to do something else than it was about to. */
	#turn = 0;

	/** Going black, or black already. What's behind it can stop drawing. */
	get hiding(): boolean {
		return this.phase === 'darkening' || this.phase === 'black';
	}

	/** Goes black, or stays it, until the cover is lifted. `atOnce` skips the fade. */
	cover(label: string, atOnce = false): Cover {
		return untrack(() => {
			if (atOnce && this.phase === 'off') {
				this.#turn++;
				this.phase = 'black';
				this.progress = 0;
				this.#black = Promise.resolve();
			} else if (this.phase === 'off' || this.phase === 'clearing') this.#black = this.#darken();
			else if (this.phase === 'black') this.#turn++;
			this.label = label;
			const cover: Cover = {
				black: this.#black,
				report: (share, now = label) => {
					if (!this.#shares.has(cover)) return;
					this.#shares.set(cover, share);
					this.label = now;
					this.progress = Math.max(
						untrack(() => this.progress),
						Math.min(...this.#shares.values())
					);
				},
				lift: () => {
					if (!this.#shares.delete(cover) || this.#shares.size) return;
					if (untrack(() => this.phase) === 'black') void this.#clear();
				}
			};
			this.#shares.set(cover, 0);
			return cover;
		});
	}

	async #darken() {
		this.#turn++;
		this.phase = 'darkening';
		this.progress = 0;
		const shown = new Promise<void>((resolve) => (this.darkened = resolve));
		await Promise.race([shown, wait(isCalm() ? 50 : DARKEN_AT_MOST_MS)]);
		this.phase = 'black';
		if (!this.#shares.size) void this.#clear();
	}

	async #clear() {
		const turn = ++this.#turn;
		this.progress = 1;
		await Promise.all([wait(isCalm() ? 0 : FULL_MS), smooth()]);
		if (turn !== this.#turn) return;
		this.phase = 'clearing';
		await wait(isCalm() ? 0 : CLEAR_MS);
		if (turn === this.#turn) this.phase = 'off';
	}
}

export const loadingScreen = new LoadingScreen();
