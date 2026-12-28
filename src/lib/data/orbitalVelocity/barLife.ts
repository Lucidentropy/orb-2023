import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { LanguageId } from '$lib/types/ovLanguages';
import type {
	BarNote,
	GoodId,
	HeardTalk,
	NoteKind,
	PriceLevel,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { effectsIn, EVENT_EFFECTS, priceShift } from './conditions';
import { formatCredits, GOODS, isContraband, marketOf, onlyBought, priceOf } from './goods';
import { LANGUAGE_IDS, SPEECH } from './languages';
import { portFaction } from './law';
import { systemsNear } from './missions';
import { roamersAt } from './roamers';
import { eventsAt } from './systemEvents';

/** How far word travels to a bar, in jumps, and how far people go for a good price. */
const NEWS_REACH = 6;
const TRADE_REACH = 3;
/** How many things there are to overhear, the most useful one last. */
export const THINGS_HEARD = 5;
/** The talk changes this often, in every bar and for everyone at once: on the hour and at half past. */
const NEWS_MS = 30 * 60_000;
export const turnAt = (now: number): number => Math.floor(now / NEWS_MS);
/** How long until there's something else to hear than in this turn, in ms. Less than 0 once there is. */
export const newTalkIn = (turn: number, now: number): number => (turn + 1) * NEWS_MS - now;
/** How many turns ago something can have been said and still be written down. */
const NOTE_TURNS = 2;
/** The last thing heard is one of this many of the best trade runs around. */
const BEST_RUNS = 3;

/** The chance that each thing overheard isn't in Common. The useful one hardly ever is. */
const FOREIGN = [0.1, 0.15, 0.25, 0.35, 0.9];
/** How often that's the language of whoever runs the port, rather than any other. */
const LOCAL = 0.6;

const TIPS: Record<Exclude<PriceLevel, 'medium'>, string[]> = {
	low: [
		'{good} is going cheap at {port}, over in {system}.',
		'If you’ve room in the hold, {port} in {system} is practically giving {good} away.'
	],
	high: [
		'{port} in {system} is paying well for {good} just now.',
		'Someone made a tidy sum hauling {good} to {port}, in {system}.'
	]
};

const RUNS = [
	'Keep this one to yourself: {good} at {from} in {fromSystem}, about {buy} a ton. {to} in {toSystem} pays nearer {sell}.',
	'I shouldn’t say, but fill your hold with {good} at {from} in {fromSystem} for about {buy} a ton, and sell it at {to} in {toSystem} for around {sell}.',
	'You didn’t hear it from me. {to} in {toSystem} gives about {sell} a ton for {good}, and {from} in {fromSystem} lets it go for {buy}.'
];

/** Nothing anyone can use. */
const SMALL_TALK = [
	'So I said, that’s not a docking clamp, that’s my lunch.',
	'They’ve changed the soup again.',
	'He’s been married to that ship longer than to either of his wives.',
	'You can’t smell space. I can smell space.',
	'If that light starts blinking, that’s when I start worrying.',
	'She landed it backwards. On purpose, she says.',
	'I had a cat that could tell when a jump was coming. Never the right one.',
	'It’s not a leak if you know where it’s going.',
	'Eleven years I’ve been coming here, and that stool has never been level.',
	'He told customs it was decorative.',
	'I don’t trust a planet with only one kind of weather.',
	'The trick is to look like you’re already leaving.',
	'My cousin’s got a moon. Just a small one.',
	'They said it was good as new. I asked them how new was that.',
	'Nobody tell the captain, but we’ve been in the wrong system since Thursday.',
	'I’ve paid off the engines. Now it’s only the rest of it.'
];

/** Something said in a bar. Small talk has no kind, and isn't about anywhere. */
interface Said {
	text: string;
	kind: NoteKind | null;
	systems: string[];
}

const fill = (text: string, words: Record<string, string>) =>
	text
		.replace(/\{(\w+)\}/g, (_, key: string) => words[key] ?? '')
		.replace(/^./, (first) => first.toUpperCase());

interface Quote {
	system: StarSystem;
	port: SystemObject;
	price: number;
}

interface Run {
	good: GoodId;
	from: Quote;
	to: Quote;
}

/** The best run there is for each legal good within reach, the most profit a ton first. */
function runsNear(systems: StarSystem[], now: number): Run[] {
	const cheapest = new Map<GoodId, Quote>();
	const dearest = new Map<GoodId, Quote>();
	for (const system of systems) {
		if (effectsIn(system.id, now).closed) continue;
		for (const port of system.objects)
			for (const [id, level] of Object.entries(marketOf(port))) {
				const good = id as GoodId;
				if (isContraband(good, system.faction) || GOODS[good].illegal || onlyBought(good)) continue;
				const quote = { system, port, price: priceOf(good, level, priceShift(port, good, now)) };
				if (quote.price < (cheapest.get(good)?.price ?? Infinity)) cheapest.set(good, quote);
				if (quote.price > (dearest.get(good)?.price ?? 0)) dearest.set(good, quote);
			}
	}
	return [...cheapest]
		.map(([good, from]) => ({ good, from, to: dearest.get(good)! }))
		.filter(({ from, to }) => to.price > from.price)
		.sort((a, b) => b.to.price - b.from.price - (a.to.price - a.from.price));
}

/**
 * The five things to overhear in a bar, from the least useful to the most: two bits of small talk,
 * where a well-known pilot was last seen and where they're off to, an event or a price nearby, and the best trade run
 * around with its prices. Small talk fills in for whatever there isn't. The same for everyone
 * until the talk moves on.
 */
export function newsAt(system: StarSystem, port: SystemObject, turn: number): Said[] {
	const now = turn * NEWS_MS;
	const random = seededRandom(hashText(`news:${port.id}:${turn}`));
	const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)];
	const near = systemsNear(system, NEWS_REACH);
	const known = new Map(near.map(({ system }) => [system.id, system]));
	known.set(system.id, system);

	// Goes through all the small talk before any of it comes around again.
	let next = hashText(port.id) + turn * THINGS_HEARD;
	const smallTalk = (): Said => ({
		text: SMALL_TALK[next++ % SMALL_TALK.length],
		kind: null,
		systems: []
	});

	const close = near.flatMap(({ system, jumps }) => (jumps <= TRADE_REACH ? [system] : []));
	const run = pick(runsNear([...new Set([system, ...close])], now).slice(0, BEST_RUNS));

	const seen = roamersAt(now).filter(({ system }) => known.has(system.id));
	const roamer = seen.length ? pick(seen) : null;

	const events = eventsAt(now).filter((event) => known.has(event.system));
	const event = events.length ? pick(events) : null;
	const deals = close.flatMap((place) =>
		place.objects.flatMap((there) =>
			Object.entries(marketOf(there)).flatMap(([good, level]) =>
				level === 'medium' || good === run?.good
					? []
					: [{ place, there, good: good as GoodId, level }]
			)
		)
	);
	const deal = deals.length ? pick(deals) : null;

	return [
		smallTalk(),
		smallTalk(),
		roamer
			? {
					text: `${roamer.roamer.pilot.name} was seen in ${roamer.system.name} not long ago${roamer.next ? `, and was off to ${roamer.next.name} next` : ''}.`,
					kind: 'sighting',
					systems: [roamer.system.id, ...(roamer.next ? [roamer.next.id] : [])]
				}
			: smallTalk(),
		event
			? {
					text: fill(pick(EVENT_EFFECTS[event.kind].news), {
						system: known.get(event.system)!.name
					}),
					kind: 'event',
					systems: [event.system]
				}
			: deal
				? {
						text: fill(pick(TIPS[deal.level]), {
							good: GOODS[deal.good].name.toLowerCase(),
							port: deal.there.name,
							system: deal.place.name
						}),
						kind: 'price',
						systems: [deal.place.id]
					}
				: smallTalk(),
		run
			? {
					text: fill(pick(RUNS), {
						good: GOODS[run.good].name.toLowerCase(),
						from: run.from.port.name,
						fromSystem: run.from.system.name,
						buy: formatCredits(run.from.price),
						to: run.to.port.name,
						toSystem: run.to.system.name,
						sell: formatCredits(run.to.price)
					}),
					kind: 'run',
					systems: [...new Set([run.from.system.id, run.to.system.id])]
				}
			: smallTalk()
	];
}

