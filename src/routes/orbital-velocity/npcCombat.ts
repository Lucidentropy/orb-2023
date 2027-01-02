import { BEHAVIOR_CLASSES, behaviorOf } from '$lib/data/orbitalVelocity/behaviorClasses';
import { chatterLine, type ChatterFill, type ChatterKind } from '$lib/data/orbitalVelocity/chatter';
import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
import { ESCORTS, escortShipId } from '$lib/data/orbitalVelocity/hiredEscorts';
import { chaseOf } from '$lib/data/orbitalVelocity/formations';
import { commandKitOf } from '$lib/data/orbitalVelocity/commandKits';
import type { HunterSquad } from '$lib/data/orbitalVelocity/hunters';
import { fitRandom, npcBays, npcFit, type KitId } from '$lib/data/orbitalVelocity/loadouts';
import { atOdds } from '$lib/data/orbitalVelocity/law';
import { ELITE, eliteOf } from '$lib/data/orbitalVelocity/elites';
import {
	clearingTurret,
	heatSpecsOf,
	weaponsOn,
	type MountedWeapon
} from '$lib/data/orbitalVelocity/outfits';
import { MOST_CRAFT } from '$lib/data/orbitalVelocity/craftLost';
import { hasStash } from '$lib/data/orbitalVelocity/shakedown';
import { FLAGSHIP, FRESH_WINGS, isFleetCaptain } from '$lib/data/orbitalVelocity/shipCareers';
import { SHIP_KINDS } from '$lib/data/orbitalVelocity/shipKinds';
import { SHIPS, strengthOf } from '$lib/data/orbitalVelocity/ships';
import { SPECIAL_PILOTS, type SpecialPilot } from '$lib/data/orbitalVelocity/specialPilots';
import { WEAPONS } from '$lib/data/orbitalVelocity/weapons';
import {
	pilotSkill,
	temperamentIn,
	type Temperament
} from '$lib/data/orbitalVelocity/temperaments';
import {
	afflict,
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
import { SYSTEM_RADIUS } from '$lib/data/orbitalVelocity/space';
import { coast, keepInSystem, shortestTurn } from '$lib/orbitalVelocity/flight';
import { drag, drift, trail } from '$lib/orbitalVelocity/tow';
import { canHold, Grip, HOLD, holdBack, reelIn } from '$lib/orbitalVelocity/tractor';
import {
	comeAround,
	layOut,
	newWander,
	placeAt,
	roamFrom,
	roamOf,
	turnRateOf,
	wanderFrom,
	type Wander
} from '$lib/orbitalVelocity/formation';
import { hasFlag, MOST_HITS, MOST_SHARED, packFlags } from '$lib/orbitalVelocity/sharedFights';
import { freshStrain, type ShieldStrain } from '$lib/orbitalVelocity/shieldStrain';
import type {
	SpawnKill,
	ShipSpawn,
	SandboxShip,
	BehaviorClassId,
	EscortOrder,
	FactionId,
	FightHit,
	FightMove,
	FightNews,
	FightReport,
	FightShip,
	FightShots,
	FormationId,
	FormationPlace,
	SavedEscort,
	ShipClassId,
	ShipFit,
	ShipSpecs,
	ShipState,
	Weapon
} from '$lib/types/orbitalVelocity';
import type { AsteroidRenderer } from './asteroidRenderer';
import type { Effects } from './effects/effects';
import type { Landing } from './incomingShells';
import { NpcCaptain } from './npcCaptain';
import { armamentOf, NpcPilot, tacticFor, type Armament, type Quarry } from './npcPilot';
import { drawsPower, useOf, WeaponSense, type Sighting } from './npcWeapons';
import { FiringOrders, unharmedRocks } from './otherShots';
import type { ShipRenderer, ShownWeapon } from './shipRenderer';
import { Shots, type Haul, type SeenShip, type ShotHit, type Threat } from './shots';
import { ENERGY, rewardKill, sharesEnergy } from '$lib/orbitalVelocity/energy';
import { npcJamming } from '$lib/data/orbitalVelocity/jamming';
import { sightBetween } from '$lib/data/orbitalVelocity/sizeClasses';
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
const HELPER_PATIENCE = 24;
/** How far from the player a ship that's helping them goes after anyone, in pixels. */
const HELPER_REACH = 2000;
/** How close a hostile ship has to be to the player to come for them unprovoked, in pixels. */
const AMBUSH_REACH = 2200;

interface Spot {
	x: number;
	y: number;
}

/** At most how far off ships look for someone they lost in thick gas, the least share of that, and for how many seconds. */
const LOST = { most: 1500, least: 0.35, seconds: 6 };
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
const MOST_DRONES = MOST_CRAFT;
/** Seconds between two drones leaving a carrier, and how fast they leave it, in pixels per second. */
const LAUNCH_GAP = 0.35;
const LAUNCH_SPEED = 320;
/** Carriers at least this long launch fighters rather than drones, one for each `FIGHTER_EVERY` px of length. */
const FIGHTERS_FROM = 600;
const FIGHTER_EVERY = 150;
/** The fighters a carrier launches, picked at random, its own carrier fighter most often. */
const WING: ShipClassId[] = ['picket', 'picket', 'fighter', 'fighter', 'heavy-fighter'];
/** Seconds a craft takes to come out of its bay to full size, and to go back into it. */
const EMERGING = 0.5;
const DOCKING = 0.8;
/** How close a hostile ship has to be for the player's carrier to launch, and how long it stays quiet before calling its craft back, in seconds. */
const ESCORT_REACH = 2500;
const ESCORT_CALM = 5;
/** How far from a spot they were told to guard the player's craft and escorts go for anyone, and the room between escorts that wait there, in pixels. */
export const WATCH_REACH = 1200;
const WATCH_ROOM = 160;
/** How often, in seconds, a hostile ship picks again between the player and their craft, and the chance it keeps to the player whatever is closer. */
const MARK_EVERY = 3;
const KEEPS_TO_PLAYER = 0.35;
/** How often a mission's hunters go for the broken ship that flies with the player, when there is one. */
const AFTER_BROKEN = 0.6;
/** Lines from the ships that lose sight of the player when they fade out, at most. */
const LOST_LINES = 2;
/** Radians per second a derelict of fighter size tumbles at, at most. Bigger ones turn slower. */
const TUMBLE = 0.5;
/** How far behind their places the player's escorts drop out of hyperspace, in pixels. */
const ESCORTS_ARRIVE = 500;
/** Radians per second a stranded ship turns while nobody tows it. */
const ADRIFT_SPIN = 0.05;
/** The share of its shield under which an escort's counts as gone, the share of its hull under which it then pulls back, and the share of its shield it goes back in at. */
const GONE = 0.05;
const HURT = 0.5;
const HEALED = 0.7;
/** How close to the player a hostile ship is for escorts to take shelter, and how fast they get around to the far side, in pixels and radians a second. */
const DANGER_REACH = 3000;
const SHELTER_TURN = 0.7;
/** Seconds that escorts go for a ship first after it hit the player, and how much further off than usual they keep after a ship they're on. */
const AVENGE = 8;
const KEEPS_AFTER = 1.25;
/** Pixels between ships spawned in the Sandbox, past their length. */
const SPAWN_ROOM = 40;
/** Seconds until ships that jump into the Sandbox are there. */
const JUMP_IN = 2;

/** How often, in seconds, a ship minding its own business looks for rocks to clear, how far around it, and how close to the player it has to be, in pixels. */
const LOOK_EVERY = 0.5;
/** How long a tractor beam shows after the server last said it has a crate, in seconds. */
const COLLECT_SECONDS = 0.7;
/** The same for salvage tools on a wreck, which the server tells of less often. */
const SALVAGE_SECONDS = 3.5;
const CLEARS_WITHIN = 700;
const CLEARS_NEAR = 2500;

/** How ships of factions that are at odds take each other on by themselves. */
const FEUD = {
	/** How close they have to be to each other, and to the player for it to be worth flying here, in pixels. */
	reach: 1500,
	near: 4500,
	/** The chance each second that a warship with someone in reach goes for them. */
	chance: 0.2,
	/** The most ships fighting like that at once. */
	most: 12,
	/** Seconds a ship that broke off leaves the others alone. */
	rest: 45,
	/** Seconds until a ship that lost its power in one breaks up, unless someone has been aboard. */
	wreck: 90
};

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
	behaviorClass?: BehaviorClassId;
}

/** What this browser knows of a ship that another player's browser runs. */
interface Remote {
	/** The player whose browser it is. */
	by: string;
	target: string | null;
	orders: FiringOrders;
	last: ShipState | null;
	/** Whether it hasn't shown up here before. */
	fresh: boolean;
	own: boolean;
	friend: boolean;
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
	behaviorClass: BehaviorClassId;
	temperament: Temperament;
	sense: WeaponSense;
	shots: Shots;
	/** Whoever commands a ship that's fought from the command grid. */
	captain: NpcCaptain | null;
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
	/** Where it looks for a foe it has lost in thick gas, and until when. */
	guess: { x: number; y: number; until: number } | null;
	marked: number;
	/** Whether it's a craft from the player's own carrier, which fights on their side. */
	friendly: boolean;
	/** Whether it's only helping the player out, and goes back to its own business after that. */
	helping: boolean;
	/** For a ship the player hired or captured: which of their escorts it is, its place in the formation, and how it drifts off it. */
	wingmate: string | null;
	slot: number;
	wander: Wander;
	/** For an escort, whether it has pulled back until its shield is up again, and whether it has said its shield is gone. */
	hurt: boolean;
	troubled: boolean;
	/** Whether it has no shield or guns, and only part of its hull. */
	broken: boolean;
	/** For a ship without engines that a mission wants towed, whether it's on the player's tow line, and how long that is. */
	tow: 'adrift' | 'hooked' | null;
	line: number;
	/** When it last hit the player, and the escort that last hit it and when, in seconds. */
	hitPlayer: number;
	hitBy: { id: string; at: number } | null;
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
	kit: KitId | undefined;
	/** What it's painted from, when that isn't its own ID. */
	look: string | null;
	/** Set while another player's browser runs it. Here it then only shows, and hits on it are passed on. */
	remote: Remote | null;
	/** The other players it's fighting, and whether it leaves the one here alone. */
	foes: Set<string>;
	spares: boolean;
	/** Whether it's fighting ships of factions its own is at odds with, and when it last stopped, in seconds. */
	feuding: boolean;
	feuded: number;
	/** What it's going for. */
	target: string | null;
	/** The turret that's keeping rocks off it and the rocks close by, while there are any, and when it looks again, in seconds. */
	clearing: { turret: MountedWeapon; rocks: AsteroidRenderer } | null;
	looksAt: number;
	/** The crate it has in its tractor beam, and until when that's shown, in seconds. */
	collecting: { crate: Haul; until: number; wreck?: boolean } | null;
	/** Whose tractor beam has hold of it. */
	grip: Grip;
	/** Whether the player's own shots have hit it, so that its end counts for them too. */
	credited: boolean;
	/** Who has been aboard since it lost its power. */
	boarded: 'player' | 'other' | null;
	/** When the player took it over from another browser, in seconds. */
	taken: number;
	/** Whether it's a wreck that another player's browser said was breaking up. */
	lostElsewhere: boolean;
	/** Whether a craft already counts as lost to the player. */
	missed?: boolean;
}

/** What a hit did to a ship: which part took it, and whether that made the ship turn on the player. */
export interface HitResult {
	on: 'shield' | 'hull';
	provoked: boolean;
}

/** Something for the game to show: a line said over the radio, or the flash of a ship jumping. */
export type CombatEvent =
	| { kind: 'said'; id: string; name: string; text: string }
	/** With the `id` and class of a ship that's leaving the system. */
	| {
			kind: 'jumped';
			x: number;
			y: number;
			heading: number;
			length: number;
			id?: string;
			shipClass?: ShipClassId;
	  }
	/** `look` is what to paint it from, when that isn't its own ID. */
	| { kind: 'launched'; id: string; ship: ShipState; look?: string }
	/** `aside` is when the player had nothing to do with it. */
	| { kind: 'disabled'; id: string; aside?: boolean }
	/** One of the player's escorts got its power back. */
	| { kind: 'restarted'; id: string }
	/** A derelict became one of the player's escorts, under another ID. */
	| { kind: 'taken'; id: string }
	| { kind: 'breaks'; id: string }
	/** Someone else's shot finished off a ship that the player had hit too. */
	| { kind: 'felled'; id: string; shipClass: ShipClassId; down: 'derelict' | 'wrecked' }
	/** Something became of the ships a mission brought in: all of them destroyed or captured, or their leader. */
	| { kind: 'quest'; quest: string; what: 'cleared' | 'leader' }
	| { kind: 'escort'; out: boolean; fighters: boolean };

/** Who the player's side is fighting, the player's own craft that are out, and who the escorts were sent after. */
export interface FightNow {
	sentAfter: string | null;
	craft: Partial<Record<ShipClassId, number>>;
	hostiles: {
		id: string;
		name?: string;
		shipClass: ShipClassId;
		faction?: FactionId;
		mood: Mood;
		target: string | null;
	}[];
}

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
	/** How many of its craft were gone when `carry` last said. */
	lost: number;
	/** What its craft were sent to do, or null while they stay with their carrier. */
	task: Task | null;
}

/** A ship the player's craft or escorts were sent after, or a spot they were told to guard. */
export type Task = { after: string } | Spot;

/** What the player's own craft are up to, and how many are out of how many there are. */
export interface CraftNow {
	doing: 'docked' | 'out' | 'close' | 'docking';
	out: number;
	/** Those the ship still has, out or docked. */
	most: number;
	lost: number;
	/** Seconds until a lost one is replaced, or null while none will be. */
	next: number | null;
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
	/** The ship it's going for. */
	target: string | null;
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
	angle?: number;
	name: string;
	/** How much of their shield is left, 0 to 1. */
	shield: number;
	/** Whether they have anything left for a repair beam to mend. */
	hurt?: boolean;
	covers: (x: number, y: number) => boolean;
}

