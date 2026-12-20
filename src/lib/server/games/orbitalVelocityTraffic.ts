import { motionOf, moveObjects } from '$lib/data/orbitalVelocity/orbits';
import { jumpDistanceOf } from '$lib/data/orbitalVelocity/outfits';
import { newShip } from '$lib/data/orbitalVelocity/pilotSave';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { bearingTo, findSystem } from '$lib/data/orbitalVelocity/systems';
import { DOCKED_SECONDS, TRADER_NAMES } from '$lib/data/orbitalVelocity/traffic';
import { Autopilot } from '$lib/orbitalVelocity/autopilot';
import { approach, fly } from '$lib/orbitalVelocity/flight';
import { Jump } from '$lib/orbitalVelocity/jump';
import type {
	ShipClass,
	ShipClassId,
	ShipState,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';

/** The longest step the autopilot flies well with, in seconds. */
const STEP = 1 / 60;
/** Seconds that have already gone by when the first player arrives, so that traders are on their way. */
const HEAD_START = 60;
/** Traders are in no hurry, and fly at this share of their ship's top speed. */
const CRUISE = 0.45;
/** Seconds a trader tries to dock before it gives up and leaves. */
const PATIENCE = 180;
/** How far past its jump distance a trader flies before it stops to jump, in pixels. */
const JUMP_ROOM = 150;
/** Ports moving faster than this share of a trader's speed are left alone, as it might never catch up. */
const CATCHABLE = 0.6;

/** What a trader is up to. Times are in ms. */
type Plan =
	| { kind: 'jump'; jump: Jump }
	| { kind: 'dock'; port: SystemObject; pilot: Autopilot; until: number }
	| { kind: 'wait'; port: SystemObject; until: number }
	| { kind: 'leave'; to: StarSystem; pilot: Autopilot };

export interface Trader {
	id: string;
	name: string;
	ship: ShipState;
	plan: Plan;
	/** When it last moved. */
	at: number;
}

const between = ([min, max]: [number, number]) => min + Math.random() * (max - min);
const pick = <T>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)];

let count = 0;

/** Flies a system's traders: each jumps in, docks somewhere for a while, and jumps out again. */
export class Traffic {
	traders: Trader[] = [];
	private nextAt: number;

	constructor(
		private system: StarSystem,
		now: number
	) {
		this.nextAt = now - HEAD_START * 1000;
		for (let left = HEAD_START; left > 0; left -= STEP * 3) {
			const then = now - left * 1000;
			moveObjects(system.objects, then);
			this.step(then, STEP * 3);
		}
		moveObjects(system.objects, now);
	}

	/** Moves every trader on by `dt` seconds. The system's objects have to be where they are at `now`. Returns whether anything changed. */
	step(now: number, dt: number): boolean {
		let changed = false;
		const { traffic } = this.system;
		if (traffic && now >= this.nextAt) {
			this.nextAt = now + between(traffic.every) * 1000;
			if (this.traders.length < traffic.most) changed = this.arrive(now);
		}
		const before = this.traders.length;
		this.traders = this.traders.filter((trader) => {
			const docked = trader.plan.kind === 'wait';
			const stays = this.move(trader, now, dt);
			if (docked && trader.plan.kind === 'wait') return stays;
			trader.at = now;
			changed = true;
			return stays;
		});
		return changed || this.traders.length !== before;
	}

	private get neighbors(): StarSystem[] {
		return this.system.links.flatMap((id) => findSystem(id) ?? []);
	}

	private pickClass(): ShipClass {
		const shares = this.system.traffic?.ships ?? {};
		const classes = Object.values(SHIPS).map((ship): [ShipClass, number] => [
			ship,
			shares[ship.id] ?? 1 / ship.tier
		]);
		let left = Math.random() * classes.reduce((sum, [, share]) => sum + share, 0);
		return (classes.find(([, share]) => (left -= share) < 0) ?? classes[0])[0];
	}

