import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	MissionOffer,
	MissionScan,
	ShipClass,
	SizeClassId,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { canEscort } from './hiredEscorts';
import { CLASS_WORK } from './missionClasses';
import {
	boardTime,
	faresFor,
	fill,
	huntingGrounds,
	hasSurprise,
	isSafeTrip,
	MISSIONS,
	offerOf,
	pick,
	placeAt,
	portsWithin,
	tonsFor,
	type Reach
} from './missions';
import { SHIPS } from './ships';
import { SIZE_CLASSES, sizeClassOf } from './sizeClasses';
import { canSurvey, SURVEY, surveyPay } from './survey';
import { hasClass } from './systemClasses';
import { findSystem, pathBetween, systemsWithin } from './systems';
import { regionOf } from './regions';
import { appealOf, sightAt, TOURS } from './tours';

/** Jobs with a catch, on boards next to the usual ones. */
export const SPECIAL = {
	/** How often a board has one for each class of ship, and a trip for scientists. */
	share: 0.35,
	trips: 0.3,
	/** How often a board has a science ship that wants company, and what that pays next to a plain trip. */
	expeditions: 0.25,
	company: 1.3,
	/** Tons in the smallest load that grows or shrinks. */
	least: 8,
	/** How much more they pay than a delivery of the same size. */
	pay: { breeds: 1.1, melts: 1.5, volatile: 2.2, timed: 2 },
	/** What a ton of the cargo counts as being worth, toward the pay. */
	worth: 400,
	/** Days a load that grows has on top of its jumps. */
	slack: 3,
	/** Seconds for a timed delivery, and for each jump, by class. */
	seconds: {
		small: [120, 70],
		light: [130, 80],
		medium: [160, 100],
		heavy: [190, 110],
		capital: [210, 120],
		supercapital: [210, 120]
	} satisfies Record<SizeClassId, [number, number]>,
	/** Ports that go behind a planet or black hole, where nobody can land in time. */
	hidden: ['orb-station', 'crown-observatory'],
	/** How often a board has a ship to tow for each class, how often it's towed back to the same port, how far another one can be, and what towing pays next to other work. */
	tow: { share: 0.3, home: 0.6, reach: 2, fee: 1.5, perJump: 1.3 },
	/** What scientists add to their fare if there's no fighting, as a share of it. */
	calm: 0.75
};

interface Load {
	name: string;
	text: string;
	done: string;
}

const BREEDING: Load[] = [
	{
		name: 'moss rabbits',
		text: 'A farm on {to} wants {tons} of moss rabbits. They multiply on the way, and the farm pays for however many turn up.',
		done: 'The farmer counts the rabbits, loses count, and pays by weight.'
	},
	{
		name: 'yeast cultures',
		text: 'A bakery on {to} ordered {tons} of live yeast. It keeps growing, so leave it some room. They pay by the ton.',
		done: 'The bakers roll the vats out and pay for all of it.'
	},
	{
		name: 'algae tanks',
		text: 'The air plant on {to} needs {tons} of algae. It grows every day it’s aboard, and they’ll take all of it.',
		done: 'The air plant pumps the tanks out and pays by the ton.'
	}
];
const MELTING: Load[] = [
	{
		name: 'comet ice',
		text: 'A bar on {to} serves its drinks on comet ice and wants {tons} of it. It melts a bit every day, and they only pay for what arrives.',
		done: 'What’s left of the ice goes straight behind the bar.'
	},
	{
		name: 'ice sculptures',
		text: 'A wedding on {to} is waiting for {tons} of ice sculptures. The heaters in your hold won’t do them any good, so don’t hang around.',
		done: 'They were swans when you left. The couple says they look modern.'
	}
];
const VOLATILE: Load[] = [
	{
		name: 'old mining charges',
		text: 'A demolition crew on {to} bought {tons} of old mining charges. They go off if your hull takes a knock, so keep your shield up.',
		done: 'The crew unloads the charges very slowly and pays you quickly.'
	},
	{
		name: 'unstable reactor fuel',
		text: 'The yard on {to} is short {tons} of reactor fuel. This batch is unstable. Any damage to your hull will set it off.',
		done: 'Everyone at the dock breathes out, and the pay comes through.'
	}
];
const TIMED: Load[] = [
	{
		name: 'hot meals',
		text: 'A shift crew on {to} ordered {tons} of hot meals. You have {time} to get them there. Cold ones pay less than half.',
		done: 'The crew was already queueing at the dock.'
	},
	{
		name: 'fresh cell cultures',
		text: 'A lab on {to} needs {tons} of cell cultures within {time}. After that they’re only worth a fraction.',
		done: 'Somebody in a lab coat runs off with the crates.'
	}
];

