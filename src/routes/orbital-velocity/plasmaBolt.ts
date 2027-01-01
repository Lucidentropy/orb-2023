import { NEBULA_WEATHER } from '$lib/data/orbitalVelocity/gasClouds';
import { between, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type { LinearColor } from '$lib/types/orbitalVelocity';
import { boltAt, cornersOf, headingAt, rodOf, type Strike } from './boltPath';
import { chance } from './garble';
import type { Lights } from './lights';
import type { FarBolt } from './nebulaWeather';
import { trace } from './perilLooks';

type Spot = [number, number];

interface Channel {
	points: Spot[];
	/** Half its width where it starts. It gets thinner from there. */
	wide: number;
	/** Pixels the branches have grown before they get here, and to the end of this. */
	from: number;
	to: number;
	/** 1 for what branches off the bolt, and one more for each time it branches again. */
	level: number;
}

export interface BoltLook {
	/** The color around its white middle, and that of the gas it leaves glowing. */
	halo: LinearColor;
	gas: LinearColor;
	calm: boolean;
	/** Leaves out the widest glow and half of the branches. */
	plain: boolean;
	/** How many times as wide as up close, so it still shows zoomed out. */
	thick: number;
}

interface Lit {
	x: number;
	y: number;
	light: number;
}

const CORE: LinearColor = [0.9, 0.95, 1];
const STEP = 24;
/** Pixels a second that branches grow, and the seconds after it crossed the view that a bolt lights up again. */
const GROWS = 4200;
const AGAIN = 0.12;
/** Pixels of the path in which there can be one branch, and a few threads before it comes. */
const FORKS = 150;
const SPARKS = 105;
/** How many parts of the path pulse by themselves before it comes, and when what's there gathers on it. */
const PATCHES = 9;
const GATHERS = 0.8;
/** The seconds before it hits in which it crawls over the hull. */
const HULL = 0.5;
/** Seconds that what a lightning rod caught runs over the hull. */
const ROD = 0.7;
/** How many places along the path the gas is lit from, and how far that light reaches in pixels. */
export const LIT = 14;
const REACH = 230;

/** How far forks turn away from what they leave, in radians. That's 20 to 50 degrees. */
const FORK_TURN: [number, number] = [0.35, 0.87];
/** The share of bolts that split and join up again, how far out the split is, and how long and wide. */
const SPLIT: { odds: number } & Record<'out' | 'long' | 'wide', [number, number]> = {
	odds: 0.5,
	out: [350, 800],
	long: [280, 620],
	wide: [40, 95]
};

/** Lets a branch wander off in a direction, with others branching off it. */
function wander(
	random: Random,
	out: Channel[],
	[x, y]: Spot,
	heading: number,
	long: number,
	{ wide, from, level }: Pick<Channel, 'wide' | 'from' | 'level'>
): void {
	const points: Spot[] = [[x, y]];
	const steps = Math.max(3, Math.round(long / STEP));
	let bend = 0;
	for (let i = 0; i < steps; i++) {
		bend = bend * 0.78 + (i < 2 ? 0 : (random() - 0.5) * 1.05);
		const turn = heading + bend + (i < 2 ? 0 : (random() - 0.5) * 0.8);
		const step = STEP * (0.35 + random() * 1.3);
		x += Math.cos(turn) * step;
		y += Math.sin(turn) * step;
		points.push([x, y]);
		if (level > 2 || i < 1 || random() > 0.14) continue;
		const side = (random() < 0.5 ? -1 : 1) * between(random, FORK_TURN);
		const left = long * (1 - i / steps);
		wander(random, out, [x, y], turn + side, left * between(random, [0.25, 0.6]), {
			wide: wide * 0.5,
			from: from + i * STEP,
			level: level + 1
		});
	}
	out.push({ points, wide, from, to: from + steps * STEP, level });
}

/** Seconds since the head of a bolt went by a place on its path. `half` is how far it goes to each side. */
const sinceHead = (past: number, along: number, half: number): number =>
	past - ((along / half) * NEBULA_WEATHER.storm.cross) / 2;

/** How bright it is where its head went by this long ago. It stays lit until all of it is there. */
function channelLight(age: number, past: number, calm: boolean): number {
	const end = NEBULA_WEATHER.storm.cross / 2;
	if (calm) return 0.45 * Math.sin(Math.max(0, Math.min(1, (past + end) / 1.1)) * Math.PI);
	if (age < 0) return 0;
	const over = past - end;
	if (over < 0) return 0.5 + 0.5 * Math.exp(-age * 16);
	return 0.5 * Math.exp(-over * 11) + (over > AGAIN ? 0.5 * Math.exp((AGAIN - over) * 11) : 0);
}

const smooth = (value: number): number => {
	const t = Math.max(0, Math.min(1, value));
	return t * t * (3 - 2 * t);
};

const mix = (one: LinearColor, other: LinearColor, share: number): LinearColor =>
	one.map((part, i) => part + (other[i] - part) * share) as LinearColor;

/** How much of the time before a bolt comes into view has gone by, 0 to 1. */
const chargeOf = ({ age }: Strike): number =>
	Math.min(1, age / (NEBULA_WEATHER.storm.warning - NEBULA_WEATHER.storm.cross / 2));

/** How much of the charge has got to this share of its path. That starts on the side it comes from. */
const reached = (near: number, share: number): number => smooth((near * 1.7 - share) * 2);

/** How much the gas glows before it comes. Each part of the path has soft pulses at a pace of its own. */
function chargeLight(near: number, share: number, { age, seed }: Strike, calm: boolean): number {
	const there = reached(near, share);
	if (calm) return there * (0.1 + 0.4 * near);
	const own = Math.floor(seed * 1000);
	const pulse = (i: number) => {
		const ticks = age * (1.7 + 1.5 * chance(i, own)) + chance(own, i) * 9;
		const at = Math.floor(ticks);
		const [one, other] = [chance(at * 13 + i, own), chance(at * 13 + 13 + i, own)];
		return (one + (other - one) * smooth(ticks - at)) ** 2;
	};
	const place = share * PATCHES;
	const before = Math.floor(place);
	const [one, other] = [pulse(before), pulse(before + 1)];
	const light = one + (other - one) * smooth(place - before);
	return there * (0.06 + light) * (0.45 + 0.55 * near);
}

/** A jagged line that bends as it goes. */
function bent(random: Random, [x, y]: Spot, heading: number, long: number, size: number): Spot[] {
	const points: Spot[] = [[x, y]];
	const steps = Math.max(6, Math.min(18, Math.round(long / size / 9)));
	const bend = ((random() - 0.5) * 2.6) / steps;
	for (let i = 0; i < steps; i++) {
		heading += bend;
		const turn = heading + (random() - 0.5) * 2.3;
		const step = (long / steps) * (0.4 + random() * 1.3);
		x += Math.cos(turn) * step;
		y += Math.sin(turn) * step;
		points.push([x, y]);
	}
	return points;
}

/** What a bolt that goes by the middle of its path `past` seconds ago lights the gas with, from one end to its head. */
export function boltLights(
	strike: Strike,
	past: number,
	half: number,
	lasts: number,
	calm: boolean
): Lit[] {
	const { cross } = NEBULA_WEATHER.storm;
	const coming = past < -cross / 2;
	const head = coming || calm ? half : (past / cross) * 2 * half;
	return Array.from({ length: LIT }, (_, i) => {
		const part = (i / (LIT - 1)) * 2 - 1;
		const along = Math.min(head, half * Math.sign(part) * Math.abs(part) ** 1.6);
		const age = Math.max(0, sinceHead(past, along, half));
		const after = calm ? 0 : 0.34 * Math.exp(-age * 1.8) * Math.max(0, 1 - past / lasts);
		const light = coming
			? chargeLight(chargeOf(strike), (part + 1) / 2, strike, calm)
			: channelLight(age, past, calm) * (1 + Math.exp(-age * 9)) + after;
		return { ...boltAt(strike, along), light };
	});
}

/** Light on a place from the closest part of a bolt, in a shader. */
export const BOLT_GLSL = `
/** Where the gas is lit from, for each bolt: a place, one over how far that reaches, and how bright it is. */
uniform vec4 uBolt[${LIT * 2}];
uniform int uBolts;

float boltGlow(vec2 place) {
	float most = 0.0;
	for (int i = 1; i < uBolts * ${LIT}; i++) {
		if (i % ${LIT} == 0) continue;
		vec2 from = uBolt[i - 1].xy;
		vec2 to = uBolt[i].xy - from;
		float along = clamp(dot(place - from, to) / max(dot(to, to), 0.001), 0.0, 1.0);
		vec2 away = (place - from - to * along) * uBolt[i].z;
		float fall = 1.0 / (1.0 + dot(away, away));
		most = max(most, mix(uBolt[i - 1].w, uBolt[i].w, along) * fall * fall);
	}
	return most;
}
`;

/** `uBolt` for what's lit, where `place` says where something is in the drawing. */
export const boltUniform = (
	lit: Lit[],
	place: (at: Lit, reach: number) => { x: number; y: number; reach: number }
): number[] =>
	lit.flatMap((at) => {
		const { x, y, reach } = place(at, REACH);
		return [x, y, 1 / reach, at.light];
	});

/** The closest light to a place: where it is, one over its reach, and how bright it is. */
export function boltFlash(lit: Lit[], x: number, y: number): number[] {
	let best = { x: 0, y: 0, light: 0 };
	let least = Infinity;
	for (let i = 1; i < lit.length; i++) {
		const [from, to] = [lit[i - 1], lit[i]];
		const [dx, dy] = [to.x - from.x, to.y - from.y];
		const wanted = ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy || 1);
		const share = Math.max(0, Math.min(1, wanted));
		const at = { x: from.x + dx * share, y: from.y + dy * share };
		const far = Math.hypot(at.x - x, at.y - y);
		if (far >= least) continue;
		least = far;
		best = { ...at, light: from.light + (to.light - from.light) * share };
	}
	return [best.x, best.y, 1 / (REACH * 1.3), best.light * 0.6];
}

