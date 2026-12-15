import type { Combat } from './combat';
import { aimPoint, normal } from './combat';
import { lineOfSight } from './nav';
import type { Bot, BotWorld, Vec3 } from './types';
import { PLASMA_TURRET } from '$lib/data/tribes/base/weapons';

/** The barrel's pivot (node 6 of the deployed hellfiregun) above its placement. */
const PIVOT = 1.16;
/** The barrel's length: bolts leave its tip, and the sight line starts there. */
const MUZZLE = 2.3;
const SCAN_MS = 250;
/** Fires once the barrel is this close to the target, in radians. */
const ON_TARGET = 0.08;
/** How far the barrel tilts down and up (the shape's elevate track). */
export const PITCH_RANGE: [number, number] = [-1.05, 0.7];
/** The shape's power animation, which opens the turret up and folds it away. */
const DEPLOY_MS = 1000;
/** With nothing in sight this long, it swings back to rest and folds away. */
const IDLE_MS = 5000;

export type Turret = {
	placement: number;
	team: number;
	pivot: Vec3;
	/** Its placement's rotation, and where the barrel points: world heading (game axes) and pitch. */
	rot: number;
	yaw: number;
	pitch: number;
	/** How far open it is, 0 folded to 1 ready to fire. */
	deployed: number;
	target: Bot | null;
	lastSeen: number;
	ready: number;
	nextScan: number;
};

function turnTowards(from: number, to: number, max: number) {
	let delta = to - from;
	delta -= Math.round(delta / (2 * Math.PI)) * 2 * Math.PI;
	return from + Math.max(-max, Math.min(max, delta));
}

const angleGap = (a: number, b: number) => Math.abs(turnTowards(a, b, Math.PI) - a);

/** Where a bolt at `speed` from `from` meets a target holding its course. */
function intercept(from: Vec3, at: Vec3, vel: Vec3, speed: number): Vec3 {
	let point = at;
	for (let i = 0; i < 4; i++) {
		const t = Math.hypot(point[0] - from[0], point[1] - from[1], point[2] - from[2]) / speed;
		point = [at[0] + vel[0] * t, at[1] + vel[1] * t, at[2] + vel[2] * t];
	}
	return point;
}

/**
 * The mission's plasma turrets, which watch for enemies within range and in plain sight (the game
 * sets castLOS on them), open up, swing round and fire bolts where the target is heading.
 */
export function createTurrets(world: BotWorld) {
	const turrets: Turret[] = world.turrets.map(({ placement, team, pos, rot }) => ({
		placement,
		team,
		pivot: [pos[0], pos[1], pos[2] + PIVOT],
		rot,
		// The shape's forward is its +y, a quarter turn from the placement's rotation.
		yaw: rot + Math.PI / 2,
		pitch: 0,
		deployed: 0,
		target: null,
		lastSeen: -Infinity,
		ready: 0,
		nextScan: 0
	}));

	const sees = (turret: Turret, bot: Bot) =>
		lineOfSight(world, turret.pivot, aimPoint(bot), MUZZLE);

	function scan(turret: Turret, bots: Bot[], now: number) {
		let best: Bot | null = null;
		let bestDistance = PLASMA_TURRET.range;
		for (const bot of bots) {
			if (!bot.alive || bot.team === turret.team) continue;
			const p = aimPoint(bot);
			const d = Math.hypot(p[0] - turret.pivot[0], p[1] - turret.pivot[1], p[2] - turret.pivot[2]);
			if (d < bestDistance && sees(turret, bot)) [best, bestDistance] = [bot, d];
		}
		turret.target = best;
		if (best) turret.lastSeen = now;
	}

	/** Turns the barrel towards `yaw` and `pitch` at the turret's turn rate. */
	function swing(turret: Turret, yaw: number, pitch: number, dt: number) {
		const step = PLASMA_TURRET.speed * dt;
		turret.yaw = turnTowards(turret.yaw, yaw, step);
		turret.pitch += Math.max(-step, Math.min(step, pitch - turret.pitch));
	}

	return {
		turrets,
		step(bots: Bot[], combat: Combat, dt: number, now: number) {
			for (const turret of turrets) {
				if (now >= turret.nextScan) {
					turret.nextScan = now + SCAN_MS;
					scan(turret, bots, now);
				}
				const target = turret.target?.alive ? turret.target : null;
				const unfold = (dt * 1000) / DEPLOY_MS;
				const rest = turret.rot + Math.PI / 2;
				if (!target) {
					swing(turret, rest, 0, dt);
					const resting = angleGap(turret.yaw, rest) < 0.01 && Math.abs(turret.pitch) < 0.01;
					if (resting && now - turret.lastSeen >= IDLE_MS)
						turret.deployed = Math.max(0, turret.deployed - unfold);
					continue;
				}
				turret.deployed = Math.min(1, turret.deployed + unfold);
				const to = intercept(turret.pivot, aimPoint(target), target.vel, PLASMA_TURRET.bolt.speed);
				const d = [to[0] - turret.pivot[0], to[1] - turret.pivot[1], to[2] - turret.pivot[2]];
				const yaw = Math.atan2(d[1], d[0]);
				const pitch = Math.max(
					PITCH_RANGE[0],
					Math.min(PITCH_RANGE[1], Math.atan2(d[2], Math.hypot(d[0], d[1])))
				);
				swing(turret, yaw, pitch, dt);
				if (turret.deployed < 1 || now < turret.ready) continue;
				if (angleGap(turret.yaw, yaw) > ON_TARGET || Math.abs(pitch - turret.pitch) > ON_TARGET)
					continue;
				if (!sees(turret, target)) continue;
				turret.ready = now + PLASMA_TURRET.reloadMs;
				const flat = Math.cos(turret.pitch);
				const dir = normal([
					Math.cos(turret.yaw) * flat,
					Math.sin(turret.yaw) * flat,
					Math.sin(turret.pitch)
				]);
				const from: Vec3 = [
					turret.pivot[0] + dir[0] * MUZZLE,
					turret.pivot[1] + dir[1] * MUZZLE,
					turret.pivot[2] + dir[2] * MUZZLE
				];
				combat.launch('fusion', null, turret.team, from, dir, now);
			}
		}
	};
}
