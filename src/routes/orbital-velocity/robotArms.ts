import { add, minus, unit, type Point } from '$lib/data/orbitalVelocity/solidParts';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import type { ArmGroup, ShipArm } from '$lib/types/orbitalVelocity';

/** How far both its lengths slide out at most, against their length at rest. */
const STRETCH = 1.74;
/** Seconds from one bite to the next, and how far the arms on one ship are apart in it. */
const ROUND = 3.4;
const APART = 0.37;
/** How fast it gets to where it's going, as a share a second. */
const PACE = 5.5;
const SETTLES = 2.6;
/** How wide its claw opens. */
const OPEN = 0.9;
/** How far a torch stays off what it cuts, against the length of its arm. */
const STANDOFF = 0.42;

/** Where an arm is: how far it has turned, and where its claw is from its shoulder, outward and up. */
export interface ArmState {
	turn: number;
	out: number;
	up: number;
	/** 0 at rest, 1 at work. */
	work: number;
	open: number;
	holding: boolean;
	/** Its claw is shut on the wreck. */
	biting: boolean;
	/** The flame in its claw is on. */
	burning: boolean;
}

/** How a part of an arm has moved from where it is at rest: turned around `pivot`, then moved by `drift`. */
export interface ArmMove {
	pivot: Point;
	drift: Point;
	/** A matrix by column. */
	tumble: number[];
}

export interface ArmPose {
	moves: Record<ArmGroup, ArmMove>;
	tip: Point;
}

const azimuth = ([x, y]: Point) => Math.atan2(y, x);
const far = (a: Point) => Math.hypot(...a);
const mix = (a: Point, b: Point, share: number) => add(a, minus(b, a), share);
const seeded = (n: number) => {
	const value = Math.sin(n * 91.7) * 43758.5453;
	return value - Math.floor(value);
};

function around(angle: number, [x, y, z]: Point): Point {
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	return [x * c - y * s, x * s + y * c, z];
}

/** The shortest turn that brings one direction to another, as the three columns of a matrix. */
function turnTo(a: Point, b: Point): Point[] {
	const [x, y, z] = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
	const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
	const k = 1 / Math.max(1e-3, 1 + c);
	return [
		[x * x * k + c, x * y * k + z, x * z * k - y],
		[x * y * k - z, y * y * k + c, y * z * k + x],
		[x * z * k + y, y * z * k - x, z * z * k + c]
	];
}

/** Its claw at rest, from its shoulder. */
function resting({ joints: [shoulder, , , tip] }: ShipArm) {
	const [x, y, up] = minus(tip, shoulder);
	return { out: Math.hypot(x, y), up };
}

export const restingArm = (arm: ShipArm): ArmState => ({
	turn: 0,
	...resting(arm),
	work: 0,
	open: 0,
	holding: false,
	biting: false,
	burning: false
});

/** How far from its shoulder an arm can get its claw. */
export function armReach({ joints: [shoulder, elbow, wrist, tip] }: ShipArm): number {
	const lengths = far(minus(elbow, shoulder)) + far(minus(wrist, elbow));
	return lengths * STRETCH + far(minus(tip, wrist)) * 0.8;
}

/** The place on a wreck to go for: the middle of it, or up to `slack` closer if that's out of reach. */
export function nearer(arm: ShipArm, at: Point, slack: number): Point {
	const [x, y] = arm.joints[0];
	const [dx, dy] = [at[0] - x, at[1] - y];
	const long = Math.hypot(dx, dy) || 1;
	const by = Math.min(slack, Math.max(0, long - armReach(arm) * 0.8)) / long;
	return [at[0] - dx * by, at[1] - dy * by, at[2]];
}

/** Whether an arm can get at a place without going through its own ship. */
function reaches(arm: ShipArm, at: Point): boolean {
	const [shoulder] = arm.joints;
	const across = at[0] * shoulder[0] < 0 && Math.abs(at[0]) > 0.2 && at[1] < 0.9;
	return !across && Math.hypot(at[0] - shoulder[0], at[1] - shoulder[1]) < armReach(arm);
}

/**
 * What an arm is doing at some point in its round: it bites, tears a piece off, swings it over to
 * where it drops things and comes back for more. One that can't get at the wreck sorts what the others drop.
 */
