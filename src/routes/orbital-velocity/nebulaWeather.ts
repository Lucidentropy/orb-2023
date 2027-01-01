import { hasWeather, NEBULA_WEATHER } from '$lib/data/orbitalVelocity/gasClouds';
import { SECTOR_STORM } from '$lib/data/orbitalVelocity/sectorGas';
import { between, type Random } from '$lib/orbitalVelocity/random';
import type { GasClouds, ShipState } from '$lib/types/orbitalVelocity';
import { nearestOnBolt, type Strike } from './boltPath';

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
}

/** Seconds that lightning lasts, with the glow it leaves. */
export const BOLT_SECONDS = 1.3;
/** How far into the nebula there has to be for lightning. */
const CALM = 0.35;
/** How far around the ship the gas flashes. */
const AROUND = 1500;

const sizeOf = (length: number): number => Math.min(length, 400);
/** How close to the middle of a ship lightning has to come to hit it. */
const touchOf = (length: number): number => NEBULA_WEATHER.storm.radius + sizeOf(length) * 0.3;

/** What goes on in the gas inside a nebula: lightning, and currents that take ships along. */
export class NebulaWeatherNow {
	readonly flashes: Flash[] = [];
	strike: Strike | null = null;
	/** How much the gas makes way for something else that's dangerous, 0 to 1. */
	hush = 0;
	private danger = false;
	private clouds: GasClouds | null = null;
	private inside: (x: number, y: number) => number = () => 1;
	private seconds = 0;
	private flashDue = 0;
	private strikeDue = 0;

	constructor(private random: Random = Math.random) {}

	/** `inside` is how far into the nebula a place is, 0 to 1. There's no weather out of it. */
	enter(clouds: GasClouds | null, inside: (x: number, y: number) => number = () => 1): void {
		this.clouds = clouds;
		this.inside = inside;
		this.flashes.length = 0;
		this.strike = null;
		this.seconds = this.flashDue = this.hush = 0;
		this.danger = false;
		this.strikeDue = this.storm.strikes[1];
	}

	private get storm(): { strikes: [number, number]; hits: number } {
		return this.clouds?.mix ? SECTOR_STORM : NEBULA_WEATHER.storm;
	}

	/**
	 * Moves it on. `hurt` is called when lightning hits the ship, and nothing new starts while it's `safe`
	 * or there's another `danger`.
	 */
	step(
		dt: number,
		me: ShipState,
		length: number,
		safe: boolean,
		hurt: (from: Point) => void,
		danger = false
	): void {
		const { random, clouds } = this;
		const weather = clouds?.weather;
		this.danger = danger;
		this.hush = Math.max(0, Math.min(1, this.hush + (danger ? dt / 0.5 : -dt / 1.5)));
		this.seconds += dt;
		for (const flash of this.flashes) flash.age += dt;
		for (let i = this.flashes.length - 1; i >= 0; i--)
			if (this.flashes[i].age > this.flashes[i].lasts) this.flashes.splice(i, 1);
		if (!weather) return;
		if (this.seconds >= this.flashDue) {
			this.flashDue = this.seconds + between(random, NEBULA_WEATHER[weather].flashes);
			const [turn, far] = [random() * Math.PI * 2, Math.sqrt(random()) * AROUND];
			const [x, y] = [me.x + Math.cos(turn) * far, me.y + Math.sin(turn) * far];
			if (!danger && this.inside(x, y) >= CALM)
				this.flash(x, y, {
					lasts: between(random, [0.35, 1.1]),
					reach: between(random, [350, 900]),
					strength: between(random, [0.25, 0.7])
				});
		}
		if (hasWeather(clouds, 'storm')) this.stepStrike(dt, me, length, safe || danger, hurt);
	}

	private flash(x: number, y: number, look: Pick<Flash, 'lasts' | 'reach' | 'strength'>): void {
		if (this.flashes.length > 2) this.flashes.shift();
		this.flashes.push({ x, y, age: 0, seed: this.random(), ...look });
	}

	private stepStrike(
		dt: number,
		me: ShipState,
		length: number,
		safe: boolean,
		hurt: (from: Point) => void
	): void {
		const { random, strike } = this;
		const { warning, misses } = NEBULA_WEATHER.storm;
		const { strikes, hits } = this.storm;
		const size = sizeOf(length);
		const touches = touchOf(length);
		if (!strike) {
			if (this.seconds < this.strikeDue) return;
			this.strikeDue = this.seconds + between(random, strikes);
			if (safe) return;
			const turn = random() * Math.PI * 2;
			const aimed = random() < hits;
			const off = aimed ? random() * touches * 0.5 : touches + size * between(random, misses);
			const side = random() < 0.5 ? -off : off;
			const x = me.x + me.vx * warning - Math.sin(turn) * side;
			const y = me.y + me.vy * warning + Math.cos(turn) * side;
			if (this.inside(x, y) >= CALM) this.strike = { x, y, turn, age: 0, seed: random() };
			return;
		}
		const before = strike.age;
		strike.age += dt;
		if (before < warning && strike.age >= warning) {
			const near = nearestOnBolt(strike, me);
			if (!safe && near.far < touches) hurt(near);
		}
		if (strike.age > warning + BOLT_SECONDS) {
			this.strike = null;
			this.strikeDue = this.seconds + between(random, strikes);
		}
	}

	/** Whether the lightning that's on its way will hit a ship if it stays where it is. */
	aimedAt(ship: Point, length: number): boolean {
		return !!this.strike && nearestOnBolt(this.strike, ship).far < touchOf(length);
	}

	/** Which way the currents go at a place, as long as they're strong: up to 1 in a gust. */
	windAt({ x, y }: Point): Point {
		const { clouds, seconds: t } = this;
		if (!clouds || !hasWeather(clouds, 'gale')) return { x: 0, y: 0 };
		const [lull, gust] = NEBULA_WEATHER.gale.push;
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