	/** Somewhere to dock: a station if the system has any, or else a planet. */
	private pickPort(shipClass: ShipClassId): SystemObject | undefined {
		const maxSpeed = SHIPS[shipClass].stats.maxSpeed * CRUISE;
		const ports = this.system.objects.filter((object) => {
			const { vx, vy } = motionOf(object);
			return object.landable && Math.hypot(vx, vy) < maxSpeed * CATCHABLE;
		});
		const stations = ports.filter(({ kind }) => kind === 'station');
		return pick(stations.length ? stations : ports);
	}

	private arrive(now: number): boolean {
		const from = pick(this.neighbors);
		const names = TRADER_NAMES.filter((name) => !this.traders.some((other) => other.name === name));
		if (!from) return false;
		const { id: shipClass } = this.pickClass();
		const ship: ShipState = {
			shipClass,
			x: 0,
			y: 0,
			vx: 0,
			vy: 0,
			angle: 0,
			thrust: false,
			boost: false,
			landed: null,
			jumping: true
		};
		const jump = Jump.arriving(from, this.system, ship, jumpDistanceOf(newShip(shipClass)));
		this.traders.push({
			id: `trader-${++count}`,
			name: pick(names) ?? SHIPS[shipClass].name,
			ship,
			plan: { kind: 'jump', jump },
			at: now
		});
		return true;
	}

	/** Moves one on, and returns false once it has left the system. */
	private move(trader: Trader, now: number, dt: number): boolean {
		for (let left = dt; left > 0; left -= STEP)
			if (!this.advance(trader, now, Math.min(left, STEP))) return false;
		return true;
	}

	private advance(trader: Trader, now: number, dt: number): boolean {
		const { ship, plan } = trader;
		const { stats: full } = SHIPS[ship.shipClass];
		const stats = { ...full, maxSpeed: full.maxSpeed * CRUISE };
		if (plan.kind === 'jump') {
			plan.jump.step(dt, full);
			if (plan.jump.phase === 'tunnel') return false;
			if (plan.jump.phase === 'done') this.settle(trader, now);
			return true;
		}
		if (plan.kind === 'wait') {
			if (now < plan.until) return true;
			const { x, y } = plan.port;
			const { vx, vy } = motionOf(plan.port);
			Object.assign(ship, { x, y, vx, vy, landed: null });
			return this.leave(trader);
		}

		const arrived = plan.pilot.steer(ship, stats, dt, () => null);
		fly(ship, stats.acceleration, stats.maxSpeed, dt);
		if (plan.kind === 'leave') {
			if (!arrived) return true;
			const jump = new Jump(this.system, plan.to, ship, {
				jumpDistance: jumpDistanceOf(newShip(ship.shipClass))
			});
			trader.plan = { kind: 'jump', jump };
			return true;
		}
		if (approach(plan.port, ship) === 'ready') {
			Object.assign(ship, { vx: 0, vy: 0, thrust: false, landed: plan.port.id });
			const until = now + between(DOCKED_SECONDS) * 1000;
			trader.plan = { kind: 'wait', port: plan.port, until };
		} else if (now > plan.until) return this.leave(trader);
		return true;
	}

	private settle(trader: Trader, now: number): void {
		const port = this.pickPort(trader.ship.shipClass);
		if (!port) this.leave(trader);
		else
			trader.plan = {
				kind: 'dock',
				port,
				pilot: new Autopilot(port, true),
				until: now + PATIENCE * 1000
			};
	}

	/** Heads out to where it can jump from. Returns false if there's nowhere to go. */
	private leave(trader: Trader): boolean {
		const to = pick(this.neighbors);
		if (!to) return false;
		const distance = jumpDistanceOf(newShip(trader.ship.shipClass)) + JUMP_ROOM;
		const bearing = bearingTo(this.system, to);
		const place = { x: Math.sin(bearing) * distance, y: -Math.cos(bearing) * distance };
		trader.plan = { kind: 'leave', to, pilot: new Autopilot(place) };
		return true;
	}
}