/** Draws lightning. Each bolt keeps the path and the branches that its seed gives it. */
export class PlasmaBolts {
	private forks = new Map<string, Channel[]>();

	private fork(strike: Strike, cell: number): Channel[] {
		const { seed } = strike;
		const key = `${seed} ${cell}`;
		const known = this.forks.get(key);
		if (known) return known;
		if (this.forks.size > 300) this.forks.clear();
		const random = seededRandom(Math.floor(seed * 1e9) + cell * 7919);
		const out: Channel[] = [];
		const way = headingAt(strike, cell * FORKS);
		const heading = way + (random() < 0.5 ? -1 : 1) * between(random, FORK_TURN);
		const long = random() < 0.1 ? between(random, [650, 1200]) : 90 + 420 * random() ** 2;
		wander(random, out, [0, 0], heading, long, { wide: 1.25, from: 0, level: 1 });
		this.forks.set(key, out);
		return out;
	}

	/** Adds one that went by the middle of its path `past` seconds ago. `middle` is that of the system. */
	add(
		lights: Lights,
		strike: Strike,
		middle: Spot,
		half: number,
		past: number,
		lasts: number,
		look: BoltLook
	): void {
		const { halo, gas, calm, plain, thick } = look;
		const through = Math.max(0, Math.min(1, past / lasts));
		const after = (calm ? 0.12 : 0.3) * (1 - through) ** 2;
		const run = 5;
		const loose = through * 14;
		const corners = cornersOf(strike, half, half / 70);
		for (let first = 0; first < corners.length - 1; first += run) {
			const from = corners[first];
			const age = sinceHead(past, from, half);
			if (age < 0 && !calm) break;
			const shown = channelLight(age, past, calm);
			const tip = calm ? 0 : Math.exp(-age * 28);
			const points = corners.slice(first, first + run + 1).map((along): Spot => {
				const { x, y } = boltAt(strike, along);
				const [aside, down] = [chance(along, 3) - 0.5, chance(3, along) - 0.5];
				return [middle[0] + x + aside * loose, middle[1] + y + down * loose];
			});
			const wide = (2.1 + tip * 2.4) * thick;
			if (shown > 0.02) {
				if (!plain) trace(lights, points, () => wide * 12, halo, shown * 0.13);
				trace(lights, points, () => wide * 3.4, halo, shown * 0.5);
				trace(lights, points, () => wide, CORE, Math.min(1, shown * 1.2));
			}
			trace(lights, points, () => wide * (1.6 + through * 6), gas, after);
		}
		this.addSplit(lights, strike, middle, half, past, look);
		const every = Math.ceil(half / 1600) * (plain ? 2 : 1);
		for (let i = -Math.floor(half / FORKS / every); i * every * FORKS < half; i++) {
			if (chance(i * every, Math.floor(strike.seed * 1000)) < 0.55)
				this.addFork(lights, strike, middle, i * every, half, past, look);
		}
	}

