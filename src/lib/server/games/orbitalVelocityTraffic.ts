import {
	BEHAVIOR_CLASSES,
	behaviorOf,
	DOCK,
	PATROL
} from '$lib/data/orbitalVelocity/behaviorClasses';
import { marketOf } from '$lib/data/orbitalVelocity/goods';
import { motionOf, moveObjects } from '$lib/data/orbitalVelocity/orbits';
import { jumpDistanceOf } from '$lib/data/orbitalVelocity/outfits';
import { newShip } from '$lib/data/orbitalVelocity/pilotSave';
import { systemTech } from '$lib/data/orbitalVelocity/prices';
import { isDerelict } from '$lib/data/orbitalVelocity/projects';
import { flownStats, SHIPS } from '$lib/data/orbitalVelocity/ships';
import { landingRoom, sendsShuttle, SHUTTLE_SECONDS } from '$lib/data/orbitalVelocity/sizeClasses';
import { isSun } from '$lib/data/orbitalVelocity/phenomena';
import { prisonIn } from '$lib/data/orbitalVelocity/prisonPlaces';
import { systemRadius } from '$lib/data/orbitalVelocity/systemEdge';
import { bearingTo, findSystem } from '$lib/data/orbitalVelocity/systems';
import { RARITIES } from '$lib/data/orbitalVelocity/rarities';
import { RELATIONS } from '$lib/data/orbitalVelocity/law';
import { factionOf, isRaided, regionOf } from '$lib/data/orbitalVelocity/regions';
import { DEPARTURE, isRoamer, roamersAt } from '$lib/data/orbitalVelocity/roamers';
import { ENCOUNTERS, shipHasJob } from '$lib/data/orbitalVelocity/missionEncounters';
import { trafficDuring } from '$lib/data/orbitalVelocity/systemEvents';
import { temperamentOf } from '$lib/data/orbitalVelocity/temperaments';
import { SPECIAL_PILOTS } from '$lib/data/orbitalVelocity/specialPilots';
import {
	classOdds,
	fliesIn,
	DOCKED_SECONDS,
	FLEETS,
	PRISON_TRANSPORT,
	SHIP_GROUPS,
	SPECIALS_SYSTEM,
	TRADER_NAMES,
	wildShare,
	WORKBOATS,
	workboatsFor
} from '$lib/data/orbitalVelocity/traffic';
import { Autopilot, lead } from '$lib/orbitalVelocity/autopilot';
import { brake, fly, landingSpot } from '$lib/orbitalVelocity/flight';
import {
	comeAround,
	keepPlace,
	layOut,
	newWander,
	placeAt,
	wanderFrom,
	type Wander
} from '$lib/orbitalVelocity/formation';
import { clearPlace, Jump } from '$lib/orbitalVelocity/jump';
import { occluderOf, wayOut } from '$lib/orbitalVelocity/occlusion';
import type {
	BehaviorClassId,
	FactionId,
	Fleet,
	FormationPlace,
	GoodId,
	Leg,
	ShipClass,
	ShipClassId,
	ShipGroupId,
	ShipState,
	ShipStats,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';

/** The longest step the autopilot flies well with, in seconds. */
const STEP = 1 / 60;
/** Seconds that have already gone by when the first player arrives, so that traders are on their way. */
const HEAD_START = 60;
/** Traders are in no hurry, and fly at this share of their ship's top speed. */
const CRUISE = 0.45;
/** Seconds a trader tries to dock before it gives up and leaves. */
const PATIENCE = 180;
/** How far past its jump distance a trader flies before it stops to jump, in pixels. */
const JUMP_ROOM = 150;
/** The share of its speed that a ship towing a wreck still has. */
const TOWING = 0.6;
/** How a salvage ship wanders off once there's nothing left for it. */
const STROLL: Rounds = {
	go: 'around',
	stops: [1, 2],
	within: [1500, 4000],
	hops: [500, 1100],
	stay: [2, 6]
};
/** Seconds a salvage ship gives itself to reach a wreck, and to work on it. */
const SALVAGE_SECONDS = 600;
/** Ports moving faster than this share of a trader's speed are left alone, as it might never catch up. */
const CATCHABLE = 0.6;
/** Ships come in to dock with this share of their engines' power, so they brake early and gently. */
const GENTLE = 0.4;
/** How far out from the middle of a port a ship can dock, as a share of its radius, or past where it would stop, in pixels, and how fast, in pixels per second. */
const DOCK_REACH = 0.5;
const DOCK_MARGIN = 10;
const DOCK_SPEED = 25;
/** The share of its top speed that the slowest escort needs to keep up, with some to spare for catching up. */
const ESCORT_PACE = 0.6;
/** How far from a player's ship a pilot who was sent for passes by, in pixels. */
const PASSING_ROOM = 200;
/** Seconds until enemies of whoever runs a system raid it, after the first player arrives and after the last raid. */
const FIRST_RAID: [number, number] = [60, 360];
const RAID_EVERY: [number, number] = [300, 720];
/** The fewest of their warships a system's owners meet a raid with, and how close to it they come, in pixels. */
const DEFENDERS = 3;
const MEETING_ROOM = 500;
/** Seconds between two prison transports, how long one waits at the colony, and how far from the planet, in its radii. */
const TRANSPORT_EVERY: [number, number] = [150, 300];
const DROP_OFF: Rounds = { go: 'around', stops: [1, 1], within: [250, 1300], stay: [15, 25] };
const COLONY_ROOM = 1.8;
/** The share of the patrols in a prison system that go by the colony first. */
const GUARDS = 0.5;
/** The share of ships that are patrols in a prison system where nearly all the others are from one maker. */
const PATROLS = 0.35;
/** Seconds a named pilot stays parked next to a port, and the least room they leave around it, in pixels. */
const PARKED_SECONDS: [number, number] = [30, 90];
const PARKING_ROOM = 60;
/** Seconds a stationary ship stays where it came out before it jumps again. */
const HOLD_SECONDS: [number, number] = [90, 180];
/** How often a ship that was followed here flies on to another system without calling at a port. */
const PASSES_ON = 0.7;
/** How many places such a ship goes by first. */
const PASSING_STOPS = 2;
/** How far ahead of the pilot who followed it a ship comes out, in pixels, and how many seconds. */
const FOLLOWED_ROOM = 300;
const FOLLOWED_SECONDS = 2;

const WORKBOAT_EVERY: [number, number] = [1, 4];
const WORKBOAT_LAUNCH: [number, number] = [0, 3];
const WORKBOAT_UNITS: [number, number] = [2, 60];
const ERRANDS = 0.6;
const ERRAND: Rounds = {
	go: 'around',
	stops: [1, 3],
	within: [0, 8000],
	hops: [250, 900],
	stay: [2, 6]
};

/** Room between the ships waiting for a port to come into view, in pixels. */
const QUEUE_ROOM = 60;

/** A place in line beside whatever a port is behind: which way from the middle of it, and how far. */
interface Queue {
	front: SystemObject;
	way: { x: number; y: number };
	out: number;
	spot: { x: number; y: number };
	pilot: Autopilot;
}

/** The smallest planet worth a look, and how far off its middle cruises pass, as shares of its radius: toward the light, and to each side. */
const SIGHT_RADIUS = 100;
const SIGHT_LIT = 0.45;
const SIGHT_PAST = 1.6;
/** How far a ship keeps from the edge of the system, in pixels. */
const EDGE_ROOM = 800;
/** How much farther off than it likes a shy ship already starts to go around someone. */
const WARY = 1.4;

type Span = [number, number];
type Rounds = Extract<Leg, { go: 'around' }>;

/** What a trader is up to. Times are in ms. */
type Plan =
	| { kind: 'jump'; jump: Jump }
	| { kind: 'dock'; port: SystemObject; pilot: Autopilot; until: number; queue?: Queue; stay: Span }
	| { kind: 'wait'; port: SystemObject; until: number }
	| { kind: 'leave'; to: StarSystem; pilot: Autopilot }
	| { kind: 'patrol'; pilot: Autopilot; left: number; until: number; leg: Rounds; rest?: number }
	| {
			kind: 'sights';
			pilot: Autopilot;
			left: number;
			until: number;
			pace: number;
			sight: SystemObject;
			/** Which way the light comes from, and which side it starts from. */
			lit: { x: number; y: number };
			side: 1 | -1;
			crossing: boolean;
	  }
	| { kind: 'hold'; until: number }
	| { kind: 'follow' };

export interface Trader {
	id: string;
	name: string;
	faction?: FactionId;
	/** ID of one of the `SPECIAL_PILOTS`. */
	pilot?: string;
	/** Looks like any other ship of its class. */
	plain?: boolean;
	ship: ShipState;
	plan: Plan;
	/** When it last moved. */
	at: number;
	/** The fastest it goes without hurrying, in pixels per second. */
	cruise: number;
	behaviorClass: BehaviorClassId;
	/** What it does in each system it comes to, and what's left of that here. */
	routine: Leg[];
	legs: Leg[];
	/** Sent for in the Sandbox, and where it goes first if it patrols. */
	invited?: boolean;
	first?: { x: number; y: number };
	/** For an escort: who it flies with, and its place to the right of them and behind. */
	leader?: Trader;
	place?: FormationPlace;
	/** For an escort: how strictly it keeps its place (`Fleet.discipline`), and how it wanders off it. */
	discipline?: number;
	wander?: Wander;
	/** For a leader: which way the formation points, which changes slower than the ship turns. */
	heading: number;
	/** The port where someone asked it to come for a game, and until when it stays there. */
	meets?: { port: SystemObject; until: number };
	/** For a travelling pilot: whether it's too early for them to leave the system. */
	staying?: boolean;
	/** Until when it stops for a pilot it's calling, and the players it has called. */
	waits?: number;
	called?: Set<string>;
	/** For one that was followed here: where it came from, and whether it goes on without calling at a port. */
	came?: StarSystem;
	passing?: boolean;
	/** The tons of each good it has picked up out of space. */
	picked?: Partial<Record<GoodId, number>>;
}

/** A ship on its way to another system, first, and the escorts that go with it. */
export interface Party {
	from: StarSystem;
	to: StarSystem;
	ships: Trader[];
}

interface Arrival {
	ship: ShipClassId;
	name: string;
	faction?: FactionId;
	pilot?: string;
	fleet?: Fleet;
	behaviorClass?: BehaviorClassId;
}

const between = ([min, max]: [number, number]) => min + Math.random() * (max - min);
const whole = ([min, max]: [number, number]) => Math.floor(between([min, max + 1]));
const pick = <T>(list: T[]): T | undefined => list[Math.floor(Math.random() * list.length)];

/** One of some choices, each as likely as its share of them all. */
function pickByShare<T>(choices: [T, number][]): T | undefined {
	let left = Math.random() * choices.reduce((sum, [, share]) => sum + share, 0);
	return choices.find(([, share]) => (left -= share) < 0)?.[0];
}

const TRADER = 'trader-';
let count = 0;

export const isTrader = (id: string) => id.startsWith(TRADER);

/** Whether a ship stops next to a port instead of going in: the biggest ones, and every named pilot's. */
const staysOut = ({ pilot, ship }: Trader) => !!pilot || sendsShuttle(SHIPS[ship.shipClass]);

/** How far from the middle of a port a ship stops. Named pilots keep clear of others who come to land. */
function roomAt({ pilot, ship }: Trader, port: SystemObject): number {
	const shipClass = SHIPS[ship.shipClass];
	const room = landingRoom(shipClass, port);
	return pilot
		? Math.max(room, port.radius * 1.5 + shipClass.stats.length / 2 + PARKING_ROOM)
		: room;
}

/** Flies a system's traders: each jumps in, docks somewhere for a while, and jumps out again. */
export class Traffic {
	traders: Trader[] = [];
	private nextAt: number;
	private workboatAt: number;
	/** Stays of travelling pilots that already had a ship here, by pilot and when they arrived. */
	private visits = new Set<string>();
	private raidAt: number;
	private transportAt: number;
	/** The players' ships that shy ones keep away from. */
	private watchers: ShipState[] = [];

	constructor(
		private system: StarSystem,
		now: number,
		/** Whether a travelling pilot isn't where the clock says. */
		private missing: (pilot: string) => boolean = () => false
	) {
		this.nextAt = now - HEAD_START * 1000;
		this.workboatAt = this.nextAt;
		this.raidAt = now + between(FIRST_RAID) * 1000;
		this.transportAt = now - HEAD_START * 1000 + between(TRANSPORT_EVERY) * 1000;
		for (let left = HEAD_START; left > 0; left -= STEP * 3) {
			const then = now - left * 1000;
			moveObjects(system.objects, then);
			this.step(then, STEP * 3);
		}
		moveObjects(system.objects, now);
	}

	/** Moves every trader on by `dt` seconds. The system's objects have to be where they are at `now`. Returns whether anything changed. */
	step(now: number, dt: number, players: ShipState[] = []): boolean {
		this.watchers = players.filter(({ landed, jumping }) => !landed && !jumping);
		let changed = false;
		const traffic = this.trafficAt(now);
		// The wait may have been made shorter since the last arrival.
		if (traffic) this.nextAt = Math.min(this.nextAt, now + traffic.every[1] * 1000);
		if (traffic && now >= this.nextAt) {
			this.nextAt = now + between(traffic.every) * 1000;
			const groups = this.traders.filter(
				({ leader, ship }) => !leader && !SHIPS[ship.shipClass].portWorkboat
			);
			if (groups.length < traffic.most) changed = this.arrive(now);
		}
		if (traffic && now >= this.workboatAt) {
			this.workboatAt = now + between(WORKBOAT_EVERY) * 1000;
			const out = this.traders.filter(
				({ plan, ship }) => SHIPS[ship.shipClass].portWorkboat && plan.kind !== 'wait'
			);
			const wanted = workboatsFor(traffic.most, this.portsFor('patchbay').length);
			if (out.length < wanted && this.launchWorkboat(now)) changed = true;
		}
		if (traffic && now >= this.raidAt) {
			this.raidAt = now + between(RAID_EVERY) * 1000;
			if (this.raid(now)) changed = true;
		}
		if (traffic && now >= this.transportAt) {
			this.transportAt = now + between(TRANSPORT_EVERY) * 1000;
			if (this.transport(now)) changed = true;
		}
		if (this.followRoamers(now)) changed = true;
		const before = this.traders.length;
		this.traders = this.traders.filter((trader) => {
			// One that stays outside is still there to see, moving along with the port.
			const docked = trader.plan.kind === 'wait' && !staysOut(trader);
			const stays = this.move(trader, now, dt);
			if (docked && trader.plan.kind === 'wait') return stays;
			trader.at = now;
			changed = true;
			return stays;
		});
		return changed || this.traders.length !== before;
	}

	/** Has a ship with a job stop until the player it's calling answers. Only once for each player. */
	call(id: string, player: string, now: number): void {
		const trader = this.traders.find((trader) => trader.id === id);
		if (!trader || !shipHasJob(id) || trader.called?.has(player)) return;
		(trader.called ??= new Set()).add(player);
		// Escorts go where their leader goes, so it's the leader that has to stop.
		(trader.leader ?? trader).waits = now + ENCOUNTERS.call * 1000;
	}

	/**
	 * Sends a ship to a port with a bar and has it stay there until a time, or returns null if there's
	 * no port for it that's `open`. One that's already heading for such a port keeps to it.
	 */
	meet(
		id: string,
		until: number,
		now: number,
		open: (port: SystemObject) => boolean
	): SystemObject | null {
		const trader = this.traders.find((trader) => trader.id === id);
		if (!trader || trader.leader || SHIPS[trader.ship.shipClass].flags.stationary) return null;
		const { plan, ship } = trader;
		if (plan.kind === 'jump' && plan.jump.to !== this.system) return null;
		const ports = this.portsFor(ship.shipClass).filter((port) => !port.gateway && open(port));
		const inView = ports.filter((port) => !occluderOf(port, this.system.objects));
		const headed = 'port' in plan ? plan.port : trader.meets?.port;
		const away = ({ x, y }: SystemObject) => Math.hypot(x - ship.x, y - ship.y);
		const port =
			ports.find((one) => one === headed) ??
			(inView.length ? inView : ports).sort((a, b) => away(a) - away(b))[0];
		if (!port) return null;
		trader.meets = { port, until };
		trader.waits = undefined;
		if (plan.kind === 'wait' && plan.port === port) plan.until = Math.max(plan.until, until);
		else if (plan.kind !== 'jump') {
			ship.landed = null;
			this.dock(trader, now);
		}
		return port;
	}

	/** Lets a ship that got its answer go on its way soon. */
	answered(id: string, now: number): void {
		const trader = this.traders.find((trader) => trader.id === id);
		const lead = trader?.leader ?? trader;
		if (lead?.waits && lead.waits > now) lead.waits = now + ENCOUNTERS.answered * 1000;
	}

	/**
	 * Has a special pilot jump in with any escorts, in place of themselves if they're here already.
	 * Where there's no port to visit, they fly by `near` and look around before they go.
	 */
	invite(id: string, now: number, near = { x: 0, y: 0 }): void {
		const pilot = SPECIAL_PILOTS.find((one) => one.id === id);
		if (!pilot) return;
		this.traders = this.traders.filter(
			(trader) => trader.pilot !== id && trader.leader?.pilot !== id
		);
		const already = this.traders.length;
		const fleet = pilot.escorted ? FLEETS.find(({ lead }) => lead === pilot.ship) : undefined;
		this.arrive(now, { ...pilot, pilot: id, fleet });
		for (const trader of this.traders.slice(already)) {
			trader.invited = true;
			if (trader.leader || this.pickPort(pilot.ship)) continue;
			const room = SHIPS[pilot.ship].stats.length / 2 + PASSING_ROOM;
			const first = { x: near.x + room, y: near.y - room / 2 };
			Object.assign(trader, { routine: [PATROL], first });
		}
	}

	/** Has a salvage ship jump in, and returns it. It leaves again unless it's sent somewhere with `goTo`. */
	salvager(ship: ShipClassId, now: number): Trader | null {
		const already = this.traders.length;
		const taken = new Set(this.traders.map(({ name }) => name));
		const name = pick(TRADER_NAMES.filter((name) => !taken.has(name))) ?? SHIPS[ship].name;
		const faction = this.pickFaction();
		if (!this.arrive(now, { ship, name, faction, behaviorClass: 'salvager' })) return null;
		const trader = this.traders[already];
		return Object.assign(trader, {
			routine: [],
			invited: this.system.traffic ? undefined : true
		});
	}

	/** The salvage ships that nobody is playing within `reach` of a place. */
	salvagersNear({ x, y }: { x: number; y: number }, reach: number): Trader[] {
		return this.traders.filter(
			({ ship, leader, plan, behaviorClass }) =>
				(behaviorClass === 'salvager' || ship.shipClass === 'magpie') &&
				!leader &&
				!ship.landed &&
				plan.kind !== 'jump' &&
				Math.hypot(ship.x - x, ship.y - y) < reach
		);
	}

	/** Has a ship fly to a place, which may move, and stay there. */
	goTo(id: string, spot: { x: number; y: number }, now: number): void {
		const trader = this.traders.find((trader) => trader.id === id);
		if (!trader || trader.plan.kind === 'jump') return;
		trader.legs = [];
		const until = now + SALVAGE_SECONDS * 1000;
		const stay: Span = [SALVAGE_SECONDS, SALVAGE_SECONDS];
		const leg: Rounds = { go: 'around', stops: [1, 1], within: PATROL.within, stay };
		trader.plan = { kind: 'patrol', pilot: new Autopilot(spot), left: 1, until, leg };
	}

	/** Has a salvage ship look around once or twice more, further out each time, and jump out. */
	moveOn(id: string, now: number): void {
		const trader = this.traders.find((trader) => trader.id === id);
		if (!trader || trader.plan.kind === 'jump') return;
		Object.assign(trader, { legs: [], passing: true });
		this.patrol(trader, whole(STROLL.stops), STROLL, now + PATIENCE * 1000);
	}

	/** Has a salvage ship tow a wreck to the closest port that buys scrap, or out of the system if none does. */
	headHome(id: string, now: number): void {
		const trader = this.traders.find((trader) => trader.id === id);
		if (!trader || trader.plan.kind === 'jump') return;
		const { ship } = trader;
		trader.legs = [];
		trader.cruise *= TOWING;
		const away = ({ x, y }: SystemObject) => Math.hypot(x - ship.x, y - ship.y);
		const port = this.portsFor(ship.shipClass)
			.filter((port) => marketOf(port).scrap)
			.sort((a, b) => away(a) - away(b))[0];
		if (port) this.dock(trader, now, DOCKED_SECONDS, port);
		else this.leave(trader);
	}

	/** Has a ship of a behavior class jump in, for the Sandbox. */
	show(id: BehaviorClassId, now: number): void {
		const { show, name, seeks } = BEHAVIOR_CLASSES[id];
		if (!show || seeks) return;
		const already = this.traders.length;
		this.arrive(now, { ...show, name, behaviorClass: id });
		for (const trader of this.traders.slice(already)) trader.invited = true;
	}

	/**
	 * Brings in a fleet from a faction the system's owner is at odds with, and a patrol of theirs to
	 * meet it unless enough of their warships are around. In a region where raids only come to some
	 * systems, a patrol always does. The fighting is up to the players' browsers.
	 */
	private raid(now: number): boolean {
		const owner = factionOf(this.system);
		const raiders = FLEETS.find(({ visits }) => visits === 'enemy');
		const faction = raiders && pick(this.visitors(raiders));
		if (!owner || !faction) return false;
		const out = between(PATROL.within);
		const angle = Math.random() * Math.PI * 2;
		const spot = { x: Math.sin(angle) * out, y: -Math.cos(angle) * out };
		const guards = this.traders.filter(
			({ faction, ship }) =>
				faction === owner && temperamentOf(SHIPS[ship.shipClass], faction).id === 'warship'
		);
		const patrol = FLEETS.find(({ lead }) => lead === 'corvette');
		this.send(now, raiders, faction, spot);
		if (patrol && (regionOf(this.system.id)?.raided || guards.length < DEFENDERS))
			this.send(now, patrol, owner, { x: spot.x + MEETING_ROOM, y: spot.y });
		return true;
	}

	/** Brings a prison transport and its escorts in, to wait beside the colony for a while and leave. */
	private transport(now: number): boolean {
		const spot = this.colonySpot();
		const { faction } = prisonIn(this.system.id) ?? {};
		const { name, lead: ship } = PRISON_TRANSPORT;
		if (!spot || this.traders.some((trader) => trader.name === name)) return false;
		const already = this.traders.length;
		if (!this.arrive(now, { ship, name, faction, fleet: PRISON_TRANSPORT })) return false;
		Object.assign(this.traders[already], { routine: [DROP_OFF], first: spot });
		return true;
	}

	/** A place beside the planet with the colony that moves along with it, if the system has one. */
	private colonySpot(): { x: number; y: number } | null {
		const { object } = prisonIn(this.system.id) ?? {};
		const planet = this.system.objects.find(({ id }) => id === object);
		if (!planet) return null;
		const angle = Math.random() * Math.PI * 2;
		const out = planet.radius * COLONY_ROOM;
		return {
			get x() {
				return planet.x + Math.sin(angle) * out;
			},
			get y() {
				return planet.y - Math.cos(angle) * out;
			}
		};
	}

	/** Has a fleet of a faction jump in and go to a place first. */
	private send(
		now: number,
		fleet: Fleet,
		faction: FactionId,
		first: { x: number; y: number }
	): void {
		const already = this.traders.length;
		const taken = new Set(this.traders.map(({ name }) => name));
		const name = pick(TRADER_NAMES.filter((name) => !taken.has(name))) ?? SHIPS[fleet.lead].name;
		this.arrive(now, { ship: fleet.lead, name, faction, fleet });
		const lead = this.traders[already];
		if (lead) lead.first = first;
	}

	/** Has the server's copy of a ship stay put for a while, as a player's browser flies it in a fight. */
	hold(trader: Trader, until: number): void {
		(trader.leader ?? trader).waits = until;
	}

	/** A ship that's jumping out, with whoever it flies with. Null if it isn't leaving. */
	partyOf(id: string): Party | null {
		const trader = this.traders.find((trader) => trader.id === id);
		if (!trader) return null;
		const lead = trader.leader && this.traders.includes(trader.leader) ? trader.leader : trader;
		if (lead.plan.kind !== 'jump' || lead.plan.jump.to === this.system) return null;
		const escorts = this.traders.filter(({ leader }) => leader === lead);
		return { from: this.system, to: lead.plan.jump.to, ships: [lead, ...escorts] };
	}

	/** Has ships that a pilot followed out of another system come out here, just ahead of the pilot. */
	bring({ from, ships: [first, ...escorts] }: Party, now: number): void {
		const known = ({ id, pilot }: Trader) =>
			this.traders.some((one) => one.id === id || (!!pilot && one.pilot === pilot));
		if (known(first)) return;
		const bearing = bearingTo(from, this.system);
		const ahead = { x: Math.sin(bearing) * FOLLOWED_ROOM, y: -Math.cos(bearing) * FOLLOWED_ROOM };
		const distance = jumpDistanceOf(newShip(first.ship.shipClass));
		const enter = (trader: Trader, leader?: Trader) => {
			const { x, y } = trader.place && leader ? placeAt(bearing, trader.place) : { x: 0, y: 0 };
			const beside = { x: ahead.x + x, y: ahead.y + y };
			const entered = this.enter(from, trader.ship.shipClass, distance, now, trader, beside);
			const { id, name, faction, pilot, plain, cruise, called } = trader;
			const { place, discipline, wander } = trader;
			const invited = this.system.traffic ? undefined : true;
			Object.assign(entered, { id, name, faction, pilot, plain, cruise, called, invited });
			Object.assign(entered, { behaviorClass: trader.behaviorClass, routine: trader.routine });
			return Object.assign(entered, leader && { leader, place, discipline, wander });
		};
		const lead = enter(first);
		lead.came = from;
		lead.passing = !(first.pilot && isRoamer(first.pilot)) && Math.random() < PASSES_ON;
		const party = [lead, ...escorts.map((escort) => enter(escort, lead))];
		for (const trader of party) this.move(trader, now, FOLLOWED_SECONDS);
	}

	/** Takes a ship away that a pilot destroyed. Its escorts leave by themselves. */
	lose(id: string): void {
		this.traders = this.traders.filter((trader) => trader.id !== id);
	}

	/** Takes away everyone who was sent for. */
	sendAway(): void {
		this.traders = this.traders.filter(({ invited }) => !invited);
	}

	private get neighbors(): StarSystem[] {
		return this.system.links.flatMap((id) => findSystem(id) ?? []);
	}

	/** Where a ship goes next: any system next door, but not straight back if it was followed here. */
	private onward({ came }: Trader): StarSystem | undefined {
		return pick(this.neighbors.filter((system) => system.id !== came?.id)) ?? pick(this.neighbors);
	}

	/** The system's traffic with whatever its events bring. */
	private trafficAt(now: number) {
		const { traffic, id } = this.system;
		return traffic && trafficDuring(traffic, id, now);
	}

	private pickClass(): ShipClass {
		const traffic = this.trafficAt(Date.now());
		const specials = this.system.id === SPECIALS_SYSTEM;
		const maker = regionOf(this.system.id)?.maker;
		if (maker && prisonIn(this.system.id) && Math.random() < PATROLS) {
			const { ships } = SHIP_GROUPS['military-patrols'];
			const guard = pickByShare(Object.entries(ships) as [ShipClassId, number][]);
			if (guard) return SHIPS[guard];
		}
		const odds = traffic && classOdds(traffic, systemTech(this.system), specials, maker);
		return (odds && pickByShare(odds)) ?? Object.values(SHIPS)[0];
	}

	/**
	 * How often a fleet comes, more so where a group the system leans toward includes it. Where a
	 * maker's ships are most of the traffic, fleets led by other makers' ships are rarer to match. So are
	 * those led by high tier ships, apart from raids and visits.
	 */
	private fleetShare(fleet: Fleet): number {
		const groups = Object.entries(this.trafficAt(Date.now())?.groups ?? {}) as [
			ShipGroupId,
			number
		][];
		const boost = groups.reduce(
			(sum, [id, weight]) => sum + (SHIP_GROUPS[id].fleets?.includes(fleet.lead) ? weight : 0),
			0
		);
		if (fleet.visits && !this.visitors(fleet).length) return 0;
		if (!fliesIn(SHIPS[fleet.lead], this.system.traffic?.factions ?? {})) return 0;
		const maker = regionOf(this.system.id)?.maker;
		const theirs = !maker || SHIPS[fleet.lead].maker === maker.id;
		const seen = fleet.visits ? 1 : wildShare(SHIPS[fleet.lead], systemTech(this.system));
		return fleet.share * seen * (1 + boost) * (theirs ? 1 : (1 - maker.share) / maker.share);
	}

	/** The ports a ship can dock at. */
	private portsFor(shipClass: ShipClassId): SystemObject[] {
		const maxSpeed = SHIPS[shipClass].stats.maxSpeed * CRUISE;
		return this.system.objects.filter((object) => {
			const { vx, vy } = motionOf(object);
			return object.landable && !isDerelict(object) && Math.hypot(vx, vy) < maxSpeed * CATCHABLE;
		});
	}

	/** Somewhere to dock: a station if the system has any, or else a planet. */
	private pickPort(shipClass: ShipClassId): SystemObject | undefined {
		const ports = this.portsFor(shipClass);
		const stations = ports.filter(({ kind }) => kind === 'station');
		return pick(stations.length ? stations : ports);
	}

	/** The factions a fleet that only visits some systems can come here for. */
	private visitors(fleet: Fleet): FactionId[] {
		const owner = factionOf(this.system);
		if (!owner || (fleet.visits === 'enemy' && !isRaided(this.system.id))) return [];
		const related =
			fleet.visits === 'own'
				? [owner]
				: fleet.visits === 'allied'
					? RELATIONS[owner].allies
					: RELATIONS[owner].enemies;
		return related.filter((id) => !fleet.factions || fleet.factions.includes(id));
	}

	private pickFaction(only?: FactionId[]): FactionId | undefined {
		const shares = Object.entries(this.system.traffic?.factions ?? {}) as [FactionId, number][];
		return pickByShare(only ? shares.filter(([id]) => only.includes(id)) : shares);
	}

	/** Who comes next: now and then a special pilot or a fleet, and otherwise a trader. */
	private pickArrival(): Arrival {
		const { fleets = 0, pilots = 0 } = this.system.traffic ?? {};
		const taken = new Set(this.traders.map(({ name }) => name));
		const roll = Math.random();
		// Someone who lives here is always around: they're next in whenever they're not.
		const resident = SPECIAL_PILOTS.find(
			({ home, name }) => home === this.system.id && !taken.has(name)
		);
		if (resident) {
			const fleet = resident.escorted
				? FLEETS.find(({ lead }) => lead === resident.ship)
				: undefined;
			return { ...resident, pilot: resident.id, fleet };
		}
		const pilot =
			roll < pilots
				? pick(
						SPECIAL_PILOTS.filter(
							({ id, name, rarity, home }) =>
								!home && !taken.has(name) && !isRoamer(id) && RARITIES[rarity].chance > 0
						)
					)
				: undefined;
		// The rarer the pilot, the more often an ordinary ship comes in their place.
		const passed = !!pilot && Math.random() >= RARITIES[pilot.rarity].chance;
		if (pilot && !passed) {
			const fleet = pilot.escorted ? FLEETS.find(({ lead }) => lead === pilot.ship) : undefined;
			return { ...pilot, pilot: pilot.id, fleet };
		}
		const fleet =
			!passed && roll < pilots + fleets
				? pickByShare(FLEETS.map((one): [Fleet, number] => [one, this.fleetShare(one)]))
				: undefined;
		let ship = fleet?.lead ?? this.pickClass().id;
		const guards =
			!fleet?.visits && ['patrol', 'navy'].includes(behaviorOf(SHIPS[ship]))
				? prisonIn(this.system.id)?.faction
				: undefined;
		// A warship that only someone else flies has no business guarding a colony.
		if (guards && (SHIPS[ship].faction ?? guards) !== guards) ship = 'corvette';
		const name = pick(TRADER_NAMES.filter((name) => !taken.has(name))) ?? SHIPS[ship].name;
		const faction =
			SHIPS[ship].faction ??
			guards ??
			(fleet?.visits ? pick(this.visitors(fleet)) : this.pickFaction(fleet?.factions));
		return { ship, name, faction, fleet };
	}

	/**
	 * Brings travelling pilots in as they reach the system, from the one they came from, keeps them
	 * around and sends them off toward their next one shortly before their stay is over, so they come
	 * and go as the map shows.
	 */
	private followRoamers(now: number): boolean {
		let changed = false;
		const places = roamersAt(now);
		for (const trader of this.traders) {
			const { pilot, leader, invited, meets, waits = 0 } = trader;
			if (!pilot || leader || invited || !isRoamer(pilot)) continue;
			if (now < Math.max(waits, meets?.until ?? 0)) continue;
			if (!places.some(({ roamer }) => roamer.pilot.id === pilot))
				changed = this.depart(trader, null) || changed;
		}
		for (const { roamer, system, previous, phase, since, until, next } of places) {
			const { pilot } = roamer;
			const ship = this.traders.find(
				(trader) => trader.pilot === pilot.id && !trader.leader && !trader.invited
			);
			if (this.missing(pilot.id) || now < Math.max(ship?.waits ?? 0, ship?.meets?.until ?? 0))
				continue;
			const here = system === this.system && phase !== 'jumping';
			// Followed here, it can be a little ahead of the clock.
			if (ship && !here && next === this.system) continue;
			const visit = `${pilot.id}:${since}`;
			if (here && ship?.came) this.visits.add(visit);
			if (here && !ship) {
				if (this.visits.has(visit)) continue;
				if (this.visits.size > 500) this.visits.clear();
				this.visits.add(visit);
				const fleet = pilot.escorted ? FLEETS.find(({ lead }) => lead === pilot.ship) : undefined;
				const arrival = { ...pilot, pilot: pilot.id, fleet };
				changed = this.arrive(now, arrival, previous ?? undefined) || changed;
			} else if (ship && !here) changed = this.depart(ship, null) || changed;
			else if (ship && now >= until - DEPARTURE * 1000)
				changed = this.depart(ship, next) || changed;
			else if (ship) ship.staying = true;
		}
		return changed;
	}

	/** Has a ship stop what it's doing and head out, toward a system if it's one next door. */
	private depart(trader: Trader, to: StarSystem | null): boolean {
		const { plan, ship } = trader;
		trader.staying = false;
		const toward = to && this.system.links.includes(to.id) ? to : undefined;
		if (plan.kind === 'jump') return false;
		// Already on its way out: it only turns if it was heading somewhere else.
		if (plan.kind === 'leave') return !!toward && plan.to !== toward && this.leave(trader, toward);
		if (plan.kind === 'wait') {
			const { vx, vy } = motionOf(plan.port);
			const { x, y } = staysOut(trader) ? ship : plan.port;
			Object.assign(ship, { x, y, vx, vy, landed: null });
		}
		return this.leave(trader, toward);
	}

	private arrive(now: number, given?: Arrival, came?: StarSystem): boolean {
		const arrival = given ?? this.pickArrival();
		const from = came && this.system.links.includes(came.id) ? came : pick(this.neighbors);
		if (!from) return false;
		const { ship, name, faction, pilot, fleet, behaviorClass } = arrival;
		const distance = jumpDistanceOf(newShip(ship));
		const { maxSpeed, length } = SHIPS[ship].stats;
		const lead = this.enter(from, ship, distance, now, {
			name,
			faction,
			pilot,
			plain: !!fleet && !pilot,
			behaviorClass: behaviorClass ?? (pilot ? behaviorOf(SHIPS[ship], faction) : undefined),
			routine: pilot && !fleet ? [DOCK] : undefined,
			cruise: maxSpeed * CRUISE
		});
		const { faction: owner } = prisonIn(this.system.id) ?? {};
		if (!given && lead.behaviorClass === 'patrol' && faction === owner && Math.random() < GUARDS)
			lead.first = this.colonySpot() ?? undefined;
		if (!fleet) return true;

		const escorts = fleet.escorts.flatMap(({ ship, count }) =>
			Array.from({ length: whole(count) }, () => ship)
		);
		const lengths = escorts.map((id) => SHIPS[id].stats.length);
		const places = layOut(fleet.formation ?? 'vee', length, lengths);
		const names = SPECIAL_PILOTS.find(({ id }) => id === pilot)?.escortNames;
		escorts.forEach((escort, i) => {
			const stats = SHIPS[escort].stats;
			const place = places[i];
			lead.cruise = Math.min(lead.cruise, stats.maxSpeed * ESCORT_PACE);
			this.enter(
				from,
				escort,
				distance,
				now,
				{
					name: names?.[escort] ?? `${name} escort`,
					faction,
					plain: true,
					cruise: stats.maxSpeed,
					leader: lead,
					place,
					discipline: fleet.discipline ?? 1,
					wander: newWander()
				},
				placeAt(lead.ship.angle, place)
			);
		});
		return true;
	}

	private launchWorkboat(now: number): boolean {
		const shipClass = pickByShare(Object.entries(WORKBOATS) as [ShipClassId, number][]);
		if (!shipClass) return false;
		const open = this.portsFor(shipClass).filter((port) => !occluderOf(port, this.system.objects));
		const port = pick(open);
		if (!port) return false;
		const { name, stats } = SHIPS[shipClass];
		const { vx, vy } = motionOf(port);
		const angle = Math.random() * Math.PI * 2;
		const out = Math.sqrt(Math.random()) * landingRoom(SHIPS[shipClass], port);
		const x = port.x + Math.sin(angle) * out;
		const y = port.y - Math.cos(angle) * out;
		this.traders.push({
			id: `${TRADER}${++count}`,
			name: `${name} ${whole(WORKBOAT_UNITS)}`,
			faction: this.pickFaction(),
			behaviorClass: 'port-service',
			routine: [],
			legs: Math.random() < ERRANDS ? [ERRAND, DOCK] : [DOCK],
			at: now,
			cruise: stats.maxSpeed * CRUISE,
			heading: angle,
			ship: {
				shipClass,
				x,
				y,
				vx,
				vy,
				angle,
				thrust: false,
				boost: false,
				retro: false,
				landed: port.id,
				jumping: false
			},
			plan: { kind: 'wait', port, until: now + between(WORKBOAT_LAUNCH) * 1000 }
		});
		return true;
	}

	private workboatPort({ ship }: Trader): SystemObject | undefined {
		const ports = this.portsFor(ship.shipClass);
		const away = ports.filter(({ x, y, radius }) => Math.hypot(x - ship.x, y - ship.y) > radius);
		return pick(away.length ? away : ports);
	}

	/** Adds a ship that's coming out of hyperspace. */
	private enter(
		from: StarSystem,
		shipClass: ShipClassId,
		distance: number,
		now: number,
		rest: Pick<
			Trader,
			| 'name'
			| 'faction'
			| 'pilot'
			| 'plain'
			| 'cruise'
			| 'leader'
			| 'place'
			| 'discipline'
			| 'wander'
		> &
			Partial<Pick<Trader, 'behaviorClass' | 'routine'>>,
		beside?: { x: number; y: number }
	): Trader {
		const ship: ShipState = {
			shipClass,
			x: 0,
			y: 0,
			vx: 0,
			vy: 0,
			angle: 0,
			thrust: false,
			boost: false,
			retro: false,
			landed: null,
			jumping: true
		};
		const jump = Jump.arriving(from, this.system, ship, distance, beside);
		const id = `${TRADER}${++count}`;
		const behaviorClass = rest.behaviorClass ?? behaviorOf(SHIPS[shipClass], rest.faction, id);
		const trader: Trader = {
			...rest,
			id,
			behaviorClass,
			routine: rest.routine ?? BEHAVIOR_CLASSES[behaviorClass].routine,
			ship,
			plan: { kind: 'jump', jump },
			legs: [],
			at: now,
			heading: ship.angle
		};
		this.traders.push(trader);
		return trader;
	}

	/** Moves one on, and returns false once it has left the system. */
	private move(trader: Trader, now: number, dt: number): boolean {
		for (let left = dt; left > 0; left -= STEP)
			if (!this.advance(trader, now, Math.min(left, STEP))) return false;
		return true;
	}

	private advance(trader: Trader, now: number, dt: number): boolean {
		const { ship, plan } = trader;
		const full = flownStats(SHIPS[ship.shipClass], SHIPS[ship.shipClass].stats);
		if (plan.kind === 'jump') {
			plan.jump.step(dt, full);
			if (plan.jump.phase === 'tunnel') return false;
			if (plan.jump.phase === 'done') this.settle(trader, now);
			return true;
		}
		if (plan.kind === 'follow') return this.follow(trader, now, dt);
		if (plan.kind !== 'wait' && trader.waits && now < trader.waits) {
			this.stop(ship, full.acceleration, dt);
			// The time it gives itself to dock or patrol doesn't run out meanwhile.
			if ('until' in plan) plan.until += dt * 1000;
			return true;
		}
		if (plan.kind === 'hold') {
			this.stop(ship, full.acceleration, dt);
			if (now < plan.until) return true;
			const to = this.onward(trader);
			if (!to) return false;
			this.jumpTo(trader, to);
			return true;
		}
		if (plan.kind === 'wait') {
			const { vx, vy } = motionOf(plan.port);
			Object.assign(ship, { x: ship.x + vx * dt, y: ship.y + vy * dt, vx, vy });
			if (staysOut(trader)) {
				// It waits for the shuttle to come back up before it goes.
				if (now >= plan.until - SHUTTLE_SECONDS * 1000) ship.landed = null;
				return now < plan.until || !!trader.staying || this.proceed(trader, now);
			}
			if (now < plan.until) return true;
			const spot = landingSpot(plan.port, ship, roomAt(trader, plan.port));
			Object.assign(ship, { ...spot, landed: null });
			return this.proceed(trader, now);
		}

		if (plan.kind === 'patrol' && plan.rest) {
			this.stop(ship, full.acceleration, dt);
			if (now < plan.rest) return true;
			return plan.left <= 1
				? this.proceed(trader, now)
				: this.patrol(trader, plan.left - 1, plan.leg, now + PATIENCE * 1000);
		}
		if (plan.kind === 'sights') this.aimSight(plan);
		const docking = plan.kind === 'dock';
		if (docking && !this.lineUp(trader, plan, now)) return this.leave(trader);
		const queue = docking ? plan.queue : undefined;
		const stats = {
			...full,
			maxSpeed: trader.cruise * (plan.kind === 'sights' && plan.crossing ? plan.pace : 1),
			acceleration: full.acceleration * (docking ? GENTLE : 1)
		};
		if (this.goAround(trader, (queue?.pilot ?? plan.pilot).to, full, dt))
			return plan.kind === 'leave' || now <= plan.until || this.leave(trader);
		const { hasRetroThrusters } = SHIPS[ship.shipClass].flags;
		const arrived = (queue?.pilot ?? plan.pilot).steer(
			ship,
			stats,
			dt,
			() => null,
			hasRetroThrusters
		);
		fly(ship, stats.acceleration, stats.maxSpeed, dt);
		trader.heading = comeAround(trader.heading, ship, dt);
		if (plan.kind === 'leave') {
			if (!arrived) return true;
			this.jumpTo(trader, plan.to);
		} else if (plan.kind === 'patrol') {
			if (now > plan.until) return this.leave(trader);
			if (arrived && plan.leg.stay) {
				plan.rest = now + between(plan.leg.stay) * 1000;
				return true;
			}
			// The biggest ships call at a port before they go.
			if (arrived && plan.left <= 1)
				return sendsShuttle(SHIPS[ship.shipClass]) && !trader.passing && !trader.legs.length
					? this.dock(trader, now)
					: this.proceed(trader, now);
			if (arrived) this.patrol(trader, plan.left - 1, plan.leg, plan.until);
		} else if (plan.kind === 'sights') {
			if (now > plan.until) return this.proceed(trader, now);
			const { x, y } = plan.pilot.to;
			if (Math.hypot(x - ship.x, y - ship.y) > 60 + full.length / 4) return true;
			if (plan.crossing) return this.seeSights(trader, plan.left - 1, plan.pace, now, plan.sight);
			plan.crossing = true;
			plan.until = now + this.sightSeconds(trader, plan) * 1000;
		} else if (queue) {
			return true;
		} else if (arrived || this.canDock(plan.port, trader)) {
			const { vx, vy } = motionOf(plan.port);
			const shuttle = sendsShuttle(SHIPS[ship.shipClass]);
			const parks = staysOut(trader) && !shuttle;
			const landed = parks ? null : plan.port.id;
			Object.assign(ship, { vx, vy, thrust: false, retro: false, landed });
			const trips = shuttle ? SHUTTLE_SECONDS * 2 : 0;
			const stay = now + (between(parks ? PARKED_SECONDS : plan.stay) + trips) * 1000;
			const until = Math.max(stay, trader.meets?.until ?? 0);
			trader.plan = { kind: 'wait', port: plan.port, until };
		} else if (now > plan.until) return this.leave(trader);
		return true;
	}

	private stop(ship: ShipState, deceleration: number, dt: number): void {
		const slowing = brake(ship, deceleration, dt);
		Object.assign(ship, { x: ship.x + ship.vx * dt, y: ship.y + ship.vy * dt, thrust: false });
		ship.retro = slowing && SHIPS[ship.shipClass].flags.hasRetroThrusters;
	}

	/**
	 * Gives a ship a place in line while its port is out of view, on the side where it will come out,
	 * and sends it on once it does. Returns false if that would take too long.
	 */
	private lineUp({ ship }: Trader, plan: Extract<Plan, { kind: 'dock' }>, now: number): boolean {
		const { port } = plan;
		const { objects } = this.system;
		const front = occluderOf(port, objects);
		if (!front) {
			plan.queue = undefined;
			return true;
		}
		plan.until = now + PATIENCE * 1000;
		if (plan.queue?.front !== front) {
			const way = wayOut(port, front, objects, now);
			if (!way) return false;
			const half = SHIPS[ship.shipClass].stats.length / 2;
			const ahead = this.traders.flatMap(({ plan: other, ship: { shipClass } }) =>
				other !== plan && other.kind === 'dock' && other.queue?.front === front
					? [other.queue.out + SHIPS[shipClass].stats.length / 2 + QUEUE_ROOM]
					: []
			);
			const out = Math.max(front.radius + port.radius * 2, ...ahead) + half;
			const spot = { x: 0, y: 0 };
			plan.queue = { front, way, out, spot, pilot: new Autopilot(spot) };
		}
		const { way, out, spot } = plan.queue;
		Object.assign(spot, { x: front.x + way.x * out, y: front.y + way.y * out });
		return true;
	}

	/** All of it over the port, and as good as stopped next to it. */
	private canDock(port: SystemObject, trader: Trader): boolean {
		if (staysOut(trader)) return false;
		const { ship } = trader;
		const { vx, vy } = motionOf(port);
		const distance = Math.hypot(port.x - ship.x, port.y - ship.y);
		const reach = Math.max(port.radius * DOCK_REACH, roomAt(trader, port) + DOCK_MARGIN);
		return distance < reach && Math.hypot(ship.vx - vx, ship.vy - vy) < DOCK_SPEED;
	}

	private jumpTo(trader: Trader, to: StarSystem): void {
		const { ship } = trader;
		const jump = new Jump(this.system, to, ship, {
			jumpDistance: jumpDistanceOf(newShip(ship.shipClass)),
			straight: SHIPS[ship.shipClass].flags.hasRetroThrusters
		});
		trader.plan = { kind: 'jump', jump };
	}

	/** Keeps an escort in its place, and jumps after its leader. */
	private follow(trader: Trader, now: number, dt: number): boolean {
		const { ship, leader, place, wander, discipline = 1 } = trader;
		if (!leader || !place || !wander || !this.traders.includes(leader)) return this.leave(trader);
		if (leader.plan.kind === 'jump' && leader.plan.jump.to !== this.system) {
			this.jumpTo(trader, leader.plan.jump.to);
			return true;
		}
		const { stats } = SHIPS[ship.shipClass];
		const [lead, own] = [leader.ship, ship].map((one) => SHIPS[one.shipClass].stats.length);
		const spot = wanderFrom(
			placeAt(leader.heading, place),
			wander,
			discipline,
			now / 1000,
			lead,
			own
		);
		const { x, y, vx, vy } = leader.ship;
		keepPlace(
			ship,
			stats,
			{ x: x + spot.x, y: y + spot.y, vx, vy },
			leader.heading,
			discipline,
			dt
		);
		fly(ship, stats.acceleration, stats.maxSpeed, dt);
		return true;
	}

	private patrol(
		trader: Trader,
		left: number,
		leg: Rounds,
		until: number,
		first?: { x: number; y: number }
	): true {
		const { hops, rocks } = leg;
		const { x, y } = trader.ship;
		const [low, high] = (rocks && this.system.asteroids?.belt) || leg.within;
		const most = Math.min(high, systemRadius(this.system) - EDGE_ROOM);
		const angle = Math.random() * Math.PI * 2;
		const distance = between(hops ?? [Math.min(low, most), most]);
		let spot = first ?? { x: Math.sin(angle) * distance, y: -Math.cos(angle) * distance };
		if (hops && !first) {
			const [toX, toY] = [x + spot.x, y + spot.y];
			const out = Math.hypot(toX, toY) || 1;
			const share = Math.max(low, Math.min(most, out)) / out;
			spot = { x: toX * share, y: toY * share };
		}
		trader.plan = { kind: 'patrol', pilot: new Autopilot(spot), left, until, leg };
		return true;
	}

	/** Heads for the next thing worth seeing, or goes on with what's next once it has seen enough. */
	private seeSights(
		trader: Trader,
		left: number,
		pace: number,
		now: number,
		seen?: SystemObject
	): boolean {
		const { ship } = trader;
		const suns = this.system.objects.filter(isSun);
		const slow = trader.cruise * pace * CATCHABLE;
		const sight = pick(
			this.system.objects.filter((object) => {
				const { vx, vy } = motionOf(object);
				const big = object.kind === 'planet' && object.radius >= SIGHT_RADIUS && !object.gateway;
				return big && object !== seen && Math.hypot(vx, vy) < slow;
			})
		);
		if (!sight || left <= 0) return this.proceed(trader, now);
		const away = (one: SystemObject) => Math.hypot(one.x - sight.x, one.y - sight.y);
		const sun = suns.filter((one) => one !== sight).sort((a, b) => away(a) - away(b))[0];
		const { angle } = this.system.light;
		const from = isSun(sight)
			? ship
			: (sun ?? { x: sight.x + Math.sin(angle), y: sight.y - Math.cos(angle) });
		const off = Math.hypot(from.x - sight.x, from.y - sight.y) || 1;
		const lit = { x: (from.x - sight.x) / off, y: (from.y - sight.y) / off };
		const side = (ship.x - sight.x) * -lit.y + (ship.y - sight.y) * lit.x < 0 ? -1 : 1;
		const plan: Extract<Plan, { kind: 'sights' }> = {
			kind: 'sights',
			pilot: new Autopilot({ x: 0, y: 0 }),
			left,
			until: 0,
			pace,
			sight,
			lit,
			side,
			crossing: false
		};
		this.aimSight(plan);
		plan.until = now + this.sightSeconds(trader, plan) * 1000;
		trader.plan = plan;
		return true;
	}

	/** Keeps the end of a pass where it is next to a planet that moves. */
	private aimSight({ pilot, sight, lit, side, crossing }: Extract<Plan, { kind: 'sights' }>): void {
		const across = sight.radius * SIGHT_PAST * (crossing ? -side : side);
		const toward = sight.radius * SIGHT_LIT;
		pilot.to.x = sight.x + lit.x * toward - lit.y * across;
		pilot.to.y = sight.y + lit.y * toward + lit.x * across;
	}

	/** How long a ship may take to get to one end of a pass, with plenty to spare. */
	private sightSeconds(
		{ ship, cruise }: Trader,
		{ pilot, sight, pace, crossing }: Extract<Plan, { kind: 'sights' }>
	): number {
		const { x, y } = pilot.to;
		const far = crossing ? sight.radius * SIGHT_PAST * 2 : Math.hypot(x - ship.x, y - ship.y);
		return 60 + (far / (cruise * (crossing ? pace : 1))) * 1.5;
	}

	/**
	 * Has a ship that's shy of players fly around one that's too close or in its way, rather than on
	 * toward where it's going. Returns whether it did.
	 */
	private goAround(
		trader: Trader,
		to: { x: number; y: number },
		stats: ShipStats,
		dt: number
	): boolean {
		const { ship, behaviorClass } = trader;
		const { shuns } = BEHAVIOR_CLASSES[behaviorClass];
		if (!shuns || !this.watchers.length) return false;
		const far = (one: ShipState) => Math.hypot(ship.x - one.x, ship.y - one.y);
		const near = this.watchers.reduce((a, b) => (far(b) < far(a) ? b : a));
		const distance = far(near) || 1;
		if (distance > shuns * WARY) return false;
		const [ax, ay] = [(ship.x - near.x) / distance, (ship.y - near.y) / distance];
		const [gx, gy] = [to.x - ship.x, to.y - ship.y];
		if (distance > shuns && gx * ax + gy * ay > 0) return false;
		const turn = gy * ax - gx * ay < 0 ? -1 : 1;
		const out = (shuns * WARY - distance) / (shuns * (WARY - 1));
		const way = {
			x: ship.x + (ax * out - ay * turn) * 500,
			y: ship.y + (ay * out + ax * turn) * 500
		};
		ship.retro = false;
		ship.thrust = lead(ship, stats, way, dt);
		fly(ship, stats.acceleration, stats.maxSpeed, dt);
		trader.heading = comeAround(trader.heading, ship, dt);
		return true;
	}

	private settle(trader: Trader, now: number): void {
		trader.heading = trader.ship.angle;
		if (trader.leader) {
			trader.plan = { kind: 'follow' };
			return;
		}
		if (SHIPS[trader.ship.shipClass].flags.stationary) {
			trader.plan = { kind: 'hold', until: now + between(HOLD_SECONDS) * 1000 };
			return;
		}
		if (trader.passing && !trader.meets) {
			this.patrol(trader, PASSING_STOPS, PATROL, now + PATIENCE * 1000);
			return;
		}
		if (trader.meets) {
			this.dock(trader, now);
			return;
		}
		trader.legs = [...trader.routine];
		this.proceed(trader, now);
	}

	/** Goes on with the next thing a ship does here, or leaves after the last. Returns false if there's nowhere to go. */
	private proceed(trader: Trader, now: number): boolean {
		const leg = trader.legs.shift();
		if (!leg) return this.leave(trader);
		if (leg.go === 'port') return this.dock(trader, now, leg.stay);
		if (leg.go === 'sights') return this.seeSights(trader, whole(leg.stops), leg.pace, now);
		if (leg.rocks && !this.system.asteroids) return this.proceed(trader, now);
		this.patrol(trader, whole(leg.stops), leg, now + PATIENCE * 1000, trader.first);
		trader.first = undefined;
		return true;
	}

	/** Heads for a port. Ships too big to land stop next to it. Returns false if there's nowhere to go. */
	private dock(
		trader: Trader,
		now: number,
		stay: Span = DOCKED_SECONDS,
		to?: SystemObject
	): boolean {
		const { shipClass } = trader.ship;
		const { port: asked, until = 0 } = trader.meets ?? {};
		const work = SHIPS[shipClass].portWorkboat ? this.workboatPort(trader) : undefined;
		const port = until > now ? asked : (to ?? work ?? this.pickPort(shipClass));
		if (!port) return this.leave(trader);
		const room = roomAt(trader, port);
		trader.plan = {
			kind: 'dock',
			port,
			pilot: new Autopilot(port, true, room),
			until: Math.max(until, now + PATIENCE * 1000),
			stay
		};
		return true;
	}

	/** Has a travelling pilot who isn't due to leave go to a port, or fly around if there's none. */
	private linger(trader: Trader): boolean {
		const { plan, ship, at } = trader;
		if (plan.kind !== 'dock' && this.pickPort(ship.shipClass)) return this.dock(trader, at);
		this.patrol(trader, whole(PATROL.stops), PATROL, at + PATIENCE * 1000);
		return true;
	}

	/** Heads out to where it can jump from. Returns false if there's nowhere to go. */
	private leave(trader: Trader, toward?: StarSystem): boolean {
		if (SHIPS[trader.ship.shipClass].portWorkboat) {
			if (trader.plan.kind === 'wait') return false;
			const { x, y } = trader.ship;
			const away = (port: SystemObject) => Math.hypot(port.x - x, port.y - y);
			const [port] = this.portsFor(trader.ship.shipClass)
				.filter((port) => !occluderOf(port, this.system.objects))
				.sort((a, b) => away(a) - away(b));
			return !!port && this.dock(trader, trader.at, DOCKED_SECONDS, port);
		}
		if (trader.staying) return this.linger(trader);
		const to = toward ?? this.onward(trader);
		if (!to) return false;
		const distance = jumpDistanceOf(newShip(trader.ship.shipClass));
		const bearing = bearingTo(this.system, to);
		const out = distance + JUMP_ROOM;
		const from = { x: Math.sin(bearing) * out, y: -Math.cos(bearing) * out };
		const place = clearPlace(this.system, from, bearing, distance, JUMP_ROOM);
		trader.plan = { kind: 'leave', to, pilot: new Autopilot(place) };
		return true;
	}
}
