import { chatterLine, type ChatterFill, type ChatterKind } from '$lib/data/orbitalVelocity/chatter';
import type { HunterSquad } from '$lib/data/orbitalVelocity/hunters';
import { npcFit, type KitId } from '$lib/data/orbitalVelocity/loadouts';
import { weaponsOn, type MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { temperamentOf, type Temperament } from '$lib/data/orbitalVelocity/temperaments';
import {
	isBreaking,
	isDerelict,
	partEffects,
	recover,
	takeHit,
	wholeParts,
	type Toughness
} from '$lib/orbitalVelocity/combat';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import { seededRandom } from '$lib/orbitalVelocity/random';
import type {
	FactionId,
	ShipClassId,
	ShipFit,
	ShipState,
	Weapon
} from '$lib/types/orbitalVelocity';
import type { AsteroidRenderer } from './asteroidRenderer';
import type { Effects } from './effects/effects';
import { armamentOf, NpcPilot, tacticFor, type Armament, type Quarry } from './npcPilot';
import { drawsPower, useOf, WeaponSense, type Sighting } from './npcWeapons';
import type { ShipRenderer, ShownWeapon } from './shipRenderer';
import { Shots, type SeenShip, type ShotHit, type Threat } from './shots';
import type { Stage } from './stage';

/** The share of its shield and hull that a ship puts up with being shot at before it shoots back. */
const GRACE = 0.06;
/** The least damage that counts as more than an accident. */
const LEAST_GRACE = 10;
/** Seconds for a grudge that didn't come to anything to be forgotten. */
const FORGIVEN = 20;
/** How hard their hits land next to a player's. */
const EASE = 0.5;
/** Ships of the same faction this close to one that's attacked may join in, in pixels. */
const FRIENDS = 1000;
/** Seconds between two lines from one ship, and between any two lines that aren't important. */
const QUIET = 6;
const CHATTER_GAP = 1.5;
/** Pixels a ship that runs has to put between itself and the player before it feels safe. */
const SAFE = 1700;
/** Seconds a ship runs for before it gives up running and goes. */
const RUN_FOR = 25;
/** Seconds a ship that's leaving burns away before it jumps out. */
const LEAVING = 2;
/** Seconds a ship takes to settle back onto its route once it's caught up with it. */
const SETTLE = 1.2;
/** How much faster patience runs out while the player isn't there to fight, as when docked. */
const ALONE = 3;
/** Hunters keep at it longer than anyone. */
const HUNTER_PATIENCE = 45;
/** How fast hunters drop out of hyperspace, in pixels per second, and the room between them. */
const ARRIVAL = 1500;
const WEDGE = 90;
/** The share of its power at which a ship that fights on power backs off, and the share it goes back in at. */
const LOW_POWER = 0.15;
const RECHARGED = 0.65;
/** How far a ship that's recharging keeps from the player, as a share of its reach. */
const STANDOFF = 1.4;
/** Pixels of carrier length for each drone it has out at once, and the most it has out. */
const DRONE_EVERY = 110;
const MOST_DRONES = 10;
/** Seconds between two drones leaving a carrier, and how fast they leave it, in pixels per second. */
const LAUNCH_GAP = 0.35;
const LAUNCH_SPEED = 320;
/** Lines from the ships that lose sight of the player when they fade out, at most. */
const LOST_LINES = 2;
/** Radians per second a derelict of fighter size tumbles at, at most. Bigger ones turn slower. */
const TUMBLE = 0.5;

/**
 * What a ship is doing about the player. It's flown by the server while calm, and here from the
 * moment it fights or runs until it's back on its route or has jumped away. A ship whose hull is
 * gone is `derelict`, drifting without power, and `wrecked` while it breaks up after that.
 */
export type Mood =
	| 'calm'
	| 'fighting'
	| 'running'
	| 'returning'
	| 'leaving'
	| 'derelict'
	| 'wrecked'
	| 'gone';

/** Who a ship is, for what it says and how it's labeled. */
export interface ShipInfo {
	name: string;
	pilot?: string;
	faction?: FactionId;
}

/** A ship that nobody is playing, as far as fighting goes. */
interface Fighter extends Toughness {
	id: string;
	shipClass: ShipClassId;
	fit: ShipFit;
	weapons: MountedWeapon[];
	armament: Armament;
	temperament: Temperament;
	sense: WeaponSense;
	shots: Shots;
	info: ShipInfo | null;
	/** Damage it has taken from the player that it hasn't answered or forgotten yet. */
	grudge: number;
	mood: Mood;
	/** Where it is while it's flown here, or null while the server flies it. */
	flown: ShipState | null;
	pilot: NpcPilot | null;
	/** Seconds the player has been out of its reach. */
	chased: number;
	patience: number;
	/** Seconds since its mood last changed, and since it caught up with its route. */
	since: number;
	settled: number;
	/** When it last said something, in seconds. */
	spoke: number;
	/** The squad it came with, for hunters, which only exist in this browser. */
	squad: string | null;
	leads: boolean;
	/** The share of its weapons that fire on power, and whether it has backed off to recharge. */
	powered: number;
	recharging: boolean;
	/** For a carrier, how many drones it has launched. For a drone, the carrier it came from. */
	launched: number;
	nextLaunch: number;
	carrier: string | null;
	/** Radians per second it tumbles at once it's derelict. */
	tumble: number;
}

/** What a hit did to a ship: which part took it, and whether that made the ship turn on the player. */
export interface HitResult {
	on: 'shield' | 'hull';
	provoked: boolean;
}

/** Something for the game to show: a line said over the radio, or the flash of a ship jumping. */
export type CombatEvent =
	| { kind: 'said'; id: string; name: string; text: string }
	| { kind: 'jumped'; x: number; y: number; heading: number; length: number }
	| { kind: 'launched'; id: string; ship: ShipState }
	| { kind: 'disabled'; id: string }
	| { kind: 'breaks'; id: string };

/** The player, as the ships fighting them see them. */
export interface Foe extends SeenShip {
	vx: number;
	vy: number;
	name: string;
	/** How much of their shield is left, 0 to 1. */
	shield: number;
	covers: (x: number, y: number) => boolean;
}

const isAngry = ({ mood }: Fighter) => mood === 'fighting' || mood === 'running';
const isDown = ({ mood }: Fighter) => mood === 'derelict' || mood === 'wrecked';

/** Weapons that can do something to a ship, as against point defense and mining tools. */
const attacks = (weapons: MountedWeapon[]) =>
	weapons.filter(({ weapon }) => !['defense', 'mining'].includes(useOf(weapon)));

const LAUNCHES = new Set(['rocket', 'missile', 'torpedo', 'bomb']);

/** How many drones a carrier has out at once, or 0 for ships without a hangar. */
function dronesFor(shipClass: ShipClassId): number {
	const { flags, stats } = SHIPS[shipClass];
	if (!flags.canHaveHangarBay) return 0;
	return Math.min(MOST_DRONES, Math.max(2, Math.round(stats.length / DRONE_EVERY)));
}

/**
 * The weapons and the fighting of the ships that nobody is playing. Like the player's own shots,
 * all of it only happens in this browser: a ship that fights is flown here, away from where the
 * server has it, and goes back to its route afterwards. Other players see none of it.
 */
export class NpcCombat {
	private fighters = new Map<string, Fighter>();
	/** Where the server has each ship, to go back to. */
	private served = new Map<string, ShipState>();
	private events: CombatEvent[] = [];
	private time = 0;
	private lastLine = -Infinity;
	private playerName = 'pilot';
	private squads = 0;
	/** Who a ship the server flies is. */
	who: (id: string) => ShipInfo | undefined = () => undefined;

	private fighter(id: string, shipClass: ShipClassId, faction?: FactionId, kit?: KitId): Fighter {
		let known = this.fighters.get(id);
		if (known?.shipClass === shipClass) return known;
		// Comes from the ship's ID, so that everyone sees the same guns on it.
		const random = seededRandom(Number(id.replace(/\D/g, '')) * 7919 + 13);
		const fit = npcFit(shipClass, random, faction, kit);
		const { shield, health } = SHIPS[shipClass].specs;
		const weapons = weaponsOn({ shipClass, ...fit });
		const temperament = temperamentOf(SHIPS[shipClass], faction);
		const armed = attacks(weapons);
		known = {
			id,
			shipClass,
			fit,
			weapons,
			armament: armamentOf(weapons),
			temperament,
			sense: new WeaponSense(weapons, SHIPS[shipClass].stats.length),
			shots: new Shots(),
			info: null,
			shield,
			health,
			hull: health,
			breach: 0,
			parts: wholeParts(),
			stalled: 0,
			grudge: 0,
			mood: 'calm',
			flown: null,
			pilot: null,
			chased: 0,
			patience: temperament.patience,
			since: 0,
			settled: 0,
			spoke: -Infinity,
			squad: null,
			leads: false,
			powered: armed.length
				? armed.filter(({ weapon }) => drawsPower(weapon)).length / armed.length
				: 0,
			recharging: false,
			launched: 0,
			nextLaunch: 0,
			carrier: null,
			tumble: 0
		};
		known.shots.ignoreRocks = true;
		known.shots.careful = true;
		this.fighters.set(id, known);
		return known;
	}

	/** The weapons to draw on a ship, turned as they are. */
	shown(id: string, shipClass: ShipClassId, faction?: FactionId): ShownWeapon[] {
		const { weapons, shots } = this.fighter(id, shipClass, faction);
		return weapons.map((mounted) => ({
			...mounted,
			aim: shots.aimOf(mounted.index),
			recoil: shots.recoilOf(mounted.index)
		}));
	}

	isHostile(id: string): boolean {
		const fighter = this.fighters.get(id);
		return !!fighter && isAngry(fighter);
	}

	/** Whether a ship is a derelict, or breaking up, or neither. */
	downOf(id: string): 'derelict' | 'wrecked' | null {
		const mood = this.fighters.get(id)?.mood;
		return mood === 'derelict' || mood === 'wrecked' ? mood : null;
	}

	/** Takes a ship that has broken up out of the game. Whatever is left of it is no longer a ship. */
	destroyed(id: string): void {
		const fighter = this.fighters.get(id);
		if (!fighter) return;
		Object.assign(fighter, { mood: 'gone', flown: null, pilot: null });
	}

	/** How much of its shield and hull a ship has left, 0 to 1, once it has been in a fight. */
	conditionOf(id: string): { shield: number; hull: number } | null {
		const fighter = this.fighters.get(id);
		if (!fighter) return null;
		const { shield, health } = SHIPS[fighter.shipClass].specs;
		const whole = fighter.shield >= shield && fighter.health >= health;
		if (whole && !isAngry(fighter)) return null;
		return { shield: shield ? fighter.shield / shield : 0, hull: fighter.health / health };
	}

	private infoOf(fighter: Fighter): ShipInfo | null {
		return fighter.info ?? this.who(fighter.id) ?? null;
	}

	/** Has a ship say something, unless it spoke a moment ago. Returns whether it did. */
	private speak(
		fighter: Fighter,
		kind: ChatterKind,
		{
			chance = 1,
			always = false,
			...fill
		}: ChatterFill & { chance?: number; always?: boolean } = {}
	): boolean {
		const name = this.infoOf(fighter)?.name;
		// Drones have nobody aboard to say anything.
		if (!name || fighter.carrier || Math.random() >= chance) return false;
		const quiet = this.time - fighter.spoke < QUIET || this.time - this.lastLine < CHATTER_GAP;
		if (quiet && !always) return false;
		const text = chatterLine(kind, fighter.temperament.id, { player: this.playerName, ...fill });
		this.events.push({ kind: 'said', id: fighter.id, name, text });
		fighter.spoke = this.lastLine = this.time;
		return true;
	}

	/**
	 * Has a ship whose hull has just run out lose its power and drift, and one that has taken more
	 * than that start to break up. Returns whether it's down, so nothing else comes of the hit.
	 */
	private sink(fighter: Fighter, state: ShipState): boolean {
		if (fighter.mood === 'wrecked') return true;
		if (!isDerelict(fighter)) return false;
		if (fighter.mood !== 'derelict') {
			fighter.info = this.infoOf(fighter);
			fighter.flown ??= { ...state, landed: null, jumping: false };
			Object.assign(fighter.flown, { thrust: false, boost: false, retro: false });
			const { length } = SHIPS[fighter.shipClass].stats;
			const way = Math.random() < 0.5 ? -1 : 1;
			const size = Math.min(1, Math.sqrt(60 / length));
			fighter.tumble = way * TUMBLE * (0.3 + 0.7 * Math.random()) * size;
			Object.assign(fighter, { mood: 'derelict', pilot: null, shield: 0, grudge: 0, since: 0 });
			this.events.push({ kind: 'disabled', id: fighter.id });
		}
		if (isBreaking(fighter)) {
			fighter.mood = 'wrecked';
			fighter.since = 0;
			this.events.push({ kind: 'breaks', id: fighter.id });
		}
		return true;
	}

	/** Takes over a ship's flight from the server, to fight or to run. */
	private engage(fighter: Fighter, state: ShipState, mood: 'fighting' | 'running'): void {
		fighter.info = this.infoOf(fighter);
		fighter.flown ??= { ...state, landed: null, jumping: false, boost: false, retro: false };
		const tactic = tacticFor(SHIPS[fighter.shipClass].stats, fighter.armament, mood === 'running');
		if (fighter.pilot?.tactic !== tactic)
			fighter.pilot = new NpcPilot(fighter.shipClass, tactic, fighter.armament);
		fighter.mood = mood;
		fighter.chased = 0;
		fighter.since = 0;
		fighter.settled = 0;
		fighter.recharging = false;
	}

	/**
	 * Takes one of the player's hits off a ship. A little damage it complains about; past that it
	 * fights back or runs, and ships of its faction close by may join in.
	 */
	struck(
		id: string,
		ship: ShipState,
		weapon: Weapon,
		share: number,
		around: [string, ShipState][]
	): HitResult {
		const faction = this.who(id)?.faction ?? this.fighters.get(id)?.info?.faction;
		const fighter = this.fighter(id, ship.shipClass, faction);
		if (fighter.mood === 'wrecked') return { on: 'hull', provoked: false };
		const before = fighter.shield + fighter.health;
		const on = takeHit(fighter, weapon, share);
		if (this.sink(fighter, ship)) return { on, provoked: false };
		const lost = before - fighter.shield - fighter.health;
		fighter.grudge += lost;
		if (isAngry(fighter)) return { on, provoked: false };
		const { shield, health } = SHIPS[ship.shipClass].specs;
		const grace = Math.max(LEAST_GRACE, (shield + health) * GRACE) * fighter.temperament.temper;
		// One that has just broken off doesn't put up with any more.
		const rattled = fighter.mood === 'returning' || fighter.mood === 'leaving';
		if (!rattled && fighter.grudge <= grace) {
			if (lost > 0)
				this.speak(fighter, fighter.grudge > grace * 0.55 ? 'warning' : 'stray', { chance: 0.85 });
			return { on, provoked: false };
		}
		const runs = Math.random() < fighter.temperament.runs;
		this.engage(fighter, ship, runs ? 'running' : 'fighting');
		this.speak(fighter, runs ? 'runs' : 'provoked', { always: true });
		this.rally(fighter, ship, around);
		return { on, provoked: true };
	}

	/**
	 * Takes a blast from another ship nobody is playing off a ship that was close to its target.
	 * It complains to whoever fired, but doesn't turn on anyone.
	 */
	splashed(id: string, ship: ShipState, weapon: Weapon, share: number, by: string): HitResult {
		const faction = this.who(id)?.faction ?? this.fighters.get(id)?.info?.faction;
		const fighter = this.fighter(id, ship.shipClass, faction);
		if (fighter.mood === 'wrecked') return { on: 'hull', provoked: false };
		const on = takeHit(fighter, weapon, share);
		if (this.sink(fighter, ship)) return { on, provoked: false };
		const shooter = this.fighters.get(by);
		if (!isAngry(fighter) && shooter)
			this.speak(fighter, 'splashed', { friend: this.infoOf(shooter)?.name, chance: 0.7 });
		return { on, provoked: false };
	}

	/** Every ship that was after the player loses them and breaks off, as when the player fades out. */
	forget(): void {
		let lines = 0;
		for (const fighter of this.fighters.values()) {
			fighter.grudge = 0;
			if (!isAngry(fighter)) continue;
			if (lines < LOST_LINES && this.speak(fighter, 'lost', { always: true, chance: 0.8 })) lines++;
			this.breakOff(fighter);
		}
	}

	/** Leaves the fight: hunters jump out, the rest go back to their route. */
	private breakOff(fighter: Fighter): void {
		if (fighter.squad) {
			fighter.mood = 'leaving';
			fighter.since = 0;
		} else this.calmDown(fighter);
	}

	/** Ships of the same faction near one that was attacked, which join in as their temperament says. */
	private rally(attacked: Fighter, at: ShipState, around: [string, ShipState][]): void {
		const faction = this.infoOf(attacked)?.faction;
		if (!faction) return;
		let called = false;
		for (const [id, state] of around) {
			if (id === attacked.id || Math.hypot(state.x - at.x, state.y - at.y) > FRIENDS) continue;
			if ((this.who(id)?.faction ?? this.fighters.get(id)?.info?.faction) !== faction) continue;
			const friend = this.fighter(id, state.shipClass, faction);
			if (isAngry(friend) || isDown(friend) || friend.mood === 'gone') continue;
			if (Math.random() >= friend.temperament.joins) continue;
			this.engage(friend, state, 'fighting');
			if (!called)
				called = this.speak(friend, 'joins', {
					friend: this.infoOf(attacked)?.name,
					chance: 0.7,
					always: true
				});
		}
	}

	/** Stops chasing the player: back to its route, or out of the system if it has none here. */
	private giveUp(fighter: Fighter): void {
		if (fighter.squad) {
			for (const other of this.fighters.values())
				if (other.squad === fighter.squad && other.mood !== 'gone') {
					other.mood = 'leaving';
					other.since = 0;
					if (other.leads) this.speak(other, 'hunter-gives-up', { always: true });
				}
			return;
		}
		this.speak(fighter, 'gives-up', { chance: 0.8 });
		this.calmDown(fighter);
	}

	private calmDown(fighter: Fighter): void {
		const route = this.routeOf(fighter);
		fighter.mood = route && !route.landed && !route.jumping ? 'returning' : 'leaving';
		fighter.since = 0;
		fighter.settled = 0;
		fighter.grudge = 0;
	}

	/** Where a ship goes back to once it calms down: its route, or for a drone the carrier it came from. */
	private routeOf(fighter: Fighter): ShipState | undefined {
		if (!fighter.carrier) return this.served.get(fighter.id);
		const carrier = this.fighters.get(fighter.carrier);
		if (!carrier || carrier.mood === 'gone' || carrier.mood === 'leaving' || isDown(carrier))
			return undefined;
		return carrier?.flown ?? this.served.get(fighter.carrier);
	}

	/** A ship whose launcher just ran dry goes on with what it has left, or leaves if that's nothing. */
	private rearm(fighter: Fighter, ship: ShipState): void {
		const left = fighter.weapons.filter(
			(mounted) => !LAUNCHES.has(useOf(mounted.weapon)) || fighter.sense.loaded(mounted)
		);
		if (!attacks(left).length) {
			this.speak(fighter, 'out-of-everything', { always: true });
			this.breakOff(fighter);
			return;
		}
		this.speak(fighter, 'out-of-ammo', { chance: 0.8 });
		fighter.armament = armamentOf(left);
		if (fighter.mood === 'fighting') this.engage(fighter, ship, 'fighting');
	}

	/** Puts a carrier's drones in the air, one at a time from alternate sides, while it's in a fight. */
	private launchDrones(carrier: Fighter, ship: ShipState): void {
		const most = dronesFor(carrier.shipClass);
		if (!most || carrier.carrier || this.time < carrier.nextLaunch) return;
		let out = 0;
		for (const one of this.fighters.values())
			if (one.carrier === carrier.id && one.mood !== 'gone') out++;
		if (out >= most) return;
		carrier.nextLaunch = this.time + LAUNCH_GAP;
		if (!out) this.speak(carrier, 'launches', { always: true, chance: 0.8 });
		const n = ++carrier.launched;
		const id = `drone-${carrier.id}-${n}`;
		const side = n % 2 ? 1 : -1;
		const { length } = SHIPS[carrier.shipClass].stats;
		const [fx, fy] = [Math.sin(ship.angle), -Math.cos(ship.angle)];
		// Out of the launch lanes along each side.
		const [sx, sy] = [-fy * side, fx * side];
		const along = (Math.random() - 0.5) * length * 0.5;
		const state: ShipState = {
			shipClass: 'drone',
			x: ship.x + sx * length * 0.22 + fx * along,
			y: ship.y + sy * length * 0.22 + fy * along,
			vx: ship.vx + (sx + fx * 0.3) * LAUNCH_SPEED,
			vy: ship.vy + (sy + fy * 0.3) * LAUNCH_SPEED,
			angle: ship.angle + side * 1.2,
			thrust: true,
			boost: false,
			retro: false,
			landed: null,
			jumping: false
		};
		const faction = this.infoOf(carrier)?.faction;
		const drone = this.fighter(id, 'drone', faction, 'drones');
		drone.info = { name: `${this.infoOf(carrier)?.name ?? 'Carrier'} drone ${n}`, faction };
		drone.carrier = carrier.id;
		drone.patience = Infinity;
		this.engage(drone, state, 'fighting');
		this.events.push({ kind: 'launched', id, ship: drone.flown! });
	}

	private sighting(from: ShipState, foe: Foe, around: ShipState[]): Sighting {
		const [dx, dy] = [foe.x - from.x, foe.y - from.y];
		return {
			crowd: around.map(
				(ship) =>
					Math.hypot(ship.x - foe.x, ship.y - foe.y) - SHIPS[ship.shipClass].stats.length / 2
			),
			distance: Math.hypot(dx, dy) - foe.size / 2,
			size: foe.size,
			relative: Math.hypot(foe.vx - from.vx, foe.vy - from.vy),
			off: Math.abs(shortestTurn(from.angle, Math.atan2(dx, -dy))),
			shield: foe.shield,
			time: this.time
		};
	}

	/** Flies a ship that has left its route for a moment. */
	private steer(fighter: Fighter, foe: Foe | null, dt: number): void {
		const { flown: ship, pilot } = fighter;
		if (ship && isDown(fighter)) {
			// Nobody is flying it, so it only drifts and turns over.
			fighter.since += dt;
			ship.x += ship.vx * dt;
			ship.y += ship.vy * dt;
			ship.angle += fighter.tumble * dt;
			return;
		}
		if (!ship || !pilot) return;
		fighter.since += dt;
		const { drive, turn } = partEffects(fighter.parts);
		pilot.cripple(drive, turn);
		const quarry: Quarry | null = foe && { ...foe };
		const far = quarry ? Math.hypot(quarry.x - ship.x, quarry.y - ship.y) : Infinity;
		ship.thrust = false;
		switch (fighter.mood) {
			case 'fighting': {
				const { charge } = fighter.sense;
				if (!fighter.recharging && fighter.powered >= 0.5 && charge < LOW_POWER) {
					fighter.recharging = true;
					this.speak(fighter, 'recharging', { chance: 0.8 });
				} else if (fighter.recharging && charge > RECHARGED) {
					fighter.recharging = false;
					this.speak(fighter, 'recharged', { chance: 0.6 });
				}
				const backs = fighter.recharging && !!quarry;
				// Keeps its distance while its power comes back, without running off altogether.
				if (backs && far < fighter.armament.reach * STANDOFF)
					pilot.flee(ship, quarry, dt, this.time);
				else if (backs) pilot.meet(ship, { ...quarry, x: ship.x, y: ship.y, size: 0 }, dt);
				else if (quarry) pilot.fight(ship, quarry, dt, this.time);
				const outside =
					!quarry || (!backs && far - quarry.size / 2 > fighter.armament.reach * 1.25);
				fighter.chased = outside
					? fighter.chased + dt * (quarry ? 1 : ALONE)
					: Math.max(0, fighter.chased - dt * 2);
				const { breaks } = fighter.temperament;
				const hull = fighter.health / SHIPS[fighter.shipClass].specs.health;
				const alone = !fighter.squad && !fighter.carrier;
				if (breaks && alone && fighter.shield <= 0 && hull < breaks) {
					this.engage(fighter, ship, 'running');
					this.speak(fighter, 'runs', { always: true });
				} else if (fighter.chased > fighter.patience) this.giveUp(fighter);
				break;
			}
			case 'running':
				if (quarry) pilot.flee(ship, quarry, dt, this.time);
				if (far > SAFE || fighter.since > RUN_FOR) {
					this.speak(fighter, 'escaped', { chance: 0.6 });
					this.calmDown(fighter);
				}
				break;
			case 'returning': {
				const route = this.routeOf(fighter);
				if (!route || route.landed || route.jumping) {
					fighter.mood = 'leaving';
					fighter.since = 0;
					break;
				}
				const home = Math.hypot(route.x - ship.x, route.y - ship.y);
				if (fighter.carrier) {
					// Back into the hangar, out of sight.
					if (home < SHIPS[route.shipClass].stats.length * 0.3) {
						fighter.mood = 'gone';
						fighter.flown = null;
						fighter.pilot = null;
						return;
					}
					pilot.meet(ship, { ...route, size: 0 }, dt);
					break;
				}
				const near = home < Math.max(60, pilot.stats.length * 0.6);
				if (near || fighter.settled) {
					// Close enough to slide onto where the server has it.
					fighter.settled += dt;
					const k = Math.min(1, dt * 4);
					for (const key of ['x', 'y', 'vx', 'vy'] as const)
						ship[key] += (route[key] - ship[key]) * k;
					ship.angle += shortestTurn(ship.angle, route.angle) * k;
					ship.thrust = route.thrust;
					if (fighter.settled > SETTLE) {
						fighter.flown = null;
						fighter.pilot = null;
						fighter.mood = 'calm';
					}
					return;
				}
				pilot.meet(ship, { ...route, size: 0 }, dt);
				break;
			}
			case 'leaving':
				if (quarry && fighter.since < LEAVING / 2) pilot.flee(ship, quarry, dt, this.time);
				else pilot.leave(ship);
				if (fighter.since > LEAVING) {
					const heading = Math.atan2(ship.vx, -ship.vy);
					const { length } = pilot.stats;
					this.events.push({ kind: 'jumped', x: ship.x, y: ship.y, heading, length });
					fighter.mood = 'gone';
					fighter.flown = null;
					fighter.pilot = null;
					return;
				}
				break;
			case 'calm':
			case 'derelict':
			case 'wrecked':
			case 'gone':
				return;
		}
		pilot.move(ship, dt);
	}

	/**
	 * Flies and recharges every ship that's fighting, and has those that are hostile fire at the
	 * player. `ships` are the ones that can fight just now, `foe` is null when there's nobody to
	 * shoot at, and `threats` are the player's own missiles, which point defense goes for. Returns
	 * what their shots hit.
	 */
	step(
		dt: number,
		ships: [string, ShipState][],
		foe: Foe | null,
		threats: Threat[],
		rocks: AsteroidRenderer,
		renderer: ShipRenderer
	): ShotHit[] {
		this.time += dt;
		if (foe?.name) this.playerName = foe.name;
		const here = new Map(ships);
		const hits: ShotHit[] = [];
		for (const fighter of this.fighters.values()) {
			const { shots, shipClass, id } = fighter;
			recover(fighter, SHIPS[shipClass].specs, dt);
			const carrier = fighter.carrier && this.fighters.get(fighter.carrier);
			if (carrier && !isAngry(carrier) && isAngry(fighter)) this.calmDown(fighter);
			this.steer(fighter, foe, dt);
			const angry = isAngry(fighter);
			if (!angry)
				fighter.grudge = Math.max(0, fighter.grudge - (fighter.grudge / FORGIVEN) * dt - dt);
			if (!angry && !shots.busy) continue;
			const state = fighter.flown ?? here.get(id);
			// The others nearby can't be aimed at, but a blast still catches them.
			const around = ships.filter(([other]) => other !== id).map(([, ship]) => ship);
			const bystanders = ships
				.filter(([other]) => other !== id)
				.map(([other, ship]) => ({
					id: other,
					x: ship.x,
					y: ship.y,
					vx: ship.vx,
					vy: ship.vy,
					size: SHIPS[ship.shipClass].stats.length
				}));
			shots.ships = foe ? [{ ...foe, hostile: true }, ...bystanders] : bystanders;
			shots.locked = foe?.id ?? null;
			shots.threats = threats;
			shots.finder = (x, y) => (foe?.covers(x, y) ? foe.id : null);
			if (state) {
				const fights = angry && !!foe && state.shipClass === shipClass;
				const seen = foe && this.sighting(state, foe, around);
				const backing = fighter.mood === 'running' || fighter.recharging;
				fighter.sense.watch(shots, fighter.weapons, this.time, dt);
				if (fighter.sense.emptied().length && angry) this.rearm(fighter, state);
				if (fights) this.launchDrones(fighter, state);
				const trigger = {
					guns: fights,
					launchers: fights,
					// Ships that run or recharge only have their turrets and what fires by itself.
					allows: (mounted: MountedWeapon) =>
						!!seen && !(backing && mounted.mount === 'gun') && fighter.sense.wants(mounted, seen)
				};
				shots.reloadScale = partEffects(fighter.parts).reload;
				shots.fire(state, fights ? fighter.weapons : [], trigger, dt, rocks, (weapon, shot) =>
					renderer.muzzle(id, state, weapon, shot)
				);
			}
			for (const hit of shots.step(dt, rocks)) {
				if (hit.ship && hit.ship !== foe?.id) hits.push({ ...hit, by: id });
				else hits.push(hit.ship ? { ...hit, share: hit.share * EASE } : hit);
			}
		}
		return hits;
	}

	/**
	 * The ships as they should be shown: those flown here where they are here, those that jumped away
	 * left out, and those only this browser knows of added. `seen` is where the server has them.
	 */
	place(seen: [string, ShipState][]): [string, ShipState][] {
		this.served = new Map(seen);
		const placed: [string, ShipState][] = [];
		for (const [id, state] of seen) {
			const fighter = this.fighters.get(id);
			if (fighter?.mood !== 'gone') placed.push([id, fighter?.flown ?? state]);
		}
		for (const { id, flown } of this.fighters.values())
			if (flown && !this.served.has(id)) placed.push([id, flown]);
		return placed;
	}

	/** The ships flown here, with who they are, so they keep their names when the server forgets them. */
	locals(): [string, ShipInfo][] {
		return [...this.fighters.values()].flatMap((fighter) => {
			const info = fighter.flown && this.infoOf(fighter);
			return info ? [[fighter.id, info]] : [];
		});
	}

	/** Brings a squad of hunters out of hyperspace near the player. Returns the ships, to dress them. */
	hunt(squad: HunterSquad, near: ShipState, distance: number): [string, ShipState][] {
		const n = ++this.squads;
		const angle = Math.random() * Math.PI * 2;
		const heading = angle + Math.PI;
		const [fx, fy] = [Math.sin(heading), -Math.cos(heading)];
		const members = [
			{ ship: squad.leader.ship, name: squad.leader.name },
			...squad.wings.flatMap(({ ship, count: [low, high] }) =>
				Array.from({ length: low + Math.floor(Math.random() * (high - low + 1)) }, () => ({
					ship,
					name: ''
				}))
			)
		];
		const arrived: [string, ShipState][] = members.map(({ ship, name }, i) => {
			const id = `hunter-${n}-${i}`;
			// A loose wedge behind the leader.
			const [back, across] = [
				Math.ceil(i / 2) * WEDGE,
				(i % 2 ? -1 : 1) * Math.ceil(i / 2) * WEDGE
			];
			const state: ShipState = {
				shipClass: ship,
				x: near.x + Math.sin(angle) * distance - fx * back - fy * across,
				y: near.y - Math.cos(angle) * distance - fy * back + fx * across,
				vx: fx * ARRIVAL,
				vy: fy * ARRIVAL,
				angle: heading,
				thrust: true,
				boost: false,
				retro: false,
				landed: null,
				jumping: false
			};
			const fighter = this.fighter(id, ship, 'pirates', 'hunters');
			fighter.info = { name: name || `${squad.callsign} ${i + 1}`, faction: 'pirates' };
			fighter.squad = `${squad.id}:${n}`;
			fighter.leads = i === 0;
			fighter.patience = HUNTER_PATIENCE;
			this.engage(fighter, state, 'fighting');
			const { length } = SHIPS[ship].stats;
			this.events.push({ kind: 'jumped', x: state.x, y: state.y, heading, length });
			return [id, fighter.flown!];
		});
		const [leader, wing] = arrived.map(([id]) => this.fighters.get(id)!);
		this.speak(leader, 'hunter-arrives', { always: true });
		if (wing) this.speak(wing, 'hunter-joins', { always: true, chance: 0.6 });
		return arrived;
	}

	/** Whether a squad of hunters is around. */
	get hunting(): boolean {
		return [...this.fighters.values()].some(({ squad, mood }) => squad && mood !== 'gone');
	}

	/** What a ship that's fighting the player says when hailed, or null when it would just say hello. */
	answer(id: string): string | null {
		const fighter = this.fighters.get(id);
		if (!fighter) return null;
		const fill = { player: this.playerName };
		if (fighter.squad) return chatterLine('hunter-hailed', fighter.temperament.id, fill);
		return isAngry(fighter) ? chatterLine('hailed', fighter.temperament.id, fill) : null;
	}

	/** The factions that have a ship fighting the player, whose station guns join in. */
	angryFactions(): Set<FactionId> {
		const angry = new Set<FactionId>();
		for (const fighter of this.fighters.values()) {
			const faction = this.infoOf(fighter)?.faction;
			if (fighter.mood === 'fighting' && faction && !fighter.squad) angry.add(faction);
		}
		return angry;
	}

	/** What happened since the last time, for the game to show. */
	drain(): CombatEvent[] {
		const events = this.events;
		this.events = [];
		return events;
	}

	/** Everything the hostile ships have in the air that the player could shoot down. */
	threats(): Threat[] {
		return [...this.fighters.values()].flatMap(({ shots }) => shots.flying());
	}

	smoke(effects: Effects, now: number, dt: number): void {
		for (const { shots } of this.fighters.values()) if (shots.busy) shots.smoke(effects, now, dt);
	}

	/** Adds every ship's shots, where the middle of the system is at (`cx`, `cy`). */
	addShots(stage: Stage, cx: number, cy: number): void {
		for (const { shots } of this.fighters.values()) shots.addShots(stage, cx, cy);
	}

	/** The shots of one ship, for the light at its barrels. */
	shotsOf(id: string): Shots | null {
		return this.fighters.get(id)?.shots ?? null;
	}

	/** Forgets every ship, as when leaving the system they're in. */
	clear(): void {
		this.fighters.clear();
		this.served.clear();
		this.events = [];
	}

	/** Forgets the ships that have left, once nothing they fired is still around. */
	keep(present: (id: string) => boolean): void {
		for (const [id, { shots, flown }] of this.fighters)
			if (!present(id) && !flown && !shots.busy) this.fighters.delete(id);
	}
}