const isAngry = ({ mood }: Fighter) => mood === 'fighting' || mood === 'running';
/** A ship that's fighting the player, as against one of the player's own craft. */
const isEnemy = (fighter: Fighter) => isAngry(fighter) && !fighter.friendly && !fighter.spares;
const isDown = ({ mood }: Fighter) => mood === 'derelict' || mood === 'wrecked';

/** Weapons that can do something to a ship, as against point defense, tools and repair beams. */
const attacks = (weapons: MountedWeapon[]) =>
	weapons.filter(
		({ weapon, guard }) =>
			!guard && !['defense', 'mining', 'tractor', 'repair', 'bots'].includes(useOf(weapon))
	);

/** How far off the ship it's tending a support ship keeps, in pixels past half that ship's length. */
const TENDING = 110;
/** The share of a ship's shield and hull under which it counts as needing a repair beam. */
const NEEDS_MENDING = 0.97;
/** Radians a ship's shots stray by when its aim is scrambled all the way. */
const SCRAMBLED_AIM = 0.3;

const LAUNCHES = new Set(['rocket', 'missile', 'torpedo', 'bomb']);
/** The heaviest ship, in tons, that a repel throws back at full speed. */
const THROWN_MASS = 60;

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
	kestrel: { fighters: true, guards: 0, craft: ['picket'] },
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

/**
 * The rocks with only those around a ship to pick from, from `smallest` in radius, or null when none is close. Going through the
 * whole field for every ship and frame adds up.
 */
function rocksAround(
	rocks: AsteroidRenderer,
	{ x, y }: ShipState,
	smallest: number
): AsteroidRenderer | null {
	const near = rocks.within(x, y, CLEARS_WITHIN).filter(({ radius }) => radius >= smallest);
	if (!near.length) return null;
	return Object.create(rocks, {
		within: {
			value: (x: number, y: number, range: number) =>
				near.filter((rock) => Math.hypot(rock.x - x, rock.y - y) - rock.radius < range)
		},
		damage: { value: rocks.damage.bind(rocks) }
	}) as AsteroidRenderer;
}

/** Where a carrier's bay is, at `bay` from its middle. */
function bayPlace(carrier: ShipState, [right, ahead]: [number, number]): { x: number; y: number } {
	const [fx, fy] = [Math.sin(carrier.angle), -Math.cos(carrier.angle)];
	return { x: carrier.x - fy * right + fx * ahead, y: carrier.y + fx * right + fy * ahead };
}

