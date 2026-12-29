import type {
	ArtifactId,
	CrewId,
	DeedId,
	GoodId,
	LicenseId,
	Mission,
	PilotSave,
	RecordId,
	ShipClassId,
	StampId
} from '$lib/types/orbitalVelocity';
import type { LogEntry, LogFilter, LogKind } from '$lib/types/ovLog';
import { SHARKS } from './arcadian';
import { CARD_GAME } from './arcadianCards';
import { ARTIFACTS } from './artifacts';
import { CREW } from './crew';
import { DEEDS } from './deeds';
import { isDissonant } from './dissonant';
import { formatCredits, GOOD_IDS, GOODS } from './goods';
import { ratingOf, RATINGS } from './law';
import { isObject } from './lookTuning';
import { LICENSES } from './prices';
import { isShipClass, SHIPS } from './ships';
import { STAR_STAMPS, stampName } from './stamps';
import { surveyedPlanet } from './survey';
import { findSystem } from './systems';
import { portNamed } from './tribute';

type Group = Exclude<LogFilter, 'all' | 'firsts'>;

/** Which part of the log each kind belongs to, and whether it's always worth looking back on. */
export const LOG_KINDS: Record<LogKind, { group?: Group; big?: true }> = {
	start: { group: 'trips', big: true },
	begin: {},
	jump: { group: 'trips' },
	land: { group: 'trips' },
	kill: { group: 'fights' },
	lost: { group: 'fights' },
	dark: { group: 'fights' },
	board: { group: 'fights' },
	rob: { group: 'fights' },
	capture: { group: 'fights' },
	hire: { group: 'work' },
	'escort-lost': { group: 'fights' },
	tribute: { group: 'fights', big: true },
	done: { group: 'work' },
	failed: { group: 'work' },
	quit: { group: 'work' },
	buy: { group: 'work' },
	sell: { group: 'work' },
	ship: { group: 'work', big: true },
	license: { group: 'work', big: true },
	survey: { group: 'trips' },
	fish: { group: 'work' },
	fined: { group: 'work' },
	jail: {},
	free: {},
	arena: { group: 'fights' },
	shark: { big: true },
	crew: { big: true },
	artifact: { group: 'trips', big: true },
	stamp: { group: 'trips', big: true },
	rating: { group: 'fights', big: true },
	deed: { big: true }
};

export const LOG_FILTERS: { id: LogFilter; label: string }[] = [
	{ id: 'all', label: 'Everything' },
	{ id: 'trips', label: 'Trips' },
	{ id: 'fights', label: 'Fights' },
	{ id: 'work', label: 'Work' },
	{ id: 'firsts', label: 'Firsts and big days' }
];

export const isBig = ({ what, first }: LogEntry): boolean => !!first || !!LOG_KINDS[what].big;

export const isIn = (entry: LogEntry, filter: LogFilter): boolean =>
	filter === 'all' || (filter === 'firsts' ? isBig(entry) : LOG_KINDS[entry.what].group === filter);

/** Kinds that add up on one line while the same thing keeps happening. */
const ADDS_UP: LogKind[] = ['kill', 'board', 'rob', 'buy', 'sell', 'fish'];

const sum = (one?: number, other?: number) => (one ?? 0) + (other ?? 0) || undefined;

/** An entry without the parts that are empty. */
const tidy = (entry: LogEntry): LogEntry =>
	Object.fromEntries(
		Object.entries(entry).filter(([, value]) => value !== undefined)
	) as unknown as LogEntry;

/** A log with one more entry, or with its last one counted up if it's more of the same. */
export function logged(log: LogEntry[], entry: LogEntry): LogEntry[] {
	const last = log.at(-1);
	const same =
		last &&
		!last.first &&
		!entry.first &&
		ADDS_UP.includes(entry.what) &&
		(['what', 'day', 'at', 'name', 'ship'] as const).every((key) => last[key] === entry[key]);
	if (!same) return [...log, tidy(entry)];
	const more = tidy({
		...last,
		times: (last.times ?? 1) + (entry.times ?? 1),
		tons: sum(last.tons, entry.tons),
		credits: sum(last.credits, entry.credits)
	});
	return [...log.slice(0, -1), more];
}

