import { getContext, setContext } from 'svelte';
import { isCalm } from './graphics';

/** How long the number takes to get where it's going, in ms. */
const ROLL_MS = 900;
/** When the color starts to fade, counted from the start of the roll, and how long that takes. */
const FADE_AT = 2500;
const FADE_MS = 800;

/** The pilot's credits as they're shown everywhere. A change rolls to the new amount, green or red. */
export class CreditCounter {
	shown = $state(0);
	/** What it's rolling to. */
	target = $state(0);
	gained = $state(false);
	/** How strong the color is, from 0 to 1. */
	glow = $state(0);
	private actual: number;
	private held = false;
	private frame = 0;

	constructor(credits: number) {
		this.shown = this.target = this.actual = credits;
	}

	set(credits: number): void {
		this.actual = credits;
		if (!this.held) this.roll();
	}

	/** Keeps what has changed to itself until `release`. */
	hold(): void {
		this.held = true;
	}

	release(): void {
		this.held = false;
		this.roll();
	}

	stop(): void {
		if (this.frame) cancelAnimationFrame(this.frame);
	}

	private roll(): void {
		const from = this.target;
		const change = this.actual - from;
		if (!change) return;
		this.stop();
		this.target = this.actual;
		this.gained = change > 0;
		this.glow = 1;
		this.shown = from;
		const start = performance.now();
		const step = (now: number) => {
			const gone = Math.max(0, now - start);
			const left = isCalm() ? 0 : Math.max(0, 1 - gone / ROLL_MS) ** 3;
			this.shown = Math.round(this.target - change * left);
			this.glow = 1 - Math.min(1, Math.max(0, (gone - FADE_AT) / FADE_MS));
			if (this.glow) this.frame = requestAnimationFrame(step);
		};
		this.frame = requestAnimationFrame(step);
	}
}

const KEY = Symbol('credits');

export const shareCredits = (counter: CreditCounter) => setContext(KEY, counter);
export const sharedCredits = () => getContext<CreditCounter>(KEY);
