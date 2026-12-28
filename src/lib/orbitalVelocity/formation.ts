import type { FormationId, FormationPlace, ShipState, ShipStats } from '$lib/types/orbitalVelocity';
import { shortestTurn } from './flight';

/** Room between the ships of a formation, in pixels. */
const ROOM = 45;
/** Ships are narrower than they're long, so side by side they need this share of their length. */
const ABREAST = 0.7;
/** Seconds that a ship takes to close in on its place, and that a formation takes to come around. */
const CLOSE_IN = 2.5;
const COME_AROUND = 1.5;
/** The same around a leader that stands still and turns, for a strict formation and for a steady one. */
const TURN_WITH = 0.2;
const DRIFT_AROUND = 4;
/** Below this discipline, ships don't mind which way a leader that stands still points. */
const MINDS_TURNS = 0.6;
/** The share of a ship's acceleration it has for circling its leader as the formation turns. */
const CIRCLING = 0.25;
/** The share of its engines' power that a ship in its place has for small corrections without turning. */
const NUDGE = 0.3;
/**
 * How far off its speed can be before a ship turns away much from where its formation points: what
 * it gains in this many seconds of thrust, up to `CALM_MOST` pixels a second.
 */
const CALM = 0.2;
const CALM_MOST = 80;
/** Radians a second that an undisciplined ship's wandering place goes around at, slowest and fastest. */
const WANDER_SPEED: [number, number] = [0.12, 0.35];

/** How far out ships without a formation start, one after another, as a share of a ring's size. */
const SCATTER = [1.1, 1.6, 1.25, 1.05, 1.7, 1.3];
/** How far out they may go, as a share of a ring's size: at full discipline, and what's added at none. */
const ROAMS = { strict: 1.5, loose: 2.8 };
/** Pixels a second that they meander at within that. */
const MEANDER = 14;
/** How fast they move apart, for every pixel that they're too close by. */
const CROWDED = 1;

/** How a ship drifts around its place. */
export interface Wander {
	speeds: [number, number];
	phases: [number, number];
}

/** Places in pairs on both sides, each further out than the one before it on that side. */
function pairs(lead: number, ships: number[], behind: (length: number, row: number) => number) {
	const out = [lead / 2, lead / 2];
	return ships.map((length, i) => {
		const side = i % 2;
		const right = out[side] * ABREAST + length / 2 + ROOM;
		out[side] = right / ABREAST + length / 2;
		return { right: side ? right : -right, behind: behind(length, Math.floor(i / 2) + 1) };
	});
}

const vee = (lead: number, ships: number[]) =>
	pairs(lead, ships, (length, row) => lead * 0.15 + row * (length * 0.5 + ROOM));

/** One after another, `right` and `behind` being how much of the way goes to the side and back. */
function trail(lead: number, ships: number[], right: number, behind: number): FormationPlace[] {
	let out = lead / 2;
	return ships.map((length) => {
		const at = out + ROOM + length / 2;
		out = at + length / 2;
		return { right: at * right, behind: at * behind };
	});
}

/** How far out a ring has to be for all its ships to fit. */
function ringSize(lead: number, ships: number[]): number {
	const around = ships.reduce((sum, length) => sum + length + ROOM, 0);
	return Math.max(lead / 2 + ROOM + Math.max(0, ...ships) / 2, around / (Math.PI * 2));
}

function ring(lead: number, ships: number[]): FormationPlace[] {
	const out = ringSize(lead, ships);
	// Halfway between, so nobody is straight ahead of the leader.
	return ships.map((_, i) => {
		const angle = ((i + 0.5) / ships.length) * Math.PI * 2;
		return { right: Math.sin(angle) * out, behind: -Math.cos(angle) * out };
	});
}

/** No formation at all: these places are only where ships start out. */
const none = (lead: number, ships: number[]) =>
	ring(lead, ships).map(({ right, behind }, i) => {
		const out = SCATTER[i % SCATTER.length];
		return { right: right * out, behind: behind * out };
	});

const LAYOUTS: Record<FormationId, (lead: number, ships: number[]) => FormationPlace[]> = {
	vee,
	vanguard: (lead, ships) =>
		vee(lead, ships).map(({ right, behind }) => ({ right, behind: -behind })),
	line: (lead, ships) => pairs(lead, ships, () => 0),
	column: (lead, ships) => trail(lead, ships, 0, 1),
	echelon: (lead, ships) => trail(lead, ships, 0.75, 0.75),
	ring,
	none
};

/** Every ship's place in a formation, from the length of the leader and of each ship after it. */
export const layOut = (formation: FormationId, lead: number, ships: number[]): FormationPlace[] =>
	LAYOUTS[formation](lead, ships);

/** From the leader of a formation that points to `heading` to a place in it. */
export function placeAt(heading: number, { right, behind }: FormationPlace) {
	const [c, s] = [Math.cos(heading), Math.sin(heading)];
	return { x: right * c - behind * s, y: right * s + behind * c };
}

/** Radians a second that a formation can turn at with every ship still able to circle around with it. */
export const turnRateOf = (places: FormationPlace[], ships: ShipStats[]): number =>
	Math.min(
		...places.map(({ right, behind }, i) =>
			Math.sqrt((ships[i].acceleration * CIRCLING) / Math.hypot(right, behind))
		)
	);

/**
 * Which way a formation points next. It comes around to where its leader is going, slower than a
 * ship turns. A strict one points where its leader does instead, and a steady one gets around to
 * that while the leader stands still, neither faster than `most` radians a second.
 */