function errand(arm: ShipArm, at: Point, index: number, seconds: number, calm: boolean) {
	const [shoulder, , , tip] = arm.joints;
	if (arm.torch) {
		const reach = armReach(arm);
		const [dx, dy] = [at[0] - shoulder[0], at[1] - shoulder[1]];
		const long = Math.hypot(dx, dy) || 1;
		const out = Math.min(reach * 0.8, Math.max(reach * 0.3, long - reach * STANDOFF)) / long;
		const sway = calm ? 0 : Math.sin(seconds * 1.7 + index * 2.4) * reach * 0.09;
		const to: Point = [
			shoulder[0] + dx * out + (dy / long) * sway,
			shoulder[1] + dy * out - (dx / long) * sway,
			at[2] + reach * 0.16
		];
		return { to, open: 0, holding: false, biting: false };
	}
	const round = calm ? 0.4 : seconds / ROUND + index * APART;
	const share = round - Math.floor(round);
	const seed = index * 17 + Math.floor(round);
	const free = reaches(arm, at) || Math.abs(shoulder[0]) < 0.1;
	const bite: Point = free
		? [at[0] + (seeded(seed) - 0.5) * 0.22, at[1] + (seeded(seed + 0.5) - 0.5) * 0.22, at[2]]
		: [tip[0] * (0.6 + seeded(seed) * 0.6), tip[1] + (seeded(seed + 0.5) - 0.5) * 0.12, 0.02];
	const above = (place: Point, lift: number): Point => [place[0], place[1], place[2] + lift];
	const lift = far(minus(tip, shoulder)) * 0.6;
	if (share < 0.24) return { to: bite, open: 1, holding: false, biting: false };
	if (share < 0.5) {
		const tug = calm ? 0 : Math.sin(seconds * 23 + index) * lift * 0.05;
		return { to: above(bite, tug), open: 0.12, holding: false, biting: free };
	}
	if (share < 0.64)
		return { to: above(mix(bite, shoulder, 0.3), lift), open: 0.12, holding: true, biting: false };
	if (share < 0.86) return { to: above(arm.drop, lift * 0.15), open: 0.12, holding: true, biting: false };
	return { to: above(mix(arm.drop, bite, 0.4), lift), open: 1, holding: false, biting: false };
}

/** What an arm does with its gear on and nothing in reach: it waits, open, looking around a little. */
function waiting(arm: ShipArm, index: number, seconds: number, calm: boolean) {
	const [shoulder] = arm.joints;
	const [dx, dy, dz] = minus(arm.ready, shoulder);
	const slow = calm ? 0 : seconds * 0.9 + index * 2.1;
	const [x, y] = around(Math.sin(slow) * 0.2, [dx, dy, 0]);
	const reach = 1 + Math.sin(slow * 1.6) * 0.08;
	const to = add(shoulder, [x * reach, y * reach, dz + Math.sin(slow * 1.3) * far([dx, dy, dz]) * 0.08]);
	const open = arm.torch ? 0 : 0.55 + 0.45 * Math.sin(slow * 2.2);
	return { to, open, holding: false, biting: false };
}

/** Moves an arm on toward the wreck `at` a place in its own units, to where it waits if its gear is `on`, or back to rest. */
export function stepArm(
	state: ArmState,
	arm: ShipArm,
	at: Point | null,
	index: number,
	seconds: number,
	dt: number,
	calm = false,
	on = false
): void {
	const [shoulder, , , tip] = arm.joints;
	const job = at
		? errand(arm, at, index, seconds, calm)
		: on
			? waiting(arm, index, seconds, calm)
			: null;
	const ease = 1 - Math.exp(-dt * (job ? PACE : SETTLES));
	const goal = job ? minus(job.to, shoulder) : null;
	const turn = goal ? shortestTurn(azimuth(minus(tip, shoulder)), azimuth(goal)) : 0;
	const { out, up } = goal ? { out: Math.hypot(goal[0], goal[1]), up: goal[2] } : resting(arm);
	state.turn += shortestTurn(state.turn, turn) * ease;
	state.out += (out - state.out) * ease;
	state.up += (up - state.up) * ease;
	state.open += ((job?.open ?? 0) - state.open) * Math.min(1, ease * 2);
	state.work += ((job ? 1 : 0) - state.work) * ease;
	if (!job && state.work < 0.002) Object.assign(state, restingArm(arm));
	state.holding = !!job?.holding;
	state.biting = !!job?.biting;
	state.burning = !!at && !!job && !arm.torch && !job.holding && job.open < 1;
}

