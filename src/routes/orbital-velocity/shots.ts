import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { rangeOf } from '$lib/data/orbitalVelocity/weapons';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import type { Asteroid, ShipState, Weapon } from '$lib/types/orbitalVelocity';
import type { AsteroidRenderer } from './asteroidRenderer';
import { toHex } from './colors';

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

	/** Radians from the ship's nose that a hardpoint's weapon points. */
	aimOf(index: number): number {
		return this.aims[index] ?? 0;
	}

	clear(): void {
		this.shots = [];
	}

	/** Turns the turrets and fires whatever is ready. `muzzle` gives where a weapon is, from the middle of the ship. */
	fire(
		ship: ShipState,
		weapons: MountedWeapon[],
		firing: boolean,
		dt: number,
		rocks: AsteroidRenderer,
		muzzle: (at: MountedWeapon['at']) => [number, number]
	): void {
		for (const { index, mount, at, weapon } of weapons) {
			this.reload[index] = Math.max(0, (this.reload[index] ?? 0) - dt);
			const turret = mount === 'turret';
			if (!turret && !firing) continue;
			const [x, y] = muzzle(at);
			const from = { x: ship.x + x, y: ship.y + y };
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
			const stray = (Math.random() * 2 - 1) * weapon.spread;
			const angle = ship.angle + this.aims[index] + stray;
			this.shots.push({
				weapon,
				...from,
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
