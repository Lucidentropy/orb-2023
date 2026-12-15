import { stepBody } from './body';
import { ARMORS, randomKit } from '$lib/data/tribes/base/armors';
import { chest, FIREABLE, SIGHT, think } from './brain';
import { createCombat } from './combat';
import { deathMessage } from './messages';
import { createNavigator, lineOfSight } from './nav';
import { createTurrets } from './turrets';
import type { Bot, BotWorld, Vec3 } from './types';

/** The game's simulation tick. */
const TICK = 32;
const THINK_MS = 250;
/** AI::onDroneKilled brings a dead bot back this long after. */
const RESPAWN_MS = 8000;
/** Bots enter the match one by one over this long, not all at once. */
const STAGGER_MS = 8000;
/** A drop point used this recently is left for someone else when another is free. */
const SPAWN_REUSE_MS = 10000;
/** The scene draws bots this far behind the simulation, so motion has samples either side. */
export const BOT_DELAY = 100;
/** Motion kept for animating, in ms. */
const HISTORY = 3000;
/** The training missions' bot names (Training_AI.cs). */
const NAMES = [
	'GotM*lk?',
	'Slacker',
	'Bob',
	'Cornboy!',
	'SymLink',
	'Skeet',
	'Jett',
	'Sne/\\keR',
	'DiamondBack',
	'Nailz',
	'Missing',
	'UberBob',
	'Ski to Die',
	'Sebirt',
	'Thulsa Doom',
	'MotoMan'
];
const SKINS = ['beagle', 'dsword'];

export type BotMatchOptions = {
	perTeam: number;
	/** Each death sequence's length in ms, by name. */
	deathMoves: Record<string, number>;
};

/**
 * A live match of bots on a mission: they spawn on their team's outdoor drop points and run at
 * the enemy flag, fighting whoever they meet. `step` advances it to the scene's clock.
 */
