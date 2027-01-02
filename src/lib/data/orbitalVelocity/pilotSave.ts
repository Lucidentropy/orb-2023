import { isPuckWin } from '$lib/orbitalVelocity/puckTable';
import type {
	FactionId,
	GoodId,
	LentShip,
	Mission,
	MissionCargo,
	MissionHunter,
	MissionKind,
	MissionPlace,
	MissionPatrol,
	MissionRescue,
	MissionSearch,
	MissionShips,
	MissionSource,
	MissionTour,
	PilotRecord,
	PilotSave,
	QuestFlight,
	RecordId,
	SavedShip,
	ShipClassId,
	ShipStats,
	Spare,
	StoredShip,
	TourComplaint
} from '$lib/types/orbitalVelocity';
import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import { NEW_CARDS, readCards } from './arcadian';
import { NEW_CREW, readCrew } from './crew';
import { FLEET, readShipName, withStored } from './hangar';
import { readRounds } from './ammo';
import { readArtifacts } from './artifacts';
import { CAREERS } from './careers';
import { readLog } from './captainsLog';
import { NO_COSMETICS, readCosmetics } from './cosmetics';
import { readCountry } from './flags';
import { readPaid } from './deals';
import { readCraftLost, withCraftLost } from './craftLost';
import { withoutRetired } from './retiredGear';
import { readDeeds } from './deeds';
import { isDissonant } from './dissonant';
import { NOTHING_FOUND, readDissonant } from './dissonantSave';
import { HELMETS, readEarned, readHelmet } from './helmets';
import { readEscorts, readMissionEscorts, readTow } from './hiredEscorts';
import { FACTIONS, STARTING_STANDING } from './factions';
import { GOOD_IDS, GOODS, isGood, MARKET } from './goods';
import { RECORD_IDS, STANDING_LIMIT } from './record';
import { isTrait } from './cargoTraits';
import { isObject } from './lookTuning';
import { isLetter, readMail } from './mail';
import { MISSION_KINDS, stillThere } from './missions';
import { isMissionSquad } from './missionShips';
import { isStoryStep } from './missionStories';
import { isProject } from './projects';
import { SIZE_CLASSES } from './sizeClasses';
import { effectsOf, fuelCapacityOf, readFit, salvageFit, stockFit } from './outfits';
import { isLicense } from './prices';
import { readTalk } from './barLife';
import { readLanguages } from './languages';
import { readGrudge, STORY_MARKS } from './lentClipper';
import { readNotes } from './notes';
import { readInternals, readShipLoss } from './shipLoss';
import { readSentence } from './prison';
import { readEvents, readMissionEvents } from './storyEvents';
import { readSpares, readStorage, storeRemoved } from './spares';
import { flownStats, savedShipClass, SHIPS, STARTING_SHIP, STARTING_SHIPS } from './ships';
import { COMPLAINTS } from './tours';
import { portNamed } from './tribute';
import { readSignals } from './signals';
import { stampsAt } from './stamps';
import { surveyedPlanet } from './survey';
import { findSystem, STARTING_SYSTEM } from './systems';
import { readTitle } from './titles';

/** A ship straight from the shipyard. */
export function newShip(shipClass: ShipClassId): SavedShip {
	return { shipClass, stats: {}, ...stockFit(shipClass) };
}

/** Where new pilots start, which stands in for a port that has left the game. */
const HOME_PORT = { system: STARTING_SYSTEM.id, port: 'orb-station' };

