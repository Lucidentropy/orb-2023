import { bearingTo } from '$lib/data/orbitalVelocity/systems';
import type { ShipState, ShipStats, StarSystem } from '$lib/types/orbitalVelocity';
import { shortestTurn } from './flight';

/** Pixels per second that count as already stopped. */
const STILL = 2;
const CHARGE_SECONDS = 1.4;
/** How fast the stars look like they're going by once the ship is charged, in pixels per second. */
const PULL = 2600;
const LAUNCH_SECONDS = 1.5;
const TUNNEL_SECONDS = 2.2;
const ARRIVE_SECONDS = 1.3;
/** Pixels a ship rushes over as it leaves, and again as it arrives. */
const RUN = 3600;
/** How far from the middle ships arrive at least, and how far outside their own jump distance. */
const ARRIVAL_DISTANCE = 1250;
const ARRIVAL_ROOM = 250;
/** Speed on arrival, as a share of the ship's top speed. */
const ARRIVAL_SPEED = 0.45;

export type JumpPhase =
	| 'reverse'
	| 'brake'
	| 'turn'
	| 'charge'
	| 'launch'
	| 'tunnel'
	| 'arrive'
	| 'done';

const BEFORE_LAUNCH: JumpPhase[] = ['reverse', 'brake', 'turn', 'charge'];
const THRUSTING: JumpPhase[] = ['brake', 'launch', 'tunnel', 'arrive'];

/** How much further out a ship has to go before it can jump. */
export function distanceToJumpRange(ship: ShipState, jumpDistance: number): number {
	return Math.max(0, jumpDistance - Math.hypot(ship.x, ship.y));
}

export function jumpHint(to: StarSystem, ship: ShipState, jumpDistance: number): string {
	const distance = Math.ceil(distanceToJumpRange(ship, jumpDistance));
	return distance
		? `Course set for ${to.name} · ${distance} to jump range`
		: `Ready to jump to ${to.name} (J)`;
}

/**
 * Flies a ship from one system to another. It turns against its momentum, brakes to a stop, faces
 * the other system and charges. Then it rushes off into hyperspace, and comes out on the near side of
 * the next system heading for its middle.
 */
export class Jump {
	phase: JumpPhase = 'reverse';
	/** 0 to 1. The ship leaves once it's full. */
	charge = 0;
	readonly bearing: number;
	private elapsed = 0;
	private origin = { x: 0, y: 0 };
	private arrival: number;
	/** How far beside its usual spot it arrives, for ships that jump in together. */
	private beside = { x: 0, y: 0 };
	/** Leaves out the rushing movement, for people who prefer less motion. */
	readonly calm: boolean;

	constructor(
		readonly from: StarSystem,
		readonly to: StarSystem,
		private ship: ShipState,
		{ jumpDistance, calm = false }: { jumpDistance: number; calm?: boolean }
	) {
		this.bearing = bearingTo(from, to);
		this.arrival = Math.max(ARRIVAL_DISTANCE, jumpDistance + ARRIVAL_ROOM);
		this.calm = calm;
		Object.assign(ship, { thrust: false, boost: false, jumping: true });
	}

	/** A jump that's just about to come out of hyperspace. */
	static arriving(
		from: StarSystem,
		to: StarSystem,
		ship: ShipState,
		jumpDistance: number,
		beside = { x: 0, y: 0 }
	): Jump {
		const jump = new Jump(from, to, ship, { jumpDistance });
		jump.beside = beside;
		jump.next('arrive');
		jump.arrive({ maxSpeed: 0 });
		return jump;
	}

	/** Once the ship has left, there's no turning back. */
	cancel(): boolean {
		if (!BEFORE_LAUNCH.includes(this.phase)) return false;
		Object.assign(this.ship, { jumping: false, thrust: false });
		return true;
	}

	/** The speed that stretches the stars. They already start to while the ship is still charging. */
	get rush(): { x: number; y: number } {
		const { vx, vy } = this.ship;
		if (this.phase === 'arrive') return { x: vx, y: vy };
		if (this.calm || (this.phase !== 'charge' && this.phase !== 'launch')) return { x: 0, y: 0 };
		const speed = Math.max(Math.hypot(vx, vy), PULL * this.charge ** 2);
		const [dx, dy] = this.direction;
		return { x: dx * speed, y: dy * speed };
	}

	get hint(): string | null {
		const { name } = this.to;
		switch (this.phase) {
			case 'reverse':
			case 'brake':
				return `Slowing down to jump to ${name}`;
			case 'turn':
				return `Turning toward ${name}`;
			case 'charge':
				return `Charging for ${name} · ${Math.floor(this.charge * 100)}%`;
			case 'launch':
			case 'tunnel':
				return `Jumping to ${name}`;
			default:
				return null;
		}
	}