/** A log with the missions that have just been finished or failed. */
export function withMissions(
	{ log, day, record }: Pick<PilotSave, 'log' | 'day' | 'record'>,
	done: Mission[],
	failed: Mission[]
): LogEntry[] {
	return [
		...log,
		...done.map(({ title, pay }, index) =>
			tidy({
				day,
				what: 'done',
				name: title,
				credits: pay || undefined,
				first: !index && !record.missionsDone ? true : undefined
			})
		),
		...failed.map(({ title }): LogEntry => ({ day, what: 'failed', name: title }))
	];
}

const WHEREABOUTS: LogKind[] = ['start', 'begin', 'jump', 'land', 'lost'];

/** Whether a pilot is still at the port their log last put them at, as after loading the game there. */
function stillAt(log: LogEntry[], port: string): boolean {
	const last = log.findLast(({ what }) => WHEREABOUTS.includes(what));
	return !!last && last.what !== 'jump' && last.what !== 'lost' && last.at === port;
}

type Found = Omit<LogEntry, 'day'>;

/** Where a pilot went, going by what a change to their save added. */
function trips(before: PilotSave, next: PilotSave, grew: (id: RecordId) => number): Found[] {
	const found: Found[] = [];
	const isNew = !before.visited.includes(next.system) && next.visited.includes(next.system);
	if (grew('jumps') || isNew)
		found.push({ what: 'jump', at: next.system, first: isNew || undefined });
	const { landed } = next;
	if (landed && grew('landings') && !stillAt(before.log, landed)) {
		const stamp: StampId = `port:${landed}`;
		const first = stamp in next.stamps && !(stamp in before.stamps);
		found.push({ what: 'land', at: landed, first: first || undefined });
	}
	return found;
}

/** Everything else a change to a pilot's save says about what happened to them. */
function events(
	before: PilotSave,
	next: PilotSave,
	grew: (id: RecordId) => number,
	destroyed?: ShipClassId
): Found[] {
	const at = next.system;
	const port = next.landed ?? undefined;
	const found: Found[] = [];
	const count = (id: RecordId, entry: Found) => {
		const times = grew(id);
		if (!times) return;
		found.push({
			...entry,
			times: times > 1 ? times : undefined,
			first: before.record[id] ? undefined : true
		});
	};
	const added = <Id extends string>(what: LogKind, had: readonly Id[], has: readonly Id[]) => {
		for (const name of has) if (!had.includes(name)) found.push({ what, name });
	};

	count('shipsDestroyed', { what: 'kill', at, ship: destroyed });
	count('shipsBoarded', { what: 'board', at });
	count('shipsRobbed', { what: 'rob', at });
	if (grew('timesDisabled')) found.push({ what: 'dark', at });
	if (grew('timesDestroyed'))
		found.push({
			what: 'lost',
			at,
			ship: before.ship.shipClass,
			name: next.loss?.report.killer?.name
		});

	if (!before.quest === !next.quest) {
		const had = new Set(before.escorts.map(({ id }) => id));
		for (const { id, kind, name, shipClass } of next.escorts)
			if (!had.has(id))
				found.push({ what: kind === 'captured' ? 'capture' : 'hire', name, ship: shipClass });
		if (grew('escortsLost'))
			for (const { id, name, disabled } of before.escorts) {
				const now = next.escorts.find((one) => one.id === id);
				if (!disabled && (!now || now.disabled)) found.push({ what: 'escort-lost', at, name });
			}
	}

	for (const [id, what, credits] of [
		['tonsBought', 'buy', 'tradeSpent'],
		['tonsSold', 'sell', 'tradeEarned']
	] as const) {
		const tons = grew(id);
		const good = GOOD_IDS.find((one) => {
			const change = (next.cargo[one] ?? 0) - (before.cargo[one] ?? 0);
			return what === 'buy' ? change > 0 : change < 0;
		});
		if (tons && good)
			found.push({
				what,
				at: port,
				name: good,
				tons,
				credits: grew(credits) || undefined,
				first: before.record[id] ? undefined : true
			});
	}
	if (grew('shipsBought')) found.push({ what: 'ship', at: port, ship: next.ship.shipClass });
	count('fishCaught', { what: 'fish', at });
	if (grew('timesFined'))
		found.push({ what: 'fined', at, credits: grew('finesPaid') || undefined });
	if (!before.sentence && next.sentence) found.push({ what: 'jail', at: port });
	if (before.sentence && !next.sentence) found.push({ what: 'free' });
	if (grew('arenaScore')) found.push({ what: 'arena', times: next.record.arenaScore });

	for (const id of next.surveys)
		if (!before.surveys.includes(id))
			found.push({ what: 'survey', name: id, first: before.surveys.length ? undefined : true });
	added('license', before.licenses, next.licenses);
	added('tribute', before.dominated, next.dominated);
	added('shark', Object.keys(before.cards.beaten), Object.keys(next.cards.beaten));
	added('crew', Object.keys(before.crew.days), Object.keys(next.crew.days));
	added('artifact', before.artifacts, next.artifacts);
	added(
		'stamp',
		Object.keys(before.stamps),
		Object.keys(next.stamps).filter((id) => id.startsWith('star:'))
	);
	const { level } = ratingOf(next.record);
	if (level > ratingOf(before.record).level) found.push({ what: 'rating', times: level });
	added('deed', before.deeds, next.deeds);
	return found.filter(({ what, name }) => what !== 'shark' || sharkNamed(name));
}

