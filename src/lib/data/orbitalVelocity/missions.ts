import { leapOf } from '$lib/orbitalVelocity/leaps';
import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	CareerId,
	FactionId,
	GoodId,
	LentShip,
	Mission,
	MissionCargo,
	MissionKind,
	MissionOffer,
	MissionPlace,
	PilotSave,
	SavedEscort,
	SavedShip,
	SearchStop,
	ShipClassId,
	SizeClassId,
	StarSystem,
	SystemObject,
	TradeGoodId
} from '$lib/types/orbitalVelocity';
import { CAREERS } from './careers';
import { CARGO_GROUPS } from './cargoGroups';
import { CARGO_TRAITS, clockText } from './cargoTraits';
import { FACTIONS } from './factions';
import { fishTons } from './fishing';
import { formatCredits, GOOD_IDS, GOODS, onlyFromRocks, TRADE_GOODS } from './goods';
import { escortHold, ESCORTS, missionEscorts } from './hiredEscorts';
import {
	CLASS_WORK,
	REGION_WORK,
	SURVEY_OFFICES,
	type BoardKind,
	type ClassWork
} from './missionClasses';
import { MINED_ROOM, MINING_SHIPS } from './mining';
import { isMissionSquad, MISSION_SQUADS, OUTLAW_NAMES, squadStrength } from './missionShips';
import { effectsOf, passengerRoomOf, readFit, spareMass, stockFit } from './outfits';
import { bannedBy, PATROL_WORK } from './patrols';
import { LICENSES } from './prices';
import { deliveriesTo, isDerelict, PROJECTS } from './projects';
import { factionOf, regionOf } from './regions';
import { isUnscannable } from './shipCareers';
import { SHIPS, strengthOf } from './ships';
import { bigEnough, classTag, SIZE_CLASSES, sizeClassById, sizeClassOf } from './sizeClasses';
import { canSurvey, PLANET_CLASSES, planetClassOf, SURVEY, surveyPay } from './survey';
import { hasClass } from './systemClasses';
import { findSystem, pathBetween, systemsWithin } from './systems';
import { HOME_SYSTEM } from './systems/home';
import { COMPLAINTS, sightAt, sightsLeft, tipOf } from './tours';

/**
 * How missions work, after the `mïsn` resource in the EV Nova Bible: where one is offered, where it
 * goes and where it's paid, what it puts in the hold, the ships it brings in and what has to happen
 * to them, a deadline in days, and what it does to the pilot's standing.
 */
export const MISSIONS = {
	/** Every board changes this often, at the same moment for everyone. Bars change with it. */
	boardMs: 20 * 60_000,
	/** How many jobs a board has for any ship. `CLASS_WORK` has how many there are for each class. */
	offers: [0, 2] as [number, number],
	/** How many jumps away a mission can go. */
	reach: 4,
	/** How far long contracts go, and the share of deliveries and trips that are one. */
	farReach: 9,
	farShare: 0.15,
	/** How many missions a pilot can have at once. */
	most: 10,
	/** Pay for jobs any ship can do: a fee, then so much per jump. Cargo adds a share of its worth. */
	fee: 600,
	perJump: 1100,
	perValue: 0.35,
	/** A share of deliveries are in a hurry, and pay more for it. */
	rushShare: 0.25,
	rushPay: 1.6,
	/** Days to spare on top of the jumps a mission with a deadline takes. */
	slack: [1, 2] as [number, number],
	/** What a passenger adds to the pay for every jump. Below 1, `groupFare` makes each one in a big group add less. */
	perPassenger: 400,
	groupFare: 0.85,
	/** The lowest standing a faction still gives its own work at. */
	serviceStanding: -50,
	/** The share of standing lost when a mission for a faction fails or is given up. */
	favorLost: 0.5
};

export const MISSION_KINDS: Record<MissionKind, string> = {
	delivery: 'Delivery',
	bulk: 'Bulk contract',
	smuggling: 'Smuggling',
	passengers: 'Passengers',
	bounty: 'Bounty',
	strike: 'Strike',
	repair: 'Repair',
	service: 'Faction work',
	salvage: 'Salvage',
	capture: 'Capture',
	survey: 'Survey',
	patrol: 'Patrol',
	search: 'Search',
	tour: 'Sightseeing',
	escort: 'Escort',
	tow: 'Tow',
	story: 'Story',
	project: 'Community goal'
};

/** Who wants each good. */
const CLIENTS: Record<TradeGoodId, string[]> = {
	water: ['a hydroponics farm', 'the station', 'a work camp', 'a brewery'],
	ore: ['a smelter', 'a refinery crew', 'an assay office'],
	food: ['a work camp', 'the colony stores', 'a relief group', 'a canteen'],
	textiles: ['a tailor', 'a suit maker', 'the quartermaster'],
	metals: ['a shipwright', 'a construction crew', 'a machine shop'],
	chemicals: ['a reactor crew', 'a farm co-op', 'a paint works'],
	machinery: ['a mining outfit', 'the dock workers', 'a water plant'],
	electronics: ['a repair shop', 'a sensor array crew', 'a navigation office'],
	medical: ['a clinic', 'the hospital', 'a field medic', 'a relief group'],
	luxuries: ['a collector', 'a hotel', 'a retiring captain', 'a wedding party'],
	arms: ['a mining camp', 'a private guard', 'a militia nobody has heard of'],
	stims: ['a night shift', 'a ship’s doctor', 'someone who would rather not say'],
	seed: ['a small farm', 'a seed library', 'a grower with no license'],
	relics: ['a private museum', 'a collector', 'someone with a very large safe']
};

const OPENINGS = [
	'{Client} on {to} is waiting on {tons} of {good}.',
	'{Client} on {to} has paid for {tons} of {good} and wants it brought over.',
	'{Client} on {to} needs {tons} of {good}, and the last pilot never turned up.',
	'Someone at the dock has {tons} of {good} bound for {client} on {to}.'
];
const RUSH = [
	'{Client} on {to} needs {tons} of {good} fast, and pays extra for it.',
	'{Client} on {to} has run out of {good} and needs {tons} right away.'
];
const DELIVERED = [
	'The dockhands unload the {good} and {client} pays up.',
	'{Client} counts the crates twice, then pays.',
	'The {good} is signed for and the payment comes through.'
];

/** Who travels, by how many of them there are at most. */
const TRAVELLERS: { most: number; who: string[] }[] = [
	{ most: 1, who: ['a travelling salesman', 'a nervous accountant', 'a retired pilot', 'a courier'] },
	{ most: 3, who: ['a family moving house', 'a crew of off-duty dockhands', 'a team of surveyors'] },
	{ most: 7, who: ['a survey team', 'a band on tour', 'a repair crew going home'] },
	{ most: 30, who: ['a school trip', 'a wedding party', 'a mining shift', 'a football team'] },
	{
		most: 999,
		who: ['a tour group', 'a company of settlers', 'a festival crowd', 'a work camp going home']
	},
	{
		most: Infinity,
		who: ['a town that’s moving', 'a stadium’s worth of fans', 'a colony’s first settlers']
	}
];
const FARES = [
	'{Who} wants passage to {to} in the {toSystem} system.',
	'{Who} missed the liner and needs to get to {to}.',
	'{Who} is looking for a ride to {to}, and isn’t fussy about the cabin.'
];
const FARES_RUSH = [
	'{Who} has to be on {to} in {days}, and pays well to make it.',
	'{Who} is late for something on {to}. They have {days}.'
];
const FARES_DONE = [
	'Everyone files off, and the fare comes through.',
	'They thank you for the ride and pay what they owe.',
	'One of them leaves a tip. The rest just pay.'
];
const FARES_DONE_ONE = [
	'Your passenger thanks you for the ride and pays the fare.',
	'Your passenger steps off, and the fare comes through.'
];
const FARES_DONE_TWO = [
	'They thank you for the ride and pay what they owe.',
	'One of them leaves a tip. The other just pays.'
];

