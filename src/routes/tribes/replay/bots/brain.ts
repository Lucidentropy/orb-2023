import { lineOfSight, type Navigator } from './nav';
import type { Bot, BotWorld, Vec3 } from './types';
import type { WeaponName } from '$lib/data/tribes/base/weapons';

/** How far a bot looks for enemies, in meters. */
export const SIGHT = 160;
/** Close enough to a flag to count as there. */
const ARRIVED = 10;
/** Near a flag but stuck this long (a base wall it can't climb yet) also counts as there. */
const STUCK_NEAR = 40;
const STUCK_MS = 3000;
/** No progress for this long and it steps around whatever is in the way. */
const BLOCKED_MS = 1500;
const REROUTE_MS = 4000;

const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const chest = (p: Vec3, rise = 1.4): Vec3 => [p[0], p[1], p[2] + rise];

/** The goal's spot: the enemy flag to attack, or the bot's own to bring it back to. */
export const goalPoint = (bot: Bot, world: BotWorld) => world.flags[bot.goal.flag];

/** Weapons a bot can fire so far; the rest of its loadout rides along unused. */
export const FIREABLE: WeaponName[] = ['disc', 'chaingun', 'blaster'];

/**
 * The game's AI::periodicWeaponChange (blaster past 100 m, chaingun on a jetting target, else disc),
 * from what the bot carries: without the weapon the rule names, the first it has in that order.
 */
export function chooseWeapon(
	distance: number,
	target: Bot,
	loadout: readonly string[]
): WeaponName {
	const rule: WeaponName = distance > 100 ? 'blaster' : target.jet > 0.1 ? 'chaingun' : 'disc';
	if (loadout.includes(rule)) return rule;
	return FIREABLE.find((w) => loadout.includes(w)) ?? rule;
}

/** The game's triggerPct for each weapon. */
export const triggerFor = (weapon: WeaponName) => (weapon === 'chaingun' ? 0.6 : 0.03);

function pickTarget(bot: Bot, bots: Bot[], world: BotWorld) {
	let best: Bot | null = null;
	let bestDistance = SIGHT;
	for (const other of bots) {
		if (other.team === bot.team || !other.alive) continue;
		const d = flat(bot.pos, other.pos);
		if (d < bestDistance && lineOfSight(world, chest(bot.pos), chest(other.pos, 1.1))) {
			best = other;
			bestDistance = d;
		}
	}
	return best;
}

/**
 * Decides what a bot is doing: its goal, the route there, who to shoot and with what. Runs a few
 * times a second; the body and combat steps carry it out every tick.
 */
export function think(bot: Bot, bots: Bot[], world: BotWorld, nav: Navigator, now: number) {
	const goal = goalPoint(bot, world);
	const toGoal = flat(bot.pos, goal);

	if (toGoal < bot.progress.distance - 1) bot.progress = { at: now, distance: toGoal };
	const stalled = now - bot.progress.at;
	const arrived = toGoal < ARRIVED || (toGoal < STUCK_NEAR && stalled > STUCK_MS);

	if (arrived) {
		const own = bot.team;
		const enemy = (bot.team + 1) % world.flags.length;
		bot.goal =
			bot.goal.kind === 'attack' ? { kind: 'return', flag: own } : { kind: 'attack', flag: enemy };
		bot.route = [];
		bot.progress = { at: now, distance: Infinity };
	} else if (stalled > BLOCKED_MS && bot.route.length) {
		// Step out sideways, then try the goal again from there.
		bot.dodge = Math.random() < 0.5 ? -1 : 1;
		const ahead = Math.atan2(bot.route[0][1] - bot.pos[1], bot.route[0][0] - bot.pos[0]);
		const side = ahead + (bot.dodge * Math.PI) / 2;
		const x = bot.pos[0] + Math.cos(side) * 12;
		const y = bot.pos[1] + Math.sin(side) * 12;
		bot.route = [[x, y, world.ground(x, y)], ...nav.route([x, y, world.ground(x, y)], goal)];
		bot.routedAt = now;
		bot.progress = { at: now, distance: toGoal };
	}
	if (!bot.route.length || now - bot.routedAt > REROUTE_MS) {
		bot.route = nav.route(bot.pos, goalPoint(bot, world));
		bot.routedAt = now;
	}

	bot.target = pickTarget(bot, bots, world);
	if (bot.target) {
		const weapon = chooseWeapon(flat(bot.pos, bot.target.pos), bot.target, bot.loadout);
		if (weapon !== bot.weapon) {
			bot.weapon = weapon;
			bot.spinning = null;
			bot.track.equipment.push([now, weapon]);
		}
		bot.triggerPct = triggerFor(weapon);
	} else bot.spinning = null;
}
