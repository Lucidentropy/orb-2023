import { hasWeather, NEBULA_WEATHER } from '$lib/data/orbitalVelocity/gasClouds';
import { SECTOR_STORM } from '$lib/data/orbitalVelocity/sectorGas';
import { between, type Random } from '$lib/orbitalVelocity/random';
import type { GasClouds, ShipState } from '$lib/types/orbitalVelocity';
import { boltAt, nearestOnBolt, rodOf, type Strike } from './boltPath';

interface Point {
	x: number;
	y: number;
}

/** Light deep inside the gas. */
export interface Flash extends Point {
	age: number;
	lasts: number;
	reach: number;
	strength: number;
	seed: number;
	/** Whether it's in the layers far below the ships. */
	deep: boolean;
}

/** Thin lightning far off that never hits anything. */
export interface FarBolt extends Point {
	turn: number;
	long: number;
	age: number;
	lasts: number;
	seed: number;
}

/** Says whether a lightning rod caught what hit the ship. */
type Hurt = (from: Point) => boolean | void;

/** Seconds that lightning lasts, with the glow it leaves. */
export const BOLT_SECONDS = 1.3;
/** How far into the nebula there has to be for lightning. */
const CALM = 0.35;
/** How far around the ship the gas flashes. */
const AROUND = 1500;
/** The same for a storm, where it flashes far below, and how far off the thin lightning is. */
const DEEP_AROUND = 2400;
const FAR_OFF: [number, number] = [800, 2400];
/** Seconds around a bolt in which nothing else starts to flash. */
const APART = 0.5;
/** How many paths it picks from, to go where there's more gas. */
const PATHS = 3;
const TRIES = 12;

const sizeOf = (length: number): number => Math.min(length, 400);
/** How close to the middle of a ship lightning has to come to hit it. */
const touchOf = (length: number): number => NEBULA_WEATHER.storm.radius + sizeOf(length) * 0.3;

/** What goes on in the gas inside a nebula: lightning, and currents that take ships along. */
export class NebulaWeatherNow {
	readonly flashes: Flash[] = [];
	readonly far: FarBolt[] = [];
	/** The lightning that's on its way or still glows, oldest first. */
	readonly strikes: Strike[] = [];
	/** How much the gas makes way for something else that's dangerous, 0 to 1. */
	hush = 0;
	private danger = false;
	private clouds: GasClouds | null = null;
	private inside: (x: number, y: number) => number = () => 1;
	private seconds = 0;
	private flashDue = 0;
	private strikeDue = 0;
	private farDue = 0;
	/** The bolts that come close together: how many are left, how many more can be aimed, and how many hit. */
	private cluster = { left: 0, aims: 0, hits: 0 };
	private thick: (x: number, y: number) => number = () => 1;

	constructor(private random: Random = Math.random) {}

	/**
	 * `inside` is how far into the nebula a place is, 0 to 1. There's no weather out of it. `thick` is how
	 * much gas there is right now, which lightning follows.
	 */
	enter(
		clouds: GasClouds | null,
		inside: (x: number, y: number) => number = () => 1,
		thick: (x: number, y: number) => number = () => 1
	): void {
		this.clouds = clouds;
		this.inside = inside;
		this.thick = thick;
		this.flashes.length = this.far.length = this.strikes.length = 0;
		this.seconds = this.flashDue = this.hush = 0;
		this.farDue = 2;
		this.cluster = { left: 0, aims: 0, hits: 0 };
		this.danger = false;
		this.strikeDue = this.storm.strikes[1];
	}

	private get storm(): { strikes: [number, number]; hits: number } {
		return this.clouds?.mix ? SECTOR_STORM : NEBULA_WEATHER.storm;
	}

	/** How strong the storm is now, 0 in a lull and 1 in a surge. That takes a minute or so. */
	get surge(): number {
		const { clouds, seconds: t } = this;
		if (!clouds || !hasWeather(clouds, 'storm')) return 0;
		const own = clouds.seed % 6.283;
		return 0.5 + 0.3 * Math.sin(t / 11 + own) + 0.2 * Math.sin(t / 6.3 + own * 2);
	}