const BROKEN = [
	'water plant',
	'landing beacon',
	'navigation relay',
	'reactor coolant loop',
	'dock crane',
	'air scrubbers',
	'comms mast'
];
const REPAIR = [
	'The {thing} on {to} has broken down and nobody there can fix it. Take a repair crew and their parts over, then come back for the pay.',
	'{To} has been without its {thing} for a week. A crew here knows how to mend it and needs flying over, parts and all.'
];

const WANTED = [
	'{Name} has been robbing freighters and was last seen in the {system} system. The reward is paid here once they’re gone.',
	'There’s a price on {name}, who is said to be hiding in the {system} system. Destroy their ships and come back for it.',
	'{Name} owes a lot of people. Word is they’re in the {system} system with some friends.'
];
const PATROL = [
	'{Faction} wants {name} and their ships cleared out of the {system} system, and remembers who helps.',
	'{Name} has been raiding {faction} traffic from the {system} system. {Faction} is paying to have it stopped.'
];
const DISPATCH = [
	'{Faction} has sealed dispatches for its office on {to}. The pay is small, but it gets you noticed.',
	'A {faction} clerk needs a case of papers taken to {to}, by someone who won’t open it.'
];

const SURVEYS = [
	'A mapping office wants a full survey of {planet} in the {system} system. It takes a survey probe launcher. Bring the data back here.',
	'Nobody has surveyed {planet} in the {system} system properly in years, and an insurer wants it done. You’ll need survey probes.',
	'A prospector is paying for a probe survey of {planet}, out in the {system} system, before they stake a claim.',
	'The charts for {planet} in the {system} system are older than the port. Someone with a probe launcher is wanted to redo them.'
];

const PATROLS = [
	'{Faction} is a ship short in the {system} system and will rent you a {ship} with a contraband scanner. Target ships and stay close to each for a few seconds, until you find one with something illegal aboard.',
	'Somebody is moving contraband through the {system} system, and {faction} wants another pair of eyes on it. The {ship} they rent out has the scanner. Target a ship, stay close for a few seconds, and keep at it until you find some.'
];

const capital = (text: string) => (text ? text[0].toUpperCase() + text.slice(1) : '');

/** Fills in `{words}`. A capital letter in the braces gives the word one too, as with the Bible's `<DST>`. */
export function fill(template: string, words: Record<string, string>): string {
	return template.replace(/\{(\w+)\}/g, (_, key: string) =>
		key in words ? words[key] : capital(words[key[0].toLowerCase() + key.slice(1)] ?? '')
	);
}

export const pick = <T>(random: Random, list: T[]): T => list[Math.floor(random() * list.length)];

const whole = (random: Random, [low, high]: [number, number]) =>
	low + Math.floor(random() * (high - low + 1));

const days = (count: number) => (count === 1 ? '1 day' : `${count} days`);

const rounded = (pay: number) => Math.max(50, Math.round(pay / 50) * 50);

/** Ports that missions can go to: anywhere landable with people there. */
export const portsOf = (system: StarSystem) =>
	system.objects.filter(
		(object) => object.landable && !object.quiet && !object.gateway && !isDerelict(object)
	);

/** Ports that jobs and bar talk never lead to, as they're for pilots to come across on their own. */
export const isSurprise = (port: SystemObject) =>
	port.kind === 'station' && port.stationClass === 'diner';

export const hasSurprise = ({ objects }: StarSystem) => objects.some(isSurprise);

export const boardTime = (now: number) => Math.floor(now / MISSIONS.boardMs);

/** A port somewhere, and how many jumps it is from where the mission starts. */
export interface Reach {
	system: StarSystem;
	port: SystemObject;
	jumps: number;
}

/**
 * Whether work can send a pilot from one system to another. If it's `offered` in the region that new
 * pilots start in, the way there and back has to stay out of pirate space.
 */
export function isSafeTrip(from: StarSystem, to: StarSystem, offered = from): boolean {
	if (regionOf(offered.id) !== regionOf(HOME_SYSTEM.id)) return true;
	return [pathBetween(from, to), pathBetween(to, from)].every(
		(path) => !path?.some(({ id }) => regionOf(id)?.hostile)
	);
}

/** Every other port within reach that lets any pilot land, the closest first. */
export function portsWithin(system: StarSystem, from: SystemObject | null, reach: number): Reach[] {
	return systemsWithin(system, reach)
		.flatMap((to) => {
			const jumps = to === system ? 0 : (pathBetween(system, to)?.length ?? -1);
			if (jumps < 0 || regionOf(to.id)?.hostile || !isSafeTrip(system, to)) return [];
			return portsOf(to).flatMap((port) =>
				port === from || port.standing !== undefined || isSurprise(port)
					? []
					: [{ system: to, port, jumps }]
			);
		})
		.sort((a, b) => a.jumps - b.jumps);
}

/** Systems within reach for a mission's ships to wait in, and how far each is. */
export function systemsNear(system: StarSystem, reach: number): { system: StarSystem; jumps: number }[] {
	return systemsWithin(system, reach).flatMap((to) => {
		if (to !== system && (!to.traffic || hasSurprise(to))) return [];
		const jumps = to === system ? 0 : (pathBetween(system, to)?.length ?? -1);
		return jumps < 0 ? [] : [{ system: to, jumps }];
	});
}

/** Systems to send pilots to from here. */
export const huntingGrounds = (system: StarSystem): ReturnType<typeof systemsNear> =>
	systemsNear(system, 3).filter((to) => isSafeTrip(system, to.system));

type Draft = Pick<MissionOffer, 'id' | 'kind' | 'title' | 'description' | 'done' | 'from'> &
	Partial<MissionOffer>;

/** An offer, with everything a draft leaves out set to nothing. */
export const offerOf = (draft: Draft): MissionOffer => ({
	source: 'board',
	to: null,
	back: null,
	cargo: null,
	ships: null,
	hunter: null,
	scan: null,
	pay: 0,
	favor: null,
	sizeClass: null,
	jumps: 0,
	days: null,
	canAbort: true,
	...draft
});

export const placeAt = ({ system, port }: Pick<Reach, 'system' | 'port'>): MissionPlace => ({
	system: system.id,
	port: port.id
});

/** What's known where a mission is being made up. */
interface Board {
	random: Random;
	id: string;
	system: StarSystem;
	port: SystemObject;
	places: Reach[];
}

/** One class's part of a board. */
interface ClassBoard extends Board {
	sizeClass: SizeClassId;
	work: ClassWork;
	/** Ports that are only close enough for a long contract. */
	far: Reach[];
}