	/** Adds a weaker strand that leaves some bolts, runs beside them for a while and joins them again. */
	private addSplit(
		lights: Lights,
		strike: Strike,
		middle: Spot,
		half: number,
		past: number,
		{ halo, calm, thick }: BoltLook
	): void {
		const random = seededRandom(Math.floor(strike.seed * 1e9) + 31);
		if (random() > SPLIT.odds) return;
		const long = between(random, SPLIT.long);
		const out = between(random, SPLIT.out);
		const from = random() < 0.5 ? out : -out - long;
		const shown = channelLight(sinceHead(past, from, half), past, calm) * 0.6;
		if (shown < 0.02) return;
		const wide = between(random, SPLIT.wide) * (random() < 0.5 ? -1 : 1);
		const way = headingAt(strike, from + long / 2);
		const steps = 16;
		const points = Array.from({ length: steps + 1 }, (_, i): Spot => {
			const share = i / steps;
			const { x, y } = boltAt(strike, from + share * long);
			const off = Math.sin(share * Math.PI) ** 0.6 * wide * (0.7 + 0.6 * random());
			return [middle[0] + x - Math.sin(way) * off, middle[1] + y + Math.cos(way) * off];
		});
		trace(lights, points, () => 5 * thick, halo, shown * 0.45);
		trace(lights, points, () => 1.3 * thick, CORE, shown);
	}