/** What each of the things in `newsAt` is said in, or null for Common. */
export function tonguesAt(port: SystemObject, turn: number): (LanguageId | null)[] {
	const random = seededRandom(hashText(`tongues:${port.id}:${turn}`));
	const faction = portFaction(port);
	return FOREIGN.map((chance) => {
		const foreign = random() < chance;
		const local = random() < LOCAL;
		const other = LANGUAGE_IDS[Math.floor(random() * LANGUAGE_IDS.length)];
		if (!foreign) return null;
		return local && faction ? SPEECH[faction].language : other;
	});
}

/** Whether a turn of the talk is one the pilot can have heard just now, or up to an hour ago. */
const isLately = (turn: number, now: number) =>
	// A pilot's clock can be a little ahead of the server's.
	turn <= turnAt(now) + 1 && turn >= turnAt(now) - NOTE_TURNS;

/** The talk a pilot has sat through that's still going around. */
export const remembered = (talk: HeardTalk[], now: number): HeardTalk[] =>
	talk.filter(({ turn }) => turn >= turnAt(now) && isLately(turn, now));

/** What a pilot remembers once they've heard all the talk in a bar, or null if that can't be. */
export function hearOut(
	talk: HeardTalk[],
	{ port, turn }: { port: string; turn: unknown },
	now: number
): HeardTalk[] | null {
	const still = remembered(talk, now);
	if (!Number.isInteger(turn) || !isLately(turn as number, now)) return null;
	if (still.some((heard) => heard.port === port)) return null;
	return [...still, { port, turn: turn as number }];
}

/** Reads the talk a saved pilot has heard. */
export const readTalk = (value: unknown): HeardTalk[] =>
	Array.isArray(value)
		? value.flatMap((heard) =>
				typeof heard?.port === 'string' && Number.isInteger(heard.turn)
					? [{ port: heard.port, turn: heard.turn }]
					: []
			)
		: [];

export const noteId = (port: SystemObject, turn: number, line: number): string =>
	`${port.id}:${turn}:${line}`;

/**
 * Something said in a port's bar as a note, or null if it wasn't said lately. Small talk only makes
 * one in another language, as the pilot can't tell that it's small talk.
 */
export function noteFrom(
	system: StarSystem,
	port: SystemObject,
	{ turn, line }: { turn: unknown; line: unknown },
	now: number
): Omit<BarNote, 'day'> | null {
	if (!Number.isInteger(turn) || !Number.isInteger(line)) return null;
	const [said, index] = [turn as number, line as number];
	if (!isLately(said, now)) return null;
	const news = newsAt(system, port, said)[index];
	const language = tonguesAt(port, said)[index];
	if (!news || (!news.kind && !language)) return null;
	return {
		id: noteId(port, said, index),
		kind: news.kind ?? 'talk',
		text: news.text,
		language,
		translated: false,
		systems: news.systems,
		where: `${port.name}, ${system.name}`
	};
}
