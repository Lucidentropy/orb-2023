export type PuckSide = 0 | 1;
export type TablePoint = { x: number; y: number };
type Moving = TablePoint & { vx: number; vy: number };
export type PuckState = {
	puck: Moving;
	cards: [Moving, Moving];
	score: [number, number];
	pause: number;
	serve: PuckSide;
	winner: PuckSide | null;
	quiet: number;
	guided: boolean;
};

export const PUCK_TABLE = {
	length: 1.86,
	radius: 0.036,
	cardWidth: 0.232,
	cardDepth: 0.046,
	win: 7
};

const { length, radius, cardWidth, cardDepth, win } = PUCK_TABLE;
const HALF_CARD = cardWidth / 2;
export const EASY_PADDLE_WIDTH = 1.16;
const HALF_DEPTH = cardDepth / 2;
const STEP = 1 / 240;
const MAX_CARD_SPEED = 5.5;
const MAX_PUCK_SPEED = 5.7;
const SIDE_MARGIN = 0.012;
const BACK_REACH = HALF_DEPTH + HALF_DEPTH + radius;
const REACH = 0.77;
const SIDES = [0, 1] as const;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const still = (x: number, y: number): Moving => ({ x, y, vx: 0, vy: 0 });

export const otherSide = (side: PuckSide): PuckSide => (side === 0 ? 1 : 0);

export function acrossTable({ x, y }: TablePoint): TablePoint {
	return { x: 1 - x, y: length - y };
}

export function cardPosition(point: TablePoint, side: PuckSide, widthScale = 1): TablePoint {
	const margin = HALF_CARD * widthScale + SIDE_MARGIN;
	const own = side === 0 ? point : acrossTable(point);
	const legal = {
		x: clamp(own.x, margin, 1 - margin),
		y: clamp(own.y, length - REACH, length - HALF_DEPTH)
	};
	return side === 0 ? legal : acrossTable(legal);
}

function serveSpot(side: PuckSide): TablePoint {
	const near = { x: 0.5, y: length - 0.25 };
	return side === 0 ? near : acrossTable(near);
}

function resetPuck(state: PuckState, serve: PuckSide, pause: number) {
	state.serve = serve;
	state.quiet = 0;
	state.guided = false;
	state.pause = pause;
	const { x, y } = serveSpot(serve);
	state.puck = still(x, y);
}

export function newPuckMatch(serve: PuckSide = 0): PuckState {
	const state: PuckState = {
		puck: still(0, 0),
		cards: startingCards(),
		score: [0, 0],
		pause: 0,
		serve,
		winner: null,
		quiet: 0,
		guided: false
	};
	resetPuck(state, serve, 0.45);
	return state;
}

export function moveBlocker(card: Moving, point: TablePoint, dt: number, speed = MAX_CARD_SPEED) {
	const dx = point.x - card.x;
	const dy = point.y - card.y;
	const scale = Math.min(1 / dt, speed / Math.max(0.0001, Math.hypot(dx, dy)));
	card.vx = dx * scale;
	card.vy = dy * scale;
	card.x += card.vx * dt;
	card.y += card.vy * dt;
}

function limitSpeed(puck: Moving, topSpeed: number) {
	const speed = Math.hypot(puck.vx, puck.vy);
	if (speed > topSpeed) {
		puck.vx *= topSpeed / speed;
		puck.vy *= topSpeed / speed;
	}
}

export function touchesBlocker(puck: TablePoint, card: TablePoint) {
	const x = Math.max(0, Math.abs(puck.x - card.x) - HALF_CARD);
	const y = Math.max(0, Math.abs(puck.y - card.y) - HALF_DEPTH);
	return Math.hypot(x, y) < radius;
}

function bounceOff(puck: Moving, card: Moving, topSpeed: number, widthScale: number) {
	const half = HALF_CARD * widthScale;
	const dx = puck.x - card.x;
	const dy = puck.y - card.y;
	const ox = dx - clamp(dx, -half, half);
	const oy = dy - clamp(dy, -HALF_DEPTH, HALF_DEPTH);
	const gap = Math.hypot(ox, oy);
	if (gap >= radius) return false;
	const nx = gap ? ox / gap : 0;
	const ny = gap ? oy / gap : Math.sign(dy) || Math.sign(card.vy) || 1;
	const correction = gap ? radius - gap : radius + HALF_DEPTH - Math.abs(dy);
	puck.x += correction * nx;
	puck.y += correction * ny;
	const approach = (puck.vx - card.vx) * nx + (puck.vy - card.vy) * ny;
	if (approach >= 0) return false;
	// Face contact carries the sideways flick and angles off-center shots.
	const grip = clamp(((card.vx - puck.vx) * ny - (card.vy - puck.vy) * nx) * 0.9, -3.4, 3.4);
	const angle = clamp(dx / half, -1, 1) * Math.min(-approach * 0.16, 0.8);
	const push = -1.8 * approach + 0.23 * Math.max(0, card.vx * nx + card.vy * ny);
	puck.vx += push * nx + grip * ny + angle * Math.abs(ny);
	puck.vy += push * ny - grip * nx;
	limitSpeed(puck, topSpeed);
	return true;
}