const TRIPS = [
	'{Count} scientists want to watch a probe survey of {planet} in the {system} system, and then come back here. You’ll need survey probes. They pay {bonus} more if nobody shoots at anybody.',
	'A field team of {count} is going to {planet} in the {system} system to see it surveyed, and needs a ship with survey probes. They’re nervous fliers, so a trip without any fighting is worth {bonus} more to them.'
];

const rounded = (pay: number) => Math.max(50, Math.round(pay / 50) * 50);

const minutes = (seconds: number) => {
	const [whole, rest] = [Math.floor(seconds / 60), seconds % 60];
	return `${whole} ${whole === 1 ? 'minute' : 'minutes'}${rest ? ` ${rest} seconds` : ''}`;
};

interface Place {
	random: Random;
	id: string;
	system: StarSystem;
	port: SystemObject;
}

function haul(place: Place, places: Reach[], sizeClass: SizeClassId): MissionOffer | null {
	const { random, id, system, port } = place;
	const work = CLASS_WORK[sizeClass];
	const kind = pick(random, ['breeds', 'melts', 'volatile', 'timed'] as const);
	const open =
		kind === 'timed' ? places.filter(({ port }) => !SPECIAL.hidden.includes(port.id)) : places;
	if (!open.length) return null;
	const to = pick(random, open);
	const tons = Math.max(
		kind === 'breeds' || kind === 'melts' ? SPECIAL.least : 1,
		tonsFor(random, work)
	);
	const [first, each] = SPECIAL.seconds[sizeClass];
	const seconds = first + to.jumps * each;
	const loads = { breeds: BREEDING, melts: MELTING, volatile: VOLATILE, timed: TIMED };
	const { name, text, done } = pick(random, loads[kind]);
	const titles = {
		breeds: `Live cargo for ${to.port.name}`,
		melts: `Ice for ${to.port.name}`,
		volatile: `Volatile cargo for ${to.port.name}`,
		timed: `Timed delivery to ${to.port.name}`
	};
	const pay =
		(work.fee + to.jumps * work.perJump + tons * SPECIAL.worth * MISSIONS.perValue) *
		SPECIAL.pay[kind];
	return offerOf({
		id,
		sizeClass,
		kind: 'delivery',
		title: titles[kind],
		description: fill(text, { to: to.port.name, tons: `${tons} t`, time: minutes(seconds) }),
		done,
		...(kind === 'volatile'
			? { failed: `The ${name} went off and took half the hull along.` }
			: {}),
		from: placeAt({ system, port }),
		to: placeAt(to),
		cargo: {
			kind: 'goods',
			name,
			tons,
			pickup: 'start',
			...(kind === 'timed' ? {} : { trait: kind, start: tons })
		},
		pay: rounded(pay),
		jumps: to.jumps,
		...(kind === 'breeds' ? { days: to.jumps + SPECIAL.slack } : {}),
		...(kind === 'timed' ? { seconds } : {})
	});
}

