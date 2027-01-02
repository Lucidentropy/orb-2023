import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { rangeOf } from '$lib/data/orbitalVelocity/weapons';
import type { ShipState } from '$lib/types/orbitalVelocity';
import { shortestTurn } from './flight';

export interface Spot {
	x: number;
	y: number;
}

/** One artillery turret, from where it stands on its ship just now. */
export interface Battery extends Spot {
	/** The hardpoint it's on. */
	index: number;
	/** The middle of its arc, in radians clockwise from up, and how far it turns to either side of it. */
	middle: number;
	arc: number;
	/** Where its barrels point now, in radians clockwise from up, and how fast they turn and speed up. */
	aim: number;
	turn: number;
	gain: number;
	reach: number;
	speed: number;
	blast: number;
	/** Seconds until it can fire, and how far along that is, 0 to 1. */
	wait: number;
	ready: number;
	reload: number;
	loaded: boolean;
}

/** A spot waiting for a salvo. */
export interface Plot extends Spot {
	/** The hardpoint that's going to fire at it, or null while none can. */
	battery: number | null;
}

/** The most spots that wait for a salvo at once. */
export const MOST_PLOTS = 4;
/** Pixels from a battery within which it can't be plotted, as its own ship is in the way. */
export const TOO_CLOSE = 400;
/** How far the grid shows around the ship, in pixels: all that its artillery reaches. */
export const GRID_REACH = 5500;

export const isArtillery = ({ weapon }: MountedWeapon) => weapon.id === 'artillery';

const bearing = (from: Spot, to: Spot) => Math.atan2(to.x - from.x, from.y - to.y);

/** A ship's artillery. `readyOf` is how ready a hardpoint is, 0 to 1, and `aimOf` where it points, from ahead. */
export function batteriesOf(
	ship: ShipState,
	length: number,
	weapons: MountedWeapon[],
	readyOf: (mounted: MountedWeapon) => number,
	hasRounds: (mounted: MountedWeapon) => boolean,
	aimOf: (mounted: MountedWeapon) => number = ({ facing = 0 }) => facing
): Battery[] {
	const [sin, cos] = [Math.sin(ship.angle), Math.cos(ship.angle)];
	return weapons.filter(isArtillery).map((mounted) => {
		const { index, weapon, at, facing = 0, arc = Math.PI } = mounted;
		const [right, ahead] = [(at[0] * length) / 2, (at[1] * length) / 2];
		const ready = readyOf(mounted);
		return {
			index,
			x: ship.x + cos * right + sin * ahead,
			y: ship.y + sin * right - cos * ahead,
			middle: ship.angle + facing,
			arc: Math.min(arc, weapon.turret?.arc ?? Math.PI),
			aim: ship.angle + aimOf(mounted),
			turn: weapon.turret?.turn ?? Infinity,
			gain: weapon.turret?.gain ?? Infinity,
			reach: rangeOf(weapon),
			speed: weapon.speed,
			blast: weapon.blast ?? 0,
			wait: (1 - ready) * weapon.reload,
			ready,
			reload: weapon.reload,
			loaded: hasRounds(mounted)
		};
	});
}

/** Whether a battery can turn to a spot and reach it. */
export function bears(battery: Battery, spot: Spot): boolean {
	const far = Math.hypot(spot.x - battery.x, spot.y - battery.y);
	if (far < TOO_CLOSE || far > battery.reach) return false;
	return Math.abs(shortestTurn(battery.middle, bearing(battery, spot))) <= battery.arc;
}

/** Seconds a shell takes to a spot. It keeps the speed of the ship that fired it. */
export function secondsTo(
	from: Spot,
	spot: Spot,
	{ vx, vy }: Pick<ShipState, 'vx' | 'vy'>,
	speed: number
): number {
	const far = Math.hypot(spot.x - from.x, spot.y - from.y);
	if (!far) return 0;
	const along = ((spot.x - from.x) * vx + (spot.y - from.y) * vy) / far;
	const pace = along + Math.sqrt(Math.max(0, speed ** 2 - vx ** 2 - vy ** 2 + along ** 2));
	return far / Math.max(1, pace);
}

/** Seconds until a battery can fire at a spot it bears on: it has to reload, and turn its barrels there. */
export function secondsToFire(battery: Battery, spot: Spot): number {
	const { middle, aim, turn, gain, wait } = battery;
	// It never turns through its own ship, so it goes by how far both are from the middle of the arc.
	const off = Math.abs(shortestTurn(middle, bearing(battery, spot)) - shortestTurn(middle, aim));
	const spinUp = turn / gain;
	const turning = off < turn * spinUp ? 2 * Math.sqrt(off / gain) : off / turn + spinUp;
	return Math.max(wait, turning);
}

/** The spots that wait for a salvo, and which battery fires at each. */
export class Plotting {
	plots: Plot[] = [];

	/** Adds a spot that one of the batteries bears on. The oldest makes room once there are too many. */
	add({ x, y }: Spot, batteries: Battery[]): boolean {
		if (!batteries.some((battery) => battery.loaded && bears(battery, { x, y }))) return false;
		this.plots = [...this.plots, { x, y, battery: null }].slice(-MOST_PLOTS);
		return true;
	}

	/** Gives each spot, oldest first, the battery that can fire at it soonest. One that no longer bears lets go of its spot. */
	assign(batteries: Battery[]): void {
		const able = (spot: Spot) =>
			batteries.filter((battery) => battery.loaded && bears(battery, spot));
		for (const plot of this.plots)
			if (!able(plot).some(({ index }) => index === plot.battery)) plot.battery = null;
		const taken = new Set(this.plots.map(({ battery }) => battery));
		for (const plot of this.plots) {
			if (plot.battery !== null) continue;
			const [first] = able(plot)
				.filter(({ index }) => !taken.has(index))
				.sort((a, b) => secondsToFire(a, plot) - secondsToFire(b, plot));
			if (!first) continue;
			plot.battery = first.index;
			taken.add(first.index);
		}
	}

