import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { rangeOf, smokeTrail } from '$lib/data/orbitalVelocity/weapons';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import type {
	Asteroid,
	LinearColor,
	ShipState,
	TurretHandling,
	Weapon,
	WeaponLook
} from '$lib/types/orbitalVelocity';
import type { AsteroidRenderer } from './asteroidRenderer';
import type { Effects } from './effects/effects';
import { Trail } from './effects/trail';
import type { Stage } from './stage';
import type { ShownWeapon } from './shipRenderer';

/** For weapons that weren't made for a turret but are on one. */
const PLAIN_TURRET: TurretHandling = { turn: 7, aim: 0.12 };
/** The largest rock that counts as small to a turret, by its radius in pixels. */
const SMALL_ROCK = 22;
/** How large the light at the barrels is for weapons much larger or smaller than the rest. */
const FLASH_SIZE: Partial<Record<WeaponLook, number>> = { battery: 2.2, mini: 0.45 };

const WHITE: LinearColor = [1, 1, 1];
const shownAs = (color: LinearColor) => color.map((part) => part ** (1 / 2.2)) as LinearColor;

interface Place {
	x: number;
	y: number;
}

/** A ship that missiles can follow. */
export interface SeenShip extends Place {
	id: string;
	/** How long it is, in pixels. */
	size: number;
}

/** What a missile steers for. */
type ShotTarget = { rock: Asteroid } | { ship: string };

/** The smoke behind a shot, which stays for a while after the shot is gone. */
interface Smoke {
	shot: Shot;
	trail: Trail;
	/** Seconds until the last of it has faded, once the shot is gone. */
	left: number;
}

interface Shot extends Place {
	weapon: Weapon;
	vx: number;
	vy: number;
	/** The way it points, which isn't quite the way it moves when the ship was moving too. */
	angle: number;
	/** Seconds until it's gone. */
	left: number;
	target: ShotTarget | null;
}

/** A beam, which reaches as far as it goes the moment it fires and fades soon after. */
interface Beam {
	weapon: Weapon;
	x0: number;
	y0: number;
	x1: number;
	y1: number;
	left: number;
}

/** Where something went off, which lights up for a moment. */
interface Boom extends Place {
	weapon: Weapon;
	left: number;
}

/** Larger blasts take longer to fade. */
const boomSeconds = ({ blast = 0 }: Weapon) => 0.45 + blast / 300;

/** The light at the end of a barrel that has just fired. */
interface Flash {
	weapon: MountedWeapon;
	/** Counts the weapon's shots, as several barrels take turns. */
	shot: number;
	/** Seconds until it's gone. */
	left: number;
}

const FLASH_SECONDS = 0.2;
/** Seconds that a beam takes to fade. Until then it's at its full strength, so firing on looks steady. */
const BEAM_FADE = 0.04;
/** Seconds for barrels to slide back out. */
const RECOIL_SECONDS = 0.16;

/** Where the end of a weapon's barrel is, from the middle of the ship. */
export type Muzzle = (weapon: ShownWeapon, shot: number) => [number, number];

/** Where a shot landed. */
export interface ShotHit extends Place {
	weapon: Weapon;
	/** Null when it hit a ship. */
	rock: Asteroid | null;
	ship: string | null;
	angle: number;
	broke: boolean;
}

/** Finds the ship at a place, if there is one. */
export type ShipFinder = (x: number, y: number) => string | null;

/** Pixels between the places along a shot's way that are checked for ships. */
const CHECK_EVERY = 9;

/** The heading to fire at so that the shot, which keeps the ship's speed, still passes through a place. */
function leadTo(from: Place, to: Place, { vx, vy }: ShipState, speed: number): number {
	const distance = Math.hypot(to.x - from.x, to.y - from.y) || 1;
	const [ux, uy] = [(to.x - from.x) / distance, (to.y - from.y) / distance];
	const along = ux * vx + uy * vy;
	const pace = along + Math.sqrt(Math.max(0, speed ** 2 - vx ** 2 - vy ** 2 + along ** 2));
	return Math.atan2(ux * pace - vx, vy - uy * pace);
}