function trip({ random, id, system, port }: Place): MissionOffer | null {
	const near = huntingGrounds(system).flatMap((where) =>
		where.system.objects.flatMap((object) =>
			canSurvey(object) && object !== port ? [{ ...where, planet: object }] : []
		)
	);
	if (!near.length) return null;
	const { system: where, jumps, planet } = pick(random, near);
	const count = 2 + Math.floor(random() * 3);
	const pay = rounded(
		SURVEY.fee +
			jumps * 2 * SURVEY.perJump +
			surveyPay(planet) * 0.5 +
			count * MISSIONS.perPassenger * Math.max(1, jumps)
	);
	const calm = rounded(pay * SPECIAL.calm);
	return offerOf({
		id,
		kind: 'survey',
		title: `Take scientists to ${planet.name}`,
		description: fill(pick(random, TRIPS), {
			count: ['two', 'three', 'four'][count - 2],
			planet: planet.name,
			system: where.name,
			bonus: `${calm.toLocaleString('en-US')} cr`
		}),
		arrived: `The scientists have seen enough of ${planet.name}. Take them back to ${port.name}.`,
		done: 'The scientists file off, already arguing about the data.',
		from: placeAt({ system, port }),
		back: placeAt({ system, port }),
		scan: { system: where.id, object: planet.id },
		cargo: { kind: 'passengers', name: 'a team of scientists', count, pickup: 'start' },
		pay,
		calm,
		jumps
	});
}

/** Who goes on tours, by how many of them there are at most. */
const TOURISTS: { most: number; who: string[] }[] = [
	{
		most: 6,
		who: ['a few honeymooners', 'a family on holiday', 'a photography club']
	},
	{ most: 30, who: ['a school class', 'a retired bowling team', 'a birdwatching society'] },
	{ most: 999, who: ['a holiday cruise', 'an entire village on its day out', 'a travel club'] },
	{
		most: Infinity,
		who: ['a whole town on holiday', 'a sold-out grand tour', 'a very large family reunion']
	}
];
const OUTINGS = [
	'{Who} would like to see {sights}, and then come back to {port}. Any order will do. Take them close to each one and stay for a few seconds.',
	'{Who} saved up all year to see {sights}. Fly them close to each, in whatever order you like, give them a few seconds to look, and bring them back to {port}.'
];
const OUTING_ENDS =
	'They tip up to {tip}, but not if they get shot at, thrown around or kept out too long.';
const HOMECOMINGS = [
	'Everybody gets off, and somebody goes back for a hat.',
	'They file off, comparing pictures of the backs of each other’s heads.'
];

const jumpsBetween = (from: string, to: string): number =>
	from === to ? 0 : (pathBetween(findSystem(from)!, findSystem(to)!)?.length ?? Infinity);

/** Some sights within reach, each picked by its appeal, in an order that starts with the closest. */
function sightsFrom({ random, system }: Place): MissionScan[] {
	let open = systemsWithin(system, TOURS.reach).flatMap((to) =>
		regionOf(to.id)?.hostile || !isSafeTrip(system, to) || (to !== system && hasSurprise(to))
			? []
			: to.objects.flatMap((object) => {
					const appeal = appealOf(object);
					return appeal ? [{ system: to.id, object: object.id, appeal }] : [];
				})
	);
	const [least, most] = TOURS.sights;
	const count = least + Math.floor(random() * (most - least + 1));
	const picked: MissionScan[] = [];
	while (picked.length < count && open.length) {
		let roll = random() * open.reduce((sum, { appeal }) => sum + appeal, 0);
		const { system, object } = open.find(({ appeal }) => (roll -= appeal) < 0) ?? open[0];
		picked.push({ system, object });
		open = open.filter((one) => one.object !== object);
	}
	const stops: MissionScan[] = [];
	let at = system.id;
	while (stops.length < picked.length) {
		const [next] = picked
			.filter((one) => !stops.includes(one))
			.sort((a, b) => jumpsBetween(at, a.system) - jumpsBetween(at, b.system));
		stops.push(next);
		at = next.system;
	}
	return stops;
}

const jumpsOf = (system: StarSystem, stops: MissionScan[]): number => {
	const route = [system.id, ...stops.map((stop) => stop.system), system.id];
	return route.slice(1).reduce((sum, to, i) => sum + jumpsBetween(route[i], to), 0);
};