/** Lets a blocker hit the puck, and returns whether it did. */
export function strikePuck(
	state: PuckState,
	side: PuckSide,
	topSpeed = MAX_PUCK_SPEED,
	widthScale = 1
) {
	const { puck } = state;
	const card = state.cards[side];
	if (side === state.serve && waitingToServe(state)) {
		const towardsGoal = side === 0 ? 1 : -1;
		const pullingBack = card.vy * towardsGoal > 0;
		const beyondPuck = (card.y - puck.y) * towardsGoal < 0;
		if (pullingBack || beyondPuck || (!card.vx && !card.vy)) return false;
	}
	return bounceOff(puck, card, topSpeed, widthScale);
}

export function advancePuck(puck: Moving, dt: number) {
	const drag = Math.exp(-0.27 * dt);
	puck.vx *= drag;
	puck.vy *= drag;
	puck.x += puck.vx * dt;
	puck.y += puck.vy * dt;
	if (puck.x < radius || puck.x > 1 - radius) {
		const rail = puck.x < radius ? radius : 1 - radius;
		puck.x = rail + (rail - puck.x);
		puck.vx *= -0.94;
	}
}

/** Who scores with the puck where it is. */
export function acrossEnd(puck: TablePoint): PuckSide | null {
	if (puck.y < -radius) return 0;
	if (puck.y > length + radius) return 1;
	return null;
}

export const startingCards = (): PuckState['cards'] => [
	still(0.5, length - 0.09),
	still(0.5, 0.09)
];

export function scorePoint(state: PuckState, side: PuckSide) {
	if (++state.score[side] === win) state.winner = side;
	else {
		state.cards = startingCards();
		resetPuck(state, otherSide(side), 0.65);
	}
}

/** Serves a puck that came to rest again, and returns whether it did. */
export function settlePuck(state: PuckState, dt: number) {
	const { puck, cards } = state;
	if (Math.hypot(puck.vx, puck.vy) >= 0.1 || waitingToServe(state)) {
		state.quiet = 0;
		return false;
	}
	const side = puck.y > length / 2 ? 0 : 1;
	const card = cards[side];
	const behind = side === 0 ? puck.y > card.y : puck.y < card.y;
	const outOfReach = puck.y > REACH && puck.y < length - REACH;
	const atEnd = Math.min(puck.y, length - puck.y) < BACK_REACH;
	state.quiet += dt;
	if (outOfReach || state.quiet >= (behind || atEnd ? 1.25 : 3)) {
		cards[side] = startingCards()[side];
		resetPuck(state, side, 0.55);
		return true;
	}
	puck.vx = puck.vy = 0;
	return false;
}

export function stepPuck(
	state: PuckState,
	targets: [TablePoint, TablePoint],
	elapsed: number,
	aiSpeed = MAX_CARD_SPEED,
	returnSpeed?: number,
	puckPace = 1,
	playerWidth = 1
) {
	if (state.winner !== null || elapsed <= 0) return;
	const duration = Math.min(elapsed, 0.1);
	const steps = Math.ceil(duration / STEP);
	const dt = duration / steps;
	const legal = SIDES.map((side) =>
		cardPosition(targets[side], side, side === 0 ? playerWidth : 1)
	);
	for (let i = 0; i < steps; i++) {
		const { puck, cards } = state;
		if (state.pause > 0) {
			state.pause -= dt;
			continue;
		}
		if (state.guided) continue;
		moveBlocker(cards[0], legal[0], dt);
		moveBlocker(cards[1], legal[1], dt, aiSpeed);
		advancePuck(puck, dt * puckPace);
		for (const side of SIDES) {
			const cap =
				side === 1 && returnSpeed !== undefined
					? Math.min(returnSpeed, returnSpeed * 0.76 + Math.abs(cards[side].vy) * 0.35)
					: MAX_PUCK_SPEED;
			strikePuck(state, side, cap, side === 0 ? playerWidth : 1);
		}
		const scored = acrossEnd(puck);
		if (scored !== null) return scorePoint(state, scored);
		if (settlePuck(state, dt)) return;
	}
}

