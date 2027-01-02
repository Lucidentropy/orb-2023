import { isPuckWin } from '$lib/orbitalVelocity/puckTable';
import { randomUUID } from 'node:crypto';
import { type LooseCrate, putAstern, scatter } from '$lib/orbitalVelocity/drift';
import { approach } from '$lib/orbitalVelocity/flight';
import { distanceToJumpRange } from '$lib/orbitalVelocity/jump';
import { inLeap, leapOf } from '$lib/orbitalVelocity/leaps';
import { readFight } from '$lib/orbitalVelocity/sharedFights';
import { packMove, rosterOf } from '$lib/orbitalVelocity/shipMoves';
import { AMMO, isAmmo, keptRounds, rearmOf, spendRounds } from '$lib/data/orbitalVelocity/ammo';
import {
	afterJump,
	crowdTime,
	ESCORTS,
	hiredFrom,
	hiresAt,
	readCapture,
	reviveFee,
	missionEscorts,
	missionTows,
	withLost
} from '$lib/data/orbitalVelocity/hiredEscorts';
import { ALLIES, allyEvent, allyWords, isAllyEvent } from '$lib/data/orbitalVelocity/allies';
import { FACTIONS, STARTING_STANDING } from '$lib/data/orbitalVelocity/factions';
import {
	counted,
	isCombatRecord,
	recordOf,
	shiftStanding,
	standingAfter
} from '$lib/data/orbitalVelocity/record';
import { formatCredits, GOODS, isGood, onlyBought } from '$lib/data/orbitalVelocity/goods';
import {
	choiceWords,
	isGrudgeDue,
	keptNote,
	pathfinderTalk,
	withClipperChoice
} from '$lib/data/orbitalVelocity/lentClipper';
import { MINERS } from '$lib/data/orbitalVelocity/mining';
import { GAME_RULES } from '$lib/data/orbitalVelocity/gameRules';
import {
	afterSwap,
	cantCarry,
	cantSell,
	FLEET,
	fleetFull,
	readShipName,
	renamed,
	shipNameOf
} from '$lib/data/orbitalVelocity/hangar';
import { fullnessOf } from '$lib/data/orbitalVelocity/capacity';
import { CONFETTI_GAP, MERCHANT, onlyForYou } from '$lib/data/orbitalVelocity/cosmetics';
import { FLAG_SECONDS, readCountry } from '$lib/data/orbitalVelocity/flags';
import {
	CREW,
	crewAfterMissions,
	crewBonus,
	crewedStats,
	newCrew,
	profitOn,
	tonsOwned,
	withFound,
	withoutLost
} from '$lib/data/orbitalVelocity/crew';
import { newCards, withHalfTheCards, withStrays } from '$lib/data/orbitalVelocity/arcadian';
import { logged, sameUntil, withLog, withMissions } from '$lib/data/orbitalVelocity/captainsLog';
import { dealsWithShip, lessDiscount, withoutLostDeals } from '$lib/data/orbitalVelocity/deals';
import { DEEDS, isDone, withDeeds } from '$lib/data/orbitalVelocity/deeds';
import {
	bountyMail,
	bountyNote,
	letterOf,
	newMail,
	withLetter,
	withMail
} from '$lib/data/orbitalVelocity/mail';
import { helmetOf, mayWear, readHelmet } from '$lib/data/orbitalVelocity/helmets';
import { FIRST_JOB } from '$lib/data/orbitalVelocity/intro';
import {
	isFriendlyPort,
	landingRefused,
	contrabandFor,
	portFaction,
	smuggledPast,
	shipDiscountAt
} from '$lib/data/orbitalVelocity/law';
import {
	barOffersAt,
	boardingOfferFor,
	shipOfferFor
} from '$lib/data/orbitalVelocity/missionEncounters';
import {
	boardAt,
	boardTime,
	cantTake,
	cargoText,
	isLate,
	landWith,
	towedFrom,
	lentShip,
	pick,
	roomFor,
	MISSIONS,
	namesOf,
	portsWithin,
	shipsDealt,
	shortWith,
	spaceShort,
	shipSearched,
	sightSeen,
	surveyed,
	portAt,
	taken,
	withoutRoom
} from '$lib/data/orbitalVelocity/missions';
import { STORY_STEPS } from '$lib/data/orbitalVelocity/missionStories';
import { beforeStep, mayStartMissions } from '$lib/data/orbitalVelocity/testerMissions';
import { craftReported, withCraftLost } from '$lib/data/orbitalVelocity/craftLost';
import { contrabandFound, isSuspect } from '$lib/data/orbitalVelocity/patrols';
import { bountyFor } from '$lib/data/orbitalVelocity/elites';
import { moveObjects } from '$lib/data/orbitalVelocity/orbits';
import { bulkOffersAt } from '$lib/data/orbitalVelocity/bulkMissions';
import { projectOffersAt } from '$lib/data/orbitalVelocity/projectMissions';
import { searchOffersAt } from '$lib/data/orbitalVelocity/searches';
import { smugglingOffersAt } from '$lib/data/orbitalVelocity/smuggling';
import { specialOffersAt } from '$lib/data/orbitalVelocity/specialMissions';
import { dayAboard } from '$lib/data/orbitalVelocity/cargoAging';
import { mixedAge } from '$lib/data/orbitalVelocity/cargoTraits';
import {
	complain,
	COMPLAINTS,
	minds,
	READINGS,
	remarksOn,
	sightsLeft
} from '$lib/data/orbitalVelocity/tours';
import {
	deliveriesTo,
	isDerelict,
	projectPort,
	PROJECTS
} from '$lib/data/orbitalVelocity/projects';
import { BEACONS, beaconSpot, readBeaconText } from '$lib/data/orbitalVelocity/beacons';
import { ANOMALIES, anomalyNear, rollAnomaly } from '$lib/data/orbitalVelocity/anomalies';
import { whaleBeside } from '$lib/data/orbitalVelocity/whale';
import { pingOf } from '$lib/data/orbitalVelocity/ping';
import { SIGNALS, signalsFor, withSignal } from '$lib/data/orbitalVelocity/signals';
import {
	AFTERBURNER,
	effectsOf,
	jumpDistanceOf,
	readFit,
	fuelCapacityOf,
	massOf,
	spareMass,
	weaponsOn
} from '$lib/data/orbitalVelocity/outfits';
import { rangeOf } from '$lib/data/orbitalVelocity/weapons';
import {
	newPilot,
	newShip,
	readPilot,
	startingShipOf,
	statsOf
} from '$lib/data/orbitalVelocity/pilotSave';
import { sellsAmmo } from '$lib/data/orbitalVelocity/desolate';
import { refuelOf, sellsFuel } from '$lib/data/orbitalVelocity/fuel';
import {
	backInGame,
	boardQuestShip,
	leaveQuestShip,
	NOT_YOURS,
	ownShipNote,
	questOver
} from '$lib/data/orbitalVelocity/questShip';
import { factionOf } from '$lib/data/orbitalVelocity/regions';
import {
	caughtWith,
	escaped,
	finePaid,
	isHeld,
	isPrisonJob,
	PRISON,
	PRISON_ESCAPES,
	PRISON_JOBS
} from '$lib/data/orbitalVelocity/prison';
import {
	buySpare,
	changeSpares,
	readSpareChange,
	removedNote
} from '$lib/data/orbitalVelocity/spares';
import {
	afterPaying,
	canPay,
	cantBuyShip,
	GIFTS,
	licenseMissing,
	shipPrice,
	tradeInOf
} from '$lib/data/orbitalVelocity/prices';
import { HECTOR } from '$lib/data/orbitalVelocity/hector';
import { changedPilot, sandboxGame } from '$lib/data/orbitalVelocity/sandbox';
import {
	costOfLoss,
	internalsAfter,
	readDeathReport,
	WRECKED_INTERNALS
} from '$lib/data/orbitalVelocity/shipLoss';
import { cratesOf, bootyOf, PLUNDER, spillOf } from '$lib/data/orbitalVelocity/plunder';
import {
	breakupSeconds,
	canTow,
	careOf,
	cutRate,
	hulkName,
	ownWorth,
	SALVAGE,
	salvageLeft,
	wreckageOf
} from '$lib/data/orbitalVelocity/salvage';
import { findIn } from '$lib/data/orbitalVelocity/rockFinds';
import { isInBar, readSpot } from '$lib/data/orbitalVelocity/portSpots';
import { isShipClass, isStartingShip, SHIPS, STARTING_SHIP } from '$lib/data/orbitalVelocity/ships';
import { systemRadius } from '$lib/data/orbitalVelocity/systemEdge';
import { canSurvey, surveyPay } from '$lib/data/orbitalVelocity/survey';
import {
	afterShift,
	answered,
	withEvent,
	withMissionEvents
} from '$lib/data/orbitalVelocity/storyEvents';
import {
	ENCOUNTER,
	encounterIn,
	encounterWords,
	isEncounter
} from '$lib/data/orbitalVelocity/spaceEncounters';
import { EVENT_KINDS } from '$lib/data/orbitalVelocity/systemEvents';
import { anomaliesIn, isDissonant } from '$lib/data/orbitalVelocity/dissonant';
import { withDissonance } from '$lib/data/orbitalVelocity/dissonantSave';
import {
	adriftFor,
	hasFarHole,
	isUncharted,
	wayThrough
} from '$lib/data/orbitalVelocity/farSide';
import { exitsOf, findSystem, lanesOf } from '$lib/data/orbitalVelocity/systems';
import { HOME_SYSTEM } from '$lib/data/orbitalVelocity/systems/home';
import { readTitle } from '$lib/data/orbitalVelocity/titles';
import { isTrader, Traffic, type Party } from '$lib/server/games/orbitalVelocityTraffic';
import { billFor, Dealings, isDealing, paidForDay } from '$lib/server/games/ovDealings';
import { PuckTables } from '$lib/server/games/ovPuck';
import { CardTables, keptGames } from '$lib/server/games/ovArcadian';
import { Arena } from '$lib/server/games/ovArena';
import { Beacons } from '$lib/server/games/ovBeacons';
import { Collectors } from '$lib/server/games/ovCollectors';
import { AdriftCargo } from '$lib/server/games/ovCrates';
import { trail } from '$lib/orbitalVelocity/tow';
import { Fights } from '$lib/server/games/ovFights';
import { Hulks } from '$lib/server/games/ovHulks';
import { SALVAGERS, Salvagers } from '$lib/server/games/ovSalvagers';
import { Crews } from '$lib/server/games/ovCrew';
import { Markets } from '$lib/server/games/ovMarkets';
import { Elites } from '$lib/server/games/ovElites';
import { Projects } from '$lib/server/games/ovProjects';
import { markPaid, unpaidReports } from '$lib/server/games/bounties';
import { SandboxRoom, type SandboxNews } from '$lib/server/games/sandboxRoom';
import { testerMission } from '$lib/server/games/testerMissions';
import {
	claimGameSave,
	copyGameSave,
	touchGameSave,
	writeGameSave
} from '$lib/server/games/saves';
import { sealPilot } from '$lib/server/games/sealedCopies';
import { markOvPlayer } from '$lib/server/auth/users';
import type {
	GameDefinition,
	GamePlayer,
	GameRoomContext,
	GameRoomHandlers
} from '$lib/types/games';
import type {
	AnomalyId,
	CrateMotion,
	CrewBook,
	FactionId,
	FightReport,
	Gateway,
	GoodId,
	LicenseId,
	Hulk,
	LostShip,
	Mission,
	MissionNews,
	MissionOffer,
	OnlinePilot,
	CombatRecord,
	OrbitalVelocityServerMessage,
	OvShipsMessage,
	PilotSave,
	ReceivedLetter,
	PortPlace,
	PortSpot,
	ProjectId,
	SavedShip,
	SavingState,
	Signal,
	SignalKind,
	ShipClassId,
	ShipState,
	Spare,
	StarSystem,
	SystemObject,
	TourComplaint
} from '$lib/types/orbitalVelocity';
import { onWorldChange, retryWorld, worldChanges } from '$lib/server/games/ovWorld';
import type { LiveRoom } from '$lib/types/ovServerStatus';

const SLUG = 'orbital-velocity';
/** How often a system may get an anomaly, in ms. */
const ANOMALY_ROLL_MS = 1000;
/** The least time between two saves of the same pilot. */
const SAVE_MS = 1000;
/** How long a pilot can go unsaved, or unread as they join, before they're told, in ms. */
const SAVE_PATIENCE_MS = 5000;
/** How often a pilot's save is looked at for keeping a copy, and sent to a landed pilot's browser, in ms. */
const COPY_MS = 10 * 60_000;
const TAU = Math.PI * 2;
/** Pixels per second a jumping ship can reach. */
const JUMP_SPEED = 15000;
/** How far inside the jump distance still counts, as a ship drifts on before its message arrives. */
const JUMP_SLACK = 100;
/** How long a pilot has to jump after a ship they follow, in ms. */
const CHASE_TIME = 120_000;
/** The longest step that traffic moves at once, in seconds, in case the server was held up. */
const MOST_STEP = 5;
/** How often prices that trades have moved are written to the database. */
const MARKET_SAVE_MS = 5000;
/** The most tons one trade can move. */
const MOST_TONS = 200_000;

/** The longest a system goes without a full list of its ships, for anyone who missed the last one. */
const ROSTER_MS = 3000;

/** The last full list of a system's ships that was sent, and when each ship in it had last moved. */
interface Roster {
	id: number;
	who: string;
	sentAt: number;
	moved: number[];
}

interface Pilot {
	ship: ShipState;
	at: number;
	/** Null in hyperspace. */
	system: StarSystem | null;
	/** The last system they were in, or null if they joined in hyperspace. */
	from: StarSystem | null;
	/** The ships nobody is playing that are in a fight in their browser. */
	busy?: string[];
	/** Where the ships are that are fighting in their browser. */
	brawl?: { x: number; y: number }[];
}

/** The most ships a browser can say are in a fight. */
const MOST_BUSY = 64;
const MOST_BRAWLING = 24;

/** What a player has on their account. Their updates are ignored until it's been read. */
interface Account {
	/** Null until it's been read. */
	save: PilotSave | null;
	/** Settles once that has been tried. */
	opened: Promise<void>;
	/** False for guests, and where reading failed, so that nothing gets overwritten. */
	keeps: boolean;
	/** What their save is marked with while it's this server that may write it. */
	claim: string;
	changed: boolean;
	savedAt: number;
	/** When saving or reading the pilot was first tried without success so far, or null if nothing is waiting. */
	unsavedSince: number | null;
	/** What the game was last told about it. */
	saving: SavingState;
	copiedAt: number;
	/** Reports whose bounty is in the save, but not marked as paid yet. */
	owed: number[];
	sealedAt: number;
	/** Has the testing bypasses: ships and jumps from anywhere, and special ships. */
	tests: boolean;
	/** What their account may do, such as `tune`. */
	rights: readonly string[];
	/** Missions they've taken or turned down this visit, kept off what they're offered so each only comes up once. */
	taken: Set<string>;
	/** Missions someone has offered them in person, which they can still take. */
	offered: Map<string, MissionOffer>;
	/** The last encounters they've had this visit, latest first. */
	met: string[];
	/** When each kind of fight report was last taken, so a browser can't pile them up. */
	reported: Map<string, number>;
	/** When their time flown was last counted. */
	playedAt: number;
	/** When the clocks of timed deliveries last ran, in ms. */
	clockedAt: number;
	/** The ship an admin is trying the game in as a new pilot, which leaves their own pilot alone. */
	trial: ShipClassId | null;
	/**
	 * Counts their changes of ship at a yard. Until their game's updates carry the count, they still
	 * describe the ship they had, and nothing about the ship is taken from them.
	 */
	swaps: number;
	/** The hidden signals there are for them in the system they're in. */
	signals: Signal[];
	/** Their game has just connected again, and may have flown on without the server. */
	reconnected: boolean;
	/** What their game says they're up to in port. */
	spot: PortSpot | null;
	/** The system of the friendly port they've picked to come back at, until they're there. */
	refuge: string | null;
	/** When their salvage tools last cut something, in ms. */
	cutAt?: number;
}

/** The least time between two fight reports of a kind, in ms. */
const REPORT_GAP = { rock: 150, other: 400 };
/** How long the server's copy of an elite ship waits after each word of a fight with it, in ms. */
const ELITE_WAITS = 15_000;
/** How many reports of lost traders are remembered before starting over. */
const MOST_REPORTED = 2000;
/** The least time between two captured ships, in ms. */
const CAPTURE_GAP = 3000;
/** The least time between two surveys, in ms. */
const SURVEY_GAP = 1500;
/** The least time between two sights shown to tourists, in ms. */
const SIGHT_GAP = 1500;
/** The least time between two ships searched on a patrol, in ms. */
const SEARCH_GAP = 3000;
/** The least time between two times a game hears that its ship can't be where it says, in ms. */
const ASTRAY_GAP = 5000;
/** The share of a ship's wait between pings that has to have passed, as messages don't arrive evenly. */
const PING_SLACK = 0.9;
/** How much further off than it has to be a ship may be when it picks something up, in pixels, as its place lags behind. */
const SIGNAL_SLACK = 600;
/** The furthest from their ship that a pilot can say a rock they broke was, in pixels. */
const ROCK_REACH = 3000;
/** The least time between two flags from one pilot, in ms. */
const FLAG_GAP = FLAG_SECONDS * 1000 * PING_SLACK;
const MINUTE = 60_000;
/** The most seconds of cutting that one report from a game can be for, and how much faster than its tools it can say it was. */
const MOST_CUTTING = 1.5;
const CUT_SLACK = 1.3;
/** How far out old wrecks are, as a share of the way to the edge of a system. */
const OLD_WRECKS_OUT = 0.7;

