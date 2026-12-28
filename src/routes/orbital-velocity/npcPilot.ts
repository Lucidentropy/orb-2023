import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { flownStats, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { SYSTEM_RADIUS } from '$lib/data/orbitalVelocity/space';
import { rangeOf } from '$lib/data/orbitalVelocity/weapons';
import { fly, keepInSystem, shortestTurn } from '$lib/orbitalVelocity/flight';
import { keepPlace } from '$lib/orbitalVelocity/formation';
import type { ShipClass, ShipState, ShipStats } from '$lib/types/orbitalVelocity';
import { useOf } from './npcWeapons';

/**
 * How a ship goes about a fight. Fighters make passes and break away, drones swarm in and out from
 * every side, gunships hold the range their guns like, turret ships circle, ships with only
 * launchers keep their distance, small ships with a tractor beam hang on at the end of it, bounty
 * hunters stay behind their target, and the rest run.
 */
export type Tactic =
	| 'dogfight'
	| 'swarm'
	| 'joust'
	| 'circle'
	| 'standoff'
	| 'tether'
	| 'stalk'
	| 'run';

/** What a ship has to fight with. Ranges are in pixels, 0 where it has none of that kind. */
export interface Armament {
	guns: number;
	turrets: number;
	launchers: number;
	gunRange: number;
	turretRange: number;
	launcherRange: number;
	/** Tractor beams, which are counted with its guns and turrets too, and how far they reach. */
	tractors: number;
	tractorRange: number;
	/** The farthest any of its weapons can do something to a ship. */
	reach: number;
}

const ATTACKS = new Set(['beam', 'rapid', 'heavy', 'scatter', 'ion', 'push', 'tractor']);
const LAUNCHES = new Set(['rocket', 'missile', 'torpedo', 'bomb']);

const median = (all: number[]) => [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)] ?? 0;

export function armamentOf(weapons: MountedWeapon[]): Armament {
	const guns: number[] = [];
	const turrets: number[] = [];
	const launchers: number[] = [];
	const tractors: number[] = [];
	for (const { mount, weapon } of weapons) {
		const use = useOf(weapon);
		const range = rangeOf(weapon);
		if (use === 'tractor') tractors.push(range);
		if (LAUNCHES.has(use)) launchers.push(range);
		else if (ATTACKS.has(use)) (mount === 'gun' ? guns : turrets).push(range);
	}
	return {
		guns: guns.length,
		turrets: turrets.length,
		launchers: launchers.length,
		gunRange: median(guns),
		turretRange: median(turrets),
		launcherRange: median(launchers),
		tractors: tractors.length,
		tractorRange: median(tractors),
		reach: Math.max(400, ...guns, ...turrets, ...launchers)
	};
}

/** Ships shorter than this fly at a target like fighters do, and drones shorter than `DRONE_LENGTH`. */
const FIGHTER_LENGTH = 100;
/** Ships shorter than this with a tractor beam hold a target with it rather than make passes. */
const TETHER_LENGTH = 160;
/** How far along its tractor beam a ship that's holding on keeps its target. */
const TETHER_AT = 0.6;
const DRONE_LENGTH = 25;
/** The most of a target's length that adds to how far from its edge a ship ends a pass, in pixels. */
const PASS_ROOM = 100;
/** Ships from this length up, with places for this many turrets to a gun, don't turn to aim the guns. */
const BROADSIDE_LENGTH = 300;
const TURRETS_PER_GUN = 3;

/** How far around its target a ship that wants to get behind it aims at a time, in radians. */
const STALK_STEP = 0.9;
/** Ships that turn faster than this can't be kept from behind, so it goes straight at them. In radians a second. */
const STALKS_UNDER = 0.8;

const firesBroadside = ({ stats, specs }: ShipClass) =>
	stats.length >= BROADSIDE_LENGTH && specs.turrets >= specs.guns * TURRETS_PER_GUN;

export function tacticFor(ship: ShipClass, armament: Armament, runs: boolean): Tactic {
	const { stats } = ship;
	const { guns, turrets, launchers } = armament;
	if (runs || !(guns + turrets + launchers)) return 'run';
	if (!guns && !turrets) return 'standoff';
	if (armament.tractors && stats.length < TETHER_LENGTH) return 'tether';
	if (stats.length < DRONE_LENGTH && guns) return 'swarm';
	if (stats.length < FIGHTER_LENGTH && guns >= turrets) return 'dogfight';
	return turrets > guns || (turrets && firesBroadside(ship)) ? 'circle' : 'joust';
}

