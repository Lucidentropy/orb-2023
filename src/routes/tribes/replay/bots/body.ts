import { ARMORS, type Armor } from '$lib/data/tribes/base/armors';
import type { Bot, BotWorld, Vec3 } from './types';

// The armor's own values come from armors.ts; gravity as the scene uses it.
const ENERGY_CHARGE = 8;
/** Game ticks a second, for the per-tick jet drain. */
const TICKS = 32;
const GRAVITY = 20;
/** Turn rate in radians per second. */
const TURN = 6;
/** How far down the ground may drop under a running bot before it leaves it. */
const STEP_DOWN = 0.6;
/** A waypoint counts as reached this close. */
const WAYPOINT = 3;
/** Landing faster than this plays the landing sequence. */
const HARD_LANDING = 9;
/** The body's centre above its feet, where it meets walls. */
const CENTRE = 1.2;

function turnTowards(from: number, to: number, max: number) {
	let delta = to - from;
	delta -= Math.round(delta / (2 * Math.PI)) * 2 * Math.PI;
	return from + Math.max(-max, Math.min(max, delta));
}

/** Top speed the armor allows along `heading` while it faces `facing`. */
function topSpeed(armor: Armor, heading: number, facing: number) {
	const ahead = Math.cos(heading - facing);
	const side = Math.abs(Math.sin(heading - facing));
	return (ahead >= 0 ? armor.forward * ahead : armor.backward * -ahead) + armor.side * side;
}

/**
 * Moves a bot one tick towards its next waypoint, facing its target if it has one. `bot.jet`
 * (0 to 1) is the thrust the brain asks for; it burns energy like the game's jets.
 */
export function stepBody(bot: Bot, world: BotWorld, dt: number, now: number) {
	const armor = ARMORS[bot.armor];
	while (
		bot.route.length > 1 &&
		Math.hypot(bot.route[0][0] - bot.pos[0], bot.route[0][1] - bot.pos[1]) < WAYPOINT
	)
		bot.route.shift();
	const next = bot.route[0];
	const dx = next ? next[0] - bot.pos[0] : 0;
	const dy = next ? next[1] - bot.pos[1] : 0;
	const far = Math.hypot(dx, dy);
	const heading = Math.atan2(dy, dx);

	const look = bot.target
		? Math.atan2(bot.target.pos[1] - bot.pos[1], bot.target.pos[0] - bot.pos[0])
		: far > 0.5
			? heading
			: bot.facing;
	bot.facing = turnTowards(bot.facing, look, TURN * dt);
	if (bot.target) {
		const rise = bot.target.pos[2] - bot.pos[2];
		const across = Math.hypot(bot.target.pos[0] - bot.pos[0], bot.target.pos[1] - bot.pos[1]);
		bot.pitch = Math.atan2(rise, across);
	} else bot.pitch *= 1 - Math.min(1, dt * 4);

	const speed = far > 0.5 ? Math.min(topSpeed(armor, heading, bot.facing), far / dt) : 0;
	const want = [Math.cos(heading) * speed, Math.sin(heading) * speed];
	const grip = bot.onGround ? armor.groundAccel * dt : armor.groundAccel * 0.1 * dt;
	for (const k of [0, 1]) {
		const change = want[k] - bot.vel[k];
		bot.vel[k] += Math.max(-grip, Math.min(grip, change));
	}

	bot.jet = bot.energy > 1 ? bot.jet : 0;
	bot.energy = Math.min(
		armor.maxEnergy,
		bot.energy + (ENERGY_CHARGE - bot.jet * armor.jetDrain * TICKS) * dt
	);
	bot.vel[2] += (bot.jet * armor.jetAccel - (bot.onGround && !bot.jet ? 0 : GRAVITY)) * dt;

	const from: Vec3 = [bot.pos[0], bot.pos[1], bot.pos[2] + CENTRE];
	const to: Vec3 = [
		from[0] + bot.vel[0] * dt,
		from[1] + bot.vel[1] * dt,
		from[2] + (bot.onGround && !bot.jet ? 0 : bot.vel[2] * dt)
	];
	const moved = world.move(from, to);
	// A wall took the step: keep only what it allowed.
	if (dt > 0) for (const k of [0, 1]) bot.vel[k] = (moved[k] - from[k]) / dt;
	const [x, y] = moved;
	let z = moved[2] - CENTRE;
	const ground = world.ground(x, y, z);

	if (bot.onGround && !bot.jet) {
		if (z - ground > STEP_DOWN) {
			bot.onGround = false;
			bot.vel[2] = 0;
		} else z = ground;
	}
	if (!bot.onGround && z <= ground) {
		if (bot.vel[2] < -HARD_LANDING) bot.track.landings.push(now);
		z = ground;
		bot.onGround = true;
		bot.vel[2] = 0;
	} else if (bot.jet) bot.onGround = false;
	bot.pos = [x, y, z];
}