	/** Adds thin lightning far off: dim, without a white middle, and with one soft flicker. */
	addFar(
		lights: Lights,
		{ x, y, turn, long, age, lasts, seed }: FarBolt,
		middle: Spot,
		{ halo, gas, calm, plain, thick }: BoltLook
	): void {
		const key = `far ${seed}`;
		let channels = this.forks.get(key);
		if (!channels) {
			channels = [];
			const random = seededRandom(Math.floor(seed * 1e9));
			wander(random, channels, [0, 0], turn, long, { wide: 1, from: 0, level: 1 });
			this.forks.set(key, channels);
		}
		const through = age / lasts;
		const up = Math.min(1, age / 0.08);
		const again = 0.5 * Math.exp(-(((through - 0.6) / 0.14) ** 2));
		const light = calm ? 0.35 * Math.sin(through * Math.PI) : up * Math.exp(-through * 5) + again;
		const shown = light * 0.4;
		if (shown < 0.01) return;
		const color = mix(gas, halo, 0.6);
		for (const { points, wide, level } of channels) {
			if (plain && level > 1) continue;
			const placed = points.map(([px, py]): Spot => [middle[0] + x + px, middle[1] + y + py]);
			const width = (part: number) => wide * thick * (1.1 - part * 0.6);
			if (!plain) trace(lights, placed, (part) => width(part) * 7, color, (shown * 0.3) / level);
			trace(lights, placed, (part) => width(part) * 1.6, color, shown / level);
		}
	}