/** Something to fly at or away from. */
export interface Quarry {
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** Which way it points, for whoever wants to be behind it. */
	angle?: number;
	/** How fast it can turn, in radians a second. */
	turnRate?: number;
	/** Its length, in pixels. */
	size: number;
	sight?: number;
}

const headingOf = (x: number, y: number) => Math.atan2(x, -y);
/** How far off its heading a ship may be and still burn, in radians. */
const BURN_AIM = 0.4;
/** How far from the edge of the system a ship that's backing off starts to turn back in, in pixels. */
const EDGE_ROOM = 1500;

/** Turns a ship toward a heading as fast as it can. Returns how far off it still is. */
function turnTo(ship: ShipState, heading: number, { turnRate }: ShipStats, dt: number): number {
	const turn = shortestTurn(ship.angle, heading);
	ship.angle += Math.sign(turn) * Math.min(Math.abs(turn), turnRate * dt);
	return Math.abs(shortestTurn(ship.angle, heading));
}

/** Flies one ship that has left its route to fight, run away, or get back to where it was. */
export class NpcPilot {
	private phase: 'attack' | 'break' = 'attack';
	private left = 0;
	private side = Math.random() < 0.5 ? -1 : 1;
	private burning = false;
	private readonly seed = Math.random() * 100;
	stats: ShipStats;
	private readonly whole: ShipStats;
	/** How far from the middle of the system it can go. */
	systemRadius = SYSTEM_RADIUS;

	constructor(
		shipClass: ShipState['shipClass'],
		readonly tactic: Tactic,
		private readonly armament: Armament,
		/** Multiplies how quickly it speeds up and turns. */
		skill = 1
	) {
		const stats = flownStats(SHIPS[shipClass], SHIPS[shipClass].stats);
		this.stats = this.whole = {
			...stats,
			acceleration: stats.acceleration * skill,
			turnRate: stats.turnRate * skill
		};
	}

	/** Flies with damaged engines and steering, at these shares of the ship's thrust, top speed and turning. */
	cripple(drive: number, turn: number): void {
		const { acceleration, maxSpeed, turnRate } = this.whole;
		if (this.stats.acceleration === acceleration * drive && this.stats.turnRate === turnRate * turn)
			return;
		this.stats = {
			...this.whole,
			acceleration: acceleration * drive,
			maxSpeed: maxSpeed * drive,
			turnRate: turnRate * turn
		};
	}

	/** The range it fights at, from the edge of what it's after. */
	private range(quarry: Quarry): number {
		const { gunRange, turretRange, launcherRange, tractorRange } = this.armament;
		const want =
			this.tactic === 'tether'
				? tractorRange * TETHER_AT
				: this.tactic === 'circle'
					? turretRange * 0.6
					: this.tactic === 'standoff'
						? launcherRange * 0.6
						: gunRange * 0.5;
		return Math.max(want * (quarry.sight ?? 1), this.stats.length / 2 + 60);
	}

	/**
	 * The fastest it should close a gap and still have time to turn around and stop, as the
	 * autopilot plans it, with some to spare.
	 */
	private pace(gap: number): number {
		const { acceleration, turnRate, maxSpeed } = this.stats;
		const flip = Math.PI / turnRate;
		const most = acceleration * (Math.sqrt(flip ** 2 + (2 * Math.abs(gap)) / acceleration) - flip);
		return Math.min(maxSpeed, most * 0.7);
	}

	/**
	 * Burns to change its speed toward `vx`, `vy`. While that's close enough it faces `face`, or the
	 * way it's going.
	 */
	private seek(
		ship: ShipState,
		vx: number,
		vy: number,
		face: number | null,
		dt: number,
		/** How far off that speed it may be before it burns, and once it does, as shares of its top speed. */
		[start, stop] = [0.18, 0.06]
	): void {
		const { maxSpeed } = this.stats;
		const want = Math.hypot(vx, vy);
		if (want > maxSpeed) [vx, vy] = [(vx / want) * maxSpeed, (vy / want) * maxSpeed];
		const [bx, by] = [vx - ship.vx, vy - ship.vy];
		const off = Math.hypot(bx, by) / Math.max(maxSpeed, 50);
		this.burning = off > (this.burning ? stop : start);
		if (this.burning) ship.thrust = turnTo(ship, headingOf(bx, by), this.stats, dt) < BURN_AIM;
		else {
			ship.thrust = false;
			turnTo(ship, face ?? headingOf(vx, vy), this.stats, dt);
		}
	}

