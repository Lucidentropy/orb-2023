import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type { ShipClassId, ShipState, WeaponEffect } from '$lib/types/orbitalVelocity';

/**
 * How a tractor beam pulls ships: how many times its own ship's mass it can move, how fast it brings
 * one in, how that eases off close by, and the least a hit changes a ship's speed, in pixels and seconds.
 */
export const TRACTOR = { heaviest: 2, speed: 170, eases: 1.1, least: 11 };

/** Whether a ship weighs too much for another to pull in. */
export const tooHeavy = (own: number, other: number) => other > own * TRACTOR.heaviest;

/**
 * How a ship nobody is playing holds one that's under its own power: the share of that ship's
 * acceleration it pulls with, how much it slows it, and for how many seconds before it has to rest.
 * It loses its grip once the beam has been off for `lingers` seconds.
 */
export const HOLD = {
	pull: 0.35,
	slow: { kind: 'slow', seconds: 0.2, strength: 0.3 } satisfies WeaponEffect,
	lasts: 4,
	rests: 3,
	lingers: 0.4
};

/** Whether a ship can hold on to another one, which has to be shorter and not too heavy. */
export function canHold(own: ShipClassId, other: ShipClassId): boolean {
	const [holder, held] = [SHIPS[own], SHIPS[other]];
	return held.stats.length < holder.stats.length && !tooHeavy(holder.specs.mass, held.specs.mass);
}

/** Pulls a ship toward the one that holds it, for a moment. Its engines can still get it away. */
export function holdBack(ship: ShipState, to: ShipState, dt: number): void {
	const [own, other] = [SHIPS[to.shipClass], SHIPS[ship.shipClass]];
	const [dx, dy] = [to.x - ship.x, to.y - ship.y];
	const far = Math.hypot(dx, dy) || 1;
	if (far < (own.stats.length + other.stats.length) * 0.5) return;
	const closing = ((ship.vx - to.vx) * dx + (ship.vy - to.vy) * dy) / far;
	const pull = Math.min(other.stats.acceleration * HOLD.pull * dt, TRACTOR.speed - closing);
	if (pull <= 0) return;
	ship.vx += (dx / far) * pull;
	ship.vy += (dy / far) * pull;
}

/** Who has hold of a ship. Only one at a time can, and after it lets go nobody can for a while. */
export class Grip {
	private by: string | null = null;
	private since = 0;
	private felt = 0;
	private freeUntil = -Infinity;

	/** Takes one hit of a beam, at `now` in seconds. */
	take(by: string, now: number): void {
		if (!this.holder(now) && now >= this.freeUntil) [this.by, this.since] = [by, now];
		if (this.by === by) this.felt = now;
	}

	holder(now: number): string | null {
		if (this.by && (now - this.since >= HOLD.lasts || now - this.felt > HOLD.lingers)) {
			this.by = null;
			this.freeUntil = now + HOLD.rests;
		}
		return this.by;
	}
}

/** Pulls a ship toward another with one hit of a beam this strong, until it's alongside and keeps up with it. */
export function reelIn(ship: ShipState, to: ShipState, strength: number): void {
	const [own, other] = [SHIPS[to.shipClass], SHIPS[ship.shipClass]];
	if (tooHeavy(own.specs.mass, other.specs.mass)) return;
	const lengths = own.stats.length + other.stats.length;
	const alongside = lengths * 0.35 + Math.min(40, lengths * 0.1);
	const [dx, dy] = [to.x - ship.x, to.y - ship.y];
	const far = Math.hypot(dx, dy) || 1;
	const speed = Math.min(TRACTOR.speed, Math.max(0, far - alongside) * TRACTOR.eases);
	const vx = to.vx + (dx / far) * speed - ship.vx;
	const vy = to.vy + (dy / far) * speed - ship.vy;
	const most = Math.max(TRACTOR.least, strength / Math.max(1, other.specs.mass));
	const share = Math.min(1, most / (Math.hypot(vx, vy) || 1));
	ship.vx += vx * share;
	ship.vy += vy * share;
}