export const NEW_PILOT: PilotSave = {
	puckWins: [],
	system: STARTING_SYSTEM.id,
	landed: 'orb-station',
	lastPort: HOME_PORT,
	loss: null,
	internals: 1,
	ship: { ...newShip(STARTING_SHIP), outfits: ['area-map'] },
	quest: null,
	credits: MARKET.startingCredits,
	cargo: {},
	ages: {},
	fish: 0,
	missions: [],
	standing: STARTING_STANDING,
	record: {},
	day: 1,
	bits: [],
	escorts: [],
	surveys: [],
	artifacts: [],
	stamps: Object.fromEntries(stampsAt(STARTING_SYSTEM.id, null).map((id) => [id, 1])),
	goldStamps: Object.fromEntries(stampsAt(STARTING_SYSTEM.id, null).map((id) => [id, 1])),
	signals: [],
	licenses: [],
	dominated: [],
	hangar: [],
	spares: [],
	storage: [],
	deals: {},
	languages: {},
	notes: [],
	talk: [],
	rounds: [],
	helmet: null,
	helmets: [],
	title: null,
	cosmetics: NO_COSMETICS,
	deeds: [],
	runs: {},
	visited: [STARTING_SYSTEM.id],
	dissonant: NOTHING_FOUND,
	country: null,
	crew: NEW_CREW,
	cards: NEW_CARDS,
	mail: [],
	log: [{ day: 1, what: 'start', at: HOME_PORT.port, ship: STARTING_SHIP }],
	events: [],
	sentence: null,
	introduced: false,
	grudge: null
};

/** The ship a player starts in. It goes by their ID, so the page and the game server agree on it. */
export const startingShipOf = (id: string): ShipClassId =>
	STARTING_SHIPS[Math.floor(seededRandom(hashText(id))() * STARTING_SHIPS.length)];

export const newPilot = (ship: ShipClassId): PilotSave => ({
	...NEW_PILOT,
	ship: { ...newShip(ship), outfits: NEW_PILOT.ship.outfits },
	log: NEW_PILOT.log.map((entry) => ({ ...entry, ship }))
});

/** Reads a saved pilot. Anything missing, or no longer in the game, goes back to how pilots start. */
export const readPilotSave = (value: unknown): PilotSave => readPilot(value).save;

/** The same, with the equipment that no longer fits their ships and went into storage, and what they got back for any that left the game. */
export function readPilot(saved: unknown): { save: PilotSave; removed: Spare[]; refund: number } {
	if (!isObject(saved)) return { save: NEW_PILOT, removed: [], refund: 0 };
	const { value, refund } = withoutRetired(saved);
	const removed: Spare[] = [];
	const system = findSystem(value.system) ?? STARTING_SYSTEM;
	const port = system.objects.find(({ id, landable }) => landable && id === value.landed);
	const { credits } = value;
	const helmet = readHelmet(value.helmet);
	const quest = readQuest(value.quest, removed);
	const day = typeof value.day === 'number' && value.day >= 1 ? Math.floor(value.day) : 1;
	const save = readDeeds(value, {
		system: system.id,
		landed: port?.id ?? null,
		lastPort:
			port && !isDissonant(system.id)
				? { system: system.id, port: port.id }
				: readLastPort(value.lastPort),
		loss: port ? null : readShipLoss(value.loss),
		internals: port ? 1 : readInternals(value.internals),
		// What no longer fits a quest ship was never the pilot's.
		ship: readShip(value.ship, quest ? [] : removed),
		quest,
		credits:
			typeof credits === 'number' && Number.isFinite(credits)
				? Math.max(0, Math.round(credits))
				: NEW_PILOT.credits,
		cargo: readCargo(value.cargo),
		ages: readAges(value.ages),
		fish: wholeTons(value.fish),
		missions: Array.isArray(value.missions) ? value.missions.flatMap(readMission) : [],
		standing: readStanding(value.standing),
		record: readRecord(value.record),
		day,
		bits: Array.isArray(value.bits) ? [...new Set(value.bits.filter(isStoryBit))] : [],
		escorts: readEscorts(value.escorts),
		surveys: Array.isArray(value.surveys)
			? [...new Set(value.surveys.filter((id): id is string => !!surveyedPlanet(id)))]
			: [],
		artifacts: readArtifacts(value.artifacts),
		stamps: {},
		goldStamps: {},
		signals: readSignals(value.signals),
		licenses: Array.isArray(value.licenses) ? [...new Set(value.licenses.filter(isLicense))] : [],
		dominated: Array.isArray(value.dominated)
			? [
					...new Set(
						value.dominated.filter((id): id is string => portNamed(id)?.kind === 'station')
					)
				]
			: [],
		hangar: readHangar(value.hangar, removed),
		spares: readSpares(value.spares),
		storage: readStorage(value.storage, HOME_PORT),
		deals: {},
		languages: readLanguages(value.languages),
		notes: readNotes(value.notes),
		talk: readTalk(value.talk),
		rounds: readTalk(value.rounds),
		puckWins: Array.isArray(value.puckWins) ? [...new Set(value.puckWins.filter(isPuckWin))] : [],
		helmet: helmet && !HELMETS[helmet.id].reserved ? helmet : null,
		helmets: readEarned(value.helmets),
		title: readTitle(value.title),
		cosmetics: readCosmetics(value.cosmetics),
		deeds: [],
		runs: {},
		visited: [],
		dissonant: readDissonant(value.dissonant),
		country: readCountry(value.country),
		crew: readCrew(value.crew),
		cards: readCards(value.cards),
		mail: readMail(value.mail),
		log: readLog(value.log, day, port?.id ?? null),
		events: readEvents(value.events),
		sentence: readSentence(value.sentence),
		// Pilots saved before there was an introduction don't need one.
		introduced: value.introduced !== false,
		grudge: readGrudge(value.grudge)
	});
	const stored = storeRemoved(save, removed, HOME_PORT);
	const deals = readPaid(value.deals, stored);
	return { save: { ...stored, credits: stored.credits + refund, deals }, removed, refund };
}