/** Everything the own ship has fired. Other players don't see any of it yet. */
export class Shots {
	private shots: Shot[] = [];
	/** Seconds until each hardpoint can fire again. */
	private reload: number[] = [];
	/** Where each turret points, in radians from the ship's nose. */
	private aims: number[] = [];
	/** How fast each turret is turning, in radians per second. */
	private rates: number[] = [];
	/** The rock each turret is on. */
	private held: (Asteroid | null)[] = [];
	/** How many shots each hardpoint has fired. */
	private fired: number[] = [];
	private recoils: number[] = [];
	private flashes: Flash[] = [];
	private beams: Beam[] = [];
	private booms: Boom[] = [];
	private smokes: Smoke[] = [];
	/** The ships around, and the one that's targeted, for missiles that can follow them. */
	ships: SeenShip[] = [];
	locked: string | null = null;
	/** Beams that hit something, for `step` to hand on. */
	private beamHits: ShotHit[] = [];

	/** Radians from the ship's nose that a hardpoint's weapon points. */
	aimOf(index: number): number {
		return this.aims[index] ?? 0;
	}

	/** How far back a weapon's barrels are, 1 just after it fired. */
	recoilOf(index: number): number {
		return this.recoils[index] ?? 0;
	}

	clear(): void {
		this.shots = [];
		this.held = [];
		this.flashes = [];
		this.beams = [];
		this.booms = [];
		this.smokes = [];
		this.beamHits = [];
	}

	/** The rock a turret goes for: one that it can reach, turn to, and likes best. */
	private pick(
		{ index, weapon, arc = Math.PI }: MountedWeapon,
		from: Place,
		heading: number,
		rocks: AsteroidRenderer
	): Asteroid | null {
		const range = rangeOf(weapon) * 0.9;
		const prefers = weapon.turret?.prefers;
		if (!prefers && arc >= Math.PI) return rocks.nearest(from.x, from.y, range);
		const away = ({ x, y, radius }: Asteroid) => Math.hypot(x - from.x, y - from.y) - radius;
		const seen = rocks
			.within(from.x, from.y, range)
			.filter(
				({ x, y }) => Math.abs(shortestTurn(heading, Math.atan2(x - from.x, from.y - y))) <= arc
			);
		const held = this.held[index];
		// A slow turret would never get anywhere if it kept changing its mind.
		if (prefers === 'large' && held && seen.includes(held)) return held;
		const rank = ({ radius }: Asteroid) =>
			prefers === 'large' ? -radius : prefers === 'small' && radius > SMALL_ROCK ? 1 : 0;
		seen.sort((a, b) => rank(a) - rank(b) || away(a) - away(b));
		return seen[0] ?? null;
	}

	/** Turns a turret toward `wanted`, within its arc. Returns how far off it was. */
	private turn(
		{ index, weapon, arc = Math.PI }: MountedWeapon,
		wanted: number,
		dt: number
	): number {
		const { turn: top, gain } = weapon.turret ?? PLAIN_TURRET;
		const aim = this.aimOf(index);
		const ahead = shortestTurn(0, wanted);
		const off = shortestTurn(aim, wanted);
		// With a limited arc it goes the long way around, rather than through whatever is behind it.
		const left = arc < Math.PI ? Math.max(-arc, Math.min(arc, ahead)) - aim : off;
		let step = Math.sign(left) * Math.min(Math.abs(left), top * dt);
		if (gain) {
			const rate = this.rates[index] ?? 0;
			// The fastest it can go and still stop in time.
			const best = Math.sign(left) * Math.min(top, Math.sqrt(2 * gain * Math.abs(left)));
			const next = rate + Math.max(-gain * dt, Math.min(gain * dt, best - rate));
			const there = next * left >= 0 && Math.abs(next * dt) >= Math.abs(left);
			step = there ? left : next * dt;
			this.rates[index] = dt > 0 ? step / dt : rate;
		}
		this.aims[index] = aim + step;
		return off;
	}