export const PUCK_OPPONENTS = [
	{
		name: 'Rook',
		style: 'Regular, steady returns',
		helmet: 'rally',
		speed: 2.35,
		reaction: 112,
		sway: 0.047,
		attack: 0.25,
		returnSpeed: 3.1,
		tactic: 'steady'
	},
	{
		name: 'Iona Vale',
		style: 'Beginner, slow reactions',
		helmet: 'lab',
		speed: 1.5,
		reaction: 260,
		sway: 0.055,
		attack: 0.16,
		tactic: 'steady'
	},
	{
		name: 'Blink',
		style: 'Easy, erratic banks',
		helmet: 'frog',
		speed: 1.9,
		reaction: 120,
		sway: 0.14,
		attack: 0.52,
		tactic: 'jitter'
	},
	{
		name: 'Vesper Gold',
		style: 'Hard opener, fades as you score',
		helmet: 'tophat',
		speed: 3.8,
		reaction: 62,
		sway: 0.025,
		attack: 0.4,
		tactic: 'fade'
	},
	{
		name: 'Major Brine',
		style: 'Hard, aggressive counterattacks',
		helmet: 'riot',
		speed: 3.7,
		reaction: 58,
		sway: 0.035,
		attack: 0.48,
		tactic: 'rush'
	},
	{
		name: 'Echo Six',
		style: 'Hard, mirrors incoming shots',
		helmet: 'geode',
		speed: 3.2,
		reaction: 64,
		sway: 0.02,
		attack: 0.34,
		tactic: 'mirror'
	},
	{
		name: 'Sable Drift',
		style: 'Expert, drifting serves',
		helmet: 'moon',
		speed: 3.65,
		reaction: 58,
		sway: 0.035,
		attack: 0.4,
		tactic: 'drift'
	},
	{
		name: 'Knuckle',
		style: 'Champion, quick and accurate',
		helmet: 'skull',
		speed: 4.8,
		reaction: 38,
		sway: 0.01,
		attack: 0.44,
		tactic: 'rush'
	},
	{
		name: 'Dockbot',
		style: 'Training, predictable returns',
		helmet: 'robot',
		speed: 1.7,
		reaction: 145,
		sway: 0,
		attack: 0,
		tactic: 'steady'
	}
] as const;

export const PUCK_DIFFICULTIES = { Easy: 0.65, Medium: 1, Hard: 1.3 } as const;
/** The puck's pace in games between two players. */
export const PUCK_MULTIPLAYER = { pace: 0.65 };
export type PuckDifficulty = keyof typeof PUCK_DIFFICULTIES;
export type PuckWin = `${PuckDifficulty}:${(typeof PUCK_OPPONENTS)[number]['name']}`;

export function isPuckWin(value: unknown): value is PuckWin {
	if (typeof value !== 'string') return false;
	const [difficulty, name, extra] = value.split(':');
	return (
		extra === undefined &&
		Object.hasOwn(PUCK_DIFFICULTIES, difficulty) &&
		PUCK_OPPONENTS.some((opponent) => opponent.name === name)
	);
}

type PuckOpponent = (typeof PUCK_OPPONENTS)[number];

export function opponentSpeed(profile: PuckOpponent, state: PuckState) {
	return profile.tactic === 'fade'
		? Math.max(1.85, profile.speed - state.score[0] * 0.29)
		: profile.speed;
}

function waitingToServe(state: PuckState) {
	const spot = serveSpot(state.serve);
	return state.puck.x === spot.x && state.puck.y === spot.y && !state.puck.vx && !state.puck.vy;
}

const SERVE_ANGLES = [0.59, -0.59, 0, 0.88, -0.88] as const;