const isStoryBit = (value: unknown): value is string =>
	isStoryStep(value) || STORY_MARKS.includes(value as string);

function readLastPort(value: unknown): PilotSave['lastPort'] {
	const system = isObject(value) ? findSystem(value.system) : null;
	const port = system?.objects.find(
		({ id, landable }) => landable && isObject(value) && id === value.port
	);
	return system && port && !isDissonant(system.id)
		? { system: system.id, port: port.id }
		: HOME_PORT;
}

function readStanding(value: unknown): PilotSave['standing'] {
	const standing: PilotSave['standing'] = {};
	if (!isObject(value)) return standing;
	for (const id of Object.keys(FACTIONS) as FactionId[]) {
		const level = value[id];
		if (typeof level === 'number' && Number.isFinite(level) && level)
			standing[id] = Math.max(-STANDING_LIMIT, Math.min(STANDING_LIMIT, level));
	}
	return standing;
}

function readRecord(value: unknown): PilotRecord {
	const record: PilotRecord = {};
	if (!isObject(value)) return record;
	for (const id of [...RECORD_IDS, 'killPoints'] as RecordId[]) {
		const count = value[id];
		if (typeof count === 'number' && Number.isFinite(count) && count > 0)
			record[id] = Math.round(count);
	}
	return record;
}

const wholeTons = (value: unknown) =>
	typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : 0;

function readCargo(value: unknown): PilotSave['cargo'] {
	const cargo: PilotSave['cargo'] = {};
	if (!isObject(value)) return cargo;
	for (const id of GOOD_IDS) {
		const tons = wholeTons(value[id]);
		if (tons) cargo[id] = tons;
	}
	return cargo;
}

function readAges(value: unknown): PilotSave['ages'] {
	const ages: PilotSave['ages'] = {};
	if (!isObject(value)) return ages;
	for (const id of GOOD_IDS) {
		const days = value[id];
		if (GOODS[id].turns && typeof days === 'number' && Number.isFinite(days) && days > 0)
			ages[id] = days;
	}
	return ages;
}

const text = (value: unknown) => (typeof value === 'string' ? value : null);
const number = (value: unknown) =>
	typeof value === 'number' && Number.isFinite(value) ? value : null;

const readPlace = (value: unknown): MissionPlace | null =>
	isObject(value) && typeof value.system === 'string' && typeof value.port === 'string'
		? { system: value.system, port: value.port }
		: null;