/**
 * A pilot's save after a change to it, with what happened written in their log. `destroyed` is the
 * class of a ship they just destroyed. Entries that are in `next` already, such as finished
 * missions, go after getting to where they were finished. Nothing in it says where in dissonant
 * space a pilot was.
 */
export function withLog(before: PilotSave, next: PilotSave, destroyed?: ShipClassId): PilotSave {
	const grew = (id: RecordId) => Math.max(0, (next.record[id] ?? 0) - (before.record[id] ?? 0));
	const { day } = next;
	const lost = isDissonant(next.system);
	const went = lost ? [] : trips(before, next, grew);
	const rest = events(before, next, grew, destroyed).map((entry) =>
		lost ? { ...entry, at: undefined } : entry
	);
	if (!went.length && !rest.length) return next;
	const written = next.log.slice(before.log.length);
	let log = went.length ? next.log.slice(0, before.log.length) : next.log;
	for (const entry of went) log = logged(log, { day, ...entry });
	if (went.length) log = [...log, ...written];
	for (const entry of rest) log = logged(log, { day, ...entry });
	return { ...next, log };
}

/** How many entries at the start of two versions of a log are the same. */
export function sameUntil(before: LogEntry[], next: LogEntry[]): number {
	let at = Math.min(before.length, next.length);
	while (at && before[at - 1] !== next[at - 1]) at--;
	return at;
}

const isKind = (value: unknown): value is LogKind =>
	typeof value === 'string' && Object.hasOwn(LOG_KINDS, value);
const amount = (value: unknown) =>
	typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : undefined;
const text = (value: unknown) => (typeof value === 'string' && value ? value : undefined);

/** Reads the log in a save. One from before there were logs starts on the day it's read. */
export function readLog(value: unknown, day: number, landed: string | null): LogEntry[] {
	if (!Array.isArray(value)) return [tidy({ day, what: 'begin', at: landed ?? undefined })];
	return value.flatMap((entry): LogEntry[] => {
		if (!isObject(entry) || !isKind(entry.what)) return [];
		const on = amount(entry.day);
		if (!on) return [];
		return [
			tidy({
				day: Math.floor(on),
				what: entry.what,
				at: text(entry.at),
				name: text(entry.name),
				ship: isShipClass(entry.ship) ? entry.ship : undefined,
				times: amount(entry.times),
				tons: amount(entry.tons),
				credits: amount(entry.credits),
				first: entry.first === true ? true : undefined
			})
		];
	});
}

const sharkNamed = (id: unknown) => SHARKS.find((shark) => shark.id === id)?.name;
const placeNamed = (id?: string) => findSystem(id)?.name ?? portNamed(id)?.name;
const named = <Id extends string>(from: Record<Id, { name?: string }>, id?: string) =>
	id && Object.hasOwn(from, id) ? from[id as Id].name : undefined;

const an = (name: string) => `${/^(?!One)[AEIOU]/i.test(name) ? 'an' : 'a'} ${name}`;
const lower = (name: string) => name.charAt(0).toLowerCase() + name.slice(1);

