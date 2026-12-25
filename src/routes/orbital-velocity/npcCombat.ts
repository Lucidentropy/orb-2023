import { chatterLine, type ChatterFill, type ChatterKind } from '$lib/data/orbitalVelocity/chatter';
import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { ESCORTS, escortShipId } from '$lib/data/orbitalVelocity/hiredEscorts';
import type { HunterSquad } from '$lib/data/orbitalVelocity/hunters';
import { fitRandom, npcBays, npcFit, type KitId } from '$lib/data/orbitalVelocity/loadouts';
import { heatSpecsOf, weaponsOn, type MountedWeapon } from '$lib/data/orbitalVelocity/outfits';
import { SHIPS, strengthOf } from '$lib/data/orbitalVelocity/ships';
import { SPECIAL_PILOTS } from '$lib/data/orbitalVelocity/specialPilots';
import {
	pilotSkill,
	temperamentOf,
	type Temperament
} from '$lib/data/orbitalVelocity/temperaments';
import {
	ailing,
	isBreaking,
	isDerelict,
	mend,
	mendsOf,
	partEffects,
	recover,
	takeHit,
	wholeParts,
	type Toughness
} from '$lib/orbitalVelocity/combat';
import { coldHeat, heatEffects, heatShare, warmByFiring } from '$lib/orbitalVelocity/heat';
import { shortestTurn } from '$lib/orbitalVelocity/flight';
import { freshStrain, type ShieldStrain } from '$lib/orbitalVelocity/shieldStrain';
import type {
	SpawnKill,
	ShipSpawn,
	SandboxShip,
	EscortOrder,
	FactionId,
	SavedEscort,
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
import { npcJamming } from '$lib/data/orbitalVelocity/jamming';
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
/** Pixels a visitor keeps between itself and the player, and seconds it stays with the player out of sight. */
const VISIT_GAP = 110;
const VISIT_ALONE = 15;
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
/** Pixels between an escort and the ship ahead of it in the formation, past half of both their lengths. */
const FORMATION = 50;
/** How far behind their places the player's escorts drop out of hyperspace, in pixels. */
const ESCORTS_ARRIVE = 500;
/** Pixels between ships spawned in the Sandbox, past their length. */
const SPAWN_ROOM = 40;
/** Seconds until ships that jump into the Sandbox are there. */
const JUMP_IN = 2;

/**
 * What a ship is doing about the player. It's flown by the server while calm, and here from the
 * moment it fights or runs until it's back on its route or has jumped away. A ship whose hull is
 * gone is `derelict`, drifting without power, and `wrecked` while it breaks up after that.
 */
export type Mood =
	| 'calm'
	/** Keeping the player company, as someone who came to talk. */
	| 'visiting'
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
	/** What it's here for, when a mission brought it in, and whether it stays until it's dealt with. */
	quest: string | null;
	stays: boolean;
	/** Whether it has ever fought the player. */
	fought: boolean;
	/** The share of its weapons that fire on power, and whether it has backed off to recharge or cool down. */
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
	/** For a ship the player hired or captured: which of their escorts it is, and its place in the formation. */
	wingmate: string | null;
	slot: number;
	/** Where it waits while the escorts are told to hold. */
	post: { x: number; y: number } | null;
	/** Whether a boarding party has already failed to take it. */
	resisted: boolean;
	/** For a carrier's craft, whether it stays by the carrier to guard it rather than going after its target. */
	guard: boolean;
	/** Radians per second it tumbles at once it's derelict. */
	tumble: number;
	/** Whether it carries something that mends ships on its side, and whether that's what it's there for. */
	medic: boolean;
	tends: boolean;
	/** The ship a support ship is keeping close to. */
	patient: ShipState | null;
	/** What it says to being shot at, for a visitor that nothing hurts and that never fights. */
	shrugs: string[] | null;
}

/** What a hit did to a ship: which part took it, and whether that made the ship turn on the player. */
export interface HitResult {
	on: 'shield' | 'hull';
	provoked: boolean;
}

/** Something for the game to show: a line said over the radio, or the flash of a ship jumping. */
export type CombatEvent =
	| { kind: 'said'; id: string; name: string; text: string }
	/** With the `id` of a ship that's leaving the system. */
	| { kind: 'jumped'; x: number; y: number; heading: number; length: number; id?: string }
	/** `look` is what to paint it from, when that isn't its own ID. */
	| { kind: 'launched'; id: string; ship: ShipState; look?: string }
	| { kind: 'disabled'; id: string }
	/** One of the player's escorts got its power back. */
	| { kind: 'restarted'; id: string }
	/** A derelict became one of the player's escorts, under another ID. */
	| { kind: 'taken'; id: string }
	| { kind: 'breaks'; id: string }
	/** Something became of the ships a mission brought in: all of them destroyed or captured, or their leader. */
	| { kind: 'quest'; quest: string; what: 'cleared' | 'leader' }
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
	/** Called to fly beside the player's ship and leave everyone alone. */
	close: boolean;
	/** Sent back to the bays by hand, so they stay there until it has been quiet for a while. */
	kept: boolean;
	/** Seconds since a hostile ship was last in reach. */
	quiet: number;
	/** Whether the player is away, so it only takes back the craft that are still out. */
	away: boolean;
}

/** What the player's own craft are up to, and how many are out of how many there are. */
export interface CraftNow {
	doing: 'docked' | 'out' | 'close' | 'docking';
	out: number;
	most: number;
	fighters: boolean;
}

/** The player's ship, as their escorts follow it. */
export interface Leader {
	ship: ShipState;
	/** The ship the player has targeted, which escorts go for first while it's hostile. */
	target: string | null;
}

/** How one of the player's escorts is doing. */
export interface EscortNow {
	/** Shares left, 0 to 1. */
	shield: number;
	hull: number;
	down: boolean;
}

/** How many ships are flown here and what they're doing, and what has come and gone since arriving. */
export interface Census {
	attacking: number;
	allies: number;
	waiting: number;
	leaving: number;
	/** Craft that carriers have out, whoever's side they're on. */
	craft: number;
	/** Without power or breaking up. */
	down: number;
	spawned: number;
	destroyed: number;
	/** Shots in the air from all of them. */
	shots: number;
}