/** Passengers saved while they still took up the hold have a `count` too, so they read the same. */
function readLoad(value: unknown): MissionCargo | null {
	if (!isObject(value)) return null;
	const [tons, count, name] = [wholeTons(value.tons), wholeTons(value.count), text(value.name)];
	const pickup = value.pickup === 'travel' || value.pickup === 'ship' ? value.pickup : 'start';
	if (!name) return null;
	if (value.kind === 'passengers')
		return count ? { kind: 'passengers', name, count, pickup } : null;
	if (!tons) return null;
	return {
		kind: 'goods',
		name,
		tons,
		pickup,
		...(isGood(value.good) ? { good: value.good } : {}),
		...(isTrait(value.trait) ? { trait: value.trait, start: wholeTons(value.start) || tons } : {})
	};
}

/** The ships a mission brings in, or whoever it sets on the pilot. */
function readSquad(value: unknown): MissionHunter | null {
	if (!isObject(value) || !isMissionSquad(value.squad)) return null;
	const name = text(value.name);
	return name
		? { squad: value.squad, name, ...(value.returns === true ? { returns: true } : {}) }
		: null;
}

function readShips(value: unknown): MissionShips | null {
	const led = readSquad(value);
	if (!led || !isObject(value) || typeof value.system !== 'string') return null;
	const { squad, name } = led;
	return { squad, name, system: value.system, goal: value.goal === 'board' ? 'board' : 'destroy' };
}

const readScan = (value: unknown): Mission['scan'] =>
	isObject(value) && typeof value.system === 'string' && typeof value.object === 'string'
		? { system: value.system, object: value.object }
		: null;

function readPatrol(value: unknown): MissionPatrol | null {
	if (!isObject(value) || typeof value.system !== 'string') return null;
	const searches = wholeTons(value.searches);
	return searches ? { system: value.system, searches } : null;
}

function readSearch(value: unknown): MissionSearch | null {
	if (!isObject(value) || typeof value.who !== 'string' || !Array.isArray(value.trail)) return null;
	const trail = value.trail.flatMap((stop) => {
		const place = readPlace(stop);
		return place && typeof stop.clue === 'string' ? [{ ...place, clue: stop.clue }] : [];
	});
	return trail.length ? { who: value.who, trail } : null;
}

function readTour(value: unknown): MissionTour | null {
	if (!isObject(value) || !Array.isArray(value.stops)) return null;
	const stops = value.stops.flatMap((stop) => readScan(stop) ?? []);
	const days = wholeTons(value.days);
	return stops.length && days ? { stops, tip: wholeTons(value.tip), days } : null;
}

function readRescue(value: unknown): MissionRescue | null {
	const hole = readScan(value);
	const who = isObject(value) && text(value.who);
	return hole && who ? { who, ...hole } : null;
}

function readFavor(value: unknown): Mission['favor'] {
	if (!isObject(value) || typeof value.faction !== 'string') return null;
	const amount = number(value.amount);
	return Object.hasOwn(FACTIONS, value.faction) && amount
		? { faction: value.faction as FactionId, amount }
		: null;
}

const COMPLAINT_IDS = Object.keys(COMPLAINTS) as TourComplaint[];
const SOURCES: MissionSource[] = ['board', 'bar', 'ship', 'boarding', 'capture'];

/**
 * A mission is kept as it was taken, as long as everywhere it goes is still in the game. Deliveries
 * saved before missions had kinds, with their cargo as a `good` and `tons`, are read as deliveries
 * without a deadline.
 */
const readMission = (value: unknown): Mission[] => readMissionParts(value).filter(stillThere);

