import { isBlackHole, isSun, shiningRadius } from '$lib/data/orbitalVelocity/phenomena';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
import { reachWithCompanion } from '$lib/data/orbitalVelocity/planets';
import { bearingTo } from '$lib/data/orbitalVelocity/systems';
import type { ShipState, ShipStats, StarSystem } from '$lib/types/orbitalVelocity';
import { shortestTurn } from './flight';
import { distanceText } from './units';

/** Pixels per second that count as already stopped. */
const STILL = 2;
/** How fast the stars look like they're going by once the ship is charged, in pixels per second. */
const PULL = 2600;
const LAUNCH_SECONDS = 1.5;
const TUNNEL_SECONDS = 2.2;
const ARRIVE_SECONDS = 1.3;
const ENTER_SECONDS = 1.3;
/** Seconds to come out of a gateway, how far past its edge, and how fast a ship still is by then. */
const EXIT_SECONDS = 1.6;
const EXIT_DISTANCE = 130;
const EXIT_SPEED = 70;
/** How small ships get inside a gateway. */
const GATE_SCALE = 0.12;
/** Pixels a ship rushes over as it leaves, and again as it arrives. */
const RUN = 3600;
/** How far from the middle ships arrive at least, and how far outside their own jump distance. */
const ARRIVAL_DISTANCE = 1250;
const ARRIVAL_ROOM = 250;
/** The least room they have from a planet or star that's where they'd arrive. */
const ARRIVAL_CLEAR = 150;
/** Speed on arrival, as a share of the ship's top speed. */
const ARRIVAL_SPEED = 0.2;

export type JumpPhase =
	| 'reverse'
	| 'brake'
	| 'turn'
	| 'charge'
	| 'launch'
	| 'enter'
	| 'tunnel'
	| 'arrive'
	| 'done';

const BEFORE_LAUNCH: JumpPhase[] = ['reverse', 'brake', 'turn', 'charge'];

interface Place {
	x: number;
	y: number;
}

export interface JumpBlocker extends Place {
	/** How large the solid part is, which in a cloud is only its star, or 0 for a ship. */
	radius: number;
	/** How far from its middle ships can't jump. */
	reach: number;
	star: boolean;
}

/** How far the size of a planet or big ship, and the jump distance, count toward how far it blocks. */
const NEAR_BLOCKS = { radius: 1.2, jumpDistance: 0.3 };

/** What ships have to get clear of to jump: every star, and planets and the biggest ships up close. */
export function jumpBlockers(
	system: StarSystem | null,
	jumpDistance: number,
	ships: ShipState[] = []
): JumpBlocker[] {
	const near = (radius: number) =>
		radius * NEAR_BLOCKS.radius + jumpDistance * NEAR_BLOCKS.jumpDistance;
	const places = (system?.objects ?? []).flatMap((object) => {
		const { x, y } = object;
		const radius = shiningRadius(object);
		const star = isSun(object) || isBlackHole(object);
		if (!star && object.kind !== 'planet') return [];
		return [
			{ x, y, radius, star, reach: star ? Math.max(jumpDistance, near(radius)) : near(radius) }
		];
	});
	const heavy = ships
		.filter(({ shipClass }) => sizeClassOf(SHIPS[shipClass]).jump.blocksOthers)
		.map(({ x, y, shipClass }) => {
			const reach = near(SHIPS[shipClass].stats.length / 2);
			return { x, y, radius: 0, star: false, reach };
		});
	return [...places, ...heavy];
}

/** How much further out a ship has to go before it can jump. */
export function distanceToJumpRange(
	system: StarSystem | null,
	ship: Place,
	jumpDistance: number,
	ships?: ShipState[]
): number {
	const short = jumpBlockers(system, jumpDistance, ships).map(
		({ x, y, reach }) => reach - Math.hypot(ship.x - x, ship.y - y)
	);
	return Math.max(0, ...short);
}

/** The first place along a bearing that's clear of everything that blocks a jump, with some room to spare. */
export function clearPlace(
	system: StarSystem,
	from: Place,
	bearing: number,
	jumpDistance: number,
	room = 0,
	ships?: ShipState[]
): Place {
	const [dx, dy] = [Math.sin(bearing), -Math.cos(bearing)];
	const blocked = jumpBlockers(system, jumpDistance, ships)
		.map(({ x, y, reach }) => {
			const [left, up] = [x - from.x, y - from.y];
			const ahead = left * dx + up * dy;
			const beside = left * dy - up * dx;
			const half = Math.sqrt(Math.max(0, (reach + room) ** 2 - beside ** 2));
			return { start: ahead - half, end: ahead + half };
		})
		.toSorted((one, other) => one.start - other.start);
	let along = 0;
	for (const { start, end } of blocked) if (start <= along) along = Math.max(along, end);
	return { x: from.x + dx * along, y: from.y + dy * along };
}