const SCIENCE_SHIPS = ['Second Opinion', 'Margin of Error', 'Peer Review', 'Further Reading'];
const EXPEDITIONS = [
	'The science ship {ship} wants a close look at {sights}, and its crew has never been in a fight. Take it there and bring it back to {port}. It follows you wherever you go.',
	'{ship} is a science ship with a list: {sights}. Its last escort got bored and left. Lead it to each one, wait while it takes its readings, and come back to {port}.'
];
const NOTEBOOKS = [
	'{ship} docks with its notebooks full. Somebody aboard has already started an argument about them.',
	'The crew of {ship} thanks you, twice, and then forgets you’re there because the results are printing.'
];

/** A science ship that flies along to see a few things and back. */
function expedition(place: Place): MissionOffer | null {
	const { random, id, system, port } = place;
	const stops = sightsFrom(place);
	const jumps = jumpsOf(system, stops);
	if (stops.length < TOURS.sights[0] || !jumps || jumps > TOURS.most) return null;
	const ship = pick(random, SCIENCE_SHIPS);
	const words = {
		ship,
		port: port.name,
		sights: new Intl.ListFormat('en-GB').format(stops.map((stop) => sightAt(stop)!.name))
	};
	return offerOf({
		id,
		kind: 'escort',
		title: `Fly with ${ship}`,
		description: fill(pick(random, EXPEDITIONS), words),
		arrived: `${ship} has everything on its list. Take it back to ${port.name}.`,
		done: fill(pick(random, NOTEBOOKS), words),
		failed: `${ship} is gone, and so is everything it had written down.`,
		from: placeAt({ system, port }),
		back: placeAt({ system, port }),
		tour: { stops, tip: 0, days: jumps + TOURS.slack },
		escorts: [{ shipClass: random() < 0.6 ? 'pathfinder' : 'sounding', name: ship }],
		pay: rounded((MISSIONS.fee * 2 + jumps * MISSIONS.perJump) * SPECIAL.company),
		jumps
	});
}

const STRANDED = [
	'Loose Change',
	'Second Breakfast',
	'Long Way Round',
	'Maybe Tuesday',
	'Patient Zero',
	'Old Reliable',
	'Borrowed Time',
	'Plan C',
	'Slight Detour',
	'No Refunds'
];
const TOW_CALLS = [
	'{Name} has lost its engines in the {system} system and is calling for a tow. It’s a {ship}. Fly up to it, attach a tow line and bring it to {to}.',
	'The crew of {name} ran their {ship} dry in the {system} system, and would rather nobody asked how. Find them, attach a tow line and tow them to {to}.',
	'{Name}, a {ship}, has been adrift in the {system} system for two days. The yard on {to} can fix it, but somebody has to get it there on a tow line.'
];
const TOW_ENDS = 'You’ll be slower and take longer to turn with it behind you.';
const TOWED = [
	'{Name} is in dock, and the crew has already asked where the bar is.',
	'The yard takes {name} off your line and whistles at the engines. The pay comes through.',
	'{Name} is tied up safely. The captain shakes your hand for slightly too long.'
];

/** Ships of a class that can be found adrift. */
const canStrand = (ship: ShipClass) =>
	!ship.special && !ship.escortOf && !ship.notSold && !ship.faction && canEscort(ship.id);

/** A ship without engines, to tow to a port from a system nearby. */
function rescue(place: Place, sizeClass: SizeClassId): MissionOffer | null {
	const { random, id, system, port } = place;
	const near = huntingGrounds(system).filter(
		({ system: to, jumps }) => jumps > 0 && !regionOf(to.id)?.hostile
	);
	const ships = Object.values(SHIPS).filter(
		(ship) => canStrand(ship) && sizeClassOf(ship).id === sizeClass
	);
	if (!near.length || !ships.length) return null;
	const where = pick(random, near);
	const others = portsWithin(where.system, port, SPECIAL.tow.reach).filter(({ system: to }) =>
		isSafeTrip(system, to)
	);
	const home = random() < SPECIAL.tow.home || !others.length;
	const to = home ? { system, port } : pick(random, others);
	const ship = pick(random, ships);
	const name = pick(random, STRANDED);
	const jumps = where.jumps + jumpsBetween(where.system.id, to.system.id);
	const work = CLASS_WORK[sizeClass];
	const words = { name, ship: ship.name, system: where.system.name, to: to.port.name };
	return offerOf({
		id,
		sizeClass,
		kind: 'tow',
		title: `Tow ${name} to ${to.port.name}`,
		description: `${fill(pick(random, TOW_CALLS), words)} ${TOW_ENDS}`,
		done: fill(pick(random, TOWED), words),
		failed: `The crew of ${name} got to the escape pods in time. The ship didn’t make it.`,
		from: placeAt({ system, port }),
		to: placeAt(to),
		tow: { system: where.system.id, name, shipClass: ship.id },
		pay: rounded(work.fee * SPECIAL.tow.fee + jumps * work.perJump * SPECIAL.tow.perJump),
		jumps
	});
}