/** Where a delivery or a trip goes, which now and then is a long way off. */
function destination({ random, places, far }: ClassBoard): Reach | null {
	const long = far.length > 0 && random() < MISSIONS.farShare;
	const from = long ? far : places;
	return from.length ? pick(random, from) : null;
}

/** How many tons a delivery for a class has, to the nearest ten once it's over a hundred. */
export function tonsFor(random: Random, { tons: [low, high] }: ClassWork): number {
	const tons = low + random() ** 2 * (high - low);
	return tons > 100 ? Math.round(tons / 10) * 10 : Math.round(tons);
}

function delivery(board: ClassBoard): MissionOffer | null {
	const { random, id, system, port, sizeClass, work } = board;
	const to = destination(board);
	if (!to) return null;
	const good = pick(random, TRADE_GOODS);
	const rush = random() < MISSIONS.rushShare;
	const tons = tonsFor(random, work);
	const value = tons * GOODS[good].base * MISSIONS.perValue;
	const pay =
		(work.fee + to.jumps * work.perJump + value) * (rush ? MISSIONS.rushPay : 1);
	const client = pick(random, CLIENTS[good]);
	const name = GOODS[good].name.toLowerCase();
	const words = { client, to: to.port.name, tons: `${tons} t`, good: name };
	return offerOf({
		id,
		sizeClass,
		kind: 'delivery',
		title: `${rush ? 'Rush' : 'Deliver'} ${name} to ${to.port.name}`,
		description: fill(pick(random, rush ? RUSH : OPENINGS), words),
		done: fill(pick(random, DELIVERED), words),
		from: placeAt({ system, port }),
		to: placeAt(to),
		cargo: { kind: 'goods', name, good, tons, pickup: 'start' },
		pay: rounded(pay),
		jumps: to.jumps,
		days: rush ? Math.max(2, to.jumps + whole(random, MISSIONS.slack)) : null
	});
}

/** What a group of passengers adds to the pay for every jump. */
export const faresFor = (count: number) => MISSIONS.perPassenger * count ** MISSIONS.groupFare;

function passengers(board: ClassBoard): MissionOffer | null {
	const { random, id, system, port, sizeClass, work } = board;
	const to = destination(board);
	if (!to) return null;
	let roll = random();
	const party =
		work.parties.find(({ share }) => (roll -= share) < 0) ?? work.parties[0];
	const count = whole(random, party.size);
	const who = pick(random, TRAVELLERS.find(({ most }) => count <= most)!.who);
	const rush = random() < 0.35;
	const limit = rush ? Math.max(2, to.jumps + whole(random, MISSIONS.slack)) : null;
	const pay =
		(work.fee + to.jumps * work.perJump * 0.7 + faresFor(count) * Math.max(1, to.jumps)) *
		(rush ? MISSIONS.rushPay : 1);
	const words = {
		who,
		to: to.port.name,
		toSystem: to.system.name,
		days: limit ? days(limit) : ''
	};
	return offerOf({
		id,
		sizeClass,
		kind: 'passengers',
		title: `${count === 1 ? 'A passenger' : `${count.toLocaleString('en-US')} passengers`} to ${to.port.name}`,
		description: fill(pick(random, rush ? FARES_RUSH : FARES), words),
		done: pick(random, count === 1 ? FARES_DONE_ONE : count === 2 ? FARES_DONE_TWO : FARES_DONE),
		failed: 'They found another ship in the end, and they’re not paying for this one.',
		from: placeAt({ system, port }),
		to: placeAt(to),
		cargo: { kind: 'passengers', name: who, count, pickup: 'start' },
		pay: rounded(pay),
		jumps: to.jumps,
		days: limit
	});
}

function repair({ random, id, system, port, places, sizeClass, work }: ClassBoard): MissionOffer | null {
	if (!places.length) return null;
	const to = pick(random, places);
	const thing = pick(random, BROKEN);
	const count = whole(random, work.crew);
	const words = { thing, to: to.port.name };
	return offerOf({
		id,
		sizeClass,
		kind: 'repair',
		title: `Repair the ${thing} on ${to.port.name}`,
		description: fill(pick(random, REPAIR), words),
		arrived: `The crew unloads its parts and gets to work on the ${thing}. Head back to ${port.name} for the pay.`,
		done: `Word has come through that the ${thing} on ${to.port.name} is running again. The pay is waiting.`,
		from: placeAt({ system, port }),
		to: placeAt(to),
		back: placeAt({ system, port }),
		cargo: { kind: 'passengers', name: 'a repair crew and their parts', count, pickup: 'start' },
		pay: rounded(work.fee * 2 + Math.max(1, to.jumps) * 2 * work.perJump * 0.9),
		jumps: to.jumps
	});
}

/** A squad to go after, somewhere within reach, harder ones less often. */
function quarry({ random, system, work }: ClassBoard) {
	const near = huntingGrounds(system);
	const away = near.filter(({ jumps }) => jumps > 0);
	const where = pick(random, away.length ? away : near);
	const tier = work.squads[Math.floor(random() ** 1.8 * work.squads.length)];
	return { where, tier, name: pick(random, OUTLAW_NAMES) };
}

function bounty(board: ClassBoard): MissionOffer {
	const { random, id, system, port, sizeClass, work } = board;
	const { where, tier, name } = quarry(board);
	const words = { name, system: where.system.name };
	return offerOf({
		id,
		sizeClass,
		kind: 'bounty',
		title: `Bounty on ${name}`,
		description: fill(pick(random, WANTED), words),
		afterShips: `That’s the last of ${name}’s ships. The reward is waiting on ${port.name}.`,
		done: `The harbor office checks your gun camera and pays the reward for ${name}.`,
		from: placeAt({ system, port }),
		back: placeAt({ system, port }),
		ships: { squad: tier.squad, name, system: where.system.id, goal: 'destroy' },
		pay: rounded(tier.pay + where.jumps * work.perJump * 0.55),
		jumps: where.jumps
	});
}

/** Work for whoever runs the system, which pays in standing as much as in credits. */
function service(board: ClassBoard, faction: FactionId): MissionOffer | null {
	const { random, id, system, port, places, sizeClass, work } = board;
	const from = placeAt({ system, port });
	const name = FACTIONS[faction].name;
	if (work.dispatches && random() < 0.5 && places.length) {
		const to = pick(random, places);
		return offerOf({
			id,
			sizeClass,
			kind: 'service',
			title: `${name} dispatches for ${to.port.name}`,
			description: fill(pick(random, DISPATCH), { faction: name, to: to.port.name }),
			done: `The office on ${to.port.name} signs for the dispatches. ${name} will remember it.`,
			failed: `The dispatches never arrived, and ${name} has made a note of it.`,
			from,
			to: placeAt(to),
			cargo: { kind: 'goods', name: 'sealed dispatches', tons: 1, pickup: 'start' },
			pay: rounded(work.fee + to.jumps * work.perJump * 0.5),
			favor: { faction, amount: 4 + to.jumps * 2 },
			jumps: to.jumps,
			days: Math.max(3, to.jumps + 2)
		});
	}
	const { where, tier, name: outlaw } = quarry(board);
	return offerOf({
		id,
		sizeClass,
		kind: 'service',
		title: `Clear ${outlaw} out of ${where.system.name}`,
		description: fill(pick(random, PATROL), {
			faction: name,
			name: outlaw,
			system: where.system.name
		}),
		afterShips: `${outlaw}’s ships are done for. Report back to ${port.name}.`,
		done: `${name} pays what it promised for ${outlaw}, and thinks better of you for it.`,
		from,
		back: from,
		ships: { squad: tier.squad, name: outlaw, system: where.system.id, goal: 'destroy' },
		pay: rounded(tier.pay * 0.7 + where.jumps * work.perJump * 0.45),
		favor: { faction, amount: tier.favor },
		jumps: where.jumps
	});
}

