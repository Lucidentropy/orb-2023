import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	GoodId,
	MissionOffer,
	PilotSave,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { GOOD_IDS, GOODS } from './goods';
import { SHIPS } from './ships';
import { findSystem, pathBetween, systemsWithin } from './systems';

/** How mission boards work, much like Escape Velocity's mission computer. */
export const MISSIONS = {
	/** Every board changes this often, at the same moment for everyone. */
	boardMs: 20 * 60_000,
	/** How many offers a board has. */
	offers: [3, 7] as [number, number],
	/** How many jumps away a delivery can go. */
	reach: 4,
	/** How many missions a pilot can have at once. */
	most: 10,
	/** Pay: a fee, then so much per jump and a share of what the cargo's worth. */
	fee: 600,
	perJump: 1100,
	perValue: 0.35,
	/** A share of deliveries are in a hurry, and pay more for it. */
	rushShare: 0.25,
	rushPay: 1.6,
	/** Minutes a rush delivery gets, before and per jump. */
	rushMinutes: [4, 2.5] as [number, number]
};

/** Who wants each good. */
const CLIENTS: Record<GoodId, string[]> = {
	water: ['a hydroponics farm', 'the station', 'a work camp', 'a brewery'],
	ore: ['a smelter', 'a refinery crew', 'an assay office'],
	food: ['a work camp', 'the colony stores', 'a relief group', 'a canteen'],
	textiles: ['a tailor', 'a suit maker', 'the quartermaster'],
	metals: ['a shipwright', 'a construction crew', 'a machine shop'],
	chemicals: ['a reactor crew', 'a farm co-op', 'a paint works'],
	machinery: ['a mining outfit', 'the dock workers', 'a water plant'],
	electronics: ['a repair shop', 'a sensor array crew', 'a navigation office'],
	medical: ['a clinic', 'the hospital', 'a field medic', 'a relief group'],
	luxuries: ['a collector', 'a hotel', 'a retiring captain', 'a wedding party']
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
const DONE = [
	'The dockhands unload the {good} and {client} pays up.',
	'{Client} counts the crates twice, then pays.',
	'The {good} is signed for and the payment comes through.'
];

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

function fill(template: string, words: Record<string, string>): string {
	return template.replace(/\{(\w+)\}/g, (_, key: string) =>
		key in words ? words[key] : capital(words[key.toLowerCase()] ?? '')
	);
}

const pick = <T>(random: Random, list: T[]): T => list[Math.floor(random() * list.length)];

/** Ports that take deliveries: anywhere landable apart from gateways. */
export const portsOf = (system: StarSystem) =>
	system.objects.filter((object) => object.landable && !object.gateway);

export const boardTime = (now: number) => Math.floor(now / MISSIONS.boardMs);

/** The deliveries on offer at a port. Everyone who lands there between two changes sees the same ones. */
export function boardAt(system: StarSystem, port: SystemObject, now: number): MissionOffer[] {
	const time = boardTime(now);
	const random = seededRandom(hashText(`board:${port.id}:${time}`));
	const places = systemsWithin(system, MISSIONS.reach).flatMap((to) => {
		const jumps = to === system ? 0 : (pathBetween(system, to)?.length ?? -1);
		return jumps < 0 ? [] : portsOf(to).flatMap((p) => (p === port ? [] : [{ to, p, jumps }]));
	});
	if (!places.length) return [];
	const [least, most] = MISSIONS.offers;
	const count = least + Math.floor(random() * (most - least + 1));
	const offers: MissionOffer[] = [];
	for (let i = 0; i < count; i++) {
		const { to, p, jumps } = pick(random, places);
		const good = pick(random, GOOD_IDS);
		const rush = random() < MISSIONS.rushShare;
		const tons = Math.max(1, Math.round(random() ** 2 * 40));
		const value = tons * GOODS[good].base * MISSIONS.perValue;
		const pay = (MISSIONS.fee + jumps * MISSIONS.perJump + value) * (rush ? MISSIONS.rushPay : 1);
		const client = pick(random, CLIENTS[good]);
		const [before, perJump] = MISSIONS.rushMinutes;
		const words = {
			client,
			to: p.name,
			tons: `${tons} t`,
			good: GOODS[good].name.toLowerCase()
		};
		offers.push({
			id: `${port.id}:${time}:${i}`,
			title: `${rush ? 'Rush' : 'Deliver'} ${words.good} to ${p.name}`,
			description: fill(pick(random, rush ? RUSH : OPENINGS), words),
			done: fill(pick(random, DONE), words),
			from: { system: system.id, port: port.id },
			to: { system: to.id, port: p.id },
			good,
			tons,
			pay: Math.round(pay / 50) * 50,
			jumps,
			limit: rush ? Math.round((before + perJump * jumps) * 60_000) : null
		});
	}
	return offers;
}

/** Where a mission goes, or null if that place is no longer in the game. */
export function placeOf({ to }: MissionOffer): { system: StarSystem; port: SystemObject } | null {
	const system = findSystem(to.system);
	const port = system?.objects.find(({ id }) => id === to.port);
	return system && port ? { system, port } : null;
}

export const cargoSpaceOf = (save: Pick<PilotSave, 'ship'>) =>
	SHIPS[save.ship.shipClass].specs.cargo;

/** Tons in the hold: goods and mission cargo. */
export const heldTons = ({ cargo, missions }: Pick<PilotSave, 'cargo' | 'missions'>) =>
	Object.values(cargo).reduce((sum, tons) => sum + (tons ?? 0), 0) +
	missions.reduce((sum, { tons }) => sum + tons, 0);

/** Why a pilot can't take a mission, or null if they can. */
export function cantTake(
	save: Pick<PilotSave, 'ship' | 'cargo' | 'missions'>,
	offer: MissionOffer
): string | null {
	if (save.missions.some(({ id }) => id === offer.id)) return 'You already have this one';
	if (save.missions.length >= MISSIONS.most) return `You can only take ${MISSIONS.most} at a time`;
	const free = cargoSpaceOf(save) - heldTons(save);
	if (offer.tons > free) return `Needs ${offer.tons - Math.max(0, free)} t more space`;
	return null;
}
