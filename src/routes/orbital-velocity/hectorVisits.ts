import {
	HECTOR_CALL,
	HECTOR_CHASE,
	HECTOR_FOLLOW,
	HECTOR_REACH,
	HECTOR_WAIT
} from '$lib/data/orbitalVelocity/hector';

/** Kept in this browser only, as registering is a joke and not part of a pilot's save. */
const STORAGE_KEY = 'orbital-velocity-hector';
const DAY_MS = 24 * 3600_000;
const SAVE_EVERY = 60;

const between = ([low, high]: [number, number]) => low + Math.random() * (high - low);
const waitFor = (wait: keyof typeof HECTOR_WAIT) => between(HECTOR_WAIT[wait]) * 3600;

interface Trial {
	/** When the trial started, in milliseconds since 1970. */
	since: number;
	registered: boolean;
	/** Seconds of quiet flying until her next visit. */
	wait: number;
}

function stored(): Trial {
	try {
		const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
		if (Number.isFinite(saved?.since))
			return {
				since: saved.since,
				registered: saved.registered === true,
				wait: Number.isFinite(saved.wait) ? saved.wait : waitFor('first')
			};
	} catch {
		// Then the trial starts today.
	}
	return { since: Date.now(), registered: false, wait: waitFor('first') };
}

/** What Hector does next: drop into the system, call the pilot, or leave for one of three reasons. */
export type HectorCue = 'arrive' | 'call' | 'answered' | 'ignored' | 'lost';

/** Has Cap'n Hector come by now and then to ask the pilot to register, until they do. */
export class HectorVisits {
	/** The ID of Hector's ship while she's around. */
	ship: string | null = null;
	private trial = stored();
	private phase: 'away' | 'coming' | 'calling' = 'away';
	/** Seconds left of whichever phase it is. */
	private left = this.trial.wait;
	private talked = false;
	private followed = false;

	/** Set while she has been sent for and hasn't come yet. */
	summoned = false;

	/** `keeps` is whether the trial is saved, which it isn't in the Sandbox. */
	constructor(private readonly keeps = true) {
		this.save();
	}

	get registered(): boolean {
		return this.trial.registered;
	}

	/** Which day of the trial it is, from 1. */
	day(now = Date.now()): number {
		return Math.max(0, Math.floor((now - this.trial.since) / DAY_MS)) + 1;
	}

	/** The pilot opened the channel to Hector, who leaves once it's closed. */
	answered(): void {
		if (this.phase === 'away') return;
		this.phase = 'calling';
		this.talked = true;
	}

	register(): void {
		this.trial.registered = true;
		this.save();
	}

	/** Has Hector turn up as soon as there's a quiet moment, registered or not. */
	summon(): void {
		if (this.phase !== 'away') return;
		this.trial.registered = false;
		this.summoned = true;
		this.left = 0;
	}

	/** The pilot left the system. If Hector hadn't had her say yet, she comes after them once. */
	leftSystem(): void {
		if (this.phase !== 'away') this.leave(!this.talked);
	}

	/**
	 * `free` is whether the pilot is out in space with nothing else going on, `distance` how far off
	 * Hector is, or null once her ship is gone, and `talking` whether the channel to her is open.
	 */
	step(
		dt: number,
		{ free, distance, talking }: { free: boolean; distance: number | null; talking: boolean }
	): HectorCue | null {
		if (this.phase === 'away') {
			if (!free || this.registered) return null;
			this.left -= dt;
			if (this.left > 0) {
				if (!this.followed && this.trial.wait - this.left >= SAVE_EVERY) this.keepWait(this.left);
				return null;
			}
			this.summoned = false;
			this.keepWait(waitFor('again'));
			this.phase = 'coming';
			this.left = HECTOR_CHASE;
			this.talked = false;
			return 'arrive';
		}
		if (distance === null) {
			this.leave(!this.talked);
			return null;
		}
		if (talking) return null;
		if (this.talked) return this.leave(false, 'answered');
		this.left -= dt;
		if (this.phase === 'coming' && distance < HECTOR_REACH) {
			this.phase = 'calling';
			this.left = HECTOR_CALL;
			return 'call';
		}
		if (this.left > 0) return null;
		return this.phase === 'coming' ? this.leave(true, 'lost') : this.leave(false, 'ignored');
	}

	private leave(missed: boolean, cue: HectorCue | null = null): HectorCue | null {
		this.phase = 'away';
		this.followed = missed && !this.followed;
		this.left = this.followed ? between(HECTOR_FOLLOW) : this.trial.wait;
		return cue;
	}

	private keepWait(wait: number): void {
		this.trial.wait = wait;
		this.save();
	}

	private save(): void {
		if (!this.keeps) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this.trial));
		} catch {
			// Then it only lasts until the page closes.
		}
	}
}
