import { motionOf } from '$lib/data/orbitalVelocity/orbits';
import type { ShipState, ShipStats, SystemObject } from '$lib/types/orbitalVelocity';
import { shortestTurn } from './flight';

/** How close to its destination a ship may stop, in pixels. */
const CLOSE_ENOUGH = 20;
/** How far off its heading a ship may be and still burn, in radians. */
const AIM = 0.2;
/** Share of the full brake that stopping is planned with, to leave some to spare. */
const BRAKES = 0.92;
/** Share of the full brake that has to be needed before it starts to slow down, so it doesn't stop short. */
const FIRM = 0.99;
/** How straight at its destination a ship has to be going to wait for that, as a cosine. */
const STRAIGHT = 0.995;
/** How far around rocks it steers, in pixels, and how many seconds ahead it looks for them. */
const ROCK_ROOM = 30;
const LOOK_AHEAD = 1.5;

export interface Obstacle {
	x: number;
	y: number;
	radius: number;
}

/** Finds the closest thing along a line: where it starts, its direction, its length and how wide it is to each side. */
export type FindObstacle = (
	x: number,
	y: number,
	dx: number,
	dy: number,
	length: number,
	room: number
) => Obstacle | null;

const headingOf = (x: number, y: number) => Math.atan2(x, -y);

/** How far off its heading a ship that's being led may be and still burn, in radians. */
const LEAD_AIM = Math.PI / 4;
/** Over 1, so a ship at full speed ends up facing the way it's led. */
const LEAD_SPEED = 1.5;

/** Turns a ship so it ends up moving toward a place, without stopping there. Returns whether to burn. */
export function lead(
	ship: ShipState,
	{ turnRate, maxSpeed }: ShipStats,
	to: { x: number; y: number },
	dt: number,
	/** For ships whose momentum follows their nose. */
	inertialess = false
): boolean {
	const [dx, dy] = [to.x - ship.x, to.y - ship.y];
	const distance = Math.hypot(dx, dy);
	if (distance < CLOSE_ENOUGH) return false;
	const want = (maxSpeed * LEAD_SPEED) / distance;
	const heading = inertialess
		? headingOf(dx, dy)
		: headingOf(dx * want - ship.vx, dy * want - ship.vy);
	const turn = shortestTurn(ship.angle, heading);
	ship.angle += Math.sign(turn) * Math.min(Math.abs(turn), turnRate * dt);
	return Math.abs(turn) < LEAD_AIM;
}

/** The way for a ship to go, as a direction: the one it wants, or past the closest rock in the way of that. */
export function steerClear(
	{ x, y }: { x: number; y: number },
	[ax, ay]: [number, number],
	distance: number,
	speed: number,
	length: number,
	inTheWay: FindObstacle
): [number, number] {
	const room = length / 2 + ROCK_ROOM;
	const ahead = Math.min(distance, 150 + speed * LOOK_AHEAD);
	const rock = inTheWay(x, y, ax, ay, ahead, room);
	if (!rock) return [ax, ay];
	const [rx, ry] = [rock.x - x, rock.y - y];
	const side = ax * ry - ay * rx > 0 ? 1 : -1;
	const past = rock.radius + room;
	const [px, py] = [rx + ay * side * past, ry - ax * side * past];
	const off = Math.hypot(px, py) || 1;
	return [px / off, py / off];
}

/**
 * Flies a ship to a place and stops there. It turns, burns, flips over and brakes, like a pilot would.
 * A ship with retro thrusters brakes with those instead, still facing the way it goes.
 */
export class Autopilot {
	private braking = false;
	private slowing = false;
	private burning = false;
	private aimed = false;

	/** `to` is a spot in the system, or an object to follow. */
	constructor(
		readonly to: { x: number; y: number } | SystemObject,
		/** Lands once it's there. */
		readonly land = false,
		/** How far from the middle of its destination it stops, in pixels. */
		private readonly room = 0,
		/** Where on the object to go instead of its middle, in pixels from there. */
		private readonly offset: { x: number; y: number } | null = null
	) {}

	get object(): SystemObject | null {
		return 'kind' in this.to ? this.to : null;
	}

