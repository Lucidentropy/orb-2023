import { readSpawnCommands } from '$lib/data/orbitalVelocity/spawning';
import type { SandboxUntil, ShipClassId, SpawnCommand } from '$lib/types/orbitalVelocity';
import type { RosterShip } from './npcCombat';

/** The longest the game moves on at once, in seconds. Longer steps would let shots pass through ships. */
const STEP = 1 / 60;
/** The most time a frame spends on catching up, in ms, so the picture keeps moving at any speed. */
const FRAME_BUDGET = 30;
/** How long a run goes on before the browser gets a turn, in ms. */
const RUN_CHUNK = 30;
/** Seconds of game time between checks of a condition that was handed in as a function. */
const CHECK_EVERY = 0.25;
const MOST_NEWS = 200;
/** How many of the latest things the game said are kept. */
const KEPT_LINES = 12;
/** Milliseconds between looks at whether something has loaded. */
const WAIT_MS = 40;

const MOST_SPEED = 20;
/** Seconds of game time a run lasts unless told, and at most. */
const RUN_SECONDS = 60;
const MOST_RUN = 3600;
/** Seconds in the real world before a run gives up, so that whoever waits for it gets an answer. */
const PATIENCE = 20;

/** Who is still in a fight. `coming` are on their way in. */
export interface Standing {
	enemies: number;
	allies: number;
	coming: number;
}

/** What's in the Sandbox right now. Shields and hulls are 0 to 1. */
export interface SandboxReport {
	player: {
		ship: ShipClassId;
		state: 'fine' | 'no power' | 'breaking up';
		shield: number;
		hull: number;
		fuel: number;
		x: number;
		y: number;
		speed: number;
	};
	standing: Standing;
	ships: RosterShip[];
}

export interface RunOrder {
	/** Seconds of game time. */
	seconds?: number;
	/** What ends it sooner. */
	until?: SandboxUntil | ((report: SandboxReport) => boolean);
	/** Ships to bring in first, written like the `spawn` command. */
	spawn?: Partial<SpawnCommand>[];
	/** Keeps the player, their craft and their escorts out of it: hostile ships go for spawned allies. */
	spectate?: boolean;
	/** Goes on at the speed it had instead of pausing at the end. */
	resume?: boolean;
	/** Seconds in the real world it may take. */
	patience?: number;
	/** Flies the player's ship, called before every step. */
	pilot?: () => void;
}

export interface RunResult extends SandboxReport {
	/** Why it ended. `slow` ran out of real time, and `idle` had no fight to wait for. */
	ended: 'time' | 'fight' | 'down' | 'news' | 'condition' | 'stopped' | 'slow' | 'idle';
	/** Game seconds that went by, and how many times faster than real time that was. */
	seconds: number;
	pace: number;
	/** Shots that hit a ship, by weapon. */
	hits: Record<string, number>;
	/** What the game told the player, and when. */
	news: { at: number; text: string }[];
}

type Winner = 'allies' | 'enemies' | 'nobody';

export interface TrialsResult {
	/** Fewer than asked for if it ran out of real time. */
	fights: number;
	wins: Record<Winner, number>;
	/** Game seconds a fight took. */
	seconds: { mean: number; least: number; most: number };
	/** Ships left standing on average. */
	left: { enemies: number; allies: number };
	hits: Record<string, number>;
	each: { winner: Winner; seconds: number; enemies: number; allies: number }[];
}

interface Game {
	/** Moves everything on without drawing it. */
	advance(dt: number): void;
	report(): SandboxReport;
	standing(): Standing;
	spawn(commands: SpawnCommand[]): void;
	/** Takes every ship away, puts those `placed` in the scene back if wanted, and the player's at 100%. */
	reset(placed: boolean): void;
	spectate(on: boolean): void;
	/** Whether it can't go on until something has loaded. */
	waiting(): boolean;
}

const round = (value: number) => Math.round(value * 10) / 10;

