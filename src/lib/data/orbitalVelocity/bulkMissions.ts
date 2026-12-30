import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	CareerId,
	MissionOffer,
	ShipClass,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { CAREERS, careerShips } from './careers';
import {
	boardTime,
	fill,
	MISSIONS,
	offerOf,
	pick,
	placeAt,
	portsWithin,
	type Reach
} from './missions';
import { sizeClassOf } from './sizeClasses';
import { hasClass } from './systemClasses';

/** Contracts for the biggest freighters, which no other class of ship can take. */
export const BULK = {
	career: 'freight-baron' as CareerId,
	/** How often a board has one sized for each of the ships. */
	share: 0.6,
	/** How full it makes the ship it's sized for. */
	load: [0.7, 0.95] as [number, number],
	/** What a full hold pays, as a share of the ship's price, and what each jump adds. */
	fee: 0.08,
	perJump: 0.02,
	/** The share of them that can't wait, and how much more those pay. */
	rushShare: 0.25,
	rushPay: 1.25,
	/** Days a rushed one has on top of its jumps. */
	slack: 2
};

interface Contract {
	title: string;
	/** What's in the hold. */
	loads: string[];
	texts: string[];
	rushed: string;
	done: string;
	suits: (port: SystemObject) => boolean;
}

const CONTRACTS: Contract[] = [
	{
		title: 'Resupply {to}',
		loads: ['food and seed stock', 'medicine and rations', 'drinking water and filters'],
		texts: [
			'{To} doesn’t make enough of its own. Its cities need {tons} of {load} to get through the season, and want it in one trip.',
			'The planetary stores on {to} are nearly empty. They’re paying for {tons} of {load}, enough to fill every warehouse they have.'
		],
		rushed:
			'The harvest on {to} has failed. Its cities need {tons} of {load} within {days}, and they’ll pay extra for it.',
		done: 'Landers run up and down all day until the hold is empty. The planet’s council pays in full.',
		suits: (port) => port.kind === 'planet' && !!port.cities
	},
	{
		title: 'Repair {to}',
		loads: ['hull plating and girders', 'docking ring sections', 'reactor parts and shielding'],
		texts: [
			'{To} is overdue for a refit, and half of it has to be replaced. The yard needs {tons} of {load} brought over in one go.',
			'Inspectors have been through {to} and written a very long list. The repairs take {tons} of {load}.'
		],
		rushed:
			'Something large hit {to}, and it’s losing air. The repair crews need {tons} of {load} within {days}.',
		done: 'The repair crews have the first plates welded on before the last ones are unloaded. The station pays up.',
		suits: (port) => port.kind === 'station'
	},
	{
		title: 'Build a colony on {to}',
		loads: ['prefab homes and air plants', 'domes and digging machines', 'power plants and cable'],
		texts: [
			'Settlers are on their way to {to}, and there’s nothing for them to live in yet. The colony office wants {tons} of {load} there first.',
			'A town is going up on {to}. The builders need {tons} of {load}, all of it at once.'
		],
		rushed:
			'The settlers for {to} left early, and will be there before their houses are. Bring {tons} of {load} within {days}.',
		done: 'By the time the hold is empty there’s a street, and an argument about what to call it. The colony office pays.',
		suits: (port) => port.kind === 'planet' && !port.cities
	}
];

/** The ships these are sized for, the smallest first. */
export const bulkShips = (): ShipClass[] =>
	careerShips(CAREERS.find(({ id }) => id === BULK.career)!).filter(
		({ special, notSold }) => !special && !notSold
	);

/** A share of a ship's hold in tons, to the hundred. */
export const bulkTons = ({ specs }: ShipClass, share: number): number =>
	Math.floor((specs.cargo * share) / 100) * 100;

/** What moving some tons pays, by what the ship it's sized for costs. */
export const bulkPay = ({ specs }: ShipClass, tons: number, jumps: number): number =>
	Math.round((specs.price * (tons / specs.cargo) * (BULK.fee + jumps * BULK.perJump)) / 1000) *
	1000;

function contract(
	random: Random,
	id: string,
	from: Pick<Reach, 'system' | 'port'>,
	places: Reach[],
	ship: ShipClass
): MissionOffer | null {
	const open = CONTRACTS.flatMap((kind) => {
		const ports = places.filter(({ port }) => kind.suits(port));
		return ports.length ? [{ kind, ports }] : [];
	});
	if (!open.length) return null;
	const { kind, ports } = pick(random, open);
	const to = pick(random, ports);
	const load = pick(random, kind.loads);
	const [low, high] = BULK.load;
	const tons = bulkTons(ship, low + random() * (high - low));
	const rush = random() < BULK.rushShare;
	const days = to.jumps + BULK.slack;
	const words = {
		to: to.port.name,
		load,
		tons: `${tons.toLocaleString('en-US')} t`,
		days: `${days} days`
	};
	return offerOf({
		id,
		kind: 'bulk',
		career: BULK.career,
		title: fill(kind.title, words),
		description: fill(rush ? kind.rushed : pick(random, kind.texts), words),
		done: kind.done,
		from: placeAt(from),
		to: placeAt(to),
		cargo: { kind: 'goods', name: load, tons, pickup: 'start' },
		pay: Math.round(bulkPay(ship, tons, to.jumps) * (rush ? BULK.rushPay : 1)),
		jumps: to.jumps,
		days: rush ? days : null
	});
}

/** The contracts on a port's board, the same for everyone until the board changes. */
export function bulkOffersAt(system: StarSystem, port: SystemObject, now: number): MissionOffer[] {
	if (port.quiet) return [];
	const places = portsWithin(system, port, MISSIONS.reach).filter(({ jumps }) => jumps > 0);
	return bulkShips().flatMap((ship) => {
		const id = `bulk:${port.id}:${boardTime(now)}:${ship.id}`;
		const random = seededRandom(hashText(id));
		if (!hasClass(system, 'missions', sizeClassOf(ship).id) || random() >= BULK.share) return [];
		return contract(random, id, { system, port }, places, ship) ?? [];
	});
}
