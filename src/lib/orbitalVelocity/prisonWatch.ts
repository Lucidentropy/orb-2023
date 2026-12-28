import { chatterLine } from '$lib/data/orbitalVelocity/chatter';
import { prisonIn } from '$lib/data/orbitalVelocity/prisonPlaces';
import { PRISON_RADIO, PRISON_WELCOMES, TOO_CLOSE } from '$lib/data/orbitalVelocity/prisonRadio';
import { between, type Random } from './random';

interface Surroundings {
	/** Whether the pilot can be spoken to: nobody is hailing or fighting them. */
	quiet: boolean;
	/** The colony's planet, if nobody may land there: how far off its middle is, and its radius. */
	colony: { distance: number; radius: number } | null;
	/** The IDs of the guards' ships within reach. */
	guards: string[];
}

/** Something to say, and the ship it comes from, or null for the watch post. */
export interface PrisonCall {
	from: string | null;
	text: string;
}

/** Decides what a pilot hears on the radio in a system with a prison colony. */
export class PrisonWatch {
	private faction: keyof typeof PRISON_WELCOMES | null = null;
	private time = 0;
	private welcome = false;
	private nextClose = 0;
	private near = false;
	private nextTalk = 0;

	constructor(private random: Random = Math.random) {}

	/** Starts over in another system. Only pilots who `jumped` in are welcomed. */
	enter(system: string, jumped: boolean): void {
		this.faction = prisonIn(system)?.faction ?? null;
		this.time = this.nextClose = 0;
		this.welcome = jumped;
		this.near = false;
		this.nextTalk = between(this.random, PRISON_RADIO.firstTalk);
	}

	step(dt: number, { quiet, colony, guards }: Surroundings): PrisonCall | null {
		if (!this.faction) return null;
		this.time += dt;
		const { close, clear, again, late, talk } = PRISON_RADIO;
		if (this.time > late) this.welcome = false;
		const away = colony ? (colony.distance - colony.radius) / colony.radius : Infinity;
		if (away > clear) this.near = false;
		if (!quiet) return null;
		if (this.welcome) {
			if (this.time < PRISON_RADIO.welcome) return null;
			this.welcome = false;
			return { from: null, text: this.pick(PRISON_WELCOMES[this.faction]) };
		}
		if (away < close && !this.near) {
			this.near = true;
			if (this.time >= this.nextClose) {
				this.nextClose = this.time + again;
				return { from: null, text: this.pick(TOO_CLOSE) };
			}
		}
		if (this.time < this.nextTalk || !guards.length) return null;
		this.nextTalk = this.time + between(this.random, talk);
		return { from: this.pick(guards), text: chatterLine('guard', 'warship') };
	}

	private pick<T>(list: T[]): T {
		return list[Math.floor(this.random() * list.length)];
	}
}