/** A planet or moon somewhere within reach to survey with probes, and come back from. */
function survey({ random, id, system, port }: Board): MissionOffer | null {
	const near = systemsNear(system, SURVEY_OFFICES.includes(port.id) ? 6 : 3)
		.filter((to) => isSafeTrip(system, to.system))
		.flatMap((where) =>
		where.system.objects.flatMap((object) =>
			canSurvey(object) && object !== port ? [{ ...where, planet: object }] : []
		)
	);
	if (!near.length) return null;
	const { system: where, jumps, planet } = pick(random, near);
	const words = { planet: planet.name, system: where.name };
	const kind = PLANET_CLASSES[planetClassOf(planet)].name.toLowerCase();
	return offerOf({
		id,
		kind: 'survey',
		title: `Survey ${planet.name}`,
		description: fill(pick(random, SURVEYS), words),
		arrived: `The survey of ${planet.name} is complete. Take the data back to ${port.name}.`,
		done: `The data on ${planet.name} is handed over: ${kind}, as far as anyone here can tell. The fee is paid.`,
		from: placeAt({ system, port }),
		back: placeAt({ system, port }),
		scan: { system: where.id, object: planet.id },
		pay: rounded(SURVEY.fee + jumps * 2 * SURVEY.perJump + surveyPay(planet) * 0.5),
		jumps
	});
}

/** Looking through holds for a faction, in a ship and with a scanner that are only rented. */
export function patrol(
	{ random, id, system, port }: Pick<Board, 'random' | 'id' | 'system' | 'port'>,
	faction: FactionId,
	lent: ShipClassId = PATROL_WORK.ship
): MissionOffer | null {
	const near = systemsNear(system, PATROL_WORK.reach).filter(
		({ system: to }) => factionOf(to) === faction && (to.traffic?.most ?? 0) >= PATROL_WORK.traffic
	);
	if (!near.length) return null;
	const where = pick(random, near);
	const searches = whole(random, PATROL_WORK.searches);
	const name = FACTIONS[faction].name;
	const ship = SHIPS[lent].name;
	const words = { faction: name, ship, system: where.system.name };
	const fit = stockFit(lent);
	return offerOf({
		id,
		kind: 'patrol',
		title: `Patrol the ${where.system.name} system`,
		description: `${fill(pick(random, PATROLS), words)} Navy ships don’t count. The rent is already taken off the pay.`,
		arrived: `${name} takes it from here. Bring the ${ship} back to ${port.name} for the pay.`,
		done: `The ${ship} goes back to its dock, and ${name} pays what’s left after the rent.`,
		failed: `${name} has its ship back, and nothing to show for it.`,
		from: placeAt({ system, port }),
		back: placeAt({ system, port }),
		patrol: { system: where.system.id, searches },
		lends: { shipClass: lent, ...fit, outfits: [...fit.outfits, 'contraband-scanner'] },
		pay: rounded(PATROL_WORK.fee + where.jumps * PATROL_WORK.perJump + searches * PATROL_WORK.perSearch),
		favor: { faction, amount: PATROL_WORK.favor },
		jumps: where.jumps
	});
}

/**
 * The missions on a port's board: some for each class of ship, then surveys, which any ship can do.
 * Everyone who lands there between two changes sees the same ones, apart from a faction's own work, which it keeps from pilots it can't stand.
 */
export function boardAt(
	system: StarSystem,
	port: SystemObject,
	now: number,
	standing: PilotSave['standing'] = {}
): MissionOffer[] {
	const time = boardTime(now);
	const random = seededRandom(hashText(`board:${port.id}:${time}`));
	if (port.quiet) return [];
	const reachable = portsWithin(system, port, MISSIONS.farReach);
	const places = reachable.filter(({ jumps }) => jumps <= MISSIONS.reach);
	const far = reachable.filter(({ jumps }) => jumps > MISSIONS.reach);
	const suits = REGION_WORK[regionOf(system.id)?.kind ?? 'core'];
	const ruler = factionOf(system);
	const faction = ruler && ruler !== 'pirates' ? ruler : null;
	const offers: MissionOffer[] = [];
	const add = (offer: MissionOffer | null) => offer && offers.push(offer);
	// Each offer has its own run of numbers, so one kind changing doesn't move the rest.
	const boardFor = (slot: string): Board => ({
		random: seededRandom(hashText(`board:${port.id}:${time}:${slot}`)),
		id: `${port.id}:${time}:${slot}`,
		system,
		port,
		places
	});
	for (const { id: sizeClass, letter } of SIZE_CLASSES) {
		const work = CLASS_WORK[sizeClass];
		const kinds = (Object.entries(work.kinds) as [BoardKind, number][])
			.filter(([kind]) => kind !== 'service' || faction)
			.map(([kind, weight]) => [kind, weight * (suits.kinds?.[kind] ?? 1)] as const);
		const total = kinds.reduce((sum, [, weight]) => sum + weight, 0);
		const count = whole(random, work.offers);
		for (let i = 0; i < count; i++) {
			let roll = random() * total;
			const [kind] = kinds.find(([, weight]) => (roll -= weight) < 0) ?? kinds[0];
			const board: ClassBoard = { ...boardFor(`${letter}${i}`), sizeClass, work, far };
			if (kind === 'delivery') add(delivery(board));
			else if (kind === 'passengers') add(passengers(board));
			else if (kind === 'repair') add(repair(board));
			else if (kind === 'bounty') add(bounty(board));
			else add(service(board, faction!));
		}
	}
	const surveys =
		whole(random, MISSIONS.offers) +
		(suits.surveys ?? 0) +
		(SURVEY_OFFICES.includes(port.id) ? 3 : 0);
	for (let i = 0; i < surveys; i++) add(survey(boardFor(`any${i}`)));
	if (faction && bannedBy(faction).length && random() < PATROL_WORK.offered)
		add(patrol(boardFor('patrol'), faction));
	return offers.filter(
		({ favor, sizeClass }) =>
			hasClass(system, 'missions', sizeClass) &&
			(!favor || (standing[favor.faction] ?? 0) > MISSIONS.serviceStanding)
	);
}

/** The port a place is, or null if it's no longer in the game. */
export function portAt(place: MissionPlace | null): Reach | null {
	const system = findSystem(place?.system);
	const port = system?.objects.find(({ id }) => id === place?.port);
	return system && port ? { system, port, jumps: 0 } : null;
}

/** The planet a mission wants surveyed, or null if it's no longer in the game. */
export function planetAt(scan: MissionOffer['scan']) {
	const planet = findSystem(scan?.system)?.objects.find(({ id }) => id === scan?.object);
	return canSurvey(planet) ? planet : null;
}