	/** Turns the turrets and fires whatever is ready. Every shot starts at the end of a barrel. */
	fire(
		ship: ShipState,
		weapons: MountedWeapon[],
		firing: boolean,
		dt: number,
		rocks: AsteroidRenderer,
		muzzle: Muzzle
	): void {
		for (const flash of this.flashes) flash.left -= dt;
		this.flashes = this.flashes.filter(({ left }) => left > 0);
		for (const mounted of weapons) {
			const { index, mount, weapon } = mounted;
			this.recoils[index] = Math.max(
				0,
				this.recoilOf(index) - dt / (weapon.recoil ?? RECOIL_SECONDS)
			);
			this.reload[index] = Math.max(0, (this.reload[index] ?? 0) - dt);
			const turret = mount !== 'gun';
			if (!turret && !firing) continue;
			const shot = this.fired[index] ?? 0;
			const place = () => {
				const [x, y] = muzzle({ ...mounted, aim: this.aimOf(index) }, shot);
				return { x: ship.x + x, y: ship.y + y };
			};
			const from = place();
			let aimed = true;
			if (turret) {
				const rock = (this.held[index] = this.pick(mounted, from, ship.angle, rocks));
				const wanted = rock ? leadTo(from, rock, ship, Math.max(weapon.speed, 1)) - ship.angle : 0;
				const off = this.turn(mounted, wanted, dt);
				aimed = !!rock && Math.abs(off) < (weapon.turret ?? PLAIN_TURRET).aim;
			} else this.aims[index] = 0;
			if (!firing || !aimed || this.reload[index] > 0) continue;
			this.reload[index] = weapon.reload;
			this.fired[index] = shot + 1;
			this.recoils[index] = 1;
			// One light per weapon, or fast ones would pile up into a flicker.
			this.flashes = this.flashes.filter((flash) => flash.weapon.index !== index);
			this.flashes.push({ weapon: mounted, shot, left: FLASH_SECONDS });
			const stray = (Math.random() * 2 - 1) * weapon.spread;
			const angle = ship.angle + this.aims[index] + stray;
			const start = place();
			if (weapon.guidance === 'beam') {
				this.beams.push(this.reach(weapon, start, angle, rocks));
				continue;
			}
			// Bombs drift off at most of the ship's speed. Rockets and missiles start slow and speed up.
			const kick =
				weapon.guidance === 'bomb' ? 0 : weapon.acceleration ? weapon.speed * 0.15 : weapon.speed;
			const keep = weapon.guidance === 'bomb' ? 0.8 : 1;
			const fresh: Shot = {
				weapon,
				...start,
				vx: ship.vx * keep + Math.sin(angle) * kick,
				vy: ship.vy * keep - Math.cos(angle) * kick,
				angle,
				left: weapon.life,
				target: null
			};
			this.shots.push(fresh);
			if (weapon.smoke)
				this.smokes.push({
					shot: fresh,
					trail: new Trail(smokeTrail(weapon.smoke)),
					left: weapon.smoke.life
				});
		}
	}

	/** Where a beam fired from `from` ends, and what it hits there. */
	private reach(weapon: Weapon, from: Place, angle: number, rocks: AsteroidRenderer): Beam {
		const range = rangeOf(weapon);
		const [ax, ay] = [Math.sin(angle), -Math.cos(angle)];
		const struck = rocks.strike(from.x, from.y, from.x + ax * range, from.y + ay * range);
		const end = struck?.at ?? { x: from.x + ax * range, y: from.y + ay * range };
		if (struck) {
			const push = { x: ax * weapon.impact, y: ay * weapon.impact };
			const broke = rocks.damage(struck.rock, weapon.damage.hull, push);
			this.beamHits.push({ ...end, weapon, rock: struck.rock, ship: null, angle, broke });
		}
		return { weapon, x0: from.x, y0: from.y, x1: end.x, y1: end.y, left: weapon.life };
	}

