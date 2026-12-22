import { chatterLine, type ChatterFill, type ChatterKind } from '$lib/data/orbitalVelocity/chatter';
import type { HunterSquad } from '$lib/data/orbitalVelocity/hunters';
import { BAY_INDEX, npcBays, npcFit, type KitId } from '$lib/data/orbitalVelocity/loadouts';
import { weaponsOn, type MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { temperamentOf, type Temperament } from '$lib/data/orbitalVelocity/temperaments';
import {
	ailing,
	isBreaking,
	isDerelict,
	mend,
	partEffects,
	recover,
	takeHit,
	wholeParts,
	type Toughness
} from '$lib/orbitalVelocity/combat';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import { seededRandom } from '$lib/orbitalVelocity/random';
import { freshStrain, type ShieldStrain } from '$lib/orbitalVelocity/shieldStrain';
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
/** How close a hostile ship has to be to the player to come for them unprovoked, in pixels. */
const AMBUSH_REACH = 2200;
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
/** Carriers at least this long launch fighters rather than drones, one for each `FIGHTER_EVERY` px of length. */
const FIGHTERS_FROM = 600;
const FIGHTER_EVERY = 150;
/** The fighters a carrier launches, picked at random, its own carrier fighter most often. */
const WING: ShipClassId[] = ['picket', 'picket', 'azimuth', 'fighter', 'zenith', 'heavy-fighter'];
/** Seconds a craft takes to come out of its bay to full size, and to go back into it. */
const EMERGING = 0.5;
const DOCKING = 0.8;
/** How close a hostile ship has to be for the player's carrier to launch, and how long it stays quiet before calling its craft back, in seconds. */
const ESCORT_REACH = 2500;
const ESCORT_CALM = 5;
/** How often, in seconds, a hostile ship picks again between the player and their craft, and the chance it keeps to the player whatever is closer. */
const MARK_EVERY = 3;
const KEEPS_TO_PLAYER = 0.35;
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
	/** Launchers in its hull that it opens up with in a fight, which aren't drawn. */
	bays: MountedWeapon[];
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
	/** For a craft from a carrier: its bay, in pixels to the carrier's right and ahead of its middle, when it came out, and seconds into docking. */
	bay: [right: number, ahead: number] | null;
	born: number;
	docking: number | null;
	/** For a hostile ship, which of the player and their craft it's going for, and when it picked. */
	mark: string | null;
	marked: number;
	/** Whether it's a craft from the player's own carrier, which fights on their side. */
	friendly: boolean;
	/** For a carrier's craft, whether it stays by the carrier to guard it rather than going after its target. */
	guard: boolean;
	/** Radians per second it tumbles at once it's derelict. */
	tumble: number;
	/** Whether it carries something that mends ships on its side, and whether that's what it's there for. */
	medic: boolean;
	tends: boolean;
	/** The ship a support ship is keeping close to. */
	patient: ShipState | null;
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
	| { kind: 'breaks'; id: string }
	| { kind: 'escort'; out: boolean; fighters: boolean };

/** Whatever launches craft: a carrier nobody is playing, or the player's own. */
interface Hangar {
	id: string;
	shipClass: ShipClassId;
	launched: number;
	nextLaunch: number;
}

/** The player's ship while it can launch craft, and whether they're out. */
interface Escort extends Hangar {
	ship: ShipState;
	name: string;
	/** The ship the player has targeted, which the craft go for first while it's hostile. */
	target: string | null;
	out: boolean;
	/** Whether the player launched them by hand, so they stay out until called back. */
	held: boolean;
	/** Seconds since a hostile ship was last in reach. */
	quiet: number;
}

/** The player, as the ships fighting them see them. */
export interface Foe extends SeenShip {
	vx: number;
	vy: number;
	name: string;
	/** How much of their shield is left, 0 to 1. */
	shield: number;
	/** Whether they have anything left for a repair beam to mend. */
	hurt?: boolean;
	covers: (x: number, y: number) => boolean;
}

const isAngry = ({ mood }: Fighter) => mood === 'fighting' || mood === 'running';
/** A ship that's fighting the player, as against one of the player's own craft. */
const isEnemy = (fighter: Fighter) => isAngry(fighter) && !fighter.friendly;
const isDown = ({ mood }: Fighter) => mood === 'derelict' || mood === 'wrecked';

/** Weapons that can do something to a ship, as against point defense, mining tools and repair beams. */
const attacks = (weapons: MountedWeapon[]) =>
	weapons.filter(({ weapon }) => !['defense', 'mining', 'repair'].includes(useOf(weapon)));

/** How far off the ship it's tending a support ship keeps, in pixels past half that ship's length. */
const TENDING = 110;
/** The share of a ship's shield and hull under which it counts as needing a repair beam. */
const NEEDS_MENDING = 0.97;
/** Radians a ship's shots stray by when its aim is scrambled all the way. */
const SCRAMBLED_AIM = 0.3;

const LAUNCHES = new Set(['rocket', 'missile', 'torpedo', 'bomb']);

/** The share of a carrier's craft that guard it, with point defense, rather than attack. */
const GUARDS = 0.25;
/** How far from their carrier guards go after anything, past its own half length. */
const GUARD_LEASH = 600;
/**
 * Carriers whose craft differ from what their size gives them: smaller ships built around
 * fighters, and how many of their craft guard them.
 */
const WINGS: Partial<Record<ShipClassId, { fighters?: boolean; guards?: number }>> = {
	caravan: { fighters: true, guards: 0.5 },
	caliper: { fighters: true },
	jawbone: { fighters: true, guards: 0 },
	'the-orb': { fighters: true }
};

/**
 * How many craft a carrier has out at once, 0 for ships without a hangar, whether they're fighters
 * rather than drones, and the share of them that guard it.
 */
export function wingOf(shipClass: ShipClassId): {
	most: number;
	fighters: boolean;
	guards: number;
} {
	const { flags, stats } = SHIPS[shipClass];
	if (!flags.canHaveHangarBay) return { most: 0, fighters: false, guards: 0 };
	const wing = WINGS[shipClass];
	const fighters = wing?.fighters ?? stats.length >= FIGHTERS_FROM;
	const each = fighters ? FIGHTER_EVERY : DRONE_EVERY;
	const most = Math.min(MOST_DRONES, Math.max(2, Math.round(stats.length / each)));
	return { most, fighters, guards: wing?.guards ?? GUARDS };
}

/** Where a carrier's craft wait off its side, for the bay it came out of. */
function stationOf(carrier: ShipState, [right, ahead]: [number, number]): { x: number; y: number } {
	return bayPlace(carrier, [right * 2.6, ahead * 1.4]);
}

/** Where a carrier's bay is, at `bay` from its middle. */
function bayPlace(carrier: ShipState, [right, ahead]: [number, number]): { x: number; y: number } {
	const [fx, fy] = [Math.sin(carrier.angle), -Math.cos(carrier.angle)];
	return { x: carrier.x - fy * right + fx * ahead, y: carrier.y + fx * right + fy * ahead };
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
	private escort: Escort | null = null;
	/** Who a ship the server flies is. */
	who: (id: string) => ShipInfo | undefined = () => undefined;

	private fighter(id: string, shipClass: ShipClassId, faction?: FactionId, kit?: KitId): Fighter {
		let known = this.fighters.get(id);
		if (known?.shipClass === shipClass) return known;
		// Comes from the ship's ID, so that everyone sees the same guns on it.
		const random = seededRandom(Number(id.replace(/\D/g, '')) * 7919 + 13);
		const fit = npcFit(shipClass, random, faction, kit);
		const { shield, health, mass } = SHIPS[shipClass].specs;
		const weapons = weaponsOn({ shipClass, ...fit });
		const bays = npcBays(shipClass, random, kit, faction);
		const temperament = temperamentOf(SHIPS[shipClass], faction);
		const armed = attacks(weapons);
		const medic = [...weapons, ...bays].some(({ weapon }) => !!weapon.mends);
		known = {
			id,
			shipClass,
			fit,
			weapons,
			bays,
			armament: armamentOf(weapons),
			temperament,
			sense: new WeaponSense([...weapons, ...bays], SHIPS[shipClass].stats.length),
			shots: new Shots(),
			info: null,
			shield,
			health,
			hull: health,
			breach: 0,
			parts: wholeParts(),
			strain: freshStrain(shield),
			stalled: 0,
			ailments: {},
			burning: { left: 0, rate: 0 },
			mass,
			medic,
			tends: medic && kit === 'support',
			patient: null,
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
			bay: null,
			born: this.time,
			docking: null,
			mark: null,
			marked: -Infinity,
			friendly: false,
			guard: false,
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
		return !!fighter && isEnemy(fighter);
	}

	/** Whether a ship is a craft from the player's own carrier. */
	isEscort(id: string): boolean {
		return !!this.fighters.get(id)?.friendly;
	}

	/**
	 * Tells it about the player's ship each frame, so that one that can carry craft launches them
	 * while hostile ships are close and calls them back once it's quiet. Null while the player is away.
	 */
	carry(player: { id: string; ship: ShipState; name: string; target: string | null } | null): void {
		if (!player || !wingOf(player.ship.shipClass).most) {
			this.recall();
			this.escort = null;
			return;
		}
		const { id, ship, name, target } = player;
		const { escort } = this;
		if (escort?.id === id && escort.shipClass === ship.shipClass)
			Object.assign(escort, { ship, name, target });
		else
			this.escort = {
				id,
				shipClass: ship.shipClass,
				launched: escort?.launched ?? 0,
				nextLaunch: 0,
				ship,
				name,
				target,
				out: false,
				held: false,
				quiet: 0
			};
	}

	/**
	 * Launches the player's craft by hand, to stay out until called back, or calls them back if
	 * they're out. Returns what it did, or null when the player's ship has no hangar.
	 */
	deploy(): 'launched' | 'recalled' | null {
		const escort = this.escort;
		if (!escort) return null;
		if (escort.out) {
			this.recall();
			return 'recalled';
		}
		Object.assign(escort, { out: true, held: true });
		this.events.push({ kind: 'escort', out: true, fighters: wingOf(escort.shipClass).fighters });
		return 'launched';
	}

	/** Calls the player's craft back to their carrier. */
	private recall(): void {
		const escort = this.escort;
		if (!escort?.out) return;
		escort.out = false;
		escort.held = false;
		for (const one of this.craftOf(escort).filter(isAngry)) this.calmDown(one);
		this.events.push({ kind: 'escort', out: false, fighters: wingOf(escort.shipClass).fighters });
	}

	/** How hot each zone of a ship's shield is, once it has been hit. */
	strainOf(id: string): ShieldStrain | null {
		const fighter = this.fighters.get(id);
		return fighter && !isDown(fighter) && fighter.shield > 0 ? (fighter.strain ?? null) : null;
	}

	/** Whether a ship's shield is up. Ships that haven't been in a fight count as shielded. */
	shielded(id: string): boolean {
		const fighter = this.fighters.get(id);
		return !fighter || (fighter.shield > 0 && !isDown(fighter));
	}

	/** Takes one hit of the player's repair beam. */
	mended(id: string, weapon: Weapon, share: number): void {
		const fighter = this.fighters.get(id);
		if (fighter && weapon.mends) mend(fighter, SHIPS[fighter.shipClass].specs, weapon.mends, share);
	}

	/** Pulls a ship flown here along a tractor beam that came in at `angle`, less the heavier it is. */
	tug(id: string, angle: number, pull: number): void {
		const fighter = this.fighters.get(id);
		const ship = fighter?.flown;
		if (!ship || isDown(fighter)) return;
		const change = pull / Math.max(fighter.mass, 1);
		ship.vx -= Math.sin(angle) * change;
		ship.vy += Math.cos(angle) * change;
	}

	/** Which side a ship fights on: the player's, its squad's, its carrier's or its faction's. */
	private sideOf(fighter: Fighter): string {
		if (fighter.friendly) return 'player';
		if (fighter.squad) return fighter.squad;
		const carrier = fighter.carrier && this.fighters.get(fighter.carrier);
		if (carrier) return this.sideOf(carrier);
		return this.infoOf(fighter)?.faction ?? fighter.id;
	}

	/** How much of its shield and hull a ship on `side` has left, 0 to 1, or null for any other ship. */
	private wholeOf(id: string, side: string): number | null {
		const fighter = this.fighters.get(id);
		if (!fighter || isDown(fighter) || fighter.mood === 'gone') return null;
		if (this.sideOf(fighter) !== side) return null;
		const { shield, health } = SHIPS[fighter.shipClass].specs;
		return (fighter.shield + fighter.health) / Math.max(1, shield + health);
	}

	/** The ship a support ship keeps close to: whoever on its side is worst off, or the one it came with. */
	private patientOf(fighter: Fighter, ships: [string, ShipState][]): ShipState | null {
		const side = this.sideOf(fighter);
		let worst: ShipState | null = null;
		let least = NEEDS_MENDING;
		for (const [id, ship] of ships) {
			if (id === fighter.id) continue;
			const whole = this.wholeOf(id, side);
			if (whole !== null && whole < least) [worst, least] = [ship, whole];
		}
		if (worst) return worst;
		if (fighter.friendly) return this.escort?.ship ?? null;
		const lead = [...this.fighters.values()].find(
			(one) => one.id !== fighter.id && one.leads && one.squad === fighter.squad
		);
		return lead?.flown ?? this.routeOf(fighter) ?? null;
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
		around: [string, ShipState][],
		zone?: number
	): HitResult {
		const faction = this.who(id)?.faction ?? this.fighters.get(id)?.info?.faction;
		const fighter = this.fighter(id, ship.shipClass, faction);
		if (fighter.mood === 'wrecked') return { on: 'hull', provoked: false };
		const before = fighter.shield + fighter.health;
		const on = takeHit(fighter, weapon, share, {}, zone);
		if (this.sink(fighter, ship) || fighter.friendly) return { on, provoked: false };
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
	splashed(
		id: string,
		ship: ShipState,
		weapon: Weapon,
		share: number,
		by: string,
		zone?: number
	): HitResult {
		const faction = this.who(id)?.faction ?? this.fighters.get(id)?.info?.faction;
		const fighter = this.fighter(id, ship.shipClass, faction);
		if (fighter.mood === 'wrecked') return { on: 'hull', provoked: false };
		const on = takeHit(fighter, weapon, share, {}, zone);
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
			if (!isEnemy(fighter)) continue;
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

	/**
	 * Has ships of a faction that's hostile here come for the player unprovoked, each within reach
	 * with a `chance`, and their friends close by join in.
	 */
	ambush(
		around: [string, ShipState][],
		player: { x: number; y: number },
		faction: FactionId,
		chance: number
	): void {
		for (const [id, state] of around) {
			if (Math.hypot(state.x - player.x, state.y - player.y) > AMBUSH_REACH) continue;
			if ((this.who(id)?.faction ?? this.fighters.get(id)?.info?.faction) !== faction) continue;
			if (Math.random() >= chance) continue;
			const fighter = this.fighter(id, state.shipClass, faction);
			if (isAngry(fighter) || isDown(fighter) || fighter.mood === 'gone') continue;
			this.engage(fighter, state, 'fighting');
			this.speak(fighter, 'ambush', { always: true });
			this.rally(fighter, state, around);
		}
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
		if (wingOf(fighter.shipClass).fighters && this.craftOf(fighter).some(isAngry))
			this.speak(fighter, 'recalls', { always: true, chance: 0.8 });
		const route = this.routeOf(fighter);
		fighter.mood = route && !route.landed && !route.jumping ? 'returning' : 'leaving';
		fighter.since = 0;
		fighter.settled = 0;
		fighter.grudge = 0;
	}

	/** Where a ship goes back to once it calms down: its route, or for a drone the carrier it came from. */
	private routeOf(fighter: Fighter): ShipState | undefined {
		if (!fighter.carrier) return this.served.get(fighter.id);
		if (fighter.friendly) return fighter.carrier === this.escort?.id ? this.escort.ship : undefined;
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

	/** The craft a carrier has out that haven't docked again. */
	private craftOf(carrier: { id: string }): Fighter[] {
		return [...this.fighters.values()].filter(
			(one) => one.carrier === carrier.id && one.mood !== 'gone'
		);
	}

	/**
	 * Puts a carrier's drones, or on the biggest its fighters, in the air while it's in a fight, one
	 * at a time from alternate sides. Those still on their way back turn around and join in again.
	 */
	private launchDrones(carrier: Fighter, ship: ShipState): void {
		if (carrier.carrier) return;
		const info = this.infoOf(carrier);
		const first = this.launchCraft(carrier, ship, info?.name ?? 'Carrier', info?.faction, false);
		if (first)
			this.speak(carrier, wingOf(carrier.shipClass).fighters ? 'launches-fighters' : 'launches', {
				always: true,
				chance: 0.8
			});
	}

	/** Launches one craft from a hangar, if it's time and there's room. Returns whether it's the first out. */
	private launchCraft(
		carrier: Hangar,
		ship: ShipState,
		name: string,
		faction: FactionId | undefined,
		friendly: boolean
	): boolean {
		const { most, fighters, guards } = wingOf(carrier.shipClass);
		if (!most || this.time < carrier.nextLaunch) return false;
		const craft = this.craftOf(carrier);
		for (const one of craft)
			if (one.mood === 'returning' && one.docking === null && one.flown)
				this.engage(one, one.flown, 'fighting');
		if (craft.length >= most) return false;
		carrier.nextLaunch = this.time + LAUNCH_GAP * (fighters ? 1.6 : 1);
		const n = ++carrier.launched;
		const shipClass = fighters ? WING[Math.floor(Math.random() * WING.length)] : 'drone';
		const id = `${fighters ? 'wing' : 'drone'}-${carrier.id}-${n}`;
		const side = n % 2 ? 1 : -1;
		const { length } = SHIPS[carrier.shipClass].stats;
		const [fx, fy] = [Math.sin(ship.angle), -Math.cos(ship.angle)];
		// Out of the launch lanes along each side.
		const [sx, sy] = [-fy * side, fx * side];
		const bay: [number, number] = [side * length * 0.22, (Math.random() - 0.5) * length * 0.5];
		const state: ShipState = {
			shipClass,
			...bayPlace(ship, bay),
			vx: ship.vx + (sx + fx * 0.3) * LAUNCH_SPEED,
			vy: ship.vy + (sy + fy * 0.3) * LAUNCH_SPEED,
			angle: ship.angle + side * 1.2,
			thrust: true,
			boost: false,
			retro: false,
			landed: null,
			jumping: false
		};
		// Spreads the guards evenly through the launches.
		const guard = Math.round(n * guards) > Math.round((n - 1) * guards);
		const drone = this.fighter(
			id,
			shipClass,
			faction,
			guard ? 'guard' : fighters ? 'wing' : 'drones'
		);
		const kind = `${guard ? 'guard ' : ''}${fighters ? 'fighter' : 'drone'}`;
		drone.info = { name: `${name} ${kind} ${n}`, faction };
		Object.assign(drone, {
			guard,
			carrier: carrier.id,
			bay,
			born: this.time,
			patience: Infinity,
			friendly
		});
		this.engage(drone, state, 'fighting');
		this.events.push({ kind: 'launched', id, ship: drone.flown! });
		return !craft.length;
	}

	/** Has the player's carrier launch while hostile ships are close, and call its craft back once it's quiet. */
	private stepEscort(ships: [string, ShipState][], present: boolean, dt: number): void {
		const escort = this.escort;
		if (!escort) return;
		const { ship } = escort;
		const near = ships.some(([id, state]) => {
			const fighter = this.fighters.get(id);
			return (
				fighter?.mood === 'fighting' &&
				!fighter.friendly &&
				Math.hypot(state.x - ship.x, state.y - ship.y) < ESCORT_REACH
			);
		});
		escort.quiet = near && present ? 0 : escort.quiet + dt;
		const away = !present || !!ship.landed || ship.jumping;
		if (escort.out && (away || (!escort.held && escort.quiet > ESCORT_CALM))) this.recall();
		else if (!escort.out && near && !away) {
			escort.out = true;
			const { fighters } = wingOf(escort.shipClass);
			this.events.push({ kind: 'escort', out: true, fighters });
		}
		if (escort.out) this.launchCraft(escort, ship, escort.name, undefined, true);
	}

	/** The hostile ship a craft of the player's goes for: the one the player has targeted, or the closest. */
	private enemyFor(
		craft: ShipState,
		ships: [string, ShipState][],
		renderer: ShipRenderer
	): Foe | null {
		let best: [string, ShipState] | null = null;
		let nearest = Infinity;
		for (const [id, ship] of ships) {
			const fighter = this.fighters.get(id);
			if (!fighter || fighter.mood !== 'fighting' || fighter.friendly) continue;
			const far = id === this.escort?.target ? -1 : Math.hypot(ship.x - craft.x, ship.y - craft.y);
			if (far < nearest) [best, nearest] = [[id, ship], far];
		}
		return best && this.foeOf(best[0], best[1], renderer);
	}

	/**
	 * What a hostile ship goes for: now and then it picks again between the player and the craft
	 * of theirs that's closest, keeping to the player some of the time whatever is closer.
	 */
	private markFor(
		fighter: Fighter,
		from: ShipState | undefined,
		player: Foe | null,
		ships: [string, ShipState][],
		renderer: ShipRenderer
	): Foe | null {
		if (!player || !from || !isAngry(fighter)) return player;
		const craft = ships.filter(([id]) => {
			const one = this.fighters.get(id);
			return !!one?.friendly && isAngry(one);
		});
		if (!craft.length) return player;
		if (this.time - fighter.marked > MARK_EVERY) {
			fighter.marked = this.time;
			let nearest = Math.hypot(player.x - from.x, player.y - from.y) - player.size / 2;
			fighter.mark = player.id;
			if (Math.random() >= KEEPS_TO_PLAYER)
				for (const [id, ship] of craft) {
					const far = Math.hypot(ship.x - from.x, ship.y - from.y);
					if (far < nearest) [fighter.mark, nearest] = [id, far];
				}
		}
		const marked = craft.find(([id]) => id === fighter.mark);
		return marked ? this.foeOf(marked[0], marked[1], renderer) : player;
	}

	/** A ship nobody is playing, as one fighting it sees it. */
	private foeOf(id: string, ship: ShipState, renderer: ShipRenderer): Foe {
		const fighter = this.fighters.get(id)!;
		const full = SHIPS[fighter.shipClass].specs.shield;
		return {
			id,
			x: ship.x,
			y: ship.y,
			vx: ship.vx,
			vy: ship.vy,
			size: SHIPS[ship.shipClass].stats.length,
			name: this.infoOf(fighter)?.name ?? '',
			shield: full ? fighter.shield / full : 0,
			shielded: fighter.shield > 0,
			covers: (x, y) => renderer.covers(ship, x - ship.x, y - ship.y, fighter.shield > 0)
		};
	}

	/** Whether a guard would have to go too far from its carrier to fight `quarry`, or already has. */
	private leashed(fighter: Fighter, quarry: { x: number; y: number; size: number }): boolean {
		if (!fighter.guard) return false;
		const carrier = this.routeOf(fighter);
		if (!carrier) return false;
		const reach = GUARD_LEASH + SHIPS[carrier.shipClass].stats.length / 2;
		const ship = fighter.flown;
		// One that has swept out too far on a pass comes back before going in again.
		if (ship && Math.hypot(ship.x - carrier.x, ship.y - carrier.y) > reach * 1.5) return true;
		return Math.hypot(quarry.x - carrier.x, quarry.y - carrier.y) - quarry.size / 2 > reach;
	}

	/** How large a craft from a carrier is drawn, as it comes out of its bay and goes back in. 1 for every other ship. */
	scaleOf(id: string): number {
		const craft = this.fighters.get(id);
		if (!craft?.carrier) return 1;
		if (craft.docking !== null) return Math.max(0, 1 - craft.docking / DOCKING);
		return Math.min(1, 0.25 + (0.75 * (this.time - craft.born)) / EMERGING);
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
		const ails = ailing(fighter);
		pilot.cripple(drive * ails.drive, turn);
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
				else if (fighter.patient) {
					// Holds a place of its own beside the ship it's tending.
					const { patient } = fighter;
					const out = TENDING + SHIPS[patient.shipClass].stats.length / 2;
					const around = fighter.born * 2.4 + fighter.id.length;
					pilot.meet(
						ship,
						{
							...patient,
							x: patient.x + Math.sin(around) * out,
							y: patient.y - Math.cos(around) * out,
							size: 0
						},
						dt
					);
				} else if (quarry && !this.leashed(fighter, quarry))
					pilot.fight(ship, quarry, dt, this.time);
				else {
					// Keeps a loose station off its side of the carrier.
					const carrier = fighter.carrier ? this.routeOf(fighter) : undefined;
					if (carrier)
						pilot.meet(
							ship,
							{ ...carrier, ...stationOf(carrier, fighter.bay ?? [0, 0]), size: 0 },
							dt
						);
				}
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
					const bay = bayPlace(route, fighter.bay ?? [0, 0]);
					const off = Math.hypot(bay.x - ship.x, bay.y - ship.y);
					if (fighter.docking === null && off > Math.max(30, pilot.stats.length * 1.2)) {
						pilot.meet(ship, { ...route, ...bay, size: 0 }, dt);
						break;
					}
					// Slides into its bay, keeping up with the carrier, and goes out of sight.
					fighter.docking = (fighter.docking ?? 0) + dt;
					const k = Math.min(1, dt * 6);
					ship.x += (bay.x - ship.x) * k + route.vx * dt;
					ship.y += (bay.y - ship.y) * k + route.vy * dt;
					ship.vx = route.vx;
					ship.vy = route.vy;
					ship.angle += shortestTurn(ship.angle, route.angle) * k;
					ship.thrust = false;
					if (fighter.docking > DOCKING) {
						Object.assign(fighter, { mood: 'gone', flown: null, pilot: null, docking: null });
					}
					return;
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
				// Held out of hyperspace, it can only keep running.
				if (ails.grounded) fighter.since = Math.min(fighter.since, LEAVING - 0.6);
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
		player: Foe | null,
		threats: Threat[],
		rocks: AsteroidRenderer,
		renderer: ShipRenderer
	): ShotHit[] {
		this.time += dt;
		if (player?.name) this.playerName = player.name;
		const here = new Map(ships);
		const hits: ShotHit[] = [];
		this.stepEscort(ships, !!player, dt);
		// Enemy point defense goes for the missiles of the player's craft too.
		const wingThreats: Threat[] = [];
		const enemyThreats: Threat[] = [];
		for (const one of this.fighters.values())
			(one.friendly ? wingThreats : enemyThreats).push(...one.shots.flying());
		for (const fighter of this.fighters.values()) {
			const { shots, shipClass, id, friendly } = fighter;
			recover(fighter, SHIPS[shipClass].specs, dt);
			const carrier = fighter.carrier && this.fighters.get(fighter.carrier);
			if (carrier && !isAngry(carrier) && isAngry(fighter)) this.calmDown(fighter);
			const foe = friendly
				? fighter.flown && this.enemyFor(fighter.flown, ships, renderer)
				: this.markFor(fighter, fighter.flown ?? here.get(id), player, ships, renderer);
			fighter.patient = fighter.tends && isAngry(fighter) ? this.patientOf(fighter, ships) : null;
			this.steer(fighter, foe || null, dt);
			const angry = isAngry(fighter);
			if (!angry)
				fighter.grudge = Math.max(0, fighter.grudge - (fighter.grudge / FORGIVEN) * dt - dt);
			if (!angry && !shots.busy) continue;
			const state = fighter.flown ?? here.get(id);
			// The others nearby can't be aimed at, but a blast still catches them.
			const around = ships.filter(([other]) => other !== id).map(([, ship]) => ship);
			const side = fighter.medic ? this.sideOf(fighter) : '';
			const bystanders: SeenShip[] = ships
				.filter(([other]) => other !== id && other !== foe?.id)
				.map(([other, ship]) => ({
					id: other,
					x: ship.x,
					y: ship.y,
					vx: ship.vx,
					vy: ship.vy,
					size: SHIPS[ship.shipClass].stats.length,
					shielded: this.shielded(other),
					mend: !!side && (this.wholeOf(other, side) ?? 1) < NEEDS_MENDING
				}));
			// The player's own craft can mend the player too.
			if (friendly && fighter.medic && player?.hurt) bystanders.push({ ...player, mend: true });
			shots.ships = foe ? [{ ...foe, hostile: true }, ...bystanders] : bystanders;
			shots.locked = foe?.id ?? null;
			shots.threats = friendly ? enemyThreats : [...threats, ...wingThreats];
			shots.finder = (x, y) => (foe?.covers(x, y) ? foe.id : null);
			if (state) {
				const fights = angry && !!foe && state.shipClass === shipClass;
				const seen = foe && this.sighting(state, foe, around);
				const backing = fighter.mood === 'running' || fighter.recharging;
				const all = [...fighter.weapons, ...fighter.bays];
				fighter.sense.watch(shots, all, this.time, dt);
				const emptied = fighter.sense.emptied().filter((index) => index < BAY_INDEX);
				if (emptied.length && angry) this.rearm(fighter, state);
				if (fights) this.launchDrones(fighter, state);
				const trigger = {
					guns: fights,
					launchers: fights,
					// Ships that run or recharge only have their turrets and what fires by itself.
					allows: (mounted: MountedWeapon) =>
						!!seen && !(backing && mounted.mount === 'gun') && fighter.sense.wants(mounted, seen)
				};
				const ails = ailing(fighter);
				shots.reloadScale = partEffects(fighter.parts).reload * ails.reload;
				shots.jitter = ails.scrambled * SCRAMBLED_AIM;
				shots.fire(state, fights && !ails.offline ? all : [], trigger, dt, rocks, (weapon, shot) =>
					renderer.muzzle(id, state, weapon, shot)
				);
			}
			for (const hit of shots.step(dt, rocks)) {
				if (hit.weapon.mends) {
					const ally = hit.ship ? this.fighters.get(hit.ship) : undefined;
					if (ally) mend(ally, SHIPS[ally.shipClass].specs, hit.weapon.mends, hit.share);
					else if (hit.ship && hit.ship === player?.id) hits.push({ ...hit, by: id });
					continue;
				}
				if (hit.ship && (friendly || hit.ship !== player?.id)) hits.push({ ...hit, by: id });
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
	hunt(
		squad: HunterSquad,
		near: ShipState,
		distance: number,
		patience = HUNTER_PATIENCE
	): [string, ShipState][] {
		const n = ++this.squads;
		const angle = Math.random() * Math.PI * 2;
		const heading = angle + Math.PI;
		const [fx, fy] = [Math.sin(heading), -Math.cos(heading)];
		const members = [
			{ ship: squad.leader.ship, name: squad.leader.name, kit: squad.leader.kit },
			...squad.wings.flatMap(({ ship, kit, count: [low, high] }) =>
				Array.from({ length: low + Math.floor(Math.random() * (high - low + 1)) }, () => ({
					ship,
					name: '',
					kit
				}))
			)
		];
		const arrived: [string, ShipState][] = members.map(({ ship, name, kit }, i) => {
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
			const fighter = this.fighter(id, ship, 'pirates', kit ?? 'hunters');
			fighter.info = { name: name || `${squad.callsign} ${i + 1}`, faction: 'pirates' };
			fighter.squad = `${squad.id}:${n}`;
			fighter.leads = i === 0;
			fighter.patience = patience;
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

	/** How many squads of hunters are around. */
	get squadsOut(): number {
		const out = new Set<string>();
		for (const { squad, mood } of this.fighters.values())
			if (squad && mood !== 'gone' && mood !== 'derelict' && mood !== 'wrecked') out.add(squad);
		return out.size;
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
		return [...this.fighters.values()].flatMap(({ shots, friendly }) =>
			friendly ? [] : shots.flying()
		);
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
		if (this.escort) Object.assign(this.escort, { out: false, quiet: 0 });
		this.served.clear();
		this.events = [];
	}

	/** Forgets the ships that have left, once nothing they fired is still around. */
	keep(present: (id: string) => boolean): void {
		for (const [id, { shots, flown }] of this.fighters)
			if (!present(id) && !flown && !shots.busy) this.fighters.delete(id);
	}
}