/**
 * The weapons and the fighting of the ships that nobody is playing. A ship that fights the player is
 * flown here, away from where the server has it, and goes back to its route afterwards. The other
 * players are told what it does (`report`). A ship that another player got to first is `remote`: their
 * browser runs it, `watch` and `heard` take in what it says, and what the player's shots do to it is
 * passed on (`takeHits`).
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
	/** The shape the player's escorts fly in, and how strictly they keep to it, 0 to 1. */
	formation: FormationId = 'vee';
	discipline = 1;
	/** Where each escort's place is by its slot, and which way the formation points. */
	private places: FormationPlace[] = [];
	private heading = 0;
	/** Radians a second that the formation turns at now, and at most. */
	private turning = 0;
	private mostTurn = Infinity;
	/** How far from the player escorts without a formation may go. */
	private roam = 0;
	/** Which way the closest hostile ship is from the player, or null when none is close, and where the escorts that keep behind the player are. */
	private danger: number | null = null;
	private shelters = new Map<string, FormationPlace>();
	/** What the player's escorts have been told to do, and a ship they've been sent after. */
	private orders: EscortOrder = 'engage';
	private sentAfter: string | null = null;
	/** A spot the escorts were told to guard. */
	private watched: Spot | null = null;
	/** Escorts that were destroyed or left behind, until they're off the roster. */
	private lost = new Set<string>();
	/** Derelicts the player has just captured, which their new escorts take the place of. */
	private prizes = new Set<string>();
	/** The share of its hull each escort had left in the last system. */
	private worn = new Map<string, number>();
	/** Whether the escorts still have to come out of hyperspace after the player. */
	private arriving = false;
	/** Who a ship the server flies is. */
	who: (id: string) => ShipInfo | undefined = () => undefined;
	/** Whether the server has a route for a ship. */
	isTraffic: (id: string) => boolean = () => true;
	/** The player's own ID. */
	me = '';
	/** Whether factions that are at odds fight each other here. */
	feuds = true;
	/** How far from the middle of the system ships can go. */
	systemRadius = SYSTEM_RADIUS;
	/** From how far ships see each other through the gas around them, in pixels. */
	sight = Infinity;
	/** How much of the way between two places is through that gas, 0 to 1. */
	gasBetween: (one: Spot, other: Spot) => number = () => 1;
	private feudsAt = 0;
	/** The fleet captains that are out flying, whose friends nearby recover faster, and factions they don't help. */
	captains: { id: string; x: number; y: number }[] = [];
	shunned: (faction: FactionId) => boolean = () => false;
	/** How many more of the player's craft are lost than `carry` last said, and seconds into replacing one. */
	private craftChange = 0;
	private fresh = 0;
	/** The other players who can be fought just now. */
	players = new Map<string, Foe>();
	/** What each other player's browser last said it runs. */
	private lists = new Map<string, { list: number; ships: (FightShip | null)[] }>();
	/** What the player's side has done to ships that others run, since it was last sent. */
	private hits: FightHit[] = [];
	/** Keeps the IDs of ships made here apart from those made in other browsers. */
	private tag = 100_000 + Math.floor(Math.random() * 900_000);

	private fighter(
		id: string,
		shipClass: ShipClassId,
		faction?: FactionId,
		kit?: KitId,
		behavior?: BehaviorClassId
	): Fighter {
		let known = this.fighters.get(id);
		if (known?.shipClass === shipClass) return known;
		const random = fitRandom(id);
		const fit = npcFit(shipClass, random, faction, kit);
		const { shield, health, mass } = SHIPS[shipClass].specs;
		const weapons = weaponsOn({ shipClass, ...fit });
		const bays = npcBays(random, kit);
		const behaviorClass =
			behavior ?? this.who(id)?.behaviorClass ?? behaviorOf(SHIPS[shipClass], faction, id);
		const temperament = temperamentIn(behaviorClass);
		// How it flies goes by its guns and turrets, unless it has none.
		const drawn = weapons.filter(({ mount }) => mount !== 'secondary');
		const main = attacks(drawn).length ? drawn : weapons;
		const armed = attacks(main);
		const medic = [...weapons, ...bays].some(({ weapon }) => !!weapon.mends);
		const onEnergy = sharesEnergy(SHIPS[shipClass]);
		known = {
			id,
			shipClass,
			fit,
			weapons,
			bays,
			armament: armamentOf(main),
			behaviorClass,
			temperament,
			sense: new WeaponSense([...weapons, ...bays], SHIPS[shipClass].stats.length),
			shots: new Shots(),
			captain: commandKitOf(shipClass) ? new NpcCaptain() : null,
			info: null,
			shield,
			health,
			hull: health,
			breach: 0,
			parts: wholeParts(),
			strain: freshStrain(shield),
			stalled: 0,
			rest: onEnergy ? 0 : undefined,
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
				? armed.filter(({ weapon }) => onEnergy || drawsPower(weapon)).length / armed.length
				: 0,
			recharging: false,
			launched: 0,
			nextLaunch: 0,
			carrier: null,
			bay: null,
			born: this.time,
			docking: null,
			mark: null,
			guess: null,
			marked: -Infinity,
			friendly: false,
			helping: false,
			wingmate: null,
			slot: 0,
			wander: newWander(),
			hurt: false,
			troubled: false,
			broken: false,
			tow: null,
			line: 0,
			hitPlayer: -Infinity,
			hitBy: null,
			post: null,
			resisted: false,
			guard: false,
			tumble: 0,
			shrugs: null,
			kit,
			look: null,
			remote: null,
			foes: new Set(),
			spares: false,
			feuding: false,
			feuded: -Infinity,
			target: null,
			clearing: null,
			collecting: null,
			grip: new Grip(),
			looksAt: this.time + Math.random() * LOOK_EVERY,
			credited: false,
			boarded: null,
			taken: -Infinity,
			lostElsewhere: false
		};
		if (onEnergy)
			known.sense = new WeaponSense(
				[...weapons, ...bays],
				SHIPS[shipClass].stats.length,
				known
			);
		known.shots.owner = id;
		known.shots.ignoreRocks = true;
		known.shots.careful = true;
		this.fighters.set(id, known);
		return known;
	}

	isLit(id: string): boolean {
		return !!this.fighters.get(id)?.shots.lit;
	}

	/** The weapons to draw on a ship, turned as they are. */
	shown(
		id: string,
		shipClass: ShipClassId,
		faction?: FactionId,
		at?: { x: number; y: number }
	): ShownWeapon[] {
		const { weapons, shots } = this.fighter(id, shipClass, faction);
		return weapons.map((mounted) => ({
			...mounted,
			aim: shots.aimOf(mounted.index),
			recoil: shots.recoilOf(mounted.index),
			grip: at && shots.gripOf(mounted.index, at)
		}));
	}

	isHostile(id: string): boolean {
		const fighter = this.fighters.get(id);
		return !!fighter && isEnemy(fighter);
	}

	/** Who a ship is fighting just now. */
	targetOf(id: string): string | null {
		const fighter = this.fighters.get(id);
		if (fighter?.mood !== 'fighting') return null;
		return (fighter.remote ?? fighter).target;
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
	carry(
		player: {
			id: string;
			ship: ShipState;
			name: string;
			target: string | null;
			/** How many of its craft the ship has lost. */
			lost?: number;
		} | null
	): void {
		if (player && this.escort && this.escort.shipClass !== player.ship.shipClass) this.disband();
		if (!player || !wingOf(player.ship.shipClass).most) {
			this.recall();
			if (this.escort) this.escort.away = true;
			if (this.escort && !this.craftOf(this.escort).some((one) => !isDown(one))) this.escort = null;
			return;
		}
		const { id, ship, name, target, lost = 0 } = player;
		const { escort } = this;
		if (escort?.id === id && escort.shipClass === ship.shipClass)
			Object.assign(escort, { ship, name, target, lost, away: false });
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
				away: false,
				lost,
				task: null
			};
	}

	/**
	 * Launches the player's craft by hand, to stay out until called back, or calls them back if
	 * they're out. Returns what it did, 'empty' with none left, or null when the player's ship has no hangar.
	 */
	deploy(): 'launched' | 'recalled' | 'empty' | null {
		const escort = this.escort;
		if (!escort || escort.away) return null;
		if (!this.craftLeft(escort)) return 'empty';
		if (escort.out) {
			this.recall();
			escort.kept = true;
			return 'recalled';
		}
		Object.assign(escort, { out: true, held: true, kept: false });
		this.events.push({ kind: 'escort', out: true, fighters: wingOf(escort.shipClass).fighters });
		return 'launched';
	}

	/**
	 * Sends the player's craft after a ship or to guard a spot, and launches them if they're docked.
	 * The ones that guard their carrier stay with it. Returns whether there are any.
	 */
	sendCraft(task: Task): boolean {
		const escort = this.escort;
		if (!escort || escort.away || !this.craftLeft(escort)) return false;
		if (!escort.out) this.deploy();
		Object.assign(escort, { task, held: true, close: false });
		return true;
	}

	/** What the player's craft and escorts were last sent to do, while there's anything left of it. */
	tasks(): { craft: Task | null; escorts: Task | null } {
		const sent = this.isSent() ? { after: this.sentAfter! } : null;
		return { craft: this.escort?.task ?? null, escorts: this.watched ?? sent };
	}

	/** Has the player's craft fly close beside them, or sends them back out. Returns whether they're close now. */
	callClose(): boolean {
		const escort = this.escort;
		if (!escort?.out) return false;
		escort.close = !escort.close;
		escort.task = null;
		return escort.close;
	}

	/** What the player's craft are doing, or null when their ship has no hangar. */
	craftNow(): CraftNow | null {
		const escort = this.escort;
		if (!escort) return null;
		const { fighters } = wingOf(escort.shipClass);
		const most = this.craftLeft(escort);
		const lost = this.craftLost(escort);
		const next =
			lost && isFleetCaptain(escort.shipClass)
				? Math.max(0, FRESH_WINGS.seconds - this.fresh)
				: null;
		const out = this.craftOf(escort).filter((one) => !isDown(one)).length;
		const sent = escort.close ? 'close' : 'out';
		const doing = escort.out && most ? sent : out ? 'docking' : 'docked';
		return { doing, out, most, lost, next, fighters };
	}

	/** How many more craft the player has lost since this was last asked, or below 0 for any that were replaced. */
	takeCraftChange(): number {
		const change = this.craftChange;
		this.craftChange = 0;
		if (this.escort) this.escort.lost += change;
		return change;
	}

	/** Gives the player's ship all its craft again, as landing does. */
	restockCraft(): void {
		this.craftChange = 0;
		if (this.escort) this.escort.lost = 0;
	}

	private craftLost({ shipClass, lost }: Escort): number {
		return Math.max(0, Math.min(wingOf(shipClass).most, lost + this.craftChange));
	}

	private craftLeft(escort: Escort): number {
		return wingOf(escort.shipClass).most - this.craftLost(escort);
	}

	/** Counts one of the player's craft as lost, once. */
	private miss(fighter: Fighter): void {
		if (!fighter.carrier || fighter.carrier !== this.escort?.id || fighter.missed) return;
		fighter.missed = true;
		this.craftChange++;
	}

	/** Replaces a fleet captain's lost craft, one at a time. */
	private replaceCraft(escort: Escort, dt: number): void {
		if (!this.craftLost(escort) || !isFleetCaptain(escort.shipClass)) this.fresh = 0;
		else if (!escort.away && !escort.ship.landed) this.fresh += dt;
		if (this.fresh < FRESH_WINGS.seconds) return;
		this.fresh = 0;
		this.craftChange--;
	}

	/** Takes the player's craft away with the ship they came from, once the player flies another. */
	private disband(): void {
		for (const craft of this.craftOf(this.escort!))
			Object.assign(craft, { mood: 'gone', flown: null, pilot: null, docking: null });
		Object.assign(this.escort!, { out: false, held: false, close: false });
		this.craftChange = this.fresh = 0;
	}

	/** Calls the player's craft back to their carrier. */
	private recall(): void {
		const escort = this.escort;
		if (!escort?.out) return;
		Object.assign(escort, { out: false, held: false, close: false, task: null });
		for (const one of this.craftOf(escort).filter(isAngry)) this.calmDown(one);
		this.events.push({ kind: 'escort', out: false, fighters: wingOf(escort.shipClass).fighters });
	}

	/**
	 * Keeps the ships the player hired or captured flying with them. In space, those that aren't
	 * there yet turn up: out of hyperspace after a jump, in place of a derelict that was just
	 * captured, or beside the player. In port they land too, and one that's no longer the player's
	 * goes its own way. One on a tow line is behind the player from the moment they come out of
	 * hyperspace.
	 */
	follow(
		roster: SavedEscort[],
		leader: Leader,
		where: 'space' | 'port' | 'away' | 'arriving'
	): void {
		if (!this.leader || this.arriving || where !== 'space') this.heading = leader.ship.angle;
		this.leader = leader;
		const mine = new Set(roster.map(({ id }) => id));
		for (const id of this.lost) {
			if (mine.has(id)) continue;
			this.lost.delete(id);
			this.worn.delete(id);
		}
		for (const fighter of this.fighters.values()) {
			if (!fighter.wingmate) continue;
			const there = fighter.mood !== 'gone' && fighter.mood !== 'wrecked';
			if (!mine.has(fighter.wingmate)) {
				fighter.wingmate = null;
				if (fighter.tow) this.hook(fighter, false);
				else if (there && !isDown(fighter)) Object.assign(fighter, { mood: 'leaving', since: 0 });
			} else if (where === 'port' && there && fighter.tow !== 'adrift') fighter.docking ??= 0;
		}
		for (const mate of roster)
			if (mate.tow && (where === 'space' || (where === 'arriving' && mate.tow.hooked)))
				this.haul(mate, mate.tow.hooked);
		if (where !== 'space') return;
		const wing = roster.filter(({ tow }) => !tow);
		const lengthOf = (shipClass: ShipClassId) => SHIPS[shipClass].stats.length;
		const lead = lengthOf(leader.ship.shipClass);
		const lengths = wing.map(({ shipClass }) => lengthOf(shipClass));
		this.places = layOut(this.formation, lead, lengths);
		this.roam = roamOf(lead, lengths, this.discipline);
		this.mostTurn = turnRateOf(
			this.places,
			wing.map(({ shipClass }) => SHIPS[shipClass].stats)
		);
		wing.forEach((mate, slot) => {
			if (this.lost.has(mate.id)) return;
			const known = this.fighters.get(escortShipId(mate));
			if (known?.wingmate && known.mood !== 'gone') known.slot = slot;
			else this.join(mate, slot);
		});
		this.arriving = false;
	}

	/** Keeps a stranded ship in the system, on the player's tow line or adrift. */
	private haul(mate: SavedEscort, hooked: boolean): void {
		if (this.lost.has(mate.id)) return;
		const id = escortShipId(mate);
		const known = this.fighters.get(id);
		if (!known?.wingmate || known.mood === 'gone') this.join(mate, -1);
		const fighter = this.fighters.get(id);
		if (fighter) this.hook(fighter, hooked);
	}

	private hook(fighter: Fighter, hooked: boolean): void {
		const tow = hooked ? 'hooked' : 'adrift';
		if (fighter.tow === tow || !this.leader) return;
		fighter.tow = tow;
		if (!isDown(fighter) && fighter.mood !== 'gone') fighter.mood = hooked ? 'fighting' : 'calm';
		fighter.tumble = Math.random() < 0.5 ? ADRIFT_SPIN : -ADRIFT_SPIN;
		const { ship } = this.leader;
		if (fighter.flown)
			fighter.line = Math.hypot(fighter.flown.x - ship.x, fighter.flown.y - ship.y);
	}

	/** Where a stranded ship turns up, for one `length` long. */
	strandedAt: (length: number) => { x: number; y: number } = () => ({ x: 0, y: 0 });

	/** Whether a ship has no engines and is on the player's tow line or waiting for one. */
	towOf(id: string): 'adrift' | 'hooked' | null {
		return this.fighters.get(id)?.tow ?? null;
	}

	private beTowed(fighter: Fighter, ship: ShipState, dt: number): void {
		const leader = this.leader?.ship;
		const { length } = SHIPS[fighter.shipClass].stats;
		fighter.since += dt;
		ship.thrust = false;
		if (fighter.tow === 'hooked' && leader && fighter.mood !== 'wrecked') {
			const lead = SHIPS[leader.shipClass].stats.length;
			fighter.line = drag(ship, length, leader, lead, fighter.line, dt);
			return;
		}
		drift(ship, fighter.tumble, dt);
		keepInSystem(ship, this.systemRadius);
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
			look: mate.look,
			wingmate: mate.id,
			slot,
			friendly: true,
			patience: Infinity,
			born: this.time
		});
		const worn = this.worn.get(mate.id);
		if (worn !== undefined) fighter.health = Math.max(1, fighter.hull * worn);
		if (mate.broken) {
			fighter.health = Math.min(fighter.health, fighter.hull * ESCORTS.brokenHull);
			Object.assign(fighter, { broken: true, shield: 0, weapons: [], bays: [] });
			fighter.armament = armamentOf([]);
		}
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
		} else if (mate.tow) {
			const { length } = SHIPS[mate.shipClass].stats;
			state = { ...leader, shipClass: mate.shipClass, vx: 0, vy: 0, thrust: false };
			if (mate.tow.hooked) trail(state, length, leader, SHIPS[leader.shipClass].stats.length);
			else Object.assign(state, this.strandedAt(length), { angle: Math.random() * Math.PI * 2 });
			if (this.arriving) fighter.born = -Infinity;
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

	/** An escort's place: around the player as the formation has it, or where it was told to wait. */
	private spotOf(fighter: Fighter, formed = false): Quarry | null {
		if (!this.leader) return null;
		if (!formed && (this.orders === 'hold' || this.watched) && fighter.post)
			return { ...fighter.post, vx: 0, vy: 0, size: 0 };
		const { ship } = this.leader;
		const place = this.places[fighter.slot];
		if (!place) return null;
		const [lead, own] = [ship, fighter].map((one) => SHIPS[one.shipClass].stats.length);
		if (this.formation === 'none' && !formed && fighter.flown) {
			const from = ({ x, y }: ShipState) => ({ x: x - ship.x, y: y - ship.y });
			const others = this.wingmates().flatMap(({ id, flown, shipClass }) =>
				flown && id !== fighter.id
					? [{ ...from(flown), length: SHIPS[shipClass].stats.length }]
					: []
			);
			const to = roamFrom(
				from(fighter.flown),
				others,
				fighter.wander,
				this.roam,
				this.time,
				lead,
				own
			);
			return {
				x: ship.x + to.x,
				y: ship.y + to.y,
				vx: ship.vx + to.vx,
				vy: ship.vy + to.vy,
				size: 0
			};
		}
		const { x, y } = wanderFrom(
			placeAt(this.heading, place),
			fighter.wander,
			this.discipline,
			this.time,
			lead,
			own
		);
		const [vx, vy] = [ship.vx - this.turning * y, ship.vy + this.turning * x];
		return { x: ship.x + x, y: ship.y + y, vx, vy, size: 0 };
	}

	/** The player's escorts that are in the system, flying or not. */
	private wingmates(): Fighter[] {
		return this.along().filter(({ tow }) => !tow);
	}

	/** The same, with the ships that are towed. */
	private along(): Fighter[] {
		return [...this.fighters.values()].filter(
			(one) => one.wingmate && one.mood !== 'gone' && one.mood !== 'wrecked'
		);
	}

	/** Whether an escort was sent after a ship that's still up. */
	private isSent(): boolean {
		return this.isUp(this.sentAfter);
	}

	private isUp(id: string | null): boolean {
		const target = id ? this.fighters.get(id) : undefined;
		return !!target && !isDown(target) && target.mood !== 'gone';
	}

	/** Whether an escort leaves the fighting to others: one that's hurt, has nothing to shoot with or isn't made for it. */
	private staysBack({ hurt, recharging, armament, shipClass }: Fighter): boolean {
		const { guns, turrets, launchers } = armament;
		if (hurt || recharging || !(guns + turrets + launchers)) return true;
		return !SHIP_KINDS[shipClass].includes('bounty-hunter') && !this.isSent() && !this.watched;
	}

	/** Puts the escorts that stay out of a fight on the far side of the player from the closest hostile ship. */
	private takeShelter(ships: [string, ShipState][], dt: number): void {
		this.shelters.clear();
		const leader = this.leader?.ship;
		let nearest = DANGER_REACH;
		let toward: number | null = null;
		if (leader && this.orders === 'engage')
			for (const [id, ship] of ships) {
				const fighter = this.fighters.get(id);
				if (!fighter || fighter.friendly || fighter.mood !== 'fighting' || fighter.spares) continue;
				const [dx, dy] = [ship.x - leader.x, ship.y - leader.y];
				const far = Math.hypot(dx, dy);
				if (far < nearest) [nearest, toward] = [far, Math.atan2(dx, -dy)];
			}
		if (!leader || toward === null) {
			this.danger = null;
			return;
		}
		const turn = shortestTurn(this.danger ?? toward, toward);
		const most = SHELTER_TURN * dt;
		this.danger = (this.danger ?? toward) + Math.max(-most, Math.min(most, turn));
		const back = this.wingmates()
			.filter((one) => !isDown(one) && this.staysBack(one))
			.sort((a, b) => a.slot - b.slot);
		const lengthOf = ({ shipClass }: { shipClass: ShipClassId }) => SHIPS[shipClass].stats.length;
		const places = layOut('vee', lengthOf(leader), back.map(lengthOf));
		back.forEach(({ id }, i) => this.shelters.set(id, places[i]));
	}

	/** Has an escort pull back once its shield is gone and its hull is low, and go back in once it has recovered. */
	private mind(fighter: Fighter): void {
		if (isDown(fighter) || fighter.broken) return;
		const { shield } = SHIPS[fighter.shipClass].specs;
		const hull = fighter.health / fighter.hull;
		const healed = shield ? fighter.shield >= shield * HEALED : hull >= HURT;
		const talks = this.danger !== null;
		if (healed) {
			if (fighter.hurt && talks) this.speak(fighter, 'escort-rejoins', { chance: 0.7 });
			fighter.hurt = fighter.troubled = false;
		} else if (fighter.shield <= shield * GONE && !fighter.hurt) {
			fighter.hurt = hull < HURT;
			if (talks && fighter.hurt) this.speak(fighter, 'escort-pulls-back', { always: true });
			else if (talks && !fighter.troubled && shield)
				this.speak(fighter, 'escort-trouble', { chance: 0.6 });
			fighter.troubled = true;
		}
	}

	/** What the player's escorts have been told to do. Told to hold, each waits where it is now. */
	get order(): EscortOrder {
		return this.orders;
	}

	set order(order: EscortOrder) {
		this.orders = order;
		this.sentAfter = this.watched = null;
		for (const one of this.wingmates())
			one.post = order === 'hold' && one.flown ? { x: one.flown.x, y: one.flown.y } : null;
	}

	/** Sends the player's escorts after a ship, hostile or not. Returns whether there's anyone to send. */
	sendAfter(id: string, ship: ShipState, faction?: FactionId): boolean {
		const target = this.fighter(id, ship.shipClass, faction);
		if (target.friendly || target.shrugs || isDown(target) || target.mood === 'gone') return false;
		if (target.remote?.friend) return false;
		if (!this.wingmates().some((one) => !isDown(one))) return false;
		this.order = 'engage';
		this.sentAfter = id;
		return true;
	}

	/** Has the player's escorts guard a spot. Returns whether there's anyone to do it. */
	guardSpot({ x, y }: Spot): boolean {
		const able = this.wingmates().filter((one) => !isDown(one));
		if (!able.length) return false;
		this.order = 'engage';
		this.watched = { x, y };
		const longest = Math.max(...able.map(({ shipClass }) => SHIPS[shipClass].stats.length));
		const out =
			able.length > 1 ? (longest + WATCH_ROOM) / (2 * Math.sin(Math.PI / able.length)) : 0;
		able.forEach((one, i) => {
			const around = (i / able.length) * 2 * Math.PI;
			one.post = { x: x + Math.sin(around) * out, y: y - Math.cos(around) * out };
		});
		return true;
	}

	/** Which of the player's escorts a ship is, by the escort's own ID, or null for any other ship. */
	wingmateOf(id: string): string | null {
		return this.fighters.get(id)?.wingmate ?? null;
	}

	/** How each of the player's escorts in the system is doing, by the escort's own ID. */
	escortsNow(): Record<string, EscortNow> {
		const now: Record<string, EscortNow> = {};
		for (const one of this.along()) {
			const { shield, health } = SHIPS[one.shipClass].specs;
			now[one.wingmate!] = {
				shield: shield ? Math.max(0, one.shield) / shield : 0,
				hull: Math.max(0, one.health) / health,
				down: isDown(one),
				target: one.target
			};
		}
		return now;
	}

	/** Who's fighting the player's side or has just stopped, for a tester's report. */
	fightNow(): FightNow {
		const craft: FightNow['craft'] = {};
		const hostiles: FightNow['hostiles'] = [];
		for (const one of this.fighters.values()) {
			const { id, shipClass, mood, target } = one;
			if (one.friendly) {
				if (one.carrier && one.flown && !isDown(one))
					craft[shipClass] = (craft[shipClass] ?? 0) + 1;
				continue;
			}
			const stopped = one.fought && (mood === 'returning' || mood === 'leaving');
			const against = !one.spares || (!!target && this.isEscort(target));
			if (!against || !(isAngry(one) || stopped)) continue;
			const { name, faction } = this.infoOf(one) ?? {};
			hostiles.push({ id, name, shipClass, faction, mood, target });
		}
		return { sentAfter: this.sentAfter, craft, hostiles };
	}

	/** Has the player's escorts jump out after them. */
	jumpOut(): void {
		this.wear();
		for (const one of this.wingmates())
			if (!isDown(one) && one.flown) Object.assign(one, { mood: 'leaving', since: 0 });
	}

	/** Notes how much hull each escort has left, to bring into the next system. */
	private wear(): void {
		for (const one of this.along())
			if (!isDown(one) || one.tow) this.worn.set(one.wingmate!, Math.max(0, one.health) / one.hull);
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
			fighter?.mood === 'derelict' &&
			!fighter.remote &&
			!fighter.friendly &&
			!fighter.carrier &&
			!fighter.resisted &&
			this.toughnessOf(fighter) === 1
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
		if (!mends) return;
		mend(fighter, specs, mends, share);
		if (!fighter.broken) return;
		fighter.shield = 0;
		fighter.health = Math.min(fighter.health, fighter.hull * ESCORTS.brokenHull);
	}

	/** Takes one hit of the player's repair beam. */
	mended(id: string, weapon: Weapon, share: number): void {
		const fighter = this.fighters.get(id);
		if (fighter) this.mend(fighter, weapon, share);
	}

	/** Whether a tractor beam gets a hold on a ship: hostile ones, those without power and stranded ones. */
	canBePulled(id: string): boolean {
		const fighter = this.fighters.get(id);
		if (!fighter || fighter.mood === 'gone' || fighter.mood === 'wrecked') return false;
		if (fighter.tow) return fighter.tow === 'adrift';
		if (fighter.shrugs || fighter.friendly || fighter.wingmate) return false;
		return !!this.downOf(id) || this.isHostile(id);
	}

	/** Pulls a ship flown here toward another one, with one hit of a tractor beam this strong. */
	pull(id: string, to: ShipState, strength: number): void {
		const ship = this.fighters.get(id)?.flown;
		if (ship && this.canBePulled(id)) reelIn(ship, to, strength);
	}

	/** Has whoever's tractor beam is on a ship hold it back. */
	private hold(fighter: Fighter, here: Map<string, ShipState>, dt: number): void {
		const holder = here.get(fighter.grip.holder(this.time) ?? '');
		if (!holder || !fighter.flown || isDown(fighter)) return;
		afflict(fighter, HOLD.slow);
		holdBack(fighter.flown, holder, dt);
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

	/** A ship that's flown here as it is now, even if it hasn't been drawn yet. */
	stateOf(id: string): ShipState | null {
		return this.fighters.get(id)?.flown ?? null;
	}

	/** Whether a ship is flown here, or was until it left or was lost, so the server can't say when it goes. */
	flies(id: string): boolean {
		const fighter = this.fighters.get(id);
		return !!fighter && (!!fighter.flown || !!fighter.remote || fighter.mood === 'gone');
	}

	/** Takes a ship that has broken up out of the game. Whatever is left of it is no longer a ship. */
	destroyed(id: string): void {
		const fighter = this.fighters.get(id);
		if (!fighter || fighter.mood === 'gone') return;
		this.miss(fighter);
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

	/** The mission a ship was brought in by. */
	questOf(id: string): string | null {
		return this.fighters.get(id)?.quest ?? null;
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

	/** How many times more a ship takes than others of its class. */
	private toughnessOf(fighter: Fighter): number {
		return eliteOf(this.infoOf(fighter)?.pilot)?.toughness ?? 1;
	}

	/** How much of a shot's damage a ship's hits do to a player. */
	private easeOf(fighter: Fighter): number {
		return EASE * (eliteOf(this.infoOf(fighter)?.pilot)?.might ?? 1);
	}

	/** What a ship recovers by. A tough one gets back as much as others do, which is less of all it takes. */
	private mendingOf(fighter: Fighter, at?: ShipState | null): ShipSpecs {
		const { specs } = SHIPS[fighter.shipClass];
		if (fighter.broken) return { ...specs, shieldRecharge: 0, healthRepair: 0 };
		const toughness = this.toughnessOf(fighter);
		const led = !!at && this.isLed(fighter, at);
		if (toughness === 1 && !led) return specs;
		return {
			...specs,
			shieldRecharge:
				specs.shieldRecharge / toughness + (led ? specs.shield * FLAGSHIP.shield : 0),
			healthRepair: specs.healthRepair / toughness
		};
	}

	/** Whether a ship is close to a fleet captain who is on its side. */
	private isLed(fighter: Fighter, { x, y }: ShipState): boolean {
		if (!this.captains.length || isDown(fighter)) return false;
		if (!fighter.friendly) {
			const faction = this.infoOf(fighter)?.faction;
			if (isEnemy(fighter) || (faction && this.shunned(faction))) return false;
		}
		return this.captains.some(
			(captain) =>
				captain.id !== fighter.id &&
				!fighter.foes.has(captain.id) &&
				Math.hypot(captain.x - x, captain.y - y) < FLAGSHIP.reach
		);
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
		// The other lines are all meant for the player.
		if (fighter.feuding && fighter.spares && !kind.startsWith('feud')) return false;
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
			this.miss(fighter);
			fighter.info = this.infoOf(fighter);
			fighter.flown ??= { ...state, landed: null, jumping: false };
			Object.assign(fighter.flown, { thrust: false, boost: false, retro: false });
			const { length } = SHIPS[fighter.shipClass].stats;
			const way = Math.random() < 0.5 ? -1 : 1;
			const size = Math.min(1, Math.sqrt(60 / length));
			fighter.tumble = way * TUMBLE * (0.3 + 0.7 * Math.random()) * size;
			Object.assign(fighter, { mood: 'derelict', pilot: null, shield: 0, grudge: 0, since: 0 });
			const aside = fighter.feuding && fighter.spares && !fighter.credited;
			if (!fighter.tow)
				this.events.push({ kind: 'disabled', id: fighter.id, ...(aside && { aside }) });
			const { hitBy } = fighter;
			const winner = hitBy?.at === this.time && this.fighters.get(hitBy.id);
			if (winner) {
				rewardKill(winner);
				this.speak(winner, 'escort-kill', { chance: 0.7 });
			}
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
		const { moves, skill = 1 } = BEHAVIOR_CLASSES[fighter.behaviorClass];
		const usual = tacticFor(SHIPS[fighter.shipClass], fighter.armament, mood === 'running');
		const tactic = moves && (usual === 'dogfight' || usual === 'joust') ? moves : usual;
		if (fighter.pilot?.tactic !== tactic)
			fighter.pilot = new NpcPilot(
				fighter.shipClass,
				tactic,
				fighter.armament,
				skill * pilotSkill(fighter.id, SHIPS[fighter.shipClass], fighter.info?.faction)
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
	 * fights back or runs, and ships of its faction close by may join in. `by` is another player, if
	 * it's their hit.
	 */
	struck(
		id: string,
		ship: ShipState,
		weapon: Weapon,
		share: number,
		around: [string, ShipState][],
		zone?: number,
		by?: string
	): HitResult {
		const faction = this.who(id)?.faction ?? this.fighters.get(id)?.info?.faction;
		const fighter = this.fighter(id, ship.shipClass, faction);
		if (fighter.mood === 'wrecked') return { on: 'hull', provoked: false };
		if (fighter.remote) return this.passOn(fighter, weapon, share, zone);
		if (by && fighter.friendly) return { on: 'shield', provoked: false };
		if (fighter.shrugs) {
			this.shrugOff(fighter);
			return { on: 'shield', provoked: false };
		}
		const before = fighter.shield + fighter.health;
		const was = this.downOf(id);
		const toughness = this.toughnessOf(fighter);
		const on = takeHit(fighter, weapon, share / toughness, {}, zone);
		if (this.sink(fighter, ship) || fighter.friendly) {
			const down = this.downOf(id);
			if (by && fighter.credited && down && down !== was)
				this.events.push({ kind: 'felled', id, shipClass: fighter.shipClass, down });
			return { on, provoked: false };
		}
		const lost = (before - fighter.shield - fighter.health) * toughness;
		fighter.grudge += lost;
		const { shield, health } = SHIPS[ship.shipClass].specs;
		const grace = Math.max(LEAST_GRACE, (shield + health) * GRACE) * fighter.temperament.temper;
		// In the middle of someone else's fight it lets a few stray shots go.
		const minds = lost > 0 && (!fighter.feuding || fighter.grudge > grace);
		if (by && minds) fighter.foes.add(by);
		if (isAngry(fighter)) {
			const provoked = !by && minds && fighter.feuding && fighter.spares;
			if (!by && minds) fighter.spares = false;
			return { on, provoked };
		}
		// One that has just broken off doesn't put up with any more.
		const rattled = fighter.mood === 'returning' || fighter.mood === 'leaving';
		if (!rattled && fighter.grudge <= grace) {
			if (lost > 0)
				this.speak(fighter, fighter.grudge > grace * 0.55 ? 'warning' : 'stray', { chance: 0.85 });
			return { on, provoked: false };
		}
		const runs = Math.random() < fighter.temperament.runs;
		fighter.spares = !!by;
		this.engage(fighter, ship, runs ? 'running' : 'fighting');
		this.speak(fighter, runs ? 'runs' : 'provoked', { always: true });
		this.rally(fighter, ship, around);
		return { on, provoked: !by };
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
		if (fighter.remote) return this.passOn(fighter, weapon, share, zone, by);
		if (weapon.pullsShips) {
			fighter.grip.take(by, this.time);
			return { on: 'shield', provoked: false };
		}
		const on = takeHit(fighter, weapon, share / this.toughnessOf(fighter), {}, zone);
		if (this.sink(fighter, ship)) return { on, provoked: false };
		const shooter = this.fighters.get(by);
		if (shooter?.feuding && this.oddsBetween(fighter, shooter) && fighter.mood !== 'gone')
			this.feud(fighter, ship);
		else if (!isAngry(fighter) && shooter)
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
	forget(quiet = false): void {
		let lines = 0;
		for (const fighter of this.fighters.values()) {
			fighter.grudge = 0;
			if (!isEnemy(fighter) || fighter.remote || this.leaveToOthers(fighter)) continue;
			if (!quiet && lines < LOST_LINES)
				if (this.speak(fighter, 'lost', { always: true, chance: 0.8 })) lines++;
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
			if (isEnemy(fighter) && !fighter.remote && !this.leaveToOthers(fighter))
				this.breakOff(fighter);
		}
	}

	/** Has ships that lost the player, and have just found them again, go back to what they were doing. */
	resume(ids: Set<string>, around: [string, ShipState][]): void {
		for (const [id, state] of around) {
			const fighter = ids.has(id) && this.fighters.get(id);
			if (!fighter || isAngry(fighter) || isDown(fighter) || fighter.mood === 'gone') continue;
			if (fighter.friendly || fighter.wingmate || fighter.remote) continue;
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
		if (fighter.shrugs || fighter.remote) return false;
		const runs = Math.random() < fighter.temperament.runs;
		this.engage(fighter, ship, runs ? 'running' : 'fighting');
		this.speak(fighter, runs ? 'runs' : 'provoked', { always: true });
		this.rally(fighter, ship, around);
		return true;
	}

	/** Whether a ship that's after the player would take money to leave. One a mission brought in won't. */
	bribable(id: string): boolean {
		const fighter = this.fighters.get(id);
		return !!fighter && isEnemy(fighter) && !fighter.remote && !fighter.stays && !fighter.quest;
	}

	/** A ship was paid to leave, and takes the rest of its squad, or the others of its faction, with it. */
	paidOff(id: string): void {
		const paid = this.fighters.get(id);
		if (!paid) return;
		const faction = this.infoOf(paid)?.faction;
		for (const fighter of this.fighters.values()) {
			if (!isEnemy(fighter) || fighter.remote || fighter.stays || fighter.quest) continue;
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
		player: { x: number; y: number; shield: number; shipClass: ShipClassId; lit?: boolean },
		faction: FactionId,
		chance: number,
		warships = false
	): void {
		const theirs = (id: string) =>
			(this.who(id)?.faction ?? this.fighters.get(id)?.info?.faction) === faction;
		const notices = (state: ShipState) => {
			const sight = player.lit ? 1 : sightBetween(SHIPS[state.shipClass], SHIPS[player.shipClass]);
			const through = player.lit ? Infinity : this.sightAcross(state, player);
			const reach = Math.min(AMBUSH_REACH * sight, through);
			return Math.hypot(state.x - player.x, state.y - player.y) <= reach;
		};
		let strength = 0;
		for (const [id, state] of around) {
			if (!theirs(id) || !notices(state)) continue;
			const known = this.fighters.get(id);
			if (known && (isDown(known) || known.mood === 'gone' || known.friendly || known.wingmate))
				continue;
			strength += strengthOf(state.shipClass);
		}
		if (this.playerStrength(player) > strength * FACTIONS[faction].law.odds) return;
		for (const [id, state] of around) {
			if (!theirs(id) || !notices(state)) continue;
			if (Math.random() >= chance) continue;
			const fighter = this.fighter(id, state.shipClass, faction);
			if (isAngry(fighter) || isDown(fighter) || fighter.mood === 'gone') continue;
			if (fighter.friendly || fighter.wingmate || fighter.remote) continue;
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
			if (isAngry(friend) || isDown(friend) || friend.mood === 'gone' || friend.remote) continue;
			if (Math.random() >= friend.temperament.joins) continue;
			if (attacked.feuding && this.feudingNow >= FEUD.most) return;
			this.engage(friend, state, 'fighting');
			const { spares, feuding, foes } = attacked;
			Object.assign(friend, { spares, feuding, foes: new Set(foes) });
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
		if (fighter.helping) this.sayGoodbye(fighter);
		else this.speak(fighter, 'gives-up', { chance: 0.8 });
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
		fighter.spares = false;
		if (fighter.feuding) fighter.feuded = this.time;
		fighter.feuding = false;
		fighter.foes.clear();
		if (fighter.helping)
			Object.assign(fighter, {
				helping: false,
				friendly: false,
				patience: fighter.temperament.patience
			});
	}

	private sayGoodbye(fighter: Fighter): void {
		const info = this.infoOf(fighter);
		const farewell = SPECIAL_PILOTS.find(({ id }) => id === info?.pilot)?.farewell;
		if (!info || !farewell) return void this.speak(fighter, 'helped', { always: true });
		const text = farewell.replaceAll('{player}', this.playerName);
		this.events.push({ kind: 'said', id: fighter.id, name: info.name, text });
		fighter.spoke = this.lastLine = this.time;
	}

	private oddsBetween(one: Fighter, other: Fighter): boolean {
		return atOdds(this.infoOf(one)?.faction, this.infoOf(other)?.faction);
	}

	private get feudingNow(): number {
		return [...this.fighters.values()].filter((one) => one.feuding && isAngry(one)).length;
	}

	/** Has a ship fight those its faction is at odds with, on top of anyone it's fighting already. */
	private feud(fighter: Fighter, ship: ShipState, starts = false): void {
		if (fighter.feuding || fighter.remote || isDown(fighter) || fighter.shrugs) return;
		if (fighter.friendly || fighter.wingmate) return;
		if (isAngry(fighter)) {
			fighter.feuding = true;
			return;
		}
		const runs = !starts && Math.random() < fighter.temperament.runs;
		Object.assign(fighter, { feuding: true, spares: true });
		this.engage(fighter, ship, runs ? 'running' : 'fighting');
		if (runs) this.speak(fighter, 'feud-runs', { chance: 0.8 });
	}

	/**
	 * Now and then has a warship or raider go for a ship of a faction its own is at odds with, if it's
	 * close to the player and not too strong, and their friends close by join in on both sides.
	 */
	private stepFeuds(ships: [string, ShipState][], player: Foe | null): void {
		if (!this.feuds || !player || this.time < this.feudsAt) return;
		this.feudsAt = this.time + 1;
		if (this.feudingNow >= FEUD.most) return;
		const near = ships.flatMap(([id, ship]) => {
			const faction = this.who(id)?.faction ?? this.fighters.get(id)?.info?.faction;
			if (!faction || ship.landed || ship.jumping) return [];
			if (Math.hypot(ship.x - player.x, ship.y - player.y) > FEUD.near) return [];
			const fighter = this.fighter(id, ship.shipClass, faction);
			const out = isDown(fighter) || fighter.friendly || !!fighter.wingmate || !!fighter.remote;
			if (out || fighter.shrugs || ['gone', 'leaving'].includes(fighter.mood)) return [];
			return [{ fighter, ship, faction }];
		});
		// Every browser in the system does this, so each does it less often the more there are.
		const chance = FEUD.chance / (1 + this.players.size);
		for (const one of near) {
			const { fighter, ship, faction } = one;
			if (fighter.mood !== 'calm' || this.time - fighter.feuded < FEUD.rest) continue;
			if (!['warship', 'raider'].includes(fighter.temperament.id)) continue;
			const close = near
				.map((other) => ({
					...other,
					far: Math.hypot(other.ship.x - ship.x, other.ship.y - ship.y)
				}))
				.filter(({ far }) => far < FEUD.reach)
				.sort((a, b) => a.far - b.far);
			const mark = close.find((other) => {
				if (!atOdds(faction, other.faction)) return false;
				if (other.fighter.shots.lit) return true;
				const sight = sightBetween(SHIPS[ship.shipClass], SHIPS[other.ship.shipClass]);
				return other.far < FEUD.reach * sight;
			});
			if (!mark || Math.random() >= chance) continue;
			const strengthIn = (side: FactionId) =>
				close.reduce(
					(sum, other) => sum + (other.faction === side ? strengthOf(other.ship.shipClass) : 0),
					0
				);
			if (strengthIn(mark.faction) > strengthIn(faction) * FACTIONS[faction].law.odds) continue;
			this.feud(fighter, ship, true);
			this.speak(fighter, 'feud', { friend: this.infoOf(mark.fighter)?.name, always: true });
			this.feud(mark.fighter, mark.ship);
			this.rally(fighter, ship, ships);
			if (mark.fighter.spares) this.rally(mark.fighter, mark.ship, ships);
			return;
		}
	}

	/** Whether a ship can still go back to its route or carrier. The player's own craft follow them into port. */
	private canReturn(fighter: Fighter, route: ShipState | undefined): boolean {
		return !!route && !route.jumping && (!route.landed || (fighter.friendly && !!fighter.carrier));
	}

	/** Where a ship goes back to once it calms down: its route, or for a drone the carrier it came from. */
	private routeOf(fighter: Fighter): ShipState | undefined {
		if (!fighter.carrier)
			return this.isTraffic(fighter.id) ? this.served.get(fighter.id) : undefined;
		if (fighter.friendly && fighter.carrier === this.escort?.id) return this.escort.ship;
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
		if (!attacks(left).length && fighter.wingmate) fighter.armament = armamentOf(left);
		else if (!attacks(left).length) {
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
		const first = this.launchCraft(
			carrier,
			ship,
			info?.name ?? 'Carrier',
			info?.faction,
			carrier.friendly,
			SPECIAL_PILOTS.find(({ id }) => id === info?.pilot)?.launches
		);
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
		friendly: boolean,
		own?: SpecialPilot['launches']
	): boolean {
		const { most, fighters, guards, craft: kinds } = wingOf(carrier.shipClass);
		if (!most || this.time < carrier.nextLaunch) return false;
		const craft = this.craftOf(carrier);
		for (const one of craft)
			if (one.mood === 'returning' && one.docking === null && one.flown)
				this.engage(one, one.flown, 'fighting');
		const { escort } = this;
		const full =
			escort && carrier === escort
				? craft.filter((one) => !isDown(one)).length >= this.craftLeft(escort)
				: craft.length >= most;
		if (full) return false;
		carrier.nextLaunch = this.time + LAUNCH_GAP * (fighters ? 1.6 : 1);
		const n = ++carrier.launched;
		const usual = kinds
			? kinds[(n - 1) % kinds.length]
			: fighters
				? WING[Math.floor(Math.random() * WING.length)]
				: 'drone';
		const shipClass = own?.ship ?? usual;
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
		const taken = new Set(craft.map(({ info }) => info?.name));
		const names = Array.from({ length: most }, (_, i) => `${own?.name} ${i + 1}`);
		const free = own && names.find((one) => !taken.has(one));
		drone.info = { name: free ?? `${name} ${kind} ${n}`, faction };
		Object.assign(drone, {
			guard,
			carrier: carrier.id,
			bay,
			born: this.time,
			patience: Infinity,
			friendly,
			missed: false
		});
		this.engage(drone, state, 'fighting');
		this.events.push({ kind: 'launched', id, ship: drone.flown! });
		return !craft.length;
	}

	/** Has the player's carrier launch while hostile ships are close, and call its craft back once it's quiet. */
	private stepEscort(ships: [string, ShipState][], present: boolean, dt: number): void {
		const escort = this.escort;
		if (!escort) return;
		const { ship, task } = escort;
		if (task && 'after' in task && !this.isUp(task.after)) escort.task = null;
		this.replaceCraft(escort, dt);
		const near = ships.some(([id, state]) => {
			const fighter = this.fighters.get(id);
			return (
				fighter?.mood === 'fighting' &&
				!fighter.friendly &&
				!fighter.spares &&
				Math.hypot(state.x - ship.x, state.y - ship.y) < ESCORT_REACH
			);
		});
		escort.quiet = near && present ? 0 : escort.quiet + dt;
		if (escort.quiet > ESCORT_CALM) escort.kept = false;
		const away = !present || !!ship.landed || ship.jumping;
		if (escort.out && (away || (!escort.held && escort.quiet > ESCORT_CALM))) this.recall();
		else if (!escort.out && near && !away && !escort.kept && this.craftLeft(escort)) {
			escort.out = true;
			const { fighters } = wingOf(escort.shipClass);
			this.events.push({ kind: 'escort', out: true, fighters });
		}
		if (escort.out) this.launchCraft(escort, ship, escort.name, undefined, true);
	}

	/**
	 * The ship a craft or escort of the player's goes for: one the escorts were sent after, then the
	 * hostile one the player has targeted, then, for escorts, one that just hit the player, then the
	 * closest hostile one. How far from the player escorts go for one depends on their discipline, and
	 * those that stay in their places only shoot at what's in range. Escorts told to keep formation or
	 * to hold go for nothing.
	 */
	private enemyFor(
		{ id: own, flown: craft, wingmate, armament, helping, target: current, carrier, guard }: Fighter,
		ships: [string, ShipState][],
		renderer: ShipRenderer
	): Foe | null {
		if (!craft || (wingmate ? this.orders !== 'engage' : this.escort?.close)) return null;
		const target = this.leader?.target ?? this.escort?.target;
		const task = wingmate ? this.tasks().escorts : this.taskOf(carrier, guard);
		const after = task && 'after' in task ? task.after : null;
		const watch = task && 'x' in task ? task : null;
		const chase = chaseOf(this.discipline);
		const center =
			watch ?? (wingmate && chase && !this.shelters.has(own) ? this.leader?.ship : craft);
		const reach = watch ? WATCH_REACH : center === craft ? armament.reach : chase;
		const strayed = center
			? Math.hypot(craft.x - center.x, craft.y - center.y) > (current ? reach * KEEPS_AFTER : reach)
			: false;
		let best: [string, ShipState] | null = null;
		let nearest = Infinity;
		for (const [id, ship] of ships) {
			const fighter = this.fighters.get(id);
			if (!fighter || fighter.friendly || isDown(fighter)) continue;
			const sent = id === after;
			if (!sent && (fighter.mood !== 'fighting' || fighter.spares)) continue;
			const near = helping && this.leader?.ship;
			if (near && Math.hypot(ship.x - near.x, ship.y - near.y) > HELPER_REACH) continue;
			const size = SHIPS[ship.shipClass].stats.length;
			if ((wingmate || watch) && !sent && center) {
				if (strayed) continue;
				const most = id === current ? reach * KEEPS_AFTER : reach;
				if (Math.hypot(ship.x - center.x, ship.y - center.y) - size / 2 > most) continue;
			}
			const avenged = !!wingmate && this.time - fighter.hitPlayer < AVENGE;
			const rank = sent ? 3 : id === target ? 2 : avenged ? 1 : 0;
			const far = Math.hypot(ship.x - craft.x, ship.y - craft.y) - rank * 1e6;
			if (far < nearest) [best, nearest] = [[id, ship], far];
		}
		return best && this.foeOf(best[0], best[1], renderer);
	}

	/** What one of the player's craft was sent to do, unless it's there to guard its carrier. */
	private taskOf(carrier: string | null, guard: boolean): Task | null {
		return carrier && carrier === this.escort?.id && !guard ? this.escort.task : null;
	}

	/**
	 * What a hostile ship goes for: now and then it picks again between the player and the craft
	 * of theirs that's closest, keeping to a player some of the time whatever is closer. The other
	 * players it's fighting, and their craft, count the same.
	 */
	private markFor(
		fighter: Fighter,
		from: ShipState | undefined,
		player: Foe | null,
		ships: [string, ShipState][],
		renderer: ShipRenderer
	): Foe | null {
		if (!from || !isAngry(fighter)) {
			const others = fighter.spares || this.time - fighter.feuded < FEUD.rest;
			return others ? null : player;
		}
		const { foes, spares } = fighter;
		const craft = ships.filter(([id]) => {
			const one = this.fighters.get(id);
			if (!one || !isAngry(one)) return false;
			if (fighter.feuding && one.feuding && this.oddsBetween(fighter, one)) return true;
			return one.remote ? one.remote.friend && foes.has(one.remote.by) : one.friendly && !spares;
		});
		const rivals = [...this.players].filter(([id]) => foes.has(id));
		if (!craft.length && !rivals.length) return spares ? null : player;
		const others: [string, { x: number; y: number }][] = [...craft, ...rivals];
		// With the player out of sight, it goes for whoever flies with them.
		const alone = this.spectated || spares ? null : player;
		const lost = !alone && !others.some(([id]) => id === fighter.mark);
		if (lost || this.time - fighter.marked > MARK_EVERY) {
			fighter.marked = this.time;
			let nearest = alone
				? Math.hypot(alone.x - from.x, alone.y - from.y) - alone.size / 2
				: Infinity;
			const people = [...(alone ? [alone] : []), ...rivals.map(([, foe]) => foe)];
			const kept = people.at(Math.floor(Math.random() * people.length));
			fighter.mark = kept?.id ?? null;
			const broken =
				fighter.quest && craft.find(([id]) => this.fighters.get(id)?.broken && !spares);
			if (broken && Math.random() < AFTER_BROKEN) fighter.mark = broken[0];
			else if (!kept || Math.random() >= KEEPS_TO_PLAYER) {
				fighter.mark = alone?.id ?? null;
				for (const [id, ship] of others) {
					const far = Math.hypot(ship.x - from.x, ship.y - from.y);
					if (far < nearest) [fighter.mark, nearest] = [id, far];
				}
			}
		}
		const marked = craft.find(([id]) => id === fighter.mark);
		if (marked) return this.foeOf(marked[0], marked[1], renderer);
		return rivals.find(([id]) => id === fighter.mark)?.[1] ?? alone;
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
			angle: ship.angle,
			size: SHIPS[ship.shipClass].stats.length,
			name: this.infoOf(fighter)?.name ?? '',
			shield: full ? fighter.shield / full : 0,
			shielded: fighter.shield > 0,
			jam: npcJamming(id, fighter.shipClass, fighter.info?.faction),
			shipClass: fighter.shipClass,
			lit: fighter.shots.lit,
			covers: (x, y) => renderer.covers(ship, x - ship.x, y - ship.y, fighter.shield > 0)
		};
	}

	/** Everyone that a ship commanded from the grid is fighting, besides its target. */
	private rivalsOf(
		fighter: Fighter,
		target: string | null,
		player: Foe | null,
		ships: [string, ShipState][],
		renderer: ShipRenderer
	): Foe[] {
		const { friendly, spares, feuding, foes, remote } = fighter;
		const after = (id: string) => {
			const one = this.fighters.get(id);
			if (!one || one === fighter || !isAngry(one)) return false;
			if (friendly) return isEnemy(one);
			if (feuding && one.feuding && this.oddsBetween(fighter, one)) return true;
			if (one.remote) return one.remote.friend && foes.has(one.remote.by);
			return one.friendly && !spares && (!remote || foes.has(this.me));
		};
		const people = [...this.players].flatMap(([id, foe]) => (foes.has(id) ? [foe] : []));
		const hunted = player && !friendly && (remote ? foes.has(this.me) : !spares);
		return [
			...ships.filter(([id]) => after(id)).map(([id, ship]) => this.foeOf(id, ship, renderer)),
			...people,
			...(hunted ? [player] : [])
		].filter(({ id }) => id !== target);
	}

	/** Whether a guard would have to go too far from its carrier to fight `quarry`, or already has. */
	private leashed(fighter: Fighter, quarry: { x: number; y: number; size: number }): boolean {
		const kept = fighter.carrier && this.fighters.get(fighter.carrier)?.captain?.guarded;
		if (!fighter.guard && !kept) return false;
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

	/** From how far ships at these places see each other. */
	sightAcross(one: Spot, other: Spot): number {
		return this.sight === Infinity ? Infinity : this.sight / this.gasBetween(one, other);
	}

	/**
	 * Who a ship is after, as far as it knows. In thick gas it loses sight of them, unless they've just
	 * fired, and searches around where they might be.
	 */
	private throughGas(fighter: Fighter, from: ShipState | undefined, foe: Foe | null): Foe | null {
		const away = from && foe ? Math.hypot(foe.x - from.x, foe.y - from.y) - foe.size / 2 : 0;
		if (!foe || foe.lit || !from || away < this.sightAcross(from, foe)) {
			fighter.guess = null;
			return foe;
		}
		if (!fighter.guess || this.time > fighter.guess.until) {
			const turn = Math.random() * Math.PI * 2;
			const off = Math.min(away, LOST.most) * (LOST.least + Math.random() * (1 - LOST.least));
			fighter.guess = {
				x: foe.x + Math.cos(turn) * off,
				y: foe.y + Math.sin(turn) * off,
				until: this.time + LOST.seconds * (0.7 + Math.random() * 0.6)
			};
		}
		const { x, y } = fighter.guess;
		return { ...foe, x, y, vx: 0, vy: 0 };
	}

	private sightOf({ shipClass }: ShipState, foe: Foe): number {
		return foe.shipClass ? sightBetween(SHIPS[shipClass], SHIPS[foe.shipClass]) : 1;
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
			holds: !!foe.shipClass && canHold(from.shipClass, foe.shipClass),
			sight: foe.lit ? 1 : this.sightOf(from, foe),
			relative: Math.hypot(foe.vx - from.vx, foe.vy - from.vy),
			off: Math.abs(shortestTurn(from.angle, Math.atan2(dx, -dy))),
			shield: foe.shield,
			hull: fighter.health / fighter.hull,
			time: this.time
		};
	}

	/** Flies a ship that has left its route for a moment. */
	/** Breaks up a ship that lost its power to others of its kind, or that is an elite one, once it has drifted for a while. */
	private meltDown(fighter: Fighter): void {
		if (fighter.mood !== 'derelict') return;
		const tough = this.toughnessOf(fighter) > 1;
		if (!tough && (!fighter.feuding || fighter.boarded)) return;
		if (fighter.since < (tough ? ELITE.meltdown : FEUD.wreck)) return;
		Object.assign(fighter, { mood: 'wrecked', since: 0 });
		const { id, shipClass, credited } = fighter;
		this.events.push({ kind: 'breaks', id });
		if (credited) this.events.push({ kind: 'felled', id, shipClass, down: 'wrecked' });
	}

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
		if (ship && fighter.tow) return this.beTowed(fighter, ship, dt);
		if (ship && isDown(fighter)) {
			// Nobody is flying it, so it only slows to a stop and turns over.
			fighter.since += dt;
			coast(ship, dt);
			keepInSystem(ship, this.systemRadius);
			ship.angle += fighter.tumble * dt;
			this.meltDown(fighter);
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
		pilot.systemRadius = this.systemRadius;
		pilot.cripple(drive * ails.drive, turn * heatEffects(fighter.heat).turn);
		const turnRate = foe?.shipClass && SHIPS[foe.shipClass].stats.turnRate;
		const quarry: Quarry | null = foe && { ...foe, turnRate, sight: this.sightOf(ship, foe) };
		const far = quarry ? Math.hypot(quarry.x - ship.x, quarry.y - ship.y) : Infinity;
		ship.thrust = false;
		switch (fighter.mood) {
			case 'fighting': {
				const { charge } = fighter.sense;
				const { over } = fighter.heat;
				const onPower = fighter.powered >= 0.5;
				const relentless = BEHAVIOR_CLASSES[fighter.behaviorClass].moves === 'stalk';
				const [low, ready] =
					fighter.rest === undefined ? [LOW_POWER, RECHARGED] : [ENERGY.low, ENERGY.ready];
				if (!fighter.recharging && (over || (onPower && charge < low))) {
					fighter.recharging = true;
					if (!relentless) this.speak(fighter, over ? 'overheated' : 'recharging', { chance: 0.8 });
				} else if (fighter.recharging && !over && (!onPower || charge > ready)) {
					fighter.recharging = false;
					this.speak(fighter, 'recharged', { chance: 0.6 });
				}
				const shelter = this.shelters.get(fighter.id);
				const spot = fighter.friendly ? this.spotOf(fighter) : null;
				const stands = !!fighter.wingmate && !chaseOf(this.discipline);
				const backs = fighter.recharging && !!quarry && !relentless;
				if (shelter && this.leader && this.danger !== null && (fighter.hurt || !fighter.patient)) {
					const { ship: leader } = this.leader;
					const { x, y } = placeAt(this.danger, shelter);
					const place = { ...leader, x: leader.x + x, y: leader.y + y, size: 0 };
					pilot.form(ship, place, this.danger, 1, dt);
				}
				// Keeps its distance while its power comes back or it cools down, without running off altogether.
				else if (backs && far < fighter.armament.reach * STANDOFF)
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
				} else if (quarry && spot && stands && fighter.target !== this.sentAfter) {
					const heading = fighter.armament.guns ? pilot.aimAt(ship, quarry) : this.heading;
					pilot.form(ship, spot, heading, this.discipline, dt);
				} else if (quarry && !this.leashed(fighter, quarry))
					pilot.fight(ship, quarry, dt, this.time);
				else {
					// Keeps a loose station off its side of the carrier.
					const carrier = fighter.carrier ? this.routeOf(fighter) : undefined;
					const task = this.taskOf(fighter.carrier, fighter.guard);
					if (task && 'x' in task) {
						const [right, ahead] = fighter.bay ?? [0, 0];
						const place = { x: task.x + right, y: task.y + ahead, vx: 0, vy: 0, size: 0 };
						pilot.meet(ship, place, dt);
					} else if (carrier)
						pilot.meet(
							ship,
							{ ...carrier, ...stationOf(carrier, fighter.bay ?? [0, 0]), size: 0 },
							dt
						);
					else if (spot && fighter.post) pilot.meet(ship, spot, dt);
					else if (spot) pilot.form(ship, spot, this.heading, this.discipline, dt);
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
					const { id, shipClass } = fighter;
					const { x, y } = ship;
					this.events.push({ kind: 'jumped', x, y, heading, length, id, shipClass });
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
		if (this.leader) {
			const { heading, mostTurn } = this;
			const discipline = this.formation === 'none' ? 0 : this.discipline;
			this.heading = comeAround(heading, this.leader.ship, dt, discipline, mostTurn);
			this.turning = dt ? (this.heading - heading) / dt : 0;
		}
		this.takeShelter(ships, dt);
		this.stepEscort(ships, !!player, dt);
		this.stepFeuds(ships, player);
		// Enemy point defense goes for the missiles of the player's craft too.
		const wingThreats: Threat[] = [];
		const enemyThreats: Threat[] = [];
		const feudThreats = new Map<FactionId, Threat[]>();
		for (const one of this.fighters.values())
			if (!one.remote?.friend)
				(one.friendly ? wingThreats : enemyThreats).push(...one.shots.flying());
		for (const one of this.fighters.values()) {
			const faction = one.feuding && this.infoOf(one)?.faction;
			if (faction)
				feudThreats.set(faction, [...(feudThreats.get(faction) ?? []), ...one.shots.flying()]);
		}
		for (const fighter of this.fighters.values()) {
			const { shots, shipClass, id, friendly, remote } = fighter;
			shots.dim(dt);
			if (remote) {
				hits.push(...this.replay(fighter, remote, dt, here, player, rocks, renderer));
				continue;
			}
			recover(fighter, this.mendingOf(fighter, fighter.flown ?? here.get(id)), dt);
			if (fighter.wingmate) this.mind(fighter);
			const burned = !isDown(fighter) && fighter.mood !== 'gone' && isDerelict(fighter);
			const drifting = burned && (fighter.flown ?? here.get(id));
			if (drifting) this.sink(fighter, drifting);
			const carrier = fighter.carrier && this.fighters.get(fighter.carrier);
			if (carrier && !carrier.remote)
				Object.assign(fighter, {
					spares: carrier.spares,
					feuding: carrier.feuding,
					foes: carrier.foes
				});
			const calm = carrier && (carrier.wingmate ? this.danger === null : !isAngry(carrier));
			if (calm && isAngry(fighter)) this.calmDown(fighter);
			const foe = friendly
				? this.enemyFor(fighter, ships, renderer)
				: this.markFor(fighter, fighter.flown ?? here.get(id), player, ships, renderer);
			fighter.target = foe?.id ?? null;
			const aim = this.throughGas(fighter, fighter.flown ?? here.get(id), foe ?? null);
			fighter.patient = fighter.tends && isAngry(fighter) ? this.patientOf(fighter, ships) : null;
			this.hold(fighter, here, dt);
			this.steer(fighter, aim || null, dt);
			const angry = isAngry(fighter);
			if (!angry)
				fighter.grudge = Math.max(0, fighter.grudge - (fighter.grudge / FORGIVEN) * dt - dt);
			const state = fighter.flown ?? here.get(id);
			if (state && this.collects(fighter)) {
				this.pullCrate(fighter, state, dt, rocks, renderer);
				continue;
			}
			if (state && this.clears(fighter, state, rocks)) {
				hits.push(...this.clearRocks(fighter, state, dt, renderer));
				continue;
			}
			if (!angry && !shots.busy) continue;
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
			shots.locked = aim === foe ? (foe?.id ?? null) : null;
			shots.threats = friendly ? enemyThreats : [...threats, ...wingThreats];
			if (fighter.feuding) {
				const faction = this.infoOf(fighter)?.faction;
				for (const [other, flying] of feudThreats)
					if (atOdds(faction, other)) shots.threats.push(...flying);
			}
			const { captain } = fighter;
			const rivals =
				captain && angry
					? this.rivalsOf(fighter, foe?.id ?? null, player, ships, renderer)
					: [];
			const enemies = foe ? [foe, ...rivals] : rivals;
			shots.finder = (x, y) => enemies.find((one) => one.covers(x, y))?.id ?? null;
			if (state) {
				const fights = angry && !!foe && aim === foe && state.shipClass === shipClass;
				const seen = foe && this.sighting(fighter, state, foe, around);
				const backing = fighter.mood === 'running' || fighter.recharging || fighter.hurt;
				const all = [...fighter.weapons, ...fighter.bays];
				const heat = heatEffects(fighter.heat);
				fighter.sense.watch(shots, all, this.time, dt, heat.power);
				warmByFiring(fighter.heat, fighter.sense.drawn);
				const emptied = fighter.sense.emptied();
				if (emptied.length && angry) this.rearm(fighter, state);
				if (fights) this.launchDrones(fighter, state);
				if (captain && fighter.pilot) fighter.pilot.stands = fights && captain.stands;
				if (captain && fights) {
					const fought = new Set(enemies.map(({ id }) => id));
					captain.step(
						dt,
						state,
						all,
						shots,
						(mounted) => fighter.sense.loaded(mounted),
						enemies,
						bystanders.filter((one) => !fought.has(one.id)),
						fighter.shield / (SHIPS[shipClass].specs.shield || 1)
					);
					if (shots.inBroadsideNow)
						shots.ships = [
							...enemies.map((one) => ({ ...one, hostile: true })),
							...bystanders.filter((one) => !fought.has(one.id))
						];
				}
				const trigger = {
					guns: fights,
					secondaries: fights,
					loaded: (mounted: MountedWeapon) => !captain || fighter.sense.loaded(mounted),
					// Ships that run or recharge only have their turrets and what fires by itself.
					allows: (mounted: MountedWeapon) =>
						!!shots.plots[mounted.index] ||
						(!!seen &&
							!(backing && (mounted.mount === 'gun' || mounted.weapon.tractor)) &&
							fighter.sense.wants(mounted, seen))
				};
				const ails = ailing(fighter);
				shots.reloadScale = partEffects(fighter.parts).reload * heat.reload;
				shots.jitter = ails.scrambled * SCRAMBLED_AIM;
				shots.fire(state, fights && !ails.offline ? all : [], trigger, dt, rocks, (weapon, shot) =>
					renderer.muzzle(id, state, weapon, shot)
				);
			}
			const ease = this.easeOf(fighter);
			for (const hit of shots.step(dt, rocks)) {
				if (hit.weapon.mends || hit.weapon.repairs) {
					const ally = hit.ship ? this.fighters.get(hit.ship) : undefined;
					if (ally) this.mend(ally, hit.weapon, hit.share);
					else if (hit.ship && hit.ship === player?.id) hits.push({ ...hit, by: id });
					continue;
				}
				if (hit.ship && (friendly || hit.ship !== player?.id)) hits.push({ ...hit, by: id });
				else hits.push(hit.ship ? { ...hit, share: hit.share * ease, by: id } : hit);
			}
		}
		for (const { ship, by, weapon } of hits) {
			const shooter = by && this.fighters.get(by);
			if (!shooter || !(weapon.damage.shield || weapon.damage.hull)) continue;
			const struck = ship && this.fighters.get(ship);
			if (ship === player?.id) shooter.hitPlayer = this.time;
			else if (struck && shooter.wingmate) struck.hitBy = { id: shooter.id, at: this.time };
		}
		return hits;
	}

	/** Shows a ship's tractor beam on a crate that the server says it's pulling in. */
	collect(id: string, crate: Haul): void {
		const fighter = this.fighters.get(id);
		if (fighter) fighter.collecting = { crate, until: this.time + COLLECT_SECONDS };
	}

	/** Shows a ship's salvage tools on a wreck that the server says it's cutting up. */
	salvage(id: string, wreck: Haul): void {
		const fighter = this.fighters.get(id);
		if (fighter)
			fighter.collecting = { crate: wreck, until: this.time + SALVAGE_SECONDS, wreck: true };
	}

	/** The ships of the traffic that are in a fight here, which leave crates alone. */
	busy(): string[] {
		return [...this.fighters.values()].flatMap(({ id, flown, mood }) =>
			this.isTraffic(id) && (flown || mood !== 'calm') ? [id] : []
		);
	}

	/** Where the ships are that are fighting here, which salvage ships keep their distance from. */
	brawl(): [number, number][] {
		return [...this.fighters.values()]
			.flatMap(({ flown, mood, behaviorClass }): [number, number][] =>
				flown && mood !== 'calm' && mood !== 'visiting' && behaviorClass !== 'salvager'
					? [[Math.round(flown.x), Math.round(flown.y)]]
					: []
			)
			.slice(0, 24);
	}

	private collects(fighter: Fighter): boolean {
		const { collecting, mood, shots } = fighter;
		if (collecting && (mood !== 'calm' || this.time > collecting.until)) fighter.collecting = null;
		const { crate = null, wreck } = fighter.collecting ?? {};
		shots.haul = wreck ? null : crate;
		shots.wreck = wreck ? crate : null;
		return !!crate;
	}

	/** Has a ship's tractor beams on the crate it's pulling in, or its salvage tools on a wreck. The server does the rest. */
	private pullCrate(
		{ id, shots, weapons }: Fighter,
		ship: ShipState,
		dt: number,
		rocks: AsteroidRenderer,
		renderer: ShipRenderer
	): void {
		const beams = weapons.filter(({ weapon }) =>
			shots.wreck ? weapon.salvage : weapon.tractor && !weapon.pullsShips
		);
		Object.assign(shots, { ships: [], locked: null, threats: [] });
		shots.fire(ship, beams, false, dt, rocks, (weapon, shot) =>
			renderer.muzzle(id, ship, weapon, shot)
		);
		shots.takeFired();
		shots.step(dt, rocks, () => null);
	}

	/** Whether a ship that isn't fighting has its turret on the rocks around it, where the player can see. */
	private clears(fighter: Fighter, ship: ShipState, rocks: AsteroidRenderer): boolean {
		if (fighter.mood !== 'calm' || fighter.shots.inFlight) return false;
		if (this.time >= fighter.looksAt) {
			fighter.looksAt = this.time + LOOK_EVERY;
			const clearing = clearingTurret(fighter.shipClass);
			const turret = fighter.weapons.find(({ index }) => index === clearing?.index);
			const leader = this.leader?.ship;
			const near =
				clearing &&
				leader &&
				!leader.landed &&
				turret?.weapon.turret?.targets === 'rocks' &&
				Math.hypot(ship.x - leader.x, ship.y - leader.y) < CLEARS_NEAR &&
				rocksAround(rocks, ship, clearing.smallest);
			fighter.shots.clearing = clearing;
			fighter.clearing = turret && near ? { turret, rocks: near } : null;
		}
		return !!fighter.clearing;
	}

	/** Has a ship break up the rocks around it. Every browser does this to its own rocks, so none is told. */
	private clearRocks(
		fighter: Fighter,
		ship: ShipState,
		dt: number,
		renderer: ShipRenderer
	): ShotHit[] {
		const { id, shots } = fighter;
		const { turret, rocks } = fighter.clearing!;
		Object.assign(shots, { ships: [], locked: null, threats: [], ignoreRocks: false });
		shots.fire(ship, [turret], true, dt, rocks, (weapon, shot) =>
			renderer.muzzle(id, ship, weapon, shot)
		);
		shots.ignoreRocks = true;
		shots.takeFired();
		const hits = shots.step(dt, rocks, () => null);
		if (hits.some(({ broke }) => broke)) fighter.looksAt = this.time;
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
			const info = (fighter.flown || fighter.remote) && this.infoOf(fighter);
			return info ? [[fighter.id, { ...info, behaviorClass: fighter.behaviorClass }]] : [];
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
			const id = `hunter-${this.tag}-${n}-${i}`;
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
			keepInSystem(state, this.systemRadius);
			const fighter = this.fighter(id, ship, faction, kit ?? 'hunters', squad.behaviorClass);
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
	 * beside them until dismissed. With `shrugs` nothing hurts them, and they answer hits with one of those.
	 */
	visit(
		{
			id: pilot,
			name,
			ship: shipClass,
			faction,
			behaviorClass
		}: {
			id?: string;
			name: string;
			ship: ShipClassId;
			faction?: FactionId;
			behaviorClass?: BehaviorClassId;
		},
		near: ShipState,
		distance: number,
		shrugs: string[] | null = null
	): string {
		const id = `visitor-${pilot ?? behaviorClass}-${this.tag}-${++this.squads}`;
		const from = Math.random() * Math.PI * 2;
		const heading = from + Math.PI;
		const [fx, fy] = [Math.sin(heading), -Math.cos(heading)];
		const fighter = this.fighter(id, shipClass, faction, undefined, behaviorClass);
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
		keepInSystem(flown, this.systemRadius);
		Object.assign(fighter, {
			info: { name, pilot, faction },
			shrugs,
			mood: 'visiting',
			flown,
			pilot: new NpcPilot(shipClass, 'run', fighter.armament)
		});
		const { length } = SHIPS[shipClass].stats;
		this.events.push({ kind: 'jumped', x: flown.x, y: flown.y, heading, length });
		return id;
	}

	/** Has a visitor leave: back to what it was doing, or out of the system if it only came to visit. */
	dismiss(id: string): void {
		const fighter = this.fighters.get(id);
		if (fighter?.mood === 'visiting') this.calmDown(fighter);
	}

	/** Whether a ship is only going about its business, so that it could help someone. */
	isFree(id: string): boolean {
		const fighter = this.fighters.get(id);
		if (!this.isTraffic(id) || eliteOf(this.who(id)?.pilot)) return false;
		if (!fighter) return true;
		const { mood, remote, friendly, shrugs, carrier } = fighter;
		return mood === 'calm' && !remote && !friendly && !shrugs && !carrier;
	}

	/** Has a ship from the traffic leave its route and fly up to the player, until it's dismissed. */
	approach(id: string, ship: ShipState): void {
		const fighter = this.fighter(id, ship.shipClass, this.who(id)?.faction);
		this.engage(fighter, ship, 'running');
		fighter.mood = 'visiting';
	}

	/** Has a ship fight on the player's side until nobody is after them. */
	defend(id: string, ship: ShipState): void {
		const fighter =
			this.fighters.get(id) ?? this.fighter(id, ship.shipClass, this.who(id)?.faction);
		Object.assign(fighter, {
			friendly: true,
			helping: true,
			patience: HELPER_PATIENCE,
			slot: Infinity
		});
		this.engage(fighter, ship, 'fighting');
	}

	/** Has one of the ships that came to help say so. */
	speakUp(id: string): void {
		const fighter = this.fighters.get(id);
		if (fighter) this.speak(fighter, 'helps', { always: true });
	}

	/** Who's fighting the player, and whether the player has hit them first. */
	attackers(): { faction: FactionId | null; provoked: boolean }[] {
		return [...this.fighters.values()].flatMap((one) =>
			isEnemy(one) && one.mood === 'fighting' && !one.carrier
				? [{ faction: this.infoOf(one)?.faction ?? null, provoked: one.credited }]
				: []
		);
	}

	/** Whether the player has a fight with ships of a faction that didn't come looking for one, as hunters do. */
	hasProvoked(faction: FactionId): boolean {
		return [...this.fighters.values()].some(
			(one) =>
				isEnemy(one) &&
				!one.remote &&
				!one.squad &&
				!one.carrier &&
				this.infoOf(one)?.faction === faction
		);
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
		{
			ship,
			faction,
			count,
			stance,
			arrival,
			distance,
			bearing,
			kit,
			pilot,
			behaviorClass,
			illicit
		}: ShipSpawn,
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
			while (illicit && !hasStash(`spawned-${this.tag}-${this.spawned + 1}`)) this.spawned++;
			const id = `spawned-${this.tag}-${++this.spawned}`;
			const fighter = this.fighter(id, ship, faction ?? undefined, kit, behaviorClass);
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
		Object.assign(fighter, { remote: null, lostElsewhere: true });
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
			if (fighter.mood === 'fighting' && faction && !fighter.squad && isEnemy(fighter))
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
		return [...this.fighters.values()].flatMap(({ shots, friendly, spares }) =>
			friendly || spares ? [] : shots.flying()
		);
	}

	/** Where artillery fired at the player, or at another player here, comes down. */
	landings(): Landing[] {
		return [...this.fighters.values()].flatMap(({ shots, friendly, spares, remote, foes }) => {
			const attacks = !spares || [...foes].some((id) => this.players.has(id));
			return friendly || remote?.friend || !attacks ? [] : shots.landings();
		});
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
		this.sentAfter = this.watched = null;
		this.prizes.clear();
		this.fighters.clear();
		this.quests.clear();
		this.tally = { spawned: 0, destroyed: 0 };
		this.due = [];
		if (this.escort)
			Object.assign(this.escort, { out: false, close: false, quiet: 0, task: null });
		this.served.clear();
		this.events = [];
		this.lists.clear();
		this.players.clear();
		this.hits = [];
	}

	/** Forgets the ships that have left, once nothing they fired is still around. */
	keep(present: (id: string) => boolean): void {
		for (const [id, { shots, flown, remote }] of this.fighters)
			if (!present(id) && !flown && !remote && !shots.busy) this.fighters.delete(id);
	}

	/** Whether another player's browser runs a ship. */
	isRemote(id: string): boolean {
		return !!this.fighters.get(id)?.remote;
	}

	/** The ships that other players' browsers run. */
	get remotes(): string[] {
		return [...this.fighters.values()].flatMap(({ id, remote }) => (remote ? [id] : []));
	}

	/** Whether a ship is fighting a player, who may be this one or another. */
	isAfter(id: string, player: string): boolean {
		const fighter = this.fighters.get(id);
		if (!fighter || !isAngry(fighter)) return false;
		return player === this.me ? isEnemy(fighter) : fighter.foes.has(player);
	}

	/** Whether a ship is one of a player's own escorts or craft, and not just helping them out. */
	fliesFor(id: string, player: string): boolean {
		const fighter = this.fighters.get(id);
		if (!fighter || fighter.helping) return false;
		const { friendly, remote } = fighter;
		return player === this.me ? friendly : !!remote?.friend && remote.by === player;
	}

	/** Whether there's a fight here that the others should hear about often. */
	get active(): boolean {
		return this.chased || [...this.fighters.values()].some(({ flown }) => flown);
	}

	/** Whether this browser runs a fight with an elite ship, which the server follows. */
	get againstElite(): boolean {
		return [...this.fighters.values()].some(
			(one) => one.flown && !one.remote && this.toughnessOf(one) > 1
		);
	}

	/** Whether a ship that another browser runs is after the player. */
	get chased(): boolean {
		return [...this.fighters.values()].some((one) => one.remote && isEnemy(one));
	}

	/** Notes that the player's own shot hit a ship. */
	credit(id: string): void {
		const fighter = this.fighters.get(id);
		if (fighter) fighter.credited = true;
	}

	/** Leaves a ship that was after the player to the others it's fighting. Returns whether there are any. */
	private leaveToOthers(fighter: Fighter): boolean {
		if (!fighter.feuding && ![...fighter.foes].some((id) => this.players.has(id))) return false;
		fighter.spares = true;
		return true;
	}

	/** Another player can't be fought any more, so whoever was after them loses them. */
	lose(player: string): void {
		this.players.delete(player);
		for (const { remote, foes } of this.fighters.values()) if (!remote) foes.delete(player);
	}

	/** Keeps a hit on a ship that another browser runs, to send there. */
	private passOn(
		{ id, remote, shield }: Fighter,
		weapon: Weapon,
		share: number,
		zone?: number,
		from?: string
	): HitResult {
		const { damage } = WEAPONS[weapon.id];
		// Editions of a weapon only differ here in how hard they hit.
		const harder =
			(damage.hull && weapon.damage.hull / damage.hull) ||
			(damage.shield && weapon.damage.shield / damage.shield) ||
			1;
		const same = this.hits.find(
			(hit) =>
				hit.id === id &&
				hit.weapon === weapon.id &&
				hit.zone === (zone ?? null) &&
				hit.from === from
		);
		if (same) same.share += share * harder;
		else if (this.hits.length < MOST_HITS)
			this.hits.push({
				to: remote!.by,
				id,
				weapon: weapon.id,
				share: share * harder,
				zone: zone ?? null,
				...(from ? { from } : {})
			});
		return { on: shield > 0 ? 'shield' : 'hull', provoked: false };
	}

	/** Throws the shots near a place away from it. */
	shove(from: { x: number; y: number }, reach: number, push: number): void {
		for (const { shots } of this.fighters.values()) shots.shove(from, reach, push);
	}

	/** Throws a ship that's run here off its course toward `angle`. A heavy one hardly moves. */
	throwBack(id: string, angle: number, push: number): void {
		const fighter = this.fighters.get(id);
		if (!fighter?.flown || fighter.remote) return;
		const speed = push * Math.min(1, THROWN_MASS / fighter.mass);
		fighter.flown.vx += Math.sin(angle) * speed;
		fighter.flown.vy -= Math.cos(angle) * speed;
	}

	/** What the player's side did to ships that others run, since this was last asked. */
	takeHits(): FightHit[] {
		const { hits } = this;
		this.hits = [];
		return hits;
	}

	/** Another player hit a ship that's run here. */
	hitFrom(by: string, hit: FightHit, around: [string, ShipState][]): void {
		const fighter = this.fighters.get(hit.id);
		if (!fighter?.flown || fighter.remote) return;
		const { id, share, from } = hit;
		const weapon = WEAPONS[hit.weapon];
		const zone = hit.zone ?? undefined;
		if (from) this.splashed(id, fighter.flown, weapon, share, from, zone);
		else this.struck(id, fighter.flown, weapon, share, around, zone, by);
		const thrower = weapon.push && !from && around.find(([other]) => other === by)?.[1];
		if (weapon.push && thrower) {
			const { x, y } = fighter.flown;
			this.throwBack(id, Math.atan2(x - thrower.x, thrower.y - y), weapon.push);
		}
		const puller = weapon.pullsShips && !from && around.find(([other]) => other === by)?.[1];
		if (puller) this.pull(id, puller, (weapon.tractor ?? 0) * share);
	}

	/** The ships that are run here, how they're doing, and what they've fired, for the others to see. */
	report(): Required<Pick<FightReport, 'ships' | 'moves' | 'shots' | 'plots' | 'broadsides'>> {
		const ships: FightShip[] = [];
		const moves: FightMove[] = [];
		const shots: FightShots[] = [];
		const plots: NonNullable<FightReport['plots']> = [];
		const broadsides: NonNullable<FightReport['broadsides']> = [];
		const tenths = (value: number) => Math.round(value * 10) / 10;
		const share = (value: number, of: number) =>
			of ? Math.max(0, Math.min(1, Math.round((value / of) * 1000) / 1000)) : 0;
		for (const fighter of this.fighters.values()) {
			const { id, shipClass, flown, mood, kit, look, carrier, friendly, foes } = fighter;
			const fired = fighter.shots.takeFired();
			const plotted = fighter.shots.takePlotted();
			const side = fighter.shots.takeBroadside();
			if (!flown || fighter.remote || fighter.lostElsewhere || mood === 'gone') continue;
			if (ships.length >= MOST_SHARED) break;
			const info = this.infoOf(fighter);
			const n = ships.length;
			ships.push({
				id,
				shipClass,
				name: info?.name ?? '',
				faction: info?.faction,
				pilot: info?.pilot,
				behaviorClass: fighter.behaviorClass,
				kit,
				look: look ?? undefined,
				carrier: carrier ?? undefined,
				own: (friendly && !this.isTraffic(id)) || !!fighter.quest || !!fighter.shrugs || undefined,
				friend: friendly || undefined,
				foes: [...foes, ...(isEnemy(fighter) ? [this.me] : [])],
				feuding: fighter.feuding || undefined,
				taken: this.time - fighter.taken < 1 || undefined
			});
			const { specs } = SHIPS[shipClass];
			moves.push([
				n,
				tenths(flown.x),
				tenths(flown.y),
				tenths(flown.vx),
				tenths(flown.vy),
				Math.round(flown.angle * 1000) / 1000,
				packFlags({
					thrust: flown.thrust,
					boost: flown.boost,
					retro: flown.retro,
					fighting: mood === 'fighting',
					running: mood === 'running',
					leaving: mood === 'leaving',
					derelict: mood === 'derelict',
					wrecked: mood === 'wrecked',
					boarded: !!fighter.boarded
				}),
				share(fighter.shield, specs.shield),
				share(fighter.health, specs.health),
				fighter.target
			]);
			if (fired.length) shots.push([n, ...fired]);
			for (const [index, x, y] of plotted) plots.push([n, index, tenths(x), tenths(y)]);
			if (side) broadsides.push([n, side]);
		}
		return { ships, moves, shots, plots, broadsides };
	}

	/**
	 * Takes in which ships another player's browser runs. If that includes one that's run here, theirs
	 * goes, as the server only lists it for whoever was first. Those they no longer run are let go.
	 */
	watch(by: string, list: number, ships: (FightShip | null)[]): void {
		this.lists.set(by, { list, ships });
		const theirs = new Set<string>();
		for (const ship of ships) {
			if (!ship) continue;
			const { id, shipClass, name, pilot, faction, kit, behaviorClass } = ship;
			const { own = false, friend = false } = ship;
			theirs.add(id);
			const fresh = !this.fighters.has(id) && !this.isTraffic(id);
			const fighter = this.fighter(id, shipClass, faction, kit, behaviorClass);
			const { remote } = fighter;
			if (fighter.mood === 'gone' || fighter.lostElsewhere) continue;
			// The server may not have heard yet that the player has taken it over.
			if (!remote && this.time - fighter.taken < 1) continue;
			if (!remote) Object.assign(fighter, { flown: null, pilot: null, docking: null });
			const orders = remote?.orders ?? new FiringOrders();
			const last = remote?.last ?? null;
			fighter.remote = {
				by,
				target: remote?.target ?? null,
				orders,
				last,
				fresh: remote?.fresh ?? fresh,
				own,
				friend
			};
			Object.assign(fighter, {
				info: { name, pilot, faction },
				carrier: ship.carrier ?? null,
				friendly: false,
				foes: new Set(ship.foes),
				feuding: !!ship.feuding,
				spares: !ship.foes.includes(this.me)
			});
		}
		for (const fighter of this.fighters.values())
			if (fighter.remote?.by === by && !theirs.has(fighter.id)) this.release(fighter);
	}

	/** Forgets the players who aren't in the system any more, and lets the ships they ran go. */
	watchOnly(players: Set<string>): void {
		for (const by of this.lists.keys()) if (!players.has(by)) this.watch(by, 0, []);
		for (const by of this.lists.keys()) if (!players.has(by)) this.lists.delete(by);
		for (const by of this.players.keys()) if (!players.has(by)) this.lose(by);
	}

	/** Nobody else runs a ship any more: the server has it again, or it has left. */
	private release(fighter: Fighter): void {
		const { remote, id, mood } = fighter;
		const last = remote?.last;
		Object.assign(fighter, {
			remote: null,
			foes: new Set(),
			spares: false,
			feuding: false,
			target: null
		});
		if (mood === 'gone') return;
		if (mood === 'wrecked' && last) {
			Object.assign(fighter, { flown: { ...last }, lostElsewhere: true });
			return;
		}
		if (this.isTraffic(id) && mood !== 'derelict') {
			fighter.mood = 'calm';
			return;
		}
		if (mood === 'leaving' && last) {
			const { shipClass } = fighter;
			const { length } = SHIPS[shipClass].stats;
			const { x, y } = last;
			const heading = Math.atan2(last.vx, -last.vy);
			this.events.push({ kind: 'jumped', x, y, heading, length, id, shipClass });
		}
		fighter.mood = 'gone';
	}

	/** Takes in how the ships are doing that another player's browser runs. Returns where they are. */
	heard(
		by: string,
		{ list, moves, shots, plots = [], broadsides = [] }: FightNews
	): (ShipState & { id: string })[] {
		const known = this.lists.get(by);
		if (known?.list !== list) return [];
		const theirs = (n: number) => {
			const fighter = this.fighters.get(known.ships[n]?.id ?? '');
			return fighter?.remote?.by === by ? { fighter, remote: fighter.remote } : null;
		};
		for (const [n, ...hardpoints] of shots) theirs(n)?.remote.orders.add(hardpoints);
		for (const [n, index, x, y] of plots) {
			const one = theirs(n);
			if (one) one.fighter.shots.plots[index] = { x, y };
		}
		for (const [n, side] of broadsides) theirs(n)?.fighter.shots.startBroadside(side);
		return moves.flatMap(([n, x, y, vx, vy, angle, flags, shield, hull, target]) => {
			const one = theirs(n);
			if (!one || one.fighter.mood === 'gone') return [];
			const { fighter, remote } = one;
			const { id, shipClass } = fighter;
			const on = (flag: Parameters<typeof hasFlag>[1]) => hasFlag(flags, flag);
			const state: ShipState = {
				shipClass,
				x,
				y,
				vx,
				vy,
				angle,
				thrust: on('thrust'),
				boost: on('boost'),
				retro: on('retro'),
				landed: null,
				jumping: false
			};
			const { specs, stats } = SHIPS[shipClass];
			const was = this.downOf(id);
			const moods = ['wrecked', 'derelict', 'leaving', 'running', 'fighting'] as const;
			if (was !== 'wrecked') fighter.mood = moods.find(on) ?? 'calm';
			Object.assign(fighter, { shield: shield * specs.shield, health: hull * specs.health });
			if (on('boarded')) fighter.boarded = 'other';
			const down = this.downOf(id);
			if (down && down !== was && fighter.credited)
				this.events.push({ kind: 'felled', id, shipClass, down });
			if (remote.fresh) {
				remote.fresh = false;
				this.events.push({ kind: 'launched', id, ship: state, look: known.ships[n]?.look });
				if (Math.hypot(vx, vy) > ARRIVAL * 0.8) {
					const heading = Math.atan2(vx, -vy);
					this.events.push({ kind: 'jumped', x, y, heading, length: stats.length });
				}
			}
			Object.assign(remote, { target, last: state });
			return [{ ...state, id }];
		});
	}

	/** Goes on with ships whose player has left, from where they are and with what they have left. */
	adopt(from: string, ids: string[], around: [string, ShipState][]): void {
		const here = new Map(around);
		this.lose(from);
		for (const id of ids) {
			const fighter = this.fighters.get(id);
			const state = here.get(id) ?? fighter?.remote?.last;
			if (!fighter?.remote || !state || fighter.mood === 'gone') continue;
			fighter.remote = null;
			fighter.flown = { ...state, landed: null, jumping: false };
			fighter.foes.delete(this.me);
			fighter.foes.delete(from);
			if (isDown(fighter)) continue;
			const { mood, spares, foes, feuding } = fighter;
			const fights =
				isAngry(fighter) && (!spares || feuding || [...foes].some((id) => this.players.has(id)));
			this.engage(fighter, fighter.flown, mood === 'running' ? 'running' : 'fighting');
			if (!fights) this.calmDown(fighter);
		}
	}

	/**
	 * The player goes aboard a ship without power, which is run here from then on. Only one player
	 * can: `stripped` is when someone else already has, and `theirs` when it's another player's own.
	 */
	goAboard(id: string, ship: ShipState): 'aboard' | 'stripped' | 'theirs' {
		const fighter = this.fighters.get(id);
		if (!fighter) return 'aboard';
		if (fighter.boarded === 'other') return 'stripped';
		if (fighter.remote) {
			if (fighter.remote.own) return 'theirs';
			Object.assign(fighter, { remote: null, flown: { ...ship }, taken: this.time });
		}
		Object.assign(fighter, { boarded: 'player', tumble: 0 });
		return 'aboard';
	}

	/** Shows a ship that another browser runs firing as it did there. Only what hits the player counts. */
	private replay(
		fighter: Fighter,
		{ target, orders }: Remote,
		dt: number,
		here: Map<string, ShipState>,
		player: Foe | null,
		rocks: AsteroidRenderer,
		renderer: ShipRenderer
	): ShotHit[] {
		const { id, shots, weapons, bays, mood } = fighter;
		if (!shots.busy && !target && !orders.waiting) return [];
		const field = unharmedRocks(rocks);
		const state = here.get(id);
		const mark = target ? here.get(target) : undefined;
		const foe =
			(target && target === player?.id ? player : this.players.get(target ?? '')) ??
			(mark && this.fighters.has(target!) ? this.foeOf(target!, mark, renderer) : null);
		const rivals = fighter.captain
			? this.rivalsOf(fighter, foe?.id ?? null, player, [...here], renderer)
			: [];
		const enemies = foe ? [foe, ...rivals] : rivals;
		shots.ships = (shots.inBroadsideNow ? enemies : enemies.slice(0, foe ? 1 : 0)).map((one) => ({
			...one,
			hostile: true,
			lit: true
		}));
		shots.locked = foe?.id ?? null;
		shots.threats = [];
		shots.finder = (x, y) => enemies.find((one) => one.covers(x, y))?.id ?? null;
		if (state && mood !== 'derelict' && mood !== 'wrecked')
			shots.fire(
				state,
				[...weapons, ...bays],
				{ guns: true, secondaries: true, told: orders.take },
				dt,
				field,
				(weapon, shot) => renderer.muzzle(id, state, weapon, shot)
			);
		const ease = this.easeOf(fighter);
		return shots
			.step(dt, field)
			.map((hit) =>
				hit.ship && hit.ship === player?.id
					? { ...hit, share: hit.share * ease, by: id }
					: { ...hit, seen: true }
			);
	}
}