	/**
	 * Moves it on. `hurt` is called when lightning hits the ship, and nothing new starts while it's `safe`
	 * or there's another `danger`.
	 */
	step(dt: number, me: ShipState, length: number, safe: boolean, hurt: Hurt, danger = false): void {
		const { random, clouds } = this;
		const weather = clouds?.weather;
		this.danger = danger;
		this.hush = Math.max(0, Math.min(1, this.hush + (danger ? dt / 0.5 : -dt / 1.5)));
		this.seconds += dt;
		for (const flash of this.flashes) flash.age += dt;
		for (let i = this.flashes.length - 1; i >= 0; i--)
			if (this.flashes[i].age > this.flashes[i].lasts) this.flashes.splice(i, 1);
		for (const bolt of this.far) bolt.age += dt;
		if (this.far.length && this.far[0].age > this.far[0].lasts) this.far.shift();
		if (!weather) return;
		const storm = hasWeather(clouds, 'storm');
		if (this.seconds >= this.flashDue && !this.striking) {
			const pace = storm ? 1.7 - 1.15 * this.surge : 1;
			const gap = between(random, NEBULA_WEATHER[weather].flashes);
			this.flashDue = this.seconds + Math.max(0.4, gap * pace);
			const around = storm ? DEEP_AROUND : AROUND;
			const [turn, far] = [random() * Math.PI * 2, Math.sqrt(random()) * around];
			const [x, y] = [me.x + Math.cos(turn) * far, me.y + Math.sin(turn) * far];
			if (!danger && this.inside(x, y) >= CALM) {
				if (storm) this.sheet(x, y);
				else
					this.flash(x, y, {
						lasts: between(random, [0.35, 1.1]),
						reach: between(random, [350, 900]),
						strength: between(random, [0.25, 0.7]),
						deep: false
					});
			}
		}
		if (!storm) return;
		this.stepFar(me, danger);
		this.stepStrikes(dt, me, length, safe || danger, hurt);
	}

	/** Whether a bolt is about to go through or just did. */
	private get striking(): boolean {
		return this.strikes.some((strike) => Math.abs(NebulaWeatherNow.past(strike)) < APART);
	}

	/** Lights up the layers far below, in a few soft flickers. */
	private sheet(x: number, y: number): void {
		const { random, surge } = this;
		this.flash(x, y, {
			lasts: between(random, [0.8, 2]),
			reach: between(random, [600, 1500]),
			strength: between(random, [0.3, 0.6]) + 0.4 * surge,
			deep: true
		});
	}

	/** Has thin lightning show up now and then, going across rather than toward the ship. */
	private stepFar(me: ShipState, danger: boolean): void {
		const { random } = this;
		if (this.seconds < this.farDue || this.striking) return;
		this.farDue = this.seconds + between(random, [1, 8]) * (1.6 - 1.1 * this.surge);
		const [turn, off] = [random() * Math.PI * 2, between(random, FAR_OFF)];
		const [x, y] = [me.x + Math.cos(turn) * off, me.y + Math.sin(turn) * off];
		if (danger || this.far.length > 1 || this.inside(x, y) < CALM) return;
		const across = (random() < 0.5 ? -1 : 1) * between(random, [0.9, 1.5]);
		this.far.push({
			x,
			y,
			turn: turn + across,
			long: between(random, [250, 650]),
			age: 0,
			lasts: between(random, [0.5, 0.9]),
			seed: random()
		});
		this.sheet(x, y);
	}

	private flash(x: number, y: number, look: Omit<Flash, 'x' | 'y' | 'age' | 'seed'>): void {
		if (this.flashes.length > 3) this.flashes.shift();
		this.flashes.push({ x, y, age: 0, seed: this.random(), ...look });
	}

	private stepStrikes(dt: number, me: ShipState, length: number, safe: boolean, hurt: Hurt): void {
		const { strikes, cluster } = this;
		const { warning, most } = NEBULA_WEATHER.storm;
		for (const strike of strikes) {
			const before = strike.age;
			strike.age += dt;
			if (before >= warning || strike.age < warning || safe || cluster.hits >= most) continue;
			const near = nearestOnBolt(strike, me);
			if (near.far >= touchOf(length)) continue;
			cluster.hits++;
			if (!hurt(near)) continue;
			const rod = rodOf(me, length);
			strike.caught = { x: rod.x - near.x, y: rod.y - near.y, along: near.along };
		}
		if (strikes.length && strikes[0].age > warning + BOLT_SECONDS) strikes.shift();
		if (this.seconds >= this.strikeDue) this.startStrike(me, length, safe);
	}

	/** Starts the next bolt, and picks when the one after that comes. */
	private startStrike(me: ShipState, length: number, safe: boolean): void {
		const { random, cluster, strikes } = this;
		const { clusters, apart, again, most } = NEBULA_WEATHER.storm;
		const first = !cluster.left;
		if (first) {
			let odds = random();
			const size = clusters.findIndex((part) => (odds -= part) < 0) + 1;
			Object.assign(cluster, { left: size || 1, aims: most, hits: 0 });
		}
		cluster.left--;
		this.strikeDue = this.seconds + (cluster.left ? between(random, apart) : this.quiet());
		if (safe) return;
		const last = first ? undefined : strikes.at(-1);
		const aimed = random() < this.storm.hits && cluster.aims > 0;
		const next = last && random() < again ? this.alongside(last) : this.pathFor(me, length, aimed);
		if (!next || this.inside(next.x, next.y) < CALM) return;
		if (nearestOnBolt(next, this.ahead(me)).far < touchOf(length)) cluster.aims--;
		strikes.push(next);
	}