/** Whether everywhere a mission still has to go is in the game. */
export function stillThere(mission: MissionOffer): boolean {
	if (mission.to && !portAt(mission.to)) return false;
	if (mission.back && !portAt(mission.back)) return false;
	if (mission.scan && !planetAt(mission.scan)) return false;
	if (mission.patrol && !findSystem(mission.patrol.system)) return false;
	if (mission.tow && !findSystem(mission.tow.system)) return false;
	if (mission.rescue && !sightAt(mission.rescue)) return false;
	if (mission.search && !mission.search.trail.every(portAt)) return false;
	if (mission.tour && !mission.tour.stops.every(sightAt)) return false;
	return !mission.ships || !!findSystem(mission.ships.system);
}

/** Where a mission is finished and paid, if that's a place. */
export const endOf = ({ to, back }: MissionOffer): MissionPlace | null => back ?? to;

const samePlace = (a: MissionPlace | null, b: MissionPlace) =>
	!!a && a.system === b.system && a.port === b.port;

/** The port a search has to find next, or null once it has found them all. */
const nextFind = ({ search, found = 0 }: Mission): SearchStop | null =>
	search?.trail[found] ?? null;

/** How many jumps away someone at a port can still have seen what a search is after. */
const SEARCH_NEAR = 2;

/** What people at a port that isn't on the trail say to someone on a search, or null if they know nothing. */
function askedAround({ search }: Mission, next: SearchStop, at: MissionPlace): string | null {
	const [here, there] = [findSystem(at.system), findSystem(next.system)];
	if (!search || !here || !there) return null;
	if (here === there)
		return `Someone here has seen ${search.who} in this system, but not at this port.`;
	const jumps = pathBetween(here, there)?.length ?? Infinity;
	return jumps <= SEARCH_NEAR
		? `Someone here has heard about ${search.who}. It can’t be far from here.`
		: null;
}

/** A mission's cargo in a few words: "12 t of ore", "3 passengers". */
export function cargoText(cargo: MissionCargo): string {
	if (cargo.kind === 'goods') return `${cargo.tons.toLocaleString('en-US')} t of ${cargo.name}`;
	return cargo.count === 1 ? '1 passenger' : `${cargo.count.toLocaleString('en-US')} passengers`;
}

/** How many passengers are aboard. */
export const passengersAboard = ({ missions }: Pick<PilotSave, 'missions'>) =>
	missions.reduce(
		(sum, { loaded, cargo }) => sum + (loaded && cargo?.kind === 'passengers' ? cargo.count : 0),
		0
	);

type Load = Pick<PilotSave, 'ship' | 'cargo' | 'missions' | 'spares' | 'escorts'> &
	Partial<Pick<PilotSave, 'fish' | 'quest'>>;

/** Tons the ships flying with a pilot hold for them. */
export const escortSpaceOf = (escorts: Pick<SavedEscort, 'shipClass' | 'disabled'>[]): number =>
	escorts.reduce(
		(sum, { shipClass, disabled }) => sum + (disabled ? 0 : escortHold(shipClass)),
		0
	);

/** Tons of space a pilot has: their ship's hold, with any extensions, and their escorts'. */
export const cargoSpaceOf = ({ ship, escorts }: Pick<Load, 'ship' | 'escorts'>): number =>
	ownSpaceOf(ship) + escortSpaceOf(escorts);

const ownSpaceOf = (ship: SavedShip) => SHIPS[ship.shipClass].specs.cargo + effectsOf(ship).cargo;

/** Whether a good, or space fish, is what a ship is built for. */
export function isSpecialty(
	ship: Pick<SavedShip, 'shipClass'>,
	good: GoodId | 'fish' | null
): boolean {
	const { specialty } = SHIPS[ship.shipClass].specs;
	return good === 'fish' ? specialty === good : !!good && CARGO_GROUPS[specialty].goods.includes(good);
}

export function tonsInSpace(
	ship: Pick<SavedShip, 'shipClass'>,
	good: GoodId | 'fish' | null
): number {
	if (!isSpecialty(ship, good)) return 1;
	const mined = good && good !== 'fish' && onlyFromRocks(good);
	return mined && MINING_SHIPS.includes(ship.shipClass)
		? MINED_ROOM
		: SHIPS[ship.shipClass].specs.specialtyRoom;
}

/** Tons aboard, by how many of them take 1 t of space. */
function tonsAboard({ ship, cargo, missions, spares, fish = 0 }: Load): Map<number, number> {
	const tons = new Map<number, number>();
	const add = (good: GoodId | 'fish' | null, more: number) => {
		const times = tonsInSpace(ship, good);
		tons.set(times, (tons.get(times) ?? 0) + more);
	};
	for (const good of GOOD_IDS) add(good, cargo[good] ?? 0);
	for (const { loaded, cargo: load } of missions)
		if (loaded && load?.kind === 'goods') add(load.good ?? null, load.tons);
	for (const spare of spares) add(null, spareMass(spare));
	add('fish', fishTons(fish));
	return tons;
}

/**
 * Tons of space that cargo takes, by how many tons of it take 1 t. What packs tightest fills the
 * ship's own hold first, and all of what's left over goes to its escorts'. Any that fits in
 * neither counts as if its own hold were bigger.
 */
function spaceBy({ ship, escorts }: Load, aboard: Map<number, number>): Map<number, number> {
	let own = ownSpaceOf(ship);
	let theirs = escortSpaceOf(escorts);
	const space = new Map<number, number>();
	for (const [times, tons] of [...aboard].toSorted(([a], [b]) => b - a)) {
		const over = times > 1 ? Math.max(0, tons - own * times) : 0;
		const escorted = Math.min(over, theirs);
		own -= (tons - over) / times;
		theirs -= escorted;
		space.set(times, (tons - escorted) / times + escorted);
	}
	return space;
}

function spaceWith(load: Load, aboard: Map<number, number>, times = 1, more = 0): number {
	const tons = new Map(aboard).set(times, (aboard.get(times) ?? 0) + more);
	return [...spaceBy(load, tons).values()].reduce((sum, space) => sum + space, 0);
}

/** Tons of space taken by goods, space fish, spare equipment and the mission cargo that's aboard. */
export function spaceTaken(load: Load): number {
	return spaceWith(load, tonsAboard(load));
}

/** Tons of space that some of the cargo aboard takes. */
export function spaceOf(load: Load, good: GoodId | 'fish' | null, tons: number): number {
	const aboard = tonsAboard(load);
	const times = tonsInSpace(load.ship, good);
	const alike = aboard.get(times);
	return times > 1 && alike ? (spaceBy(load, aboard).get(times)! * tons) / alike : tons;
}

/** Smaller than any real difference in space, for sums of thirds and tenths. */
const HAIR = 1e-6;

/** Whole tons of something that still fit in the hold: a good, or null for anything that isn't a market good. */
export function roomFor(load: Load, good: GoodId | null): number {
	const aboard = tonsAboard(load);
	const times = tonsInSpace(load.ship, good);
	const space = cargoSpaceOf(load) + HAIR;
	let fits = 0;
	let most = Math.max(0, Math.floor((space - spaceWith(load, aboard)) * times));
	while (fits < most) {
		const tons = Math.ceil((fits + most) / 2);
		if (spaceWith(load, aboard, times, tons) <= space) fits = tons;
		else most = tons - 1;
	}
	return fits;
}