/** The same, wherever it goes. */
export function readMissionParts(value: unknown): Mission[] {
	if (!isObject(value)) return [];
	const [id, title, description, done] = [value.id, value.title, value.description, value.done].map(
		text
	);
	const from = readPlace(value.from);
	const [pay, jumps] = [number(value.pay), number(value.jumps)];
	if (!id || !title || description === null || done === null || !from) return [];
	if (pay === null || jumps === null) return [];
	if (value.tow && !readTow(value.tow)) return [];
	const old = !('cargo' in value) && isGood(value.good) && wholeTons(value.tons) > 0;
	const cargo: MissionCargo | null = old
		? {
				kind: 'goods',
				name: GOODS[value.good as GoodId].name.toLowerCase(),
				good: value.good as GoodId,
				tons: wholeTons(value.tons),
				pickup: 'start'
			}
		: readLoad(value.cargo);
	const giver =
		isObject(value.giver) && typeof value.giver.name === 'string'
			? { name: value.giver.name, look: text(value.giver.look) ?? '' }
			: null;
	const events = readMissionEvents(value.events);
	const lends = readLent(value.lends);
	const escorts = readMissionEscorts(value.escorts);
	const patrol = readPatrol(value.patrol);
	const search = readSearch(value.search);
	const tour = readTour(value.tour);
	const tow = readTow(value.tow);
	const rescue = readRescue(value.rescue);
	const career = CAREERS.find(({ id }) => id === value.career)?.id;
	const mission: Mission = {
		id,
		kind: Object.hasOwn(MISSION_KINDS, String(value.kind))
			? (value.kind as MissionKind)
			: 'delivery',
		source: SOURCES.find((source) => source === value.source) ?? 'board',
		title,
		description,
		done,
		...(text(value.failed) ? { failed: value.failed as string } : {}),
		...(text(value.arrived) ? { arrived: value.arrived as string } : {}),
		...(text(value.afterShips) ? { afterShips: value.afterShips as string } : {}),
		...(giver ? { giver } : {}),
		...(isStoryStep(value.story) ? { story: value.story } : {}),
		...(isProject(value.project) ? { project: value.project } : {}),
		...(isLetter(value.letter) ? { letter: value.letter } : {}),
		...(lends ? { lends } : {}),
		...(escorts.length ? { escorts } : {}),
		...(events ? { events } : {}),
		from,
		to: readPlace(value.to),
		back: readPlace(value.back),
		cargo,
		ships: readShips(value.ships),
		hunter: readSquad(value.hunter),
		scan: readScan(value.scan),
		...(patrol ? { patrol } : {}),
		...(search ? { search } : {}),
		...(tour ? { tour } : {}),
		...(tow ? { tow } : {}),
		...(rescue ? { rescue } : {}),
		pay: Math.max(0, Math.round(pay)),
		favor: readFavor(value.favor),
		...(isLicense(value.license) ? { license: value.license } : {}),
		sizeClass: SIZE_CLASSES.find(({ id }) => id === value.sizeClass)?.id ?? null,
		...(career ? { career } : {}),
		jumps,
		days: old ? null : number(value.days),
		...(wholeTons(value.seconds) ? { seconds: wholeTons(value.seconds) } : {}),
		...(wholeTons(value.calm) ? { calm: wholeTons(value.calm) } : {}),
		canAbort: value.canAbort !== false,
		deadline: old ? null : number(value.deadline),
		loaded: old ? true : value.loaded === true,
		visited: value.visited === true,
		shipsDone: value.shipsDone === true,
		scanDone: value.scanDone === true,
		...(patrol && Array.isArray(value.searched)
			? { searched: value.searched.filter((id): id is string => typeof id === 'string') }
			: {}),
		...(value.patrolDone === true ? { patrolDone: true } : {}),
		...(tow && value.towed === true ? { towed: true } : {}),
		...(rescue && value.rescued === true ? { rescued: true } : {}),
		...(search && wholeTons(value.found) ? { found: wholeTons(value.found) } : {}),
		...(tour && wholeTons(value.homeBy) ? { homeBy: wholeTons(value.homeBy) } : {}),
		...(tour && Array.isArray(value.seen)
			? { seen: value.seen.filter((id): id is string => typeof id === 'string') }
			: {}),
		...(tour && Array.isArray(value.complaints)
			? { complaints: COMPLAINT_IDS.filter((id) => (value.complaints as unknown[]).includes(id)) }
			: {}),
		hunterDone: value.hunterDone === true,
		...(wholeTons(value.seconds) ? { secondsLeft: wholeTons(value.secondsLeft) } : {}),
		...(value.disturbed === true ? { disturbed: true } : {})
	};
	return [mission];
}

