import { between, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type {
	SystemEvent,
	SystemEventId,
	SystemEventKind,
	SystemTraffic
} from '$lib/types/orbitalVelocity';
import { isRaided, regionOf } from './regions';
import { SYSTEMS } from './systems';

export const EVENT_KINDS: Record<SystemEventId, SystemEventKind> = {
	'civil-war': {
		name: 'Civil war',
		description:
			'Two halves of the local government are shooting at each other. Each says the other started it.',
		tone: 'danger',
		groups: { 'military-patrols': 3, 'attack-raiders': 1.5 },
		busy: 1.4,
		regions: ['core', 'maker', 'military', 'free'],
		hours: [3, 6],
		weight: 1
	},
	'pirate-raid': {
		name: 'Pirate raid',
		description: 'A gang has come in from the Gutter to see what isn’t bolted down.',
		tone: 'danger',
		groups: { 'attack-raiders': 4 },
		regions: ['core', 'maker', 'frontier', 'farm', 'free', 'science'],
		hours: [1, 3],
		weight: 2
	},
	blockade: {
		name: 'Blockade',
		description: 'The navy has closed the lanes and is checking everyone’s paperwork, slowly.',
		tone: 'warning',
		groups: { 'military-patrols': 4, 'capital-fleets': 1 },
		regions: ['core', 'maker', 'military'],
		hours: [2, 5],
		weight: 1.5
	},
	'gold-rush': {
		name: 'Rush on the rocks',
		description:
			'Someone found something shiny in the asteroids, and now everyone is here with a drill.',
		tone: 'calm',
		groups: { miners: 4, 'traders-light': 1 },
		busy: 1.3,
		regions: ['core', 'frontier', 'maker', 'free'],
		hours: [2, 6],
		weight: 1.5
	},
	festival: {
		name: 'Festival',
		description:
			'A week-long party squeezed into an afternoon. The liners are full and parking is hopeless.',
		tone: 'calm',
		groups: { passengers: 4 },
		busy: 1.3,
		regions: ['core', 'maker', 'farm', 'free'],
		hours: [2, 4],
		weight: 1
	},
	quarantine: {
		name: 'Quarantine',
		description:
			'Something is going round. Fewer ships are coming in, and the ones that do get looked at.',
		tone: 'warning',
		groups: { 'military-patrols': 1.5 },
		busy: 0.6,
		regions: ['core', 'maker', 'frontier', 'farm'],
		hours: [2, 5],
		weight: 0.7
	},
	'ion-storm': {
		name: 'Ion storm',
		description: 'Static on every channel. Most pilots wait it out somewhere else.',
		tone: 'warning',
		groups: {},
		busy: 0.4,
		regions: ['lawless', 'frontier', 'military', 'science'],
		hours: [1, 4],
		weight: 1
	}
};

/** Events are drawn up for each of these, and none lasts longer than two of them. */
const WINDOW = 3 * 3600_000;
/** How many start in each window. */
const PER_WINDOW: [number, number] = [5, 10];

const pickByWeight = <T>(random: Random, options: [T, number][]): T | undefined => {
	let roll = random() * options.reduce((sum, [, weight]) => sum + weight, 0);
	for (const [option, weight] of options) if ((roll -= weight) < 0) return option;
	return options.at(-1)?.[0];
};

/** The last few windows' events, as they're asked for many times a second. */
const drawnUp = new Map<number, SystemEvent[]>();

/** The events that start in one window, the same for everyone. */
function startingIn(window: number): SystemEvent[] {
	const known = drawnUp.get(window);
	if (known) return known;
	const events = drawUp(window);
	drawnUp.set(window, events);
	for (const old of drawnUp.keys()) if (old < window - 8) drawnUp.delete(old);
	return events;
}

function drawUp(window: number): SystemEvent[] {
	const random = seededRandom(window * 2246822519);
	const count = Math.floor(between(random, [PER_WINDOW[0], PER_WINDOW[1] + 1]));
	const kinds = Object.entries(EVENT_KINDS) as [SystemEventId, SystemEventKind][];
	const events: SystemEvent[] = [];
	for (let i = 0; i < count; i++) {
		const kind = pickByWeight(
			random,
			kinds.map(([id, { weight }]): [SystemEventId, number] => [id, weight])
		);
		if (!kind) continue;
		const places = SYSTEMS.filter(
			({ id, traffic }) =>
				!!traffic &&
				EVENT_KINDS[kind].regions.includes(regionOf(id)?.kind ?? 'core') &&
				(kind !== 'pirate-raid' || isRaided(id)) &&
				!events.some(({ system }) => system === id)
		);
		const system = places[Math.floor(random() * places.length)];
		const start = window * WINDOW + random() * WINDOW;
		const hours = between(random, EVENT_KINDS[kind].hours);
		if (system)
			events.push({
				id: `${window}-${i}`,
				kind,
				system: system.id,
				start: Math.round(start),
				end: Math.round(start + hours * 3600_000)
			});
	}
	return events;
}

/** Admins' own events, and the clock's that they changed. */
let changed: SystemEvent[] = [];

export function setEvents(events: SystemEvent[]): void {
	changed = events;
}

/** Every event going on at some point between two times, in milliseconds since 1970. */
export function eventsBetween(from: number, to: number): SystemEvent[] {
	const first = Math.floor(from / WINDOW) - 2;
	const windows = Array.from({ length: Math.floor(to / WINDOW) - first + 1 }, (_, i) => first + i);
	return [
		...windows.flatMap(startingIn).filter(({ id }) => !changed.some((event) => event.id === id)),
		...changed
	].filter(({ start, end }) => start < end && start <= to && from < end);
}

/** Every event going on at a time, in milliseconds since 1970. */
export const eventsAt = (now: number): SystemEvent[] => eventsBetween(now, now);

const heldEvents = new Map<string, SystemEventId[]>();

export function holdEvents(systemId: string, kinds: SystemEventId[]): void {
	heldEvents.set(systemId, kinds);
}

export function eventsIn(systemId: string, now: number): SystemEvent[] {
	const held = (heldEvents.get(systemId) ?? []).map((kind) => ({
		id: `held-${kind}`,
		kind,
		system: systemId,
		start: now,
		end: Infinity
	}));
	return [...held, ...eventsAt(now).filter(({ system }) => system === systemId)];
}

/** A system's traffic with what its events bring. */
export function trafficDuring(
	traffic: SystemTraffic,
	systemId: string,
	now: number
): SystemTraffic {
	const kinds = eventsIn(systemId, now).map(({ kind }) => EVENT_KINDS[kind]);
	if (!kinds.length) return traffic;
	const groups = { ...traffic.groups };
	for (const kind of kinds)
		for (const [id, weight] of Object.entries(kind.groups) as [keyof typeof groups, number][])
			groups[id] = (groups[id] ?? 0) + weight;
	const busy = kinds.reduce((times, { busy = 1 }) => times * busy, 1);
	return { ...traffic, groups, most: Math.max(1, Math.round(traffic.most * busy)) };
}
