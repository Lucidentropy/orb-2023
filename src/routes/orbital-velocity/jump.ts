import { JUMP_DISTANCE } from '$lib/data/orbitalVelocity/space';
import { bearingTo } from '$lib/data/orbitalVelocity/systems';
import type { ShipState, ShipStats, StarSystem } from '$lib/types/orbitalVelocity';
import { shortestTurn } from './shipPlayback';

/** Pixels per second that count as already stopped. */
const STILL = 2;
/** Charging takes at least this long, and otherwise as long as the next system takes to load. */
const CHARGE_SECONDS = 1.4;
/** Leaves anyway after this long. Whatever is still missing fades in over there. */
const MAX_CHARGE_SECONDS = 30;
const LAUNCH_SECONDS = 1.5;
const TUNNEL_SECONDS = 2.2;
const ARRIVE_SECONDS = 1.3;
/** Pixels a ship rushes over as it leaves, and again as it arrives. */
const RUN = 3600;
/** How far from the middle ships arrive, far enough out to jump again. */
const ARRIVAL_DISTANCE = 1250;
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

export function distanceToJumpRange(ship: ShipState): number {
	return Math.max(0, JUMP_DISTANCE - Math.hypot(ship.x, ship.y));
}

export function jumpHint(to: StarSystem, ship: ShipState): string {
	const distance = Math.ceil(distanceToJumpRange(ship));
	return distance
		? `Course set for ${to.name} · ${distance} to jump range`
		: `Ready to jump to ${to.name} (J)`;
}

/**
 * Flies a ship from one system to another. It turns against its momentum, brakes to a stop, faces
 * the other system and charges until that one has loaded. Then it rushes off into hyperspace, and
 * comes out on the near side of the next system heading for its middle.
 */
export class Jump {
	phase: JumpPhase = 'reverse';
	/** 0 to 1. The ship leaves once it's full. */
	charge = 0;
	readonly bearing: number;
	private elapsed = 0;
	private origin = { x: 0, y: 0 };

	/** `calm` leaves out the rushing movement, for people who prefer less motion. */
	constructor(
		readonly from: StarSystem,
		readonly to: StarSystem,
		private ship: ShipState,
		readonly calm: boolean
	) {
		this.bearing = bearingTo(from, to);
		Object.assign(ship, { thrust: false, jumping: true });
	}

	/** Once the ship has left, there's no turning back. */
	cancel(): boolean {
		if (!BEFORE_LAUNCH.includes(this.phase)) return false;
		Object.assign(this.ship, { jumping: false, thrust: false });
		return true;
	}

	/** Whether the ship is going fast enough for the stars to stretch. */
	get rushing(): boolean {
		return this.phase === 'launch' || this.phase === 'arrive';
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

	/** Moves the ship on. `loaded` is how much of the next system is ready to show, 0 to 1. */
	step(dt: number, stats: ShipStats, loaded: number): void {
		this.elapsed += dt;
		const { ship } = this;
		if (this.phase === 'reverse') this.reverse(dt, stats);
		else if (this.phase === 'brake') this.brake(dt, stats);
		else if (this.phase === 'turn') {
			if (this.face(this.bearing, dt, stats)) this.next('charge');
		} else if (this.phase === 'charge') this.fill(dt, loaded);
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

	private fill(dt: number, loaded: number): void {
		const limit = this.elapsed > MAX_CHARGE_SECONDS ? 1 : loaded;
		// Loading goes in jumps, so this eases after it instead of jumping too.
		const pace = Math.min(1 / CHARGE_SECONDS, Math.max(0.15, (limit - this.charge) * 4));
		this.charge = Math.max(this.charge, Math.min(limit, this.charge + pace * dt));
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

	private arrive({ maxSpeed }: ShipStats): void {
		const left = 1 - Math.min(1, this.elapsed / ARRIVE_SECONDS);
		const run = this.calm ? 0 : RUN;
		const cruise = maxSpeed * ARRIVAL_SPEED;
		const [dx, dy] = this.direction;
		const end = { x: -dx * ARRIVAL_DISTANCE, y: -dy * ARRIVAL_DISTANCE };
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
