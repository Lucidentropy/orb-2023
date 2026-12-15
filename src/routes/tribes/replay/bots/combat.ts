import { chest } from './brain';
import { lineOfSight } from './nav';
import type { Bot, BotWorld, Vec3 } from './types';
import { ARMORS, type DamageType } from '$lib/data/tribes/base/armors';
import { PLASMA_TURRET, WEAPONS, type WeaponName } from '$lib/data/tribes/base/weapons';

/** What a kill is credited to: a bot's weapon or a turret. */
export type DamageSource = WeaponName | 'turret';

/**
 * A disc or turret bolt in flight, game axes: fired at `time` from `origin` at `vel` m/s by
 * `owner` (null for a turret) on `team`; `end` once it hits.
 */
export type LiveProjectile = {
	kind: 'disc' | 'fusion';
	owner: Bot | null;
	team: number;
	time: number;
	origin: Vec3;
	vel: Vec3;
	end: number | null;
};

/** A chaingun round or blaster bolt: flies from `origin` along `dir` and stops after `flight` ms. */
export type BotShot = {
	weapon: WeaponName;
	time: number;
	origin: Vec3;
	dir: Vec3;
	speed: number;
	flight: number;
	variant: number;
};

/** A blast to draw: [ms, x, y, height], in time order for the blast renderer. */
export type Blast = [number, number, number, number];

/** Damage landing later, once a round reaches its victim. */
type Hit = {
	time: number;
	victim: Bot;
	killer: Bot;
	damage: number;
	type: DamageType;
	source: DamageSource;
};

/** How close to a body's centre a round or projectile must pass to hit it. */
const BODY = 1.1;