/** An entry as a line to read. Things that have left the game since are named in general. */
export function lineOf({
	what,
	at,
	name = '',
	ship,
	times = 1,
	tons = 0,
	credits = 0
}: LogEntry): string {
	const place = placeNamed(at);
	const inPlace = place ? ` in ${place}` : '';
	const atPlace = place ? ` at ${place}` : '';
	const shipClass = ship && SHIPS[ship].name;
	const aShip = shipClass ? an(shipClass) : 'a ship';
	const paid = credits ? ` for ${formatCredits(credits)}` : '';
	const load = `${tons.toLocaleString('en-US')} t of ${lower(named(GOODS, name as GoodId) ?? 'goods')}`;
	switch (what) {
		case 'start':
			return `First day as a pilot, with ${aShip}${atPlace}.`;
		case 'begin':
			return 'Started keeping a log.';
		case 'jump':
			return `Jumped to ${place ?? 'another system'}.`;
		case 'land':
			return `Landed at ${place ?? 'a port'}.`;
		case 'kill':
			return times > 1
				? `Destroyed ${times} ships${inPlace}${shipClass ? `, ${shipClass} class` : ''}.`
				: `Destroyed ${aShip}${inPlace}.`;
		case 'lost':
			return `Lost the ${shipClass ?? 'ship'}${inPlace}${name ? ` to ${name}` : ''}.`;
		case 'dark':
			return `The ship lost all power${inPlace}.`;
		case 'board':
			return `Boarded ${times > 1 ? `${times} ships` : 'a ship'}${inPlace}.`;
		case 'rob':
			return `Made ${times > 1 ? `${times} ships hand over their` : 'a ship hand over its'} cargo${inPlace}.`;
		case 'capture':
			return `Captured the ${name || 'ship'}${shipClass && shipClass !== name ? `, ${an(shipClass)}` : ''}.`;
		case 'hire':
			return `Took on ${name || 'someone'} as an escort${shipClass ? `, flying ${an(shipClass)}` : ''}.`;
		case 'escort-lost':
			return `Lost ${name || 'an escort'}${inPlace}.`;
		case 'tribute':
			return `Made ${placeNamed(name) ?? 'a station'} pay tribute.`;
		case 'done':
			return `Finished “${name}”${paid}.`;
		case 'failed':
			return `Failed “${name}”.`;
		case 'quit':
			return `Gave up on “${name}”.`;
		case 'buy':
			return `Bought ${load}${paid}${atPlace}.`;
		case 'sell':
			return `Sold ${load}${paid}${atPlace}.`;
		case 'ship':
			return `Bought ${aShip}${atPlace}.`;
		case 'license':
			return `Got the ${named(LICENSES, name as LicenseId) ?? 'license'}.`;
		case 'survey':
			return `Surveyed ${surveyedPlanet(name)?.name ?? 'a planet'}.`;
		case 'fish':
			return `Caught ${times > 1 ? `${times} space fish` : 'a space fish'}${inPlace}.`;
		case 'fined':
			return `Got caught with contraband${inPlace}${credits ? ` and paid a fine of ${formatCredits(credits)}` : ''}.`;
		case 'jail':
			return `Got arrested${atPlace}.`;
		case 'free':
			return 'Got out of the prison colony.';
		case 'arena':
			return `Scored ${times.toLocaleString('en-US')} points in the arena, a new best.`;
		case 'shark':
			return `Beat ${sharkNamed(name) ?? 'a card shark'} at ${CARD_GAME}.`;
		case 'crew':
			return `${named(CREW, name as CrewId) ?? 'Someone'} joined the crew.`;
		case 'artifact':
			return `Found an artifact: ${lower(named(ARTIFACTS, name as ArtifactId) ?? 'something old')}.`;
		case 'stamp':
			return `Saw ${an(lower(starNamed(name) ?? 'new kind of star'))} for the first time.`;
		case 'rating':
			return `Combat rating went up to ${RATINGS[Math.min(times, RATINGS.length - 1)].name}.`;
		case 'deed':
			return deedLine(name);
	}
}

function starNamed(id: string): string | undefined {
	const kind = id.slice('star:'.length);
	return Object.hasOwn(STAR_STAMPS, kind) ? stampName(id as StampId) : undefined;
}

function deedLine(id: string): string {
	const deed = Object.hasOwn(DEEDS, id) ? DEEDS[id as DeedId] : null;
	if (!deed) return 'Reached a milestone.';
	return deed.name ? `Achievement: ${deed.name}. ${deed.how}.` : `Milestone: ${lower(deed.how)}.`;
}

export interface LogDay {
	day: number;
	entries: LogEntry[];
}

/** A log by the day, the latest first, with each day's entries in the order they happened. */
export function daysOf(log: LogEntry[], filter: LogFilter): LogDay[] {
	const days: LogDay[] = [];
	for (const entry of log) {
		if (!isIn(entry, filter)) continue;
		const last = days.at(-1);
		if (last?.day === entry.day) last.entries.push(entry);
		else days.push({ day: entry.day, entries: [entry] });
	}
	return days.reverse();
}