/** Lets the browser draw and answer. Unlike a timer, it isn't slowed down in a hidden tab. */
const turn = () =>
	new Promise<void>((resolve) => {
		const { port1, port2 } = new MessageChannel();
		port1.onmessage = () => {
			port1.close();
			resolve();
		};
		port2.postMessage(null);
	});

function readSpawns(spawn: RunOrder['spawn']): SpawnCommand[] {
	if (!spawn?.length) return [];
	const read = readSpawnCommands(spawn.map((one) => ({ do: 'spawn', ...one })));
	if (typeof read === 'string') throw new Error(read);
	return read;
}

/** The clock the game runs on, which only ever changes on the dev machine: speed, pausing and running ahead. */
export class TimeControl {
	speed = $state(1);
	/** Running ahead, and how far that is in seconds. */
	busy = $state(false);
	done = $state(0);
	/** How many times real time it manages, which falls behind `speed` in a big fight. */
	pace = 1;
	private stopped = false;
	/** Milliseconds the game is ahead of the real clock, or behind it. */
	private gained = 0;
	/** The game's time while it isn't following the real clock. */
	private held: number | null = null;
	private gone = 0;
	private hits: Record<string, number> = {};
	private news: RunResult['news'] = [];

	/** What the game and other ships said last. */
	heard: string[] = [];

	constructor(private game: Game) {}

	/** Like `performance.now()`, for anything in the game that times itself. */
	now(): number {
		return this.held ?? performance.now() + this.gained;
	}

	/** Like `Date.now()`, for where objects are on their orbits. */
	date(): number {
		return Date.now() + (this.now() - performance.now());
	}

	setSpeed(speed: number): void {
		this.speed = Math.max(0, Math.min(MOST_SPEED, speed));
	}

	report(): SandboxReport {
		return this.game.report();
	}

	/** Catches up on `real` seconds at the current speed. Returns what's left for the frame that's drawn, 0 when paused. */
	frame(real: number): number {
		if (this.busy) return 0;
		if (this.speed === 1) {
			if (this.held !== null) this.gained = this.held - performance.now();
			this.held = null;
			this.pace = 1;
			return real;
		}
		this.held ??= this.now();
		const began = performance.now();
		let left = real * this.speed;
		let gone = 0;
		while (left > STEP) {
			this.advance(STEP);
			gone += STEP;
			left -= STEP;
			// What it can't keep up with is dropped.
			if (performance.now() - began > FRAME_BUDGET) left = Math.min(left, STEP);
		}
		this.held += left * 1000;
		if (real) this.pace += ((gone + left) / real - this.pace) * 0.1;
		return left;
	}

	private advance(dt: number): void {
		this.held = this.now() + dt * 1000;
		this.game.advance(dt);
	}

	/** Notes a shot that hit a ship, for the result of a run. */
	hit(weapon: string): void {
		if (this.busy) this.hits[weapon] = (this.hits[weapon] ?? 0) + 1;
	}

	/** Notes something that was said on the radio. */
	hear(text: string): void {
		this.heard = [...this.heard, text].slice(-KEPT_LINES);
	}

	/** Notes something the game told the player. */
	tell(text: string): void {
		this.hear(text);
		if (this.busy && this.news.length < MOST_NEWS) this.news.push({ at: round(this.gone), text });
	}

	/** Ends a run where it is. */
	stop(): void {
		this.stopped = true;
	}

	/** Runs ahead as fast as the computer can, drawing only now and then, and says how things stand after. */
	async run(order: RunOrder = {}): Promise<RunResult> {
		const spawn = readSpawns(order.spawn);
		return this.alone(order, () => {
			if (spawn.length) this.game.spawn(spawn);
			return this.go(order);
		});
	}

