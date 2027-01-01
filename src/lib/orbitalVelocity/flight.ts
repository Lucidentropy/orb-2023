import { motionOf } from '$lib/data/orbitalVelocity/orbits';
import type { ShipState, ShipStats, SystemObject } from '$lib/types/orbitalVelocity';

/** How far past an object's edge a ship can still land, in pixels. */
export const LANDING_REACH = 40;
/** Pixels per second. */
const LANDING_SPEED = 100;

export type Approach = 'far' | 'fast' | 'ready';

/** Radians from one heading to another the short way round, negative for a left turn. */
export function shortestTurn(from: number, to: number): number {
	return ((((to - from) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
}

/** Pixels from a ship to an object's edge, 0 when over it. */
export function distanceTo(object: SystemObject, ship: ShipState): number {
	return Math.max(0, Math.hypot(object.x - ship.x, object.y - ship.y) - object.radius);
}

/**
 * Whether a ship is close enough to land, and slow enough next to an object that may be moving too.
 * `extra` is added to the reach, for big ships that send a shuttle down from farther out.
 */
export function approach(object: SystemObject, ship: ShipState, extra = 0): Approach {
	if (distanceTo(object, ship) > LANDING_REACH + extra) return 'far';
	const { vx, vy } = motionOf(object);
	return Math.hypot(ship.vx - vx, ship.vy - vy) > LANDING_SPEED ? 'fast' : 'ready';
}

/** The place on an object closest to a ship, at most `room` from the middle of it. */
export function landingSpot(
	object: SystemObject,
	ship: Pick<ShipState, 'x' | 'y'>,
	room: number
): { x: number; y: number } {
	const [dx, dy] = [ship.x - object.x, ship.y - object.y];
	const share = Math.min(1, room / (Math.hypot(dx, dy) || 1));
	return { x: object.x + dx * share, y: object.y + dy * share };
}

/** Share of a ship's acceleration that its inertia dampeners slow it by while the engines are off. */
export const INERTIA_DAMPENING = 0.25;

/** Slows a ship down, until it stops. Returns whether it was moving. */
export function brake(ship: ShipState, deceleration: number, dt: number): boolean {
	const speed = Math.hypot(ship.vx, ship.vy);
	if (!speed) return false;
	const kept = Math.max(0, 1 - (deceleration * dt) / speed);
	ship.vx *= kept;
	ship.vy *= kept;
	return true;
}

const POWERLESS = { drag: 0.7, settle: 10 };

export function coast(ship: ShipState, dt: number): void {
	brake(ship, Math.hypot(ship.vx, ship.vy) * POWERLESS.drag + POWERLESS.settle, dt);
	ship.x += ship.vx * dt;
	ship.y += ship.vy * dt;
}

/** Keeps a ship in its place beside another one, however that one drifts. `beside` is in pixels from its middle. */
export function driftWith(
	ship: ShipState,
	other: Pick<ShipState, 'x' | 'y' | 'vx' | 'vy'>,
	beside: { x: number; y: number },
	dt: number
): void {
	const { x, y, vx, vy } = other;
	Object.assign(ship, { x: x + beside.x + vx * dt, y: y + beside.y + vy * dt, vx, vy });
}

/** Stops a ship at the edge of the system, `radius` from its middle. It can still slide along it. */
export function keepInSystem(ship: Pick<ShipState, 'x' | 'y' | 'vx' | 'vy'>, radius: number): void {
	const distance = Math.hypot(ship.x, ship.y);
	if (distance <= radius) return;
	const [nx, ny] = [ship.x / distance, ship.y / distance];
	ship.x = nx * radius;
	ship.y = ny * radius;
	const outward = Math.max(0, ship.vx * nx + ship.vy * ny);
	ship.vx -= outward * nx;
	ship.vy -= outward * ny;
}

/** How many times faster than its ship an inertialess drive turns the way it moves. */
const MOMENTUM_TURN = 4;

/**
 * Turns a ship's momentum toward its nose, at the same speed. A ship that's going backwards, as after
 * bouncing off a rock, is slowed down first.
 */
export function alignMomentum(
	ship: ShipState,
	{ acceleration, turnRate }: Pick<ShipStats, 'acceleration' | 'turnRate'>,
	dt: number
): void {
	const speed = Math.hypot(ship.vx, ship.vy);
	if (!speed) return;
	const course = Math.atan2(ship.vx, -ship.vy);
	const off = shortestTurn(course, ship.angle);
	if (Math.abs(off) > Math.PI / 2) {
		brake(ship, acceleration, dt);
		return;
	}
	const heading = course + Math.sign(off) * Math.min(Math.abs(off), turnRate * MOMENTUM_TURN * dt);
	ship.vx = Math.sin(heading) * speed;
	ship.vy = -Math.cos(heading) * speed;
}

/** Moves a ship by its speed, and by its engines while they're on. `maxSpeed` only holds back its engines. */
export function fly(
	ship: ShipState,
	acceleration: number,
	maxSpeed: number,
	dt: number,
	reverse = false
): void {
	if (ship.thrust || reverse) {
		const most = Math.max(maxSpeed, Math.hypot(ship.vx, ship.vy));
		const push = acceleration * dt * (reverse ? -1 : 1);
		ship.vx += Math.sin(ship.angle) * push;
		ship.vy -= Math.cos(ship.angle) * push;
		const speed = Math.hypot(ship.vx, ship.vy);
		if (speed > most) {
			ship.vx *= most / speed;
			ship.vy *= most / speed;
		}
	}
	ship.x += ship.vx * dt;
	ship.y += ship.vy * dt;
}