export function comeAround(
	heading: number,
	{ vx, vy, angle }: ShipState,
	dt: number,
	discipline = 0,
	most = Infinity
): number {
	const strict = discipline >= 1;
	const still = Math.hypot(vx, vy) <= 20;
	if (still && discipline < MINDS_TURNS) return heading;
	if (!strict && !still)
		return heading + shortestTurn(heading, Math.atan2(vx, -vy)) * (1 - Math.exp(-dt / COME_AROUND));
	const turn = shortestTurn(heading, angle);
	const step = turn * (1 - Math.exp(-dt / (strict ? TURN_WITH : DRIFT_AROUND)));
	return heading + Math.sign(step) * Math.min(Math.abs(step), most * dt);
}

export function newWander(random = Math.random): Wander {
	const between = (min: number, max: number) => min + random() * (max - min);
	return {
		speeds: [between(...WANDER_SPEED), between(...WANDER_SPEED)],
		phases: [between(0, Math.PI * 2), between(0, Math.PI * 2)]
	};
}

/**
 * Where a ship heads for now, from its leader: its place, or somewhere around it the less
 * disciplined it is. `time` is in seconds, `lead` and `own` are lengths.
 */
export function wanderFrom(
	spot: { x: number; y: number },
	{ speeds, phases }: Wander,
	discipline: number,
	time: number,
	lead: number,
	own: number
): { x: number; y: number } {
	const loose = 1 - Math.min(1, Math.max(0, discipline));
	if (!loose) return spot;
	const reach = loose * (ROOM * 2 + own * 1.5 + Math.hypot(spot.x, spot.y) * 0.6);
	const x = spot.x + Math.sin(time * speeds[0] + phases[0]) * reach;
	const y = spot.y + Math.sin(time * speeds[1] + phases[1]) * reach;
	// Wanders around the leader, never into it.
	const clear = lead / 2 + own / 2 + ROOM;
	const out = Math.hypot(x, y);
	return out >= clear ? { x, y } : { x: (x / (out || 1)) * clear, y: (y / (out || 1)) * clear };
}

/** How far from its leader a ship without a formation may go. */
export const roamOf = (lead: number, ships: number[], discipline: number): number =>
	ringSize(lead, ships) * (ROAMS.strict + (1 - discipline) * ROAMS.loose);

/**
 * Where a ship without a formation heads for, from its leader, and how fast: about where it is, as
 * long as that's within `reach` of the leader and clear of the leader and of `others`.
 */
export function roamFrom(
	at: { x: number; y: number },
	others: { x: number; y: number; length: number }[],
	{ speeds, phases }: Wander,
	reach: number,
	time: number,
	lead: number,
	own: number
): { x: number; y: number; vx: number; vy: number } {
	let { x, y } = at;
	let vx = Math.sin(time * speeds[0] + phases[0]) * MEANDER;
	let vy = Math.sin(time * speeds[1] + phases[1]) * MEANDER;
	for (const other of [{ x: 0, y: 0, length: lead }, ...others]) {
		const [dx, dy] = [at.x - other.x, at.y - other.y];
		const apart = Math.hypot(dx, dy) || 1;
		const push = Math.max(0, (own + other.length) / 2 + ROOM - apart) / apart;
		x += dx * push;
		y += dy * push;
		vx += dx * push * CROWDED;
		vy += dy * push * CROWDED;
	}
	const out = Math.hypot(x, y) || 1;
	const clear = lead / 2 + own / 2 + ROOM;
	const to = Math.min(Math.max(out, clear), Math.max(reach, clear)) / out;
	return { x: x * to, y: y * to, vx, vy };
}

/** Steers a ship to its place in a formation that points to `heading`, and keeps it there. */
export function keepPlace(
	ship: ShipState,
	{ acceleration, turnRate, maxSpeed }: ShipStats,
	place: { x: number; y: number; vx: number; vy: number },
	heading: number,
	discipline: number,
	dt: number
): void {
	const loose = 1 - discipline;
	const [dx, dy] = [place.x - ship.x, place.y - ship.y];
	// Closes in slowly enough to still turn around and stop.
	const distance = Math.hypot(dx, dy);
	const half = Math.PI / turnRate;
	const most = acceleration * (Math.sqrt(half ** 2 + (2 * distance) / acceleration) - half);
	const pace =
		Math.min(distance / (CLOSE_IN * (1 + 2 * loose)), most, maxSpeed) / Math.max(1, distance);
	const [ax, ay] = [place.vx + dx * pace - ship.vx, place.vy + dy * pace - ship.vy];
	const off = Math.hypot(ax, ay);
	// A loose ship looks where it's going rather than lining up with its leader.
	const drifting = loose > 0.3 && Math.hypot(ship.vx, ship.vy) > 20;
	const facing = drifting ? Math.atan2(ship.vx, -ship.vy) : heading;
	// It leans toward the change it needs, more the larger that is, so small ones don't swing it around.
	const calm = Math.min(CALM_MOST, acceleration * CALM) * (1 + loose);
	const lean = Math.max(0, 1 - calm / 2 / (off || 1));
	const turn = shortestTurn(
		ship.angle,
		Math.atan2(Math.sin(facing) * calm + ax * lean, Math.cos(facing) * calm - ay * lean)
	);
	ship.angle += Math.sign(turn) * Math.min(Math.abs(turn), turnRate * dt);
	const ahead = ax * Math.sin(ship.angle) - ay * Math.cos(ship.angle);
	ship.thrust = ahead > off * 0.7 && ahead > (ship.thrust ? 4 : 18) * (1 + 3 * loose);
	if (ship.thrust || !off) return;
	const nudge = Math.min(1, (acceleration * NUDGE * discipline * dt) / off);
	ship.vx += ax * nudge;
	ship.vy += ay * nudge;
}