/** Whole tons of space a pilot is short of to take some tons of something aboard. */
export function spaceShort(load: Load, good: GoodId | null, tons: number): number {
	const taken = spaceWith(load, tonsAboard(load), tonsInSpace(load.ship, good), tons);
	return Math.max(0, Math.ceil(taken - cargoSpaceOf(load) - HAIR));
}

/** Tons of space a pilot's cargo takes over what they have. */
const overBy = (load: Load): number => spaceShort(load, null, 0);

/** How many more tons of space a pilot would be short of if only `escorts` flew with them. */
export const shortWith = (load: Load, escorts: SavedEscort[]): number =>
	Math.max(0, overBy({ ...load, escorts }) - overBy(load));

/**
 * A pilot's save once only `escorts` fly with them, and the trade goods they have no room for any
 * more, cheapest first. Mission cargo and spares stay aboard.
 */
export function withoutRoom(
	save: PilotSave,
	escorts: SavedEscort[]
): { save: PilotSave; spilled: { good: GoodId; tons: number }[] } {
	const allowed = overBy(save);
	const spilled: { good: GoodId; tons: number }[] = [];
	let next = { ...save, escorts };
	const goods = GOOD_IDS.filter((id) => save.cargo[id]);
	for (const good of goods.toSorted((a, b) => GOODS[a].base - GOODS[b].base)) {
		const held = save.cargo[good]!;
		const without = (tons: number) => {
			const cargo = { ...next.cargo, [good]: held - tons };
			if (!cargo[good]) delete cargo[good];
			return { ...next, cargo };
		};
		let tons = Math.min(held, overBy(next) - allowed);
		if (tons <= 0) break;
		while (tons < held && overBy(without(tons)) > allowed) tons++;
		next = without(tons);
		spilled.push({ good, tons });
	}
	return { save: next, spilled };
}

/** Whether one more space fish fits in the hold. */
export const fishFits = (load: Load): boolean =>
	!overBy({ ...load, fish: (load.fish ?? 0) + 1 });

/** The room a ship is short of to take something aboard, in words, or null if it fits. */
function shortOf(cargo: MissionCargo, load: Load): string | null {
	if (cargo.kind === 'goods') {
		const over = spaceShort(load, cargo.good ?? null, cargo.tons);
		return over > 0 ? `${over.toLocaleString('en-US')} t more space` : null;
	}
	const over = cargo.count - Math.max(0, passengerRoomOf(load.ship) - passengersAboard(load));
	return over > 0 ? `room for ${over} more ${over === 1 ? 'passenger' : 'passengers'}` : null;
}

/** The ship a mission lends, ready to fly. */
export function lentShip({ shipClass, name, waits: _, ...fit }: LentShip): SavedShip {
	const ship = { shipClass, stats: {}, ...(readFit(shipClass, fit) ?? stockFit(shipClass)) };
	return name ? { ...ship, name } : ship;
}

const careerName = (id: CareerId) => CAREERS.find((career) => career.id === id)!.name;

/** The ships a mission is for, for its labels. */
export const shipsFor = ({ career, sizeClass }: Pick<MissionOffer, 'career' | 'sizeClass'>): string =>
	career ? `${careerName(career)} ships` : classTag(sizeClass);

/** Why a pilot can't take a mission, or null if they can. One that lends a ship has to fit in that one. */
export function cantTake(
	pilot: Load,
	offer: MissionOffer
): string | null {
	if (pilot.quest) return 'You can’t take other work while you’re flying a borrowed ship';
	const save: Load = offer.lends
		? { ship: lentShip(offer.lends), cargo: {}, missions: [], spares: [], escorts: [] }
		: pilot;
	if (save.missions.some(({ id }) => id === offer.id)) return 'You already have this one';
	if (offer.project && save.missions.some(({ project }) => project))
		return 'You can only carry one community goal delivery at a time';
	if (save.missions.length >= MISSIONS.most) return `You can only take ${MISSIONS.most} at a time`;
	const along = missionEscorts(save.missions).length;
	if (offer.escorts && along + offer.escorts.length > ESCORTS.forMissions)
		return `No more than ${ESCORTS.forMissions} ships can follow you for missions, and you have ${along}`;
	if (offer.tow && save.missions.some(({ tow }) => tow))
		return 'You can only have one ship to tow at a time';
	const ship = SHIPS[save.ship.shipClass];
	if (offer.career && ship.career !== offer.career)
		return `Only ${careerName(offer.career)} ships can take this`;
	if (offer.sizeClass && !bigEnough(ship, offer.sizeClass))
		return `Needs a size ${sizeClassById(offer.sizeClass).letter} ship or bigger, and yours is size ${sizeClassOf(ship).letter}`;
	if (!offer.cargo || offer.cargo.pickup === 'ship') return null;
	const short = shortOf(offer.cargo, save);
	return short && `Needs ${short}`;
}

/** A mission as it is the moment it's taken on `day`. */
export const taken = (offer: MissionOffer, day: number): Mission => ({
	...offer,
	deadline: offer.days === null ? null : day + offer.days,
	loaded: offer.cargo?.pickup === 'start',
	visited: false,
	shipsDone: false,
	scanDone: false,
	hunterDone: false,
	...(offer.seconds ? { secondsLeft: offer.seconds } : {}),
	...(offer.tour ? { homeBy: day + offer.tour.days } : {})
});

/** The share of the pay that a timed delivery still gets when it's late. */
export const LATE_PAY = 0.4;

/** A finished mission with its pay as it turned out: less if its time ran out, more if its passengers had a quiet trip or left a tip. */
function asPaid(mission: Mission): { mission: Mission; notes: string[] } {
	if (mission.seconds && !mission.secondsLeft)
		return {
			mission: { ...mission, pay: Math.round(mission.pay * LATE_PAY) },
			notes: [`“${mission.title}” was late, so it paid less.`]
		};
	if (mission.calm && !mission.disturbed)
		return {
			mission: { ...mission, pay: mission.pay + mission.calm },
			notes: [`Nobody got shot at, so they paid ${formatCredits(mission.calm)} more.`]
		};
	if (mission.tour?.tip) {
		const tip = tipOf(mission);
		const about = new Intl.ListFormat('en-GB').format(
			(mission.complaints ?? []).map((what) => COMPLAINTS[what].name)
		);
		const note = !about
			? `Not one complaint. They left a tip of ${formatCredits(tip)}.`
			: tip
				? `They’re still going on about ${about}, but they left a tip of ${formatCredits(tip)}.`
				: `They complained about ${about}, and nobody left a tip.`;
		return { mission: { ...mission, pay: mission.pay + tip }, notes: [note] };
	}
	return { mission, notes: [] };
}

export const isLate = ({ deadline }: Mission, day: number) => deadline !== null && day > deadline;

/** How long a mission has, in words. */
export function timeLeft(mission: MissionOffer | Mission, day: number): string {
	if ('deadline' in mission) {
		if (mission.deadline === null) return 'No deadline';
		const left = mission.deadline - day;
		return left < 0 ? 'Too late' : left === 0 ? 'Due today' : `${days(left)} left`;
	}
	return mission.days === null ? 'No deadline' : `${days(mission.days)} once taken`;
}

/**
 * What landing somewhere does to a mission: cargo comes off or aboard where the mission goes, and
 * it's `done` where it ends, once everything it asks for has happened. `load` is what's aboard
 * already, which anything that's picked up has to fit in with.
 */
