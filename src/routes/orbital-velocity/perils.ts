import { PERILS } from '$lib/data/orbitalVelocity/dissonant';
import { alignMomentum, brake, fly, INERTIA_DAMPENING } from '$lib/orbitalVelocity/flight';
import { between, type Random } from '$lib/orbitalVelocity/random';
import type { SectorId, ShipState } from '$lib/types/orbitalVelocity';

interface Point {
	x: number;
	y: number;
}

interface Circle extends Point {
	radius: number;
}

/** How the ship flies just now. */
export interface Handling {
	acceleration: number;
	maxSpeed: number;
	turnRate: number;
	/** It can slow down without turning around. */
	brakes: boolean;
	dampeners: boolean;
	inertialess: boolean;
}

/** What the dangers of a sector have to know about the ship and the system. */
export interface Surroundings {
	me: ShipState;
	length: number;
	handling: Handling;
	overheated: boolean;
	/** Where the copy of the ship is, in the Absent sector. */
	copy: Point | null;
	star: Circle | null;
	/** What a ship can hide from the star behind. */
	planets: Circle[];
	/** Nothing new starts while the pilot can't see space. */
	covered: boolean;
}

export interface PerilSigns {
	/** The ship is hit, from this place. */
	hurt(from: Point): void;
	/** Tells the pilot to hold still. Returns whether they could be told. */
	hold(): boolean;
}

export interface Rock extends Circle {
	/** Its own number, 0 to 1. */
	seed: number;
}

/** A danger going on, for drawing it. `age` is in seconds. */
export interface Peril {
	kind: Kind;
	age: number;
	x: number;
	y: number;
	radius: number;
	/** How far a flare or the pull of a whirlpool gets. */
	reach: number;
	/** The direction of the way out, in radians, which a crack runs across. */
	angle: number;
	seed: number;
	rocks: Rock[];
}

type Kind = 'lightning' | 'whirlpool' | 'copy' | 'rocks' | 'pulse' | 'crack' | 'flare';

const KINDS: Partial<Record<SectorId, Kind>> = {
	null: 'lightning',
	abyss: 'whirlpool',
	absent: 'copy',
	void: 'rocks',
	forsaken: 'pulse',
	lacuna: 'crack',
	blank: 'flare'
};

const STEP = 0.05;
/** The share of a rock's radius that's solid all the way around. */
const SOLID = 0.9;
type Move = 'thrust' | 'coast' | 'left' | 'right' | 'brake';

/** Where a ship is after `seconds` of going on as it is, the last `moving` of them doing something else. */
export function pathOf(
	ship: ShipState,
	handling: Handling,
	seconds: number,
	move?: Move,
	moving = seconds - PERILS.react
): ShipState {
	const { acceleration, maxSpeed, turnRate, brakes, dampeners, inertialess } = handling;
	const at = { ...ship };
	const from = seconds - moving;
	for (let t = 0; t < seconds - STEP / 2; t += STEP) {
		const now = move && t >= from - STEP / 2 ? move : ship.thrust ? 'thrust' : 'coast';
		if (now === 'left') at.angle -= turnRate * STEP;
		if (now === 'right') at.angle += turnRate * STEP;
		at.thrust = now !== 'coast' && now !== 'brake';
		if (now === 'brake' && brakes) brake(at, acceleration, STEP);
		else if (!at.thrust && dampeners) brake(at, acceleration * INERTIA_DAMPENING, STEP);
		if (inertialess) alignMomentum(at, handling, STEP);
		fly(at, acceleration, maxSpeed, STEP);
	}
	return at;
}

const MOVES: Move[] = ['thrust', 'coast', 'left', 'right', 'brake'];

/** How far off its course a ship can get in `seconds`, and which way that is. `along` only counts what takes it that way. */
export function dodgeOf(
	ship: ShipState,
	handling: Handling,
	seconds: number,
	along?: (at: Point) => number
): { x: number; y: number; far: number } {
	const kept = pathOf(ship, handling, seconds);
	let best = { x: 0, y: 0, far: 0 };
	for (const move of MOVES) {
		const at = pathOf(ship, handling, seconds, move);
		const [x, y] = [at.x - kept.x, at.y - kept.y];
		const away = Math.hypot(x, y);
		const far = along ? along(at) - along(kept) : away;
		if (far > best.far) best = { x: x / (away || 1), y: y / (away || 1), far };
	}
	return best;
}

