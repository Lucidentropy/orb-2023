import { hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	EscortOffer,
	EscortOrder,
	FactionId,
	Mission,
	MissionEscort,
	MissionTow,
	OutfitId,
	SavedEscort,
	ShipClassId,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { fitRandom, npcFit } from './loadouts';
import { isObject } from './lookTuning';
import { OUTFITS } from './outfits';
import { crewOf, isShipClass, savedShipClass, SHIPS } from './ships';
import { WEAPONS } from './weapons';

/** How escorts work, much like Escape Velocity's: hired in a bar, or captured by boarding. */
export const ESCORTS = {
	/** How many can fly with one pilot. */
	most: 6,
	/** How many more can fly along for missions, whatever the wing. */
	forMissions: 3,
	/** The most tons one makes room for, however big its hold is. */
	mostCargo: 3000,
	/** The share of its hull that a broken one still has. */
	brokenHull: 0.35,
	/** The crowd in every bar changes this often, at the same moment for everyone. */
	crowdMs: 20 * 60_000,
	/** How many pilots are looking for work in a bar. */
	pilots: [0, 4] as [number, number],
	/** A contract lasts this many jumps and costs this share of the ship's price, or at least `leastFee`. */
	contractJumps: 10,
	contractShare: 0.03,
	leastFee: 400,
	/** The least a ton of hold costs for a contract, and for good. */
	leastPerTon: { contract: 50, keep: 200 },
	/** Taking a pilot on for good costs this share of their ship's price. */
	keepShare: 0.25,
	/** Bringing back one that was lost costs this share of its ship's price, at least `least`, and this much a ton. */
	revive: { share: 0.1, least: 800, perTon: 80 },
	/** Nobody with a ship above this tier is looking for work in a bar. */
	highestTier: 5,
	/**
	 * The chance of capturing a boarded ship: `even` against one as heavy as the pilot's own, more
	 * against lighter ones and less against heavier, within `least` and `most`.
	 */
	capture: { least: 0.05, most: 0.75, even: 0.45 },
	/** The share of its hull a captured ship is patched up to, and one that got its power back. */
	capturedHull: 0.35,
	restartedHull: 0.2,
	/** Seconds an escort without power takes to get it back. */
	restartSeconds: 30
};

export const ESCORT_ORDERS: { id: EscortOrder; label: string; does: string; short: string }[] = [
	{
		id: 'engage',
		label: 'Engage',
		does: 'Escorts fight whoever is fighting you',
		short: 'Fight whoever fights you'
	},
	{
		id: 'form',
		label: 'Form up',
		does: 'Escorts stay with you and hold their fire',
		short: 'Come back and hold fire'
	},
	{
		id: 'hold',
		label: 'Hold here',
		does: 'Escorts wait where they are and hold their fire',
		short: 'Wait there and hold fire'
	}
];

const FIRST = [
	'Mara',
	'Tobin',
	'Ilse',
	'Dov',
	'Renny',
	'Okoro',
	'Sunniva',
	'Petra',
	'Halvard',
	'Jun',
	'Calla',
	'Emeka',
	'Wim',
	'Noor',
	'Lachlan',
	'Yara'
];
const LAST = [
	'Voss',
	'Adeyemi',
	'Quill',
	'Brandt',
	'Okafor',
	'Sorensen',
	'Marsh',
	'Ibarra',
	'Kestrel',
	'Lindqvist',
	'Tamura',
	'Pike',
	'Halloran',
	'Nakata',
	'Drummond',
	'Vale'
];

const ABOUT = [
	'Sits with their back to the wall and keeps an eye on the door. Says the ship is paid off, which is more than most here can say.',
	'Has flown escort for the ore convoys for years and is bored of rocks. Wants to see somewhere new.',
	'Talks a lot, mostly about the ship. Has clearly spent more on it than on anything else.',
	'Quiet, and nursing the same drink since you came in. The bartender says they are good, and leaves it at that.',
	'Just back from a job that ended early. Does not say why, and is in no hurry to go home.',
	'Knows every system within a week of here and has an opinion on each one.',
	'New to this, by the look of the flight suit, but the ship outside is well kept.',
	'Used to fly patrols and still sits like it. Asks where you are headed before talking money.',
	'Laughs easily and loses at cards. Flies better than they play, the regulars say.',
	'Has a list of ports they are not welcome in and is happy to go anywhere else.'
];

const HAILED = [
	'Right behind you.',
	'Still here. Where to?',
	'All quiet on my side.',
	'Say the word.',
	'You lead, I follow. That was the deal.',
	'Nothing on my scope that worries me.'
];
const HAILED_CAPTURED = [
	'New crew, same ship. We’ll manage.',
	'Still finding out what half these switches do.',
	'She flies. That’s about all I’ll promise.',
	'Prize crew here. Following you.'
];

const RESISTED = [
	'Nice try. The bridge door is welded shut, and we like it that way.',
	'You’re not having her. Off you go.',
	'We may have no power, but we do have a very heavy wrench.',
	'No. And take your boots off next time.'
];

const HAILED_ADRIFT = [
	'Engines are dead and so is the coffee machine. Throw us a line.',
	'Are you the tow? Please say you’re the tow.',
	'We’ve been looking at the same star for two days. Get us out of here.'
];
const HAILED_TOWED = [
	'Nice and steady. We’ll hold on back here.',
	'Somebody’s seasick, but keep going.',
	'Line’s holding. Mind the corners.'
];

const HAILED_MISSION = [
	'Following you. We’re not much good at the other way around.',
	'Still behind you. Let’s get this over with.',
	'All here. Tell us when you’re about to jump.'
];

const pick = <T>(random: Random, list: T[]): T => list[Math.floor(random() * list.length)];

/** What a derelict's crew says after fighting off whoever tried to take their ship. */
export const resistedLine = () => pick(Math.random, RESISTED);

/** What an escort says when its own pilot hails it. */
export const escortGreeting = ({ kind, tow }: Pick<SavedEscort, 'kind' | 'tow'>) =>
	pick(
		Math.random,
		tow
			? tow.hooked
				? HAILED_TOWED
				: HAILED_ADRIFT
			: kind === 'captured'
				? HAILED_CAPTURED
				: kind === 'mission'
					? HAILED_MISSION
					: HAILED
	);

export const pilotName = (random: Random) => `${pick(random, FIRST)} ${pick(random, LAST)}`;

/** Whether a ship can fly with a pilot at all. */
export function canEscort(shipClass: ShipClassId): boolean {
	const { flags, crew } = SHIPS[shipClass];
	return crew !== 0 && !flags.stationary && !flags.untargetable;
}

/** The ships a pilot looking for work in a bar might have, each with how common it is. */
const FOR_HIRE = Object.values(SHIPS)
	.filter(
		({ id, special, escortOf, notSold, faction, tier, specs }) =>
			!special &&
			!escortOf &&
			!notSold &&
			!faction &&
			canEscort(id) &&
			tier <= ESCORTS.highestTier &&
			specs.guns > 0
	)
	.map((ship) => ({ ship, weight: 1 / ship.tier ** 1.5 }));

/** Tons an escort makes room for. */
export const escortHold = (shipClass: ShipClassId): number =>
	Math.min(ESCORTS.mostCargo, SHIPS[shipClass].specs.cargo);

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

/** What a pilot with this ship charges for a contract, and to be taken on for good. */
export function feesFor(shipClass: ShipClassId): { fee: number; keep: number } {
	const { price } = SHIPS[shipClass].specs;
	const cargo = escortHold(shipClass);
	const { leastFee, leastPerTon, contractShare, keepShare } = ESCORTS;
	return {
		fee: Math.max(leastFee, cargo * leastPerTon.contract, roundTo(price * contractShare, 50)),
		keep: Math.max(leastFee * 4, cargo * leastPerTon.keep, roundTo(price * keepShare, 100))
	};
}

/** What it costs to have a disabled escort flying again. */
export function reviveFee(shipClass: ShipClassId): number {
	const { price } = SHIPS[shipClass].specs;
	const cargo = escortHold(shipClass);
	const { share, least, perTon } = ESCORTS.revive;
	return Math.max(least, cargo * perTon, roundTo(price * share, 50));
}

/** The escorts that are up and flying. */
export const flyingOf = (escorts: SavedEscort[]): SavedEscort[] =>
	escorts.filter(({ disabled }) => !disabled);

/** The ships that fly with a pilot for their missions. They aren't part of the wing, and are gone with the mission. */
export const missionEscorts = (missions: Pick<Mission, 'id' | 'escorts'>[]): SavedEscort[] =>
	missions
		.flatMap(({ id, escorts }) => (escorts ?? []).map((ship, i) => alongFor(ship, `${id}:${i}`)))
		.slice(0, ESCORTS.forMissions);

function alongFor(ship: MissionEscort, key: string): SavedEscort {
	const hash = hashText(key);
	return {
		...ship,
		id: `mission${`${hash}`.replace(/\d/g, (digit) => 'abcdefghij'[Number(digit)])}`,
		look: `mission-${hash % 1_000_000}`,
		kind: 'mission',
		jumps: null
	};
}

/** The ships a pilot has to tow for their missions, whether or not they're hooked up yet. */
export const missionTows = (missions: Pick<Mission, 'id' | 'tow' | 'towed'>[]): SavedEscort[] =>
	missions.flatMap(({ id, tow, towed }) => {
		if (!tow) return [];
		const { system, name, shipClass } = tow;
		const ship = alongFor({ shipClass, name, broken: true }, `${id}:tow`);
		return [{ ...ship, tow: { mission: id, system, hooked: !!towed } }];
	});

/** Reads the ship a saved mission has to tow, or null if it's no longer in the game. */
export function readTow(value: unknown): MissionTow | null {
	if (!isObject(value) || typeof value.system !== 'string') return null;
	const shipClass = savedShipClass(value.shipClass);
	if (!shipClass || !canEscort(shipClass)) return null;
	const { system } = value;
	return { system, name: cleanName(value.name) || SHIPS[shipClass].name, shipClass };
}

/** Reads the ships that come with a saved mission, leaving out any that are no longer in the game. */
export function readMissionEscorts(value: unknown): MissionEscort[] {
	if (!Array.isArray(value)) return [];
	return value
		.flatMap((saved): MissionEscort[] => {
			if (!isObject(saved)) return [];
			const shipClass = savedShipClass(saved.shipClass);
			if (!shipClass || !canEscort(shipClass)) return [];
			return [
				{
					shipClass,
					name: cleanName(saved.name) || SHIPS[shipClass].name,
					...(isFaction(saved.faction) ? { faction: saved.faction } : {}),
					...(saved.broken === true ? { broken: true } : {})
				}
			];
		})
		.slice(0, ESCORTS.forMissions);
}

/** A pilot's escorts once one is lost. Those on a contract are gone, and the rest can be brought back. */
export const withLost = (escorts: SavedEscort[], id: string): SavedEscort[] =>
	escorts.flatMap((escort) => {
		if (escort.id !== id) return [escort];
		return escort.kind === 'contract' ? [] : [{ ...escort, disabled: true as const }];
	});

export const crowdTime = (now: number) => Math.floor(now / ESCORTS.crowdMs);

/** The pilots for hire in a port's bar. Everyone who lands there between two changes sees the same ones. */
export function hiresAt(port: SystemObject, now: number): EscortOffer[] {
	const time = crowdTime(now);
	const random = seededRandom(hashText(`hires:${port.id}:${time}`));
	const [least, most] = ESCORTS.pilots;
	const count = least + Math.floor(random() * (most - least + 1));
	const total = FOR_HIRE.reduce((sum, { weight }) => sum + weight, 0);
	const offers: EscortOffer[] = [];
	for (let i = 0; i < count && total > 0; i++) {
		let roll = random() * total;
		const { ship } = FOR_HIRE.find(({ weight }) => (roll -= weight) < 0) ?? FOR_HIRE[0];
		const id = `hire:${port.id}:${time}:${i}`;
		const who = seededRandom(hashText(`${id}:name`));
		offers.push({
			id,
			name: pilotName(who),
			shipClass: ship.id,
			look: `hire-${hashText(id) % 1_000_000}`,
			about: pick(random, ABOUT),
			...feesFor(ship.id),
			jumps: ESCORTS.contractJumps
		});
	}
	return offers;
}

/** The chance that boarding a ship without power ends with it captured: one crew against the other, as in EV. */
export function captureOdds(own: ShipClassId, theirs: ShipClassId): number {
	const [mine, other] = [crewOf(own), crewOf(theirs)];
	const { least, most, even } = ESCORTS.capture;
	const share = mine / Math.max(1, mine + other);
	return Math.max(least, Math.min(most, share * even * 2));
}

/** The ID an escort's ship has among the ships in a system. Its digits are those of its `look`. */
export const escortShipId = ({ id, look }: Pick<SavedEscort, 'id' | 'look'>) =>
	`escort-${id}:${look}`;

/** The weapons an escort has in a fight, each once with how many there are. */
export function escortWeapons({
	shipClass,
	look,
	faction
}: Pick<SavedEscort, 'shipClass' | 'look' | 'faction'>): { id: OutfitId; count: number }[] {
	const counts = new Map<OutfitId, number>();
	for (const id of npcFit(shipClass, fitRandom(look), faction).mounts)
		if (id && !WEAPONS[OUTFITS[id].weapon!].tractor && !WEAPONS[OUTFITS[id].weapon!].salvage)
			counts.set(id, (counts.get(id) ?? 0) + 1);
	return [...counts].map(([id, count]) => ({ id, count }));
}

const cleanName = (value: unknown) =>
	typeof value === 'string'
		? value
				.replace(/[^\p{L}\p{N} .,'’&-]/gu, '')
				.trim()
				.slice(0, 40)
		: '';

const isLook = (value: unknown): value is string =>
	typeof value === 'string' && /^[\w:-]{1,64}$/.test(value);

const isFaction = (value: unknown): value is FactionId =>
	typeof value === 'string' && Object.hasOwn(FACTIONS, value);

/** An ID none of a pilot's escorts has yet: a, b, c and on. */
function freeId(escorts: SavedEscort[]): string {
	const taken = new Set(escorts.map(({ id }) => id));
	for (let n = 0; ; n++) {
		let id = '';
		for (let left = n; left >= 0; left = Math.floor(left / 26) - 1)
			id = String.fromCharCode(97 + (left % 26)) + id;
		if (!taken.has(id)) return id;
	}
}

/** Reads the ship a browser says it captured. Null if it's nothing that could fly with a pilot. */
export function readCapture(value: unknown, escorts: SavedEscort[]): SavedEscort | null {
	if (!isObject(value) || !isShipClass(value.shipClass) || !canEscort(value.shipClass)) return null;
	if (!isLook(value.look)) return null;
	const escort: SavedEscort = {
		id: freeId(escorts),
		shipClass: value.shipClass,
		name: cleanName(value.name) || SHIPS[value.shipClass].name,
		look: value.look,
		kind: 'captured',
		jumps: null
	};
	if (isFaction(value.faction)) escort.faction = value.faction;
	return escort;
}

/** The escort a pilot gets for hiring someone, on a contract or for good. */
export function hiredFrom(offer: EscortOffer, keep: boolean, escorts: SavedEscort[]): SavedEscort {
	return {
		id: freeId(escorts),
		shipClass: offer.shipClass,
		name: offer.name,
		look: offer.look,
		kind: keep ? 'permanent' : 'contract',
		jumps: keep ? null : offer.jumps
	};
}

/** Takes a jump off every contract, and has those that are up go their own way. */
export function afterJump(escorts: SavedEscort[]): { escorts: SavedEscort[]; left: SavedEscort[] } {
	const left: SavedEscort[] = [];
	const kept = escorts.flatMap((escort) => {
		if (escort.jumps === null) return [escort];
		if (escort.jumps <= 1) {
			left.push(escort);
			return [];
		}
		return [{ ...escort, jumps: escort.jumps - 1 }];
	});
	return left.length || kept.some((escort, i) => escort !== escorts[i])
		? { escorts: kept, left }
		: { escorts, left };
}

/** Two groups of escorts as one, with no more than can fly with a pilot. */
export const flyTogether = (escorts: SavedEscort[], more: SavedEscort[]): SavedEscort[] =>
	more.reduce(
		(all, one) => (all.length < ESCORTS.most ? [...all, { ...one, id: freeId(all) }] : all),
		escorts
	);

/** Reads a pilot's saved escorts, leaving out any whose ship is no longer in the game. */
export function readEscorts(value: unknown): SavedEscort[] {
	if (!Array.isArray(value)) return [];
	const escorts: SavedEscort[] = [];
	for (const saved of value) {
		if (escorts.length >= ESCORTS.most) break;
		if (!isObject(saved)) continue;
		const shipClass = savedShipClass(saved.shipClass);
		if (!shipClass || !canEscort(shipClass)) continue;
		const { id, kind, jumps } = saved;
		if (typeof id !== 'string' || !/^[a-z]{1,8}$/.test(id)) continue;
		if (escorts.some((other) => other.id === id) || !isLook(saved.look)) continue;
		if (kind !== 'contract' && kind !== 'permanent' && kind !== 'captured') continue;
		const left = typeof jumps === 'number' && Number.isFinite(jumps) ? Math.round(jumps) : null;
		if (kind === 'contract' && (left === null || left < 1)) continue;
		const escort: SavedEscort = {
			id,
			shipClass,
			name: cleanName(saved.name) || SHIPS[shipClass].name,
			look: saved.look,
			kind,
			jumps: kind === 'contract' ? left : null
		};
		if (isFaction(saved.faction)) escort.faction = saved.faction;
		if (saved.disabled === true && kind !== 'contract') escort.disabled = true;
		escorts.push(escort);
	}
	return escorts;
}

/** That an escort was captured, or how long their contract has left. Null for those taken on for good. */
export function termsOf({ kind, jumps }: Pick<SavedEscort, 'kind' | 'jumps'>): string | null {
	if (kind === 'captured') return 'Captured';
	if (kind === 'permanent') return null;
	if (kind === 'mission') return 'For a mission';
	return jumps === 1 ? 'Contract, 1 jump left' : `Contract, ${jumps} jumps left`;
}