	private addFork(
		lights: Lights,
		strike: Strike,
		middle: Spot,
		cell: number,
		half: number,
		past: number,
		{ halo, calm, thick }: BoltLook
	): void {
		const along = cell * FORKS;
		const age = sinceHead(past, along, half);
		if (age < 0 && !calm) return;
		const shown = channelLight(age, past, calm) * (calm ? 0.6 : 0.25 + 0.75 * Math.exp(-age * 7));
		if (shown < 0.02) return;
		const grown = calm ? Infinity : 30 + age * GROWS;
		const { x, y } = boltAt(strike, along);
		for (const { points, wide, from, to, level } of this.fork(strike, cell)) {
			if (from > grown) continue;
			const share = Math.min(1, (grown - from) / (to - from));
			const placed = points
				.slice(0, Math.max(2, Math.ceil(points.length * share)))
				.map(([px, py]): Spot => [middle[0] + x + px, middle[1] + y + py]);
			const width = (part: number) => wide * thick * (1.1 - part * 0.85);
			trace(lights, placed, (part) => width(part) * 4, halo, (shown * 0.42) / level);
			trace(lights, placed, width, CORE, shown / level);
		}
	}

	/**
	 * Adds charge that builds up along its path before it comes: threads that crackle in and out around
	 * it, motes that drift in, and at the end a broken leader that feels its way ahead.
	 */
	addCharge(lights: Lights, strike: Strike, middle: Spot, half: number, look: BoltLook): void {
		if (look.calm) return;
		const near = chargeOf(strike);
		const gathers = smooth((near - GATHERS) / (1 - GATHERS));
		const size = Math.max(SPARKS * look.thick, half / 14);
		const own = Math.floor(strike.seed * 1000);
		const slots = look.plain ? 1 : 4;
		for (let cell = -Math.ceil(half / size); cell * size < half; cell++) {
			const there = reached(near, (cell * size) / half / 2 + 0.5);
			if (!there) continue;
			for (let slot = 0; slot < slots; slot++) {
				const key = cell * 5 + slot;
				const life = 0.05 + 0.1 * chance(key, own);
				const every = life + 0.1 + 0.3 * chance(own, key);
				const ticks = strike.age / every + chance(key, 5);
				const through = ((ticks % 1) * every) / life;
				if (through >= 1) continue;
				const random = seededRandom(own * 7919 + key * 613 + Math.floor(ticks) * 104_729);
				if (random() > there * (0.3 + 0.45 * near + 0.25 * gathers)) continue;
				const along = (cell + random()) * size;
				this.addThread(lights, strike, middle, along, through, gathers, random, look);
			}
			if (!look.plain) this.addMote(lights, strike, middle, cell, size, there, look);
		}
		if (gathers) this.addLeader(lights, strike, middle, half, gathers, look);
	}