interface GatePlace {
	x: number;
	y: number;
	radius: number;
}

export function jumpHint(
	from: StarSystem,
	to: StarSystem,
	ship: ShipState,
	jumpDistance: number,
	ships?: ShipState[]
): string {
	const distance = Math.ceil(distanceToJumpRange(from, ship, jumpDistance, ships));
	return distance
		? `Course set for ${to.name} · ${distanceText(distance)} to jump range`
		: `Ready to jump to ${to.name} (J)`;
}

export interface JumpOptions {
	jumpDistance: number;
	calm?: boolean;
	/** Leaves without stopping first, and drifts on while it turns and charges. */
	running?: boolean;
	straight?: boolean;
	/** Multiplies the seconds it takes to charge, and those in hyperspace. */
	time?: number;
	/** Minimum seconds from setting off to charging. Counts while steering and loading. */
	plotSeconds?: number;
	/** Minimum seconds inside the tunnel, even with a faster drive. */
	minimumTunnel?: number;
	/** Multiplies launch and arrival time to give the camera room to move. */
	transitionTime?: number;
	/** Whether the other system has loaded. The ship stops and turns, then waits for it before it charges. */
	ready?: () => boolean;
}

/**
 * Flies a ship from one system to another. It turns against its momentum unless it can brake without
 * that, stops, faces the other system and charges, which takes larger ships longer. Then it rushes
 * off into hyperspace, and comes out on the near side of the next system heading for its middle.
 */
export class Jump {
	phase: JumpPhase = 'reverse';
	/** 0 to 1. The ship leaves once it's full. */
	charge = 0;
	bearing: number;
	private elapsed = 0;
	private plotting = 0;
	private origin = { x: 0, y: 0 };
	private arrival: number;
	/** How far beside its usual spot it arrives, for ships that jump in together. */
	private beside = { x: 0, y: 0 };
	/** Where it goes in and comes out, when it goes through a gateway instead. */
	private gates: { entry: GatePlace; exit: GatePlace } | null = null;
	/** Leaves out the rushing movement, for people who prefer less motion. */
	readonly calm: boolean;
	private readonly time: number;
	private readonly plotSeconds: number;
	private readonly tunnelSeconds: number;
	private readonly launchSeconds: number;
	private readonly arrivalSeconds: number;
	private readonly straight: boolean;
	private readonly ready: () => boolean;
	/** The speed it still had as it left, as after a running start. */
	private drift = { x: 0, y: 0 };

	constructor(
		readonly from: StarSystem,
		readonly to: StarSystem,
		private ship: ShipState,
		{
			jumpDistance,
			calm = false,
			running = false,
			straight = false,
			time = 1,
			plotSeconds = 0,
			minimumTunnel = 0,
			transitionTime = 1,
			ready = () => true
		}: JumpOptions
	) {
		this.bearing = this.returns ? ship.angle : bearingTo(from, to);
		this.arrival = Math.max(ARRIVAL_DISTANCE, jumpDistance + ARRIVAL_ROOM);
		this.calm = calm;
		this.time = time;
		this.plotSeconds = plotSeconds;
		this.tunnelSeconds = Math.max(minimumTunnel, TUNNEL_SECONDS * time);
		this.launchSeconds = LAUNCH_SECONDS * transitionTime;
		this.arrivalSeconds = ARRIVE_SECONDS * transitionTime;
		this.straight = straight;
		this.ready = ready;
		if (running) this.phase = 'turn';
		else if (straight) this.phase = 'brake';
		Object.assign(ship, {
			thrust: false,
			boost: false,
			retro: false,
			enginesLit: false,
			jumping: true
		});
	}