export function barOpponent(profile: PuckOpponent = PUCK_OPPONENTS[0], random = Math.random) {
	let lastServe = -1;
	let driftAngle = 0;
	function serveAngle() {
		const options = SERVE_ANGLES.length - Number(lastServe >= 0);
		const pick = Math.floor(random() * options);
		lastServe = lastServe >= 0 && pick >= lastServe ? pick + 1 : pick;
		return SERVE_ANGLES[lastServe];
	}
	let next = 0;
	let rushUntil = 0;
	let aim = { x: 0.5, y: 0.1 };
	let lastPause = 0;
	let bank = 1;
	let drifting = 0;
	let last = 0;
	return (state: PuckState, now: number, ready: boolean) => {
		const { puck, pause, cards } = state;
		const elapsed = Math.min(50, Math.max(0, now - last));
		last = now;
		if (!ready && state.serve === 1 && (waitingToServe(state) || drifting > 0)) {
			lastPause = pause;
			next = now + 350;
			rushUntil = 0;
			aim = { x: cards[1].x, y: cards[1].y };
			return aim;
		}
		if (pause > 0 && lastPause <= 0) {
			next = now + 550;
			rushUntil = 0;
			aim = { x: 0.5, y: 0.1 };
		}
		lastPause = pause;
		if (now < next || now < rushUntil) return aim;
		next = now + profile.reaction;
		if (
			profile.tactic === 'drift' &&
			state.serve === 1 &&
			pause <= 0 &&
			(drifting > 0 || waitingToServe(state))
		) {
			if (!drifting) driftAngle = serveAngle();
			state.guided = true;
			drifting += elapsed;
			const phase = Math.min(1, drifting / 850);
			puck.y = 0.25 + phase * 0.62;
			puck.x = 0.5 + driftAngle * phase * 0.25;
			if (phase === 1) {
				puck.vx = driftAngle * 2;
				puck.vy = 3.2;
				drifting = 0;
				state.guided = false;
				bank *= -1;
			} else next = now;
			return aim;
		}
		const card = cards[1];
		if (state.serve === 1 && waitingToServe(state)) {
			if (Math.abs(card.x - 0.5) > 0.012 || Math.abs(card.y - 0.09) > 0.012) {
				aim = { x: 0.5, y: 0.09 };
			} else {
				const angle = serveAngle();
				const y = profile.tactic === 'jitter' ? 0.48 : 0.43;
				aim = { x: 0.5 + angle * (y - 0.09), y };
				rushUntil = now + 325;
			}
			return aim;
		}
		const resting = Math.hypot(puck.vx, puck.vy) < 0.13;
		const nearEnd = puck.y <= 0.16 || puck.y < card.y;
		if (resting && nearEnd && puck.y < REACH) {
			if (puck.y < BACK_REACH) {
				aim = { x: card.x, y: card.y };
				return aim;
			}
			const back = Math.max(HALF_DEPTH, puck.y - HALF_DEPTH - radius - 0.012);
			const aligned = cardPosition({ x: puck.x, y: back }, 1);
			const clear = HALF_CARD + radius + 0.025;
			const around = puck.x + (puck.x < 0.5 ? clear : -clear);
			if (card.y > back + 0.004) {
				aim = { x: around, y: Math.abs(card.x - puck.x) >= clear - 0.005 ? back : card.y };
			} else if (Math.abs(card.x - aligned.x) > 0.012) {
				aim = aligned;
			} else {
				aim = { x: aligned.x, y: puck.y + 0.27 };
				rushUntil = now + 150;
			}
			return aim;
		}
		const reachable = puck.y < REACH + radius;
		const intercept = puck.vy < -0.16 ? clamp((puck.y - 0.19) / -puck.vy, 0, 1.2) : 0;
		const run = 1 - 2 * radius;
		const lead = (((puck.x + puck.vx * intercept - radius) % (2 * run)) + 2 * run) % (2 * run);
		const x = radius + Math.min(lead, 2 * run - lead);
		if (
			reachable &&
			puck.vy < 0.25 &&
			puck.y > 0.12 &&
			Math.abs(cards[1].x - x) < (profile.tactic === 'rush' ? 0.22 : 0.16)
		) {
			const openSide = cards[0].x < 0.5 ? 1 : -1;
			const direction =
				x < 0.26 ? 1 : x > 0.74 ? -1 : Math.abs(cards[0].x - 0.5) > 0.1 ? openSide : bank;
			bank *= -1;
			const mirrored = profile.tactic === 'mirror' && puck.vy < -0.2;
			const cross = mirrored ? clamp(-puck.vx * 0.13, -0.42, 0.42) : direction * profile.attack;
			const push = mirrored ? clamp(-puck.vy * 0.075, 0.15, 0.39) : 0.32;
			aim = { x: x + cross, y: puck.y + push };
			rushUntil = now + 180;
		} else {
			aim = {
				x:
					0.5 +
					(x - 0.5) * 0.86 +
					Math.sin(now / (profile.tactic === 'jitter' ? 67 : 311)) * profile.sway,
				y: 0.1
			};
		}
		return aim;
	};
}