export function landWith(
	mission: Mission,
	at: MissionPlace,
	load: Load
): { mission: Mission; done: boolean; notes: string[] } {
	let next = mission;
	const notes: string[] = [];
	const { cargo } = mission;
	if (!next.visited && samePlace(next.to, at) && (!next.tow || next.towed)) {
		if (cargo?.pickup === 'travel' && !next.loaded) {
			const short = shortOf(cargo, load);
			if (short) {
				notes.push(
					`No room for ${cargoText(cargo)} for “${mission.title}”. It needs ${short}. Land again once there is.`
				);
				return { mission, done: false, notes };
			}
			next = { ...next, loaded: true };
		} else if (cargo?.pickup === 'start' && next.loaded && next.back)
			next = { ...next, loaded: false };
		next = { ...next, visited: true };
		if (next.back && next.arrived) notes.push(next.arrived);
	}
	const sought = nextFind(next);
	if (sought && samePlace(sought, at)) {
		next = { ...next, found: (next.found ?? 0) + 1 };
		const further = nextFind(next);
		if (further) {
			next = { ...next, description: further.clue };
			notes.push(further.clue);
		}
	} else if (sought) {
		const heard = askedAround(next, sought, at);
		if (heard) notes.push(heard);
	}
	const end = endOf(next);
	const ended = end ? samePlace(end, at) : !!next.search;
	const ready =
		(!next.to || next.visited) &&
		(!next.ships || next.shipsDone) &&
		(!next.scan || next.scanDone) &&
		(!next.patrol || next.patrolDone) &&
		(!next.rescue || !!next.rescued) &&
		!nextFind(next) &&
		!sightsLeft(next).length &&
		(!cargo || cargo.pickup === 'start' || next.loaded);
	if (!ready || !ended) return { mission: next, done: false, notes };
	const paid = asPaid(next);
	return { mission: paid.mission, done: true, notes: [...notes, ...paid.notes] };
}

/** A mission once its ships have been dealt with. It's `done` if that was all it asked for. */
export function shipsDealt(mission: Mission): { mission: Mission; done: boolean } {
	const next = {
		...mission,
		shipsDone: true,
		loaded: mission.loaded || mission.cargo?.pickup === 'ship'
	};
	return { mission: next, done: !endOf(next) };
}

/** A mission once its planet has been surveyed. It's `done` if that was all it asked for. */
export function surveyed(mission: Mission): { mission: Mission; done: boolean } {
	const next = { ...mission, scanDone: true };
	return { mission: next, done: !endOf(next) };
}

/** A patrol once another ship has been searched. It's `done` if that was all it asked for. */
export function shipSearched(
	mission: Mission,
	ship: string,
	found: boolean
): { mission: Mission; done: boolean } {
	const next = {
		...mission,
		searched: [...(mission.searched ?? []), ship],
		...(found ? { patrolDone: true } : {})
	};
	return { mission: next, done: found && !endOf(next) };
}

/** A mission once its stranded ship is hooked to a tow line, or let go of in `system`. */
export const towedFrom = (mission: Mission, system: string, hook: boolean): Mission =>
	mission.tow ? { ...mission, tow: { ...mission.tow, system }, towed: hook } : mission;

/** A tour once its passengers have had a good look at a sight. */
export const sightSeen = (mission: Mission, object: string): Mission => ({
	...mission,
	seen: [...(mission.seen ?? []), object]
});

/** The names of the ships that fly with the pilot for a mission. */
export const namesOf = (escorts: { name: string }[]): string =>
	new Intl.ListFormat('en-GB').format(escorts.map(({ name }) => name));

/** What a mission wants done next, and where. */
export function nextStep(mission: Mission): { text: string; system: string | null; port: string | null } {
	const { ships, cargo, escorts, tow } = mission;
	if (tow && !mission.towed)
		return {
			text: `Find ${tow.name} adrift in the ${findSystem(tow.system)?.name ?? 'lost'} system and attach a tow line`,
			system: tow.system,
			port: null
		};
	if (mission.rescue && !mission.rescued) {
		const { who, system } = mission.rescue;
		const hole = sightAt(mission.rescue)?.name ?? 'the system';
		return {
			text: `Fly into the black hole at ${hole} and look for ${who} on the other side`,
			system,
			port: null
		};
	}
	if (ships && !mission.shipsDone) {
		const system = findSystem(ships.system);
		const where = system ? `the ${system.name} system` : 'a system that is gone';
		return {
			text:
				ships.goal === 'board'
					? `Find ${ships.name} in ${where}, knock out their ship and board it`
					: `Find ${ships.name} in ${where} and destroy their ships`,
			system: ships.system,
			port: null
		};
	}
	if (mission.scan && !mission.scanDone) {
		const planet = planetAt(mission.scan);
		const system = findSystem(mission.scan.system);
		return {
			text: `Survey ${planet?.name ?? 'the planet'} in the ${system?.name ?? 'lost'} system with probes`,
			system: mission.scan.system,
			port: null
		};
	}
	if (mission.patrol && !mission.patrolDone) {
		const system = findSystem(mission.patrol.system);
		const count = mission.searched?.length;
		return {
			text: `Scan ships in the ${system?.name ?? 'lost'} system until you find contraband${count ? ` (${count} searched so far)` : ''}`,
			system: mission.patrol.system,
			port: null
		};
	}
	if (mission.search && nextFind(mission))
		return { text: `Find ${mission.search.who} by the clues`, system: null, port: null };
	const [sight] = sightsLeft(mission);
	if (sight)
		return {
			text: `${escorts ? `Take ${namesOf(escorts)} to` : 'Show your passengers'} ${sightAt(sight)?.name ?? 'the sights'} in the ${findSystem(sight.system)?.name ?? 'lost'} system`,
			system: sight.system,
			port: null
		};
	const going = mission.to && !mission.visited;
	const place = going ? mission.to : endOf(mission);
	const there = portAt(place);
	if (!place || !there) return { text: 'Nothing left to do', system: null, port: null };
	const where = `${there.port.name}, ${there.system.name} system`;
	if (tow) return { text: `Tow ${tow.name} to ${where}`, ...place };
	if (escorts) return { text: `Take ${namesOf(escorts)} to ${where}`, ...place };
	const text = !going
		? mission.back
			? cargo && mission.loaded
				? `Bring ${cargoText(cargo)} to ${where}`
				: `Go back to ${where} for the pay`
			: `Go to ${where}`
		: cargo?.pickup === 'travel'
			? `Pick up ${cargoText(cargo)} at ${where}`
			: cargo && mission.loaded
				? cargo.kind === 'passengers'
					? `Take ${cargoText(cargo)} to ${where}`
					: `Deliver ${cargoText(cargo)} to ${where}`
				: `Go to ${where}`;
	return { text, system: place.system, port: place.port };
}

/** The systems an offer says it would send the pilot to, for the map. */
export const systemsOf = ({
	to,
	back,
	ships,
	scan,
	patrol,
	tour,
	tow,
	rescue
}: MissionOffer): string[] => [
	...new Set(
		[
			ships?.system,
			scan?.system,
			patrol?.system,
			tow?.system,
			rescue?.system,
			...(tour?.stops ?? []).map(({ system }) => system),
			to?.system,
			back?.system
		].filter((id): id is string => !!id)
	)
];