	/** A trip through a gateway, which needs no charging and can be at any distance. */
	static through(
		from: StarSystem,
		to: StarSystem,
		ship: ShipState,
		{ entry, exit, calm }: { entry: GatePlace; exit: GatePlace; calm: boolean }
	): Jump {
		const jump = new Jump(from, to, ship, { jumpDistance: 0, calm });
		const [dx, dy] = [entry.x - ship.x, entry.y - ship.y];
		jump.bearing = Math.hypot(dx, dy) > 5 ? Math.atan2(dx, -dy) : ship.angle;
		jump.gates = { entry, exit };
		jump.origin = { x: ship.x, y: ship.y };
		jump.next('enter');
		return jump;
	}

	/** Whether it only goes out and back to the same spot, as when it's tried in the Sandbox. */
	get returns(): boolean {
		return this.from === this.to;
	}

	/** Whether it goes through a gateway. */
	get gated(): boolean {
		return !!this.gates;
	}

	/** How large the ship looks, as it disappears into a gateway and comes out of the other. */
	get scale(): number {
		if (this.phase === 'enter')
			return 1 - (1 - GATE_SCALE) * Math.min(1, this.elapsed / ENTER_SECONDS) ** 3;
		if (this.phase === 'arrive' && this.gates)
			return 1 - (1 - GATE_SCALE) * (1 - Math.min(1, this.elapsed / EXIT_SECONDS)) ** 2;
		return 1;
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

	get preparing(): boolean {
		return BEFORE_LAUNCH.includes(this.phase);
	}

	/** Once the ship has left, there's no turning back. */
	cancel(): boolean {
		if (!this.preparing) return false;
		Object.assign(this.ship, { jumping: false, thrust: false, retro: false, enginesLit: false });
		return true;
	}

	/** How much of the minimum plotting time has run, independently of loading. */
	get plotProgress(): number {
		return this.plotSeconds ? Math.min(1, this.plotting / this.plotSeconds) : 1;
	}

	/** Whether it is aligned and waiting on the course calculation or destination scene. */
	get waiting(): boolean {
		return this.phase === 'charge' && (this.plotProgress < 1 || !this.ready());
	}

	/** The speed that stretches the stars. They already start to while the ship is still charging. */
	get rush(): { x: number; y: number } {
		const { vx, vy } = this.ship;
		if (this.phase === 'arrive' && !this.gates) return { x: vx, y: vy };
		if (this.calm || (this.phase !== 'charge' && this.phase !== 'launch')) return { x: 0, y: 0 };
		const pull = PULL * this.charge ** 2;
		const speed = this.phase === 'charge' ? pull : Math.max(Math.hypot(vx, vy), pull);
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
			case 'enter':
				return `Going through to ${name}`;
			case 'launch':
			case 'tunnel':
				return `Jumping to ${name}`;
			default:
				return null;
		}
	}

	/** How far through the drive's launch the ship is, 0 to 1. */
	get launchProgress(): number {
		return this.phase === 'launch' ? Math.min(1, this.elapsed / this.launchSeconds) : 0;
	}

	/** How far hyperspace has opened up from the point ahead, and the hole it closes with, 0 to 1. */
	get opening(): { outer: number; inner: number } {
		const part = (from: number, to: number, length: number) =>
			Math.min(1, Math.max(0, (this.elapsed / length - from) / (to - from)));
		if (this.phase === 'launch')
			return { outer: part(0.3, 1, this.launchSeconds) ** 1.5, inner: 0 };
		if (this.phase === 'enter') return { outer: part(0.42, 1, ENTER_SECONDS) ** 1.5, inner: 0 };
		if (this.phase === 'tunnel') return { outer: 1, inner: 0 };
		if (this.phase === 'arrive')
			return { outer: 1, inner: part(0, 0.76, this.gated ? EXIT_SECONDS : this.arrivalSeconds) };
		return { outer: 0, inner: 0 };
	}

	/** Moves the ship on. */
	step(dt: number, stats: ShipStats): void {
		this.elapsed += dt;
		if (this.preparing) this.plotting += dt;
		const { ship } = this;
		if (this.phase === 'reverse') this.reverse(dt, stats);
		else if (this.phase === 'brake') this.brake(dt, stats);
		else if (this.phase === 'turn') {
			this.coast(dt);
			if (this.face(this.bearing, dt, stats)) this.next('charge');
		} else if (this.phase === 'charge') {
			this.coast(dt);
			if (!this.waiting) this.fill(Math.min(dt, this.plotting - this.plotSeconds));
		} else if (this.phase === 'launch') this.launch();
		else if (this.phase === 'enter') this.enter(dt, stats);
		else if (this.phase === 'tunnel' && this.elapsed >= this.tunnelSeconds) this.next('arrive');
		if (this.phase === 'arrive' && this.gates) this.leaveGate(this.gates.exit);
		else if (this.phase === 'arrive') this.arrive(stats);
		const braking = this.phase === 'brake';
		const leavingGate = this.phase === 'arrive' && this.gated;
		ship.thrust = (braking && !this.straight) || this.phase === 'enter' || leavingGate;
		ship.retro = braking && this.straight;
		ship.enginesLit = this.enginesLit;
	}

