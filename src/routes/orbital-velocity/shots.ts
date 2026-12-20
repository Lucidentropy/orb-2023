import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { rangeOf } from '$lib/data/orbitalVelocity/weapons';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import type { Asteroid, ShipState, Weapon } from '$lib/types/orbitalVelocity';
import type { AsteroidRenderer } from './asteroidRenderer';
import { toHex } from './colors';
import type { ShownWeapon } from './shipRenderer';

/** Radians per second that a turret turns, next to its ship. */
const TURRET_TURN = 7;
/** How close to its aim a turret has to be to fire, in radians. */
const TURRET_AIM = 0.12;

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
	rock: Asteroid;
	angle: number;
	broke: boolean;
}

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

	/** Moves every shot on, and returns those that hit a rock. */
	step(dt: number, rocks: AsteroidRenderer): ShotHit[] {
		const hits: ShotHit[] = [];
		this.shots = this.shots.filter((shot) => {
			const { x, y, weapon, angle } = shot;
			shot.x += shot.vx * dt;
			shot.y += shot.vy * dt;
			shot.left -= dt;
			const struck = rocks.strike(x, y, shot.x, shot.y);
			if (!struck) return shot.left > 0;
			const { rock, at } = struck;
			const push = { x: Math.sin(angle) * weapon.impact, y: -Math.cos(angle) * weapon.impact };
			const broke = rocks.damage(rock, weapon.damage.hull, push);
			hits.push({ ...at, weapon, rock, angle, broke });
			return false;
		});
		return hits;
	}

	/** Draws the light at the barrels that just fired, on a canvas with the middle of the ship at (0, 0). */
	drawFlashes(ctx: CanvasRenderingContext2D, ship: ShipState, size: number, muzzle: Muzzle): void {
		if (!this.flashes.length) return;
		ctx.save();
		ctx.globalCompositeOperation = 'lighter';
		for (const { weapon: mounted, shot, left, turn } of this.flashes) {
			const { index, weapon } = mounted;
			const aim = this.aimOf(index);
			const recoil = this.recoilOf(index);
			const [x, y] = muzzle({ ...mounted, aim, recoil }, shot);
			const strength = left / FLASH_SECONDS;
			const tint = toHex(weapon.color);
			ctx.save();
			ctx.translate(x, y);
			const reach = size * (0.9 + 0.7 * strength);
			const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, reach);
			glow.addColorStop(0, '#fff');
			glow.addColorStop(0.18, tint);
			glow.addColorStop(1, 'transparent');
			ctx.globalAlpha = strength;
			ctx.fillStyle = glow;
			ctx.fillRect(-reach, -reach, reach * 2, reach * 2);
			// A tongue of light ahead of the barrel, and a few short ones around it.
			ctx.rotate(ship.angle + aim);
			for (const [angle, long, wide] of [
				[0, 2.6, 0.34],
				[0.9 + turn * 0.2, 1.1, 0.22],
				[-0.9 - turn * 0.2, 1.1, 0.22]
			]) {
				ctx.save();
				ctx.rotate(angle);
				ctx.fillStyle = angle ? tint : '#fff';
				ctx.beginPath();
				ctx.moveTo(-size * wide, 0);
				ctx.quadraticCurveTo(-size * wide * 0.6, -size * long * 0.5, 0, -size * long * strength);
				ctx.quadraticCurveTo(size * wide * 0.6, -size * long * 0.5, size * wide, 0);
				ctx.fill();
				ctx.restore();
			}
			ctx.restore();
		}
		ctx.restore();
	}

	/** Draws the shots on a canvas where the middle of the system is at (`cx`, `cy`). */
	draw(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
		if (!this.shots.length) return;
		ctx.save();
		ctx.globalCompositeOperation = 'lighter';
		ctx.lineCap = 'round';
		for (const { x, y, angle, weapon, left } of this.shots) {
			const { length, width, color, life } = weapon;
			const [dx, dy] = [Math.sin(angle), -Math.cos(angle)];
			// It comes out of the barrel bit by bit, and fades as it runs out.
			const shown = Math.min(length, (life - left) * weapon.speed);
			const fade = Math.min(1, left / 0.12);
			const tint = toHex(color);
			for (const [stroke, wide, alpha] of [
				[tint, 4, 0.22],
				[tint, 1.8, 0.75],
				['#fff', 0.7, 0.9]
			] as const) {
				ctx.globalAlpha = alpha * fade;
				ctx.strokeStyle = stroke;
				ctx.lineWidth = width * wide;
				ctx.beginPath();
				ctx.moveTo(cx + x, cy + y);
				ctx.lineTo(cx + x - dx * shown, cy + y - dy * shown);
				ctx.stroke();
			}
		}
		ctx.restore();
	}
}