function finite(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function readMotion(data: Record<string, unknown>, system: StarSystem): CrateMotion | null {
	const [x, y, vx, vy] = [data.x, data.y, data.vx, data.vy].map(finite);
	if (x === null || y === null || vx === null || vy === null) return null;
	return Math.hypot(x, y) > systemRadius(system) * 2 || Math.hypot(vx, vy) > JUMP_SPEED
		? null
		: { x, y, vx, vy };
}

function readLostShip(data: Record<string, unknown>, system: StarSystem): LostShip | null {
	const { ship, shipClass, faction } = data;
	const motion = readMotion(data, system);
	const angle = finite(data.angle);
	if (!motion || angle === null || !isShipClass(shipClass)) return null;
	if (typeof ship !== 'string' || !ship || ship.length > 60) return null;
	const flag = typeof faction === 'string' && Object.hasOwn(FACTIONS, faction);
	const name = typeof data.name === 'string' ? data.name.slice(0, 60) : '';
	return {
		...motion,
		ship,
		name,
		shipClass,
		angle,
		faction: flag ? (faction as FactionId) : null
	};
}

/** The gateways that a ship is close enough to fly into. */
const gatesBy = (system: StarSystem, ship: ShipState, save: PilotSave): Gateway[] =>
	system.objects.flatMap((object) => {
		const gateway = object.gateway ?? holeExit(object, save);
		return gateway && approach(object, ship) !== 'far' ? [gateway] : [];
	});

/** Where a black hole comes out for a pilot who can fly into it now, or null. */
function holeExit(object: SystemObject, save: PilotSave): Gateway | null {
	const way = wayThrough(object, save);
	return way && !way.blocked ? way.exit : null;
}

/** Reads a ship update, clamped to the system and its ship's top speed so a bad client can't teleport or outrun everyone. */
function readShip(
	data: Record<string, unknown>,
	system: StarSystem | null,
	previous: ShipState | undefined,
	own: SavedShip,
	save: PilotSave,
	jumpsAnywhere: boolean
): ShipState | null {
	if (data.type !== 'ship') return null;
	let [x, y, vx, vy, angle] = [data.x, data.y, data.vx, data.vy, data.angle].map(finite);
	if (x === null || y === null || vx === null || vy === null || angle === null) return null;

	const distance = Math.hypot(x, y);
	const jumping =
		data.jumping === true &&
		(jumpsAnywhere ||
			previous?.jumping ||
			distanceToJumpRange(system, { x, y }, jumpDistanceOf(own)) <= JUMP_SLACK ||
			(!!system && !!previous && gatesBy(system, previous, save).length > 0));
	const edge = systemRadius(system) * (jumping ? 2 : 1);
	if (distance > edge) [x, y] = [(x / distance) * edge, (y / distance) * edge];
	const { afterburner, retroThrusters } = effectsOf(own);
	const crewed = crewedStats(statsOf(own), save.crew, own.shipClass);
	const top = crewed.maxSpeed * (afterburner ? AFTERBURNER.speed : 1);
	const maxSpeed = jumping ? JUMP_SPEED : top;
	const speed = Math.hypot(vx, vy);
	if (speed > maxSpeed) [vx, vy] = [(vx / speed) * maxSpeed, (vy / speed) * maxSpeed];
	angle = ((angle % TAU) + TAU) % TAU;
	const port = system?.objects.find((object) => object.landable && object.id === data.landed);
	if (port) [vx, vy] = [0, 0];
	return {
		shipClass: own.shipClass,
		x,
		y,
		vx,
		vy,
		angle,
		thrust: data.thrust === true && !port,
		boost: data.boost === true && afterburner && !port,
		retro: data.retro === true && retroThrusters && !port,
		landed: port?.id ?? null,
		jumping,
		enginesLit: data.enginesLit === true && jumping,
		unshielded: data.unshielded === true && !port
	};
}

/** Ships can only be changed while landed at a shipyard, except by testers. */
function canSwap({ ship, system }: Pilot, tests: boolean): boolean {
	if (tests) return true;
	return !!system?.objects.some((object) => object.shipyard && object.id === ship.landed);
}

/** Like `canSwap`, for what a ship is fitted with, which needs an outfitter. */
function canRefit({ ship, system }: Pilot, tests: boolean): boolean {
	if (tests) return true;
	return !!system?.objects.some((object) => object.outfitter && object.id === ship.landed);
}

/** Whether a pilot can be in a system, or in hyperspace, given where they were. Testers can jump anywhere. */
function canMove(
	{ ship, system, from }: Pilot,
	to: StarSystem | null,
	tests: boolean,
	save: PilotSave
): boolean {
	if (to === system) return true;
	if (!ship.jumping) return false;
	if (tests) return true;
	const gates = from?.objects.some(
		(object) =>
			(!licenseMissing('gates', object.id, save.licenses, ship.shipClass) &&
				exitsOf(object).some((exit) => exit.system === to?.id)) ||
			holeExit(object, save)?.system === to?.id
	);
	if (!to || !from || to === from || gates || lanesOf(from).includes(to.id)) return true;
	return inLeap(from, to, leapOf(SHIPS[ship.shipClass]));
}

/** The system of a port a pilot asks to come back at, or null if it isn't one that's friendly to them. */
function refugeFor(save: PilotSave, at: unknown): string | null {
	const { system: id, port: portId } = (at ?? {}) as Partial<PortPlace>;
	const system = findSystem(id);
	const port = system?.objects.find((object) => object.id === portId);
	const friendly = system && port && isFriendlyPort(port, system, save);
	return friendly && !isDissonant(system.id) ? system.id : null;
}

/** The port a pilot is landed at, if they're landed. */
const portOf = ({ ship, system }: Pilot): SystemObject | null =>
	system?.objects.find((object) => object.landable && object.id === ship.landed) ?? null;

/** Say who's in the Sandbox, simulated players aside, for the game's list of who's online. */
const sandboxes = new Set<() => OnlinePilot[]>();

/** The same for each room of the game itself. */
const games = new Set<() => OnlinePilot[]>();

/** Someone with both the game and the Sandbox open is only listed in the game. */
export function pilotsOnline(): OnlinePilot[] {
	const playing = [...games].flatMap((list) => list());
	const away = [...sandboxes].flatMap((list) => list());
	return [...playing, ...away.filter(({ id }) => !playing.some((one) => one.id === id))];
}

/** What an admin can see and do in a room of the game while it's open. */
interface RoomControls {
	live(): LiveRoom;
	fighting(pilot: string): boolean;
	/** Lets an elite that was brought down come again right away. */
	revive(pilot: string): void;
	/** Takes a beacon away. Returns whether it was there. */
	removeBeacon(id: string, by: string | null): Promise<boolean>;
}

const rooms = new Set<RoomControls>();
/** Card games go on when the room closes behind the last pilot to leave. */
const cardGames = keptGames();

export const openRooms = (): RoomControls[] => [...rooms];
export const liveRooms = (): LiveRoom[] => openRooms().map((room) => room.live());

/** Everyone flies in one shared room, and sees only the ships in their own system. */
export const orbitalVelocity = {
	slug: SLUG,
	maxPlayers: 32,
	shared: true,
	allowGuests: true,
	tickMs: 50,
	/** A game on the puck table sends about 35. */
	maxMessagesPerSecond: 60,
	/** In the Sandbox nothing is read from an account or saved, and its scene has the missions. */
	createRoom(
		room: GameRoomContext<OrbitalVelocityServerMessage>,
		inSandbox = false,
		session: string | null = null
	) {
		const pilots = new Map<string, Pilot>();
		const accounts = new Map<string, Account>();
		/** Saves on their way to the database. */
		const writing = new Map<string, Promise<void>>();
		const changed = new Set<StarSystem>();
		/** Only for systems with someone in them. */
		const traffic = new Map<StarSystem, Traffic>();
		/** The ships that pilots are jumping after, by the pilot, so those turn up in the next system. */
		const chases = new Map<string, Party & { until: number }>();
		/** Where traders have moved since it was last sent. */
		const moved = new Set<StarSystem>();
		/** Where they've moved and it's time to send that. */
		const flown = new Set<StarSystem>();
		const rosters = new Map<StarSystem, Roster>();
		let rosterCount = 0;
		let steppedAt = Date.now();
		let rolledAt = Date.now();
		let ticks = 0;
		const markets = new Markets(inSandbox, () => {
			for (const [id, pilot] of pilots) {
				const account = accounts.get(id);
				if (account) sendPort(id, account, pilot);
			}
		});
		const projects = inSandbox ? null : new Projects(() => sendProjects());
		const beacons = new Beacons(inSandbox, () => {
			for (const system of new Set([...pilots.values()].map(({ system }) => system)))
				if (system) sendBeacons(system.id);
		});
		const adrift = new AdriftCargo();
		const hulks = new Hulks();
		/** Traders that a pilot has destroyed or robbed, which the others may still see. */
		const reported = new Set<string>();
		const emptied = new Set<string>();
		const sandbox = inSandbox ? new SandboxRoom(followSandbox, room, session) : null;
		const rules = () => sandbox?.scene.rules ?? GAME_RULES;
		let marketSavedAt = Date.now();
		let board = boardTime(Date.now());
		let crowd = crowdTime(Date.now());

		const inSystem = (system: StarSystem) =>
			[...pilots].filter(([, pilot]) => pilot.system === system);

		const fights = new Fights({
			playersIn: (id, flying) =>
				[...pilots].flatMap(([player, { system, ship }]) =>
					system?.id === id && !(flying && (ship.landed || ship.jumping)) ? [player] : []
				),
			sendAll: (ids, message) => room.sendAll(ids, message),
			changed(id) {
				const system = findSystem(id);
				if (system) changed.add(system);
			}
		});

		const collectors = new Collectors(adrift, {
			isEmpty: (ship) => emptied.has(ship),
			tell(id, message) {
				const system = findSystem(id);
				if (system)
					room.sendAll(
						inSystem(system).map(([player]) => player),
						message
					);
			}
		});

		/** Tells everyone in a system about wrecks that changed and those that are gone. */
		function sendHulks(id: string, list: Hulk[], gone: string[] = []): void {
			const system = findSystem(id);
			if (!system) return;
			room.sendAll(
				inSystem(system).map(([player]) => player),
				{ type: 'hulks', system: id, hulks: list, ...(gone.length ? { gone } : {}) }
			);
		}

		const salvagers = new Salvagers(hulks, { tell: sendHulks });

		function stepHulks(): void {
			for (const [system, gone] of hulks.expire()) sendHulks(system, [], gone);
			for (const [system, ships] of traffic) {
				const here = inSystem(system);
				salvagers.step(system, ships, {
					busy: new Set(here.flatMap(([, pilot]) => pilot.busy ?? [])),
					fights: here.flatMap(([, pilot]) => pilot.brawl ?? []),
					rivals: here.some(([id]) => {
						const own = accounts.get(id)?.save?.ship;
						return !!own && weaponsOn(own).some(({ weapon }) => weapon.salvage);
					})
				});
			}
		}

		/** Leaves the wreck of a ship that has started to break up, unless it was too small to leave one. */
		function leaveHulk(system: StarSystem, from: string, ship: Omit<LostShip, 'ship'>, worth = 1) {
			const { escortOf, stats } = SHIPS[ship.shipClass];
			if (escortOf) return null;
			const hulk = hulks.add(system.id, {
				...ship,
				from,
				in: breakupSeconds(stats.length),
				worth
			});
			sendHulks(system.id, [hulk]);
			return hulk;
		}

		/** Works on a wreck for a pilot: cuts off what their tools can in the time since the last cut, or hooks it to their tow line. */
		function salvage(id: string, account: Account, update: Record<string, unknown>): void {
			const { system, ship } = pilots.get(id) ?? {};
			if (!system || !ship || ship.landed || ship.jumping) return;
			const hulk = hulks.find(system.id, update.hulk);
			if (!hulk || (hulk.tow && hulk.tow !== id)) return;
			const own = account.save!.ship;
			const between = (SHIPS[own.shipClass].stats.length + SHIPS[hulk.shipClass].stats.length) / 2;
			const far = Math.hypot(hulk.x - ship.x, hulk.y - ship.y) - between - SALVAGE.slack;
			if ('hook' in update) {
				if (update.hook !== true) {
					const to = readMotion(update, system);
					const angle = finite(update.angle);
					if (hulk.tow !== id) return;
					const near = to && Math.hypot(to.x - ship.x, to.y - ship.y) < between * 2 + 2000;
					if (near && angle !== null) hulks.move(system.id, hulk.id, { ...to, angle });
					const loose = hulks.unhook(system.id, hulk.id);
					return loose ? sendHulks(system.id, [loose]) : undefined;
				}
				if (hulk.tow || far > SALVAGE.hook || !canTow(massOf(own), hulk)) return;
				if (account.save!.missions.some(({ towed }) => towed)) return;
				const hooked = hulks.hook(system.id, hulk.id, id);
				return hooked ? sendHulks(system.id, [hooked]) : undefined;
			}
			const cut = finite(update.cut);
			const tools = weaponsOn(own)
				.map(({ weapon }) => weapon)
				.filter((weapon) => weapon.salvage);
			if (!cut || cut <= 0 || !tools.length) return;
			if (far > Math.max(...tools.map(rangeOf))) return;
			const now = Date.now();
			const seconds = Math.min(MOST_CUTTING, (now - (account.cutAt ?? 0)) / 1000);
			account.cutAt = now;
			const tons = Math.min(cut, cutRate(tools) * seconds * CUT_SLACK);
			const drawing = tools.filter(({ salvage }) => salvage?.draws).length;
			if (drawing)
				hulks.draw(system.id, hulk.id, ship, far + SALVAGE.slack, seconds * drawing, massOf(own), now);
			const after = hulks.cut(system.id, hulk.id, tons, careOf(tools), ship, now);
			if (!after) return;
			if (after.crates.length) setAdrift(system, after.crates);
			if (after.hulk.left) sendHulks(system.id, [after.hulk]);
			else sendHulks(system.id, [], [hulk.id]);
		}

		/** Pays a pilot who lands with a wreck in tow, where someone buys scrap, and returns what to tell them. */
		function sellHulk(id: string, account: Account, pilot: Pilot): string[] {
			const { system } = pilot;
			const port = portOf(pilot);
			const hulk = system && hulks.towedBy(system.id, id);
			if (!hulk || !port) return [];
			const named = hulkName(hulk);
			const tons = salvageLeft(hulk);
			const price = markets.loaded ? markets.trade(port, 'scrap', -tons) : null;
			if (price === null) {
				dropHulk(id);
				return [`Nobody at ${port.name} buys wrecks, so you left ${named} outside`];
			}
			const credits = Math.round(price * SALVAGE.towed * hulks.worthOf(system.id, hulk.id));
			hulks.take(system.id, hulk.id);
			sendHulks(system.id, [], [hulk.id]);
			const save = account.save!;
			keep(id, account, {
				...save,
				credits: save.credits + credits,
				record: counted(save.record, { tradeEarned: credits }),
				standing: thanked(save.standing, port, 'scrap', credits)
			});
			sendPrices(port);
			return [`Sold ${named} at ${port.name} for ${formatCredits(credits)}`];
		}

		/** Takes the wreck behind a pilot along when they leave a system, and shows them those where they come out. */
		function moveHulks(id: string, from: StarSystem | null, to: StarSystem | null, ship: ShipState) {
			if (from) {
				const lifted = hulks.lift(from.id, id);
				if (lifted) sendHulks(from.id, [], [lifted]);
			}
			if (!to) return;
			if (!inSandbox)
				hulks.stock(to.id, wreckageOf(to), to.objects, systemRadius(to) * OLD_WRECKS_OUT);
			const { length } = SHIPS[ship.shipClass].stats;
			const back = length + 200;
			const lowered = hulks.lower(to.id, id, {
				x: ship.x - Math.sin(ship.angle) * back,
				y: ship.y + Math.cos(ship.angle) * back,
				vx: ship.vx,
				vy: ship.vy,
				angle: ship.angle
			});
			if (lowered) sendHulks(to.id, [lowered]);
			room.send(id, { type: 'hulks', system: to.id, hulks: hulks.in(to.id), all: true });
		}

		/** Lets go of a wreck for a pilot who can't tow it any more. */
		function dropHulk(id: string): void {
			const { system, ship } = pilots.get(id) ?? {};
			const hulk = system && hulks.towedBy(system.id, id);
			hulks.forget(id);
			if (!hulk) return;
			if (ship) {
				const [own, towed] = [ship, hulk].map((one) => SHIPS[one.shipClass].stats.length);
				const place = { ...ship };
				trail(place, towed, ship, own);
				hulks.move(system.id, hulk.id, place);
			}
			const loose = hulks.unhook(system.id, hulk.id);
			if (loose) sendHulks(system.id, [loose]);
		}

		function collectCrates(): void {
			for (const system of traffic.keys()) {
				const busy = new Set(inSystem(system).flatMap(([, pilot]) => pilot.busy ?? []));
				collectors.step(system.id, tradersIn(system), busy);
			}
		}

		const elites = new Elites(() => tellElites());

		const eliteNews = (news?: string): OrbitalVelocityServerMessage => ({
			type: 'elites',
			away: elites.away,
			...(news ? { news } : {})
		});

		const tellElites = (news?: string) => room.sendAll([...accounts.keys()], eliteNews(news));

		/** Follows a player's fights with the ships that take several, and tells everyone when one begins. */
		function followElites(id: string, system: StarSystem, fight: FightReport): void {
			const traders = traffic.get(system)?.traders ?? [];
			const runs = fights.of(id)?.ships ?? [];
			for (const { trader, begun, beaten } of elites.heard(id, system.id, fight, runs, traders)) {
				if (beaten) {
					endElite(system, trader.id);
					continue;
				}
				traffic.get(system)?.hold(trader, Date.now() + ELITE_WAITS);
				if (begun) tellElites(`${trader.name} is under attack in the ${system.name} system`);
			}
		}

		/** Gives everyone who hit a ship that takes several the mission that pays the bounty, and tells the rest. */
		function endElite(system: StarSystem, ship: string): void {
			const trader = traffic.get(system)?.traders.find(({ id }) => id === ship);
			const fallen = trader && elites.fell(trader);
			if (!fallen) return;
			const offer = bountyFor(fallen.elite, trader.name, system, Date.now());
			const { port, system: there } = portAt(offer.to)!;
			const names = fallen.winners.flatMap((id) => {
				const account = accounts.get(id);
				if (!account?.save) return [];
				const { save } = account;
				keep(id, account, { ...save, missions: [...save.missions, taken(offer, save.day)] });
				room.send(
					id,
					eliteNews(
						`${trader.name} is finished. Land at ${port.name}, ${there.name} system, for your ${formatCredits(offer.pay)}`
					)
				);
				return [room.players.get(id)?.name ?? 'Someone'];
			});
			if (!names.length) return tellElites();
			const others = [...accounts.keys()].filter((id) => !fallen.winners.includes(id));
			const by = new Intl.ListFormat('en-GB').format(names);
			room.sendAll(
				others,
				eliteNews(`${by} brought down ${trader.name} in the ${system.name} system`)
			);
		}

		/** The Sandbox can have its traffic off, and then only those who were sent for are there. */
		const tradersIn = (system: StarSystem) =>
			(traffic.get(system)?.traders ?? []).filter(({ invited }) => system.traffic || invited);

		const shipsIn = (system: StarSystem): OvShipsMessage['ships'] => [
			...inSystem(system).map(([id, { ship, at }]) => {
				const { save } = accounts.get(id) ?? {};
				const { ship: own, title, cosmetics } = save ?? {};
				const worn = cosmetics?.worn.filter((id) => !onlyForYou(id)) ?? [];
				const full = save ? fullnessOf(save) : undefined;
				const fight = fights.of(id);
				return {
					id,
					...(own?.name ? { shipName: own.name } : {}),
					...(title ? { title } : {}),
					...(worn.length ? { worn } : {}),
					...(own && { fit: { mounts: own.mounts, outfits: own.outfits, editions: own.editions } }),
					...(full === undefined ? {} : { full }),
					...(fight ? { fight } : {}),
					...ship,
					at
				};
			}),
			...tradersIn(system).map(({ id, name, faction, pilot, plain, behaviorClass, ship, at }) => ({
				id,
				name,
				faction,
				pilot,
				plain,
				behaviorClass,
				...(emptied.has(id) ? { full: 0 } : {}),
				...ship,
				at
			}))
		];

		/** Tells everyone in a system which of its ships have moved, or all about them if anything else has changed. */
		function sendShips(system: StarSystem): void {
			const here = inSystem(system).map(([id]) => id);
			if (!here.length) {
				rosters.delete(system);
				return;
			}
			const now = Date.now();
			const ships = shipsIn(system);
			const who = rosterOf(ships);
			const last = rosters.get(system);
			if (!last || last.who !== who || now - last.sentAt >= ROSTER_MS) {
				const id = ++rosterCount;
				rosters.set(system, { id, who, sentAt: now, moved: ships.map(({ at }) => at) });
				room.sendAll(here, { type: 'ships', system: system.id, now, roster: id, ships });
				return;
			}
			const moves = ships.flatMap((ship, n) => {
				if (ship.at === last.moved[n] || (isTrader(ship.id) && !flown.has(system))) return [];
				last.moved[n] = ship.at;
				return [packMove(n, ship, now)];
			});
			if (moves.length)
				room.sendAll(here, { type: 'moves', system: system.id, now, roster: last.id, moves });
		}

		const playing = (): OnlinePilot[] =>
			[...room.players.values()].map(({ id, name, labels }) => {
				const pilot = pilots.get(id);
				const { save, spot: told } = accounts.get(id) ?? {};
				const { helmet, title } = save ?? {};
				const who = {
					id,
					name,
					...(helmet ? { helmet } : {}),
					...(title ? { title } : {}),
					...(labels?.length ? { labels } : {})
				};
				if (!pilot) return { ...who, at: null };
				const { shipClass, landed, jumping } = pilot.ship;
				const lost = isUncharted(pilot.system?.id);
				const at = lost
					? { system: null, shipClass, landed: null, jumping }
					: { system: pilot.system?.id ?? null, shipClass, landed, jumping };
				const spot = at.landed && (save && isHeld(save) ? 'cell' : arena.fighting(id) ? 'bout' : told);
				const rival = at.landed ? tables.rivalOf(id) : undefined;
				return { ...who, at, ...(spot ? { spot } : {}), ...(rival === undefined ? {} : { rival }) };
			});

		const testing = (): OnlinePilot[] =>
			playing().flatMap((one) => (sandbox!.isPerson(one.id) ? [{ ...one, sandbox: true }] : []));

		const live = (): LiveRoom => {
			const crates = adrift.counts();
			const flownIn = [...pilots.values()].flatMap(({ system }) => (system ? [system.id] : []));
			return {
				pilots: Object.fromEntries(
					[...room.players.values()].map(({ id, guest, connected }) => {
						const { keeps = false, save } = accounts.get(id) ?? {};
						return [
							id,
							{
								guest,
								connected,
								saves: keeps,
								arena: arena.fighting(id),
								credits: save?.credits ?? null,
								missions: save?.missions.length ?? null,
								country: save?.country ?? null
							}
						];
					})
				),
				systems: [...new Set([...flownIn, ...crates.keys()])].map((id) => ({
					id,
					pilots: flownIn.filter((system) => system === id).length,
					ships: tradersIn(findSystem(id)!).length,
					crates: crates.get(id) ?? 0
				})),
				away: elites.away
			};
		};
		const controls: RoomControls = {
			live,
			fighting: (pilot) => elites.fighting(pilot),
			revive(pilot) {
				elites.back(pilot);
				tellElites();
			},
			async removeBeacon(id, by) {
				const system = await beacons.remove(id, by, true);
				if (system) sendBeacons(system);
				return !!system;
			}
		};
		if (!sandbox) {
			games.add(playing);
			rooms.add(controls);
		}
		if (sandbox && session === null) sandboxes.add(testing);

		/** Someone with both the game and the Sandbox open is only listed in the game. */
		const online = (): OrbitalVelocityServerMessage => {
			const away = inSandbox ? [] : [...sandboxes].flatMap((list) => list());
			return {
				type: 'online',
				pilots: [...playing(), ...away.filter(({ id }) => !room.players.has(id))]
			};
		};

		/** Flies the traders in every system that has a player in it. Their moves go out every other tick. */
		function moveTraffic(): void {
			const now = Date.now();
			const dt = Math.min(MOST_STEP, (now - steppedAt) / 1000);
			steppedAt = now;
			ticks++;
			const visited = new Set([...pilots.values()].map(({ system }) => system));
			for (const system of traffic.keys()) if (!visited.has(system)) traffic.delete(system);
			for (const [id, { until }] of chases) if (now > until) chases.delete(id);
			for (const system of visited) {
				if (!system) continue;
				const brought = [...chases].filter(
					([id, { to }]) => to === system && pilots.get(id)?.system === system
				);
				const littered = hulks.fresh(system.id, now).length >= SALVAGERS.from;
				if (!system.traffic && !tradersIn(system).length && !brought.length && !littered) continue;
				moveObjects(system.objects, now);
				const ships =
					traffic.get(system) ??
					new Traffic(system, now, (pilot) => elites.missing(pilot, system.id));
				traffic.set(system, ships);
				for (const [id, party] of brought) {
					ships.bring(party, now);
					chases.delete(id);
				}
				const around = inSystem(system).map(([, { ship }]) => ship);
				if (ships.step(now, dt, around) || brought.length) moved.add(system);
			}
			if (ticks % 2) return;
			for (const system of moved) {
				changed.add(system);
				flown.add(system);
			}
			moved.clear();
		}

		const holdings = ({
			credits,
			cargo,
			ages,
			fish,
			missions,
			standing,
			record,
			day,
			surveys,
			artifacts,
			stamps,
			goldStamps,
			licenses,
			dominated,
			hangar,
			quest,
			spares,
			storage,
			deals,
			languages,
			notes,
			talk,
			rounds,
			puckWins,
			helmet,
			helmets,
			title,
			cosmetics,
			deeds,
			runs,
			visited,
			dissonant,
			country,
			crew,
			cards,
			mail,
			events,
			sentence,
			escorts,
			grudge
		}: PilotSave): OrbitalVelocityServerMessage => ({
			type: 'pilot',
			now: Date.now(),
			credits,
			cargo,
			ages,
			fish,
			missions,
			standing,
			record,
			day,
			surveys,
			artifacts,
			stamps,
			goldStamps,
			licenses,
			dominated,
			hangar,
			quest,
			spares,
			storage,
			deals,
			languages,
			notes,
			talk,
			rounds,
			puckWins,
			helmet,
			helmets,
			title,
			cosmetics,
			deeds,
			runs,
			visited,
			dissonant,
			country,
			crew,
			cards,
			mail,
			events,
			sentence,
			escorts,
			grudge
		});

		function postedAt(system: StarSystem, port: SystemObject, save: PilotSave): MissionOffer[] {
			if (sandbox) return sandbox.offersAt(port, 'board');
			if (isDerelict(port) || port.quiet) return [];
			return [
				...projectOffersAt(system, port),
				...bulkOffersAt(system, port, Date.now()),
				...smugglingOffersAt(system, port, Date.now()),
				...specialOffersAt(system, port, Date.now()),
				...searchOffersAt(system, port, Date.now()),
				...boardAt(system, port, Date.now(), save.standing)
			];
		}

		/** The market where a pilot is landed, the missions on its board and the ones people in its bar have. */
		function sendPort(id: string, account: Account, pilot: Pilot): void {
			const port = portOf(pilot);
			const { save } = account;
			if (!port || !pilot.system || !save) return;
			const open = (offer: MissionOffer) =>
				!account.taken.has(offer.id) && !save.missions.some((mission) => mission.id === offer.id);
			const offers = postedAt(pilot.system, port, save).filter(open);
			const inBar =
				sandbox?.offersAt(port, 'bar') ??
				(isDerelict(port) ? [] : barOffersAt(pilot.system, port, Date.now(), save));
			const bar = inBar.filter(open);
			for (const offer of bar) account.offered.set(offer.id, offer);
			const prices = markets.loaded ? markets.pricesAt(port) : null;
			room.send(id, { type: 'port', port: port.id, prices, offers, bar });
		}

		/** Tells everyone landed at a port what it's selling for now. */
		function sendPrices(port: SystemObject): void {
			for (const [id, pilot] of pilots) {
				const account = accounts.get(id);
				if (account && pilot.ship.landed === port.id) sendPort(id, account, pilot);
			}
		}

		const worldNews = (news?: string): OrbitalVelocityServerMessage => ({
			type: 'world',
			world: worldChanges(),
			...(news ? { news } : {})
		});

		/** Events that everyone is told about once they begin. */
		let heardAt = Date.now();
		function tellEvents(now: number): void {
			if (now - heardAt < 1000) return;
			for (const { announce, start, end, kind, system } of worldChanges(now).events) {
				if (!announce || start <= heardAt || start > now || end <= now) continue;
				const { name, description } = EVENT_KINDS[kind];
				room.sendAll(
					[...accounts.keys()],
					worldNews(`${name} in the ${findSystem(system)?.name} system. ${description}`)
				);
			}
			heardAt = now;
		}

		const stopWorld = projects
			? onWorldChange((news) => {
					const finished = projects.recount();
					room.sendAll([...accounts.keys()], worldNews(news));
					sendProjects(finished);
				})
			: null;

		const projectNews = (finished?: ProjectId): OrbitalVelocityServerMessage => ({
			type: 'projects',
			delivered: projects?.delivered ?? {},
			...(finished ? { finished } : {})
		});

		/** Tells everyone how the shared projects are going, and those in port what that changes there. */
		function sendProjects(finished?: ProjectId): void {
			room.sendAll([...accounts.keys()], projectNews(finished));
			for (const [id, pilot] of pilots) {
				const account = accounts.get(id);
				if (!account) continue;
				sendPort(id, account, pilot);
				sendHires(id, account, pilot);
			}
		}

		/** Counts a pilot's delivery to a shared project, and says what came of it. */
		function contribute(id: string, account: Account, project: ProjectId): string {
			const goal = PROJECTS[project];
			if (!goal) return 'That community goal is over, but they took the supplies anyway.';
			const name = projectPort(project)?.port.name ?? 'The station';
			if (!account.keeps || !projects)
				return `This pilot isn’t saved, so the delivery doesn’t count toward ${goal.closes ? 'rebuilding ' : 'the goal at '}${name}.`;
			const result = projects.deliver(project, id);
			if (result === 'late')
				return `${name} ${goal.closes ? 'was already rebuilt' : 'already had all it needed'}, but they can always use spares.`;
			sendProjects(result === 'finished' ? project : undefined);
			return result === 'finished'
				? `That was the last delivery it needed. ${goal.closes ? `${name} is open again.` : ''}`.trim()
				: `${name} has had ${deliveriesTo(project)} of the ${goal.needs} deliveries it needs.`;
		}

		/** Sends a pilot the part of their log that has changed since `before`, or all of it. */
		function sendLog(id: string, { log }: PilotSave, before: PilotSave['log'] = []): void {
			const from = sameUntil(before, log);
			if (!from || from < log.length)
				room.send(id, { type: 'log', from, entries: log.slice(from) });
		}

		/** `destroyed` is the class of a ship the pilot just destroyed. */
		function keep(id: string, account: Account, next: PilotSave, destroyed?: ShipClassId): void {
			const before = account.save ?? next;
			const reached = withMail(
				withStrays(before, withFound(before, withDeeds(before, next, destroyed))),
				account.rights
			);
			const over = questOver(reached);
			const kept = withoutLostDeals(
				before,
				withoutLost(before, over ? leaveQuestShip(reached) : reached)
			);
			const save = withLog(before, kept, destroyed);
			account.save = save;
			account.changed = account.keeps;
			if (save.log !== before.log) sendLog(id, save, before.log);
			room.send(id, holdings(save));
			// After whatever is said about the missions or the fight that made them turn up.
			queueMicrotask(() => {
				for (const crew of newCrew(before, save)) room.send(id, { type: 'joined', crew });
				const letters = newMail(before, save);
				if (letters.length) room.send(id, { type: 'mail', letters });
				const cards = newCards(before, save);
				if (cards.length) room.send(id, { type: 'found', cards });
			});
			if (over) changeShips(id, account, ownShipNote(save));
		}

		/** Tells a pilot's game that they're in another ship, with other escorts, and why. */
		function changeShips(id: string, account: Account, note: string): void {
			const { ship, escorts } = account.save!;
			const swap = ++account.swaps;
			queueMicrotask(() => {
				room.send(id, { type: 'yours', ship, swap, note });
				room.send(id, { type: 'escorts', escorts });
			});
		}

		/** Gives a pilot their own ship back, and calls off the mission that lent them the other. */
		function endQuest(id: string, account: Account): void {
			const save = account.save!;
			const mission = save.missions.find((mission) => mission.id === save.quest?.mission);
			const news = { done: [], failed: mission ? [mission] : [], notes: [] };
			const missions = save.missions.filter((other) => other !== mission);
			const settled = settle({ ...save, missions }, news);
			if (save.quest?.mission) keep(id, account, settled);
			else {
				keep(id, account, leaveQuestShip(settled));
				changeShips(id, account, ownShipNote(account.save!));
			}
			tell(id, news);
		}

		const refuse = (id: string, text: string) => room.send(id, { type: 'refused', text });

		/** Sets goods from a pilot's hold adrift behind their ship. */
		function putOverboard(id: string, good: GoodId, loads: number[]): void {
			const { system, ship } = pilots.get(id) ?? {};
			if (!system || !ship) return;
			const at = { ...ship, length: statsOf(accounts.get(id)!.save!.ship).length };
			setAdrift(system, putAstern(at, good, loads), id);
		}

		const dealings = new Dealings({
			saveOf: (id) => accounts.get(id)?.save ?? null,
			placeOf(id) {
				const pilot = pilots.get(id);
				return pilot ? { system: pilot.system, port: portOf(pilot) } : null;
			},
			keep(id, save) {
				const account = accounts.get(id);
				if (account) keep(id, account, save);
			},
			refuse,
			send: (id, message) => room.send(id, message),
			due(id, kind, gap) {
				const account = accounts.get(id);
				return !!account && due(account, kind, gap);
			},
			canPay: (credits, cost) => canPay(credits, cost, rules()),
			meetsMerchant(id) {
				const { system, ship } = pilots.get(id) ?? {};
				return (
					!!system && !ship?.landed && tradersIn(system).some(({ pilot }) => pilot === MERCHANT)
				);
			},
			restyled(id) {
				const system = pilots.get(id)?.system;
				if (system) changed.add(system);
			},
			shipBy(id, which) {
				const { system, ship } = pilots.get(id) ?? {};
				if (!system || !ship || ship.landed || ship.jumping || typeof which !== 'string') return null;
				const rules = factionOf(system);
				const trader = tradersIn(system).find((trader) => trader.id === which);
				if (!trader) return inSandbox ? { rules, distance: 0 } : null;
				if (trader.pilot) return null;
				const { shipClass, x, y } = trader.ship;
				const distance = Math.hypot(x - ship.x, y - ship.y);
				return { rules, distance, shipClass, faction: trader.faction ?? null };
			},
			jettison: putOverboard,
			empty,
			seize(id, missions) {
				const account = accounts.get(id);
				if (account) fail(id, account, missions);
			},
			crate(id, which) {
				const crate = adrift.find(pilots.get(id)?.system?.id ?? '', which);
				return crate?.finder && crate.finder !== id ? null : crate;
			},
			settle(id, crate, taken) {
				const { system } = pilots.get(id) ?? {};
				if (!system) return;
				if (!taken) return room.send(id, { type: 'crates', system: system.id, crates: [crate] });
				adrift.take(system.id, crate.id);
				tellOthers(id, { type: 'crate', id: crate.id, to: null });
			}
		});

		const crews = new Crews({
			saveOf: (id) => accounts.get(id)?.save ?? null,
			portOf(id) {
				const pilot = pilots.get(id);
				return (pilot && portOf(pilot)) ?? null;
			},
			canReseat: (id) => hasFarHole(pilots.get(id)?.system),
			keep(id, save) {
				const account = accounts.get(id);
				if (account) keep(id, account, save);
			},
			refuse
		});

		const pucks = new PuckTables(
			(id) => {
				const player = room.players.get(id);
				const account = accounts.get(id);
				const pilot = pilots.get(id);
				const port = pilot && portOf(pilot);
				if (
					!player?.connected ||
					!account?.save ||
					!pilot?.system ||
					!port ||
					!isInBar(account.spot) ||
					account.spot === 'cards' ||
					arena.fighting(id) ||
					isHeld(account.save)
				)
					return null;
				return {
					id,
					name: player.name,
					helmet: helmetOf(account.save.helmet, player.name),
					bar: JSON.stringify([pilot.system.id, port.id]),
					atTable: account.spot === 'puck'
				};
			},
			(id, message) => room.send(id, message)
		);

		const tables = new CardTables({
			kept: sandbox ? keptGames() : cardGames,
			saveOf: (id) => accounts.get(id)?.save ?? null,
			placeOf(id) {
				const pilot = pilots.get(id);
				const port = pilot && portOf(pilot);
				return pilot?.system && port ? { system: pilot.system, port } : null;
			},
			playerOf(id) {
				const { name, connected } = room.players.get(id) ?? {};
				const { save } = accounts.get(id) ?? {};
				const pilot = pilots.get(id);
				if (!name || !connected || !save || !pilot) return null;
				const { shipClass } = pilot.ship;
				return { id, name, helmet: helmetOf(save.helmet, name), shipClass };
			},
			inBar: (id) =>
				!!pilots.get(id)?.ship.landed &&
				!arena.fighting(id) &&
				accounts.get(id)?.spot !== 'puck' &&
				isInBar(accounts.get(id)?.spot),
			isTiedUp(id) {
				const { save, spot } = accounts.get(id) ?? {};
				return arena.fighting(id) || spot === 'puck' || (!!save && isHeld(save));
			},
			flierOf(id, ship) {
				const { system } = pilots.get(id) ?? {};
				const trader = system && traffic.get(system)?.traders.find((one) => one.id === ship);
				return trader && !trader.leader ? trader.pilot : undefined;
			},
			meetAt(id, ship, until) {
				const { system } = pilots.get(id) ?? {};
				const save = accounts.get(id)?.save;
				if (!system || !save) return null;
				const open = (port: SystemObject) => !landingRefused(port, save);
				return traffic.get(system)?.meet(ship, until, Date.now(), open) ?? null;
			},
			keep(id, save) {
				const account = accounts.get(id);
				if (account) keep(id, account, save);
			},
			refuse,
			send: (id, message) => room.send(id, message)
		});

		const arena = new Arena(
			{
				saveOf: (id) => accounts.get(id)?.save ?? null,
				portOf(id) {
					const pilot = pilots.get(id);
					return (pilot && portOf(pilot)) ?? null;
				},
				board(id, save, note) {
					const account = accounts.get(id);
					if (!account) return;
					keep(id, account, save);
					changeShips(id, account, note);
				},
				refuse,
				send: (id, message) => room.send(id, message),
				members: () => [...room.players.values()].filter(({ guest }) => !guest)
			},
			inSandbox
		);

		/** The pilots for hire in the bar where a pilot is landed, less those they've already hired. */
		function sendHires(id: string, account: Account, pilot: Pilot): void {
			const port = portOf(pilot);
			if (!port || !account.save) return;
			const pilots = isDerelict(port)
				? []
				: hiresAt(port, Date.now()).filter((offer) => !account.taken.has(offer.id));
			room.send(id, { type: 'hires', port: port.id, pilots });
		}

		/** Keeps a change to a pilot's escorts and tells them who flies with them now. */
		function keepEscorts(id: string, account: Account, save: PilotSave, left?: string[]): void {
			keep(id, account, save);
			room.send(id, { type: 'escorts', escorts: save.escorts, ...(left?.length ? { left } : {}) });
		}

		/** Sets the goods adrift that a pilot has no room for without an escort. Returns how many tons. */
		function spill(id: string, goods: { good: GoodId; tons: number }[]): number {
			for (const { good, tons } of goods) putOverboard(id, good, cratesOf(tons));
			return goods.reduce((sum, { tons }) => sum + tons, 0);
		}

		/** Hires a pilot from the bar, takes on a captured ship, brings a lost escort back or lets one go. */
		function escort(id: string, account: Account, update: Record<string, unknown>): void {
			const save = account.save!;
			const pilot = pilots.get(id);
			if (typeof update.release === 'string') {
				const released = save.escorts.find((one) => one.id === update.release);
				if (!released) {
					const failed = save.missions.filter((mission) =>
						[...missionEscorts([mission]), ...missionTows([mission])].some(
							(one) => one.id === update.release
						)
					);
					return update.lost === true ? fail(id, account, failed) : undefined;
				}
				if (update.lost !== true) {
					const escorts = save.escorts.filter((one) => one !== released);
					const short = shortWith(save, escorts);
					if (short)
						return refuse(id, `You’d be ${short} t of space short without them`);
					return keepEscorts(id, account, { ...save, escorts });
				}
				if (released.disabled) return;
				const escorts = withLost(save.escorts, released.id);
				const after = withoutRoom(save, escorts);
				const record = counted(save.record, { escortsLost: 1 });
				keep(id, account, { ...after.save, record });
				const spilled = spill(id, after.spilled);
				return room.send(id, { type: 'escorts', escorts, ...(spilled ? { spilled } : {}) });
			}
			if ('revive' in update) {
				const downed = save.escorts.find((one) => one.id === update.revive && one.disabled);
				if (!downed) return;
				const port = pilot && portOf(pilot);
				if (!port || isDerelict(port)) return refuse(id, 'You can only bring them back at a port');
				const fee = reviveFee(downed.shipClass);
				if (fee > save.credits)
					return refuse(
						id,
						`Costs ${formatCredits(fee)}, and you have ${formatCredits(save.credits)}`
					);
				const flying = { ...downed };
				delete flying.disabled;
				return keepEscorts(id, account, {
					...save,
					credits: save.credits - fee,
					escorts: save.escorts.map((one) => (one === downed ? flying : one)),
					record: counted(save.record, { escortPay: fee })
				});
			}
			if (save.quest) return refuse(id, NOT_YOURS);
			const full = save.escorts.length >= ESCORTS.most;
			if ('capture' in update) {
				const now = Date.now();
				if (now - (account.reported.get('capture') ?? 0) < CAPTURE_GAP) return;
				if (full) return refuse(id, `No more than ${ESCORTS.most} ships can fly with you`);
				const captured = readCapture(update.capture, save.escorts);
				if (!captured) return;
				account.reported.set('capture', now);
				return keepEscorts(id, account, { ...save, escorts: [...save.escorts, captured] });
			}
			const port = pilot && portOf(pilot);
			if (!pilot || !port) return refuse(id, 'Pilots are hired in a bar');
			const offer = isDerelict(port)
				? undefined
				: hiresAt(port, Date.now()).find((offer) => offer.id === update.hire);
			if (!offer || account.taken.has(offer.id)) {
				refuse(id, 'They have left the bar');
				return sendHires(id, account, pilot);
			}
			if (full) return refuse(id, `No more than ${ESCORTS.most} ships can fly with you`);
			const stays = update.keep === true;
			const cost = stays ? offer.keep : offer.fee;
			if (cost > save.credits)
				return refuse(
					id,
					`Costs ${formatCredits(cost)}, and you have ${formatCredits(save.credits)}`
				);
			account.taken.add(offer.id);
			keepEscorts(id, account, {
				...save,
				credits: save.credits - cost,
				escorts: [...save.escorts, hiredFrom(offer, stays, save.escorts)],
				record: counted(save.record, { escortsHired: 1, escortPay: cost })
			});
			sendHires(id, account, pilot);
		}

		/**
		 * A pilot's save once missions have finished or failed. Finishing pays, raises standing and
		 * marks a story step as done; failing costs a share of the standing it would have earned.
		 */
		function settle(
			save: PilotSave,
			{ done, failed, notes }: MissionNews,
			landed = false
		): PilotSave {
			const { shipClass } = save.ship;
			const agreed = done.reduce((sum, mission) => sum + mission.pay, 0);
			const extra = Math.round(agreed * crewBonus(save.crew, shipClass, 'missions'));
			if (extra) notes.push(`${CREW.wes.name} got ${formatCredits(extra)} more out of them.`);
			const pay = agreed + extra;
			let { standing } = save;
			for (const { favor } of done)
				if (favor) standing = shiftStanding(standing, favor.faction, favor.amount);
			for (const { favor } of failed)
				if (favor)
					standing = shiftStanding(standing, favor.faction, -favor.amount * MISSIONS.favorLost);
			const stories = done.flatMap(({ story }) => (story ? [story] : []));
			const earned = done.flatMap(({ license }) => license ?? []);
			const settled = {
				...save,
				credits: save.credits + pay,
				standing,
				log: withMissions(save, done, failed),
				crew: crewAfterMissions(save.crew, shipClass, done),
				mail: done.reduce(
					(mail, { letter }) => (letter ? withLetter(mail, letter, save.day) : mail),
					save.mail
				),
				bits: stories.length ? [...new Set([...save.bits, ...stories])] : save.bits,
				licenses: earned.length ? [...new Set([...save.licenses, ...earned])] : save.licenses,
				record: counted(save.record, {
					landings: landed ? 1 : 0,
					missionsDone: done.length,
					missionsFailed: failed.length,
					missionPay: pay
				})
			};
			return withMissionEvents(withMissionEvents(settled, failed, 'failed'), done, 'done');
		}

		const tell = (id: string, news: MissionNews) => {
			if (news.done.length || news.failed.length || news.notes.length || news.asides?.length)
				room.send(id, { type: 'missions', ...news });
		};

		/** Keeps a save whose date has moved on, less the missions that have run out of days. */
		function expire(id: string, account: Account, save: PilotSave, notes: string[] = []): void {
			const failed = save.missions.filter((mission) => isLate(mission, save.day));
			const news = { done: [], failed, notes };
			const missions = save.missions.filter((mission) => !failed.includes(mission));
			keep(id, account, settle({ ...save, missions }, news));
			tell(id, news);
		}

		function fail(id: string, account: Account, failed: Mission[]): void {
			if (!failed.length) return;
			const save = account.save!;
			const news = { done: [], failed, notes: [] };
			const missions = save.missions.filter((mission) => !failed.includes(mission));
			keep(id, account, settle({ ...save, missions }, news));
			tell(id, news);
		}

		/** Lets a day go by for a pilot, their hold and their missions. */
		function nextDay(id: string, account: Account, save: PilotSave): void {
			const after = dayAboard(paidForDay({ ...save, day: save.day + 1 }));
			const talk = pathfinderTalk(after.save);
			expire(id, account, talk ? withEvent(talk.save, talk.event) : after.save, after.notes);
		}

		/** Runs the clocks of timed deliveries, which only go while the pilot is playing. */
		function runClocks(id: string, account: Account): void {
			const passed = Math.floor((Date.now() - account.clockedAt) / 1000);
			if (!passed) return;
			account.clockedAt += passed * 1000;
			const { save } = account;
			if (!save?.missions.some(({ secondsLeft }) => secondsLeft) || isHeld(save)) return;
			if (!pilots.has(id) || !room.players.get(id)?.connected) return;
			const late: Mission[] = [];
			const missions = save.missions.map((mission) => {
				if (!mission.secondsLeft) return mission;
				const secondsLeft = Math.max(0, mission.secondsLeft - passed);
				if (!secondsLeft) late.push(mission);
				return { ...mission, secondsLeft };
			});
			account.save = withMissionEvents({ ...save, missions }, late, 'late');
			account.changed = account.keeps;
			if (!late.length) return;
			room.send(id, holdings(account.save));
			const notes = late.map(({ title }) => `Time’s up for “${title}”. It still pays a little.`);
			tell(id, { done: [], failed: [], notes });
		}

		/** The hull took damage, which the pilot's browser reports, and sets off volatile cargo. */
		function blown(id: string, account: Account): void {
			const save = account.save!;
			const pilot = pilots.get(id);
			if (!pilot || portOf(pilot)) return;
			const failed = save.missions.filter(
				({ loaded, cargo }) => loaded && cargo?.kind === 'goods' && cargo.trait === 'volatile'
			);
			fail(id, account, failed);
		}

		/** There was fighting around the pilot, which loses them what some passengers pay for a quiet trip. */
		function fought(id: string, account: Account): void {
			const save = account.save!;
			const upset = ({ loaded, calm, disturbed }: Mission) => loaded && !!calm && !disturbed;
			if (!save.missions.some(upset)) return;
			const missions = save.missions.map((mission) =>
				upset(mission) ? { ...mission, disturbed: true } : mission
			);
			keep(id, account, { ...save, missions });
			const notes = ['Your passengers didn’t enjoy the fight. They won’t pay extra now.'];
			tell(id, { done: [], failed: [], notes });
		}

		/** Something happened that tourists complain about, which makes their tip smaller. */
		function annoyed(id: string, account: Account, what: TourComplaint): void {
			const save = account.save!;
			if (!save.missions.some((mission) => minds(mission, what))) return;
			const missions = save.missions.map((mission) =>
				minds(mission, what) ? complain(mission, what) : mission
			);
			keep(id, account, { ...save, missions });
			const notes = [`${COMPLAINTS[what].said} The tip just got smaller.`];
			tell(id, { done: [], failed: [], notes });
		}

		/** Tourists have had a good look at something, which the pilot's browser reports as it does surveys. */
		function sighted(id: string, account: Account, objectId: unknown): void {
			const save = account.save!;
			const pilot = pilots.get(id);
			const object = pilot?.system?.objects.find((object) => object.id === objectId);
			if (!pilot?.system || pilot.ship.landed || !object) return;
			const { system } = pilot;
			const wants = (mission: Mission) =>
				sightsLeft(mission).some((stop) => stop.system === system.id && stop.object === object.id);
			if (!save.missions.some(wants) || !due(account, 'sight', SIGHT_GAP)) return;
			const notes: string[] = [];
			const missions = save.missions.map((mission) => {
				if (!wants(mission)) return mission;
				const after = sightSeen(mission, object.id);
				const all = after.tour!.stops.length;
				const count = all - sightsLeft(after).length;
				const remarks = after.escorts ? READINGS : remarksOn(object);
				notes.push(`${pick(Math.random, remarks)} ${count} of ${all} sights`);
				if (!sightsLeft(after).length && after.arrived) notes.push(after.arrived);
				return after;
			});
			keep(id, account, { ...save, missions });
			tell(id, { done: [], failed: [], notes });
		}

		/** A pilot's save once customs has been through their hold, which gets some arrested. */
		function throughCustoms(save: PilotSave, pilot: Pilot, news: MissionNews): PilotSave {
			const port = portOf(pilot);
			const found = port ? caughtWith(save, port) : [];
			const faction = port && portFaction(port);
			if (!port || !faction || !found.length || isHeld(save)) return save;
			const seized = smuggledPast(save.missions, faction);
			const tons = new Map(contrabandFor(save, faction).goods);
			const cargo = { ...save.cargo };
			for (const good of found) delete cargo[good];
			const goods = new Intl.ListFormat('en-GB').format(
				found.map((good) => `${tons.get(good)} t of ${GOODS[good].name.toLowerCase()}`)
			);
			news.failed.push(...seized);
			const missions = save.missions.filter((mission) => !seized.includes(mission));
			const left = settle({ ...save, cargo, missions }, { done: [], failed: seized, notes: [] });
			return withEvent(left, 'arrested-contraband', { port: port.name, goods });
		}

		/** Moves on the missions that go to the port a pilot has landed at, and pays for the ones that end there. */
		function arrive(id: string, account: Account, pilot: Pilot, flewIn: boolean): void {
			const sold = sellHulk(id, account, pilot);
			const save = account.save!;
			const at = { system: pilot.system?.id ?? '', port: pilot.ship.landed ?? '' };
			const news: MissionNews = { done: [], failed: [], notes: sold };
			const reached: Mission[] = [];
			// One at a time, so that what comes off makes room for what comes aboard.
			let missions = save.missions;
			for (const mission of save.missions) {
				const others = missions.filter((other) => other.id !== mission.id);
				if (isLate(mission, save.day)) {
					news.failed.push(mission);
					missions = others;
					continue;
				}
				const after = landWith(mission, at, { ...save, missions });
				news.notes.push(...after.notes);
				if (after.mission.visited && !mission.visited) reached.push(mission);
				if (after.done) news.done.push(after.mission);
				missions = after.done
					? others
					: missions.map((other) => (other.id === mission.id ? after.mission : other));
			}
			const there = withMissionEvents({ ...save, missions }, reached, 'arrived');
			const settled = settle(there, news, true);
			keep(id, account, flewIn ? throughCustoms(settled, pilot, news) : settled);
			for (const { project } of news.done)
				if (project) news.notes.push(contribute(id, account, project));
			news.notes = [...new Set(news.notes)];
			tell(id, news);
			for (const { id: step } of STORY_STEPS)
				if (!settled.bits.includes(step)) account.taken.delete(`story:${step}`);
			sendPort(id, account, pilot);
			sendHires(id, account, pilot);
		}

		function thanked(
			standing: PilotSave['standing'],
			port: SystemObject,
			good: GoodId,
			credits: number
		): PilotSave['standing'] {
			if (!GOODS[good].mined || portFaction(port) !== MINERS.faction) return standing;
			return shiftStanding(standing, MINERS.faction, credits / MINERS.perPoint);
		}

		function trade(id: string, account: Account, good: unknown, tons: unknown): void {
			const pilot = pilots.get(id);
			const port = pilot && portOf(pilot);
			const save = account.save!;
			if (!pilot || !port) return refuse(id, 'You need to be landed to trade');
			if (!isGood(good) || typeof tons !== 'number' || !Number.isInteger(tons) || !tons) return;
			if (Math.abs(tons) > MOST_TONS) return;
			if (!markets.loaded) return refuse(id, 'The market is still opening. Try again in a moment');
			const quote = markets.quote(port, good, tons);
			if (!quote) return refuse(id, `Nobody here deals in ${GOODS[good].name.toLowerCase()}`);
			const held = save.cargo[good] ?? 0;
			if (tons > 0) {
				if (onlyBought(good))
					return refuse(id, `They only buy ${GOODS[good].name.toLowerCase()} here`);
				if (GOODS[good].rare) {
					const left = markets.leftAt(port, good);
					if (left === null)
						return refuse(id, `They only buy ${GOODS[good].name.toLowerCase()} here`);
					if (tons > left)
						return refuse(id, left ? `There’s only ${left} t left` : 'It’s sold out for now');
				}
				const short = spaceShort(save, good, tons);
				if (short) return refuse(id, `Needs ${short} t more space`);
				if (quote.credits > save.credits)
					return refuse(
						id,
						`Costs ${formatCredits(quote.credits)}, and you have ${formatCredits(save.credits)}`
					);
			} else if (-tons > held) return refuse(id, `You only have ${held} t to sell`);
			let credits = markets.trade(port, good, tons)!;
			let crew = save.crew;
			if (tons > 0) {
				const paid = { ...crew.paid, [good]: (crew.paid[good] ?? 0) + credits };
				crew = { ...crew, paid };
			} else {
				const { profit, paid } = profitOn(crew.paid, good, {
					sold: -tons,
					held: tonsOwned(save, good),
					credits
				});
				credits += Math.round(profit * crewBonus(crew, save.ship.shipClass, 'profit'));
				crew = { ...crew, paid };
			}
			const cargo = { ...save.cargo, [good]: held + tons };
			if (!cargo[good]) delete cargo[good];
			const ages =
				tons > 0 && GOODS[good].turns
					? { ...save.ages, [good]: mixedAge(held, save.ages[good] ?? 0, tons) }
					: save.ages;
			const record = counted(
				save.record,
				tons > 0
					? { tonsBought: tons, tradeSpent: credits }
					: { tonsSold: -tons, tradeEarned: credits }
			);
			keep(id, account, {
				...save,
				credits: save.credits + (tons > 0 ? -credits : credits),
				cargo,
				ages,
				crew,
				record,
				standing: thanked(save.standing, port, good, credits)
			});
			sendPrices(port);
		}

		/** Fills up one kind of ammunition, or every kind, for credits. */
		function rearm(id: string, account: Account, ammo: unknown, auto = false): void {
			const pilot = pilots.get(id);
			const save = account.save!;
			const port = pilot && portOf(pilot);
			if (!port) return refuse(id, 'You need to be landed to rearm');
			if (!sellsAmmo(port)) return refuse(id, 'There’s no ammunition for sale here');
			if (ammo !== undefined && ammo !== null && !isAmmo(ammo)) return;
			const { cost, rounds, ship } = rearmOf(save.ship, ammo);
			if (!rounds && auto) return;
			if (!rounds) return refuse(id, `${ammo ? AMMO[ammo].name : 'Everything'} is already full`);
			if (cost > save.credits)
				return refuse(
					id,
					`${auto ? 'Filling up on ammunition costs' : 'Costs'} ${formatCredits(cost)}, and you have ${formatCredits(save.credits)}`
				);
			const record = counted(save.record, { roundsBought: rounds, ammoSpent: cost });
			keep(id, account, { ...save, ship, credits: save.credits - cost, record });
			room.send(id, { type: 'rounds', rounds: ship.rounds, ...(auto ? { auto: cost } : {}) });
		}

		/** Fills a landed pilot's tanks, for credits. Whoever lent them a ship pays for that one. */
		function refuel(id: string, account: Account): void {
			const save = account.save!;
			const gratis = !!save.quest || rules().freeShops;
			const { fuel, cost, full } = refuelOf(save.ship, save.credits, gratis);
			if (fuel !== save.ship.fuel) {
				keep(id, account, {
					...save,
					ship: { ...save.ship, fuel },
					credits: save.credits - cost,
					record: counted(save.record, { fuelSpent: cost })
				});
			}
			room.send(id, { type: 'fuel', fuel, cost, full });
		}

		/**
		 * Counts what a pilot did in a fight and changes their standing for it. Fights only happen in
		 * the pilot's own browser, so this is taken on trust, with a gap between reports of a kind.
		 */
		function report(
			id: string,
			account: Account,
			event: unknown,
			faction: unknown,
			shipClass?: unknown,
			killedBy?: unknown,
			place: { x?: unknown; y?: unknown } = {}
		): void {
			if (!isCombatRecord(event)) return;
			const now = Date.now();
			const gap = event === 'rock' ? REPORT_GAP.rock : REPORT_GAP.other;
			if (now - (account.reported.get(event) ?? 0) < gap) return;
			account.reported.set(event, now);
			const side =
				typeof faction === 'string' && Object.hasOwn(FACTIONS, faction)
					? (faction as keyof typeof FACTIONS)
					: null;
			const save = account.save!;
			const known = isShipClass(shipClass) ? shipClass : undefined;
			const next = {
				...save,
				...damageOf(id, save, event, killedBy),
				record: counted(save.record, recordOf(event, side, known)),
				standing: standingAfter(save.standing, event, side)
			};
			keep(id, account, next, event === 'destroyed' ? known : undefined);
			if (event === 'rock') openRock(id, account.save!, place);
		}

		/** Sets what was in a rock adrift, if it had something rare in it. Only the pilot who broke it sees that. */
		function openRock(id: string, save: PilotSave, place: { x?: unknown; y?: unknown }): void {
			const { system, ship } = pilots.get(id) ?? {};
			if (!system || !ship || ship.landed || ship.jumping) return;
			const find = findIn(save);
			if (!find) return;
			const [x, y] = [finite(place.x), finite(place.y)];
			const known = x !== null && y !== null && Math.hypot(x - ship.x, y - ship.y) <= ROCK_REACH;
			const way = Math.random() * Math.PI * 2;
			const crate: LooseCrate = {
				good: 'luxuries',
				tons: 0,
				find,
				finder: id,
				x: known ? x : ship.x,
				y: known ? y : ship.y,
				vx: Math.sin(way) * 40,
				vy: -Math.cos(way) * 40
			};
			room.send(id, {
				type: 'crates',
				system: system.id,
				crates: adrift.add(system.id, [crate])
			});
		}

		/** What's kept of the harm to a pilot's own ship, so that loading the game again doesn't undo it. */
		function damageOf(
			id: string,
			save: PilotSave,
			event: CombatRecord,
			killedBy: unknown
		): Partial<Pick<PilotSave, 'loss' | 'internals' | 'credits' | 'cargo' | 'missions'>> {
			if (event === 'downed') return { internals: WRECKED_INTERNALS };
			if (event !== 'lost') return {};
			const pod = effectsOf(save.ship).escapePod;
			const cost = costOfLoss(save, save.ship.shipClass, rules());
			const { system, ship } = pilots.get(id) ?? {};
			const { x, y } = ship ?? { x: 0, y: 0 };
			const loss = { pod, x, y, report: readDeathReport(killedBy), ...cost };
			return {
				loss,
				internals: internalsAfter(pod),
				credits: save.credits - cost.fee,
				...(cost.tons && { cargo: {} }),
				...(system &&
					save.missions.some(({ towed }) => towed) && {
						missions: save.missions.map((mission) =>
							mission.towed ? towedFrom(mission, system.id, false) : mission
						)
					})
			};
		}

		/** Takes a mission from the board of the port the pilot is at, or one that someone offered them. */
		function takeMission(id: string, account: Account, offerId: unknown): void {
			const pilot = pilots.get(id);
			const port = pilot && portOf(pilot);
			const save = account.save!;
			const inPerson = typeof offerId === 'string' ? account.offered.get(offerId) : undefined;
			const posted =
				pilot?.system && port
					? postedAt(pilot.system, port, save).find((offer) => offer.id === offerId)
					: undefined;
			// What a bar offers can only be taken there.
			const here = inPerson?.source !== 'bar' || inPerson.from.port === port?.id;
			const offer = posted ?? (here ? inPerson : undefined);
			if (!offer || account.taken.has(offer.id)) {
				refuse(id, inPerson || port ? 'That mission has gone' : 'Missions are taken in port');
				if (pilot) sendPort(id, account, pilot);
				return;
			}
			const why = cantTake(save, offer);
			if (why) return refuse(id, why);
			account.taken.add(offer.id);
			account.offered.delete(offer.id);
			startMission(id, account, offer);
			if (pilot) sendPort(id, account, pilot);
		}

		/** Testers a mission is being looked for, one at a time each. */
		const finding = new WeakSet<Account>();

		/** Starts any mission a tester asks for in port. One from a story can be done again. */
		async function testMission(id: string, account: Account, what: unknown): Promise<void> {
			if (sandbox || !mayStartMissions(account.rights) || finding.has(account)) return;
			const pilot = pilots.get(id);
			const port = pilot && portOf(pilot);
			if (!pilot?.system || !port) return refuse(id, 'Missions are taken in port');
			finding.add(account);
			const offer = await testerMission(
				what,
				{ system: pilot.system, port },
				account.save!
			).finally(() => finding.delete(account));
			const now = pilots.get(id);
			const { save } = account;
			if (accounts.get(id) !== account || !save || !now || portOf(now)?.id !== port.id) return;
			if (typeof offer === 'string') return refuse(id, offer);
			const why = cantTake(save, offer);
			if (why) return refuse(id, why);
			if (offer.story) account.save = beforeStep(save, offer.story);
			startMission(id, account, offer);
			sendPort(id, account, now);
		}

		/** Gives a pilot a mission, in the ship that comes with it if there is one. */
		function startMission(id: string, account: Account, offer: MissionOffer): void {
			const save = account.save!;
			const mission = taken(offer, save.day);
			const { lends } = offer;
			const aboard = lends
				? boardQuestShip(save, lentShip(lends), offer.id, Date.now(), lends.waits)
				: save;
			const next = { ...aboard, missions: [...aboard.missions, mission] };
			keep(id, account, withMissionEvents(next, [mission], 'taken'));
			if (lends)
				changeShips(
					id,
					account,
					`You’re flying the ${shipNameOf(aboard.ship)} for this one. Your own ship waits for you.${lends.waits ? '' : ' Leaving the game calls the mission off.'}`
				);
			const { cargo, escorts } = mission;
			if (escorts)
				tell(id, {
					done: [],
					failed: [],
					notes: [`${namesOf(escorts)} will follow you from here.`]
				});
			if (cargo && mission.loaded && offer.source !== 'board') {
				const name = cargo.name[0].toUpperCase() + cargo.name.slice(1);
				const boards =
					cargo.kind === 'passengers'
						? `${name} ${cargo.count > 1 ? 'come' : 'comes'} aboard.`
						: `${cargoText(cargo)} is loaded.`;
				tell(id, { done: [], failed: [], notes: [boards] });
			}
		}

		/** Starts a pilot in the Sandbox with its mission already taken, if it comes that way. */
		function startTaken(id: string, account: Account): void {
			const mission = sandbox?.taken;
			if (!mission || !account.save) return;
			account.save = { ...account.save, ship: newShip(STARTING_SHIP) };
			startMission(id, account, mission.offer);
			if (!mission.taken || mission.taken === 'start') return;
			const missions = account.save.missions.map((one) => ({
				...one,
				visited: true,
				loaded: false
			}));
			const there = { ...account.save, missions };
			if (mission.taken === 'there') return keep(id, account, there);
			const after = withClipperChoice(there, mission.taken);
			keep(id, account, after);
			if (!after.quest) changeShips(id, account, keptNote(there, after));
		}

		/** Gives a mission up, where it allows that. One taken for a faction costs standing with it. */
		function abandon(id: string, account: Account, missionId: unknown): void {
			const save = account.save!;
			const mission = save.missions.find((mission) => mission.id === missionId);
			if (!mission) return;
			if (!mission.canAbort) return refuse(id, 'This one can’t be given up');
			const missions = save.missions.filter((other) => other !== mission);
			const failed = mission.favor ? [mission] : [];
			const settled = settle({ ...save, missions }, { done: [], failed, notes: [] });
			// Giving up isn't running out of time, so it isn't counted as that.
			const log = logged(save.log, { day: save.day, what: 'quit', name: mission.title });
			keep(id, account, { ...settled, record: save.record, events: save.events, log });
			lookAgain(id, account);
		}

		/** Turns down a mission someone offered, so they don't ask again this visit. */
		function turnDown(id: string, account: Account, offerId: unknown): void {
			if (typeof offerId !== 'string' || !account.offered.delete(offerId)) return;
			account.taken.add(offerId);
			const pilot = pilots.get(id);
			if (pilot) sendPort(id, account, pilot);
		}

		/** Makes a pilot an offer from a ship, unless they've had it before or already have it. */
		function propose(id: string, account: Account, ship: string, offer: MissionOffer | null): void {
			const save = account.save!;
			if (!offer || account.taken.has(offer.id)) return;
			if (save.missions.some((mission) => mission.id === offer.id)) return;
			account.offered.set(offer.id, offer);
			room.send(id, { type: 'offer', ship, offer });
		}

		/** A ship that was hailed has a job, if it's one of the few that do. */
		function hailed(id: string, account: Account, shipId: unknown): void {
			const given = sandbox?.offerFrom(shipId);
			if (given) return propose(id, account, shipId as string, given);
			const system = pilots.get(id)?.system;
			const trader = system && traffic.get(system)?.traders.find((trader) => trader.id === shipId);
			if (!system || !trader) return;
			traffic.get(system)?.answered(trader.id, Date.now());
			propose(id, account, trader.id, shipOfferFor(trader.id, trader.name, system, account.save!));
		}

		/** A ship is calling the pilot, so it stays until they answer. */
		function calling(id: string, shipId: unknown): void {
			const system = pilots.get(id)?.system;
			if (system && typeof shipId === 'string') traffic.get(system)?.call(shipId, id, Date.now());
		}

		/** The pilot is going after a ship that's jumping out. */
		function chase(id: string, shipId: unknown): void {
			const system = pilots.get(id)?.system;
			const party = typeof shipId === 'string' && system && traffic.get(system)?.partyOf(shipId);
			if (party) chases.set(id, { ...party, until: Date.now() + CHASE_TIME });
		}

		/** Whether enough time has gone by since the last report of a kind. */
		function due(account: Account, kind: string, gap = REPORT_GAP.other): boolean {
			const now = Date.now();
			if (now - (account.reported.get(kind) ?? 0) < gap) return false;
			account.reported.set(kind, now);
			return true;
		}

		/**
		 * Boarding a ship without power may turn up something to do. Fights only happen in the pilot's
		 * own browser, so which ship it was and whether it had been fighting are taken on trust.
		 */
		function boarded(id: string, account: Account, update: Record<string, unknown>): void {
			const system = pilots.get(id)?.system;
			const { boarded: shipId, shipClass } = update;
			if (!system || typeof shipId !== 'string' || shipId.length > 64) return;
			if (!isShipClass(shipClass) || !due(account, 'boarding')) return;
			if (sandbox) return propose(id, account, shipId, sandbox.offerFrom(shipId));
			const { day } = account.save!;
			const hostile = update.hostile === true;
			propose(id, account, shipId, boardingOfferFor(shipId, shipClass, hostile, system, day));
		}

		/**
		 * A mission's ships have been dealt with, which the pilot's browser reports as it does fights.
		 * They can only have been where the pilot is.
		 */
		function shipsDone(id: string, account: Account, missionId: unknown): void {
			const save = account.save!;
			const mission = save.missions.find((mission) => mission.id === missionId);
			if (!mission?.ships || mission.shipsDone) return;
			if (mission.ships.system !== pilots.get(id)?.system?.id) return;
			const after = shipsDealt(mission);
			const news: MissionNews = {
				done: after.done ? [after.mission] : [],
				failed: [],
				notes: !after.done && mission.afterShips ? [mission.afterShips] : []
			};
			const missions = save.missions.flatMap((other) =>
				other !== mission ? [other] : after.done ? [] : [after.mission]
			);
			keep(id, account, settle({ ...save, missions }, news));
			tell(id, news);
		}

		/**
		 * A planet has been covered by the pilot's probes, which their browser reports as it does
		 * fights. The first survey of a planet pays, and missions that wanted it surveyed move on.
		 */
		function survey(id: string, account: Account, objectId: unknown): void {
			const save = account.save!;
			const pilot = pilots.get(id);
			const planet = pilot?.system?.objects.find((object) => object.id === objectId);
			if (!pilot || pilot.ship.landed || !canSurvey(planet)) return;
			if (isDissonant(pilot.system?.id)) return;
			if (!effectsOf(save.ship).probes || !due(account, 'survey', SURVEY_GAP)) return;
			const first = !save.surveys.includes(planet.id);
			const more = 1 + crewBonus(save.crew, save.ship.shipClass, 'surveys');
			const pay = first ? Math.round(surveyPay(planet) * more) : 0;
			const news: MissionNews = { done: [], failed: [], notes: [] };
			const missions = save.missions.flatMap((mission) => {
				if (mission.scan?.object !== planet.id || mission.scanDone) return [mission];
				const after = surveyed(mission);
				if (after.done) news.done.push(after.mission);
				else if (mission.arrived) news.notes.push(mission.arrived);
				return after.done ? [] : [after.mission];
			});
			keep(
				id,
				account,
				settle(
					{
						...save,
						missions,
						credits: save.credits + pay,
						surveys: first ? [...save.surveys, planet.id] : save.surveys,
						record: counted(save.record, { planetsSurveyed: first ? 1 : 0, surveyPay: pay })
					},
					news
				)
			);
			room.send(id, { type: 'surveyed', object: planet.id, pay });
			tell(id, news);
		}

		/**
		 * A pilot on a patrol has been through a ship's hold, which their browser reports. What was in
		 * it is worked out here.
		 */
		function searchedShip(id: string, account: Account, update: Record<string, unknown>): void {
			const save = account.save!;
			const pilot = pilots.get(id);
			const { patrol, searched: shipId, shipClass } = update;
			const mission = save.missions.find((mission) => mission.id === patrol);
			if (!pilot?.system || pilot.ship.landed || !mission?.patrol || mission.patrolDone) return;
			if (mission.patrol.system !== pilot.system.id || !effectsOf(save.ship).scanContraband) return;
			if (typeof shipId !== 'string' || shipId.length > 64 || !isShipClass(shipClass)) return;
			const trader = traffic.get(pilot.system)?.traders.find((trader) => trader.id === shipId);
			const given =
				typeof update.faction === 'string' && Object.hasOwn(FACTIONS, update.faction)
					? (update.faction as FactionId)
					: null;
			const faction = trader ? trader.faction : given;
			const ship = trader?.ship.shipClass ?? shipClass;
			if (!isSuspect(ship, faction) || mission.searched?.includes(shipId)) return;
			if (!due(account, 'search', SEARCH_GAP)) return;
			const found = contrabandFound(mission, shipId, ship, faction, factionOf(pilot.system));
			const after = shipSearched(mission, shipId, !!found);
			const news: MissionNews = {
				done: after.done ? [after.mission] : [],
				failed: [],
				notes: found && !after.done && mission.arrived ? [mission.arrived] : []
			};
			const missions = save.missions.flatMap((other) =>
				other !== mission ? [other] : after.done ? [] : [after.mission]
			);
			keep(id, account, settle({ ...save, missions }, news));
			tell(id, news);
		}

		/** A pilot has hooked a stranded ship to a tow line, or let go of it where they are. */
		function towing(id: string, account: Account, update: Record<string, unknown>): void {
			const save = account.save!;
			const { system, ship } = pilots.get(id) ?? {};
			const mission = save.missions.find((mission) => mission.id === update.tow);
			if (!system || !ship || ship.landed || !mission?.tow) return;
			const hook = update.hook === true;
			if (hook === !!mission.towed || (hook && mission.tow.system !== system.id)) return;
			const missions = save.missions.map((other) =>
				other === mission ? towedFrom(mission, system.id, hook) : other
			);
			keep(id, account, { ...save, missions });
		}

		/** Works out which hidden signals there are for a pilot in a system, and tells their game. */
		function sendSignals(id: string, account: Account, system: StarSystem): void {
			account.signals = hasFarHole(system)
				? adriftFor(account.save!, system)
				: signalsFor(account.save!, system, Date.now());
			room.send(id, { type: 'signals', system: system.id, signals: account.signals });
		}

		/** Looks again at what's adrift around a pilot on the far side, which depends on how far their story is. */
		function lookAgain(id: string, account: Account): void {
			const system = pilots.get(id)?.system;
			if (system && hasFarHole(system)) sendSignals(id, account, system);
		}

		/** A pilot has flown up to what a hidden signal came from. */
		function foundSignal(id: string, account: Account, found: unknown): void {
			const { system, ship } = pilots.get(id) ?? {};
			const signal = account.signals.find((one) => one.id === found);
			if (!system || !ship || ship.landed || ship.jumping || !signal) return;
			const reach = statsOf(account.save!.ship).length / 2 + SIGNALS.takes + SIGNAL_SLACK;
			if (Math.hypot(signal.x - ship.x, signal.y - ship.y) > reach) return;
			account.signals = account.signals.filter((one) => one !== signal);
			const { save, note } = withSignal(account.save!, signal, system);
			keep(id, account, save);
			room.send(id, { type: 'signals', system: system.id, signals: account.signals });
			if (note) tell(id, { done: [], failed: [], notes: [note] });
		}

		/** Hides a signal around a pilot's ship, for the Sandbox. */
		function hideSignal(id: string, account: Account, kind: SignalKind): void {
			const { system, ship } = pilots.get(id) ?? {};
			if (!system || !ship) return;
			const side = Math.random() * Math.PI * 2;
			const [x, y] = [ship.x + Math.cos(side) * 2500, ship.y + Math.sin(side) * 2500];
			const inside = Math.min(1, (systemRadius(system) - SIGNALS.inside) / Math.hypot(x, y));
			const signal = { id: `called:${Date.now()}`, kind, x: x * inside, y: y * inside };
			account.signals = [...account.signals, signal];
			room.send(id, { type: 'signals', system: system.id, signals: account.signals });
		}

		/** Shows a pilot's radar ping to everyone else in their system. */
		function ping(id: string, account: Account): void {
			const pilot = pilots.get(id);
			if (!pilot?.system || pilot.ship.landed) return;
			const stats = pingOf(account.save!.ship);
			const { crew, ship } = account.save!;
			const rest = stats.rest * (1 - crewBonus(crew, ship.shipClass, 'pings'));
			if (!due(account, 'ping', rest * 1000 * PING_SLACK)) return;
			room.sendAll(
				inSystem(pilot.system).flatMap(([other]) => (other === id ? [] : [other])),
				{ type: 'pinged', id, ping: stats }
			);
		}

		/** Shows a pilot's flag to everyone in their system, themselves included. */
		function raiseFlag(id: string, account: Account): void {
			const pilot = pilots.get(id);
			const { country } = account.save!;
			if (!country || !pilot?.system || pilot.ship.landed || pilot.ship.jumping) return;
			if (!due(account, 'flag', FLAG_GAP)) return;
			room.sendAll(
				inSystem(pilot.system).map(([other]) => other),
				{ type: 'flag', id, country }
			);
		}

		function fireConfetti(id: string, account: Account): void {
			const pilot = pilots.get(id);
			if (!account.save!.cosmetics.owned.includes('confetti-cannon')) return;
			if (!pilot?.system || pilot.ship.landed || pilot.ship.jumping) return;
			if (!due(account, 'confetti', CONFETTI_GAP)) return;
			room.sendAll(
				inSystem(pilot.system).map(([other]) => other),
				{ type: 'confetti', id }
			);
		}

		/** Tells everyone else in a pilot's system something. */
		function tellOthers(id: string, message: OrbitalVelocityServerMessage): void {
			const system = pilots.get(id)?.system;
			if (!system) return;
			room.sendAll(
				inSystem(system).flatMap(([other]) => (other === id ? [] : [other])),
				message
			);
		}

		function setAdrift(system: StarSystem, loads: LooseCrate[], by?: string): void {
			room.sendAll(
				inSystem(system).map(([id]) => id),
				{ type: 'crates', system: system.id, crates: adrift.add(system.id, loads, by) }
			);
		}

		/** Shows a pilot all the crates adrift in their system. */
		function sendCrates(id: string, system: StarSystem): void {
			room.send(id, {
				type: 'crates',
				system: system.id,
				crates: adrift.in(system.id).filter(({ finder }) => !finder || finder === id),
				all: true
			});
		}

		/**
		 * The first word of something happening to a ship. Everyone sees the same traders, so two pilots
		 * can say it of one. Other ships are only in the browser of the pilot who fights them.
		 */
		function isNews(what: string, ship: string): boolean {
			if (!isTrader(ship)) return true;
			const key = `${what}:${ship}`;
			if (reported.has(key)) return false;
			if (reported.size > MOST_REPORTED) reported.clear();
			reported.add(key);
			return true;
		}

		function empty(ship: string): void {
			if (!isTrader(ship)) return;
			if (emptied.size > MOST_REPORTED) emptied.clear();
			emptied.add(ship);
		}

		/**
		 * Shows everyone in the system a ship that breaks up, and the cargo one leaves. Fights only
		 * happen in the pilot's own browser, so which ship it was and where are taken on trust.
		 */
		function lost(id: string, update: Record<string, unknown>): void {
			const { system, ship: own } = pilots.get(id) ?? {};
			if (!system || !own || own.landed || own.jumping) return;
			if (update.type === 'breakup' && !('ship' in update)) {
				const save = accounts.get(id)?.save;
				dropHulk(id);
				if (save && !save.quest) {
					const { shipClass } = save.ship;
					const worth = ownWorth(shipClass, save.loss?.fee ?? costOfLoss(save, shipClass, rules()).fee);
					const { x, y, vx, vy, angle } = own;
					const name = save.ship.name ?? '';
					const lost = { x, y, vx, vy, angle, name, shipClass, faction: null };
					const hulk = leaveHulk(system, id, lost, worth);
					const ships = traffic.get(system);
					if (hulk && ships) salvagers.feast(system.id, hulk, id, ships);
				}
				return tellOthers(id, { type: 'fallen', id, back: false });
			}
			const ship = readLostShip(update, system);
			if (!ship) return;
			if (update.type === 'breakup') {
				if (!isNews('breakup', ship.ship)) return;
				tellOthers(id, { type: 'breakup', by: id, lost: ship });
				endElite(system, ship.ship);
				leaveHulk(system, ship.ship, ship);
				dropGear(system, ship);
				dropPicked(system, ship, true);
				traffic.get(system)?.lose(ship.ship);
				return;
			}
			if (!isNews('spill', ship.ship)) return;
			const handed = update.handed === true;
			if (handed) {
				empty(ship.ship);
				dropPicked(system, ship, false);
			}
			const { cargo } = bootyOf(ship.ship, ship.shipClass, ship.faction);
			const spill = handed
				? cargo && {
						good: cargo.good,
						crates: cratesOf(Math.min(cargo.tons, PLUNDER.mostSpilled))
					}
				: spillOf(ship.ship, ship.shipClass, ship.faction);
			if (!spill) return;
			const { length } = SHIPS[ship.shipClass].stats;
			const crates = scatter({ ...ship, length }, spill.good, spill.crates, !handed);
			const prize = elites.hasFelled(ship.ship);
			setAdrift(system, prize ? crates.map((crate) => ({ ...crate, prize })) : crates);
		}

		/** Leaves what a ship had picked up out of space adrift again. */
		function dropPicked(system: StarSystem, lost: LostShip, blast: boolean): void {
			const trader = traffic.get(system)?.traders.find(({ id }) => id === lost.ship);
			if (!trader?.picked) return;
			const { length } = SHIPS[lost.shipClass].stats;
			const picked = Object.entries(trader.picked) as [GoodId, number][];
			trader.picked = undefined;
			setAdrift(
				system,
				picked.flatMap(([good, tons]) => scatter({ ...lost, length }, good, cratesOf(tons), blast))
			);
		}

		/** Leaves the weapons of a ship that takes several adrift, for whoever gets to them first. */
		function dropGear(system: StarSystem, lost: LostShip): void {
			const trader = traffic.get(system)?.traders.find(({ id }) => id === lost.ship);
			const spares = trader ? elites.drops(trader) : [];
			if (!spares.length) return;
			const { length } = SHIPS[lost.shipClass].stats;
			const crates = scatter({ ...lost, length }, 'machinery', spares.map(spareMass), true);
			setAdrift(
				system,
				crates.map((crate, i) => ({ ...crate, spare: spares[i] }))
			);
		}

		/** Passes on where a pilot's tractor beam has pulled a crate. */
		function haul(id: string, update: Record<string, unknown>): void {
			const system = pilots.get(id)?.system;
			const to = system && readMotion(update, system);
			if (!system || !to || !adrift.pull(system.id, update.crate, to)) return;
			adrift.hold(system.id, update.crate);
			tellOthers(id, { type: 'crate', id: update.crate as string, to });
		}

		/** Shows the message beacons in a system to everyone there, or to one pilot. */
		function sendBeacons(system: string, only?: string): void {
			const here = [...pilots].flatMap(([id, pilot]) => (pilot.system?.id === system ? [id] : []));
			const message = { type: 'beacons', system, beacons: beacons.in(system) } as const;
			room.sendAll(only ? [only] : here, message);
		}

		/** Leaves a message beacon where the pilot is, or takes one away. */
		async function beacon(
			{ id, name, guest, rights }: GamePlayer,
			account: Account,
			update: Record<string, unknown>
		): Promise<void> {
			if ('remove' in update) {
				const system = await beacons.remove(update.remove, id, rights.includes('admin'));
				return system ? sendBeacons(system) : refuse(id, 'That beacon couldn’t be removed');
			}
			const { system, ship } = pilots.get(id) ?? {};
			const [x, y] = [finite(update.x), finite(update.y)];
			if (!system || !ship || ship.landed || ship.jumping || x === null || y === null) return;
			if (guest && !inSandbox) return refuse(id, 'Sign in to leave messages');
			if (isDissonant(system.id)) return refuse(id, 'The beacon won’t stay switched on here');
			const text = readBeaconText(update.leave);
			if (!text) return refuse(id, `Messages can be up to ${BEACONS.length} characters`);
			if (!due(account, 'beacon', BEACONS.gap))
				return refuse(id, 'You’ve only just left a message. Wait a few seconds');
			const hull = statsOf(account.save!.ship).length / 2;
			const spot = beaconSpot(ship, { x, y }, hull, systemRadius(system));
			const left = await beacons.leave(system.id, { id, name }, text, spot);
			if (typeof left === 'string') return refuse(id, left);
			for (const changed of left) sendBeacons(changed);
		}

		/** Has an anomaly happen near someone who's flying in a system, if anyone is. */
		function startAnomaly(system: StarSystem, id: AnomalyId): void {
			const here = inSystem(system);
			const flying = here.filter(
				([pilot, { ship }]) =>
					!ship.landed && !ship.jumping && (!sandbox || sandbox.isPerson(pilot))
			);
			if (!flying.length) return;
			const [pilot, { ship }] = flying[Math.floor(Math.random() * flying.length)];
			const kind = ANOMALIES[id];
			const seenBy = !kind.scheduled && kind.private ? [pilot] : here.map(([one]) => one);
			const anomaly = anomalyNear(Math.random, id, pilot, ship);
			if (anomaly) return room.sendAll(seenBy, { type: 'anomaly', anomaly });
			const visit = whaleBeside(Math.random, system.id, ship, Date.now());
			room.sendAll(seenBy, { type: 'whale', visit });
		}

		/** Very rarely starts an anomaly. Each system counts once, however many pilots are in it. */
		function rollAnomalies(): void {
			const now = Date.now();
			if (sandbox || now - rolledAt < ANOMALY_ROLL_MS) return;
			const dt = Math.min(MOST_STEP + 1, (now - rolledAt) / 1000);
			rolledAt = now;
			const flown = new Set(
				[...pilots.values()].flatMap(({ system, ship }) =>
					system && !ship.landed && !ship.jumping ? [system] : []
				)
			);
			for (const system of flown) {
				const id = rollAnomaly(Math.random, dt * anomaliesIn(system.id));
				if (id) startAnomaly(system, id);
			}
		}

		/** A mission's ships were lost in a way that ends it: one that was to be boarded blew up. */
		function shipsLost(id: string, account: Account, missionId: unknown): void {
			const save = account.save!;
			const mission = save.missions.find((mission) => mission.id === missionId);
			if (!mission?.ships || mission.shipsDone || mission.ships.goal !== 'board') return;
			const news = { done: [], failed: [mission], notes: [] };
			const missions = save.missions.filter((other) => other !== mission);
			keep(id, account, settle({ ...save, missions }, news));
			tell(id, news);
		}

		/**
		 * Changes which ship a pilot flies at the yard they're landed at, sells one they left there, or
		 * gives any of their ships a name.
		 * The ship they were flying stays at the yard.
		 */
		function hangar(id: string, account: Account, update: Record<string, unknown>): void {
			const save = account.save!;
			const pilot = pilots.get(id);
			const port = pilot && portOf(pilot);
			if (!pilot?.system || !port?.shipyard) return refuse(id, 'There’s no shipyard here');
			if (save.quest) return refuse(id, NOT_YOURS);
			const at = { system: pilot.system.id, port: port.id };
			if ('rename' in update) {
				const name = readShipName(update.name);
				if (update.rename !== 'flown') {
					const hangar = save.hangar.map((stored) =>
						stored.id === update.rename ? { ...stored, ship: renamed(stored.ship, name) } : stored
					);
					return keep(id, account, { ...save, hangar });
				}
				keep(id, account, { ...save, ship: renamed(save.ship, name) });
				room.send(id, { type: 'named', name });
				changed.add(pilot.system);
				return;
			}
			const here = (stored: unknown) =>
				save.hangar.find(
					(ship) => ship.id === stored && ship.system === at.system && ship.port === at.port
				);
			if ('sell' in update) {
				const sold = here(update.sell);
				if (!sold) return refuse(id, 'That ship isn’t at this yard');
				const unwanted = cantSell(sold.ship);
				if (unwanted) return refuse(id, unwanted);
				return keep(id, account, {
					...save,
					credits: save.credits + tradeInOf(sold.ship, save.deals),
					hangar: save.hangar.filter((ship) => ship !== sold)
				});
			}
			let next: PilotSave;
			if ('fly' in update) {
				const stored = here(update.fly);
				if (!stored) return refuse(id, 'That ship isn’t at this yard');
				const why = cantCarry(save, stored.ship);
				if (why) return refuse(id, why);
				const others = save.hangar.filter((ship) => ship !== stored);
				next = afterSwap(save, stored.ship, at, others);
			} else {
				const { keep: shipClass } = update;
				if (!isShipClass(shipClass) || SHIPS[shipClass].special) return;
				if (fleetFull(save))
					return refuse(id, `You can’t own more than ${FLEET.most} ships`);
				const discount = shipDiscountAt(port, save);
				const cost = lessDiscount(shipPrice(shipClass), discount);
				const why =
					cantBuyShip(port, SHIPS[shipClass], save.licenses, save.day) ??
					cantCarry(save, newShip(shipClass)) ??
					(canPay(save.credits, cost, rules())
						? null
						: `Costs ${formatCredits(cost)}, and you have ${formatCredits(save.credits)}`);
				if (why) return refuse(id, why);
				next = {
					...afterSwap(save, newShip(shipClass), at),
					credits: afterPaying(save.credits, cost),
					deals: dealsWithShip(save.deals, shipClass, discount),
					record: counted(save.record, { shipsBought: 1, shipSpend: cost })
				};
			}
			account.swaps++;
			keep(id, account, next);
			room.send(id, { type: 'yours', ship: next.ship, swap: account.swaps });
		}

		/** Buys, moves and sells equipment at the outfitter a pilot is landed at. */
		function spares(id: string, account: Account, update: Record<string, unknown>): void {
			const save = account.save!;
			const pilot = pilots.get(id);
			const port = pilot && portOf(pilot);
			if (!pilot?.system || !port?.outfitter) return refuse(id, 'There’s no outfitter here');
			const change = readSpareChange(update);
			if (!change) return;
			const next =
				change.do === 'buy'
					? buySpare(save, change.id, pilot.system.id, port, rules())
					: changeSpares(save, change, { system: pilot.system.id, port: port.id });
			if (typeof next === 'string') return refuse(id, next);
			const refitted = next.ship !== save.ship;
			if (refitted && save.quest) return refuse(id, NOT_YOURS);
			if (refitted) account.swaps++;
			keep(id, account, next);
			if (refitted) room.send(id, { type: 'yours', ship: next.ship, swap: account.swaps });
		}

		/** Whoever a mission set on the pilot has been destroyed, and won't be back. */
		function hunterDone(id: string, account: Account, missionId: unknown): void {
			const save = account.save!;
			if (!save.missions.some((mission) => mission.id === missionId && mission.hunter)) return;
			const missions = save.missions.map((mission) =>
				mission.id === missionId ? { ...mission, hunterDone: true } : mission
			);
			keep(id, account, { ...save, missions });
		}

		/** Whoever was sent after the ship the pilot kept has found them, and nobody else will be. */
		function grudgeMet(id: string, account: Account): void {
			const save = account.save!;
			if (save.grudge && isGrudgeDue(save))
				keep(id, account, { ...save, grudge: { ...save.grudge, met: true } });
		}

		function sandboxTraffic(now: number): Traffic {
			const { system } = sandbox!;
			const ships =
				traffic.get(system) ??
				new Traffic(system, now, (pilot) => elites.missing(pilot, system.id));
			traffic.set(system, ships);
			return ships;
		}

		/** Hector isn't flown here: each player's own game has her come to them. */
		function inviteToSandbox(pilot: string): void {
			if (pilot === HECTOR) return;
			const { system } = sandbox!;
			const now = Date.now();
			const ships = sandboxTraffic(now);
			const player = inSystem(system).find(([id]) => sandbox!.isPerson(id));
			elites.back(pilot);
			ships.invite(pilot, now, player?.[1].ship);
			changed.add(system);
		}

		/** Starts everyone in the Sandbox over when its mission does, and changes them when it says so. */
		function followSandbox({ restarted, steps }: SandboxNews): void {
			for (const step of steps) {
				if (step.do === 'anomaly') startAnomaly(sandbox!.system, step.what);
				else if (step.do === 'visit') inviteToSandbox(step.pilot);
				else if (step.do === 'class') {
					const now = Date.now();
					sandboxTraffic(now).show(step.what, now);
					changed.add(sandbox!.system);
				}
				else if (step.do === 'reset') {
					traffic.get(sandbox!.system)?.sendAway();
					changed.add(sandbox!.system);
				}
			}
			for (const [id, account] of accounts) {
				if (!account.save) continue;
				if (restarted) {
					if (account.save.quest) endQuest(id, account);
					account.taken.clear();
					account.offered.clear();
					dealings.forget(id);
					keepEscorts(id, account, { ...sandbox!.pilot, ship: account.save.ship });
				}
				for (const step of steps) {
					if (step.do === 'anomaly' || step.do === 'visit' || step.do === 'class') continue;
					if (step.do === 'reset') continue;
					if (step.do === 'signal') {
						hideSignal(id, account, step.what);
						continue;
					}
					if (step.do === 'event') {
						const [to] = isAllyEvent(step.what)
							? portsWithin(sandbox!.system, null, 0).concat(portsWithin(HOME_SYSTEM, null, 0))
							: [];
						const words = isEncounter(step.what)
							? encounterWords(Math.random, sandbox!.system, account.save)
							: step.what === 'clipper-choice'
								? choiceWords(account.save)
								: to && allyWords(Math.random, sandbox!.system, to);
						keep(id, account, withEvent(account.save, step.what, words));
						continue;
					}
					if (step.do === 'pilot') {
						account.save = { ...account.save, ...changedPilot(account.save, step) };
						expire(id, account, account.save);
						if (step.pilot.escorts) keepEscorts(id, account, account.save);
						continue;
					}
					for (let i = 0; i < step.count; i++) nextDay(id, account, account.save);
				}
				if (restarted) startTaken(id, account);
				const pilot = pilots.get(id);
				if (pilot) sendPort(id, account, pilot);
			}
		}

		async function open(player: GamePlayer, account: Account): Promise<void> {
			if (sandbox) {
				keepEscorts(player.id, account, sandbox.pilot);
				return startTaken(player.id, account);
			}
			let save = newPilot(startingShipOf(player.id));
			let removed: Spare[] = [];
			let refund = 0;
			let left = false;
			let inArena = false;
			let bounty: ReceivedLetter | null = null;
			try {
				if (!player.guest) {
					while (writing.has(player.id)) await writing.get(player.id);
					const saved = await claimGameSave(player.id, SLUG, account.claim);
					if (saved !== null) ({ save, removed, refund } = readPilot(saved));
					inArena = save.quest?.mission === null;
					({ save, left } = backInGame(save, Date.now()));
					account.keeps = true;
					account.unsavedSince = null;
					account.changed = left || removed.length > 0 || refund > 0;
					if (saved === null) await startPilot(player.id, account, save);
					else keepCopy(player.id, account);
					if (save.introduced) bounty = await claimBounties(player.id, account, save);
					if (bounty) save = { ...save, mail: [...save.mail, bounty] };
				}
			} catch (err) {
				console.error('[orbital-velocity] loading a pilot failed:', err);
			}
			if (account.trial) {
				save = newPilot(account.trial);
				account.keeps = account.changed = false;
				removed = [];
				refund = 0;
				bounty = null;
				left = false;
			}
			account.save = save;
			if (accounts.get(player.id) !== account) return;
			if (projects) {
				room.send(player.id, worldNews());
				room.send(player.id, projectNews());
			}
			sendLog(player.id, save);
			room.send(player.id, holdings(save));
			room.send(player.id, { type: 'escorts', escorts: save.escorts });
			if (removed.length)
				tell(player.id, { done: [], failed: [], notes: [], asides: [removedNote(removed)] });
			if (refund)
				tell(player.id, {
					done: [],
					failed: [],
					notes: [],
					asides: [
						`Only the Puffin can fish now, with gear that’s built in. Your fishing rigs are gone, and you got ${formatCredits(refund)} back for them`
					]
				});
			if (bounty)
				tell(player.id, { done: [], failed: [], notes: [], asides: [bountyNote(bounty)] });
			if (!left) return;
			// Not a count that a game which lost its connection may still be sending.
			account.swaps = Date.now();
			changeShips(
				player.id,
				account,
				`${inArena ? 'You left the game, so your bout in the arena is over.' : 'You left the game in a borrowed ship, so that mission is off.'} ${ownShipNote(save)}`
			);
		}

		/** A letter for a pilot's fixed reports, which count as paid once a save with it is written. */
		async function claimBounties(
			id: string,
			account: Account,
			save: PilotSave
		): Promise<ReceivedLetter | null> {
			try {
				const due = await unpaidReports(id, SLUG);
				account.owed = due.map((report) => report.id);
				if (due.length) account.changed = true;
				return bountyMail(save, due);
			} catch (err) {
				console.error('[orbital-velocity] reading bounties failed:', err);
				return null;
			}
		}

		function settleBounties(account: Account): void {
			const { owed } = account;
			if (!owed.length) return;
			account.owed = [];
			markPaid(owed).catch((err) => {
				account.owed = owed;
				console.error('[orbital-velocity] marking bounties as paid failed:', err);
			});
		}

		/** Tells a pilot whether the server can save them. Guests and trials have nothing to save. */
		async function sayReady({ id, guest }: GamePlayer, account: Account): Promise<void> {
			await account.opened;
			let saves = guest || !!account.trial || account.keeps;
			if (account.keeps)
				try {
					if (!(await touchGameSave(id, SLUG, account.claim))) return lostClaim(id, account);
				} catch (err) {
					saves = false;
					console.error('[orbital-velocity] saving isn’t working:', err);
				}
			if (accounts.get(id) === account) room.send(id, { type: 'ready', saves });
		}

		/** Puts an admin in a new pilot's place until they disconnect. Only before they've started to fly. */
		function startTrial(player: GamePlayer, account: Account, ship: unknown): void {
			if (!player.rights.includes('admin') || account.trial || pilots.has(player.id)) return;
			account.trial = isStartingShip(ship) ? ship : STARTING_SHIP;
			// Otherwise `open` sees to it, once it has read their own pilot.
			if (!account.save) return;
			account.keeps = account.changed = false;
			const save = newPilot(account.trial);
			account.save = save;
			sendLog(player.id, save);
			room.send(player.id, holdings(save));
			room.send(player.id, { type: 'escorts', escorts: save.escorts });
		}

		/** Marks a letter as read, at a post office, and pays out the money in it. */
		function readLetter(id: string, account: Account, letter: unknown): void {
			const save = account.save!;
			const pilot = pilots.get(id);
			const port = pilot && portOf(pilot);
			if (!port?.postOffice || isDerelict(port)) return refuse(id, 'There’s no post office here');
			const opened = save.mail.find((had) => had.id === letter && !had.read);
			if (!opened) return;
			const mail = save.mail.map((had) => (had === opened ? { ...had, read: true } : had));
			const credits = save.credits + (letterOf(opened).credits ?? 0);
			keep(id, account, { ...save, mail, credits });
		}

		/** Does what the pilot picked for the event that was waiting for them. */
		function answerEvent(id: string, account: Account, update: Record<string, unknown>): void {
			const save = account.save!;
			const after = answered(save, update.answer, update.choice);
			if (typeof after === 'string') return refuse(id, after);
			if (!after) return;
			if (save.quest && !after.quest) {
				keep(id, account, after);
				return changeShips(id, account, keptNote(save, after));
			}
			if (after.escorts !== save.escorts) return keepEscorts(id, account, after);
			keep(id, account, after);
			lookAgain(id, account);
		}

		/** Counts a shift at a prison colony, or lets the pilot out if they can leave that way. */
		function prison(id: string, account: Account, update: Record<string, unknown>): void {
			const save = account.save!;
			if (!save.sentence) return;
			if ('work' in update) {
				if (!isPrisonJob(update.work) || !save.sentence.jobs.includes(update.work)) return;
				const shift = PRISON_JOBS[update.work].seconds * 1000 * PRISON.slack;
				if (!due(account, 'prison', shift)) return refuse(id, 'That shift isn’t over yet');
				return keep(id, account, afterShift(save, update.work));
			}
			if (update.leave !== 'fine' && update.leave !== 'escape') return;
			const paying = update.leave === 'fine';
			const after = paying ? finePaid(save) : escaped(save);
			if (typeof after === 'string') return refuse(id, after);
			const ending = paying ? 'fine-paid' : PRISON_ESCAPES[save.sentence.escape].event;
			keep(id, account, withEvent(after, ending));
		}

		function gift(
			{ id, rights }: GamePlayer,
			account: Account,
			{ from, what }: Record<string, unknown>
		): void {
			if ((from !== 'admin' && from !== 'test') || !rights.includes(from)) return;
			const save = account.save!;
			const next =
				what === 'cards'
					? withHalfTheCards(save)
					: { ...save, credits: save.credits + GIFTS[from] };
			keep(id, account, next);
		}

		function resetStanding({ id, rights }: GamePlayer, account: Account): void {
			if (rights.includes('test'))
				keep(id, account, { ...account.save!, standing: STARTING_STANDING });
		}

		/** Ends a pilot's introduction, with the dockmaster's delivery aboard if they took it. */
		function introduced(id: string, account: Account, job: boolean): void {
			const save = account.save!;
			if (save.introduced) return;
			const missions = job ? [...save.missions, taken(FIRST_JOB, save.day)] : save.missions;
			keep(id, account, { ...save, missions, introduced: true });
			if (job)
				tell(id, { done: [], failed: [], notes: [`${cargoText(FIRST_JOB.cargo!)} is loaded.`] });
		}

		/** A new pilot's first save, which also marks their account as having played. */
		async function startPilot(id: string, account: Account, save: PilotSave): Promise<void> {
			if (!(await writeGameSave(id, SLUG, save, account.claim))) return lostClaim(id, account);
			await markOvPlayer(id);
		}

		/** Stops saving a pilot who has been opened on another server since, and drops them from this one. */
		function lostClaim(id: string, account: Account): void {
			account.keeps = account.changed = false;
			if (accounts.get(id) === account) room.replaced(id);
		}

		/** Keeps a copy of a pilot's save now and then. Saving goes on without one if that fails. */
		function keepCopy(id: string, account: Account): void {
			if (Date.now() - account.copiedAt < COPY_MS) return;
			account.copiedAt = Date.now();
			copyGameSave(id, SLUG).catch((err) =>
				console.error('[orbital-velocity] copying a save failed:', err)
			);
		}

		/** Gives a landed pilot's browser a copy of their save to keep. */
		function sendCopy(id: string, account: Account): void {
			const now = Date.now();
			const { save, sealedAt } = account;
			const name = room.players?.get(id)?.name;
			if (accounts.get(id) !== account || !name) return;
			if (!save?.landed || now - sealedAt < COPY_MS) return;
			const copy = sealPilot(id, name, save, now);
			if (!copy) return;
			account.sealedAt = now;
			room.send(id, { type: 'copy', at: now, copy });
		}

		function store(id: string, account: Account): void {
			if (!account.changed || !account.save || writing.has(id)) return;
			account.changed = false;
			account.savedAt = Date.now();
			account.unsavedSince ??= account.savedAt;
			const { quest } = account.save;
			if (quest) account.save = { ...account.save, quest: { ...quest, seenAt: account.savedAt } };
			const write = writeGameSave(id, SLUG, account.save, account.claim)
				.then((held) => {
					if (!held) return lostClaim(id, account);
					account.unsavedSince = null;
					settleBounties(account);
					keepCopy(id, account);
					sendCopy(id, account);
				})
				.catch((err) => {
					account.changed = account.keeps;
					console.error('[orbital-velocity] saving a pilot failed:', err);
				})
				.finally(() => writing.delete(id));
			writing.set(id, write);
		}

		/** Tells a pilot when saving them stops working, and when it's back. */
		function checkSaving(id: string, account: Account): void {
			const { unsavedSince, trial, keeps } = account;
			const late = unsavedSince !== null && Date.now() - unsavedSince >= SAVE_PATIENCE_MS;
			const saving = trial || !late ? 'works' : keeps ? 'stuck' : 'unread';
			if (saving === account.saving) return;
			account.saving = saving;
			room.send(id, { type: 'saving', saving });
		}

		/** Notes what's worth saving. In hyperspace that's still the system they left. */
		function remember(account: Account, { system, ship }: Pilot, own: SavedShip): void {
			const { save } = account;
			if (!save) return;
			const { landed } = ship;
			if (landed) own = withCraftLost(own, 0);
			const at = system?.id ?? save.system;
			if (own === save.ship && save.system === at && save.landed === landed) return;
			const lastPort =
				landed && !isDissonant(at) ? { system: at, port: landed } : save.lastPort;
			const mended = landed ? { loss: null, internals: 1 } : {};
			account.save = { ...save, ...mended, system: at, landed, lastPort, ship: own };
			account.changed = account.keeps;
		}

		/** The ship a player is flying, after any swap or refit that's allowed where they are. */
		function shipOf(
			account: Account,
			previous: Pilot | undefined,
			update: Record<string, unknown>
		): SavedShip {
			const saved = account.save!.ship;
			if (account.swaps && update.swap !== account.swaps) return saved;
			const { shipClass } = update;
			const swaps = previous ? canSwap(previous, account.tests) : account.tests || !account.keeps;
			const own =
				swaps &&
				isShipClass(shipClass) &&
				shipClass !== saved.shipClass &&
				(account.tests || !SHIPS[shipClass].special)
					? newShip(shipClass)
					: saved;
			const fit =
				update.fit && (previous ? canRefit(previous, account.tests) : inSandbox)
					? readFit(own.shipClass, update.fit)
					: null;
			const same = fit && JSON.stringify(fit) === JSON.stringify(readFit(own.shipClass, own));
			const refitted = fit && !same ? { ...own, ...fit } : own;
			const kept = refitted === own ? own : { ...refitted, rounds: keptRounds(own, refitted) };
			if (!kept.rounds) delete kept.rounds;
			const fitted = craftReported(spendRounds(kept, update.spent), update.craftLost);
			const { fuel } = update;
			if (typeof fuel !== 'number' || !Number.isFinite(fuel)) return fitted;
			const left = Math.round(Math.max(0, Math.min(fuelCapacityOf(fitted), fuel)));
			return left === fitted.fuel ? fitted : { ...fitted, fuel: left };
		}

		/**
		 * Charges for a change of ship or of what it's fitted with, and pays for what was sold. Where
		 * the port won't sell it, the pilot keeps the ship they had. Testers can ask for a change
		 * that isn't a purchase.
		 */
		function bought(
			id: string,
			account: Account,
			previous: Pilot | undefined,
			next: SavedShip,
			gratis: boolean
		): SavedShip {
			const save = account.save!;
			const old = save.ship;
			const fitOf = ({ shipClass, mounts, outfits, editions }: SavedShip) =>
				JSON.stringify([shipClass, mounts, outfits, editions ?? []]);
			if (fitOf(next) === fitOf(old)) return next;
			if (save.quest) {
				refuse(id, NOT_YOURS);
				room.send(id, { type: 'yours', ship: old });
				return old;
			}
			if (!previous) return next;
			if (gratis && account.tests) return next;
			const bill = billFor(save, next, portOf(previous));
			const refused =
				bill.refused ??
				(bill.cost > 0 && !canPay(save.credits, bill.cost, rules())
					? `Costs ${formatCredits(bill.cost)}, and you have ${formatCredits(save.credits)}`
					: null);
			if (refused) {
				refuse(id, refused);
				room.send(id, { type: 'yours', ship: old });
				return old;
			}
			if (!bill.cost && !bill.ship && bill.deals === save.deals) return next;
			const spent = Math.max(0, bill.cost);
			const at = portOf(previous)?.id;
			const { shipClass } = next;
			account.save = {
				...save,
				log: bill.ship
					? logged(save.log, { day: save.day, what: 'ship', at, ship: shipClass })
					: save.log,
				credits: afterPaying(save.credits, bill.cost),
				deals: bill.deals,
				record: counted(
					save.record,
					bill.ship ? { shipsBought: 1, shipSpend: spent } : { outfitSpend: spent }
				)
			};
			account.changed = account.keeps;
			if (bill.ship) sendLog(id, account.save, save.log);
			room.send(id, holdings(account.save));
			return next;
		}

		const handlers: GameRoomHandlers = {
			join(player) {
				const account: Account = {
					save: null,
					opened: Promise.resolve(),
					keeps: false,
					claim: randomUUID(),
					changed: false,
					savedAt: 0,
					unsavedSince: player.guest || inSandbox ? null : Date.now(),
					saving: 'works',
					copiedAt: 0,
					owed: [],
					sealedAt: 0,
					tests: inSandbox || player.rights.includes('test'),
					rights: player.rights,
					taken: new Set<string>(),
					offered: new Map<string, MissionOffer>(),
					met: [],
					reported: new Map<string, number>(),
					playedAt: Date.now(),
					clockedAt: Date.now(),
					trial: null,
					swaps: 0,
					signals: [],
					reconnected: false,
					spot: null,
					refuge: null
				};
				accounts.set(player.id, account);
				account.opened = open(player, account);
				sandbox?.show(player.id);
			},
			connection(player) {
				const pilot = pilots.get(player.id);
				const account = accounts.get(player.id);
				if (!player.connected) return;
				sandbox?.show(player.id);
				// A game that has just connected starts from the save, with no change of ship to hear of.
				if (account) Object.assign(account, { swaps: 0, reconnected: true, saving: 'works' });
				if (projects) {
					room.send(player.id, worldNews());
					room.send(player.id, projectNews());
				}
				room.send(player.id, eliteNews());
				if (pilot?.system) {
					const { system } = pilot;
					const ships = shipsIn(system);
					room.send(player.id, {
						type: 'ships',
						system: system.id,
						now: Date.now(),
						roster: 0,
						ships
					});
					rosters.delete(system);
					changed.add(system);
				}
				if (pilot?.system) sendBeacons(pilot.system.id, player.id);
				if (pilot?.system) sendCrates(player.id, pilot.system);
				if (pilot?.system)
					room.send(player.id, {
						type: 'hulks',
						system: pilot.system.id,
						hulks: hulks.in(pilot.system.id),
						all: true
					});
				if (account?.save) sendLog(player.id, account.save);
				if (account?.save) room.send(player.id, holdings(account.save));
				if (account?.save) room.send(player.id, { type: 'escorts', escorts: account.save.escorts });
				if (account?.save && pilot?.system) sendSignals(player.id, account, pilot.system);
				if (account && pilot) sendPort(player.id, account, pilot);
				if (account && pilot) sendHires(player.id, account, pilot);
			},
			leave(player) {
				const system = pilots.get(player.id)?.system;
				if (system) changed.add(system);
				dropHulk(player.id);
				pilots.delete(player.id);
				chases.delete(player.id);
				fights.left(player.id);
				const account = accounts.get(player.id);
				accounts.delete(player.id);
				dealings.forget(player.id);
				crews.forget(player.id);
				tables.dropped(player.id);
				pucks.dropped(player.id);
				if (!account) return;
				if (account.save) account.save = arena.dropped(player.id, account.save);
				if (account.save?.quest) account.changed = account.keeps;
				const last = writing.get(player.id);
				if (last) void last.then(() => store(player.id, account));
				else store(player.id, account);
			},
			message(player, data) {
				const account = accounts.get(player.id);
				if (!account || !data || typeof data !== 'object') return;
				const update = data as Record<string, unknown>;
				if (update.type === 'trial') return startTrial(player, account, update.ship);
				if (update.type === 'check') return void sayReady(player, account);
				if (update.type === 'spot') {
					account.spot = readSpot(update.spot);
					if (!isInBar(account.spot)) pucks.left(player.id);
					return;
				}
				if (!account.save) return;
				if (update.type === 'introduced')
					return introduced(player.id, account, update.job === true);
				if (update.type === 'helmet') {
					const helmet = readHelmet(update.helmet);
					if (helmet && mayWear(helmet.id, account.save.helmets))
						keep(player.id, account, { ...account.save, helmet });
					return;
				}
				if (update.type === 'title') {
					const title = readTitle(update.title);
					if (title ? !isDone(DEEDS[title], account.save) : update.title !== null) return;
					keep(player.id, account, { ...account.save, title });
					const system = pilots.get(player.id)?.system;
					if (system) changed.add(system);
					return;
				}
				if (update.type === 'country') {
					const country = readCountry(update.country);
					if (country || update.country === null)
						keep(player.id, account, { ...account.save, country });
					return;
				}
				if (update.type === 'flag') return raiseFlag(player.id, account);
				if (update.type === 'confetti') return fireConfetti(player.id, account);
				if (update.type === 'who') return room.send(player.id, online());
				if (update.type === 'event') return answerEvent(player.id, account, update);
				if (update.type === 'prison') return prison(player.id, account, update);
				if (isHeld(account.save)) {
					if (update.type !== 'ship') return refuse(player.id, 'Not while you’re locked up');
					if ((update.landed ?? null) !== account.save.landed) return;
				}
				if (update.type === 'arena') return arena.handle(player.id, update);
				if (arena.fighting(player.id)) return;
				if (update.type === 'market') {
					const pilot = pilots.get(player.id);
					return pilot && sendPort(player.id, account, pilot);
				}
				if (update.type === 'trade') return trade(player.id, account, update.good, update.tons);
				if (update.type === 'rearm') return rearm(player.id, account, update.ammo);
				if (update.type === 'refuel') {
					const pilot = pilots.get(player.id);
					const port = pilot && portOf(pilot);
					if (!port) return refuse(player.id, 'You need to be landed to buy fuel');
					if (!sellsFuel(port)) return refuse(player.id, 'There’s no fuel for sale here');
					return refuel(player.id, account);
				}
				if (update.type === 'escort') return escort(player.id, account, update);
				if (update.type === 'crew') return crews.handle(player.id, update);
				if (update.type === 'puck') {
					if ('soloWin' in update) {
						const { soloWin } = update;
						const save = account.save;
						if (
							account.spot === 'puck' &&
							pilots.get(player.id)?.ship.landed &&
							isPuckWin(soloWin) &&
							!save.puckWins.includes(soloWin)
						)
							keep(player.id, account, { ...save, puckWins: [...save.puckWins, soloWin] });
						return;
					}
					return pucks.handle(player.id, update);
				}
				if (update.type === 'cards') return tables.handle(player.id, update);
				if (update.type === 'mail') return readLetter(player.id, account, update.read);
				if (update.type === 'gift') return gift(player, account, update);
				if (update.type === 'reset-standing') return resetStanding(player, account);
				if (update.type === 'survey') return survey(player.id, account, update.object);
				if (update.type === 'ping') return ping(player.id, account);
				if (update.type === 'signal') return foundSignal(player.id, account, update.found);
				if (update.type === 'beacon') return void beacon(player, account, update);
				if (update.type === 'hangar') return hangar(player.id, account, update);
				if (update.type === 'spares') return spares(player.id, account, update);
				if (update.type === 'record')
					return report(
						player.id,
						account,
						update.event,
						update.faction,
						update.shipClass,
						update.report,
						update
					);
				if (update.type === 'breakup' || update.type === 'spill') return lost(player.id, update);
				if (update.type === 'haul') return haul(player.id, update);
				if (update.type === 'salvage') return salvage(player.id, account, update);
				if (update.type === 'chase') return chase(player.id, update.ship);
				if (update.type === 'sweep') {
					const system = pilots.get(player.id)?.system;
					if (!inSandbox || !system) return;
					adrift.clear(system.id);
					hulks.clear(system.id);
					salvagers.forget(system.id);
					for (const [id] of inSystem(system)) {
						sendCrates(id, system);
						room.send(id, { type: 'hulks', system: system.id, hulks: [], all: true });
					}
					return;
				}
				if (update.type === 'respawned') {
					salvagers.feastOver(player.id);
					tellOthers(player.id, { type: 'fallen', id: player.id, back: true });
					const { save } = account;
					account.refuge = save.loss && refugeFor(save, update.at);
					account.save = { ...save, loss: null };
					return save.quest ? endQuest(player.id, account) : keep(player.id, account, account.save);
				}
				if (isDealing(update.type)) return dealings.handle(player.id, update);
				if (update.type === 'mission') {
					const { id } = player;
					if ('accept' in update) return takeMission(id, account, update.accept);
					if ('test' in update)
						return void testMission(id, account, update.test).catch((err) =>
							console.error('[orbital-velocity] starting a tester’s mission failed:', err)
						);
					if ('refuse' in update) return turnDown(id, account, update.refuse);
					if ('hail' in update) return hailed(id, account, update.hail);
					if ('calling' in update) return calling(id, update.calling);
					if ('boarded' in update) return boarded(id, account, update);
					if ('ships' in update)
						return update.lost === true
							? shipsLost(id, account, update.ships)
							: shipsDone(id, account, update.ships);
					if ('searched' in update) return searchedShip(id, account, update);
					if ('tow' in update) return towing(id, account, update);
					if ('hunter' in update) return hunterDone(id, account, update.hunter);
					if ('grudge' in update) return grudgeMet(id, account);
					if ('blown' in update) return blown(id, account);
					if ('fought' in update) {
						fought(id, account);
						return annoyed(id, account, 'fight');
					}
					if ('bumped' in update) return annoyed(id, account, 'hull');
					if ('sight' in update) return sighted(id, account, update.sight);
					return abandon(id, account, update.abandon);
				}
				const system = findSystem(update.system);
				if (!system && update.system !== null) return;
				const previous = pilots.get(player.id);
				const returned =
					update.returned === true &&
					!!system &&
					[account.save.lastPort.system, account.refuge].includes(system.id);
				if (
					previous &&
					!returned &&
					!account.reconnected &&
					!canMove(previous, system, account.tests, account.save)
				) {
					if (due(account, 'astray', ASTRAY_GAP)) room.send(player.id, { type: 'astray' });
					return;
				}
				account.reconnected = false;
				if (returned) account.refuge = null;
				const own = bought(
					player.id,
					account,
					previous,
					shipOf(account, previous, update),
					update.gratis === true
				);
				const ship = readShip(update, system, previous?.ship, own, account.save, !!sandbox);
				if (!ship) return;

				if (previous?.system) changed.add(previous.system);
				if (system) changed.add(system);
				const from = system ?? previous?.from ?? null;
				const busy = Array.isArray(update.busy) ? update.busy.slice(0, MOST_BUSY) : undefined;
				const brawl = Array.isArray(update.brawl)
					? update.brawl.slice(0, MOST_BRAWLING).flatMap((one) => {
							const [x, y] = Array.isArray(one) ? one.map(finite) : [];
							return typeof x === 'number' && typeof y === 'number' ? [{ x, y }] : [];
						})
					: undefined;
				const pilot: Pilot = { ship, at: Date.now(), system, from, busy, brawl };
				pilots.set(player.id, pilot);
				if (system !== (previous?.system ?? null))
					moveHulks(player.id, previous?.system ?? null, system, ship);
				if (system !== previous?.system) fights.left(player.id);
				const fight = system && readFight(update.fight);
				if (fight) {
					fights.heard(player.id, system.id, fight);
					followElites(player.id, system, fight);
				}
				if (system && system !== previous?.system) {
					sendBeacons(system.id, player.id);
					sendCrates(player.id, system);
				}
				if (system && (system !== previous?.system || (previous.ship.landed && !ship.landed)))
					sendSignals(player.id, account, system);
				if (!previous) tables.back(player.id);
				else if (previous.ship.landed && ship.landed !== previous.ship.landed)
					tables.left(player.id);
				remember(account, pilot, own);
				// A jump takes a day, which may be one more than a mission had.
				if (system && previous && !previous.system && previous.from && previous.from !== system) {
					const { escorts, left } = afterJump(account.save.escorts);
					const changed = escorts !== account.save.escorts;
					const after = withoutRoom(account.save, escorts);
					nextDay(player.id, account, {
						...after.save,
						record: counted(account.save.record, { jumps: 1 })
					});
					const spilled = spill(player.id, after.spilled);
					const met = isUncharted(system.id)
						? null
						: !sandbox && Math.random() < ALLIES.chance
							? allyEvent(Math.random, system, account.save)
							: !sandbox && Math.random() < ENCOUNTER.chance
								? encounterIn(Math.random, system, account.save, account.met)
								: null;
					if (met) {
						if (isEncounter(met.id))
							account.met = [met.id, ...account.met].slice(0, ENCOUNTER.remembered);
						keep(player.id, account, withEvent(account.save, met.id, met.words));
					}
					if (changed)
						room.send(player.id, {
							type: 'escorts',
							escorts,
							...(left.length ? { left: left.map(({ name }) => name) } : {}),
							...(spilled ? { spilled } : {})
						});
				}
				if (system) {
					const after = withDissonance(account.save, system.id);
					if (after !== account.save) keep(player.id, account, after);
				}
				if (ship.landed && (ship.landed !== previous?.ship.landed || system !== previous.system))
					arrive(player.id, account, pilot, !!previous && !previous.ship.landed);
				if (update.autoFuel === true && previous && !previous.ship.landed !== !ship.landed) {
					const port = portOf(ship.landed ? pilot : previous);
					if (port && system?.objects.includes(port) && sellsFuel(port)) refuel(player.id, account);
				}
				if (update.autoAmmo === true && previous && !previous.ship.landed) {
					const port = portOf(pilot);
					if (port && sellsAmmo(port)) rearm(player.id, account, null, true);
				}
			},
			tick() {
				moveTraffic();
				collectCrates();
				stepHulks();
				rollAnomalies();
				fights.step();
				tables.step(Date.now());
				pucks.tick(Date.now());
				elites.step();
				for (const system of changed) sendShips(system);
				changed.clear();
				flown.clear();
				for (const [id, account] of accounts) {
					runClocks(id, account);
					const played = Date.now() - account.playedAt;
					if (account.save && played >= MINUTE && pilots.has(id)) {
						account.playedAt += MINUTE;
						const { save } = account;
						const next = { ...save, record: counted(save.record, { minutesPlayed: 1 }) };
						account.save = withLog(save, withDeeds(save, next));
						account.changed = account.keeps;
						if (account.save.log !== save.log) sendLog(id, account.save, save.log);
						if (account.save !== next) room.send(id, holdings(account.save));
					}
					if (Date.now() - account.savedAt > SAVE_MS) store(id, account);
					checkSaving(id, account);
				}
				const now = Date.now();
				if (projects) tellEvents(now);
				if (now - marketSavedAt > MARKET_SAVE_MS) {
					marketSavedAt = now;
					void markets.retry();
					void markets.save();
					if (projects) retryWorld();
					void projects?.sync();
					void beacons.retry();
				}
				if (boardTime(now) !== board) {
					board = boardTime(now);
					for (const [id, pilot] of pilots) {
						const account = accounts.get(id);
						if (account) sendPort(id, account, pilot);
					}
				}
				if (crowdTime(now) !== crowd) {
					crowd = crowdTime(now);
					for (const [id, pilot] of pilots) {
						const account = accounts.get(id);
						if (account) sendHires(id, account, pilot);
					}
				}
			},
			dispose() {
				sandbox?.stop();
				sandboxes.delete(testing);
				games.delete(playing);
				rooms.delete(controls);
				stopWorld?.();
			}
		};
		return sandbox ? sandbox.enclose(handlers) : handlers;
	}
} satisfies GameDefinition<OrbitalVelocityServerMessage>;

/** The same game for the dev-only Sandbox, in a room of its own, as is each session of it. */
export const orbitalVelocitySandbox = (
	session: string | null
): GameDefinition<OrbitalVelocityServerMessage> => ({
	...orbitalVelocity,
	slug: sandboxGame(session),
	createRoom: (room) => orbitalVelocity.createRoom(room, true, session)
});