	/**
	 * Has the same fight a number of times, each from the start, and adds up how they went. The ships
	 * placed in the scene fight it, or only those in `spawn` if there are any.
	 */
	async trials({
		times = 10,
		patience = PATIENCE,
		...order
	}: RunOrder & { times?: number } = {}): Promise<TrialsResult> {
		const spawn = readSpawns(order.spawn);
		const end = performance.now() + patience * 1000;
		return this.alone(order, async () => {
			const each: TrialsResult['each'] = [];
			const hits: Record<string, number> = {};
			while (each.length < times) {
				const left = (end - performance.now()) / 1000;
				if (left <= 0) break;
				this.game.reset(!spawn.length);
				if (spawn.length) this.game.spawn(spawn);
				const result = await this.go({ ...order, until: 'fight', patience: left });
				if (result.ended === 'idle')
					throw new Error('There is nobody to fight. Give both sides ships');
				if (result.ended === 'slow' || result.ended === 'stopped') break;
				const { enemies, allies } = result.standing;
				const player = !order.spectate && result.player.state === 'fine';
				const winner = !enemies ? 'allies' : allies || player ? 'nobody' : 'enemies';
				each.push({ winner, seconds: result.seconds, enemies, allies });
				for (const [weapon, count] of Object.entries(result.hits))
					hits[weapon] = (hits[weapon] ?? 0) + count;
			}
			const mean = (values: number[]) =>
				round(values.reduce((sum, value) => sum + value, 0) / (values.length || 1));
			const seconds = each.map((one) => one.seconds);
			const wins = { allies: 0, enemies: 0, nobody: 0 };
			for (const { winner } of each) wins[winner]++;
			return {
				fights: each.length,
				wins,
				seconds: {
					mean: mean(seconds),
					least: each.length ? Math.min(...seconds) : 0,
					most: Math.max(0, ...seconds)
				},
				left: {
					enemies: mean(each.map(({ enemies }) => enemies)),
					allies: mean(each.map(({ allies }) => allies))
				},
				hits,
				each
			};
		});
	}

	/** Does one run at a time, with the clock held for it. */
	private async alone<Result>(
		{ spectate = false, resume = false }: RunOrder,
		work: () => Promise<Result>
	): Promise<Result> {
		if (this.busy) throw new Error('Already running ahead');
		this.held ??= this.now();
		this.busy = true;
		this.stopped = false;
		this.game.spectate(spectate);
		try {
			return await work();
		} finally {
			this.game.spectate(false);
			this.busy = false;
			if (!resume) this.speed = 0;
		}
	}

	private async go({
		seconds = RUN_SECONDS,
		until,
		spectate,
		patience = PATIENCE,
		pilot
	}: RunOrder): Promise<RunResult> {
		const { game } = this;
		const most = Math.min(MOST_RUN, seconds);
		const began = performance.now();
		this.hits = {};
		this.news = [];
		this.gone = this.done = 0;
		let nextCheck = 0;
		let chunk = began;

		const over = (): RunResult['ended'] | null => {
			const { gone } = this;
			if (this.stopped) return 'stopped';
			if (until === 'news' && this.news.length) return 'news';
			if (until === 'down' && game.report().player.state !== 'fine') return 'down';
			if (until === 'fight') {
				const { enemies, allies, coming } = game.standing();
				const ours = allies || (!spectate && game.report().player.state === 'fine');
				if (!coming && !(enemies && ours)) return gone ? 'fight' : 'idle';
			}
			if (typeof until === 'function' && gone >= nextCheck) {
				nextCheck = gone + CHECK_EVERY;
				if (until(game.report())) return 'condition';
			}
			if (gone >= most - 1e-6) return 'time';
			return performance.now() - began > patience * 1000 ? 'slow' : null;
		};

		let ended = over();
		while (!ended) {
			if (game.waiting()) {
				await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
				ended = over();
				continue;
			}
			pilot?.();
			const dt = Math.min(STEP, most - this.gone);
			this.gone += dt;
			this.advance(dt);
			if (performance.now() - chunk > RUN_CHUNK) {
				this.done = this.gone;
				await turn();
				chunk = performance.now();
			}
			ended = over();
		}
		this.done = this.gone;
		return {
			ended,
			seconds: round(this.gone),
			pace: round((this.gone * 1000) / Math.max(1, performance.now() - began)),
			hits: this.hits,
			news: this.news,
			...game.report()
		};
	}
}