const add = (a: Vec3, b: Vec3, s = 1): Vec3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const length = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);
const between = (a: Vec3, b: Vec3) => length([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
export const normal = (v: Vec3): Vec3 => {
	const l = length(v) || 1;
	return [v[0] / l, v[1] / l, v[2] / l];
};

/** Turns `dir` by a random angle up to `spread` radians. */
function scatter(dir: Vec3, spread: number): Vec3 {
	const r = () => (Math.random() * 2 - 1) * spread;
	return normal([dir[0] + r(), dir[1] + r(), dir[2] + r()]);
}

/** Where a bot aims on a body: its chest. */
export const aimPoint = (bot: Bot) => chest(bot.pos, 1.1);

export function createCombat(
	world: BotWorld,
	onDeath: (victim: Bot, source: DamageSource, killer: Bot | null, now: number) => void
) {
	const projectiles: LiveProjectile[] = [];
	const shots: BotShot[] = [];
	const blasts: Blast[] = [];
	const plasmaBlasts: Blast[] = [];
	const hits: Hit[] = [];

	const damage = (
		victim: Bot,
		killer: Bot | null,
		amount: number,
		type: DamageType,
		source: DamageSource,
		now: number
	) => {
		if (!victim.alive) return;
		victim.health -= amount * ARMORS[victim.armor].damageScale[type];
		if (victim.health <= 0) onDeath(victim, source, killer, now);
	};

	/** Where to shoot to meet the target: smarter bots lead it more. */
	function aimAt(bot: Bot, target: Bot, speed: number) {
		const from = chest(bot.pos);
		const to = aimPoint(target);
		const lead = (bot.iq / 100) * (between(from, to) / speed);
		const at = add(to, target.vel, lead);
		const dir = normal([at[0] - from[0], at[1] - from[1], at[2] - from[2]]);
		return { from, dir: scatter(dir, ((100 - bot.iq) / 100) * 0.06) };
	}

	/** Marches a straight round until it meets a body or the world. */
	function trace(owner: Bot, bots: Bot[], from: Vec3, dir: Vec3, reach: number) {
		for (let d = 1.5; d < reach; d += 1) {
			const p = add(from, dir, d);
			for (const other of bots) {
				if (other === owner || !other.alive) continue;
				if (between(p, aimPoint(other)) < BODY) return { d, victim: other };
			}
			if (world.solid(p)) return { d, victim: null };
		}
		return { d: reach, victim: null };
	}

	/** Sends a disc or turret bolt from `from` along `dir`. */
	function launch(
		kind: LiveProjectile['kind'],
		owner: Bot | null,
		team: number,
		from: Vec3,
		dir: Vec3,
		now: number
	) {
		const speed = kind === 'disc' ? WEAPONS.disc.speed : PLASMA_TURRET.bolt.speed;
		projectiles.push({
			kind,
			owner,
			team,
			time: now,
			origin: from,
			vel: add([0, 0, 0], dir, speed),
			end: null
		});
	}

	function fire(bot: Bot, bots: Bot[], now: number) {
		const target = bot.target;
		const weapon = WEAPONS[bot.weapon];
		if (bot.weapon === 'chaingun') bot.spinning ??= now;
		if (!target || now < bot.ready) return;
		if (bot.weapon === 'chaingun' && now - bot.spinning! < weapon.spinUpMs) return;
		// triggerPct is the chance per game tick of pulling the trigger; the chaingun holds it down.
		if (bot.weapon !== 'chaingun' && Math.random() > bot.triggerPct) return;
		// The target was in sight when picked; it may have gone behind a hill since.
		if (!lineOfSight(world, chest(bot.pos), aimPoint(target))) return;
		bot.ready = now + weapon.fireMs;
		bot.track.equipment.push([now, bot.weapon]);
		const { from, dir } = aimAt(bot, target, weapon.speed);
		if (bot.weapon === 'disc') return launch('disc', bot, bot.team, from, dir, now);
		const hit = trace(bot, bots, from, dir, (weapon.speed * weapon.lifeMs) / 1000);
		const flight = (hit.d / weapon.speed) * 1000;
		shots.push({
			weapon: bot.weapon,
			time: now,
			origin: from,
			dir,
			speed: weapon.speed,
			flight,
			variant: Math.floor(Math.random() * 3)
		});
		if (bot.weapon === 'chaingun') bot.track.firing.push(now);
		if (hit.victim)
			hits.push({
				time: now + flight,
				victim: hit.victim,
				killer: bot,
				damage: weapon.damage,
				type: weapon.type,
				source: bot.weapon
			});
	}

	/** Ends a projectile at `at`: a disc's splash, or a bolt's hit on whoever it struck. */
	function land(p: LiveProjectile, at: Vec3, struck: Bot | null, bots: Bot[], now: number) {
		p.end = now;
		if (p.kind === 'fusion') {
			plasmaBlasts.push([now, at[0], at[1], at[2]]);
			if (struck)
				damage(struck, null, PLASMA_TURRET.bolt.damage, PLASMA_TURRET.bolt.type, 'turret', now);
			return;
		}
		blasts.push([now, at[0], at[1], at[2]]);
		const { damage: full, radius } = WEAPONS.disc;
		for (const other of bots) {
			const d = between(chest(other.pos, 1), at);
			if (d < radius)
				damage(other, p.owner, full * (1 - d / radius), WEAPONS.disc.type, 'disc', now);
		}
	}

	return {
		projectiles,
		shots,
		blasts,
		plasmaBlasts,
		launch,
		/** Fires for each living bot with a target, then moves projectiles and lands rounds. */
		step(bots: Bot[], now: number) {
			for (const bot of bots) if (bot.alive && bot.target) fire(bot, bots, now);
			for (const p of projectiles) {
				if (p.end !== null) continue;
				const age = now - p.time;
				const at = add(p.origin, p.vel, age / 1000);
				// Discs blow up beside anyone else; turret bolts pass through their own team.
				const struck =
					bots.find(
						(b) =>
							b.alive &&
							b !== p.owner &&
							(p.kind === 'disc' || b.team !== p.team) &&
							between(aimPoint(b), at) < BODY
					) ?? null;
				const life = p.kind === 'disc' ? WEAPONS.disc.lifeMs : PLASMA_TURRET.bolt.lifeMs;
				if (struck || world.solid(at) || age > life) land(p, at, struck, bots, now);
			}
			for (let i = hits.length - 1; i >= 0; i--) {
				if (hits[i].time > now) continue;
				const { victim, killer, damage: amount, type, source } = hits[i];
				hits.splice(i, 1);
				damage(victim, killer, amount, type, source, now);
			}
			const old = now - 5000;
			while (projectiles.length && (projectiles[0].end ?? Infinity) < old) projectiles.shift();
			while (shots.length && shots[0].time < old) shots.shift();
			while (blasts.length && blasts[0][0] < old) blasts.shift();
			while (plasmaBlasts.length && plasmaBlasts[0][0] < old) plasmaBlasts.shift();
		}
	};
}

export type Combat = ReturnType<typeof createCombat>;