	/** Turns a speed that would take the ship out of the system along the edge and back in, more the closer it is. */
	private inward(ship: ShipState, vx: number, vy: number): [number, number] {
		const out = Math.hypot(ship.x, ship.y);
		const near = Math.min(1, (out - this.systemRadius + EDGE_ROOM) / EDGE_ROOM);
		const [nx, ny] = [ship.x / (out || 1), ship.y / (out || 1)];
		const outward = vx * nx + vy * ny;
		if (near <= 0 || outward <= 0) return [vx, vy];
		const speed = Math.hypot(vx, vy);
		const across = vy * nx - vx * ny;
		const side = Math.abs(across) > speed * 0.1 ? Math.sign(across) : this.side;
		const radial = outward * (1 - near * 1.5);
		const along = side * Math.sqrt(Math.max(0, speed ** 2 - radial ** 2));
		return [nx * radial - ny * along, ny * radial + nx * along];
	}

	/** The heading that points a ship a little ahead of a target. */
	aimAt(ship: ShipState, quarry: Quarry): number {
		const [dx, dy] = [quarry.x - ship.x, quarry.y - ship.y];
		const lead = Math.min(1.5, Math.hypot(dx, dy) / 900);
		return headingOf(dx + (quarry.vx - ship.vx) * lead, dy + (quarry.vy - ship.vy) * lead);
	}

	/** Goes after a target the way its tactic says, aiming a little ahead of it. */
	fight(ship: ShipState, quarry: Quarry, dt: number, time: number): void {
		const [dx, dy] = [quarry.x - ship.x, quarry.y - ship.y];
		const distance = Math.hypot(dx, dy) || 1;
		const edge = distance - quarry.size / 2;
		const [ux, uy] = [dx / distance, dy / distance];
		const aim = this.aimAt(ship, quarry);
		if (this.tactic === 'run') return this.flee(ship, quarry, dt, time);
		if (this.tactic === 'dogfight' || this.tactic === 'swarm')
			return this.dogfight(ship, quarry, edge, ux, uy, aim, dt);
		if (this.tactic === 'stalk' && (quarry.turnRate ?? 0) < STALKS_UNDER)
			return this.stalk(ship, quarry, aim, dt);
		const gap = edge - this.range(quarry);
		const closing = Math.sign(gap) * this.pace(gap) * (gap < 0 ? 0.6 : 1);
		let [vx, vy] = [quarry.vx + ux * closing, quarry.vy + uy * closing];
		if (this.tactic === 'circle') {
			// Slow turners circle slowly, or they swing far out on every lap.
			const around = Math.min(this.stats.maxSpeed * 0.5, this.pace(edge) * 0.4) * this.side;
			[vx, vy] = [vx - uy * around, vy + ux * around];
		}
		if (this.tactic === 'tether') {
			// Drifts from side to side at the end of its beam, so it's no easy mark while it holds on.
			const sway = Math.sin(time * 0.9 + this.seed) * this.stats.maxSpeed * 0.3;
			[vx, vy] = [vx - uy * sway, vy + ux * sway];
		}
		if (gap < 0) [vx, vy] = this.inward(ship, vx, vy);
		const broadside =
			this.tactic === 'circle' && (!this.armament.guns || firesBroadside(SHIPS[ship.shipClass]));
		this.seek(ship, vx, vy, broadside ? null : aim, dt);
	}

	/** Swings around to right behind a target, matches its speed and keeps its guns on it from there. */
	private stalk(ship: ShipState, quarry: Quarry, aim: number, dt: number): void {
		const { angle = headingOf(quarry.vx, quarry.vy), size } = quarry;
		const from = headingOf(ship.x - quarry.x, ship.y - quarry.y);
		const off = shortestTurn(from, angle + Math.PI);
		const way = from + Math.sign(off) * Math.min(Math.abs(off), STALK_STEP);
		const out = this.range(quarry) + size / 2;
		const [dx, dy] = [
			quarry.x + Math.sin(way) * out - ship.x,
			quarry.y - Math.cos(way) * out - ship.y
		];
		const far = Math.hypot(dx, dy) || 1;
		const pace = this.pace(far);
		const [vx, vy] = [quarry.vx + (dx / far) * pace, quarry.vy + (dy / far) * pace];
		this.seek(ship, vx, vy, aim, dt, [0.45, 0.1]);
	}