	/** A short, bent thread with a fork or two that lights up once. */
	private addThread(
		lights: Lights,
		strike: Strike,
		middle: Spot,
		along: number,
		through: number,
		gathers: number,
		random: Random,
		{ halo, gas, thick }: BoltLook
	): void {
		const aside = (random() + random() - 1) * (150 - 120 * gathers) * thick;
		const way = headingAt(strike, along);
		const { x, y } = boltAt(strike, along);
		const start: Spot = [
			middle[0] + x - Math.sin(way) * aside,
			middle[1] + y + Math.cos(way) * aside
		];
		const back = random() < 0.35 ? Math.PI : 0;
		const heading = way + back + (random() - 0.5) * (2.6 - 1.4 * gathers);
		const long = (26 + 120 * random() ** 1.7) * thick;
		const shown = Math.sin(through * Math.PI) * between(random, [0.3, 1]) * (0.6 + 0.4 * gathers);
		const wide = between(random, [0.6, 1.3]) * thick;
		const color = mix(gas, halo, random() * 0.6);
		const hot = mix(mix(color, CORE, 0.45), CORE, gathers * 0.7);
		const main = bent(random, start, heading, long, thick);
		const forks = random() < 0.65 ? (random() < 0.3 ? 2 : 1) : 0;
		const all = [main];
		for (let i = 0; i < forks; i++) {
			const at = main[2 + Math.floor(random() * (main.length - 4))];
			const side = (random() < 0.5 ? -1 : 1) * between(random, [0.4, 1.1]);
			all.push(bent(random, at, heading + side, long * between(random, [0.3, 0.6]), thick));
		}
		for (const [i, points] of all.entries()) {
			const size = i ? wide * 0.65 : wide;
			const taper = i
				? (part: number) => 1 - part
				: (part: number) => Math.sin(Math.min(1, part + 0.06) * Math.PI) ** 0.7;
			trace(lights, points, (part) => 7 * size * taper(part), color, shown * 0.28);
			trace(lights, points, (part) => 1.1 * size * taper(part), hot, shown);
		}
		const [gx, gy] = main[main.length >> 1];
		lights.glow(gx, gy, long * 0.55, color, shown * 0.14);
	}

	/** A glowing speck that drifts in toward its path. */
	private addMote(
		lights: Lights,
		strike: Strike,
		middle: Spot,
		cell: number,
		size: number,
		there: number,
		{ gas, thick }: BoltLook
	): void {
		const own = Math.floor(strike.seed * 1000);
		for (let i = 0; i < 2; i++) {
			const key = cell * 2 + i;
			const ticks = strike.age / (0.55 + 0.4 * chance(own, key)) + chance(key, 23);
			const through = ticks % 1;
			const turn = Math.floor(ticks) * 17 + own;
			const side = (chance(turn, key) - 0.5) * 2;
			const aside = Math.sign(side) * (50 + 130 * Math.abs(side)) * (1 - through ** 1.6) * thick;
			const { x, y } = boltAt(strike, (cell + chance(key, turn)) * size + through * 30 * thick);
			const shown = there * Math.sin(through * Math.PI) * (0.12 + 0.4 * chance(turn, 3) ** 2);
			const at: Spot = [
				middle[0] + x - Math.sin(strike.turn) * aside,
				middle[1] + y + Math.cos(strike.turn) * aside
			];
			lights.glow(...at, (7 + 12 * chance(3, turn)) * thick, gas, shown * 0.6);
			lights.glow(...at, (1 + chance(key, 31)) * thick, mix(gas, CORE, 0.5), shown);
		}
	}

	/** The faint start of the bolt, in steps with gaps between them. */
	private addLeader(
		lights: Lights,
		strike: Strike,
		middle: Spot,
		half: number,
		gathers: number,
		{ halo, plain, thick }: BoltLook
	): void {
		const step = Math.max(64 * thick, half / 24);
		const own = Math.floor(strike.seed * 1000);
		const hop = Math.floor(gathers * 9) / 9;
		const head = -half + hop * half * 1.25;
		for (let from = -half, i = 0; from < head; from += step, i++) {
			if (chance(i, own) < 0.28) continue;
			const shown = 0.26 + 0.6 * Math.exp((from - head) / (step * 4));
			const long = step * (0.55 + 0.5 * chance(own, i));
			const points = Array.from({ length: 7 }, (_, k): Spot => {
				const { x, y } = boltAt(strike, from + (k / 6) * long);
				const [aside, down] = [chance(i * 7 + k, own) - 0.5, chance(own, i * 7 + k) - 0.5];
				return [middle[0] + x + aside * 15 * thick, middle[1] + y + down * 15 * thick];
			});
			const taper = (part: number) => Math.sin(Math.min(1, part + 0.1) * Math.PI) ** 0.5;
			trace(lights, points, (part) => 6 * thick * taper(part), halo, shown * 0.4);
			trace(lights, points, (part) => 1.1 * thick * taper(part), mix(halo, CORE, 0.6), shown);
			if (plain || chance(i, own + 9) > 0.35) continue;
			const random = seededRandom(own * 31 + i);
			const side = (random() < 0.5 ? -1 : 1) * between(random, [0.5, 1]);
			const fork = bent(
				random,
				points[3],
				headingAt(strike, from + long / 2) + side,
				50 * thick * (0.5 + random()),
				thick
			);
			trace(lights, fork, (part) => 0.8 * thick * (1 - part), halo, shown * 0.8);
		}
	}

