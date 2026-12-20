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
}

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
				const wanted = rock ? leadTo(from, rock, ship, weapon.speed) - ship.angle : 0;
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
			this.shots.push({
				weapon,
				...place(),
				vx: ship.vx + Math.sin(angle) * weapon.speed,
				vy: ship.vy - Math.cos(angle) * weapon.speed,
				angle,
				left: weapon.life
			});
		}
	}

	/** Moves every shot on, and returns those that hit something. */
	step(dt: number, rocks: AsteroidRenderer, findShip: ShipFinder): ShotHit[] {
		const hits: ShotHit[] = [];
		this.shots = this.shots.filter((shot) => {
			const { x, y, weapon, angle } = shot;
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
				return false;
			}
			if (!struck) return shot.left > 0;
			const { rock, at } = struck;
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
			const reach = size * (0.9 + 0.7 * strength);
			lights.glow(x, y, reach, tint, strength);
			lights.glow(x, y, reach * 0.5, WHITE, strength);
			// A wide, faint wash, as if the flash lit up what is around it.
			lights.glow(x, y, size * 9, tint, strength * 0.22);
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
		for (const { x, y, angle, weapon, left } of this.shots) {
			const { length, width, color, life } = weapon;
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
