import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	MissionOffer,
	SizeClassId,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { CLASS_WORK } from './missionClasses';
import {
	boardTime,
	fill,
	huntingGrounds,
	MISSIONS,
	offerOf,
	pick,
	placeAt,
	portsWithin,
	tonsFor,
	type Reach
} from './missions';
import { SIZE_CLASSES } from './sizeClasses';
import { canSurvey, SURVEY, surveyPay } from './survey';
import { hasClass } from './systemClasses';

/** Jobs with a catch, on boards next to the usual ones. */
export const SPECIAL = {
	/** How often a board has one for each class of ship, and a trip for scientists. */
	share: 0.35,
	trips: 0.3,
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
	const scientists = placeFor('trip');
	return [
		...hauls,
		...(scientists.random() < SPECIAL.trips ? [trip(scientists)] : []).filter((offer) => !!offer)
	];
}
