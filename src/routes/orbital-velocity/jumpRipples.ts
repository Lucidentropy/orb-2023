import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
import type { ShipClassId, ShipState } from '$lib/types/orbitalVelocity';

/** A dip in space with a wide, uneven swell around it. */
export interface Ripple {
	x: number;
	y: number;
	radius: number;
	bend: number;
	shine: number;
	shows: number;
}

interface Wave {
	x: number;
	y: number;
	reach: number;
	strength: number;
	life: number;
	age: number;
}

interface Charging {
	seconds: number;
	due: number;
	/** Where its ripples come from, which is also where it leaves its last one. */
	spot: { x: number; y: number } | null;
}

const AHEAD = { every: 0.8, life: 1.5 };
const RUSHING = 1.2;
const BEND = 0.13;
const SHINE = 0.6;

const jumpOf = (shipClass: ShipClassId) => sizeClassOf(SHIPS[shipClass]).jump;
const reachOf = (length: number) => 140 + length * 1.9;

export class JumpRipples {
	private waves: Wave[] = [];
	private charging = new Map<string, Charging>();
	/** Ships that have rushed off or in, which slow down with their engines lit as they arrive. */
	private rushed = new Set<string>();

	follow(id: string, ship: ShipState, dt: number, charge?: number): void {
		const { length, maxSpeed } = SHIPS[ship.shipClass].stats;
		if (!ship.jumping) {
			this.charging.delete(id);
			this.rushed.delete(id);
			return;
		}
		if (Math.hypot(ship.vx, ship.vy) > maxSpeed * RUSHING) this.rushed.add(id);
		if (!ship.enginesLit || this.rushed.has(id)) return;
		const known = this.charging.get(id) ?? { seconds: 0, due: 0, spot: null };
		this.charging.set(id, known);
		known.seconds += dt;
		known.due -= dt;
		const jump = jumpOf(ship.shipClass);
		if (!jump.ripplesAhead || known.due > 0) return;
		known.due = AHEAD.every;
		const full = charge ?? Math.min(1, known.seconds / jump.chargeSeconds);
		const out = length * 0.62;
		known.spot = {
			x: ship.x + Math.sin(ship.angle) * out,
			y: ship.y - Math.cos(ship.angle) * out
		};
		this.waves.push({
			...known.spot,
			reach: reachOf(length) * (0.4 + 0.3 * full),
			strength: 0.5 + 0.4 * full,
			life: AHEAD.life,
			age: 0
		});
	}

	left(id: string, ship: ShipState): void {
		const known = this.charging.get(id);
		if (!known) return;
		this.charging.delete(id);
		const { x, y } = known.spot ?? ship;
		this.leave(x, y, ship.shipClass);
	}

	leave(x: number, y: number, shipClass: ShipClassId): void {
		const { length } = SHIPS[shipClass].stats;
		this.waves.push({
			x,
			y,
			reach: reachOf(length),
			strength: 1,
			life: 1 + length / 800,
			age: 0
		});
	}

	step(dt: number): void {
		for (const wave of this.waves) wave.age += dt;
		this.waves = this.waves.filter(({ age, life }) => age < life);
	}

	clear(): void {
		this.waves = [];
		this.charging.clear();
		this.rushed.clear();
	}

	get shown(): Ripple[] {
		return this.waves.map(({ x, y, reach, strength, life, age }) => {
			const t = age / life;
			const shows = strength * (1 - t) ** 1.2 * Math.min(1, t * 6);
			const radius = reach * (1 - (1 - t) ** 2);
			return { x, y, radius, bend: reach * BEND, shine: SHINE, shows };
		});
	}
}