	/** Sets off a blast, which wears down every rock it reaches, the closest ones most. */
	private explode(shot: Shot, rocks: AsteroidRenderer, hits: ShotHit[]): void {
		const { x, y, weapon, angle } = shot;
		const blast = weapon.blast ?? 0;
		this.booms.push({ x, y, weapon, left: boomSeconds(weapon) });
		for (const rock of rocks.within(x, y, blast)) {
			const away = Math.hypot(rock.x - x, rock.y - y) || 1;
			const share = Math.max(0.2, 1 - Math.max(0, away - rock.radius) / Math.max(blast, 1));
			const push = {
				x: ((rock.x - x) / away) * weapon.impact * share,
				y: ((rock.y - y) / away) * weapon.impact * share
			};
			const broke = rocks.damage(rock, weapon.damage.hull * share, push);
			hits.push({ x: rock.x, y: rock.y, weapon, rock, ship: null, angle, broke });
		}
	}

	/** Where a target is by now, or null if it's gone. */
	private find(target: ShotTarget | null, rocks: AsteroidRenderer): Place | null {
		if (!target) return null;
		if ('rock' in target) return rocks.has(target.rock) ? target.rock : null;
		return this.ships.find(({ id }) => id === target.ship) ?? null;
	}

	/** Whether a place is far enough ahead of a missile for it to see. */
	private inView({ x, y, angle, weapon }: Shot, place: Place): boolean {
		const bearing = Math.atan2(place.x - x, y - place.y);
		return Math.abs(shortestTurn(angle, bearing)) <= (weapon.seeker?.view ?? Math.PI);
	}

	/** Picks what a missile goes after: the targeted ship if it can follow that, or else the closest rock. */
	private seek(shot: Shot, rocks: AsteroidRenderer): ShotTarget | null {
		const { x, y, weapon } = shot;
		const { seeker } = weapon;
		if (!seeker) return null;
		const range = rangeOf(weapon);
		const away = (place: Place) => Math.hypot(place.x - x, place.y - y);
		const ship = seeker.ships && this.ships.find(({ id }) => id === this.locked);
		if (ship && ship.size >= seeker.smallest && away(ship) < range && this.inView(shot, ship))
			return { ship: ship.id };
		if (!seeker.rocks) return null;
		let rock: Asteroid | null = null;
		for (const one of rocks.within(x, y, range))
			if (one.radius * 2 >= seeker.smallest && this.inView(shot, one))
				if (!rock || away(one) - one.radius < away(rock) - rock.radius) rock = one;
		return rock && { rock };
	}

	/** Speeds up rockets and missiles, and turns missiles toward what they're after. */
	private steer(shot: Shot, dt: number, rocks: AsteroidRenderer): void {
		const { weapon } = shot;
		if (weapon.homing) {
			let place = this.find(shot.target, rocks);
			if (!place || !this.inView(shot, place)) {
				shot.target = this.seek(shot, rocks);
				place = this.find(shot.target, rocks);
			}
			if (place) {
				const wanted = Math.atan2(place.x - shot.x, shot.y - place.y);
				const turn = shortestTurn(shot.angle, wanted);
				shot.angle += Math.sign(turn) * Math.min(Math.abs(turn), weapon.homing * dt);
			}
		}
		const [ax, ay] = [Math.sin(shot.angle), -Math.cos(shot.angle)];
		if (weapon.homing) {
			// Missiles fly where they point, rather than skidding sideways after a turn.
			const pace = Math.hypot(shot.vx, shot.vy);
			const change = weapon.acceleration! * dt;
			// A slow one fired from a fast ship eases down to its own speed.
			const speed =
				pace > weapon.speed
					? Math.max(weapon.speed, pace - change)
					: Math.min(weapon.speed, pace + change);
			[shot.vx, shot.vy] = [ax * speed, ay * speed];
		} else {
			shot.vx += ax * weapon.acceleration! * dt;
			shot.vy += ay * weapon.acceleration! * dt;
		}
	}