export function createBotMatch(world: BotWorld, { perTeam, deathMoves }: BotMatchOptions) {
	const nav = createNavigator(world);
	const names = [...NAMES].sort(() => Math.random() - 0.5);
	const bots: Bot[] = [];
	let simTime = 0;

	const lastUsed = world.spawns.map((points) => points.map(() => -Infinity));

	/** A random drop point nobody has used lately, or else the one left longest. */
	const spawnPoint = (team: number, now: number): Vec3 => {
		const used = lastUsed[team];
		const free = used.flatMap((at, i) => (now - at >= SPAWN_REUSE_MS ? [i] : []));
		const pick = free.length
			? free[Math.floor(Math.random() * free.length)]
			: used.indexOf(Math.min(...used));
		used[pick] = now;
		const p = world.spawns[team][pick];
		return [p[0], p[1], world.ground(p[0], p[1])];
	};

	/** Puts a bot on a drop point in a fresh random armor and loadout. */
	function spawn(bot: Bot, now: number) {
		const kit = randomKit(FIREABLE);
		const armor = ARMORS[kit.armor];
		bot.armor = kit.armor;
		bot.loadout = kit.loadout;
		bot.track.model = `${armor.model}-${SKINS[bot.team] ?? SKINS[0]}`;
		bot.pos = spawnPoint(bot.team, now);
		bot.spawned = true;
		bot.vel = [0, 0, 0];
		const enemyFlag = world.flags[(bot.team + 1) % world.flags.length];
		bot.facing = Math.atan2(enemyFlag[1] - bot.pos[1], enemyFlag[0] - bot.pos[0]);
		bot.health = armor.maxDamage;
		bot.energy = armor.maxEnergy;
		bot.alive = true;
		bot.onGround = true;
		bot.goal = { kind: 'attack', flag: (bot.team + 1) % world.flags.length };
		bot.route = [];
		bot.progress = { at: now, distance: Infinity };
		bot.target = null;
		bot.weapon = FIREABLE.find((w) => kit.loadout.includes(w)) ?? 'disc';
		bot.spinning = null;
		bot.track.equipment.push([now, bot.weapon]);
	}

	const turrets = createTurrets(world);
	/** Kill messages as the replay chat shows them, [ms, text], in time order. */
	const chat: [number, string][] = [];
	const combat = createCombat(world, (victim, source, killer, now) => {
		chat.push([now, deathMessage(victim, source, killer)]);
		victim.alive = false;
		victim.spawnAt = now + RESPAWN_MS;
		victim.target = null;
		victim.vel = [0, 0, 0];
		victim.jet = 0;
		const move = source === 'disc' && deathMoves['die blown back'] ? 'die blown back' : 'die back';
		victim.track.deaths.push({
			time: now,
			end: now + RESPAWN_MS,
			move,
			duration: deathMoves[move] ?? 2500
		});
	});

	function create(team: number, now: number) {
		const name = names[bots.length % names.length];
		const bot: Bot = {
			name,
			team,
			pos: [0, 0, 0],
			vel: [0, 0, 0],
			facing: 0,
			pitch: 0,
			onGround: true,
			jet: 0,
			armor: 'heavy',
			loadout: [],
			health: 0,
			energy: 0,
			alive: false,
			spawnAt: now + Math.random() * STAGGER_MS,
			spawned: false,
			goal: { kind: 'attack', flag: 0 },
			route: [],
			routedAt: 0,
			progress: { at: now, distance: Infinity },
			target: null,
			weapon: 'disc',
			ready: 0,
			spinning: null,
			iq: 60,
			triggerPct: 0.03,
			dodge: 1,
			nextThink: now + Math.random() * THINK_MS,
			track: {
				name,
				model: `harmor-${SKINS[team] ?? SKINS[0]}`,
				samples: [],
				facing: [],
				walked: [],
				deaths: [],
				equipment: [],
				firing: [],
				gaps: [],
				landings: [],
				aim: []
			}
		};
		bots.push(bot);
	}

	/** Adds this tick's pose to the bot's track and drops what is too old to matter. */
	function record(bot: Bot, now: number) {
		if (!bot.spawned) return;
		const t = bot.track;
		const last = t.samples.at(-1);
		const walked = t.walked.at(-1) ?? 0;
		t.samples.push([now, bot.pos[0], bot.pos[1], bot.pos[2], bot.facing, bot.jet, bot.pitch]);
		t.facing.push(bot.facing);
		t.walked.push(last ? walked + Math.hypot(bot.pos[0] - last[1], bot.pos[1] - last[2]) : 0);
		const old = now - HISTORY;
		let drop = 0;
		while (drop < t.samples.length - 2 && t.samples[drop + 1][0] < old) drop++;
		if (drop) {
			t.samples.splice(0, drop);
			t.facing.splice(0, drop);
			t.walked.splice(0, drop);
		}
		while (t.firing.length && t.firing[0] < old) t.firing.shift();
		while (t.landings.length > 1 && t.landings[0] < old) t.landings.shift();
		while (t.equipment.length > 1 && t.equipment[1][0] < old) t.equipment.shift();
		while (t.deaths.length > 1 && t.deaths[0].end < old) t.deaths.shift();
	}

	function tick(now: number) {
		for (const bot of bots) {
			if (!bot.alive) {
				if (now >= bot.spawnAt) spawn(bot, now);
				continue;
			}
			if (now >= bot.nextThink) {
				bot.nextThink = now + THINK_MS;
				think(bot, bots, world, nav, now);
			}
			stepBody(bot, world, TICK / 1000, now);
		}
		turrets.step(bots, combat, TICK / 1000, now);
		combat.step(bots, now);
		for (const bot of bots) record(bot, now);
	}

	for (let team = 0; team < world.flags.length; team++)
		for (let i = 0; i < perTeam; i++) create(team, 0);

	return {
		bots,
		chat,
		/** Whether a living enemy within sight range has a clear line to `bot`, which the game's radar flashes for. */
		spotted: (bot: Bot) =>
			bot.alive &&
			bots.some(
				(other) =>
					other.alive &&
					other.team !== bot.team &&
					Math.hypot(other.pos[0] - bot.pos[0], other.pos[1] - bot.pos[1]) < SIGHT &&
					lineOfSight(world, chest(other.pos), chest(bot.pos))
			),
		turrets: turrets.turrets,
		projectiles: combat.projectiles,
		plasmaBlasts: combat.plasmaBlasts,
		shots: combat.shots,
		blasts: combat.blasts,
		/** Runs the match up to `clock` ms in whole ticks. */
		step(clock: number) {
			// After a long pause (a hidden tab), skip ahead rather than replay every tick.
			if (clock - simTime > 1000) simTime = clock - TICK;
			while (simTime + TICK <= clock) {
				simTime += TICK;
				tick(simTime);
			}
		}
	};
}

export type BotMatch = ReturnType<typeof createBotMatch>;