/** Passengers who want to be flown past a few sights and back. */
function tour(place: Place, sizeClass: SizeClassId): MissionOffer | null {
	const { random, id, system, port } = place;
	const groups = TOURS.groups[sizeClass];
	const stops = sightsFrom(place);
	if (!groups || stops.length < TOURS.sights[0]) return null;
	const jumps = jumpsOf(system, stops);
	if (!jumps || jumps > TOURS.most) return null;
	const [low, high] = pick(random, groups);
	const count = low + Math.floor(random() * (high - low + 1));
	const who = pick(random, TOURISTS.find(({ most }) => count <= most)!.who);
	const work = CLASS_WORK[sizeClass];
	const pay = rounded((work.fee + jumps * (work.perJump * 0.7 + faresFor(count))) * TOURS.fare);
	const tip = rounded(pay * TOURS.tip);
	const names = stops.map((stop) => sightAt(stop)!.name);
	const words = {
		who,
		port: port.name,
		sights: new Intl.ListFormat('en-GB').format(names),
		tip: `${tip.toLocaleString('en-US')} cr`
	};
	return offerOf({
		id,
		sizeClass,
		kind: 'tour',
		title: `Sightseeing: ${names[0]} and ${names.length > 2 ? `${names.length - 1} more` : names[1]}`,
		description: `${fill(pick(random, OUTINGS), words)} ${fill(OUTING_ENDS, words)}`,
		arrived: `That was the last one. Take them back to ${port.name}.`,
		done: pick(random, HOMECOMINGS),
		from: placeAt({ system, port }),
		back: placeAt({ system, port }),
		tour: { stops, tip, days: jumps + TOURS.slack },
		cargo: { kind: 'passengers', name: who, count, pickup: 'start' },
		pay,
		jumps
	});
}

/** The jobs with a catch on a port's board, the same for everyone until the board changes. */
export function specialOffersAt(
	system: StarSystem,
	port: SystemObject,
	now: number
): MissionOffer[] {
	const time = boardTime(now);
	const places = portsWithin(system, port, MISSIONS.reach);
	const placeFor = (slot: string): Place => {
		const id = `special:${port.id}:${time}:${slot}`;
		return { random: seededRandom(hashText(id)), id, system, port };
	};
	const hauls = SIZE_CLASSES.flatMap(({ id }) => {
		const place = placeFor(id);
		if (!hasClass(system, 'missions', id) || place.random() >= SPECIAL.share) return [];
		return haul(place, places, id) ?? [];
	});
	const tours = SIZE_CLASSES.flatMap(({ id }) => {
		const place = placeFor(`tour:${id}`);
		if (!hasClass(system, 'missions', id) || place.random() >= TOURS.share) return [];
		return tour(place, id) ?? [];
	});
	const tows = SIZE_CLASSES.flatMap(({ id }) => {
		const place = placeFor(`tow:${id}`);
		if (!hasClass(system, 'missions', id) || place.random() >= SPECIAL.tow.share) return [];
		return rescue(place, id) ?? [];
	});
	const scientists = placeFor('trip');
	const science = placeFor('expedition');
	return [
		...hauls,
		...tours,
		...tows,
		...(scientists.random() < SPECIAL.trips ? [trip(scientists)] : []).filter((offer) => !!offer),
		...(science.random() < SPECIAL.expeditions ? [expedition(science)] : []).filter(
			(offer) => !!offer
		)
	];
}