/** A ship that's flown here, as the Sandbox reports it. Shield and hull are 0 to 1. */
export interface RosterShip {
	id: string;
	name: string;
	ship: ShipClassId;
	side: 'enemy' | 'ally' | 'neutral';
	mood: Mood;
	shield: number;
	hull: number;
	x: number;
	y: number;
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
	weapons.filter(({ weapon }) => !['defense', 'mining', 'repair', 'bots'].includes(useOf(weapon)));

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
const WINGS: Partial<
	Record<ShipClassId, { fighters?: boolean; guards?: number; craft?: ShipClassId[] }>
> = {
	caravan: { fighters: true, guards: 0.5 },
	caliper: { fighters: true },
	jawbone: { fighters: true, guards: 0 },
	'the-orb': { fighters: true },
	// Its works turn out every kind of drone, in this order over and over.
	breakwater: {
		fighters: false,
		craft: ['drone', 'fender-drone', 'drone', 'spar-drone', 'mole-drone']
	}
};

/** What each kind of drone is armed from. Fender drones stay by their carrier as guards. */
const DRONE_KITS: Partial<Record<ShipClassId, KitId>> = {
	'fender-drone': 'screens',
	'spar-drone': 'lances',
	'mole-drone': 'racks'
};

/**
 * How many craft a carrier has out at once, 0 for ships without a hangar, whether they're fighters
 * rather than drones, and the share of them that guard it.
 */
export function wingOf(shipClass: ShipClassId): {
	most: number;
	fighters: boolean;
	guards: number;
	craft?: ShipClassId[];
} {
	const { flags, stats } = SHIPS[shipClass];
	if (!flags.canHaveHangarBay) return { most: 0, fighters: false, guards: 0 };
	const wing = WINGS[shipClass];
	const fighters = wing?.fighters ?? stats.length >= FIGHTERS_FROM;
	const each = fighters ? FIGHTER_EVERY : DRONE_EVERY;
	const most = Math.min(MOST_DRONES, Math.max(2, Math.round(stats.length / each)));
	return { most, fighters, guards: wing?.guards ?? GUARDS, craft: wing?.craft };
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
	private spawned = 0;
	/** Ships on their way into the Sandbox, and when they get there. */
	private due: { spawn: ShipSpawn; near: ShipState; at: number }[] = [];
	/** Ships spawned in the Sandbox, and ships destroyed, since the player arrived. */
	private tally = { spawned: 0, destroyed: 0 };
	/** In the Sandbox, hostile ships can be told to go for the player's allies only. */
	spectated = false;
	/** How many ships each mission brought in, and how many of them are left. */
	private quests = new Map<string, { left: number }>();
	private escort: Escort | null = null;
	/** The player's ship, which their escorts fly with, and the ship the player has targeted. */
	private leader: Leader | null = null;
	/** What the player's escorts have been told to do, and a ship they've been sent after. */
	private orders: EscortOrder = 'engage';
	private sentAfter: string | null = null;
	/** Escorts that were destroyed or left behind, which don't come back. */
	private lost = new Set<string>();
	/** Derelicts the player has just captured, which their new escorts take the place of. */
	private prizes = new Set<string>();
	/** The share of its hull each escort had left in the last system. */
	private worn = new Map<string, number>();
	/** Whether the escorts still have to come out of hyperspace after the player. */
	private arriving = false;
	/** Who a ship the server flies is. */
	who: (id: string) => ShipInfo | undefined = () => undefined;

	private fighter(id: string, shipClass: ShipClassId, faction?: FactionId, kit?: KitId): Fighter {
		let known = this.fighters.get(id);
		if (known?.shipClass === shipClass) return known;
		const random = fitRandom(id);
		const fit = npcFit(shipClass, random, faction, kit);
		const { shield, health, mass } = SHIPS[shipClass].specs;
		const weapons = weaponsOn({ shipClass, ...fit });
		const bays = npcBays(random, kit);
		const temperament = temperamentOf(SHIPS[shipClass], faction);
		// How it flies goes by its guns and turrets, unless it has none.
		const drawn = weapons.filter(({ mount }) => mount !== 'secondary');
		const main = attacks(drawn).length ? drawn : weapons;
		const armed = attacks(main);
		const medic = [...weapons, ...bays].some(({ weapon }) => !!weapon.mends);
		known = {
			id,
			shipClass,
			fit,
			weapons,
			bays,
			armament: armamentOf(main),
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
			heat: coldHeat(heatSpecsOf({ shipClass, ...fit })),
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
			quest: null,
			stays: false,
			fought: false,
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
			wingmate: null,
			slot: 0,
			post: null,
			resisted: false,
			guard: false,
			tumble: 0,
			shrugs: null
		};
		known.shots.owner = id;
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

	/** Whether a ship has had enough of a fight and is getting away from it. */
	isRunning(id: string): boolean {
		const mood = this.fighters.get(id)?.mood;
		return mood === 'running' || mood === 'leaving';
	}

	/** Whether a ship is a craft from any carrier. */
	isCraft(id: string): boolean {
		return !!this.fighters.get(id)?.carrier;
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
		if (player && this.escort && this.escort.shipClass !== player.ship.shipClass) this.disband();
		if (!player || !wingOf(player.ship.shipClass).most) {
			this.recall();
			if (this.escort) this.escort.away = true;
			if (this.escort && !this.craftOf(this.escort).some((one) => !isDown(one))) this.escort = null;
			return;
		}
		const { id, ship, name, target } = player;
		const { escort } = this;
		if (escort?.id === id && escort.shipClass === ship.shipClass)
			Object.assign(escort, { ship, name, target, away: false });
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
				close: false,
				kept: false,
				quiet: 0,
				away: false
			};
	}

	/**
	 * Launches the player's craft by hand, to stay out until called back, or calls them back if
	 * they're out. Returns what it did, or null when the player's ship has no hangar.
	 */
	deploy(): 'launched' | 'recalled' | null {
		const escort = this.escort;
		if (!escort || escort.away) return null;
		if (escort.out) {
			this.recall();
			escort.kept = true;
			return 'recalled';
		}
		Object.assign(escort, { out: true, held: true, kept: false });
		this.events.push({ kind: 'escort', out: true, fighters: wingOf(escort.shipClass).fighters });
		return 'launched';
	}

	/** Has the player's craft fly close beside them, or sends them back out. Returns whether they're close now. */
	callClose(): boolean {
		const escort = this.escort;
		if (!escort?.out) return false;
		escort.close = !escort.close;
		return escort.close;
	}

	/** What the player's craft are doing, or null when their ship has no hangar. */
	craftNow(): CraftNow | null {
		const escort = this.escort;
		if (!escort) return null;
		const { most, fighters } = wingOf(escort.shipClass);
		const out = this.craftOf(escort).filter((one) => !isDown(one)).length;
		const doing = escort.out ? (escort.close ? 'close' : 'out') : out ? 'docking' : 'docked';
		return { doing, out, most, fighters };
	}

	/** Takes the player's craft away with the ship they came from, once the player flies another. */
	private disband(): void {
		for (const craft of this.craftOf(this.escort!))
			Object.assign(craft, { mood: 'gone', flown: null, pilot: null, docking: null });
		Object.assign(this.escort!, { out: false, held: false, close: false });
	}

	/** Calls the player's craft back to their carrier. */
	private recall(): void {
		const escort = this.escort;
		if (!escort?.out) return;
		Object.assign(escort, { out: false, held: false, close: false });
		for (const one of this.craftOf(escort).filter(isAngry)) this.calmDown(one);
		this.events.push({ kind: 'escort', out: false, fighters: wingOf(escort.shipClass).fighters });
	}

	/**
	 * Keeps the ships the player hired or captured flying with them. In space, those that aren't
	 * there yet turn up: out of hyperspace after a jump, in place of a derelict that was just
	 * captured, or beside the player. In port they land too, and one that's no longer the player's
	 * goes its own way.
	 */
	follow(roster: SavedEscort[], leader: Leader, where: 'space' | 'port' | 'away'): void {
		this.leader = leader;
		const mine = new Set(roster.map(({ id }) => id));
		for (const fighter of this.fighters.values()) {
			if (!fighter.wingmate) continue;
			const there = fighter.mood !== 'gone' && fighter.mood !== 'wrecked';
			if (!mine.has(fighter.wingmate)) {
				fighter.wingmate = null;
				if (there && !isDown(fighter)) Object.assign(fighter, { mood: 'leaving', since: 0 });
			} else if (where === 'port' && there) fighter.docking ??= 0;
		}
		if (where !== 'space') return;
		roster.forEach((mate, slot) => {
			if (this.lost.has(mate.id)) return;
			const known = this.fighters.get(escortShipId(mate));
			if (known && known.mood !== 'gone') known.slot = slot;
			else this.join(mate, slot);
		});
		this.arriving = false;
	}

	/** Puts one of the player's escorts in the system. */
	private join(mate: SavedEscort, slot: number): void {
		if (!this.leader) return;
		const leader = this.leader.ship;
		const id = escortShipId(mate);
		this.fighters.delete(id);
		const fighter = this.fighter(id, mate.shipClass, mate.faction);
		fighter.info = { name: mate.name, faction: mate.faction };
		Object.assign(fighter, {
			wingmate: mate.id,
			slot,
			friendly: true,
			patience: Infinity,
			born: this.time
		});
		const worn = this.worn.get(mate.id);
		if (worn !== undefined) fighter.health = Math.max(1, fighter.hull * worn);
		const prize = this.prizes.delete(mate.look) ? this.fighters.get(mate.look) : undefined;
		let state: ShipState;
		if (prize?.flown) {
			// The derelict itself, with a new crew aboard and its power back on.
			state = { ...prize.flown, thrust: false };
			fighter.health = fighter.hull * ESCORTS.capturedHull;
			fighter.shield = 0;
			fighter.born = -Infinity;
			Object.assign(prize, { mood: 'gone', flown: null, pilot: null });
			this.events.push({ kind: 'taken', id: prize.id });
			this.dealtWith(prize);
		} else {
			const spot = this.spotOf(fighter, true) ?? leader;
			const [fx, fy] = [Math.sin(leader.angle), -Math.cos(leader.angle)];
			const [back, speed] = this.arriving ? [ESCORTS_ARRIVE, ARRIVAL] : [0, 0];
			state = {
				shipClass: mate.shipClass,
				x: spot.x - fx * back,
				y: spot.y - fy * back,
				vx: leader.vx + fx * speed,
				vy: leader.vy + fy * speed,
				angle: leader.angle,
				thrust: this.arriving,
				boost: false,
				retro: false,
				landed: null,
				jumping: false
			};
			if (this.arriving) {
				fighter.born = -Infinity;
				const { length } = SHIPS[mate.shipClass].stats;
				this.events.push({ kind: 'jumped', x: state.x, y: state.y, heading: leader.angle, length });
			}
		}
		this.engage(fighter, state, 'fighting');
		this.events.push({ kind: 'launched', id, ship: fighter.flown!, look: mate.look });
	}

	/** An escort's place: behind the player and out to one side, or where it was told to wait. */
	private spotOf(fighter: Fighter, formed = false): Quarry | null {
		if (!this.leader) return null;
		if (!formed && this.orders === 'hold' && fighter.post)
			return { ...fighter.post, vx: 0, vy: 0, size: 0 };
		const { ship } = this.leader;
		const row = Math.ceil((fighter.slot + 1) / 2);
		const side = fighter.slot % 2 ? -1 : 1;
		const lengths = SHIPS[ship.shipClass].stats.length + SHIPS[fighter.shipClass].stats.length;
		const room = FORMATION + lengths / 2;
		const place = bayPlace(ship, [side * row * room * 0.8, -row * room]);
		return { ...place, vx: ship.vx, vy: ship.vy, size: 0 };
	}

	/** The player's escorts that are in the system, flying or not. */
	private wingmates(): Fighter[] {
		return [...this.fighters.values()].filter(
			(one) => one.wingmate && one.mood !== 'gone' && one.mood !== 'wrecked'
		);
	}

	/** What the player's escorts have been told to do. Told to hold, each waits where it is now. */
	get order(): EscortOrder {
		return this.orders;
	}

	set order(order: EscortOrder) {
		this.orders = order;
		this.sentAfter = null;
		for (const one of this.wingmates())
			one.post = order === 'hold' && one.flown ? { x: one.flown.x, y: one.flown.y } : null;
	}

	/** Sends the player's escorts after a ship, hostile or not. Returns whether there's anyone to send. */
	sendAfter(id: string, ship: ShipState, faction?: FactionId): boolean {
		const target = this.fighter(id, ship.shipClass, faction);
		if (target.friendly || target.shrugs || isDown(target) || target.mood === 'gone') return false;
		if (!this.wingmates().some((one) => !isDown(one))) return false;
		this.order = 'engage';
		this.sentAfter = id;
		return true;
	}

	/** Which of the player's escorts a ship is, by the escort's own ID, or null for any other ship. */
	wingmateOf(id: string): string | null {
		return this.fighters.get(id)?.wingmate ?? null;
	}

	/** How each of the player's escorts in the system is doing, by the escort's own ID. */
	escortsNow(): Record<string, EscortNow> {
		const now: Record<string, EscortNow> = {};
		for (const one of this.wingmates()) {
			const { shield, health } = SHIPS[one.shipClass].specs;
			now[one.wingmate!] = {
				shield: shield ? Math.max(0, one.shield) / shield : 0,
				hull: Math.max(0, one.health) / health,
				down: isDown(one)
			};
		}
		return now;
	}

	/** Has the player's escorts jump out after them. */
	jumpOut(): void {
		this.wear();
		for (const one of this.wingmates())
			if (!isDown(one) && one.flown) Object.assign(one, { mood: 'leaving', since: 0 });
	}

	/** Notes how much hull each escort has left, to bring into the next system. */
	private wear(): void {
		for (const one of this.wingmates())
			if (!isDown(one)) this.worn.set(one.wingmate!, Math.max(0, one.health) / one.hull);
	}

	/** The escorts that have no power as the player jumps away, by their own IDs. They're left behind. */
	strand(): string[] {
		const left = this.wingmates()
			.filter(isDown)
			.map((one) => one.wingmate!);
		for (const id of left) this.lost.add(id);
		return left;
	}

	/**
	 * Whether a derelict can be taken as an escort: not one of the player's own, not a carrier's
	 * craft, and not one that has already fought a boarding party off.
	 */
	capturable(id: string): boolean {
		const fighter = this.fighters.get(id);
		return (
			fighter?.mood === 'derelict' && !fighter.friendly && !fighter.carrier && !fighter.resisted
		);
	}

	/** A boarding party failed to take a ship, which doesn't get tried again. */
	resist(id: string): void {
		const fighter = this.fighters.get(id);
		if (fighter) fighter.resisted = true;
	}

	/** Marks a derelict as captured, so the escort that comes of it takes its place. */
	claim(id: string): void {
		this.prizes.add(id);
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

	private mend(fighter: Fighter, weapon: Weapon, share: number): void {
		const { specs, stats } = SHIPS[fighter.shipClass];
		const mends = mendsOf(weapon, specs.health, stats.length);
		if (mends) mend(fighter, specs, mends, share);
	}

	/** Takes one hit of the player's repair beam. */
	mended(id: string, weapon: Weapon, share: number): void {
		const fighter = this.fighters.get(id);
		if (fighter) this.mend(fighter, weapon, share);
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

	/** Whether a ship is flown here, or was until it left or was lost, so the server can't say when it goes. */
	flies(id: string): boolean {
		const fighter = this.fighters.get(id);
		return !!fighter && (!!fighter.flown || fighter.mood === 'gone');
	}

	/** Takes a ship that has broken up out of the game. Whatever is left of it is no longer a ship. */
	destroyed(id: string): void {
		const fighter = this.fighters.get(id);
		if (!fighter || fighter.mood === 'gone') return;
		Object.assign(fighter, { mood: 'gone', flown: null, pilot: null });
		this.tally.destroyed++;
		if (fighter.wingmate) this.lost.add(fighter.wingmate);
		this.dealtWith(fighter);
	}

	/** Counts a ship that a mission or siege brought in as destroyed or captured. */
	private dealtWith(fighter: Fighter): void {
		const quest = fighter.quest && this.quests.get(fighter.quest);
		if (!fighter.quest || !quest) return;
		if (fighter.leads) this.events.push({ kind: 'quest', quest: fighter.quest, what: 'leader' });
		if (--quest.left <= 0)
			this.events.push({ kind: 'quest', quest: fighter.quest, what: 'cleared' });
	}

	/** The mission a ship was brought in by, if it leads the ships that mission brought. */
	leaderOf(id: string): string | null {
		const fighter = this.fighters.get(id);
		return fighter?.leads ? fighter.quest : null;
	}

	/** Whether a ship has fought the player at some point, as against one that only ran or drifted. */
	fought(id: string): boolean {
		return !!this.fighters.get(id)?.fought;
	}

	/** Whether the ships a mission brought in have turned up in this system. */
	onQuest(quest: string): boolean {
		return this.quests.has(quest);
	}

	/** How much of its shield and hull a ship has left, 0 to 1, once it has been in a fight. */
	conditionOf(id: string): { shield: number; hull: number; heat: number } | null {
		const fighter = this.fighters.get(id);
		if (!fighter) return null;
		const { shield, health } = SHIPS[fighter.shipClass].specs;
		const heat = heatShare(fighter.heat);
		const whole = fighter.shield >= shield && fighter.health >= health && !heat;
		if (whole && !isAngry(fighter)) return null;
		return { shield: shield ? fighter.shield / shield : 0, hull: fighter.health / health, heat };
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
			fighter.pilot = new NpcPilot(
				fighter.shipClass,
				tactic,
				fighter.armament,
				pilotSkill(fighter.id, SHIPS[fighter.shipClass], fighter.info?.faction)
			);
		fighter.mood = mood;
		fighter.fought ||= mood === 'fighting' && !fighter.friendly;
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
		if (fighter.shrugs) {
			this.shrugOff(fighter);
			return { on: 'shield', provoked: false };
		}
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
		if (fighter.shrugs) return { on: 'shield', provoked: false };
		const on = takeHit(fighter, weapon, share, {}, zone);
		if (this.sink(fighter, ship)) return { on, provoked: false };
		const shooter = this.fighters.get(by);
		if (!isAngry(fighter) && shooter)
			this.speak(fighter, 'splashed', { friend: this.infoOf(shooter)?.name, chance: 0.7 });
		return { on, provoked: false };
	}

	private shrugOff(fighter: Fighter): void {
		const { shrugs, info } = fighter;
		if (!shrugs?.length || !info || this.time - fighter.spoke < QUIET) return;
		const text = shrugs[Math.floor(Math.random() * shrugs.length)];
		this.events.push({ kind: 'said', id: fighter.id, name: info.name, text });
		fighter.spoke = this.lastLine = this.time;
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

	/**
	 * Everyone after the player leaves, as when they've destroyed the player's ship. That goes for a
	 * mission's ships too, which otherwise stay, but not for ships put in the Sandbox. With a `quest`, only the ships it
	 * brought in.
	 */
	callOff(quest?: string): void {
		for (const fighter of this.fighters.values()) {
			if (quest && fighter.quest !== quest) continue;
			if (fighter.quest) fighter.stays = false;
			fighter.grudge = 0;
			if (isEnemy(fighter)) this.breakOff(fighter);
		}
	}

	/** Has ships that lost the player, and have just found them again, go back to what they were doing. */
	resume(ids: Set<string>, around: [string, ShipState][]): void {
		for (const [id, state] of around) {
			const fighter = ids.has(id) && this.fighters.get(id);
			if (!fighter || isAngry(fighter) || isDown(fighter) || fighter.mood === 'gone') continue;
			if (fighter.friendly || fighter.wingmate) continue;
			this.engage(fighter, state, fighter.temperament.runs > 0.5 ? 'running' : 'fighting');
		}
	}

	/**
	 * A ship takes offence at something said to it, and fights or runs as it would if it had been
	 * fired on. Returns whether it turned on the player.
	 */
	provoke(id: string, ship: ShipState, around: [string, ShipState][]): boolean {
		const faction = this.who(id)?.faction ?? this.fighters.get(id)?.info?.faction;
		const fighter = this.fighter(id, ship.shipClass, faction);
		if (isAngry(fighter) || isDown(fighter) || fighter.friendly || fighter.mood === 'gone')
			return false;
		if (fighter.shrugs) return false;
		const runs = Math.random() < fighter.temperament.runs;
		this.engage(fighter, ship, runs ? 'running' : 'fighting');
		this.speak(fighter, runs ? 'runs' : 'provoked', { always: true });
		this.rally(fighter, ship, around);
		return true;
	}

	/** Whether a ship that's after the player would take money to leave. One a mission brought in won't. */
	bribable(id: string): boolean {
		const fighter = this.fighters.get(id);
		return !!fighter && isEnemy(fighter) && !fighter.stays && !fighter.quest;
	}

	/** A ship was paid to leave, and takes the rest of its squad, or the others of its faction, with it. */
	paidOff(id: string): void {
		const paid = this.fighters.get(id);
		if (!paid) return;
		const faction = this.infoOf(paid)?.faction;
		for (const fighter of this.fighters.values()) {
			if (!isEnemy(fighter) || fighter.stays || fighter.quest) continue;
			const withIt = paid.squad
				? fighter.squad === paid.squad
				: !fighter.squad && this.infoOf(fighter)?.faction === faction;
			if (fighter !== paid && !withIt) continue;
			fighter.grudge = 0;
			this.breakOff(fighter);
		}
	}

	/** Leaves the fight: hunters jump out, the rest go back to their route. */
	private breakOff(fighter: Fighter): void {
		if (fighter.stays) return;
		if (fighter.squad) {
			fighter.mood = 'leaving';
			fighter.since = 0;
		} else this.calmDown(fighter);
	}

	/**
	 * Has ships of a faction that's hostile here come for the player unprovoked, each within reach
	 * with a `chance`, and their friends close by join in. With `warships`, only those that fight
	 * for a living start it. None of them do while the player's side is more than their faction's
	 * law has them take on, like the MaxOdds of EV's governments.
	 */
	ambush(
		around: [string, ShipState][],
		player: { x: number; y: number; shield: number; shipClass: ShipClassId },
		faction: FactionId,
		chance: number,
		warships = false
	): void {
		const theirs = (id: string) =>
			(this.who(id)?.faction ?? this.fighters.get(id)?.info?.faction) === faction;
		let strength = 0;
		for (const [id, state] of around) {
			if (!theirs(id) || Math.hypot(state.x - player.x, state.y - player.y) > AMBUSH_REACH)
				continue;
			const known = this.fighters.get(id);
			if (known && (isDown(known) || known.mood === 'gone' || known.friendly || known.wingmate))
				continue;
			strength += strengthOf(state.shipClass);
		}
		if (this.playerStrength(player) > strength * FACTIONS[faction].law.odds) return;
		for (const [id, state] of around) {
			if (Math.hypot(state.x - player.x, state.y - player.y) > AMBUSH_REACH) continue;
			if (!theirs(id)) continue;
			if (Math.random() >= chance) continue;
			const fighter = this.fighter(id, state.shipClass, faction);
			if (isAngry(fighter) || isDown(fighter) || fighter.mood === 'gone') continue;
			if (fighter.friendly || fighter.wingmate) continue;
			if (warships && !['warship', 'raider'].includes(fighter.temperament.id)) continue;
			this.engage(fighter, state, 'fighting');
			this.speak(fighter, 'ambush', { always: true });
			this.rally(fighter, state, around);
		}
	}

	/**
	 * What the player and their escorts count for in a fight. As in EV, a ship counts for less as
	 * its shield goes: 30% of its strength with none left.
	 */
	private playerStrength({
		shield,
		shipClass
	}: {
		shield: number;
		shipClass: ShipClassId;
	}): number {
		const fit = (share: number) => 0.3 + 0.7 * Math.max(0, Math.min(1, share));
		let strength = strengthOf(shipClass) * fit(shield);
		for (const mate of this.wingmates()) {
			if (isDown(mate) || mate.mood === 'gone') continue;
			const full = SHIPS[mate.shipClass].specs.shield;
			strength += strengthOf(mate.shipClass) * fit(full ? mate.shield / full : 1);
		}
		return strength;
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
		fighter.mood = this.canReturn(fighter, route) ? 'returning' : 'leaving';
		fighter.since = 0;
		fighter.settled = 0;
		fighter.grudge = 0;
	}

	/** Whether a ship can still go back to its route or carrier. The player's own craft follow them into port. */
	private canReturn(fighter: Fighter, route: ShipState | undefined): boolean {
		return !!route && !route.jumping && (!route.landed || (fighter.friendly && !!fighter.carrier));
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
		const { most, fighters, guards, craft: kinds } = wingOf(carrier.shipClass);
		if (!most || this.time < carrier.nextLaunch) return false;
		const craft = this.craftOf(carrier);
		for (const one of craft)
			if (one.mood === 'returning' && one.docking === null && one.flown)
				this.engage(one, one.flown, 'fighting');
		if (craft.length >= most) return false;
		carrier.nextLaunch = this.time + LAUNCH_GAP * (fighters ? 1.6 : 1);
		const n = ++carrier.launched;
		const shipClass = kinds
			? kinds[(n - 1) % kinds.length]
			: fighters
				? WING[Math.floor(Math.random() * WING.length)]
				: 'drone';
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
		const guard = kinds
			? shipClass === 'fender-drone'
			: Math.round(n * guards) > Math.round((n - 1) * guards);
		const kit = DRONE_KITS[shipClass] ?? (guard ? 'guard' : fighters ? 'wing' : 'drones');
		const drone = this.fighter(id, shipClass, faction, kit);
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
		if (escort.quiet > ESCORT_CALM) escort.kept = false;
		const away = !present || !!ship.landed || ship.jumping;
		if (escort.out && (away || (!escort.held && escort.quiet > ESCORT_CALM))) this.recall();
		else if (!escort.out && near && !away && !escort.kept) {
			escort.out = true;
			const { fighters } = wingOf(escort.shipClass);
			this.events.push({ kind: 'escort', out: true, fighters });
		}
		if (escort.out) this.launchCraft(escort, ship, escort.name, undefined, true);
	}

	/**
	 * The ship a craft or escort of the player's goes for: one the escorts were sent after, then the
	 * hostile one the player has targeted, then the closest hostile one. Escorts told to keep
	 * formation or to hold go for nothing.
	 */
	private enemyFor(
		{ flown: craft, wingmate }: Fighter,
		ships: [string, ShipState][],
		renderer: ShipRenderer
	): Foe | null {
		if (!craft || (wingmate ? this.orders !== 'engage' : this.escort?.close)) return null;
		const target = this.leader?.target ?? this.escort?.target;
		let best: [string, ShipState] | null = null;
		let nearest = Infinity;
		for (const [id, ship] of ships) {
			const fighter = this.fighters.get(id);
			if (!fighter || fighter.friendly || isDown(fighter)) continue;
			const sent = !!wingmate && id === this.sentAfter;
			if (!sent && fighter.mood !== 'fighting') continue;
			const far = sent ? -2 : id === target ? -1 : Math.hypot(ship.x - craft.x, ship.y - craft.y);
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
		if (!from || !isAngry(fighter)) return player;
		const craft = ships.filter(([id]) => {
			const one = this.fighters.get(id);
			return !!one?.friendly && isAngry(one);
		});
		if (!craft.length) return player;
		// With the player out of sight, it goes for whoever flies with them.
		const alone = this.spectated ? null : player;
		const lost = !alone && !craft.some(([id]) => id === fighter.mark);
		if (lost || this.time - fighter.marked > MARK_EVERY) {
			fighter.marked = this.time;
			let nearest = alone
				? Math.hypot(alone.x - from.x, alone.y - from.y) - alone.size / 2
				: Infinity;
			fighter.mark = alone?.id ?? null;
			if (!alone || Math.random() >= KEEPS_TO_PLAYER)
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
			jam: npcJamming(id, fighter.shipClass, fighter.info?.faction),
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
		if (!craft?.carrier && !craft?.wingmate) return 1;
		if (craft.docking !== null) return Math.max(0, 1 - craft.docking / DOCKING);
		return Math.min(1, 0.25 + (0.75 * (this.time - craft.born)) / EMERGING);
	}

	private sighting(fighter: Fighter, from: ShipState, foe: Foe, around: ShipState[]): Sighting {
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
			hull: fighter.health / fighter.hull,
			time: this.time
		};
	}

	/** Flies a ship that has left its route for a moment. */
	private steer(fighter: Fighter, foe: Foe | null, dt: number): void {
		const { flown: ship, pilot } = fighter;
		if (ship && fighter.wingmate && fighter.docking !== null) {
			// Lands along with the player, and is patched up there.
			fighter.docking += dt;
			ship.thrust = false;
			if (fighter.docking > DOCKING) {
				this.worn.delete(fighter.wingmate);
				Object.assign(fighter, { mood: 'gone', flown: null, pilot: null, docking: null });
			}
			return;
		}
		if (ship && isDown(fighter)) {
			// Nobody is flying it, so it only drifts and turns over.
			fighter.since += dt;
			ship.x += ship.vx * dt;
			ship.y += ship.vy * dt;
			ship.angle += fighter.tumble * dt;
			const restarts = fighter.wingmate && fighter.mood === 'derelict';
			if (restarts && fighter.since > ESCORTS.restartSeconds) {
				// An escort's crew gets the power back on after a while, as the player's own does.
				fighter.health = fighter.hull * ESCORTS.restartedHull;
				fighter.breach = 0;
				fighter.parts = wholeParts();
				fighter.mood = 'calm';
				this.engage(fighter, ship, 'fighting');
				this.events.push({ kind: 'restarted', id: fighter.id });
			}
			return;
		}
		if (!ship || !pilot) return;
		fighter.since += dt;
		const { drive, turn } = partEffects(fighter.parts);
		const ails = ailing(fighter);
		pilot.cripple(drive * ails.drive, turn * heatEffects(fighter.heat).turn);
		const quarry: Quarry | null = foe && { ...foe };
		const far = quarry ? Math.hypot(quarry.x - ship.x, quarry.y - ship.y) : Infinity;
		ship.thrust = false;
		switch (fighter.mood) {
			case 'fighting': {
				const { charge } = fighter.sense;
				const { over } = fighter.heat;
				const onPower = fighter.powered >= 0.5;
				if (!fighter.recharging && (over || (onPower && charge < LOW_POWER))) {
					fighter.recharging = true;
					this.speak(fighter, over ? 'overheated' : 'recharging', { chance: 0.8 });
				} else if (fighter.recharging && !over && (!onPower || charge > RECHARGED)) {
					fighter.recharging = false;
					this.speak(fighter, 'recharged', { chance: 0.6 });
				}
				const backs = fighter.recharging && !!quarry;
				// Keeps its distance while its power comes back or it cools down, without running off altogether.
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
					const spot = fighter.friendly ? this.spotOf(fighter) : null;
					if (carrier)
						pilot.meet(
							ship,
							{ ...carrier, ...stationOf(carrier, fighter.bay ?? [0, 0]), size: 0 },
							dt
						);
					else if (spot) pilot.meet(ship, spot, dt);
				}
				const outside =
					!quarry || (!backs && far - quarry.size / 2 > fighter.armament.reach * 1.25);
				fighter.chased = outside
					? fighter.chased + dt * (quarry ? 1 : ALONE)
					: Math.max(0, fighter.chased - dt * 2);
				const { breaks } = fighter.temperament;
				const hull = fighter.health / SHIPS[fighter.shipClass].specs.health;
				const alone = !fighter.squad && !fighter.carrier && !fighter.wingmate;
				if (breaks && alone && fighter.shield <= 0 && hull < breaks) {
					this.engage(fighter, ship, 'running');
					this.speak(fighter, 'runs', { always: true });
				} else if (fighter.chased > fighter.patience) this.giveUp(fighter);
				break;
			}
			case 'visiting': {
				fighter.chased = quarry ? 0 : fighter.chased + dt;
				if (fighter.chased > VISIT_ALONE) this.dismiss(fighter.id);
				if (quarry) pilot.accompany(ship, quarry, VISIT_GAP, dt);
				else pilot.meet(ship, { x: ship.x, y: ship.y, vx: 0, vy: 0, size: 0 }, dt);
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
				if (!route || !this.canReturn(fighter, route)) {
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
					const { id } = fighter;
					this.events.push({ kind: 'jumped', x: ship.x, y: ship.y, heading, length, id });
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
		const arrived = this.due.filter(({ at }) => at <= this.time);
		if (arrived.length) {
			this.due = this.due.filter(({ at }) => at > this.time);
			for (const { spawn, near } of arrived) this.placeSpawned(spawn, near);
		}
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
			const burned = !isDown(fighter) && fighter.mood !== 'gone' && isDerelict(fighter);
			const drifting = burned && (fighter.flown ?? here.get(id));
			if (drifting) this.sink(fighter, drifting);
			const carrier = fighter.carrier && this.fighters.get(fighter.carrier);
			if (carrier && !isAngry(carrier) && isAngry(fighter)) this.calmDown(fighter);
			const foe = friendly
				? this.enemyFor(fighter, ships, renderer)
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
				const seen = foe && this.sighting(fighter, state, foe, around);
				const backing = fighter.mood === 'running' || fighter.recharging;
				const all = [...fighter.weapons, ...fighter.bays];
				const heat = heatEffects(fighter.heat);
				fighter.sense.watch(shots, all, this.time, dt, heat.power);
				warmByFiring(fighter.heat, fighter.sense.drawn);
				const emptied = fighter.sense.emptied();
				if (emptied.length && angry) this.rearm(fighter, state);
				if (fights) this.launchDrones(fighter, state);
				const trigger = {
					guns: fights,
					secondaries: fights,
					// Ships that run or recharge only have their turrets and what fires by itself.
					allows: (mounted: MountedWeapon) =>
						!!seen && !(backing && mounted.mount === 'gun') && fighter.sense.wants(mounted, seen)
				};
				const ails = ailing(fighter);
				shots.reloadScale = partEffects(fighter.parts).reload * heat.reload;
				shots.jitter = ails.scrambled * SCRAMBLED_AIM;
				shots.fire(state, fights && !ails.offline ? all : [], trigger, dt, rocks, (weapon, shot) =>
					renderer.muzzle(id, state, weapon, shot)
				);
			}
			for (const hit of shots.step(dt, rocks)) {
				if (hit.weapon.mends || hit.weapon.repairs) {
					const ally = hit.ship ? this.fighters.get(hit.ship) : undefined;
					if (ally) this.mend(ally, hit.weapon, hit.share);
					else if (hit.ship && hit.ship === player?.id) hits.push({ ...hit, by: id });
					continue;
				}
				if (hit.ship && (friendly || hit.ship !== player?.id)) hits.push({ ...hit, by: id });
				else hits.push(hit.ship ? { ...hit, share: hit.share * EASE, by: id } : hit);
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

	/**
	 * Brings a squad of hunters out of hyperspace near the player. Returns the ships, to dress them.
	 * A mission's ships come with a `quest` to report on, their leader's `name`, and may `stay` until
	 * they're dealt with however far the player runs.
	 */
	hunt(
		squad: HunterSquad,
		near: ShipState,
		distance: number,
		patience = HUNTER_PATIENCE,
		{
			quest,
			name: leader,
			stays = false,
			faction = 'pirates'
		}: { quest?: string; name?: string; stays?: boolean; faction?: FactionId } = {}
	): [string, ShipState][] {
		const n = ++this.squads;
		const angle = Math.random() * Math.PI * 2;
		const heading = angle + Math.PI;
		const [fx, fy] = [Math.sin(heading), -Math.cos(heading)];
		const members = [
			{ ship: squad.leader.ship, name: leader ?? squad.leader.name, kit: squad.leader.kit },
			...squad.wings.flatMap(({ ship, kit, count: [low, high] }) =>
				Array.from({ length: low + Math.floor(Math.random() * (high - low + 1)) }, () => ({
					ship,
					name: '',
					kit
				}))
			)
		];
		const gap = Math.max(WEDGE, ...members.map(({ ship }) => SHIPS[ship].stats.length * 0.6));
		const arrived: [string, ShipState][] = members.map(({ ship, name, kit }, i) => {
			const id = `hunter-${n}-${i}`;
			// A loose wedge behind the leader.
			const [back, across] = [Math.ceil(i / 2) * gap, (i % 2 ? -1 : 1) * Math.ceil(i / 2) * gap];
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
			const fighter = this.fighter(id, ship, faction, kit ?? 'hunters');
			fighter.info = { name: name || `${squad.callsign} ${i + 1}`, faction };
			fighter.squad = `${squad.id}:${n}`;
			fighter.leads = i === 0;
			fighter.patience = stays ? Infinity : patience;
			fighter.quest = quest ?? null;
			fighter.stays = stays;
			this.engage(fighter, state, 'fighting');
			const { length } = SHIPS[ship].stats;
			this.events.push({ kind: 'jumped', x: state.x, y: state.y, heading, length });
			return [id, fighter.flown!];
		});
		if (quest) this.quests.set(quest, { left: arrived.length });
		const [first, wing] = arrived.map(([id]) => this.fighters.get(id)!);
		this.speak(first, 'hunter-arrives', { always: true });
		if (wing) this.speak(wing, 'hunter-joins', { always: true, chance: 0.6 });
		return arrived;
	}

	/**
	 * Brings someone out of hyperspace who only wants a word with the player: they fly up and stay
	 * beside them until dismissed. Nothing hurts them, and they answer hits with one of `shrugs`.
	 */
	visit(
		{ id: pilot, name, ship: shipClass }: { id: string; name: string; ship: ShipClassId },
		near: ShipState,
		distance: number,
		shrugs: string[]
	): string {
		const id = `visitor-${pilot}-${++this.squads}`;
		const from = Math.random() * Math.PI * 2;
		const heading = from + Math.PI;
		const [fx, fy] = [Math.sin(heading), -Math.cos(heading)];
		const fighter = this.fighter(id, shipClass);
		const flown: ShipState = {
			shipClass,
			x: near.x - fx * distance,
			y: near.y - fy * distance,
			vx: fx * ARRIVAL,
			vy: fy * ARRIVAL,
			angle: heading,
			thrust: true,
			boost: false,
			retro: false,
			landed: null,
			jumping: false
		};
		Object.assign(fighter, {
			info: { name, pilot },
			shrugs,
			mood: 'visiting',
			flown,
			pilot: new NpcPilot(shipClass, 'run', fighter.armament)
		});
		const { length } = SHIPS[shipClass].stats;
		this.events.push({ kind: 'jumped', x: flown.x, y: flown.y, heading, length });
		return id;
	}

	/** Has a visitor jump out. */
	dismiss(id: string): void {
		const fighter = this.fighters.get(id);
		if (fighter?.mood === 'visiting') Object.assign(fighter, { mood: 'leaving', since: 0 });
	}

	/** Puts ships in the Sandbox around `near`, which is read again once those that jump in get there. */
	spawn(spawn: ShipSpawn, near: ShipState): void {
		if (spawn.arrival === 'jump') this.due.push({ spawn, near, at: this.time + JUMP_IN });
		else this.placeSpawned(spawn, near);
	}

	/**
	 * Places spawned ships facing the player: in rows, in a wedge out of hyperspace or all
	 * around. Those that attack or fly with the player never give up, and none has a route.
	 */
	private placeSpawned(
		{ ship, faction, count, stance, arrival, distance, bearing, kit, pilot }: ShipSpawn,
		near: ShipState
	): void {
		const { stats, name } = SHIPS[ship];
		const named = SPECIAL_PILOTS.find((one) => one.id === pilot)?.name;
		const together =
			bearing === undefined ? Math.random() * Math.PI * 2 : (bearing * Math.PI) / 180;
		const room = stats.length + SPAWN_ROOM;
		const start = distance + (SHIPS[near.shipClass].stats.length + stats.length) / 2;
		const across = Math.ceil(Math.sqrt(count));
		const squad = `spawned:${++this.squads}`;
		this.tally.spawned += count;
		const allies = this.allies;
		for (let i = 0; i < count; i++) {
			let row = Math.floor(i / across);
			let side = ((i % across) - (Math.min(across, count - row * across) - 1) / 2) * room;
			let out = start + row * room;
			let angle = together;
			if (arrival === 'jump') {
				// Each row of the wedge has one ship more than the row ahead of it.
				row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2);
				side = (i - (row * (row + 1)) / 2 - row / 2) * room;
				out = start + row * room;
			} else if (arrival === 'random') {
				side = 0;
				out = start * (1 + Math.random() / 2);
				angle = Math.random() * Math.PI * 2;
			}
			const [ox, oy] = [Math.sin(angle), -Math.cos(angle)];
			const speed = arrival === 'jump' && stance !== 'idle' ? ARRIVAL : 0;
			const id = `spawned-${++this.spawned}`;
			const fighter = this.fighter(id, ship, faction ?? undefined, kit);
			Object.assign(fighter, {
				info: { name: named ?? `${name} ${this.spawned}`, pilot, faction: faction ?? undefined },
				patience: Infinity,
				friendly: stance === 'ally',
				slot: allies + i
			});
			if (stance === 'attack') Object.assign(fighter, { squad, stays: true, leads: i === 0 });
			const state: ShipState = {
				shipClass: ship,
				x: near.x + ox * out - oy * side,
				y: near.y + oy * out + ox * side,
				vx: -ox * speed,
				vy: -oy * speed,
				angle: stance === 'ally' ? near.angle : angle + Math.PI,
				thrust: false,
				boost: false,
				retro: false,
				landed: null,
				jumping: false
			};
			if (stance === 'idle') fighter.flown = state;
			else this.engage(fighter, state, 'fighting');
			if (arrival === 'jump') {
				const { x, y } = state;
				const heading = angle + Math.PI;
				this.events.push({ kind: 'jumped', x, y, heading, length: stats.length });
			}
			this.events.push({ kind: 'launched', id, ship: fighter.flown! });
		}
	}

	/** How many ships fight for the player without being hired or launched by them. */
	private get allies(): number {
		return [...this.fighters.values()].filter(
			(one) => one.friendly && !one.carrier && one.mood !== 'gone'
		).length;
	}

	/** Puts one ship in an exact place for the Sandbox, in place of any with the same ID. */
	put({ id, name, ship, pilot, faction, stance, kit, derelict, x, y, angle }: SandboxShip): void {
		this.fighters.delete(id);
		const slot = this.allies;
		const fighter = this.fighter(id, ship, faction ?? undefined, kit);
		Object.assign(fighter, {
			info: { name, pilot, faction: faction ?? undefined },
			patience: Infinity,
			friendly: stance === 'ally',
			slot
		});
		if (stance === 'attack')
			Object.assign(fighter, { squad: `sandbox:${id}`, stays: true, leads: true });
		const state: ShipState = {
			shipClass: ship,
			x,
			y,
			vx: 0,
			vy: 0,
			angle: (angle * Math.PI) / 180,
			thrust: false,
			boost: false,
			retro: false,
			landed: null,
			jumping: false
		};
		if (derelict) {
			Object.assign(fighter, { shield: 0, health: 0 });
			this.sink(fighter, state);
		} else if (stance === 'idle') fighter.flown = state;
		else this.engage(fighter, state, 'fighting');
	}

	/** Takes ships away as if they were never there. */
	remove(ids: string[]): void {
		for (const id of ids) this.fighters.delete(id);
	}

	/** Blows up ships that are flown here. */
	destroy(ids: string[]): void {
		for (const one of this.notOwn())
			if (ids.includes(one.id) && one.mood !== 'wrecked') this.blowUp(one);
	}

	/** Has a ship break up that another pilot destroyed, whether or not it was here before. */
	breakUp(id: string, state: ShipState, info: ShipInfo): void {
		if (this.downOf(id) === 'wrecked' || this.fighters.get(id)?.mood === 'gone') return;
		const fighter = this.fighter(id, state.shipClass, info.faction);
		fighter.info ??= info;
		this.blowUp(Object.assign(fighter, { flown: state }));
	}

	private blowUp(fighter: Fighter & { flown: ShipState }): void {
		const { flown, hull } = fighter;
		Object.assign(flown, { thrust: false, boost: false, retro: false });
		Object.assign(fighter, { mood: 'derelict', pilot: null, shield: 0, health: 0, breach: hull });
		this.sink(fighter, flown);
	}

	/** The ships flown here, apart from the player's escorts and their carrier's craft. */
	private notOwn(): (Fighter & { flown: ShipState })[] {
		return [...this.fighters.values()].filter(
			(one): one is Fighter & { flown: ShipState } =>
				!!one.flown && !one.wingmate && !(one.carrier && one.carrier === this.escort?.id)
		);
	}

	/** Blows up the ship closest to `near`, a random half of them or all of them, sparing the player's own. */
	kill(which: SpawnKill, near: { x: number; y: number }): void {
		if (which === 'all') this.due = [];
		const alive = this.notOwn().filter(({ mood }) => mood !== 'wrecked');
		const order = new Map(
			alive.map((one) => [
				one,
				which === 'one' ? Math.hypot(one.flown.x - near.x, one.flown.y - near.y) : Math.random()
			])
		);
		alive.sort((a, b) => order.get(a)! - order.get(b)!);
		const count = { one: 1, half: Math.ceil(alive.length / 2), all: alive.length }[which];
		for (const fighter of alive.slice(0, count)) this.blowUp(fighter);
	}

	/** Counts the ships flown here, for the Sandbox's window. */
	census(): Census {
		const count: Census = {
			attacking: 0,
			allies: 0,
			waiting: 0,
			leaving: 0,
			craft: 0,
			down: 0,
			shots: 0,
			...this.tally
		};
		for (const { shots } of this.fighters.values()) count.shots += shots.inFlight;
		for (const fighter of this.notOwn()) {
			if (isDown(fighter)) count.down++;
			else if (fighter.carrier) count.craft++;
			else if (fighter.friendly) count.allies++;
			else if (fighter.mood === 'fighting') count.attacking++;
			else if (fighter.mood === 'calm' || fighter.mood === 'visiting') count.waiting++;
			else count.leaving++;
		}
		return count;
	}

	/** Every ship flown here that isn't gone, for the Sandbox's reports. */
	roster(): RosterShip[] {
		return [...this.fighters.values()].flatMap((one): RosterShip[] => {
			const { id, shipClass, flown, mood, friendly, squad } = one;
			if (!flown || mood === 'gone') return [];
			const { shield, health } = SHIPS[shipClass].specs;
			return [
				{
					id,
					name: this.infoOf(one)?.name ?? '',
					ship: shipClass,
					side: friendly ? 'ally' : squad || isAngry(one) ? 'enemy' : 'neutral',
					mood,
					shield: shield ? Math.round((one.shield / shield) * 100) / 100 : 0,
					hull: Math.round((one.health / health) * 100) / 100,
					x: Math.round(flown.x),
					y: Math.round(flown.y)
				}
			];
		});
	}

	/** Who can still fight on each side, and how many are on their way in. */
	standing(): { enemies: number; allies: number; coming: number } {
		let [enemies, allies] = [0, 0];
		for (const one of this.fighters.values()) {
			if (!one.flown || isDown(one) || one.mood === 'gone') continue;
			if (one.friendly) allies++;
			else if (isAngry(one)) enemies++;
		}
		return { enemies, allies, coming: this.due.reduce((sum, { spawn }) => sum + spawn.count, 0) };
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
		if (!fighter || fighter.friendly) return null;
		const fill = { player: this.playerName };
		if (fighter.squad) return chatterLine('hunter-hailed', fighter.temperament.id, fill);
		return isAngry(fighter) ? chatterLine('hailed', fighter.temperament.id, fill) : null;
	}

	/** The factions that have a ship fighting the player, whose station guns join in. */
	angryFactions(): Set<FactionId> {
		const angry = new Set<FactionId>();
		for (const fighter of this.fighters.values()) {
			const faction = this.infoOf(fighter)?.faction;
			if (fighter.mood === 'fighting' && faction && !fighter.squad && !fighter.friendly)
				angry.add(faction);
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
		this.wear();
		this.arriving = true;
		this.sentAfter = null;
		this.prizes.clear();
		this.fighters.clear();
		this.quests.clear();
		this.tally = { spawned: 0, destroyed: 0 };
		this.due = [];
		if (this.escort) Object.assign(this.escort, { out: false, close: false, quiet: 0 });
		this.served.clear();
		this.events = [];
	}

	/** Forgets the ships that have left, once nothing they fired is still around. */
	keep(present: (id: string) => boolean): void {
		for (const [id, { shots, flown }] of this.fighters)
			if (!present(id) && !flown && !shots.busy) this.fighters.delete(id);
	}
}