	/** The spot it's headed for, or null when that's the middle of an object. */
	get spot(): { x: number; y: number } | null {
		const { to, offset } = this;
		if (offset) return { x: to.x + offset.x, y: to.y + offset.y };
		return this.object ? null : to;
	}

	/** Turns the ship and sets its engines. Returns whether it has arrived. */
	steer(
		ship: ShipState,
		stats: ShipStats,
		dt: number,
		inTheWay: FindObstacle,
		retros = false
	): boolean {
		const { object, offset } = this;
		const to = this.spot ?? this.to;
		const { acceleration, turnRate, maxSpeed } = stats;
		const still = object ? motionOf(object) : { vx: 0, vy: 0 };
		const [toX, toY] = [to.x - ship.x, to.y - ship.y];
		const all = Math.hypot(toX, toY);
		const share = this.room ? Math.max(0, all - this.room) / (all || 1) : 1;
		const [dx, dy] = [toX * share, toY * share];
		const [vx, vy] = [ship.vx - still.vx, ship.vy - still.vy];
		const distance = Math.hypot(dx, dy);
		const speed = Math.hypot(vx, vy);
		// As good as stopped, which is the least that two frames of braking take off.
		const slow = Math.max(5, acceleration * dt * 2);
		// A ship can be longer than the station it docks at, and still has to get within reach of it.
		const size = (!offset && object?.radius) || Infinity;
		const halfway = size < Infinity ? size / 2 : 0;
		const reach = Math.max(CLOSE_ENOUGH, Math.min(stats.length / 2, size), halfway);
		const onIt = this.room > 0 && this.room < size;
		const near = onIt ? Math.min(reach, Math.max(CLOSE_ENOUGH, size - this.room)) : reach;
		ship.thrust = false;
		ship.retro = false;

		if (distance < near && speed < slow) {
			ship.vx = still.vx;
			ship.vy = still.vy;
			return true;
		}

		const turnTo = (heading: number) => {
			const turn = shortestTurn(ship.angle, heading);
			ship.angle += Math.sign(turn) * Math.min(Math.abs(turn), turnRate * dt);
			return (this.aimed = Math.abs(turn) < (this.aimed ? AIM * 2 : AIM));
		};

		const flip = retros ? 0 : Math.abs(shortestTurn(ship.angle, headingOf(-vx, -vy))) / turnRate;
		const stopping = speed ** 2 / (2 * acceleration * BRAKES) + speed * flip;
		if (speed < slow) this.braking = this.slowing = false;
		else if (stopping >= distance) this.braking = true;
		if (this.braking && !this.slowing) {
			const needed = speed ** 2 / (2 * acceleration * FIRM);
			const straight = vx * dx + vy * dy >= STRAIGHT * speed * distance;
			this.slowing = needed >= distance || !straight;
		}
		if (this.braking && !this.slowing) {
			turnTo(retros ? headingOf(vx, vy) : headingOf(-vx, -vy));
			return false;
		}
		if (this.braking && retros) {
			turnTo(headingOf(vx, vy));
			const kept = Math.max(0, 1 - (acceleration * dt) / speed);
			ship.vx = still.vx + vx * kept;
			ship.vy = still.vy + vy * kept;
			ship.retro = true;
			return false;
		}
		if (this.braking) {
			ship.thrust = turnTo(headingOf(-vx, -vy));
			return false;
		}

		const [ax, ay] = steerClear(
			ship,
			[dx / distance, dy / distance],
			distance,
			speed,
			stats.length,
			inTheWay
		);
		// The fastest it can go and still have the time to flip over and stop.
		const half = retros ? 0 : Math.PI / turnRate;
		const most = acceleration * (Math.sqrt(half ** 2 + (2 * distance) / acceleration) - half);
		const want = Math.min(maxSpeed, most);
		const [bx, by] = [ax * want - vx, ay * want - vy];
		// Small errors are left until they add up, so the engines don't stutter.
		const off = Math.hypot(bx, by) / Math.max(want, 20);
		this.burning = off > (this.burning ? 0.04 : 0.15);
		if (this.burning) ship.thrust = turnTo(headingOf(bx, by));
		else turnTo(headingOf(ax, ay));
		return false;
	}
}