/** The length a ship counts as having, and how far from its middle a danger touches it. */
const sizeIn = (length: number): number => Math.min(length, PERILS.longest);
const bodyOf = (length: number): number => sizeIn(length) * PERILS.body;

/** Whether something round is between two places. */
export function hides(from: Point, to: Point, { x, y, radius }: Circle): boolean {
	const [dx, dy] = [to.x - from.x, to.y - from.y];
	const long = dx * dx + dy * dy || 1;
	const along = ((x - from.x) * dx + (y - from.y) * dy) / long;
	if (along <= 0 || along >= 1) return false;
	return Math.hypot(from.x + dx * along - x, from.y + dy * along - y) < radius;
}

/** The danger that each sector of dissonant space has now and then, but the livable system doesn't. */
export class Perils {
	private kind: Kind | null = null;
	private burns = false;
	private now = 0;
	private due = Infinity;
	private at = 0;
	private going = false;
	private struck = false;
	/** Seconds the ship has been overheated. */
	private hot = 0;
	/** Where the ship was as it started, and how fast the danger goes along with it. */
	private start: Point = { x: 0, y: 0 };
	private drift: Point = { x: 0, y: 0 };
	/** The way to get clear of it. */
	private out: Point = { x: 0, y: 0 };
	/** How far its middle is behind the ship's course, the way opposite `out`. */
	private back = 0;
	private radius = 0;
	private reach = 0;
	private pull = 0;
	private swept: Point = { x: 0, y: 0 };
	private seed = 0;
	private speed = 0;
	private thrown: { along: number; behind: number; radius: number; seed: number }[] = [];
	private star: Point = { x: 0, y: 0 };
	private touch = 0;
	/** The pilot moved after being told not to. */
	private moved = false;

	constructor(
		private random: Random = Math.random,
		private spacing: () => number = () => 1
	) {}

	/** The pilot is in another system, in this sector, or none that's dangerous. */
	enter(sector: SectorId | null): void {
		this.kind = (sector && KINDS[sector]) ?? null;
		this.burns = sector === 'barren';
		this.now = this.hot = 0;
		this.stop(PERILS.first);
	}

	/** How close the hull of an overheated ship is to burning, 1 once it does. */
	get burning(): number {
		return Math.min(1, this.hot / PERILS.burn.warning);
	}

	/** Whether the pilot has to watch out for something just now. A copy only counts as it wakes up. */
	get threat(): boolean {
		if (this.hot > 0) return true;
		return this.going && (this.kind !== 'copy' || this.now - this.at < PERILS.copy.warning + 1);
	}

	/** What's going on, for drawing it. */
	get shown(): Peril | null {
		const { kind, going, now, at, star, out, radius, reach, seed } = this;
		if (!kind || !going) return null;
		const age = now - at;
		const middle = kind === 'flare' ? star : this.middle(age);
		const angle = Math.atan2(out.y, out.x);
		const rocks = kind === 'rocks' ? this.rocksAt(age) : [];
		return { kind, age, ...middle, radius, reach, angle, seed, rocks };
	}

	/** Nothing happens just now, nor right after. */
	wait(): void {
		this.hot = 0;
		if (this.going) this.stop(PERILS.first);
		this.due = Math.max(this.due, this.now + PERILS.calm);
	}

	private stop(range: readonly [number, number]): void {
		this.going = this.struck = false;
		this.due = this.now + between(this.random, [...range]) * this.spacing();
	}

	step(dt: number, around: Surroundings, signs: PerilSigns): void {
		this.now += dt;
		if (this.burns) this.burn(dt, around, signs);
		const { kind } = this;
		if (!kind) return;
		if (!this.going) {
			if (this.now >= this.due && !around.covered && !this.begin(kind, around, signs))
				this.due = this.now + PERILS.again;
			return;
		}
		const age = this.now - this.at;
		if (age > (kind === 'copy' ? Infinity : PERILS[kind].warning + this.lasts(kind)))
			return this.stop(PERILS.every);
		this[kind](age, dt, around, signs);
	}

