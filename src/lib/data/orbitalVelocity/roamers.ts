import { between, hashText, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import type { RoamerMove, StarSystem } from '$lib/types/orbitalVelocity';
import { MERCHANT } from './cosmetics';
import { regionOf } from './regions';
import { SPECIAL_PILOTS, type SpecialPilot } from './specialPilots';
import { findSystem, SYSTEMS } from './systems';

/** A named pilot who travels from system to system and is only ever found where they are. */
export interface Roamer {
	pilot: SpecialPilot;
	/** IDs of the regions they keep to. Anywhere if left out. */
	regions?: string[];
	secretive?: boolean;
}

/** Seconds a pilot stays in a system before moving on, shortest and longest. */
export const ROAMER_STAY: [number, number] = [600, 1500];
/** The last share of a stay, once they've picked where to go next. */
const PLANNING = 0.5;
/** Milliseconds from leaving one system to arriving in the next. */
export const ROAMER_JUMP = 8_000;
/** Seconds before the end of a stay that their ship heads out. */
export const DEPARTURE = 90;
/** Each roamer starts the day somewhere new, so working out where they are never takes long. */
const DAY = 24 * 3600_000;

const travelling = (id: string, regions?: string[]): Roamer[] => {
	const pilot = SPECIAL_PILOTS.find((one) => one.id === id);
	return pilot ? [{ pilot, regions }] : [];
};

/** The named pilots who are always out travelling, never picked at random for a system. */
export const ROAMERS: Roamer[] = [
	...travelling('lefty-the-dingo', ['gutter']),
	...travelling('the-duchess', ['inner', 'hallam-reach']),
	...travelling('the-commodore', ['cordon', 'inner']),
	...travelling('doctor-lumen', ['shoals', 'inner']),
	...travelling('two-penny-joe'),
	...travelling('admiral-merrow'),
	...travelling(MERCHANT).map((roamer) => ({ ...roamer, secretive: true }))
];

export interface RoamerPlace {
	roamer: Roamer;
	/** Where they are, or are leaving while they jump. */
	system: StarSystem;
	/** Where they came from, if anywhere today. */
	previous: StarSystem | null;
	/** Where they go next, once they've picked. */
	next: StarSystem | null;
	/** Staying, picked where to go, or in hyperspace. */
	phase: 'staying' | 'planning' | 'jumping';
	/** When they arrived, and when they leave or, while jumping, arrive. Milliseconds since 1970. */
	since: number;
	until: number;
	/** How far through the jump, 0 to 1. */
	progress: number;
}

/** When a roamer is in a system, in milliseconds since 1970. */
export interface RoamerStop {
	system: StarSystem;
	since: number;
	until: number;
}

/** One stay in a system: when it starts and ends, and where they go after. */
interface Leg {
	system: StarSystem;
	previous: StarSystem | null;
	start: number;
	leaves: number;
	next: StarSystem;
}

const allowed = ({ regions }: Roamer, { id, traffic }: StarSystem) =>
	!!traffic && (!regions || regions.includes(regionOf(id)?.id ?? ''));

/** Each roamer's stays so far today, so any time can be looked up without walking from the start again. */
const walks = new Map<string, { from: number; random: Random; legs: Leg[] }>();

/** Where admins have sent them, by pilot. */
let moves: Record<string, RoamerMove> = {};

export function setRoamers(changed: Record<string, RoamerMove>): void {
	moves = changed;
}

function onward(roamer: Roamer, random: Random, from: StarSystem, previous: StarSystem | null) {
	if (roamer.secretive) {
		const places = SYSTEMS.filter((to) => to !== from && allowed(roamer, to));
		return places[Math.floor(random() * places.length)] ?? from;
	}
	const links = from.links.flatMap((id) => findSystem(id) ?? []);
	const kept = links.filter((to) => allowed(roamer, to));
	// Someone who was sent outside their regions wanders until they're back in them.
	const options =
		kept.length || allowed(roamer, from) ? kept : links.filter(({ traffic }) => !!traffic);
	// Going straight back is less likely, so they wander rather than pace.
	const fresh = options.filter((to) => to !== previous);
	const choices = fresh.length && random() < 0.85 ? fresh : options;
	return choices[Math.floor(random() * choices.length)] ?? from;
}

function legAfter(roamer: Roamer, random: Random, leg: Leg): Leg {
	const start = leg.leaves + ROAMER_JUMP;
	const leaves = start + between(random, ROAMER_STAY) * 1000;
	return {
		system: leg.next,
		previous: leg.system,
		start,
		leaves,
		next: onward(roamer, random, leg.next, leg.system)
	};
}

function firstLeg(roamer: Roamer, day: number): { random: Random; leg: Leg } | null {
	const random = seededRandom(hashText(roamer.pilot.id) ^ Math.imul(day, 2654435761));
	const places = SYSTEMS.filter((system) => allowed(roamer, system));
	if (!places.length) return null;
	const system = places[Math.floor(random() * places.length)];
	const start = day * DAY;
	const leaves = start + between(random, ROAMER_STAY) * 1000 * random();
	return {
		random,
		leg: { system, previous: null, start, leaves, next: onward(roamer, random, system, null) }
	};
}

/** The first stay after an admin sent a roamer somewhere. */
function movedLeg(roamer: Roamer, system: StarSystem, start: number): { random: Random; leg: Leg } {
	const random = seededRandom(hashText(`${roamer.pilot.id}:${start}`));
	const leaves = start + between(random, ROAMER_STAY) * 1000;
	return {
		random,
		leg: { system, previous: null, start, leaves, next: onward(roamer, random, system, null) }
	};
}

/**
 * Where a roamer is at a time. Everyone works out the same place from the clock alone, or for the
 * day after an admin sent them somewhere, from that.
 */
export function roamerAt(roamer: Roamer, now: number): RoamerPlace | null {
	const move = moves[roamer.pilot.id];
	if (move && !move.system) return null;
	const sent = move && now >= move.at && now < move.at + DAY ? findSystem(move.system) : null;
	const day = Math.floor(now / DAY);
	const from = sent ? move.at : day * DAY;
	let walk = walks.get(roamer.pilot.id);
	if (!walk || walk.from !== from) {
		const first = sent ? movedLeg(roamer, sent, from) : firstLeg(roamer, day);
		if (!first) return null;
		walk = { from, random: first.random, legs: [first.leg] };
		walks.set(roamer.pilot.id, walk);
	}
	const { legs, random } = walk;
	while (now >= legs[legs.length - 1].leaves + ROAMER_JUMP)
		legs.push(legAfter(roamer, random, legs[legs.length - 1]));
	let at = legs.length - 1;
	while (at > 0 && legs[at].start > now) at--;
	const { system, previous, next, start, leaves } = legs[at];
	if (now >= leaves)
		return {
			roamer,
			system,
			previous,
			next,
			phase: 'jumping',
			since: leaves,
			until: leaves + ROAMER_JUMP,
			progress: (now - leaves) / ROAMER_JUMP
		};
	const planning = now >= leaves - (leaves - start) * PLANNING;
	return {
		roamer,
		system,
		previous,
		next: planning ? next : null,
		phase: planning ? 'planning' : 'staying',
		since: start,
		until: leaves,
		progress: 0
	};
}

/** When a roamer starts over somewhere new: at midnight UTC, or a day after an admin sent them somewhere. */
function restartsAt(roamer: Roamer, now: number): number {
	const move = moves[roamer.pilot.id];
	return move?.system && now >= move.at && now < move.at + DAY
		? move.at + DAY
		: (Math.floor(now / DAY) + 1) * DAY;
}

/** The stay a roamer is in at a time, or is jumping to, and the ones after it. */
export function roamerStops(roamer: Roamer, now: number, count = 4): RoamerStop[] {
	const stops: RoamerStop[] = [];
	let at = now;
	while (stops.length < count) {
		const place = roamerAt(roamer, at);
		if (!place) break;
		const { system, phase } = place;
		const until = Math.min(place.until, restartsAt(roamer, at));
		const since = stops.length ? Math.max(place.since, at) : place.since;
		if (phase !== 'jumping') stops.push({ system, since, until });
		at = until;
	}
	return stops;
}

/** Where every roamer is at a time. */
export const roamersAt = (now: number): RoamerPlace[] =>
	ROAMERS.flatMap((roamer) => roamerAt(roamer, now) ?? []);

/** The roamers in a system at a time, not counting those jumping out of it. */
export const roamersIn = (systemId: string, now: number): RoamerPlace[] =>
	roamersAt(now).filter(({ system, phase }) => system.id === systemId && phase !== 'jumping');

export const isRoamer = (pilotId: string) => ROAMERS.some(({ pilot }) => pilot.id === pilotId);