const whereOf = (place: MissionPlace | null) => {
	const there = portAt(place);
	return there ? `${there.port.name}, ${there.system.name} system` : 'Somewhere that is gone';
};

/** A mission's details as rows of a label and a value, for the windows that show one. */
export function factsOf(mission: MissionOffer | Mission, day: number): [string, string][] {
	const { to, back, cargo, ships, hunter, favor, project, patrol, search, tour, lends, escorts } =
		mission;
	const { tow } = mission;
	const facts: [string, string][] = [];
	if (ships)
		facts.push([
			ships.goal === 'board' ? 'Board' : 'Destroy',
			`${ships.name}, ${findSystem(ships.system)?.name ?? 'an unknown'} system`
		]);
	if (patrol)
		facts.push(['Patrol', `${findSystem(patrol.system)?.name ?? 'An unknown'} system`]);
	if (tow) {
		const hooked = 'towed' in mission && mission.towed;
		const where = `adrift in the ${findSystem(tow.system)?.name ?? 'lost'} system`;
		facts.push([
			'Tow',
			`${tow.name}, ${SHIPS[tow.shipClass].name}, ${hooked ? 'on your tow line' : where}`
		]);
	}
	if (mission.rescue)
		facts.push([
			'Looking for',
			`${mission.rescue.who}, ${'rescued' in mission && mission.rescued ? 'aboard' : 'past the black hole'}`
		]);
	if (search) {
		const found = 'found' in mission ? (mission.found ?? 0) : 0;
		if (found) facts.push(['Ports found', `${found}`]);
		facts.push(['On the map', 'Not marked. Go by the clues']);
	}
	if (tour)
		facts.push(['Sights', tour.stops.map((stop) => sightAt(stop)?.name ?? 'Unknown').join(', ')]);
	if (escorts?.length)
		facts.push([
			'Follows you',
			escorts
				.map(
					({ name, shipClass, broken }) =>
						`${name}, ${SHIPS[shipClass].name}${broken ? ', badly damaged' : ''}`
				)
				.join('; ')
		]);
	if (lends) facts.push(['You fly', `${SHIPS[lends.shipClass].name}, only for this`]);
	if (to)
		facts.push([
			cargo?.pickup === 'travel' ? 'Pick up at' : escorts && back ? 'Stops at' : 'Goes to',
			whereOf(to)
		]);
	if (back) facts.push(['Paid at', whereOf(back)]);
	if (cargo)
		facts.push(
			cargo.kind === 'passengers'
				? ['Passengers', cargo.count === 1 ? cargo.name : `${cargo.count.toLocaleString('en-US')}, ${cargo.name}`]
				: ['Cargo', cargoText(cargo)]
		);
	if (project && PROJECTS[project])
		facts.push(['Deliveries so far', `${deliveriesTo(project)} of ${PROJECTS[project].needs}`]);
	if (cargo?.kind === 'goods' && cargo.trait)
		facts.push([CARGO_TRAITS[cargo.trait].label, CARGO_TRAITS[cargo.trait].about]);
	if (mission.pay) facts.push(['Pays', formatCredits(mission.pay)]);
	if (mission.calm)
		facts.push([
			'Without fighting',
			'disturbed' in mission && mission.disturbed
				? 'There was a fight, so no extra'
				: `+${formatCredits(mission.calm)}`
		]);
	if (tour?.tip) {
		const taken = 'loaded' in mission ? mission : null;
		const about = (taken?.complaints ?? []).map((what) => COMPLAINTS[what].name);
		facts.push(['Tip', `${taken ? '' : 'Up to '}${formatCredits(tipOf(taken ?? { tour }))}`]);
		if (taken) facts.push(['Complaints', about.length ? capital(about.join(', ')) : 'None so far']);
		const left = taken?.homeBy === undefined ? tour.days : taken.homeBy - day;
		facts.push(['Expected back', left < 0 ? 'Overdue' : left ? `In ${days(left)}` : 'Today']);
	}
	if (mission.seconds) {
		const left = 'secondsLeft' in mission ? (mission.secondsLeft ?? 0) : mission.seconds;
		facts.push(['Time', left ? `${clockText(left)}${'loaded' in mission ? ' left' : ''}` : 'Up']);
		facts.push(['Pays when late', formatCredits(mission.pay * LATE_PAY)]);
	}
	if (mission.kind === 'smuggling')
		facts.push([
			'Patrols',
			'Take it and fine you if they scan you. They can’t scan Freelancer ships'
		]);
	if (favor) facts.push(['Standing', `+${favor.amount} with ${FACTIONS[favor.faction].name}`]);
	if (mission.license) facts.push(['Earns you', LICENSES[mission.license].name]);
	if (hunter && !('hunterDone' in mission && mission.hunterDone))
		facts.push(['Pursued by', hunter.name]);
	if (!mission.seconds) facts.push(['Deadline', timeLeft(mission, day)]);
	return facts;
}

/** Whether the ships in a mission are more than a ship of a class is likely to beat alone. */
export const outmatches = ({ ships, hunter }: MissionOffer, own: ShipClassId): boolean =>
	[ships?.squad, hunter?.squad].some(
		(squad) => isMissionSquad(squad) && squadStrength(MISSION_SQUADS[squad]) > strengthOf(own)
	);

/** How far a mission goes, in words. A search keeps that to itself. */
export const distanceOf = ({ jumps, search }: MissionOffer, near = 'In system'): string => {
	if (search) return 'Many jumps';
	return jumps ? `${jumps} ${jumps === 1 ? 'jump' : 'jumps'}` : near;
};

/** Whether a ship can't get to where an offer goes before its deadline, going by jumps along the lanes. */
const isTooFar = (mission: MissionOffer | Mission, own: ShipClassId): boolean =>
	!('deadline' in mission) &&
	mission.days !== null &&
	Math.ceil(mission.jumps / leapOf(SHIPS[own])) > mission.days;

/** The labels to show on a mission: its kind, and what to watch out for in the pilot's `own` ship. */
export function tagsOf(
	mission: MissionOffer,
	own?: ShipClassId
): { label: string; warning?: boolean; community?: boolean }[] {
	const fight = own && outmatches(mission, own) ? 'Stronger than your ship' : 'Dangerous';
	return [
		{ label: MISSION_KINDS[mission.kind], community: mission.kind === 'project' },
		{ label: shipsFor(mission) },
		...(mission.days !== null ? [{ label: 'Deadline', warning: true }] : []),
		...(mission.seconds ? [{ label: 'Timed', warning: true }] : []),
		...(mission.cargo?.kind === 'goods' && mission.cargo.trait
			? [CARGO_TRAITS[mission.cargo.trait]].map(({ label, warning }) => ({ label, warning }))
			: []),
		...(mission.kind === 'smuggling' && own && !isUnscannable(own)
			? [{ label: 'Patrols can scan your ship', warning: true }]
			: []),
		...(own && isTooFar(mission, own)
			? [{ label: 'Your ship needs more days than this', warning: true }]
			: []),
		...(mission.hunter || mission.ships ? [{ label: fight, warning: true }] : []),
		...(mission.rescue ? [{ label: 'You may not come back', warning: true }] : []),
		{ label: distanceOf(mission) }
	];
}
