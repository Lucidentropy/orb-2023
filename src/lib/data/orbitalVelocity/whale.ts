import { between, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type { WhalePose, WhaleVisit } from '$lib/types/orbitalVelocity';
import { SYSTEMS } from './systems';

/** One surfaces somewhere in each of these, in milliseconds. */
export const WHALE_WINDOW = 20 * 60_000;
export const WHALE = {
	/** Pixels from its nose to its flukes. */
	length: 1000,
	/** Pixels a second. */
	speed: 75,
	/** Seconds a visit takes, coming up and going down included. */
	seconds: [150, 270] as [number, number],
	rise: 14,
	dive: 16
};
/** How far from the middle of a system it circles, and how wide, in pixels. */
const OFFSET: [number, number] = [0, 1200];
const CIRCLE: [number, number] = [800, 1500];
/** How much its circle bulges, as a share of its radius. */
const BULGE = 0.18;

/** How far it leans out of our space at most, in radians, and where along the fourth axis it's out of reach. */
const LEAN = 0.55;
const BELOW = { before: 0.75, after: -0.95 };
/** Seconds between rolls that swap its two pairs of flippers, and how long one takes. */
const ROLL = { every: 38, takes: 13 };

const smooth = (from: number, to: number, value: number) => {
	const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
	return t * t * (3 - 2 * t);
};

export function whaleVisit(random: Random, system: string, start: number): WhaleVisit {
	const away = between(random, OFFSET);
	const side = random() * Math.PI * 2;
	return {
		system,
		start,
		seconds: between(random, WHALE.seconds),
		x: Math.cos(side) * away,
		y: Math.sin(side) * away,
		radius: between(random, CIRCLE),
		from: random() * Math.PI * 2,
		turn: random() < 0.5 ? -1 : 1
	};
}

/** A visit in which it comes up a little ahead of a place, for the Sandbox. */
export function whaleBeside(
	random: Random,
	system: string,
	place: { x: number; y: number },
	start: number
): WhaleVisit {
	const visit = { ...whaleVisit(random, system, start), seconds: 90 };
	const { x, y } = whaleAt(visit, start + 8000);
	return { ...visit, x: visit.x + place.x - x, y: visit.y + place.y - 260 - y };
}

let last: { window: number; visit: WhaleVisit } | null = null;

/** The visit in one window, the same for everyone. It's over before the next window starts. */
export function visitIn(window: number): WhaleVisit {
	if (last?.window === window) return last.visit;
	const random = seededRandom(window * 2654435761);
	const { id } = SYSTEMS[Math.floor(random() * SYSTEMS.length)];
	const spare = WHALE_WINDOW - WHALE.seconds[1] * 1000;
	const visit = whaleVisit(random, id, window * WHALE_WINDOW + random() * spare);
	last = { window, visit };
	return visit;
}

export const isUp = ({ start, seconds }: WhaleVisit, now: number): boolean =>
	now >= start && now < start + seconds * 1000;

/** The whale that's in a system at a time in milliseconds since 1970, if there is one. */
export function whaleIn(systemId: string, now: number): WhaleVisit | null {
	const visit = visitIn(Math.floor(now / WHALE_WINDOW));
	return visit.system === systemId && isUp(visit, now) ? visit : null;
}

function placeAt({ x, y, radius, from, turn }: WhaleVisit, t: number): [number, number] {
	const angle = from + (turn * t * WHALE.speed) / radius;
	const out = radius * (1 + BULGE * Math.sin(angle * 2 + from));
	return [x + Math.cos(angle) * out, y + Math.sin(angle) * out];
}

/** Where it is, and how it lies across the fourth dimension. */
export function whaleAt(visit: WhaleVisit, now: number): WhalePose {
	const t = (now - visit.start) / 1000;
	const left = visit.seconds - t;
	const [x, y] = placeAt(visit, t);
	const [nx, ny] = placeAt(visit, t + 0.1);
	const [up, down] = [Math.min(1, t / WHALE.rise), Math.max(0, 1 - left / WHALE.dive)];
	const rolls = t / ROLL.every;
	const roll = Math.floor(rolls) + smooth(1 - ROLL.takes / ROLL.every, 1, rolls % 1);
	return {
		x,
		y,
		heading: Math.atan2(nx - x, y - ny),
		depth:
			BELOW.before * (1 - smooth(0, 1, up)) +
			BELOW.after * smooth(0, 1, down) +
			0.03 * Math.sin(t * 0.4) * smooth(0.8, 1, up) * (1 - down),
		lean: LEAN * Math.max(1 - smooth(0.4, 1, up), smooth(0, 0.6, down)),
		roll: (roll * Math.PI) / 2,
		stroke: t * 1.1,
		breaking: Math.max(
			smooth(0, 0.25, up) * (1 - smooth(0.7, 1, up)),
			smooth(0, 0.3, down) * (1 - smooth(0.75, 1, down))
		)
	};
}