	/** Seconds until the next cluster: mostly short, now and then very long, and shorter in a surge. */
	private quiet(): number {
		const { warning, clusters, apart } = NEBULA_WEATHER.storm;
		const [least, most] = this.storm.strikes;
		const size = clusters.reduce((sum, odds, i) => sum + odds * (i + 1), 0);
		const each = (least + most) / 2 + warning + BOLT_SECONDS;
		const mean = each * size - ((apart[0] + apart[1]) / 2) * (size - 1);
		const uneven = Math.max(0.2, Math.min(2.8, -Math.log(1 - this.random())));
		return Math.max(2, mean * uneven * (1.4 - 0.8 * this.surge));
	}

	/** Where a ship will be as lightning strikes, if it goes on as it is. */
	private ahead({ x, y, vx, vy }: ShipState): Point {
		const { warning } = NEBULA_WEATHER.storm;
		return { x: x + vx * warning, y: y + vy * warning };
	}

	/** Nearly the same path as the last one. */
	private alongside({ x, y, turn, seed }: Strike): Strike {
		const { random } = this;
		const by = () => (random() - 0.5) * 24;
		return { x: x + by(), y: y + by(), turn: turn + (random() - 0.5) * 0.05, age: 0, seed };
	}

	/** A path that hits the ship or passes it by, through the thickest gas out of a few. */
	private pathFor(me: ShipState, length: number, aimed: boolean): Strike | null {
		const { random } = this;
		const touches = touchOf(length);
		const ahead = this.ahead(me);
		let best: Strike | null = null;
		let most = -1;
		for (let i = 0, found = 0; i < TRIES && found < PATHS; i++) {
			const turn = random() * Math.PI * 2;
			const off = aimed
				? random() * touches * 0.5
				: touches + sizeOf(length) * between(random, NEBULA_WEATHER.storm.misses);
			const side = random() < 0.5 ? -off : off;
			const x = ahead.x - Math.sin(turn) * side;
			const y = ahead.y + Math.cos(turn) * side;
			const strike = { x, y, turn, age: 0, seed: random() };
			if (!aimed && nearestOnBolt(strike, ahead).far < touches) continue;
			found++;
			let gas = 0;
			for (let along = -1200; along <= 1200; along += 300) {
				const at = boltAt(strike, along);
				gas += this.thick(at.x, at.y);
			}
			if (gas > most) [best, most] = [strike, gas];
		}
		return best;
	}

	/** The lightning on its way that will hit a ship if it stays where it is. */
	aimedAt(ship: Point, length: number): Strike | undefined {
		const touches = touchOf(length);
		return this.strikes.find(
			(strike) =>
				strike.age < NEBULA_WEATHER.storm.warning && nearestOnBolt(strike, ship).far < touches
		);
	}

	/** Which way the currents go at a place, as long as they're strong: up to 1 in a gust. */
	windAt(place: Point): Point {
		if (!hasWeather(this.clouds, 'gale')) return { x: 0, y: 0 };
		return this.flowAt(place, NEBULA_WEATHER.gale.push);
	}

	/** How the gas moves at a place. In a storm it gusts without pushing ships, harder in a surge. */
	breezeAt(place: Point): Point {
		const { clouds, surge, hush } = this;
		if (!hasWeather(clouds, 'storm') || hasWeather(clouds, 'gale')) return this.windAt(place);
		const strong = (0.25 + 0.75 * surge ** 2) * (1 - hush);
		return this.flowAt(place, [0.06 * strong, 0.5 * strong]);
	}

	private flowAt({ x, y }: Point, [lull, gust]: [number, number]): Point {
		const { clouds, seconds: t } = this;
		if (!clouds) return { x: 0, y: 0 };
		const own = clouds.seed % 6.283;
		const turn =
			own + t * 0.03 + 0.8 * Math.sin(x / 1300 + t * 0.11) + 0.8 * Math.cos(y / 1500 - t * 0.09);
		const surge = Math.max(0, Math.sin(t * 0.7 + x / 2200 + own)) ** 2;
		const strong = (lull + (gust - lull) * surge) * this.inside(x, y);
		return { x: Math.cos(turn) * strong, y: Math.sin(turn) * strong };
	}

	/** How the currents push a ship, which they don't while something else is after it. */
	pushOn(ship: Point): Point {
		return this.danger ? { x: 0, y: 0 } : this.windAt(ship);
	}

	/** How much of the warning before lightning has gone by: 0 as it starts, 1 as it hits. */
	static near({ age }: Strike): number {
		return Math.min(1, age / NEBULA_WEATHER.storm.warning);
	}

	/** Seconds since lightning went through the place it was aimed at, below 0 before it does. */
	static past({ age }: Strike): number {
		return age - NEBULA_WEATHER.storm.warning;
	}
}