	private get enginesLit(): boolean {
		if (this.phase === 'charge') return !this.waiting;
		if (this.phase === 'launch' || this.phase === 'arrive') return !this.gated;
		return this.phase === 'tunnel';
	}

	/** Has it arrive further out if there's a planet or star in the way. */
	private keepClear(): void {
		const [dx, dy] = this.direction;
		const middle = this.to.objects.filter(({ x, y }) => !x && !y).map(reachWithCompanion);
		const least = Math.max(this.arrival, ...middle.map((reach) => reach + ARRIVAL_CLEAR));
		const usual = { x: -dx * least, y: -dy * least };
		const { x, y } = clearPlace(this.to, usual, Math.atan2(-dx, dy), 0, ARRIVAL_CLEAR);
		this.arrival = Math.hypot(x, y);
	}

	private next(phase: JumpPhase): void {
		this.phase = phase;
		this.elapsed = 0;
		if (phase === 'arrive' && !this.gates && !this.returns) this.keepClear();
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

	private coast(dt: number): void {
		this.ship.x += this.ship.vx * dt;
		this.ship.y += this.ship.vy * dt;
	}

	private fill(dt: number): void {
		const { chargeSeconds } = sizeClassOf(SHIPS[this.ship.shipClass]).jump;
		this.charge = Math.min(1, this.charge + dt / (chargeSeconds * this.time));
		if (this.charge < 1) return;
		const { x, y, vx, vy } = this.ship;
		this.origin = { x, y };
		this.drift = { x: vx, y: vy };
		this.next('launch');
	}

	private launch(): void {
		const t = this.launchProgress;
		const run = this.calm ? 0 : RUN;
		this.place(this.origin, run * t ** 4, ((run * 4) / this.launchSeconds) * t ** 3);
		this.ship.x += this.drift.x * this.elapsed;
		this.ship.y += this.drift.y * this.elapsed;
		this.ship.vx += this.drift.x;
		this.ship.vy += this.drift.y;
		if (t === 1) this.next('tunnel');
	}

	private enter(dt: number, stats: ShipStats): void {
		const t = Math.min(1, this.elapsed / ENTER_SECONDS);
		const { origin, gates, ship } = this;
		const { x, y } = gates!.entry;
		const eased = t * t * (3 - 2 * t);
		this.face(this.bearing, dt, stats);
		Object.assign(ship, {
			x: origin.x + (x - origin.x) * eased,
			y: origin.y + (y - origin.y) * eased,
			vx: 0,
			vy: 0
		});
		if (t === 1) this.next('tunnel');
	}

	private leaveGate(exit: GatePlace): void {
		const left = 1 - Math.min(1, this.elapsed / EXIT_SECONDS);
		const distance = exit.radius + EXIT_DISTANCE;
		const coast = EXIT_SPEED * EXIT_SECONDS;
		const rush = (distance - coast) * (1 - left ** 2);
		const speed = EXIT_SPEED + (2 * (distance - coast) * left) / EXIT_SECONDS;
		this.place(exit, coast * (1 - left) + rush, speed);
		if (left) return;
		this.ship.jumping = false;
		this.next('done');
	}

	private arrive({ maxSpeed }: Pick<ShipStats, 'maxSpeed'>): void {
		const left = 1 - Math.min(1, this.elapsed / this.arrivalSeconds);
		const run = this.calm ? 0 : RUN;
		const cruise = maxSpeed * ARRIVAL_SPEED;
		const [dx, dy] = this.direction;
		const end = this.returns
			? this.origin
			: { x: -dx * this.arrival + this.beside.x, y: -dy * this.arrival + this.beside.y };
		const behind = cruise * this.arrivalSeconds * left + run * left ** 4;
		this.place(end, -behind, cruise + ((run * 4) / this.arrivalSeconds) * left ** 3);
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