	/** The battery that can fire at a new spot soonest, and in how many seconds. One with a spot already has to fire there and reload first. */
	soonest(spot: Spot, batteries: Battery[]): { battery: Battery; seconds: number } | null {
		const [first] = batteries
			.filter((battery) => battery.loaded && bears(battery, spot))
			.map((battery) => {
				const waiting = this.spotFor(battery.index);
				const before = waiting ? secondsToFire(battery, waiting) + battery.reload : 0;
				return { battery, seconds: Math.max(before, secondsToFire(battery, spot)) };
			})
			.sort((a, b) => a.seconds - b.seconds);
		return first ?? null;
	}

	/** Where a hardpoint should fire, if it has been given a spot. */
	spotFor(index: number): Spot | null {
		return this.plots.find(({ battery }) => battery === index) ?? null;
	}

	/** A battery has fired at its spot, which is done with. */
	fired(index: number): void {
		this.plots = this.plots.filter(({ battery }) => battery !== index);
	}

	clear(): void {
		this.plots = [];
	}
}

/** Which side of a ship a broadside goes off: 1 is its right and -1 its left. */
export type Side = 1 | -1;

/**
 * A broadside: seconds until the next one, seconds the turrets fire for and until the last one has
 * joined in, the seconds of steady fire that they get through meanwhile, and how far the cone
 * reaches to either side of straight out, in radians.
 */
export const BROADSIDE = { recharge: 20, lasts: 2.5, ripple: 0.8, worth: 6, arc: 0.8 };

/** Turrets that fire at least this often, in seconds, hit harder in a broadside. The rest fire more often. */
const FAST = 0.15;
/** The share of its range that a turret picks targets within. */
const TURRET_REACH = 0.9;

/** What a turret does in a broadside: when it joins in, how many shots it fires, seconds between them, and how hard each hits. */
export interface Volley {
	side: Side;
	starts: number;
	shots: number;
	gap: number;
	force: number;
}

/** What a turret adds to a broadside off one side, or null if it's on the other side or is no weapon. */
export function volleyOf({ mount, weapon, at, guard }: MountedWeapon, side: Side): Volley | null {
	const { damage, turret, reload } = weapon;
	if (mount !== 'turret' || guard || at[0] * side < 0) return null;
	if (!(damage.shield || damage.hull) || turret?.targets === 'rocks' || weapon.tractor) return null;
	if (turret?.intercepts && !weapon.blast) return null;
	const starts = ((1 - at[1]) / 2) * BROADSIDE.ripple;
	const firing = BROADSIDE.lasts - BROADSIDE.ripple;
	if (reload <= FAST)
		return { side, starts, shots: 0, gap: reload, force: BROADSIDE.worth / firing };
	const shots = Math.max(1, Math.round(BROADSIDE.worth / reload));
	return { side, starts, shots, gap: firing / shots, force: 1 };
}

/** The cone that a broadside covers on one side. */
export interface Cone {
	/** Pixels from the middle of the ship that the turrets reach, and that most of them do. */
	reach: number;
	most: number;
}

export function coneOf(weapons: MountedWeapon[], side: Side): Cone {
	const ranges = weapons
		.filter((mounted) => volleyOf(mounted, side))
		.map(({ weapon }) => rangeOf(weapon) * TURRET_REACH)
		.sort((a, b) => b - a);
	return { reach: ranges[0] ?? 0, most: ranges[Math.floor(ranges.length * 0.7)] ?? 0 };
}

type Heading = Pick<ShipState, 'x' | 'y' | 'angle'>;

/** The side of a ship that a spot is on. */
export const sideOf = (ship: Heading, spot: Spot): Side =>
	shortestTurn(ship.angle, bearing(ship, spot)) >= 0 ? 1 : -1;

/** Whether something `size` pixels long is in the cone off one side of a ship. */
export function inCone(ship: Heading, side: Side, reach: number, spot: Spot, size = 0): boolean {
	const far = Math.hypot(spot.x - ship.x, spot.y - ship.y);
	if (far - size / 2 > reach) return false;
	const off = Math.abs(shortestTurn(ship.angle + (side * Math.PI) / 2, bearing(ship, spot)));
	return off <= BROADSIDE.arc + Math.atan2(size / 2, Math.max(far, 1));
}

/** How long a ship has to wait for its next broadside. */
export class BroadsideClock {
	wait = 0;

	get ready(): number {
		return 1 - this.wait / BROADSIDE.recharge;
	}

	step(dt: number): void {
		this.wait = Math.max(0, this.wait - dt);
	}

	/** Starts one if it's ready, and returns whether it was. */
	fire(): boolean {
		if (this.wait) return false;
		this.wait = BROADSIDE.recharge;
		return true;
	}
}

/** Where something moving in a straight line will be when a battery's shell gets there. */
export function leadSpot(
	battery: Battery,
	target: Spot & { vx: number; vy: number },
	ship: Pick<ShipState, 'vx' | 'vy'>
): Spot {
	let spot: Spot = { x: target.x, y: target.y };
	for (let i = 0; i < 4; i++) {
		const seconds = secondsToFire(battery, spot) + secondsTo(battery, spot, ship, battery.speed);
		spot = { x: target.x + target.vx * seconds, y: target.y + target.vy * seconds };
	}
	return spot;
}
