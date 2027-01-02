import type { MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import {
	BLAST_EMBERS,
	BLAST_SMOKE,
	CUTTING_SPARKS,
	MUZZLES,
	PLASMA_DRIPS,
	SHOT_SPARKS
} from '$lib/data/orbitalVelocity/weaponEffects';
import { JAMMING, lockOf } from '$lib/data/orbitalVelocity/jamming';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { sightBetween } from '$lib/data/orbitalVelocity/sizeClasses';
import { WEAPON_MODELS } from '$lib/data/orbitalVelocity/weaponModels';
import { rangeOf, smokeTrail, WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import { HAUL } from '$lib/orbitalVelocity/drift';
import {
	BROADSIDE,
	inCone,
	secondsTo,
	volleyOf,
	type Side,
	type Volley
} from '$lib/orbitalVelocity/fleetCommand';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import type {
	Asteroid,
	FireMode,
	Jamming,
	ShipClassId,
	ShipState,
	TurretHandling,
	Weapon
} from '$lib/types/orbitalVelocity';
import type { AsteroidRenderer } from './asteroidRenderer';
import type { Effects } from './effects/effects';
import { Trail } from './effects/trail';
import type { Landing } from './incomingShells';
import { drawBeam, drawBoom, drawFlash, drawShot } from './shotDrawing';
import type { Stage } from './stage';
import type { Grip, ShownWeapon } from './shipRenderer';

/** For weapons that weren't made for a turret but are on one. */
const PLAIN_TURRET: TurretHandling = { turn: 7, aim: 0.12 };
/** The largest rock that counts as small to a turret, by its radius in pixels. */
const SMALL_ROCK = 22;
/** Pixels per second below which a ship is going nowhere, so what's in front of its nose counts as its way. */
const UNDER_WAY = 10;
/** How far off its nose a fixed gun can be and still be worth firing, for ships that fly themselves. */
const GUN_AIM = 0.05;

interface Place {
	x: number;
	y: number;
}

/** What a tractor beam holds on to by itself: a crate, or for one that pulls ships, a `ship` that's `size` pixels long. */
export interface Haul extends Place {
	ship?: string;
	size?: number;
}

/** A ship that weapons can go after. */
export interface SeenShip extends Place {
	id: string;
	/** How long it is, in pixels. */
	size: number;
	vx?: number;
	vy?: number;
	/** Turrets and seekers pick these on their own. The rest only when they're targeted. */
	hostile?: boolean;
	/** Whether its shield is up, which some shots glance off. */
	shielded?: boolean;
	/** One of the shooter's own side that needs mending, for repair beams. */
	mend?: boolean;
	/** An escort of the shooter's, which their mining tools reach past. */
	ally?: boolean;
	/** What it does to missiles that are after it. */
	jam?: Jamming;
	shipClass?: ShipClassId;
	lit?: boolean;
}

/** A missile, torpedo or bomb on its way, which something else can shoot down. */
export interface Threat extends Place {
	vx: number;
	vy: number;
	weapon: Weapon;
	left: number;
	/** Set by whatever stopped it. It then goes out without doing anything. */
	dud?: boolean;
	/** How many shots have hit it without stopping it. */
	worn?: number;
}

/** A hardpoint and the spot it fired at. */
export type PlottedShot = [hardpoint: number, x: number, y: number];

/** What a missile steers for. */
type ShotTarget = { rock: Asteroid } | { ship: string } | { threat: Threat };

/** Where the thing a shot is after is by now. Ships come with themselves, for their outline and speed. */
type Sought = Place & { radius: number; ship?: SeenShip };

/** What a turret has picked to aim at. */
interface Mark extends Place {
	vx: number;
	vy: number;
	rock?: Asteroid;
	ship?: string;
}

/** The smoke behind a shot, which stays for a while after the shot is gone. */
interface Smoke {
	shot: Shot;
	trail: Trail;
	/** Seconds until the last of it has faded, once the shot is gone. */
	left: number;
}

interface Shot extends Threat {
	/** The way it points, which isn't quite the way it moves when the ship was moving too. */
	angle: number;
	sway: number;
	x0: number;
	y0: number;
	age: number;
	seed: number;
	target: ShotTarget | null;
	/** The share of its damage it still has, which drops each time it goes through something. */
	power: number;
	/** What it last went through, so it doesn't hit that again on its way out. */
	through: Asteroid | string | null;
	/** From a built-in defense turret, whose shots only hit ships that are after its own. */
	guard?: boolean;
	/** For missiles that drift before they light up: whether they have. */
	lit?: boolean;
	/** Seconds a jammed missile still flies blind, and the way it veers meanwhile. */
	blind?: number;
	veer?: number;
	/** For one plotted at a spot: where that is, and how old the shot is when it gets there. It passes over everything on the way. */
	plot?: Place & { lands: number };
}

/** A beam, which reaches as far as it goes the moment it fires and fades soon after. */
interface Beam {
	weapon: Weapon;
	/** The hardpoint it comes from, which it stays on as the ship moves. */
	index: number;
	barrel: number;
	stray: number;
	length: number;
	x0: number;
	y0: number;
	x1: number;
	y1: number;
	left: number;
	struck: boolean;
}

/** Where something went off, which lights up for a moment. */
interface Boom extends Place {
	weapon: Weapon;
	blast: number;
	left: number;
	seconds: number;
	seed: number;
	/** The way it was heading when it broke up on a shield, for what's left of it to fly back from. */
	crunch?: number;
}

/** The share of its blast that shows when a missile or mine breaks up on a shield. */
const CRUNCH_BLAST = 0.45;

/** Larger blasts take longer to fade. */
const boomSeconds = (blast: number) => 0.6 + blast / 220;

/** The light at the end of a barrel that has just fired. */
interface Flash {
	weapon: MountedWeapon;
	/** Counts the weapon's shots, as several barrels take turns. */
	shot: number;
	/** Seconds until it's gone. */
	left: number;
}

/** A barrel that just fired, for the smoke and sparks it gives off. */
interface Puff extends Place {
	weapon: Weapon;
	angle: number;
	vx: number;
	vy: number;
}

/** The rest of a salvo, which leaves one shot at a time. */
interface Salvo {
	mounted: MountedWeapon;
	/** Which of its shots comes next, and how many there are. */
	next: number;
	count: number;
	wait: number;
	plot: Place | null;
}

const LIT_SECONDS = 5;
const FLASH_SECONDS = 0.2;
/** Seconds for barrels to slide back out. */
const RECOIL_SECONDS = 0.16;

/** Where the end of a weapon's barrel is, from the middle of the ship. */
export type Muzzle = (weapon: ShownWeapon, shot: number) => [number, number];

/** Which of a ship's weapons are being fired. */
export interface Trigger {
	/** The guns and turrets, all of them or one by one. */
	guns: boolean | ((mounted: MountedWeapon) => boolean);
	/** The secondaries, all of them or by hardpoint. */
	secondaries: boolean | ((index: number) => boolean);
	/** Holds back the weapons this says no to, for ships that pick their moment for each. */
	allows?: (mounted: MountedWeapon) => boolean;
	/** Whether a weapon has rounds or power left, for everything it fires, by itself or not. */
	loaded?: (mounted: MountedWeapon) => boolean;
	/** Whether a hardpoint fires now, for ships that another browser flies. Nothing else has them fire. */
	told?: (index: number) => boolean;
}

/** Where a shot landed. */
export interface ShotHit extends Place {
	weapon: Weapon;
	/** Null when it hit a ship. */
	rock: Asteroid | null;
	ship: string | null;
	angle: number;
	broke: boolean;
	/** Set when it's a tractor beam on the targeted crate, or a salvage tool on the targeted wreck. */
	hauls?: boolean;
	/** The share of the weapon's damage that it did, less at the edge of a blast or after going through something. */
	share: number;
	/** The ship nobody is playing or turret that fired it, when it hit the player or a ship it isn't fighting. */
	by?: string;
	/** Set when another browser works out what it did, so it only shows. */
	seen?: boolean;
}

/** Finds the ship at a place, if there is one. */
export type ShipFinder = (x: number, y: number) => string | null;

/** The most shots that are kept to tell the others about. */
const MOST_TOLD = 60;
/** Pixels between the places along a shot's way that are checked for ships. */
const CHECK_EVERY = 9;
/** Pixels between the places checked from a blast toward a ship, to find how far off its shield is. */
const EDGE_EVERY = 12;
/** How far a slug that glances off a shield turns aside, in radians, and the share of its damage it keeps. */
const GLANCE: [number, number] = [0.5, 1.3];
const GLANCE_KEEPS = 0.45;
/** The most shots of one ship that each throw their own light on what's around them. */
const MOST_SHOT_LIGHTS = 90;

/** How fast a repair drone circles its ship, in radians per second, and seconds until it starts working. */
const DRONE_PACE = 0.9;
const DRONE_SETTLES = 1;
/** Pixels from its ship at which a drone is given up, as when the ship jumps away. */
const DRONE_LOST = 4000;
/** Seconds between two welds of a drone, and what one looks like. */
const WELD_EVERY = 0.5;
const WELD: Weapon = { ...WEAPONS['repair-turret'], width: 1.6, life: 0.3 };

const away = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y);
const bearing = (from: Place, to: Place) => Math.atan2(to.x - from.x, from.y - to.y);

/** How close a place comes to the way from `a` to `b`. */
function nearPath(a: Place, b: Place, place: Place): number {
	const [dx, dy] = [b.x - a.x, b.y - a.y];
	const long = dx * dx + dy * dy || 1;
	const along = Math.max(0, Math.min(1, ((place.x - a.x) * dx + (place.y - a.y) * dy) / long));
	return Math.hypot(a.x + dx * along - place.x, a.y + dy * along - place.y);
}

/** The heading to fire at so that the shot, which keeps the ship's speed, still meets something that's moving. */
function leadTo(from: Place, to: Mark, { vx, vy }: ShipState, speed: number): number {
	// Where it will be by the time the shot gets there, near enough.
	const seconds = Math.min(3, away(from, to) / speed);
	const there = { x: to.x + to.vx * seconds, y: to.y + to.vy * seconds };
	const distance = away(from, there) || 1;
	const [ux, uy] = [(there.x - from.x) / distance, (there.y - from.y) / distance];
	const along = ux * vx + uy * vy;
	const pace = along + Math.sqrt(Math.max(0, speed ** 2 - vx ** 2 - vy ** 2 + along ** 2));
	return Math.atan2(ux * pace - vx, vy - uy * pace);
}

/**
 * Everything one ship has fired. Each ship that shoots has its own, and they only know of each other
 * through `ships`, which they can hit, and `threats`, which they can shoot down. Other players are
 * only told which hardpoints fired, and fly the shots themselves.
 */
export class Shots {
	private shots: Shot[] = [];
	/** Seconds until each hardpoint can fire again. */
	private reload: number[] = [];
	/** Where each turret points, in radians from the ship's nose. */
	private aims: number[] = [];
	/** How fast each turret is turning, in radians per second. */
	private rates: number[] = [];
	/** The rock each turret is on. */
	private held: (Asteroid | null)[] = [];
	/** How many shots each hardpoint has fired. */
	private fired: number[] = [];
	private recoils: number[] = [];
	private flashes: Flash[] = [];
	private beams: Beam[] = [];
	private booms: Boom[] = [];
	private smokes: Smoke[] = [];
	private salvos: Salvo[] = [];
	/** Blasts and barrels that haven't given off their smoke and sparks yet. */
	private fresh: Boom[] = [];
	private puffs: Puff[] = [];
	/** The ships around, and the one that's targeted, for turrets and for missiles that can follow them. */
	ships: SeenShip[] = [];
	locked: string | null = null;
	/** Missiles and the like from someone else that are coming this way. */
	threats: Threat[] = [];
	/** Finds the ship that covers a place, for shots that have to touch what they hit. */
	finder: ShipFinder = () => null;
	/** Leaves rocks alone when picking what to aim at, as a ship in a fight does. */
	ignoreRocks = false;
	/** Aims at rocks with every weapon that can, as station defenses do. Without it only mining turrets do. */
	clearsRocks = false;
	/** The hardpoint that keeps the ship's way clear, and the smallest rock it bothers with. */
	clearing: { index: number; smallest: number } | null = null;
	/** Only fires fixed guns when something is in front of them, as a ship that flies itself has to. */
	careful = false;
	/** How much longer than usual every weapon takes to reload, as when they're damaged. */
	reloadScale = 1;
	/** How each hardpoint fires, by its index. Left out is with the trigger. */
	modes: FireMode[] = [];
	/** Whether its mining tools are at work by themselves or stowed, or null when the trigger fires them. */
	mining: boolean | null = null;
	/** Radians that every shot strays on top of its weapon's own, as when the ship's aim is scrambled. */
	jitter = 0;
	/** The crate the pilot has targeted and the ship they're pulling in, which tractor beams go for by themselves. */
	haul: Haul | null = null;
	/** The wreck the pilot has targeted, which salvage tools work on by themselves. */
	wreck: Haul | null = null;
	pulls: Haul | null = null;
	/** Which hardpoints are on it. */
	private hauling: boolean[] = [];
	/** The ship each repair beam is on, by hardpoint. */
	private mending: (string | null)[] = [];
	/** The ship that fires these, which its own drones stay with, and the ID they mend it by. */
	private home: ShipState | null = null;
	owner: string | null = null;
	private glow = 0;
	/** Beams that hit something, for `step` to hand on. */
	private beamHits: ShotHit[] = [];
	/** The hardpoints that have fired since the others were last told. */
	private untold: number[] = [];
	/** Spots that hardpoints fire at, whatever else is around. Each is taken out once it's been fired at. */
	plots: (Place | null)[] = [];
	private untoldPlots: PlottedShot[] = [];
	/** The broadside that's going on, for how many seconds, and what each turret has fired in it. */
	private broadside: {
		side: Side;
		age: number;
		fired: { count: number; wait: number }[];
	} | null = null;
	private untoldSide: Side | null = null;
	/** How hard each turret hits, which is 1 outside a broadside. */
	private forces: number[] = [];

	/** The spots that were fired at since this was last asked. */
	takePlotted(): PlottedShot[] {
		const plotted = this.untoldPlots;
		this.untoldPlots = [];
		return plotted;
	}

	/** The shots on their way to a spot, and seconds until they get there. */
	plotted(): { x: number; y: number; to: Place; left: number }[] {
		return this.shots.flatMap(({ x, y, age, plot }) =>
			plot ? [{ x, y, to: plot, left: plot.lands - age }] : []
		);
	}

	/** Where the shells on their way to a spot come down. Each strays a little from it. */
	landings(): Landing[] {
		return this.shots.flatMap(({ x, y, vx, vy, age, plot, weapon }) => {
			if (!plot) return [];
			const left = Math.max(0, plot.lands - age);
			const blast = weapon.blast ?? 0;
			return [{ x: x + vx * left, y: y + vy * left, blast, left, flight: plot.lands }];
		});
	}

	/** The hardpoints that have fired since this was last asked, once for each time. */
	takeFired(): number[] {
		const fired = this.untold;
		this.untold = [];
		return fired;
	}

	/** Radians from the ship's nose that a hardpoint's weapon points. */
	aimOf(index: number): number {
		return this.aims[index] ?? 0;
	}

	/** What a salvage tool works on, from the middle of its ship. */
	gripOf(index: number, ship: Place): Grip | null {
		const beam = this.beams.find((one) => one.index === index && one.weapon.salvage);
		if (!beam) return null;
		const slack = (this.wreck?.size ?? 0) * 0.38;
		return { x: beam.x1 - ship.x, y: beam.y1 - ship.y, slack };
	}

	/** How far back a weapon's barrels are, 1 just after it fired. */
	recoilOf(index: number): number {
		return this.recoils[index] ?? 0;
	}

	/** How ready a hardpoint is to fire again, 0 to 1. */
	readyOf(index: number, { reload }: Weapon): number {
		return 1 - Math.min(1, (this.reload[index] ?? 0) / reload);
	}

	/** Makes a hardpoint ready to fire at once, as when another weapon has just been put on it. */
	rearm(index: number): void {
		this.reload[index] = 0;
	}

	/** Its missiles, torpedoes and bombs that are still on their way, for others to shoot at. */
	flying(): Threat[] {
		return this.shots.filter(({ weapon, dud }) => !dud && (weapon.acceleration || weapon.blast));
	}

	/** Shows a blast of `weapon` that does nothing. */
	pulse({ x, y }: Place, weapon: Weapon, blast: number): void {
		const seconds = boomSeconds(blast);
		this.booms.push({ x, y, weapon, blast, left: seconds, seconds, seed: Math.random() });
	}

	/** Throws whatever it has in the air away from a place, and out of aim. */
	shove(from: Place, reach: number, push: number): void {
		for (const shot of this.shots) {
			const far = away(from, shot) || 1;
			if (far > reach || shot.weapon.guidance === 'drone') continue;
			const [ux, uy] = [(shot.x - from.x) / far, (shot.y - from.y) / far];
			const pace = Math.max(push, Math.hypot(shot.vx, shot.vy));
			[shot.vx, shot.vy] = [ux * pace, uy * pace];
			shot.angle = Math.atan2(ux, -uy);
			shot.target = null;
		}
	}

	/** How many shots are in the air. */
	get inFlight(): number {
		return this.shots.length;
	}

	get lit(): boolean {
		return this.glow > 0;
	}

	dim(dt: number): void {
		this.glow = Math.max(0, this.glow - dt);
	}

	private sight({ shipClass, lit }: SeenShip): number {
		if (lit || !shipClass || !this.home) return 1;
		return sightBetween(SHIPS[this.home.shipClass], SHIPS[shipClass]);
	}

	/** Whether anything it fired is still around. */
	get busy(): boolean {
		return !!(this.shots.length || this.beams.length || this.booms.length || this.smokes.length);
	}

	clear(): void {
		this.shots = [];
		this.held = [];
		this.flashes = [];
		this.beams = [];
		this.booms = [];
		this.smokes = [];
		this.salvos = [];
		this.fresh = [];
		this.puffs = [];
		this.beamHits = [];
		this.plots = [];
		this.untoldPlots = [];
	}

	/**
	 * What a turret goes for: something it can reach, turn to, and likes best. That's missiles, the
	 * targeted ship or ships in a fight with this one, or rocks for a mining turret. Firing by itself
	 * (`alone`), it leaves the targeted ship out.
	 */
	private pick(
		mounted: MountedWeapon,
		from: Place,
		heading: number,
		rocks: AsteroidRenderer,
		alone = false
	): Mark | null {
		const { index, weapon, facing = 0 } = mounted;
		const plot = this.plots[index];
		if (plot) return { x: plot.x, y: plot.y, vx: 0, vy: 0 };
		const handling = weapon.turret ?? PLAIN_TURRET;
		const arc = Math.min(mounted.arc ?? Math.PI, handling.arc ?? Math.PI);
		const range = rangeOf(weapon) * 0.9;
		const { prefers, targets, intercepts } = handling;
		const sees = (place: Place) =>
			arc >= Math.PI || Math.abs(shortestTurn(heading + facing, bearing(from, place))) <= arc;
		const shipMark = ({ id, x, y, vx = 0, vy = 0 }: SeenShip): Mark => ({ x, y, vx, vy, ship: id });
		const closest = <T extends Place>(all: T[], reach: (one: T) => number = () => 0): T | null => {
			let best: T | null = null;
			let least = range;
			for (const one of all) {
				const far = away(from, one) - reach(one);
				if (far < least && sees(one)) [best, least] = [one, far];
			}
			return best;
		};
		const edge = ({ size }: SeenShip) => size / 2;
		const load = this.hauling[index] && this.heldBy(weapon);
		if (load) return { x: load.x, y: load.y, vx: 0, vy: 0 };
		if (weapon.mends) {
			// Stays on the one it's mending while that one still needs it.
			const hurt = this.ships.filter(({ mend }) => mend);
			const kept = closest(
				hurt.filter(({ id }) => id === this.mending[index]),
				edge
			);
			const ally = kept ?? closest(hurt, edge);
			return ally ? shipMark(ally) : null;
		}
		if (intercepts) {
			const threat = closest(this.threats.filter(({ dud }) => !dud));
			if (threat) return threat;
		}
		if (targets !== 'rocks') {
			const clear = this.ships.filter(
				(one) => away(from, one) - edge(one) < range * this.sight(one)
			);
			const locked = alone ? [] : clear.filter(({ id }) => id === this.locked);
			const ship =
				closest(locked, edge) ??
				closest(
					clear.filter(({ hostile }) => hostile),
					edge
				);
			if (ship) return shipMark(ship);
		}
		if (targets === 'ships' || this.ignoreRocks || (targets !== 'rocks' && !this.clearsRocks))
			return null;
		const still = (rock: Asteroid | null): Mark | null => rock && { ...rock, vx: 0, vy: 0, rock };
		if (!prefers && arc >= Math.PI) return still(rocks.nearest(from.x, from.y, range));
		const rim = (rock: Asteroid) => away(from, rock) - rock.radius;
		const seen = rocks.within(from.x, from.y, range).filter(sees);
		const held = this.held[index];
		if (this.clearing?.index === index) return still(this.inTheWay(seen, held));
		const open = (rock: Asteroid) => targets !== 'rocks' || this.clearTo(from, rock);
		// A slow turret would never get anywhere if it kept changing its mind.
		if (prefers === 'large' && held && seen.includes(held) && open(held)) return still(held);
		const rank = ({ radius }: Asteroid) =>
			prefers === 'large' ? -radius : prefers === 'small' && radius > SMALL_ROCK ? 1 : 0;
		seen.sort((a, b) => rank(a) - rank(b) || rim(a) - rim(b));
		return still(seen.find(open) ?? null);
	}

	/** Whether a mining tool gets to a place without hitting a ship on the way. */
	private clearTo(from: Place, to: Place): boolean {
		return !this.shipOn(from, to, null, this.allies());
	}

	private allies(): SeenShip[] {
		return this.ships.filter(({ ally }) => ally);
	}

	/** Whether a fixed mining tool has a rock in front of it, with no ship in between. */
	private facesRock(from: Place, angle: number, weapon: Weapon, rocks: AsteroidRenderer): boolean {
		const range = rangeOf(weapon);
		const [x, y] = [from.x + Math.sin(angle) * range, from.y - Math.cos(angle) * range];
		const rock = rocks.strike(from.x, from.y, x, y);
		return !!rock && this.clearTo(from, rock.at);
	}

	/** The rock to clear first: the closest one the ship would run into, or else one near and ahead. */
	private inTheWay(rocks: Asteroid[], held: Asteroid | null | undefined): Asteroid | null {
		const { home, clearing } = this;
		if (!home || !clearing) return null;
		const { x, y, vx, vy, angle, shipClass } = home;
		const speed = Math.hypot(vx, vy);
		const [dx, dy] =
			speed > UNDER_WAY ? [vx / speed, vy / speed] : [Math.sin(angle), -Math.cos(angle)];
		const wide = SHIPS[shipClass].stats.length / 2;
		const blocks = (rock: Asteroid) =>
			(rock.x - x) * dx + (rock.y - y) * dy > 0 &&
			Math.abs((rock.x - x) * dy - (rock.y - y) * dx) < wide + rock.radius;
		const cost = (rock: Asteroid) =>
			2 * away(home, rock) - ((rock.x - x) * dx + (rock.y - y) * dy) - rock.radius;
		const worth = rocks.filter(({ radius }) => radius >= clearing.smallest);
		const blocking = worth.filter(blocks);
		const first = blocking.length ? blocking : worth;
		if (held && first.includes(held)) return held;
		return first.reduce<Asteroid | null>(
			(best, rock) => (best && cost(best) <= cost(rock) ? best : rock),
			null
		);
	}

	/** Turns a turret toward `wanted`, within its arc. Returns how far off it was. */
	private turn(mounted: MountedWeapon, wanted: number, dt: number): number {
		const { index, weapon, facing = 0 } = mounted;
		const { turn: top, gain, arc: own = Math.PI } = weapon.turret ?? PLAIN_TURRET;
		const arc = Math.min(mounted.arc ?? Math.PI, own);
		const aim = this.aims[index] ?? facing;
		const ahead = shortestTurn(facing, wanted);
		const off = shortestTurn(aim, wanted);
		// With a limited arc it goes the long way around, rather than through whatever is behind it.
		const left = arc < Math.PI ? facing + Math.max(-arc, Math.min(arc, ahead)) - aim : off;
		let step = Math.sign(left) * Math.min(Math.abs(left), top * dt);
		if (gain) {
			const rate = this.rates[index] ?? 0;
			// The fastest it can go and still stop in time.
			const best = Math.sign(left) * Math.min(top, Math.sqrt(2 * gain * Math.abs(left)));
			const next = rate + Math.max(-gain * dt, Math.min(gain * dt, best - rate));
			const there = next * left >= 0 && Math.abs(next * dt) >= Math.abs(left);
			step = there ? left : next * dt;
			this.rates[index] = dt > 0 ? step / dt : rate;
		}
		this.aims[index] = aim + step;
		return off;
	}

	/** Radians between a turret and `wanted`, or the end of its arc where that's past it. */
	private offArc({ index, weapon, facing = 0, arc = Math.PI }: MountedWeapon, wanted: number) {
		const most = Math.min(arc, weapon.turret?.arc ?? Math.PI);
		const ahead = shortestTurn(facing, wanted);
		const end = facing + Math.max(-most, Math.min(most, ahead));
		return Math.abs(shortestTurn(this.aimOf(index), end));
	}

	/** Whether a fixed gun has a ship in front of it that's worth a shot. */
	private linedUp(from: Place, heading: number, weapon: Weapon): boolean {
		const range = rangeOf(weapon);
		return this.ships.some((ship) => {
			if (!ship.hostile && ship.id !== this.locked) return false;
			const far = away(from, ship);
			if (far - ship.size / 2 > range) return false;
			const wide = GUN_AIM + Math.atan2(ship.size * 0.3, far) + (weapon.homing ? 0.6 : 0);
			return Math.abs(shortestTurn(heading, bearing(from, ship))) < wide;
		});
	}

	/**
	 * The way a guided secondary leaves its ship, in radians from the nose: at what it's made to
	 * stop, or at the targeted ship, or else the closest hostile one. Null when there's nothing.
	 */
	private toward(from: Place, ship: ShipState, weapon: Weapon): number | null {
		const { seeker } = weapon;
		if (!seeker) return null;
		const range = rangeOf(weapon);
		const closest = <T extends Place>(all: T[]): T | undefined =>
			all.filter((one) => away(from, one) < range).sort((a, b) => away(from, a) - away(from, b))[0];
		const threat = seeker.shots && closest(this.threats.filter(({ dud }) => !dud));
		if (threat) return shortestTurn(ship.angle, bearing(from, threat));
		if (!seeker.ships) return null;
		const aim =
			this.ships.find(({ id }) => id === this.locked) ??
			closest(this.ships.filter(({ hostile }) => hostile));
		if (!aim) return null;
		const mark = { x: aim.x, y: aim.y, vx: aim.vx ?? 0, vy: aim.vy ?? 0 };
		return shortestTurn(ship.angle, leadTo(from, mark, ship, Math.max(weapon.speed, 1)));
	}

	/** Whether there's anything for a weapon that fires by itself to go after. */
	private called(from: Place, weapon: Weapon): boolean {
		const range = rangeOf(weapon);
		return this.threats.some((threat) => !threat.dud && away(from, threat) < range);
	}

	/** Turns the turrets and fires whatever is ready. Every shot starts at the end of a barrel. */
	fire(
		ship: ShipState,
		weapons: MountedWeapon[],
		firing: boolean | Trigger,
		dt: number,
		rocks: AsteroidRenderer,
		muzzle: Muzzle
	): void {
		const trigger = typeof firing === 'boolean' ? { guns: firing, secondaries: firing } : firing;
		const { guns, secondaries, told } = trigger;
		this.home = ship;
		for (const flash of this.flashes) flash.left -= dt;
		this.flashes = this.flashes.filter(({ left }) => left > 0);
		const place = (mounted: MountedWeapon, barrel: number) => {
			const [x, y] = muzzle({ ...mounted, aim: this.aimOf(mounted.index) }, barrel);
			return { x: ship.x + x, y: ship.y + y };
		};
		for (const mounted of weapons) {
			const { index, mount, weapon } = mounted;
			this.recoils[index] = Math.max(
				0,
				this.recoilOf(index) - dt / (weapon.recoil ?? RECOIL_SECONDS)
			);
			this.reload[index] = Math.max(0, (this.reload[index] ?? 0) - dt);
			const turret = mount === 'turret' || mount === 'heavy';
			const due = !!told?.(index);
			if (told && !turret && !due) continue;
			const plot = (turret && this.plots[index]) || null;
			const mode = mounted.guard ? 'auto' : plot ? 'manual' : (this.modes[index] ?? 'manual');
			const mines = weapon.shot === 'mining';
			const loaded = mode !== 'hold' && (trigger.loaded?.(mounted) ?? true);
			const allowed = loaded && (trigger.allows?.(mounted) ?? true);
			// Barrels take a while to work out, so a turret that's only turning here goes by the ship.
			const from = told && !due ? ship : place(mounted, this.fired[index] ?? 0);
			const works = !!weapon.tractor || !!weapon.salvage;
			const hauls = allowed && works && this.canHaul(mounted, from, ship.angle);
			this.hauling[index] = hauls;
			if (works && !turret) this.aims[index] = 0;
			const fires = allowed && (!works || !!weapon.pullsShips);
			const pulled =
				hauls ||
				(!!plot && fires) ||
				(fires &&
					!mounted.guard &&
					(!weapon.secondary
						? typeof guns === 'boolean'
							? guns
							: guns(mounted)
						: typeof secondaries === 'boolean'
							? secondaries
							: secondaries(index)));
			const alone = turret && mode === 'auto' && fires && !pulled;
			if (!turret && !pulled && !weapon.auto) continue;
			const volley = loaded && !plot ? this.volleyFor(mounted) : null;
			let aimed = true;
			let caught: Mark | null = null;
			if (turret) {
				const stowed = mines && this.mining === false;
				caught = volley && this.inBroadside(weapon, from, ship, volley.side);
				const mark = stowed ? null : (caught ?? this.pick(mounted, from, ship.angle, rocks, alone));
				this.forces[index] = caught ? volley!.force : 1;
				this.held[index] = mark?.rock ?? null;
				this.mending[index] = (weapon.mends && mark?.ship) || null;
				const wanted = mark
					? leadTo(from, mark, ship, Math.max(weapon.speed, 1)) - ship.angle
					: (mounted.facing ?? 0);
				const off = this.turn(mounted, wanted, due ? 1 : dt);
				if (told && !(due && mark)) continue;
				const left = plot ? this.offArc(mounted, wanted) : Math.abs(off);
				aimed = !!mark && left < (weapon.turret ?? PLAIN_TURRET).aim;
				if (caught && volley?.shots && !told) {
					if (aimed) this.joinBroadside(mounted, ship, place, rocks, volley, dt);
					continue;
				}
			} else {
				const toward = mount === 'secondary' ? this.toward(from, ship, weapon) : null;
				const held = hauls && this.heldBy(weapon);
				this.aims[index] = held ? shortestTurn(ship.angle, bearing(from, held)) : (toward ?? 0);
				// Bombs, mines and drones are let go, so there's nothing to line up.
				const dropped =
					weapon.guidance === 'bomb' || weapon.guidance === 'drone' || weapon.around;
				if (this.careful && !hauls && !weapon.auto && !dropped && toward === null)
					aimed = this.linedUp(from, ship.angle, weapon);
				if (mines && this.mining) aimed = this.facesRock(from, ship.angle, weapon, rocks);
			}
			if (!told) {
				const wanted = weapon.auto
					? loaded && this.called(from, weapon)
					: pulled || ((alone || caught) && aimed);
				if (!wanted || !aimed || this.reload[index] > 0) continue;
				if (!weapon.mends && !weapon.repairs && this.untold.length < MOST_TOLD) {
					this.untold.push(index);
					if (plot) this.untoldPlots.push([index, plot.x, plot.y]);
				}
			}
			if (plot) this.plots[index] = null;
			this.reload[index] = weapon.reload * this.reloadScale;
			const count = weapon.salvo?.count ?? 1;
			this.launch(mounted, ship, place, rocks, 0, count, plot);
			if (count > 1 && weapon.salvo)
				this.salvos.push({ mounted, next: 1, count, wait: weapon.salvo.gap, plot });
		}
		if (this.broadside && (this.broadside.age += dt) > BROADSIDE.lasts) this.broadside = null;
		this.salvos = this.salvos.filter((salvo) => {
			const gap = salvo.mounted.weapon.salvo?.gap ?? 0;
			salvo.wait -= dt;
			while (salvo.wait <= 0 && salvo.next < salvo.count) {
				this.launch(salvo.mounted, ship, place, rocks, salvo.next++, salvo.count, salvo.plot);
				salvo.wait += gap;
			}
			return salvo.next < salvo.count;
		});
		// Beams stay on their barrel while they show, however the ship moves.
		for (const beam of this.beams) {
			const mounted = weapons.find(({ index }) => index === beam.index);
			if (!mounted) continue;
			const from = place(mounted, beam.barrel);
			const angle = ship.angle + this.aimOf(beam.index) + beam.stray;
			Object.assign(beam, {
				x0: from.x,
				y0: from.y,
				x1: from.x + Math.sin(angle) * beam.length,
				y1: from.y - Math.cos(angle) * beam.length
			});
		}
	}

	/** Has the turrets on one side all fire at the hostile ships in their cone. */
	startBroadside(side: Side): void {
		this.broadside = { side, age: 0, fired: [] };
		this.untoldSide = side;
	}

	get inBroadsideNow(): boolean {
		return !!this.broadside;
	}

	/** The side a broadside has gone off since this was last asked. */
	takeBroadside(): Side | null {
		const side = this.untoldSide;
		this.untoldSide = null;
		return side;
	}

	/** What a turret does in the broadside that's going on, once it has joined in. */
	private volleyFor(mounted: MountedWeapon): Volley | null {
		if (!this.broadside) return null;
		const volley = volleyOf(mounted, this.broadside.side);
		return volley && this.broadside.age >= volley.starts ? volley : null;
	}

	/** The hostile ship in the broadside's cone that a turret goes for: the target, or else the largest it reaches. */
	private inBroadside(weapon: Weapon, from: Place, ship: ShipState, side: Side): Mark | null {
		let best: Mark | null = null;
		let most = 0;
		for (const { id, x, y, vx = 0, vy = 0, size, hostile } of this.ships) {
			const worth = id === this.locked ? Infinity : size;
			if (!hostile || worth <= most || !inCone(ship, side, Infinity, { x, y }, size)) continue;
			if (away(from, { x, y }) - size / 2 < rangeOf(weapon) * 0.9)
				[best, most] = [{ x, y, vx, vy, ship: id }, worth];
		}
		return best;
	}

	/** Fires what's due of a turret's part in the broadside. */
	private joinBroadside(
		mounted: MountedWeapon,
		ship: ShipState,
		place: (mounted: MountedWeapon, barrel: number) => Place,
		rocks: AsteroidRenderer,
		{ shots, gap }: Volley,
		dt: number
	): void {
		const { index, weapon } = mounted;
		const own = (this.broadside!.fired[index] ??= { count: 0, wait: dt });
		own.wait -= dt;
		while (own.wait <= 0 && own.count < shots) {
			own.wait += gap;
			own.count++;
			if (this.untold.length < MOST_TOLD) this.untold.push(index);
			this.reload[index] = weapon.reload * this.reloadScale;
			const count = weapon.salvo?.count ?? 1;
			this.launch(mounted, ship, place, rocks, 0, count);
			if (count > 1 && weapon.salvo)
				this.salvos.push({ mounted, next: 1, count, wait: weapon.salvo.gap, plot: null });
		}
	}

	/** Fires one hardpoint once: shot `nth` of `count`, for those that fire several in a row. */
	private launch(
		mounted: MountedWeapon,
		ship: ShipState,
		place: (mounted: MountedWeapon, barrel: number) => Place,
		rocks: AsteroidRenderer,
		nth: number,
		count: number,
		plot: Place | null = null
	): void {
		const { index, weapon } = mounted;
		const barrel = this.fired[index] ?? 0;
		this.fired[index] = barrel + 1;
		this.recoils[index] = 1;
		if (!weapon.mends && !weapon.repairs && !this.hauling[index]) this.glow = LIT_SECONDS;
		// One light per weapon, or fast ones would pile up into a flicker.
		this.flashes = this.flashes.filter((flash) => flash.weapon.index !== index);
		this.flashes.push({ weapon: mounted, shot: barrel, left: FLASH_SECONDS });
		const start = place(mounted, barrel);
		const fan = count > 1 ? (weapon.salvo?.fan ?? 0) * (nth / (count - 1) - 0.5) : 0;
		const aim = plot
			? leadTo(start, { ...plot, vx: 0, vy: 0 }, ship, weapon.speed)
			: ship.angle + this.aimOf(index);
		const held = this.hauling[index] && this.heldBy(weapon);
		const force = this.forces[index] ?? 1;
		this.puffs.push({ ...start, weapon, angle: aim, vx: ship.vx, vy: ship.vy });
		for (let pellet = 0; pellet < (weapon.pellets ?? 1); pellet++) {
			const stray = (Math.random() * 2 - 1) * (weapon.spread + this.jitter);
			const angle = aim + fan + stray;
			if (weapon.guidance === 'beam') {
				const beam = weapon.mends
					? this.mendTo(weapon, start, angle, this.mending[index])
					: held
						? this.haulTo(weapon, start, angle, held)
						: this.reach(weapon, start, angle, rocks, force);
				this.beams.push({ ...beam, index, barrel, stray });
				continue;
			}
			// Bombs are let go rather than thrown. Rockets and missiles start slow and speed up.
			const bomb = weapon.guidance === 'bomb';
			const { swirl } = weapon;
			const kick = bomb
				? 0
				: swirl
					? swirl.speed * (0.8 + Math.random() * 0.4)
					: weapon.acceleration
						? weapon.speed * 0.15
						: weapon.speed;
			// Thrown out to one side or the other, to curve back in once its motor lights.
			const aside = swirl ? (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 1.1) : 0;
			// Pellets don't all leave at quite the same speed, so they string out.
			const pace = kick * (weapon.pellets ? 0.85 + Math.random() * 0.3 : 1);
			const shot = this.add(weapon, start, angle + aside, ship.vx, ship.vy, pace);
			shot.power = force;
			if (mounted.guard) shot.guard = true;
			if (plot) shot.plot = { ...plot, lands: secondsTo(start, plot, ship, weapon.speed) };
		}
	}

	private add(
		weapon: Weapon,
		at: Place,
		angle: number,
		vx: number,
		vy: number,
		kick: number
	): Shot {
		const shot: Shot = {
			weapon,
			x: at.x,
			y: at.y,
			x0: at.x,
			y0: at.y,
			vx: vx + Math.sin(angle) * kick,
			vy: vy - Math.cos(angle) * kick,
			angle,
			sway: 0,
			age: 0,
			seed: Math.random(),
			left: weapon.life,
			target: null,
			power: 1,
			through: null
		};
		this.shots.push(shot);
		if (weapon.smoke)
			this.smokes.push({
				shot,
				trail: new Trail(smokeTrail(weapon.smoke)),
				left: weapon.smoke.life
			});
		return shot;
	}

	/** The first ship on the way from one place to another, and where it's met. */
	private shipOn(
		from: Place,
		to: Place,
		skip: unknown = null,
		past: SeenShip[] = []
	): { ship: string; at: Place } | null {
		const [dx, dy] = [to.x - from.x, to.y - from.y];
		const length = Math.hypot(dx, dy) || 1;
		// Most shots are nowhere near a ship, which saves looking closely.
		const near = this.ships.some((ship) => nearPath(from, to, ship) < ship.size * 0.75 + 20);
		if (!near) return null;
		for (let far = 0; far <= length; far += CHECK_EVERY) {
			const at = { x: from.x + (dx * far) / length, y: from.y + (dy * far) / length };
			const ship = this.finder(at.x, at.y);
			if (ship && ship !== skip && !past.some(({ id }) => id === ship)) return { ship, at };
		}
		return null;
	}

	/** Where a beam fired from `from` ends, and what it hits there. */
	private reach(weapon: Weapon, from: Place, angle: number, rocks: AsteroidRenderer, force = 1) {
		const range = rangeOf(weapon);
		const [ax, ay] = [Math.sin(angle), -Math.cos(angle)];
		const rock = rocks.strike(from.x, from.y, from.x + ax * range, from.y + ay * range);
		const far = rock?.at ?? { x: from.x + ax * range, y: from.y + ay * range };
		const past = weapon.shot === 'mining' ? this.allies() : [];
		const ship =
			weapon.tractor && !weapon.pullsShips ? null : this.shipOn(from, far, null, past);
		const end = ship?.at ?? far;
		if (ship) {
			// Some beams are at their best up close, and others at the end of their reach.
			const [near, most] = weapon.falloff ?? [1, 1];
			const share = force * (near + (most - near) * Math.min(1, away(from, end) / range));
			this.beamHits.push({
				...end,
				weapon,
				rock: null,
				ship: ship.ship,
				angle,
				broke: false,
				share
			});
		} else if (rock) {
			const push = { x: ax * weapon.impact, y: ay * weapon.impact };
			const broke = rocks.damage(rock.rock, weapon.damage.hull * (weapon.rocks ?? 1), push);
			this.beamHits.push({ ...end, weapon, rock: rock.rock, ship: null, angle, broke, share: 1 });
		}
		return {
			weapon,
			x0: from.x,
			y0: from.y,
			x1: end.x,
			y1: end.y,
			length: away(from, end),
			left: weapon.life,
			struck: !!(ship || rock)
		};
	}

	private heldBy(weapon: Weapon): Haul | null {
		if (weapon.salvage) return this.wreck;
		return weapon.pullsShips ? this.pulls : this.haul;
	}

	/** Whether a tractor beam or salvage tool reaches what it should hold. Fixed ones have it somewhere ahead of them. */
	private canHaul({ mount, weapon, facing = 0, arc }: MountedWeapon, from: Place, heading: number) {
		const held = this.heldBy(weapon);
		if (!held || away(from, held) - (held.size ?? 0) / 2 > rangeOf(weapon)) return false;
		const off = Math.abs(shortestTurn(heading + facing, bearing(from, held)));
		const turret = mount === 'turret' || mount === 'heavy';
		return off <= (turret ? Math.min(arc ?? Math.PI, weapon.turret?.arc ?? Math.PI) : HAUL.arc);
	}

	/** A tractor beam on a crate or a ship it's pulling in, which nothing in its way stops. */
	private haulTo(weapon: Weapon, from: Place, angle: number, to: Haul) {
		const end = { x: to.x, y: to.y };
		const ship = to.ship ?? null;
		const hit = { ...end, weapon, rock: null, ship, angle, broke: false, share: 1 };
		this.beamHits.push(ship ? hit : { ...hit, hauls: true });
		return {
			weapon,
			x0: from.x,
			y0: from.y,
			x1: end.x,
			y1: end.y,
			length: away(from, end),
			left: weapon.life,
			struck: true
		};
	}

	/** A repair beam, which ends on the ship it's mending rather than on whatever is in its way. */
	private mendTo(weapon: Weapon, from: Place, angle: number, id: string | null) {
		const ship = this.ships.find((one) => one.id === id);
		const range = rangeOf(weapon);
		const reached = !!ship && away(from, ship) - ship.size / 2 < range;
		const end =
			ship && reached
				? { x: ship.x, y: ship.y }
				: { x: from.x + Math.sin(angle) * range, y: from.y - Math.cos(angle) * range };
		if (ship && reached)
			this.beamHits.push({
				...end,
				weapon,
				rock: null,
				ship: ship.id,
				angle,
				broke: false,
				share: 1
			});
		return {
			weapon,
			x0: from.x,
			y0: from.y,
			x1: end.x,
			y1: end.y,
			length: away(from, end),
			left: weapon.life,
			struck: reached
		};
	}

	/**
	 * Pixels from a place to a ship's shield or hull on the way to its middle, and where that is, or
	 * null when it's more than `most`. Ships the finder doesn't know count as round.
	 */
	private edgeOf(from: Place, ship: SeenShip, most: number): { far: number; at: Place } | null {
		const far = away(from, ship) || 1;
		if (far - ship.size * 0.55 > most) return null;
		const [ux, uy] = [(ship.x - from.x) / far, (ship.y - from.y) / far];
		if (this.finder(ship.x, ship.y) !== ship.id) {
			const edge = Math.max(0, far - ship.size * 0.4);
			return edge > most
				? null
				: { far: edge, at: { x: from.x + ux * edge, y: from.y + uy * edge } };
		}
		for (let step = 0; step <= Math.min(most, far); step += EDGE_EVERY) {
			const at = { x: from.x + ux * step, y: from.y + uy * step };
			if (this.finder(at.x, at.y) === ship.id) return { far: step, at };
		}
		return null;
	}

	/** Whether a shot is within `reach` pixels of what it's after, measured to a ship's own outline. */
	private close(shot: Place, place: Sought, reach: number): boolean {
		if (!place.ship) return away(shot, place) - place.radius < reach;
		return !!this.edgeOf(shot, place.ship, reach);
	}

	/** A flash with no harm in it, as when something is shot down or breaks up. */
	private pop({ x, y, weapon }: Shot): void {
		const blast = 8 + weapon.width * 2.5;
		const boom = { x, y, weapon, blast, left: 0.3, seconds: 0.3, seed: Math.random() };
		this.booms.push(boom);
		this.fresh.push(boom);
	}

	/**
	 * Sets off a blast, which wears down every rock and ship it reaches, the closest ones most, and
	 * stops whatever missiles are in it. `direct` is a ship that it went off against, which has already had its share.
	 */
	private explode(
		shot: Shot,
		rocks: AsteroidRenderer,
		hits: ShotHit[],
		direct: string | null = null
	): void {
		const { x, y, weapon, angle, power } = shot;
		const blast = weapon.blast ?? 0;
		const crunch = this.crunchOf(shot, direct);
		const shown = crunch === undefined ? blast : blast * CRUNCH_BLAST;
		const seconds = Math.max(crunch === undefined ? 0 : 0.9, boomSeconds(shown));
		const seed = Math.random();
		const boom: Boom = { x, y, weapon, blast: shown, left: seconds, seconds, seed, crunch };
		this.booms.push(boom);
		this.fresh.push(boom);
		const share = (edge: number) =>
			power * (weapon.around ? 1 : Math.max(0.2, 1 - Math.max(0, edge) / Math.max(blast, 1)));
		for (const rock of rocks.within(x, y, blast)) {
			const far = away(rock, shot) || 1;
			const part = share(far - rock.radius);
			const push = {
				x: ((rock.x - x) / far) * weapon.impact * part,
				y: ((rock.y - y) / far) * weapon.impact * part
			};
			const broke = rocks.damage(rock, weapon.damage.hull * (weapon.rocks ?? 1) * part, push);
			hits.push({ x: rock.x, y: rock.y, weapon, rock, ship: null, angle, broke, share: part });
		}
		for (const ship of this.ships) {
			if (ship.id === direct) continue;
			// It lands on the side of the ship that faces the blast.
			const edge = this.edgeOf(shot, ship, blast);
			if (!edge) continue;
			hits.push({
				...edge.at,
				weapon,
				rock: null,
				ship: ship.id,
				angle: bearing(shot, ship),
				broke: false,
				share: share(edge.far)
			});
		}
		for (const threat of this.threats) if (away(threat, shot) < blast) threat.dud = true;
	}

	/**
	 * The way a missile, torpedo, mine or bomb was heading if it went off against a shield, which
	 * breaks it up before it can go off properly. Only what it looks like changes.
	 */
	private crunchOf(shot: Shot, direct: string | null): number | undefined {
		const { weapon } = shot;
		const dropped = weapon.guidance === 'bomb';
		if (!weapon.acceleration && !dropped) return undefined;
		if (direct) {
			const shielded = this.ships.find(({ id }) => id === direct)?.shielded;
			return shielded ? shot.angle : undefined;
		}
		if (!dropped) return undefined;
		const fuse = weapon.fuse ?? (weapon.blast ?? 0) * 0.4;
		const ship = this.ships.find((ship) => ship.shielded && !!this.edgeOf(shot, ship, fuse));
		return ship ? bearing(shot, ship) : undefined;
	}

	/** Breaks a shot up into the smaller ones it carries. */
	private split(shot: Shot): void {
		const { into, count, fan } = shot.weapon.splits!;
		const weapon = WEAPONS[into];
		this.pop(shot);
		for (let piece = 0; piece < count; piece++) {
			const angle = shot.angle + fan * (count > 1 ? piece / (count - 1) - 0.5 : 0);
			const stray = (Math.random() * 2 - 1) * weapon.spread;
			const child = this.add(
				weapon,
				shot,
				angle + stray,
				shot.vx * 0.6,
				shot.vy * 0.6,
				weapon.speed * 0.4
			);
			child.target = shot.target;
		}
	}

	/** Where a target is by now, or null if it's gone. */
	private find(target: ShotTarget | null, rocks: AsteroidRenderer): Sought | null {
		if (!target) return null;
		if ('rock' in target) return rocks.has(target.rock) ? target.rock : null;
		if ('threat' in target) {
			const { threat } = target;
			return threat.dud || threat.left <= 0 ? null : { x: threat.x, y: threat.y, radius: 0 };
		}
		const ship = this.ships.find(({ id }) => id === target.ship);
		return ship ? { x: ship.x, y: ship.y, radius: ship.size * 0.35, ship } : null;
	}

	/** Whether a place is far enough ahead of a missile for it to see. */
	private inView({ x, y, angle, weapon }: Shot, place: Place): boolean {
		const off = Math.atan2(place.x - x, y - place.y);
		return Math.abs(shortestTurn(angle, off)) <= (weapon.seeker?.view ?? Math.PI);
	}

	/** Picks what a missile goes after: something coming in if it's made for that, the targeted ship or a hostile one if it can follow those, or else the closest rock if it clears them. */
	private seek(shot: Shot, rocks: AsteroidRenderer): ShotTarget | null {
		const { weapon } = shot;
		const { seeker } = weapon;
		if (!seeker) return null;
		const range = rangeOf(weapon);
		const seen = (place: Place) => away(shot, place) < range && this.inView(shot, place);
		const nearest = <T extends Place>(all: T[]): T | undefined =>
			all.filter(seen).sort((a, b) => away(shot, a) - away(shot, b))[0];
		if (seeker.shots) {
			const threat = nearest(this.threats.filter(({ dud }) => !dud));
			if (threat) return { threat };
		}
		if (seeker.ships) {
			const fits = ({ size }: SeenShip) =>
				size >= seeker.smallest && size <= (seeker.largest ?? Infinity);
			const able = this.ships.filter(
				(one) => fits(one) && away(shot, one) < range * this.sight(one)
			);
			const ship =
				nearest(able.filter(({ id }) => id === this.locked)) ??
				nearest(able.filter(({ hostile }) => hostile));
			if (ship) return { ship: ship.id };
		}
		if (!seeker.rocks || !this.clearsRocks || this.ignoreRocks) return null;
		let rock: Asteroid | null = null;
		for (const one of rocks.within(shot.x, shot.y, range))
			if (one.radius * 2 >= seeker.smallest && this.inView(shot, one))
				if (!rock || away(shot, one) - one.radius < away(shot, rock) - rock.radius) rock = one;
		return rock && { rock };
	}

	/** Whether a missile is flying blind: one already jammed, or one its target's jammer shakes off just now. */
	private jammed(shot: Shot, place: Sought | null, dt: number): boolean {
		if (shot.blind && shot.blind > 0) {
			shot.blind -= dt;
			shot.angle += (shot.veer ?? 0) * dt;
			return true;
		}
		const strength = place?.ship?.jam?.[lockOf(shot.weapon)] ?? 0;
		if (!place || !strength || away(shot, place) > JAMMING.reach) return false;
		if (Math.random() >= strength * JAMMING.rate * dt) return false;
		shot.blind = JAMMING.seconds;
		shot.veer = (Math.random() < 0.5 ? -1 : 1) * JAMMING.veer;
		shot.target = null;
		return true;
	}

	/** Speeds up rockets and missiles, and turns missiles toward what they're after. */
	private steer(shot: Shot, dt: number, rocks: AsteroidRenderer): void {
		const { weapon } = shot;
		if (weapon.sprint) return this.sprint(shot, dt, rocks);
		if (weapon.homing) {
			let place = this.find(shot.target, rocks);
			if (this.jammed(shot, place, dt)) place = null;
			else if (!place || !this.inView(shot, place)) {
				shot.target = this.seek(shot, rocks);
				place = this.find(shot.target, rocks);
			}
			// One thrown out sideways coasts first, then comes around in a widening turn.
			const since = shot.age - (weapon.swirl?.seconds ?? 0);
			const grip = weapon.swirl
				? Math.min(1.6, Math.max(0, since) * 2.4 + (since > 0 ? 0.35 : 0))
				: 1;
			if (place && grip) {
				const turn = shortestTurn(shot.angle, bearing(shot, place));
				shot.angle += Math.sign(turn) * Math.min(Math.abs(turn), weapon.homing * grip * dt);
			}
			// Each swings to its own beat, and straightens out as it closes in.
			const loose = place ? Math.min(1, away(shot, place) / 260) : 1;
			shot.sway = weapon.weave
				? Math.sin(shot.age * 7 + shot.seed * 40) * weapon.weave * loose * Math.min(1, shot.age * 3)
				: 0;
		}
		const heading = shot.angle + shot.sway;
		const [ax, ay] = [Math.sin(heading), -Math.cos(heading)];
		if (weapon.homing) {
			// Missiles fly where they point, rather than skidding sideways after a turn.
			const pace = Math.hypot(shot.vx, shot.vy);
			const coasting = !!weapon.swirl && shot.age < weapon.swirl.seconds;
			const change = coasting ? 0 : weapon.acceleration! * dt;
			// A slow one fired from a fast ship eases down to its own speed.
			const speed =
				pace > weapon.speed
					? Math.max(weapon.speed, pace - change)
					: Math.min(weapon.speed, pace + change);
			[shot.vx, shot.vy] = [ax * speed, ay * speed];
		} else {
			shot.vx += ax * weapon.acceleration! * dt;
			shot.vy += ay * weapon.acceleration! * dt;
		}
	}

	/**
	 * Flies a missile that drifts out of its tube while it turns to where its target will be, then
	 * lights up and goes there in a straight line, too fast to turn again.
	 */
	private sprint(shot: Shot, dt: number, rocks: AsteroidRenderer): void {
		const { weapon } = shot;
		const { delay, speed, acceleration } = weapon.sprint!;
		const pace = Math.hypot(shot.vx, shot.vy);
		if (shot.age >= delay) {
			shot.lit = true;
			const next = Math.min(speed, pace + acceleration * dt);
			[shot.vx, shot.vy] = [Math.sin(shot.angle) * next, -Math.cos(shot.angle) * next];
			return;
		}
		let place = this.find(shot.target, rocks);
		if (this.jammed(shot, place, dt)) place = null;
		else if (!place) {
			shot.target = this.seek(shot, rocks);
			place = this.find(shot.target, rocks);
		}
		if (place) {
			// Where it will be once the missile has lit and crossed the gap.
			const seconds = delay - shot.age + away(shot, place) / speed;
			const { vx = 0, vy = 0 } = place.ship ?? {};
			const there = { x: place.x + vx * seconds, y: place.y + vy * seconds };
			const turn = shortestTurn(shot.angle, bearing(shot, there));
			shot.angle += Math.sign(turn) * Math.min(Math.abs(turn), (weapon.homing ?? 6) * dt);
		}
		// Thrown clear of the ship, it slows to a crawl.
		const slowed = Math.max(weapon.speed, pace * Math.exp(-dt * 2.2));
		[shot.vx, shot.vy] = pace ? [(shot.vx / pace) * slowed, (shot.vy / pace) * slowed] : [0, 0];
	}

	/** Whether a shot with a fuse is close enough to something to go off. */
	private fused(shot: Shot, rocks: AsteroidRenderer): boolean {
		const { weapon } = shot;
		const fuse = weapon.fuse ?? 0;
		if (this.threats.some((threat) => !threat.dud && away(threat, shot) < fuse)) return true;
		const place = this.find(shot.target, rocks);
		if (place) return this.close(shot, place, fuse);
		// One that isn't after anything in particular goes off beside whatever it passes.
		if (weapon.seeker) return false;
		const ship = this.ships.some(
			(one) => (one.hostile || one.id === this.locked) && !!this.edgeOf(shot, one, fuse)
		);
		return ship || (!this.ignoreRocks && rocks.within(shot.x, shot.y, fuse * 0.5).length > 0);
	}

	/** Moves every shot on, and returns those that hit something. */
	step(dt: number, rocks: AsteroidRenderer, findShip?: ShipFinder): ShotHit[] {
		if (findShip) this.finder = findShip;
		const hits: ShotHit[] = this.beamHits;
		this.beamHits = [];
		for (const beam of this.beams) {
			beam.left -= dt;
			if (beam.index >= 0 || !this.home) continue;
			// A drone's, which moves along with the ship it's working on.
			const [dx, dy] = [this.home.vx * dt, this.home.vy * dt];
			beam.x0 += dx;
			beam.x1 += dx;
			beam.y0 += dy;
			beam.y1 += dy;
		}
		this.beams = this.beams.filter(({ left }) => left > 0);
		for (const boom of this.booms) boom.left -= dt;
		this.booms = this.booms.filter(({ left }) => left > 0);
		const flying = this.shots;
		this.shots = [];
		const kept = flying.filter((shot) => this.move(shot, dt, rocks, hits));
		// Anything that broke up on the way added its pieces.
		this.shots = [...kept, ...this.shots];
		return hits;
	}

	/** Flies a repair drone around its own ship, welding every so often. Returns whether it's still at it. */
	private tend(shot: Shot, dt: number, hits: ShotHit[]): boolean {
		const { home } = this;
		const { weapon } = shot;
		shot.left -= dt;
		if (!home || shot.left <= 0 || away(shot, home) > DRONE_LOST) return false;
		const { length } = SHIPS[home.shipClass].stats;
		const around = (shot.seed < 0.5 ? -1 : 1) * shot.age * DRONE_PACE + shot.seed * Math.PI * 4;
		const side = Math.sin(around) * (length * 0.32 + 14);
		const ahead = Math.cos(around) * (length * 0.5 + 14);
		const [sin, cos] = [Math.sin(home.angle), Math.cos(home.angle)];
		const goal = {
			x: home.x + cos * side + sin * ahead,
			y: home.y + sin * side - cos * ahead
		};
		const share = 1 - Math.exp(-dt * 2.5);
		const [dx, dy] = [(goal.x - shot.x) * share, (goal.y - shot.y) * share];
		shot.x += dx + home.vx * dt;
		shot.y += dy + home.vy * dt;
		[shot.vx, shot.vy] = [home.vx, home.vy];
		if (dx || dy) {
			const turn = shortestTurn(shot.angle, Math.atan2(dx, -dy));
			shot.angle += Math.sign(turn) * Math.min(Math.abs(turn), 6 * dt);
		}
		const working = shot.age - DRONE_SETTLES;
		if (working < 0 || Math.floor(working / WELD_EVERY) === Math.floor((working - dt) / WELD_EVERY))
			return true;
		const deep = 0.35 + Math.random() * 0.35;
		const at = { x: shot.x + (home.x - shot.x) * deep, y: shot.y + (home.y - shot.y) * deep };
		this.beams.push({
			weapon: WELD,
			index: -1,
			barrel: 0,
			stray: 0,
			length: away(shot, at),
			x0: shot.x,
			y0: shot.y,
			x1: at.x,
			y1: at.y,
			left: WELD.life,
			struck: true
		});
		hits.push({
			...at,
			weapon,
			rock: null,
			ship: this.owner,
			angle: shot.angle,
			broke: false,
			share: WELD_EVERY / (weapon.life - DRONE_SETTLES)
		});
		return true;
	}

	/** Moves one shot on. Returns whether it's still flying. */
	private move(shot: Shot, dt: number, rocks: AsteroidRenderer, hits: ShotHit[]): boolean {
		const { x, y, weapon } = shot;
		shot.age += dt;
		if (shot.dud) {
			this.pop(shot);
			return false;
		}
		if (weapon.guidance === 'drone') return this.tend(shot, dt, hits);
		if (shot.plot) {
			const past = Math.max(0, shot.age - shot.plot.lands);
			shot.x += shot.vx * (dt - past);
			shot.y += shot.vy * (dt - past);
			if (shot.age < shot.plot.lands) return true;
			this.explode(shot, rocks, hits);
			return false;
		}
		if (weapon.acceleration) this.steer(shot, dt, rocks);
		if (weapon.guidance === 'bomb') {
			const drag = Math.exp(-dt * (weapon.shot === 'mine' ? 1.6 : 0.15));
			shot.vx *= drag;
			shot.vy *= drag;
			shot.x += shot.vx * dt;
			shot.y += shot.vy * dt;
			shot.left -= dt;
			// Armed after a moment, so it doesn't go off on the ship that dropped it.
			const armed = shot.age > 0.6 && !weapon.around;
			const fuse = weapon.fuse ?? (weapon.blast ?? 0) * 0.4;
			const near =
				armed &&
				(rocks.within(shot.x, shot.y, fuse).length > 0 ||
					!!this.finder(shot.x, shot.y) ||
					(!!weapon.fuse && this.ships.some((ship) => !!this.edgeOf(shot, ship, fuse))));
			if (!near && shot.left > 0) return true;
			this.explode(shot, rocks, hits);
			return false;
		}
		const { angle } = shot;
		shot.x += shot.vx * dt;
		shot.y += shot.vy * dt;
		shot.left -= dt;
		if (shot.age < (weapon.arms ?? 0)) return true;
		const from = { x, y };
		// Something coming the other way that it runs into. Missiles pass each other by, unless they're made to stop one.
		const passes = !!weapon.acceleration && !weapon.seeker?.shots;
		for (const threat of passes ? [] : this.threats) {
			if (threat.dud || nearPath(from, shot, threat) > threat.weapon.width + weapon.width + 4)
				continue;
			threat.worn = (threat.worn ?? 0) + 1;
			if (threat.worn >= (threat.weapon.durability ?? 1)) threat.dud = true;
			Object.assign(shot, { x: threat.x, y: threat.y });
			hits.push({
				x: threat.x,
				y: threat.y,
				weapon,
				rock: null,
				ship: null,
				angle,
				broke: false,
				share: 0
			});
			if (weapon.blast) this.explode(shot, rocks, hits);
			return false;
		}
		if (weapon.fuse && shot.age > 0.08 && this.fused(shot, rocks)) {
			this.explode(shot, rocks, hits);
			return false;
		}
		if (weapon.splits) {
			const place = this.find(shot.target, rocks);
			const close = place && this.close(shot, place, weapon.splits.near);
			if (close || shot.left <= 0) {
				this.split(shot);
				return false;
			}
		}
		const rock = rocks.strike(x, y, shot.x, shot.y);
		const struck = rock && rock.rock !== shot.through ? rock : null;
		const past = shot.guard ? this.ships.filter(({ hostile }) => !hostile) : [];
		const ship = this.shipOn(from, struck?.at ?? shot, shot.through, past);
		if (ship) {
			hits.push({
				...ship.at,
				weapon,
				rock: null,
				ship: ship.ship,
				angle,
				broke: false,
				share: shot.power
			});
			if (weapon.blast) {
				Object.assign(shot, ship.at);
				this.explode(shot, rocks, hits, ship.ship);
				return false;
			}
			if (weapon.ricochet && this.ships.find(({ id }) => id === ship.ship)?.shielded)
				return this.glance(shot, ship);
			return this.goesOn(shot, ship.ship);
		}
		if (!struck) {
			if (shot.left > 0) return true;
			if (weapon.blast) this.explode(shot, rocks, hits);
			return false;
		}
		if (weapon.blast) {
			Object.assign(shot, struck.at);
			this.explode(shot, rocks, hits);
			return false;
		}
		const push = {
			x: Math.sin(angle) * weapon.impact * shot.power,
			y: -Math.cos(angle) * weapon.impact * shot.power
		};
		const harm = weapon.damage.hull * (weapon.rocks ?? 1) * shot.power;
		const broke = rocks.damage(struck.rock, harm, push);
		hits.push({
			...struck.at,
			weapon,
			rock: struck.rock,
			ship: null,
			angle,
			broke,
			share: shot.power
		});
		return this.goesOn(shot, struck.rock);
	}

	/** Turns a shot aside off the shield it just hit, with less left in it. Returns whether it flies on. */
	private glance(shot: Shot, { ship, at }: { ship: string; at: Place }): boolean {
		if (shot.power < 0.3 || shot.left <= 0) return false;
		const [least, most] = GLANCE;
		const turn = (least + Math.random() * (most - least)) * (Math.random() < 0.5 ? -1 : 1);
		const pace = Math.hypot(shot.vx, shot.vy);
		shot.angle += turn;
		Object.assign(shot, at, { x0: at.x, y0: at.y, age: 0 });
		[shot.vx, shot.vy] = [Math.sin(shot.angle) * pace, -Math.cos(shot.angle) * pace];
		shot.power *= GLANCE_KEEPS;
		shot.left = Math.min(shot.left, 0.35);
		shot.through = ship;
		return true;
	}

	/** Whether a shot keeps flying after hitting something, as railgun slugs do. */
	private goesOn(shot: Shot, through: Asteroid | string): boolean {
		const { pierce } = shot.weapon;
		if (!pierce || shot.power * pierce < 0.15 || shot.left <= 0) return false;
		shot.power *= pierce;
		shot.through = through;
		return true;
	}

	/** Adds the smoke behind rockets and missiles to this frame's effects, and whatever else its shots give off. */
	smoke(effects: Effects, now: number, dt: number): void {
		const flying = new Set(this.shots);
		this.smokes = this.smokes.filter((smoke) => {
			const { shot, trail } = smoke;
			const { weapon, x, y, vx, vy } = shot;
			const angle = shot.angle + shot.sway;
			const on = flying.has(shot);
			if (!on) smoke.left -= dt;
			if (smoke.left <= 0 || !weapon.smoke) return false;
			trail.style = smokeTrail(weapon.smoke);
			// It comes out of the back, and is carried along a little.
			const [backX, backY] = [
				x - Math.sin(angle) * weapon.length,
				y + Math.cos(angle) * weapon.length
			];
			trail.push(now, backX, backY, vx * 0.04, vy * 0.04, on ? 1 : 0);
			effects.trail(trail, 0, 0, 1, weapon.smoke.color);
			return true;
		});
		for (const { weapon, x, y, vx, vy } of this.shots)
			if (weapon.shot === 'plasma')
				effects.burst(PLASMA_DRIPS, {
					x,
					y,
					vx: vx * 0.5,
					vy: vy * 0.5,
					color: weapon.color,
					count: 40 * dt,
					speed: 60,
					size: weapon.width / 6,
					over: dt
				});
		for (const { weapon, x1, y1, x0, y0, struck } of this.beams)
			if (struck && ['mining', 'lance', 'melt', 'helix'].includes(weapon.shot))
				effects.burst(CUTTING_SPARKS, {
					x: x1,
					y: y1,
					heading: Math.atan2(x0 - x1, y1 - y0),
					color: weapon.color,
					count: 70 * dt,
					speed: 240,
					size: 1,
					over: dt
				});
		for (const { weapon, x, y, angle, vx, vy } of this.puffs) {
			const { smoke, sparks } = MUZZLES[weapon.shot];
			const size = WEAPON_MODELS[weapon.look].flash ?? 1;
			// Launchers blow theirs out of the back.
			const heading = weapon.acceleration ? angle + Math.PI : angle;
			if (smoke)
				effects.burst(BLAST_SMOKE, {
					x,
					y,
					vx,
					vy,
					heading,
					color: [0.3, 0.29, 0.28],
					count: smoke,
					speed: 50 * size,
					size: 0.45 * size
				});
			if (sparks)
				effects.burst(SHOT_SPARKS, {
					x,
					y,
					vx,
					vy,
					heading: angle,
					color: weapon.color,
					count: sparks,
					speed: 260,
					size: 0.8
				});
		}
		this.puffs = [];
		for (const { weapon, x, y, blast } of this.fresh) {
			const fiery = weapon.type === 'explosive';
			effects.burst(BLAST_EMBERS, {
				x,
				y,
				color: weapon.color,
				count: Math.min(90, 6 + blast * (fiery ? 0.5 : 0.25)),
				speed: 80 + blast * 2.2,
				size: 0.7 + blast / 140
			});
			if (fiery)
				effects.burst(BLAST_SMOKE, {
					x,
					y,
					color: [0.2, 0.19, 0.18],
					count: Math.min(40, blast * 0.22),
					speed: 30 + blast * 0.8,
					size: 0.5 + blast / 90
				});
		}
		this.fresh = [];
	}

	/** Adds the light at the barrels that just fired, with the middle of the ship at (0, 0). */
	addFlashes({ lights }: Stage, ship: ShipState, lightSize: number, muzzle: Muzzle): void {
		for (const { weapon: mounted, shot, left } of this.flashes) {
			const { index, weapon } = mounted;
			const size = lightSize * (WEAPON_MODELS[weapon.look].flash ?? 1);
			const aim = this.aimOf(index);
			const [x, y] = muzzle({ ...mounted, aim, recoil: this.recoilOf(index) }, shot);
			drawFlash(lights, x, y, ship.angle + aim, size, weapon, left / FLASH_SECONDS);
		}
	}

	/** Adds the shots, where the middle of the system is at (`cx`, `cy`). */
	addShots(stage: Stage, cx: number, cy: number): void {
		const { lights } = stage;
		const seconds = performance.now() / 1000;
		for (const beam of this.beams) drawBeam(lights, cx, cy, beam, seconds);
		for (const boom of this.booms) drawBoom(stage, cx, cy, boom);
		// Past a point only some of them throw light around, so a storm of slugs costs no more than a volley.
		const every = Math.ceil(this.shots.length / MOST_SHOT_LIGHTS);
		this.shots.forEach((shot, i) => drawShot(stage, cx, cy, shot, i % every === 0));
	}
}
