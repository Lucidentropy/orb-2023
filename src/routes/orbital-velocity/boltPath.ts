import { chance } from './garble';

interface Point {
	x: number;
	y: number;
}

/** Lightning on its way through a place, or that went through it. `turn` is the way it goes, and `age` is in seconds. */
export interface Strike extends Point {
	turn: number;
	age: number;
	seed: number;
	/** Where along its path a lightning rod caught it, and how far that bent it. */
	caught?: Point & { along: number };
}

/** Where the lightning rod is on a ship: a bit behind the middle. */
export const rodOf = ({ x, y, angle }: Point & { angle: number }, length: number): Point => ({
	x: x - Math.sin(angle) * length * 0.15,
	y: y + Math.cos(angle) * length * 0.15
});

/** Pixels of the path to each side that bend toward a lightning rod. */
const PULLED = 260;

/**
 * The bends in its path, from long swings to fine jitter: about how long each part is in pixels, and how
 * far the corners go to the side and along the path.
 */
const BENDS = [
	[1100, 330, 0],
	[380, 150, 110],
	[120, 62, 38],
	[36, 21, 12]
];
const FINEST = BENDS.length - 1;

/** Pixels between the places that are looked at for the closest one. */
const STEP = 12;

/** Which corner of a size this is for, of a bolt with this seed. */
const keyOf = (seed: number, size: number): number => Math.floor(seed * 1000) + size * 17;

/** Where a corner is along the path, in parts of its size. They're unevenly far apart. */
const cornerAt = (i: number, key: number): number => i + (chance(i, key + 7) - 0.5) * 0.75;

/** How far a corner is out, -1 to 1, and mostly to one side or the other. */
function outAt(i: number, key: number): number {
	const value = chance(i, key) * 2 - 1;
	return Math.sign(value) * Math.sqrt(Math.abs(value));
}

interface Corner {
	at: number;
	aside: number;
	ahead: number;
}

const corners = new Map<number, Corner>();

/** A corner of its path, kept as every frame asks for the same ones many times. */
function cornerOf(i: number, key: number): Corner {
	const id = key * 8192 + i;
	let corner = corners.get(id);
	if (corner) return corner;
	if (corners.size > 8000) corners.clear();
	corner = { at: cornerAt(i, key), aside: outAt(i, key), ahead: outAt(i, key + 5) };
	corners.set(id, corner);
	return corner;
}

/** How far its path is to the side of a straight line, and how far ahead along it. */
function sway(seed: number, along: number): [number, number] {
	let [aside, ahead] = [0, 0];
	for (const [size, [long, far, on]] of BENDS.entries()) {
		const key = keyOf(seed, size);
		const at = along / long;
		let before = Math.floor(at);
		if (at < cornerOf(before, key).at) before--;
		else if (at >= cornerOf(before + 1, key).at) before++;
		const [one, other] = [cornerOf(before, key), cornerOf(before + 1, key)];
		const share = (at - one.at) / (other.at - one.at);
		aside += (one.aside + (other.aside - one.aside) * share) * far;
		ahead += (one.ahead + (other.ahead - one.ahead) * share) * on;
	}
	return [aside, ahead];
}

const starts = new Map<number, [number, number]>();

/** The same for where it was aimed, which every other place goes by. */
function swayAtStart(seed: number): [number, number] {
	let start = starts.get(seed);
	if (start) return start;
	if (starts.size > 100) starts.clear();
	starts.set(seed, (start = sway(seed, 0)));
	return start;
}

/** Where its path is about this many pixels past the place it was aimed at, or before that if it's below 0. */
export function boltAt({ x, y, turn, seed, caught }: Strike, along: number): Point {
	const [aside, ahead] = sway(seed, along);
	const [aimed, short] = swayAtStart(seed);
	const [off, on] = [aside - aimed, along + ahead - short];
	const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
	const near = caught ? Math.max(0, 1 - Math.abs(along - caught.along) / PULLED) ** 2 : 0;
	return {
		x: x + cos * on - sin * off + (caught?.x ?? 0) * near,
		y: y + sin * on + cos * off + (caught?.y ?? 0) * near
	};
}

/** Which way its path goes around a place along it, without the finer bends. */
export function headingAt(strike: Strike, along: number): number {
	const [from, to] = [boltAt(strike, along - 70), boltAt(strike, along + 70)];
	return Math.atan2(to.y - from.y, to.x - from.x);
}

/** How far along its path the corners are, skipping some where they would be closer than `least` pixels. */
export function cornersOf({ seed }: Strike, half: number, least: number): number[] {
	const [long] = BENDS[FINEST];
	const key = keyOf(seed, FINEST);
	const every = Math.max(1, Math.round(least / long));
	const out = [-half];
	for (let i = Math.ceil(-half / long / every) * every; i * long < half; i += every) {
		const along = cornerAt(i, key) * long;
		if (along > -half && along < half) out.push(along);
	}
	out.push(half);
	return out;
}

/** The part of its path that's closest to a place, how far that is, and how far along. */
export function nearestOnBolt(
	strike: Strike,
	{ x, y }: Point
): Point & { far: number; along: number } {
	const [dx, dy] = [x - strike.x, y - strike.y];
	const along = dx * Math.cos(strike.turn) + dy * Math.sin(strike.turn);
	let best = { x: 0, y: 0, far: Infinity, along: 0 };
	let from = boltAt(strike, along - 400 - STEP);
	for (let past = -400; past <= 400; past += STEP) {
		const to = boltAt(strike, along + past);
		const [over, down] = [to.x - from.x, to.y - from.y];
		const wanted = ((x - from.x) * over + (y - from.y) * down) / (over * over + down * down || 1);
		const share = Math.max(0, Math.min(1, wanted));
		const at = { x: from.x + over * share, y: from.y + down * share };
		const far = Math.hypot(at.x - x, at.y - y);
		if (far < best.far) best = { ...at, far, along: along + past - STEP * (1 - share) };
		from = to;
	}
	return best;
}