/** Bends an arm so that its claw is where its state says, elbow up. */
export function poseArm(arm: ShipArm, { turn, out, up, work, open }: ArmState): ArmPose {
	const [shoulder, elbow, wrist, tip] = arm.joints;
	const bones = [minus(elbow, shoulder), minus(wrist, elbow), minus(tip, wrist)];
	const [upper, fore, hand] = bones.map(far);
	const rest = bones.map(unit);
	const facing = azimuth(minus(tip, shoulder));
	const upright = (o: number, u: number): Point => [Math.cos(facing) * o, Math.sin(facing) * o, u];

	// The claw tips outward the farther it reaches. The rest is a triangle.
	const lean = Math.min(1, Math.max(0, out / ((upper + fore) * STRETCH)));
	const down = arm.torch ? [1, -0.4] : [0.25 + lean * 0.5, -1];
	const size = Math.hypot(...down);
	const [handOut, handUp] = [down[0] / size, down[1] / size];
	let [o, u] = [out - handOut * hand, up - handUp * hand];
	const wanted = Math.hypot(o, u) || 1e-3;
	const least = Math.abs(upper - fore) * 1.05 + hand * 0.3;
	const span = Math.min((upper + fore) * STRETCH * 0.995, Math.max(least, wanted));
	[o, u] = [(o / wanted) * span, (u / wanted) * span];
	const longer = 1 + (Math.min(STRETCH, Math.max(1, (span * 1.06) / (upper + fore))) - 1) * work;
	const [a, b] = [upper * longer, fore * longer];
	const bend = Math.acos(Math.max(-1, Math.min(1, (a * a + span * span - b * b) / (2 * a * span))));
	const raised = Math.atan2(u, o) + bend;
	const [elbowOut, elbowUp] = [Math.cos(raised) * a, Math.sin(raised) * a];
	const solved = [
		upright(elbowOut, elbowUp),
		upright(o - elbowOut, u - elbowUp),
		upright(handOut, handUp)
	].map(unit);

	const ways = rest.map((way, i) => around(turn, unit(mix(way, solved[i], work))));
	const elbowAt = add(shoulder, ways[0], a);
	const wristAt = add(elbowAt, ways[1], b);
	const turned = rest.map((way, i) =>
		// Turned on its foot first, so that its joints stay level.
		[0, 1, 2].map((axis) => {
			const flat = around(turn, [0, 1, 2].map((n) => (n === axis ? 1 : 0)) as Point);
			const [x, y, z] = turnTo(around(turn, way), ways[i]);
			return add(add(add([0, 0, 0], x, flat[0]), y, flat[1]), z, flat[2]);
		})
	);
	const still: Point = [0, 0, 0];
	const slide = (way: Point, by: number) => add(still, way, by);
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	// The claw opens by growing across, but not along, the way it points.
	const wide = 1 + open * OPEN;
	const spread = [0, 1, 2].map((axis) => {
		const column = turned[2][axis];
		const along = column[0] * ways[2][0] + column[1] * ways[2][1] + column[2] * ways[2][2];
		return add(add(still, column, wide), ways[2], along * (1 - wide));
	});
	const moved = { pivot: elbow, drift: minus(elbowAt, elbow), tumble: turned[1].flat() };
	const held = { pivot: wrist, drift: minus(wristAt, wrist), tumble: turned[2].flat() };
	return {
		tip: add(wristAt, ways[2], hand),
		moves: {
			base: { pivot: shoulder, drift: still, tumble: [c, s, 0, -s, c, 0, 0, 0, 1] },
			upper: { pivot: shoulder, drift: still, tumble: turned[0].flat() },
			upperRam: { pivot: shoulder, drift: slide(ways[0], a - upper), tumble: turned[0].flat() },
			fore: moved,
			foreRam: { ...moved, drift: add(moved.drift, ways[1], b - fore) },
			hand: held,
			claw: { ...held, tumble: spread.flat() },
			load: held
		}
	};
}
