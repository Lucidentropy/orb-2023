import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	CareerId,
	GoodId,
	MissionOffer,
	ShipClass,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { CAREERS, careerShips } from './careers';
import { CARGO_GROUPS } from './cargoGroups';
import { GOOD_IDS, GOODS, isContraband } from './goods';
import { portFaction } from './law';
import { CLASS_WORK } from './missionClasses';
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
import { factionOf } from './regions';
import { sizeClassOf } from './sizeClasses';
import { hasClass } from './systemClasses';

/** Contraband to bring to ports in space where patrols look for it. Any ship can try. */
export const SMUGGLING = {
	/** The class whose holds they're sized for, which patrols can't scan. */
	career: 'freelancer' as CareerId,
	/** How often a board has one sized for each of its ships. */
	share: 0.45,
	/** How many jumps away they go. */
	reach: [2, 5] as [number, number],
	/** How full one makes the ship it's sized for. */
	load: [0.4, 0.8] as [number, number],
	/** How many times what an honest delivery pays. */
	pay: 2,
	/** The share of the longer ones that can't wait, how far those go at least, and how much more they pay. */
	rushShare: 0.4,
	rushFrom: 3,
	rushPay: 1.6
};

const TEXTS = [
	'Someone on {to} wants {tons} of {good}, and the people who run the place don’t want it there. Patrols that scan you will take it and fine you.',
	'There are {tons} of {good} here in crates marked “curtains”. They’re for {to}, where it’s illegal, so stay clear of patrols on the way.',
	'A person who gives three different names needs {tons} of {good} brought to {to}. They’d like it if no patrol saw it.'
];
const RUSHED = [
	'The buyer on {to} is leaving in {days} and wants {tons} of {good} before then. It’s illegal there, and most ships can’t make it in time, so it pays a lot.',
	'A patrol has already taken the last load, and {to} still needs {tons} of {good} within {days}. It pays far more than it should.'
];
const DONE = [
	'Two people unload the {good} without a word. The money’s already there.',
	'The crates go into a van marked “Flowers”, and you get paid in full.',
	'Nobody asks what’s in the crates, and you don’t bring it up. The pay comes through.'
];
const FAILED = 'The buyer never got their crates, and says they’ve never heard of you.';

/** The ships these are sized for. */
export const smugglingShips = (): ShipClass[] =>
	careerShips(CAREERS.find(({ id }) => id === SMUGGLING.career)!).filter(
		({ special, notSold }) => !special && !notSold
	);

/** Tons of a good that a ship holds with nothing else aboard. */
const roomOf = ({ specs }: ShipClass, good: GoodId): number =>
	specs.cargo * (CARGO_GROUPS[specs.specialty].goods.includes(good) ? specs.specialtyRoom : 1);

/** What a load pays, by the size of ship it's sized for, what it's worth and how far it goes. */
export function smugglingPay(ship: ShipClass, good: GoodId, tons: number, jumps: number): number {
	const { fee, perJump } = CLASS_WORK[sizeClassOf(ship).id];
	const honest = fee + jumps * perJump + tons * GOODS[good].base * MISSIONS.perValue;
	return Math.round((honest * SMUGGLING.pay) / 100) * 100;
}

/** A smuggling job sized for a ship, or for so many tons of one good, which the port it's from may mind too. */
export function smugglingRun(
	random: Random,
	id: string,
	from: Pick<Reach, 'system' | 'port'>,
	places: Reach[],
	ship: ShipClass,
	only?: { good: GoodId; tons: number }
): MissionOffer | null {
	const ruler = portFaction(from.port, from.system);
	const loads = (only ? [only.good] : GOOD_IDS).flatMap((good) => {
		if (!GOODS[good].illegal || (!only && isContraband(good, ruler))) return [];
		const ports = places.filter(({ system }) => isContraband(good, factionOf(system)));
		return ports.length ? [{ good, ports }] : [];
	});
	if (!loads.length) return null;
	const { good, ports } = pick(random, loads);
	const to = pick(random, ports);
	const [low, high] = SMUGGLING.load;
	const tons =
		only?.tons ?? Math.max(1, Math.round(roomOf(ship, good) * (low + random() * (high - low))));
	const rush = !only && to.jumps >= SMUGGLING.rushFrom && random() < SMUGGLING.rushShare;
	const days = to.jumps - 1;
	const name = GOODS[good].name.toLowerCase();
	const words = { to: to.port.name, good: name, tons: `${tons} t`, days: `${days} days` };
	return offerOf({
		id,
		kind: 'smuggling',
		title: `${rush ? 'Rush' : 'Smuggle'} ${name} to ${to.port.name}`,
		description: fill(pick(random, rush ? RUSHED : TEXTS), words),
		done: fill(pick(random, DONE), words),
		failed: FAILED,
		from: placeAt(from),
		to: placeAt(to),
		cargo: { kind: 'goods', name, good, tons, pickup: 'start' },
		pay: Math.round(smugglingPay(ship, good, tons, to.jumps) * (rush ? SMUGGLING.rushPay : 1)),
		jumps: to.jumps,
		days: rush ? days : null
	});
}

/** The smuggling jobs on a port's board, the same for everyone until the board changes. */
export function smugglingOffersAt(
	system: StarSystem,
	port: SystemObject,
	now: number
): MissionOffer[] {
	if (port.quiet) return [];
	const [nearest, furthest] = SMUGGLING.reach;
	const places = portsWithin(system, port, furthest).filter(({ jumps }) => jumps >= nearest);
	return smugglingShips().flatMap((ship) => {
		const id = `smuggling:${port.id}:${boardTime(now)}:${ship.id}`;
		const random = seededRandom(hashText(id));
		if (!hasClass(system, 'missions', sizeClassOf(ship).id) || random() >= SMUGGLING.share)
			return [];
		return smugglingRun(random, id, { system, port }, places, ship) ?? [];
	});
}