	/** Moves every shot on, and returns those that hit something. */
	step(dt: number, rocks: AsteroidRenderer, findShip: ShipFinder): ShotHit[] {
		const hits: ShotHit[] = this.beamHits;
		this.beamHits = [];
		for (const beam of this.beams) beam.left -= dt;
		this.beams = this.beams.filter(({ left }) => left > 0);
		for (const boom of this.booms) boom.left -= dt;
		this.booms = this.booms.filter(({ left }) => left > 0);
		this.shots = this.shots.filter((shot) => {
			const { x, y, weapon } = shot;
			if (weapon.acceleration) this.steer(shot, dt, rocks);
			if (weapon.guidance === 'bomb') {
				const drag = Math.exp(-dt * 0.6);
				shot.vx *= drag;
				shot.vy *= drag;
				shot.x += shot.vx * dt;
				shot.y += shot.vy * dt;
				shot.left -= dt;
				// Armed after a moment, so it doesn't go off on the ship that dropped it.
				const armed = weapon.life - shot.left > 0.6;
				const near =
					armed &&
					(rocks.within(shot.x, shot.y, (weapon.blast ?? 0) * 0.4).length ||
						findShip(shot.x, shot.y));
				if (!near && shot.left > 0) return true;
				this.explode(shot, rocks, hits);
				return false;
			}
			const { angle } = shot;
			shot.x += shot.vx * dt;
			shot.y += shot.vy * dt;
			shot.left -= dt;
			const struck = rocks.strike(x, y, shot.x, shot.y);
			const [dx, dy] = [shot.x - x, shot.y - y];
			const length = Math.hypot(dx, dy);
			const until = struck ? Math.hypot(struck.at.x - x, struck.at.y - y) : length;
			for (let far = 0; far <= until; far += CHECK_EVERY) {
				const at = { x: x + (dx * far) / length, y: y + (dy * far) / length };
				const ship = findShip(at.x, at.y);
				if (!ship) continue;
				hits.push({ ...at, weapon, rock: null, ship, angle, broke: false });
				if (weapon.blast) this.booms.push({ ...at, weapon, left: boomSeconds(weapon) });
				return false;
			}
			if (!struck) {
				if (shot.left > 0) return true;
				if (weapon.blast) this.explode(shot, rocks, hits);
				return false;
			}
			const { rock, at } = struck;
			if (weapon.blast) {
				Object.assign(shot, at);
				this.explode(shot, rocks, hits);
				return false;
			}
			const push = { x: Math.sin(angle) * weapon.impact, y: -Math.cos(angle) * weapon.impact };
			const broke = rocks.damage(rock, weapon.damage.hull, push);
			hits.push({ ...at, weapon, rock, ship: null, angle, broke });
			return false;
		});
		return hits;
	}

	/** Adds the smoke behind rockets and missiles to this frame's effects. */
	smoke(effects: Effects, now: number, dt: number): void {
		const flying = new Set(this.shots);
		this.smokes = this.smokes.filter((smoke) => {
			const { shot, trail } = smoke;
			const { weapon, x, y, angle, vx, vy } = shot;
			const on = flying.has(shot);
			if (!on) smoke.left -= dt;
			if (smoke.left <= 0 || !weapon.smoke) return false;
			trail.style = smokeTrail(weapon.smoke);
			// It comes out of the back, and is carried along a little.
			const [backX, backY] = [
				x - Math.sin(angle) * weapon.length,
				y + Math.cos(angle) * weapon.length
			];
			trail.push(now, backX, backY, vx * 0.04, vy * 0.04, on ? 1 : 0);
			effects.trail(trail, 0, 0, 1, weapon.smoke.color);
			return true;
		});
	}

	/** Adds the light at the barrels that just fired, with the middle of the ship at (0, 0). */
	addFlashes({ lights }: Stage, ship: ShipState, lightSize: number, muzzle: Muzzle): void {
		for (const { weapon: mounted, shot, left } of this.flashes) {
			const { index, weapon } = mounted;
			const size = lightSize * (FLASH_SIZE[weapon.look] ?? 1);
			const aim = this.aimOf(index);
			const [x, y] = muzzle({ ...mounted, aim, recoil: this.recoilOf(index) }, shot);
			const share = left / FLASH_SECONDS;
			const strength = share * share * (3 - 2 * share);
			const tint = shownAs(weapon.color);
			const bright = Math.min(weapon.flash ?? 1, 2.5);
			lights.glow(x, y, size * 1.3, tint, strength * 0.6);
			lights.glow(x, y, size * 0.45, WHITE, strength * 0.45);
			// The light it throws on the hull and whatever is near. Brighter weapons reach further.
			lights.glow(x, y, size * 7 * bright, tint, strength * 0.07 * bright);
			if (weapon.acceleration || weapon.guidance === 'bomb') continue;
			const heading = ship.angle + aim;
			const far = size * 2.4;
			const [x1, y1] = [x + Math.sin(heading) * far, y - Math.cos(heading) * far];
			lights.add('haze', x, y, x1, y1, size * 0.6, tint, strength * 0.35);
		}
	}

