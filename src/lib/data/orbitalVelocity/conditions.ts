import type {
	GoodId,
	RegionKind,
	StarSystem,
	SystemEventId,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { nebulaStatic } from './gasClouds';
import { systemOf } from './goods';
import { regionOf } from './regions';
import { eventsIn } from './systemEvents';
import { apartWith } from './systems';

/**
 * What an event does to the system it's in, beyond the ships it brings: prices it pushes, like
 * EV Nova's disasters (`öops`), and what it does to landing, patrols, pirates and the radar.
 */
export interface EventEffects {
	/** Shares added to the price of goods, where 0.3 is 30% dearer. */
	prices?: Partial<Record<GoodId, number>>;
	/** Ports turn everyone away. */
	closed?: boolean;
	/** Every patrol scans holds. */
	scans?: boolean;
	/** Pirates come for the pilot unprovoked. */
	raid?: boolean;
	/** Static on the radar, 0 to 1. */
	interference?: number;
	/** What people in bars say about it, with {system} for where it is. */
	news: string[];
}

export const EVENT_EFFECTS: Record<SystemEventId, EventEffects> = {
	'civil-war': {
		prices: { arms: 0.6, medical: 0.4, metals: 0.25, luxuries: -0.3 },
		news: [
			'They’re shooting at each other in {system} again. Medical supplies and metals are going for silly money.',
			'Stay out of {system} unless you’re selling bandages.'
		]
	},
	'pirate-raid': {
		raid: true,
		prices: { luxuries: 0.3, electronics: 0.2 },
		news: [
			'A gang out of the Gutter is working {system}. They aren’t waiting to be provoked.',
			'Lost a friend’s cargo in {system} this morning. Raiders, all over the lanes.'
		]
	},
	blockade: {
		scans: true,
		prices: { food: 0.3, water: 0.2, stims: 0.5 },
		news: [
			'The navy has {system} shut tight. Every hold gets scanned, so carry nothing you can’t explain.',
			'Blockade at {system}. Food is short there, if your paperwork is clean.'
		]
	},
	'gold-rush': {
		prices: { ore: -0.35, machinery: 0.4, food: 0.25 },
		news: [
			'Everyone with a drill is in {system}. Ore is nearly free and nobody can get machinery.',
			'Rush on the rocks at {system}. Sell them tools, not ore.'
		]
	},
	festival: {
		prices: { luxuries: 0.45, food: 0.25, textiles: 0.2, stims: 0.4 },
		news: [
			'Festival in {system}. They’ll pay anything for luxuries, and for worse.',
			'If you’ve wine in the hold, {system} is where to take it this afternoon.'
		]
	},
	quarantine: {
		closed: true,
		prices: { medical: 0.7, food: 0.2 },
		news: [
			'{system} is under quarantine. Nobody lands, whatever they pay for medicine.',
			'Something is going round in {system}. The ports have shut.'
		]
	},
	'ion-storm': {
		interference: 0.8,
		news: [
			'Ion storm over {system}. Radar is all snow.',
			'You won’t see a thing on your instruments in {system} today.'
		]
	}
};

/** Static a region always has on the radar, like the Interference of EV Nova's systems. */
const REGION_INTERFERENCE: Partial<Record<RegionKind, number>> = { lawless: 0.3 };

/** Everything the events in a system add up to just now. */
export function effectsIn(systemId: string, now: number): Omit<EventEffects, 'news'> {
	const all: Omit<EventEffects, 'news'> = { prices: {} };
	for (const { kind } of eventsIn(systemId, now)) {
		const { prices, closed, scans, raid, interference } = EVENT_EFFECTS[kind];
		for (const [good, shift] of Object.entries(prices ?? {}) as [GoodId, number][])
			all.prices![good] = (all.prices![good] ?? 0) + shift;
		all.closed ||= closed;
		all.scans ||= scans;
		all.raid ||= raid;
		all.interference = Math.max(all.interference ?? 0, interference ?? 0);
	}
	return all;
}

/** How far an event has pushed a good's price at a port, as a share. */
export function priceShift(port: SystemObject, good: GoodId, now: number): number {
	const system = systemOf(port) ?? apartWith(port);
	return system ? (effectsIn(system.id, now).prices?.[good] ?? 0) : 0;
}

/**
 * How much static a system puts on the radar, 0 to 1, before anything on the ship clears it. `inside` is
 * how far into the system's nebula the ship is, 0 to 1.
 */
export function interferenceIn(system: StarSystem, now: number, inside = 1): number {
	const always = REGION_INTERFERENCE[regionOf(system.id)?.kind ?? 'core'] ?? 0;
	return Math.max(
		always,
		nebulaStatic(system) * inside,
		effectsIn(system.id, now).interference ?? 0
	);
}
