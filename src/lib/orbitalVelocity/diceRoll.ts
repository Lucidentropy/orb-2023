import { seededRandom } from './random';

type Vec = [number, number, number];
/** Column vectors: where a die's own x, y and z point on the table. */
type Turn = [Vec, Vec, Vec];

export interface DieFrame {
	at: Vec;
	turn: Turn;
}

/**
 * Everything is in die widths. The dice come in over the left edge, which is at 0, and stay within
 * these bounds, with `depth` around the middle. Up is z.
 */
export const ROOM = { width: 10, depth: 3.4 };
export const FRAME_MS = 1000 / 60;

const STEP = 1 / 240;
const LONGEST = 4;
const GRAVITY = 30;
/** A cube's moment of inertia, for a mass of 1. */
const INERTIA = 1 / 6;
const FRICTION = 0.35;
const BOUNCE = 0.5;
/** Dice push each other apart as balls that reach their upright edges, so they never overlap. */
const APART = 1.42;
const TRIES = 60;
/** The same with a table full of them, where corners may overlap a little, or they’d never fit. */
const CROWDED = 1.15;
const CROWD = 6;
/** How often late dice are thrown at the usual distance before they may lie that close too. */
const ROOMY_TRIES = 20;

/** Which way each face points on the die, from 1 to 6. Opposite faces add up to 7. */
const FACE_WAYS: Vec[] = [
	[0, 0, 1],
	[1, 0, 0],
	[0, 1, 0],
	[0, -1, 0],
	[-1, 0, 0],
	[0, 0, -1]
];

const add = (a: Vec, b: Vec, by = 1): Vec => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
/** Not `Math.hypot`, which isn't the same to the last digit in every browser. */
const lengthOf = (a: Vec) => Math.sqrt(dot(a, a));
const scaled = (a: Vec, by: number): Vec => [a[0] * by, a[1] * by, a[2] * by];
const unit = (a: Vec): Vec => scaled(a, 1 / (lengthOf(a) || 1));
const apply = (turn: Turn, v: Vec): Vec =>
	add(add(scaled(turn[0], v[0]), turn[1], v[1]), turn[2], v[2]);

/** The turn with its three directions at right angles again, after small steps have bent them. */
function squared(turn: Turn): Turn {
	const x = unit(turn[0]);
	const y = unit(add(turn[1], x, -dot(turn[1], x)));
	return [x, y, cross(x, y)];
}

const CORNERS: Vec[] = [-0.5, 0.5].flatMap((x) =>
	[-0.5, 0.5].flatMap((y) => [-0.5, 0.5].map((z): Vec => [x, y, z]))
);

/** What the dice bounce off: which way it pushes, and how far it is from the start. */
interface Side {
	way: Vec;
	off: number;
}

const EDGES: Side[] = [
	{ way: [0, 0, 1], off: 0 },
	{ way: [-1, 0, 0], off: -ROOM.width },
	{ way: [0, 1, 0], off: -ROOM.depth / 2 },
	{ way: [0, -1, 0], off: -ROOM.depth / 2 }
];

interface Die {
	at: Vec;
	speed: Vec;
	spin: Vec;
	turn: Turn;
}

/** Pushes a die away from whatever its corners have gone into. */
function collide(die: Die) {
	for (const { way, off } of EDGES) {
		let deepest = 0;
		for (const corner of CORNERS) {
			const arm = apply(die.turn, corner);
			const depth = off - dot(add(die.at, arm), way);
			if (depth <= 0) continue;
			deepest = Math.max(deepest, depth);
			const speed = add(die.speed, cross(die.spin, arm));
			const into = dot(speed, way);
			if (into >= 0) continue;
			const turned = cross(arm, way);
			const bounce = into < -1.5 ? BOUNCE : 0;
			const push = (-(1 + bounce) * into) / (1 + dot(turned, turned) / INERTIA);
			const slide = add(speed, way, -into);
			const along = unit(slide);
			const dragged = cross(arm, along);
			const grip = Math.min(
				FRICTION * push,
				lengthOf(slide) / (1 + dot(dragged, dragged) / INERTIA)
			);
			const hit = add(scaled(way, push), along, -grip);
			die.speed = add(die.speed, hit);
			die.spin = add(die.spin, cross(arm, hit), 1 / INERTIA);
		}
		die.at = add(die.at, way, deepest * 0.6);
	}
}

function knock(a: Die, b: Die, apart: number) {
	const between = add(b.at, a.at, -1);
	const gap = lengthOf(between);
	if (gap >= apart) return;
	const way = unit(between);
	a.at = add(a.at, way, (gap - apart) / 2);
	b.at = add(b.at, way, (apart - gap) / 2);
	const into = dot(add(b.speed, a.speed, -1), way);
	if (into >= 0) return;
	a.speed = add(a.speed, way, into * 0.7);
	b.speed = add(b.speed, way, -into * 0.7);
}

/** Bounces a die off one that's lying there already, which doesn't budge. */
function glance(die: Die, lying: Vec, apart: number) {
	const between = add(die.at, lying, -1);
	if (lengthOf(between) >= apart) return;
	const way = unit(between);
	die.at = add(lying, way, apart);
	const into = dot(die.speed, way);
	if (into < 0) die.speed = add(die.speed, way, -into * 1.4);
}