	private lasts(kind: Exclude<Kind, 'copy'>): number {
		return PERILS[kind].lasts;
	}

	private burn(dt: number, { overheated, me }: Surroundings, signs: PerilSigns): void {
		const before = this.hot;
		this.hot = overheated ? before + dt : 0;
		const { warning } = PERILS.burn;
		if (Math.floor(this.hot / warning) > Math.floor(before / warning)) signs.hurt(me);
	}

	/** Starts a danger where the ship could still get away from it. Returns false when it couldn't. */
	private begin(kind: Kind, around: Surroundings, signs: PerilSigns): boolean {
		const { me, handling, star } = around;
		const length = sizeIn(around.length);
		const body = bodyOf(length);
		const { warning } = PERILS[kind];
		const { react, dodge: share, leastDodge } = PERILS;
		this.seed = this.random();
		if (kind === 'pulse') {
			if (!signs.hold()) return false;
			this.moved = false;
		} else if (kind === 'copy') {
			const still = { ...me, vx: 0, vy: 0, thrust: false };
			const { far } = dodgeOf(still, handling, warning);
			this.touch = Math.min(length * PERILS.copy.touch, far * share);
		} else if (kind === 'flare') {
			if (!star) return false;
			const away = (at: Point) => Math.hypot(at.x - star.x, at.y - star.y);
			const { far } = dodgeOf(me, handling, warning, away);
			if (far * share < leastDodge) return false;
			const kept = away(pathOf(me, handling, warning));
			this.star = { x: star.x, y: star.y };
			this.reach = Math.min(kept - body + far * share, star.radius + PERILS.flare.reach);
			this.radius = star.radius;
		} else {
			const way = dodgeOf(me, handling, warning);
			const room = way.far * share;
			if (room < leastDodge) return false;
			const kept = pathOf(me, handling, warning);
			this.start = { x: me.x, y: me.y };
			this.drift = { x: (kept.x - me.x) / warning, y: (kept.y - me.y) / warning };
			this.out = { x: way.x, y: way.y };
			if (kind === 'lightning') this.radius = PERILS.lightning.radius + length * 0.15;
			if (kind === 'whirlpool') this.radius = PERILS.whirlpool.radius + length * 0.08;
			if (kind === 'crack') this.radius = PERILS.crack.half;
			if (kind === 'rocks') {
				const { radius, count, apart, passes } = PERILS.rocks;
				const first = between(this.random, [...radius]);
				this.radius = first;
				this.speed = (sightIn(length) + first) / passes;
				const near = Math.max(0, first * SOLID + body - room);
				const side = this.random() < 0.5 ? -1 : 1;
				this.thrown = Array.from({ length: count }, (_, i) => ({
					along: side * (i ? (this.random() - 0.3) * apart * 2 : 0),
					behind: near + (i ? apart * i + body * 0.3 * i : 0),
					radius: i ? between(this.random, [...radius]) : first,
					seed: this.random()
				}));
				this.speed *= side;
				this.back = near;
			} else this.back = Math.max(0, this.radius + body - room);
			if (kind === 'whirlpool') {
				const { pull, fastest, farthest, lasts } = PERILS.whirlpool;
				const free = warning - react;
				this.pull = Math.min((2 * way.far) / free ** 2, handling.acceleration) * pull;
				const top = handling.maxSpeed * fastest;
				const time = lasts * 0.6;
				const gains = Math.min(time, top / this.pull);
				const far = 0.5 * this.pull * gains ** 2 + top * (time - gains);
				this.reach = this.radius + body + Math.min(farthest, far);
				this.back = this.reach;
				this.swept = { x: 0, y: 0 };
			}
		}
		this.going = true;
		this.struck = false;
		this.at = this.now;
		return true;
	}

	/** The middle of the danger, which goes the way the ship was going. */
	private middle(age: number, back = this.back): Point {
		const { start, drift, out } = this;
		return {
			x: start.x + drift.x * age - out.x * back,
			y: start.y + drift.y * age - out.y * back
		};
	}

