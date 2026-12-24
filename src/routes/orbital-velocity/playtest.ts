import type { OrbitalVelocityClientMessage } from '$lib/types/orbitalVelocity';
import type { RunOrder, RunResult, TimeControl, TrialsResult } from './timeControl.svelte';

/** Seconds of game time that getting somewhere may take. */
const TRIP_SECONDS = 900;
const FIGHT_SECONDS = 300;
/** Milliseconds the server gets to answer, and between looks at whether it has. */
const ANSWER_MS = 5000;
const LOOK_MS = 50;
/** Radians off the target within which it's worth firing. */
const AIMED = 0.12;
/** How far off the target it closes in from, in pixels, past half the target's length. */
const CLOSE_IN = 260;
/** Pixels past the edge of the jump range that it flies to. */
const PAST_RANGE = 150;

const KEYS = ['left', 'right', 'thrust', 'reverse', 'fire', 'boost'] as const;
export type PlaytestKey = (typeof KEYS)[number] | '1' | '2' | '3' | '4';

/** A place that moves. */
interface Mover {
	x: number;
	y: number;
	vx: number;
	vy: number;
}

/** What playing by command needs of the game. */
export interface PlaytestGame {
	time: TimeControl;
	sandbox: boolean;
	/** Starts the game if it's still on the title screen, past the introduction and the help. */
	begin(): Promise<void>;
	look(): object;
	me: Mover & { angle: number };
	system(): string;
	port(): string | null;
	/** Whether the server has said what's for sale where the ship is landed. */
	served(): boolean;
	/** Goes up with every answer from the server. */
	answers(): number;
	/** Why the server turned down the last thing asked of it, if it did. */
	refused(): string;
	/** Points the autopilot at an object by ID or name, or at a spot. Returns the object's ID. */
	steer(to: string | { x: number; y: number }, land: boolean): string | null;
	/** The autopilot is on, or the shuttle is under way. */
	underWay(): boolean;
	takeOff(): void;
	/** Sets a course and returns the systems on the way. */
	course(system: string): string[];
	jumpDistance(): number;
	jump(): void;
	jumping(): boolean;
	aim(id: string): void;
	/** The ship that's targeted while it can still fight, with half its length. */
	quarry(): (Mover & { reach: number }) | null;
	/** Picks the closest hostile ship. */
	nextHostile(): void;
	/** Pixels per second of the ship's main gun's shots, and how far they get. */
	gun(): { speed: number; reach: number };
	press(key: PlaytestKey, down: boolean): void;
	release(): void;
	/** Presses Respawn, or Respawn here, once the window about a lost ship is open. */
	respawn(here: boolean): void;
	/** Breaks the ship up, with an escape pod or as it's fitted. */
	destroy(pod: boolean): void;
	hail(): void;
	/** Has Cap'n Hector turn up at the next quiet moment. */
	summonHector(): void;
	/** Picks something to say to whoever answered a hail, by its label. */
	answer(label: string): void;
	send(message: OrbitalVelocityClientMessage): void;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Commands that play the game from the browser's console, only on the dev machine. Each goes through
 * what a player's keys and buttons do, runs the clock ahead until it's finished, pauses, and gives
 * how things stand. `ok` is false when it didn't work out, and `news` often says why.
 */
export function playtest(game: PlaytestGame) {
	const { time } = game;

	const after = (ok: boolean, run?: RunResult) => ({
		ok,
		...(run && { ended: run.ended, seconds: run.seconds, news: run.news.map(({ text }) => text) }),
		...game.look()
	});

	const run = (order: RunOrder) => time.run({ seconds: TRIP_SECONDS, ...order });

	const until = async (done: () => boolean) => {
		for (let waited = 0; waited < ANSWER_MS && !done(); waited += LOOK_MS) await wait(LOOK_MS);
		return done();
	};

	async function takeOff() {
		if (!game.port()) return;
		game.takeOff();
		await run({ until: () => !game.port() && !game.underWay() });
	}

	async function fly(to: string | { x: number; y: number }, land: boolean) {
		await game.begin();
		await takeOff();
		const id = game.steer(to, land);
		const result = await run({
			until: ({ player }) => player.state !== 'fine' || !!game.port() || !game.underWay()
		});
		const there = result.player.state === 'fine' && !game.underWay();
		if (!land) return after(there, result);
		const landed = !!id && game.port() === id;
		return after(landed && (await until(() => game.served())), result);
	}

	async function ask(message: OrbitalVelocityClientMessage) {
		await game.begin();
		const before = game.answers();
		game.send(message);
		const answered = await until(() => game.answers() > before);
		return after(answered && !game.refused());
	}

	/** Holds the keys that turn the ship toward where its shots would meet the target. */
	function chase() {
		if (!game.quarry()) game.nextHostile();
		const quarry = game.quarry();
		game.release();
		if (!quarry) return;
		const { me } = game;
		const gun = game.gun();
		const [dx, dy] = [quarry.x - me.x, quarry.y - me.y];
		const away = Math.hypot(dx, dy);
		const flight = away / (gun.speed || 1);
		const x = dx + (quarry.vx - me.vx) * flight;
		const y = dy + (quarry.vy - me.vy) * flight;
		const turn = Math.atan2(x, -y) - me.angle;
		const off = Math.atan2(Math.sin(turn), Math.cos(turn));
		if (Math.abs(off) > AIMED / 4) game.press(off < 0 ? 'left' : 'right', true);
		if (Math.abs(off) < 0.6 && away > quarry.reach + CLOSE_IN) game.press('thrust', true);
		if (Math.abs(off) < AIMED && away - quarry.reach < gun.reach) game.press('fire', true);
	}

	return {
		/** How things stand, without anything happening. */
		look: () => game.look(),
		start: async () => {
			await game.begin();
			return after(true);
		},
		/** How many times faster than usual the game goes, 0 to pause it and 20 at most. */
		speed: (speed: number) => time.setSpeed(speed),
		stop: () => time.stop(),
		run: async (order: RunOrder = {}): Promise<RunResult> => {
			if (order.spawn && !game.sandbox) throw new Error('Ships can only be spawned in the Sandbox');
			await game.begin();
			return time.run(order);
		},
		trials: async (order: RunOrder & { times?: number } = {}): Promise<TrialsResult> => {
			if (!game.sandbox) throw new Error('Trials only work in the Sandbox');
			await game.begin();
			return time.trials(order);
		},
		flyTo: (to: string | { x: number; y: number }) => fly(to, false),
		land: (at: string) => fly(at, true),
		takeOff: async () => {
			await game.begin();
			await takeOff();
			return after(!game.port());
		},
		/** Flies out, jumps and goes on until it's in that system, however many jumps that takes. */
		jumpTo: async (system: string) => {
			await game.begin();
			await takeOff();
			let last: RunResult | undefined;
			for (const next of game.course(system)) {
				const { me } = game;
				const range = game.jumpDistance();
				const out = Math.hypot(me.x, me.y);
				if (out < range) {
					const [x, y] = out ? [me.x / out, me.y / out] : [0, -1];
					const far = range + PAST_RANGE;
					game.steer({ x: x * far, y: y * far }, false);
					last = await run({
						until: ({ player }) =>
							player.state !== 'fine' || Math.hypot(me.x, me.y) >= range || !game.underWay()
					});
				}
				game.jump();
				if (!game.jumping()) return after(false, last);
				last = await run({ until: () => !game.jumping() });
				if (game.system() !== next) return after(false, last);
			}
			return after(game.system() === system, last);
		},
		/** Holds keys down for some seconds: left, right, thrust, reverse, fire, boost, or 1 to 4. */
		hold: async (keys: PlaytestKey | PlaytestKey[], seconds: number) => {
			await game.begin();
			const down = [keys].flat();
			const unknown = down.find(
				(key) => !([...KEYS, '1', '2', '3', '4'] as string[]).includes(key)
			);
			if (unknown) throw new Error(`No key "${unknown}"`);
			const result = await time
				.run({
					seconds,
					pilot: () => {
						for (const key of down) game.press(key, true);
					}
				})
				.finally(() => game.release());
			return after(true, result);
		},
		/** Goes after the targeted ship, or one after another of those that are hostile, until none is left. */
		fight: async (id?: string, seconds = FIGHT_SECONDS) => {
			await game.begin();
			if (id) game.aim(id);
			else if (!game.quarry()) game.nextHostile();
			if (!game.quarry()) return after(false);
			const result = await run({
				seconds,
				pilot: chase,
				until: ({ player }) => player.state !== 'fine' || !game.quarry()
			}).finally(() => game.release());
			return after(result.player.state === 'fine' && !game.quarry(), result);
		},
		/** Destroys the pilot's own ship in the Sandbox, and runs ahead until the window about it opens. */
		die: async (pod = false) => {
			if (!game.sandbox) throw new Error('The ship can only be destroyed in the Sandbox');
			await game.begin();
			game.destroy(pod);
			return after(true, await time.run({ seconds: 15 }));
		},
		respawn: (here = false) => {
			game.respawn(here);
			return game.look();
		},
		target: (id: string) => {
			game.aim(id);
			return game.look();
		},
		/** Calls the target. What there is to say comes back in `hail`, for `say`. */
		hail: () => {
			game.hail();
			return game.look();
		},
		say: (label: string) => {
			game.answer(label);
			return game.look();
		},
		/** Has Cap'n Hector come to ask about registering, and runs ahead until she has called. */
		hector: async () => {
			if (game.sandbox) throw new Error('Hector doesn’t come to the Sandbox');
			await game.begin();
			await takeOff();
			game.summonHector();
			return after(true, await time.run({ seconds: 20 }));
		},
		/** Buys tons of a good, or sells them when it's less than 0. */
		trade: (good: string, tons: number) =>
			ask({ type: 'trade', good, tons } as OrbitalVelocityClientMessage),
		accept: (id: string) => ask({ type: 'mission', accept: id }),
		abandon: (id: string) => ask({ type: 'mission', abandon: id }),
		/** Sends any other message the game itself could, such as buying a license. */
		ask
	};
}
