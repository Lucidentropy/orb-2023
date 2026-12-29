import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { bearingTo, exitsOf, findSystem, lanesOf } from '$lib/data/orbitalVelocity/systems';
import type { ShipState, ShipStats, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { steerClear, type FindObstacle } from './autopilot';
import { distanceTo, LANDING_REACH, shortestTurn } from './flight';
import { comeAround, keepPlace, layOut, placeAt } from './formation';

/** Seconds a ship can be out of sight before it's lost, and after a jump, as it can arrive later. */
const SIGHT = 1.5;
const ARRIVAL = 12;
/** How many places behind a ship are tried for one that nobody else is in. */
const PLACES = 8;
/** Ships closer together than this share of their lengths are in each other's place. */
const CROWDED = 0.4;
/** Below this share of its top speed, a jumping ship isn't one that's just arriving. */
const SETTLED = 0.1;
/** Above this many times its top speed, a jumping ship is on its way into hyperspace. */
const RUSHING = 1.5;
/** How far a ship can point from the way to a system and still be headed there, in radians. */
const AIM = 0.06;

/** Where a ship is leaving a system for. `gate` is what it flew into, if it isn't jumping. */
export interface WayOut {
	to: StarSystem;
	gate?: SystemObject;
}

/** Where a ship that's jumping out is going, by where it points or the gateway it's in. Null while that doesn't show. */
export function wayOutOf(system: StarSystem, ship: ShipState): WayOut | null {
	if (!ship.jumping) return null;
	const speed = Math.hypot(ship.vx, ship.vy);
	if (ship.enginesLit || speed > SHIPS[ship.shipClass].stats.maxSpeed * RUSHING) {
		const off = (to: StarSystem) => Math.abs(shortestTurn(ship.angle, bearingTo(system, to)));
		const [to] = lanesOf(system)
			.flatMap((id) => findSystem(id) ?? [])
			.toSorted((one, other) => off(one) - off(other));
		return to && off(to) < AIM ? { to } : null;
	}
	if (!ship.thrust || speed > 1) return null;
	const gate = system.objects.find((one) => one.gateway && distanceTo(one, ship) <= LANDING_REACH);
	const to = gate && findSystem(exitsOf(gate)[0]?.system);
	return to ? { to, gate } : null;
}

/** Keeps a ship in formation behind another one, and knows when that one is leaving the system. */
export class Follow {
	/** Set once the ship it follows is on its way out, until it has gone after it. */
	wayOut: WayOut | null = null;
	/** Whether the ship it follows is flying around here, rather than still on its way in. */
	here = false;
	private heading: number;
	private slot = 0;
	private burning = false;
	private unseen = 0;
	private patience = SIGHT;

	constructor(
		readonly id: string,
		readonly name: string,
		leader: ShipState
	) {
		this.heading = leader.angle;
	}

	/** Starts looking for the ship again, in the system it was followed to. */
	arrived(): void {
		this.wayOut = null;
		this.here = false;
		this.unseen = 0;
		this.patience = ARRIVAL;
	}

	/** Counts the time that the ship can't be seen. Returns whether it's lost. */
	lose(dt: number): boolean {
		this.unseen += dt;
		return this.unseen > this.patience;
	}

	/** Takes note of where the ship is and whether it's leaving. */
	watch(leader: ShipState, system: StarSystem): void {
		this.unseen = 0;
		const slow = SHIPS[leader.shipClass].stats.maxSpeed * SETTLED;
		if (!this.here && (!leader.jumping || Math.hypot(leader.vx, leader.vy) < slow)) {
			this.here = true;
			this.heading = leader.angle;
			this.patience = SIGHT;
		}
		this.wayOut = this.here ? wayOutOf(system, leader) : null;
	}

	/** Turns the ship and sets its engines to get to its place and stay there. `others` are the ships it makes room for. */
	steer(
		ship: ShipState,
		stats: ShipStats,
		leader: ShipState,
		others: ShipState[],
		dt: number,
		inTheWay: FindObstacle
	): void {
		if (!this.here) return;
		this.heading = comeAround(this.heading, leader, dt);
		const { x, y } = this.place(ship, stats.length, leader, others);
		const spot = this.around(ship, stats, { x, y, vx: leader.vx, vy: leader.vy }, inTheWay);
		const most = Math.max(stats.maxSpeed, Math.hypot(ship.vx, ship.vy));
		ship.thrust = this.burning;
		keepPlace(ship, stats, spot, this.heading, 1, dt);
		this.burning = ship.thrust;
		const over = Math.hypot(ship.vx, ship.vy) / most;
		if (over <= 1) return;
		ship.vx /= over;
		ship.vy /= over;
	}

	/** Its place, or the next one back if another ship is closer to that. */
	private place(ship: ShipState, length: number, leader: ShipState, others: ShipState[]) {
		const lengths = Array.from({ length: PLACES }, () => length);
		const spots = layOut('vee', SHIPS[leader.shipClass].stats.length, lengths).map((place) => {
			const { x, y } = placeAt(this.heading, place);
			return { x: leader.x + x, y: leader.y + y };
		});
		const free = ({ x, y }: { x: number; y: number }) => {
			const own = Math.hypot(x - ship.x, y - ship.y);
			return others.every((other) => {
				const away = Math.hypot(x - other.x, y - other.y);
				const room = (SHIPS[other.shipClass].stats.length + length) * CROWDED;
				return away > room || away > own;
			});
		};
		if (!free(spots[this.slot])) this.slot = Math.max(0, spots.findIndex(free));
		return spots[this.slot];
	}

	/** Moves where it heads for to one side while a rock is in the way. */
	private around(
		ship: ShipState,
		{ length }: ShipStats,
		spot: { x: number; y: number; vx: number; vy: number },
		inTheWay: FindObstacle
	) {
		const [dx, dy] = [spot.x - ship.x, spot.y - ship.y];
		const [wx, wy] = [dx + spot.vx, dy + spot.vy];
		const way = Math.hypot(wx, wy);
		if (way < 1) return spot;
		const speed = Math.hypot(ship.vx, ship.vy);
		const [ax, ay] = steerClear(ship, [wx / way, wy / way], way, speed, length, inTheWay);
		const [cos, sin] = [(ax * wx + ay * wy) / way, (wx * ay - wy * ax) / way];
		const turned = (x: number, y: number) => [x * cos - y * sin, x * sin + y * cos];
		const [x, y] = turned(dx, dy);
		const [vx, vy] = turned(spot.vx, spot.vy);
		return { x: ship.x + x, y: ship.y + y, vx, vy };
	}
}