/** Reads a saved ship, adding what no longer fits it to `removed`. */
function readShip(value: unknown, removed: Spare[]): SavedShip {
	if (!isObject(value)) return NEW_PILOT.ship;
	const shipClass = savedShipClass(value.shipClass);
	if (!shipClass) return NEW_PILOT.ship;
	const given = isObject(value.stats) ? value.stats : {};
	const stats: SavedShip['stats'] = {};
	for (const key of ['maxSpeed', 'acceleration', 'turnRate'] as const) {
		const stat = given[key];
		if (typeof stat === 'number' && Number.isFinite(stat) && stat > 0) stats[key] = stat;
	}
	const { fit, left } = salvageFit(shipClass, value);
	removed.push(...left);
	const ship: SavedShip = { shipClass, stats, ...fit };
	const name = readShipName(value.name);
	if (name) ship.name = name;
	if (value.notForSale === true) ship.notForSale = true;
	const { fuel } = value;
	if (typeof fuel === 'number' && Number.isFinite(fuel))
		ship.fuel = Math.max(0, Math.min(fuelCapacityOf(ship), fuel));
	const rounds = left.length ? undefined : readRounds(ship, value.rounds);
	if (rounds) ship.rounds = rounds;
	return withCraftLost(ship, readCraftLost(value.craftLost));
}

function readQuest(value: unknown, removed: Spare[]): QuestFlight | null {
	if (!isObject(value) || !isObject(value.kept)) return null;
	const { mission, seenAt, kept } = value;
	return {
		mission: text(mission),
		seenAt: number(seenAt) ?? 0,
		...(value.waits === true ? { waits: true } : {}),
		kept: {
			ship: readShip(kept.ship, removed),
			cargo: readCargo(kept.cargo),
			ages: readAges(kept.ages),
			fish: wholeTons(kept.fish),
			spares: readSpares(kept.spares),
			escorts: readEscorts(kept.escorts),
			missions: Array.isArray(kept.missions) ? kept.missions.flatMap(readMission) : [],
			internals: readInternals(kept.internals),
			day: number(kept.day) ?? 1,
			lastPort: readLastPort(kept.lastPort)
		}
	};
}

function readLent(value: unknown): LentShip | null {
	if (!isObject(value)) return null;
	const shipClass = savedShipClass(value.shipClass);
	if (!shipClass) return null;
	const name = readShipName(value.name);
	return {
		shipClass,
		...(name ? { name } : {}),
		...(value.waits === true ? { waits: true } : {}),
		...readFit(shipClass, value)
	};
}

/** A ship whose shipyard is no longer in the game waits where new pilots start. */
function readHangar(value: unknown, removed: Spare[]): StoredShip[] {
	let hangar: StoredShip[] = [];
	if (!Array.isArray(value)) return hangar;
	for (const stored of value.slice(0, FLEET.most)) {
		if (!isObject(stored) || !isObject(stored.ship) || !savedShipClass(stored.ship.shipClass))
			continue;
		const system = findSystem(stored.system);
		const port = system?.objects.find(({ id, shipyard }) => shipyard && id === stored.port);
		hangar = withStored(hangar, readShip(stored.ship, removed), {
			system: system && port ? system.id : NEW_PILOT.system,
			port: port?.id ?? NEW_PILOT.landed!
		});
	}
	return hangar;
}

/** What a pilot's ship can do: its class's stats, apart from those that are its own. */
export function statsOf(ship: SavedShip): ShipStats {
	const own = { ...SHIPS[ship.shipClass].stats, ...ship.stats };
	const { speed, acceleration, turning } = effectsOf(ship);
	return flownStats(SHIPS[ship.shipClass], {
		...own,
		maxSpeed: own.maxSpeed * (1 + speed),
		acceleration: own.acceleration * (1 + acceleration),
		turnRate: own.turnRate * (1 + turning)
	});
}