	/**
	 * Makes a pass with its guns, turns hard to one side as it goes by, and comes around for
	 * another. It slows on the way in, so it doesn't overshoot by much. A swarm makes short, quick
	 * passes at its own side of the target, so a carrier's drones come in from all around it.
	 */
	private dogfight(
		ship: ShipState,
		quarry: Quarry,
		edge: number,
		ux: number,
		uy: number,
		aim: number,
		dt: number
	): void {
		const { length, maxSpeed } = this.stats;
		const swarm = this.tactic === 'swarm';
		this.left -= dt;
		if (this.phase === 'attack') {
			const closing = Math.max(maxSpeed * (swarm ? 0.5 : 0.35), this.pace(edge));
			// Each drone comes at its own side of the target, so they don't all bunch up.
			const slant = swarm ? (this.seed / 50 - 1) * 0.7 : 0;
			const [cos, sin] = [Math.cos(slant), Math.sin(slant)];
			const [ax, ay] = [ux * cos - uy * sin, ux * sin + uy * cos];
			this.seek(ship, quarry.vx + ax * closing, quarry.vy + ay * closing, aim, dt);
			const off = Math.abs(shortestTurn(ship.angle, aim));
			const room = Math.min(quarry.size, PASS_ROOM);
			const near = swarm ? length * 2 + room * 0.6 + 30 : length * 1.2 + room + 40;
			const passed = edge < near || (off > 1.8 && edge < (swarm ? 160 : 260));
			if (passed) {
				this.phase = 'break';
				this.left = swarm ? 0.25 + Math.random() * 0.3 : 0.4 + Math.random() * 0.6;
				this.side = Math.random() < 0.65 ? this.side : -this.side;
			}
			return;
		}
		// Off to one side, so it doesn't fly straight back through its fire.
		ship.thrust = turnTo(ship, aim + this.side * (swarm ? 1.5 : 1.9), this.stats, dt) < 1;
		if (this.left <= 0) this.phase = 'attack';
	}

	/** Runs from something, weaving a little so it's harder to hit. */
	flee(ship: ShipState, from: Quarry, dt: number, time: number): void {
		const away =
			headingOf(ship.x - from.x, ship.y - from.y) + Math.sin(time * 1.1 + this.seed) * 0.45;
		const { maxSpeed } = this.stats;
		const [vx, vy] = this.inward(ship, Math.sin(away) * maxSpeed, -Math.cos(away) * maxSpeed);
		this.seek(ship, vx, vy, null, dt);
	}

	/** Flies up to a ship and stays `gap` pixels off its side, turned toward it, braking in good time. */
	accompany(ship: ShipState, quarry: Quarry, gap: number, dt: number): void {
		const [dx, dy] = [quarry.x - ship.x, quarry.y - ship.y];
		const distance = Math.hypot(dx, dy) || 1;
		const left = distance - (quarry.size + this.stats.length) / 2 - gap;
		const closing = Math.sign(left) * this.pace(left);
		const [vx, vy] = [(dx / distance) * closing, (dy / distance) * closing];
		this.seek(ship, quarry.vx + vx, quarry.vy + vy, headingOf(dx, dy), dt, [0.04, 0.01]);
	}

	/** Flies to meet something that's moving, and returns how far off it still is. */
	meet(ship: ShipState, place: Quarry, dt: number): number {
		const [dx, dy] = [place.x - ship.x, place.y - ship.y];
		const distance = Math.hypot(dx, dy) || 1;
		const { acceleration, maxSpeed } = this.stats;
		const speed = Math.min(maxSpeed, Math.sqrt(2 * acceleration * 0.6 * distance));
		const [vx, vy] = [place.vx + (dx / distance) * speed, place.vy + (dy / distance) * speed];
		this.seek(ship, vx, vy, null, dt);
		return distance;
	}

	/** Flies in formation: to its place in one that points to `heading`, keeping up with whoever leads it. */
	form(ship: ShipState, place: Quarry, heading: number, discipline: number, dt: number): void {
		ship.thrust = this.burning;
		keepPlace(ship, this.stats, place, heading, discipline, dt);
		this.burning = ship.thrust;
	}

	/** Burns straight on, as a ship does before it jumps out. */
	leave(ship: ShipState): void {
		ship.thrust = true;
	}

	/** Moves the ship on, slowing it down if it's still faster than it can go, as after dropping out of hyperspace. */
	move(ship: ShipState, dt: number): void {
		const { acceleration, maxSpeed } = this.stats;
		const speed = Math.hypot(ship.vx, ship.vy);
		if (speed > maxSpeed * 1.05) {
			const kept = Math.max(maxSpeed / speed, Math.exp(-dt * 2.5));
			ship.vx *= kept;
			ship.vy *= kept;
		}
		fly(ship, acceleration, maxSpeed, dt);
		keepInSystem(ship, this.systemRadius);
	}
}