function thrown(index: number, random: () => number): Die {
	const spread = (size: number) => (random() - 0.5) * size;
	return {
		at: [-2.2 - index * 0.9 + spread(0.4), ((index % 3) - 1) * 1.05, 1.2 + random() * 0.8],
		speed: [18 + spread(5), spread(4), 1 + spread(3)],
		spin: [spread(24), 14 + spread(16), spread(24)],
		turn: squared([
			[spread(1), spread(1), spread(1)],
			[spread(1), spread(1), spread(1)],
			[0, 0, 1]
		])
	};
}

/** The die's own direction that ends up pointing up, or null if it isn't lying flat. */
function topOf({ at, turn }: Die): Vec | null {
	const up: Vec = [turn[0][2], turn[1][2], turn[2][2]];
	const axis = up.findIndex((part) => Math.abs(part) > 0.995);
	if (axis < 0 || at[2] > 0.56) return null;
	const top: Vec = [0, 0, 0];
	top[axis] = Math.sign(up[axis]);
	return top;
}

/** The turn of a cube that brings one of its sides to where another one is. */
function bring(from: Vec, to: Vec): Turn {
	const side = FACE_WAYS.find((way) => dot(way, from) === 0 && dot(way, to) === 0)!;
	const last = cross(from, side);
	const lands = cross(to, side);
	const column = (axis: number): Vec =>
		add(add(scaled(to, from[axis]), side, side[axis]), lands, last[axis]);
	return [column(0), column(1), column(2)];
}

/**
 * One throw played out until every die is still, or null if one ends up leaning, rolls back out,
 * gets stuck against a die that's `lying` there or never stops.
 */
function attempt(
	faces: readonly number[],
	random: () => number,
	lying: Vec[] = [],
	apart = APART
): DieFrame[][] | null {
	const dice = faces.map((_, index) => thrown(index, random));
	const frames: DieFrame[][] = [];
	let still = 0;
	for (let step = 0; step < LONGEST / STEP; step++) {
		for (const die of dice) {
			die.speed[2] -= GRAVITY * STEP;
			die.at = add(die.at, die.speed, STEP);
			die.turn = squared(die.turn.map((way) => add(way, cross(die.spin, way), STEP)) as Turn);
			collide(die);
			const drag = die.at[2] < 0.9 ? 0.997 : 1;
			die.speed = scaled(die.speed, drag);
			die.spin = scaled(die.spin, drag);
		}
		for (let a = 0; a < dice.length; a++)
			for (let b = a + 1; b < dice.length; b++) knock(dice[a], dice[b], apart);
		for (const die of dice) for (const at of lying) glance(die, at, apart);
		if (step % 4 === 0) frames.push(dice.map(({ at, turn }) => ({ at, turn })));
		const calm = dice.every(
			(die) => topOf(die) && lengthOf(die.speed) < 0.35 && lengthOf(die.spin) < 0.5
		);
		still = calm ? still + 1 : 0;
		if (still < 24) continue;
		if (dice.some((die) => die.at[0] < 0.9)) return null;
		if (dice.some((die) => lying.some((at) => lengthOf(add(die.at, at, -1)) < apart * 0.92)))
			return null;
		const fixes = dice.map((die, index) => bring(FACE_WAYS[faces[index] - 1], topOf(die)!));
		return frames.map((frame) =>
			frame.map(({ at, turn }, index) => ({
				at,
				turn: fixes[index].map((way) => apply(turn, way)) as Turn
			}))
		);
	}
	return null;
}

/**
 * A throw of the dice that comes up with the given faces. The dice roll freely, and then the
 * symbols are put on them so that the right ones are on top where they stopped. The same seed always
 * rolls the same way, on the server and in every browser, whatever comes up.
 */
export function rollDice(faces: readonly number[], seed: number): DieFrame[][] {
	const random = seededRandom(seed);
	for (let tries = 0; tries < TRIES; tries++) {
		const frames = attempt(faces, random);
		if (frames) return frames;
	}
	return [restingDice(faces)];
}

/**
 * More dice thrown in among those that have stopped, which stay as they are. Each frame has all of
 * them, the new ones last. Null in the odd case that there's no room.
 */
export function rollLate(
	lying: DieFrame[],
	faces: readonly number[],
	seed: number
): DieFrame[][] | null {
	const random = seededRandom(seed);
	const taken = lying.map(({ at }) => at);
	for (let tries = 0; tries < TRIES; tries++) {
		const tight = tries >= ROOMY_TRIES || lying.length + faces.length > CROWD;
		const frames = attempt(faces, random, taken, tight ? CROWDED : APART);
		if (frames) return frames.map((frame) => [...lying, ...frame]);
	}
	return null;
}

/** Dice lying in a row with the given faces up. */
export const restingDice = (faces: readonly number[]): DieFrame[] =>
	faces.map((face, index) => ({
		at: [1.6 + index * 1.9, (index % 2) * 0.35, 0.5],
		turn: bring(FACE_WAYS[face - 1], [0, 0, 1])
	}));