	/** Adds arcs that run over the hull into a small rod, `age` seconds after it caught lightning. */
	addRod(
		lights: Lights,
		age: number,
		ship: { x: number; y: number; angle: number },
		length: number,
		{ halo, calm, plain }: BoltLook
	): void {
		const left = 1 - age / ROD;
		if (left <= 0) return;
		const { x, y, angle } = ship;
		const rod = rodOf(ship, length);
		const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
		const size = Math.max(0.5, Math.min(1.4, length / 110));
		const tall = length * 0.05;
		lights.add(
			'line',
			rod.x - cos * tall,
			rod.y - sin * tall,
			rod.x + cos * tall,
			rod.y + sin * tall,
			1.3 * size,
			CORE,
			left
		);
		lights.glow(rod.x, rod.y, length * 0.22, halo, left * (calm ? 0.35 : 0.8));
		if (calm) return;
		for (let slot = 0; slot < (plain ? 2 : 5); slot++) {
			const ticks = age / (0.12 + 0.07 * chance(slot, 41)) + chance(41, slot);
			const random = seededRandom(slot * 101 + Math.floor(ticks) * 7907 + 5);
			const [along, across] = [(random() - 0.5) * 0.85 * length, (random() - 0.5) * 0.3 * length];
			const from: Spot = [x + sin * along + cos * across, y - cos * along + sin * across];
			const points = Array.from({ length: 8 }, (_, i): Spot => {
				const share = i / 7;
				const loose = Math.sin(share * Math.PI) * length * 0.09;
				return [
					from[0] + (rod.x - from[0]) * share + (random() - 0.5) * loose,
					from[1] + (rod.y - from[1]) * share + (random() - 0.5) * loose
				];
			});
			const shown = Math.sin((ticks % 1) * Math.PI) * left;
			trace(lights, points, () => 4 * size, halo, shown * 0.5);
			trace(lights, points, () => 0.9 * size, CORE, shown);
		}
	}

	/** Adds tiny arcs that crawl over the hull of a ship that's about to be hit. */
	addHullArcs(
		lights: Lights,
		strike: Strike,
		[x, y]: Spot,
		ship: { angle: number; length: number },
		{ halo, calm, plain }: BoltLook
	): void {
		const left = NEBULA_WEATHER.storm.warning - strike.age;
		if (calm || left <= 0 || left > HULL) return;
		const { angle, length } = ship;
		const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
		const size = Math.max(0.5, Math.min(1.4, length / 110));
		const own = Math.floor(strike.seed * 1000);
		for (let slot = 0; slot < (plain ? 2 : 5); slot++) {
			const ticks = strike.age / (0.11 + 0.09 * chance(slot, own)) + chance(own, slot);
			const random = seededRandom(own * 53 + slot * 101 + Math.floor(ticks) * 7907);
			if (random() > 0.45 + 0.5 * (1 - left / HULL)) continue;
			const [along, across] = [(random() - 0.5) * 0.8 * length, (random() - 0.5) * 0.26 * length];
			const start: Spot = [x + sin * along + cos * across, y - cos * along + sin * across];
			const shown = Math.sin((ticks % 1) * Math.PI);
			const long = length * between(random, [0.12, 0.3]);
			const points = bent(random, start, random() * Math.PI * 2, long, size * 0.6);
			trace(lights, points, (part) => 4 * size * (1 - part * 0.7), halo, shown * 0.5);
			trace(lights, points, (part) => 0.9 * size * (1 - part * 0.7), CORE, shown);
		}
	}
}