	private hit(from: Point, signs: PerilSigns): void {
		if (this.struck) return;
		this.struck = true;
		signs.hurt(from);
	}

	private lightning(
		age: number,
		dt: number,
		{ me, length }: Surroundings,
		signs: PerilSigns
	): void {
		const { warning } = PERILS.lightning;
		if (age < warning || age - dt >= warning) return;
		const at = this.middle(age);
		if (Math.hypot(me.x - at.x, me.y - at.y) < this.radius + bodyOf(length)) this.hit(at, signs);
	}

	private whirlpool(
		age: number,
		dt: number,
		{ me, length, handling }: Surroundings,
		signs: PerilSigns
	) {
		const { warning, fastest, fades } = PERILS.whirlpool;
		if (age < warning || this.struck) return;
		const at = this.middle(age);
		const [dx, dy] = [at.x - me.x, at.y - me.y];
		const away = Math.hypot(dx, dy) || 1;
		const strength = Math.max(0, Math.min(1, 1 - (away - this.reach) / fades));
		const { swept } = this;
		const slows = Math.exp(-2 * (1 - strength) * dt);
		swept.x = swept.x * slows + (dx / away) * this.pull * strength * dt;
		swept.y = swept.y * slows + (dy / away) * this.pull * strength * dt;
		const speed = Math.hypot(swept.x, swept.y);
		const kept = Math.min(1, (handling.maxSpeed * fastest) / (speed || 1));
		swept.x *= kept;
		swept.y *= kept;
		me.x += swept.x * dt;
		me.y += swept.y * dt;
		if (away < this.radius + bodyOf(length)) {
			this.hit(at, signs);
			this.at = this.now - warning - PERILS.whirlpool.lasts + 1;
		}
	}

	private copy(age: number, _dt: number, { me, copy }: Surroundings, signs: PerilSigns): void {
		if (age < PERILS.copy.warning || !copy) return;
		if (Math.hypot(me.x - copy.x, me.y - copy.y) >= this.touch) return;
		signs.hurt(copy);
		this.stop(PERILS.every);
	}

	private rocksAt(age: number): Rock[] {
		const { x, y } = this.out;
		return this.thrown.map(({ along, behind, radius, seed }) => {
			const at = this.middle(age, behind);
			const gone = this.speed * (age - PERILS.rocks.warning) + along;
			return { x: at.x - y * gone, y: at.y + x * gone, radius, seed };
		});
	}

	private rocks(age: number, _dt: number, { me, length }: Surroundings, signs: PerilSigns): void {
		for (const rock of this.rocksAt(age))
			if (Math.hypot(me.x - rock.x, me.y - rock.y) < rock.radius * SOLID + bodyOf(length))
				this.hit(rock, signs);
	}

	private pulse(age: number, dt: number, { me }: Surroundings, signs: PerilSigns): void {
		const { warning, grace } = PERILS.pulse;
		if (age >= grace && age < warning && (me.thrust || me.retro)) this.moved = true;
		if (age >= warning && age - dt < warning && this.moved) this.hit(me, signs);
	}

	private crack(age: number, _dt: number, { me, length }: Surroundings, signs: PerilSigns): void {
		const { warning } = PERILS.crack;
		if (age < warning) return;
		const at = this.middle(age);
		const [dx, dy] = [me.x - at.x, me.y - at.y];
		const across = Math.abs(dx * this.out.x + dy * this.out.y);
		const along = Math.abs(dy * this.out.x - dx * this.out.y);
		if (across < this.radius + bodyOf(length) && along < PERILS.crack.length / 2 + bodyOf(length))
			this.hit(at, signs);
	}

	private flare(age: number, dt: number, { me, length, planets }: Surroundings, signs: PerilSigns) {
		const { warning } = PERILS.flare;
		if (age < warning || age - dt >= warning) return;
		const { star } = this;
		if (Math.hypot(me.x - star.x, me.y - star.y) - bodyOf(length) >= this.reach) return;
		if (planets.some((planet) => hides(star, me, planet))) return;
		this.hit(star, signs);
	}
}

/** How far off the ship's own lights show a rock. */
export const sightIn = (length: number): number => 340 + sizeIn(length);
