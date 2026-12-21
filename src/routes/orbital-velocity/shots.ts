import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { rangeOf } from '$lib/data/orbitalVelocity/weapons';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import type { Asteroid, LinearColor, ShipState, Weapon } from '$lib/types/orbitalVelocity';
import type { AsteroidRenderer } from './asteroidRenderer';
import type { Stage } from './stage';
import type { ShownWeapon } from './shipRenderer';

/** Radians per second that a turret turns, next to its ship. */
const TURRET_TURN = 7;
/** How close to its aim a turret has to be to fire, in radians. */
const TURRET_AIM = 0.12;

const WHITE: LinearColor = [1, 1, 1];
const shownAs = (color: LinearColor) => color.map((part) => part ** (1 / 2.2)) as LinearColor;

interface Place {
	x: number;
	y: number;
}

interface Shot extends Place {
	weapon: Weapon;
	vx: number;
	vy: number;
	/** The way it points, which isn't quite the way it moves when the ship was moving too. */
	angle: number;
	/** Seconds until it's gone. */
	left: number;
	/** What a missile steers for. */
	target: Asteroid | null;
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

const BOOM_SECONDS = 0.45;

/** The light at the end of a barrel that has just fired. */
interface Flash {
	weapon: MountedWeapon;
	/** Counts the weapon's shots, as several barrels take turns. */
	shot: number;
	/** Seconds until it's gone. */
	left: number;
	/** How it's turned, in radians, so that no two look the same. */
	turn: number;
}

const FLASH_SECONDS = 0.09;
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
	/** How many shots each hardpoint has fired. */
	private fired: number[] = [];
	private recoils: number[] = [];
	private flashes: Flash[] = [];
	private beams: Beam[] = [];
	private booms: Boom[] = [];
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
		this.flashes = [];
		this.beams = [];
		this.booms = [];
		this.beamHits = [];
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
			this.recoils[index] = Math.max(0, this.recoilOf(index) - dt / RECOIL_SECONDS);
			this.reload[index] = Math.max(0, (this.reload[index] ?? 0) - dt);
			const turret = mount === 'turret';
			if (!turret && !firing) continue;
			const shot = this.fired[index] ?? 0;
			const place = () => {
				const [x, y] = muzzle({ ...mounted, aim: this.aimOf(index) }, shot);
				return { x: ship.x + x, y: ship.y + y };
			};
			const from = place();
			let aimed = true;
			if (turret) {
				const rock = rocks.nearest(from.x, from.y, rangeOf(weapon) * 0.9);
				const wanted = rock ? leadTo(from, rock, ship, Math.max(weapon.speed, 1)) - ship.angle : 0;
				const turn = shortestTurn(this.aimOf(index), wanted);
				this.aims[index] =
					this.aimOf(index) + Math.sign(turn) * Math.min(Math.abs(turn), TURRET_TURN * dt);
				aimed = !!rock && Math.abs(turn) < TURRET_AIM;
			} else this.aims[index] = 0;
			if (!firing || !aimed || this.reload[index] > 0) continue;
			this.reload[index] = weapon.reload;
			this.fired[index] = shot + 1;
			this.recoils[index] = 1;
			this.flashes.push({
				weapon: mounted,
				shot,
				left: FLASH_SECONDS,
				turn: Math.random() * Math.PI
			});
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
			this.shots.push({
				weapon,
				...start,
				vx: ship.vx * keep + Math.sin(angle) * kick,
				vy: ship.vy * keep - Math.cos(angle) * kick,
				angle,
				left: weapon.life,
				target: weapon.homing ? rocks.nearest(start.x, start.y, rangeOf(weapon)) : null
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
		this.booms.push({ x, y, weapon, left: BOOM_SECONDS });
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

	/** Speeds up rockets and missiles, and turns missiles toward what they're after. */
	private steer(shot: Shot, dt: number, rocks: AsteroidRenderer): void {
		const { weapon } = shot;
		if (weapon.homing) {
			if (!shot.target || !rocks.within(shot.x, shot.y, 4000).includes(shot.target))
				shot.target = rocks.nearest(shot.x, shot.y, rangeOf(weapon));
			if (shot.target) {
				const wanted = Math.atan2(shot.target.x - shot.x, shot.y - shot.target.y);
				const turn = shortestTurn(shot.angle, wanted);
				shot.angle += Math.sign(turn) * Math.min(Math.abs(turn), weapon.homing * dt);
			}
		}
		const [ax, ay] = [Math.sin(shot.angle), -Math.cos(shot.angle)];
		if (weapon.homing) {
			// Missiles fly where they point, rather than skidding sideways after a turn.
			const speed = Math.min(
				weapon.speed,
				Math.hypot(shot.vx, shot.vy) + weapon.acceleration! * dt
			);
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
				if (weapon.blast) this.booms.push({ ...at, weapon, left: BOOM_SECONDS });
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

	/** Adds the light at the barrels that just fired, with the middle of the ship at (0, 0). */
	addFlashes({ lights }: Stage, ship: ShipState, size: number, muzzle: Muzzle): void {
		for (const { weapon: mounted, shot, left, turn } of this.flashes) {
			const { index, weapon } = mounted;
			const aim = this.aimOf(index);
			const [x, y] = muzzle({ ...mounted, aim, recoil: this.recoilOf(index) }, shot);
			const strength = left / FLASH_SECONDS;
			const tint = shownAs(weapon.color);
			const bright = weapon.flash ?? 1;
			const reach = size * (0.9 + 0.7 * strength) * Math.sqrt(bright);
			lights.glow(x, y, reach, tint, strength);
			lights.glow(x, y, reach * 0.5, WHITE, strength);
			// A wide, faint wash, as if the flash lit up what is around it.
			lights.glow(x, y, size * 9 * bright, tint, strength * 0.22 * Math.min(bright, 2));
			// Some weapons put on more of a show: a ring of rays around the barrel.
			if (bright > 1.5)
				for (let ray = 0; ray < 8; ray++) {
					const heading = turn * 3 + (ray / 8) * Math.PI * 2;
					const far = size * (2 + 2.5 * bright * (ray % 2 ? 0.5 : 1)) * strength;
					const [x1, y1] = [x + Math.sin(heading) * far, y - Math.cos(heading) * far];
					lights.add('haze', x, y, x1, y1, size * 0.35, ray % 2 ? WHITE : tint, strength * 0.8);
				}
			// A tongue of light ahead of the barrel, and a few short ones around it.
			for (const [angle, long, wide] of [
				[0, 2.6, 0.34],
				[0.9 + turn * 0.2, 1.1, 0.22],
				[-0.9 - turn * 0.2, 1.1, 0.22]
			]) {
				const heading = ship.angle + aim + angle;
				const far = size * long * strength;
				const [x1, y1] = [x + Math.sin(heading) * far, y - Math.cos(heading) * far];
				lights.add('tongue', x, y, x1, y1, size * wide, angle ? tint : WHITE, strength);
			}
		}
	}

	/** Adds the shots, where the middle of the system is at (`cx`, `cy`). */
	addShots({ lights }: Stage, cx: number, cy: number): void {
		for (const { weapon, x0, y0, x1, y1, left } of this.beams) {
			const fade = left / weapon.life;
			const tint = shownAs(weapon.color);
			const [ax, ay, bx, by] = [cx + x0, cy + y0, cx + x1, cy + y1];
			lights.add('line', ax, ay, bx, by, weapon.width * 2.5, tint, 0.25 * fade);
			lights.add('line', ax, ay, bx, by, weapon.width * 0.8, tint, 0.9 * fade);
			lights.add('line', ax, ay, bx, by, weapon.width * 0.3, WHITE, fade);
			lights.glow(bx, by, weapon.width * 6, tint, 0.8 * fade);
		}
		for (const { x, y, weapon, left } of this.booms) {
			const age = 1 - left / BOOM_SECONDS;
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
				const flame = length * (1.5 + Math.random());
				const [fx, fy] = [bx - Math.sin(angle) * flame, by + Math.cos(angle) * flame];
				lights.add('line', x0, y0, bx, by, width / 2, [0.55, 0.55, 0.6], 0.9);
				lights.add('tongue', bx, by, fx, fy, width * 0.8, shownAs(color), 1);
				lights.glow(bx, by, width * 3, shownAs(color), 0.5);
				continue;
			}
			// It comes out of the barrel bit by bit, and fades as it runs out.
			const shown = Math.min(length, (life - left) * weapon.speed);
			const fade = Math.min(1, left / 0.12);
			const tint = shownAs(color);
			const [x0, y0] = [cx + x, cy + y];
			const [x1, y1] = [x0 - Math.sin(angle) * shown, y0 + Math.cos(angle) * shown];
			for (const [stroke, wide, strength] of [
				[tint, 4, 0.22],
				[tint, 1.8, 0.75],
				[WHITE, 0.7, 0.9]
			] as const)
				lights.add('line', x0, y0, x1, y1, (width * wide) / 2, stroke, strength * fade);
		}
	}
}