	/** Adds the shots, where the middle of the system is at (`cx`, `cy`). */
	addShots({ lights }: Stage, cx: number, cy: number): void {
		for (const { weapon, x0, y0, x1, y1, left } of this.beams) {
			const fade = Math.min(1, left / BEAM_FADE);
			const tint = shownAs(weapon.color);
			const [ax, ay, bx, by] = [cx + x0, cy + y0, cx + x1, cy + y1];
			lights.add('soft', ax, ay, bx, by, weapon.width * 12, tint, 0.16 * fade);
			lights.add('soft', ax, ay, bx, by, weapon.width * 3.4, tint, 0.85 * fade);
			lights.add('soft', ax, ay, bx, by, weapon.width * 1.5, WHITE, 0.95 * fade);
			lights.glow(bx, by, weapon.width * 7, tint, 0.6 * fade);
		}
		for (const { x, y, weapon, left } of this.booms) {
			const age = 1 - left / boomSeconds(weapon);
			const tint = shownAs(weapon.color);
			const blast = weapon.blast ?? 20;
			lights.glow(cx + x, cy + y, blast * (0.4 + 0.8 * age), tint, (1 - age) ** 2 * 1.4);
			lights.glow(cx + x, cy + y, blast * 0.35 * (1 - age), WHITE, (1 - age) ** 3 * 2);
		}
		for (const { x, y, angle, weapon, left } of this.shots) {
			const { length, width, color, life, guidance } = weapon;
			if (guidance === 'bomb') {
				const pulse = 0.6 + 0.4 * Math.sin((life - left) * 12);
				lights.glow(cx + x, cy + y, width * 1.6, shownAs(color), pulse);
				lights.glow(cx + x, cy + y, width * 0.5, WHITE, 0.9);
				continue;
			}
			if (weapon.acceleration) {
				// A body, and the flame of its motor behind it.
				const [x0, y0] = [cx + x, cy + y];
				const [bx, by] = [x0 - Math.sin(angle) * length, y0 + Math.cos(angle) * length];
				const heavy = guidance === 'torpedo';
				const flame = length * (heavy ? 0.7 + Math.random() * 0.15 : 1.4 + Math.random() * 0.5);
				const [fx, fy] = [bx - Math.sin(angle) * flame, by + Math.cos(angle) * flame];
				lights.add('line', x0, y0, bx, by, width / 2, [0.55, 0.55, 0.6], 0.9);
				lights.add('tongue', bx, by, fx, fy, width * 0.8, shownAs(color), 1);
				lights.glow(bx, by, width * 3, shownAs(color), 0.5);
				if (heavy) {
					// A slow blink on the nose, so it can be followed on its way.
					const blink = 0.5 + 0.5 * Math.sin((life - left) * 5);
					lights.add('soft', x0, y0, bx, by, width * 0.35, [0.8, 0.8, 0.85], 0.5);
					lights.glow(x0, y0, width * 2.2, shownAs(color), 0.25 + 0.55 * blink);
				}
				continue;
			}
			// It comes out of the barrel bit by bit, and fades as it runs out.
			const shown = Math.min(length, (life - left) * weapon.speed);
			const fade = Math.min(1, left / 0.12);
			const tint = shownAs(color);
			const [x0, y0] = [cx + x, cy + y];
			const [x1, y1] = [x0 - Math.sin(angle) * shown, y0 + Math.cos(angle) * shown];
			for (const [stroke, wide, strength] of [
				[tint, 9, 0.22],
				[tint, 3, 1],
				[WHITE, 1.4, 0.95]
			] as const)
				lights.add('soft', x0, y0, x1, y1, width * wide, stroke, strength * fade);
		}
	}
}