	/** How far hyperspace has opened up from the point ahead, and the hole it closes with, 0 to 1. */
	get opening(): { outer: number; inner: number } {
		const part = (from: number, to: number, length: number) =>
			Math.min(1, Math.max(0, (this.elapsed / length - from) / (to - from)));
		if (this.phase === 'launch') return { outer: part(0.5, 1, LAUNCH_SECONDS) ** 1.6, inner: 0 };
		if (this.phase === 'tunnel') return { outer: 1, inner: 0 };
		if (this.phase === 'arrive') return { outer: 1, inner: part(0, 0.5, ARRIVE_SECONDS) };
		return { outer: 0, inner: 0 };
	}

	/** Moves the ship on. */
	step(dt: number, stats: ShipStats): void {
		this.elapsed += dt;
		const { ship } = this;
		if (this.phase === 'reverse') this.reverse(dt, stats);
		else if (this.phase === 'brake') this.brake(dt, stats);
		else if (this.phase === 'turn') {
			if (this.face(this.bearing, dt, stats)) this.next('charge');
		} else if (this.phase === 'charge') this.fill(dt);
		else if (this.phase === 'launch') this.launch();
		else if (this.phase === 'tunnel' && this.elapsed > TUNNEL_SECONDS) this.next('arrive');
		if (this.phase === 'arrive') this.arrive(stats);
		ship.thrust = THRUSTING.includes(this.phase);
	}

	private next(phase: JumpPhase): void {
		this.phase = phase;
		this.elapsed = 0;
	}

	private get direction(): [number, number] {
		return [Math.sin(this.bearing), -Math.cos(this.bearing)];
	}

	/** Turns toward a heading, and returns whether the ship is facing it. */
	private face(heading: number, dt: number, { turnRate }: ShipStats): boolean {
		const turn = shortestTurn(this.ship.angle, heading);
		this.ship.angle += Math.sign(turn) * Math.min(Math.abs(turn), turnRate * dt);
		return Math.abs(turn) <= turnRate * dt;
	}

	private reverse(dt: number, stats: ShipStats): void {
		const { ship } = this;
		ship.x += ship.vx * dt;
		ship.y += ship.vy * dt;
		if (Math.hypot(ship.vx, ship.vy) < STILL) this.next('brake');
		else if (this.face(Math.atan2(-ship.vx, ship.vy), dt, stats)) this.next('brake');
	}

	private brake(dt: number, { acceleration }: ShipStats): void {
		const { ship } = this;
		const speed = Math.hypot(ship.vx, ship.vy);
		const kept = speed < STILL ? 0 : Math.max(0, 1 - (acceleration * dt) / speed);
		ship.vx *= kept;
		ship.vy *= kept;
		ship.x += ship.vx * dt;
		ship.y += ship.vy * dt;
		if (!kept) this.next('turn');
	}

	private fill(dt: number): void {
		this.charge = Math.min(1, this.charge + dt / CHARGE_SECONDS);
		if (this.charge < 1) return;
		this.origin = { x: this.ship.x, y: this.ship.y };
		this.next('launch');
	}

	private launch(): void {
		const t = Math.min(1, this.elapsed / LAUNCH_SECONDS);
		const run = this.calm ? 0 : RUN;
		this.place(this.origin, run * t ** 4, ((run * 4) / LAUNCH_SECONDS) * t ** 3);
		if (t === 1) this.next('tunnel');
	}

	private arrive({ maxSpeed }: Pick<ShipStats, 'maxSpeed'>): void {
		const left = 1 - Math.min(1, this.elapsed / ARRIVE_SECONDS);
		const run = this.calm ? 0 : RUN;
		const cruise = maxSpeed * ARRIVAL_SPEED;
		const [dx, dy] = this.direction;
		const end = {
			x: -dx * this.arrival + this.beside.x,
			y: -dy * this.arrival + this.beside.y
		};
		const behind = cruise * ARRIVE_SECONDS * left + run * left ** 4;
		this.place(end, -behind, cruise + ((run * 4) / ARRIVE_SECONDS) * left ** 3);
		if (left) return;
		this.ship.jumping = false;
		this.next('done');
	}

	private place(from: { x: number; y: number }, along: number, speed: number): void {
		const [dx, dy] = this.direction;
		Object.assign(this.ship, {
			x: from.x + dx * along,
			y: from.y + dy * along,
			vx: dx * speed,
			vy: dy * speed,
			angle: this.bearing
		});
	}
}
