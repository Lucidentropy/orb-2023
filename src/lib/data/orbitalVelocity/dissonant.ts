import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import type { LinearColor, SectorId } from '$lib/types/orbitalVelocity';
import saved from './dissonantMap.json';

export const DISSONANT = {
	/** Seconds in which any ship's full shield drains away. */
	shieldSeconds: 300,
	/** Seconds it takes to gather a jump's fuel. */
	fuelSeconds: 45,
	/** How many times as often anomalies happen as in other systems. */
	anomalies: 60,
	/** How many jumps out the map shows. */
	sight: { usual: 1, explorer: 3 },
	resilient: { drain: 0.25, damage: 0.5, snow: 0.4, fuelSeconds: 20, spacing: 2 },
	/** What's left of the effects in settled systems, on top of that. */
	mild: { drain: 0.1, damage: 0.25, snow: 0.25, spacing: 3, anomalies: 5 },
	/**
	 * Seconds that systems can be picked and jumped to for and then can't, at the least and the most,
	 * and how long the whole of a fade takes: as seen from normal space, and once inside.
	 */
	fade: {
		outside: { stays: [8, 14], gone: [5, 7], takes: 3 },
		inside: { stays: [25, 35], gone: [4, 4], takes: 4 },
		/** How visible a system is when that changes. */
		picked: 0.25
	},
	/** Milliseconds between two glimpses on the map outside, and how long one lasts. */
	glimpse: { every: [180_000, 300_000], lasts: 7000 },
	/** Seconds the name stays up on arrival. */
	arrival: 4.2
};

export interface Sector {
	name: string;
	/** As it is on screen, 0 to 255. */
	color: LinearColor;
	/** How many times the usual drain. */
	drain?: number;
}

export const SECTORS: Record<SectorId, Sector> = {
	null: { name: 'Null sector', color: [150, 150, 190] },
	barren: { name: 'Barren sector', color: [235, 95, 30] },
	abyss: { name: 'Abyss sector', color: [20, 170, 190] },
	absent: { name: 'Absent sector', color: [90, 130, 255] },
	void: { name: 'Void sector', color: [70, 70, 85] },
	forsaken: { name: 'Forsaken sector', color: [235, 70, 160] },
	lacuna: { name: 'Lacuna sector', color: [230, 190, 60] },
	blank: { name: 'Blank sector', color: [120, 215, 90], drain: 2 }
};

/**
 * What can hurt a ship in each sector. Times are in seconds and sizes in pixels. Every one shows
 * for `warning` before it can hurt, and is placed so that a ship which starts to get away `react`
 * after that is clear of it by then, however slow it is.
 */
export const PERILS = {
	/** From one that's over to the next, from arriving to the first, and until it tries again when none would be fair. */
	every: [40, 70],
	first: [15, 40],
	calm: 8,
	again: 5,
	/** A hit takes the ship's full hull to this power, off the shield first. */
	damage: 0.5,
	react: 0.8,
	/** The share of the way a ship can get in the time that's left that it takes to be clear. */
	dodge: 0.6,
	/**
	 * How far from its middle a danger touches a ship, as a share of its length, and the longest a ship
	 * counts as. More of a longer one doesn't fit on screen, so only what's around its middle counts.
	 */
	body: 0.36,
	longest: 500,
	/** The least room to get away that counts as fair. */
	leastDodge: 6,
	lightning: { warning: 2.7, radius: 170, lasts: 0.6 },
	/**
	 * Burns the ship again every `warning` while it's overheated. Running the engines fills this share
	 * of its room for heat each second there, on top of what it loses.
	 */
	burn: { warning: 2.5, engines: 0.05 },
	/** `pull` is a share of what the ship can get away with, and `fastest` one of its top speed. */
	whirlpool: {
		warning: 2.7,
		radius: 70,
		pull: 0.6,
		fastest: 0.35,
		farthest: 260,
		lasts: 8,
		fades: 250
	},
	/** The copy touches the ship when it's this share of a ship's length away, or closer if that wouldn't be fair. */
	copy: { warning: 3, touch: 0.35 },
	/** `passes` is how long the first takes from where the ship's lights show it to beside the ship. */
	rocks: { warning: 3.2, radius: [70, 105], passes: 3.6, count: 3, apart: 260, lasts: 7 },
	/** Thrust before `grace` is let off. */
	pulse: { warning: 3, grace: 1.2, lasts: 0.8 },
	crack: { warning: 2.7, half: 38, length: 1500, lasts: 1.3 },
	/** `reach` is the farthest from the star's edge that a flare gets. */
	flare: { warning: 2.8, reach: 4000, lasts: 1 }
} as const;

/** The damage one hit does to a ship with this much hull when it's whole. */
export const perilDamage = (hull: number): number => hull ** PERILS.damage;

export interface DissonantPlace {
	id: string;
	name: string;
	map: { x: number; y: number };
	sector: SectorId;
	/** The IDs of the systems a jump away, the way out included. */
	lanes: string[];
	/** The ID of the system its wormhole comes out in. */
	wormhole?: string;
	/** People live there and gave it its name, so it holds still and stays on the map of whoever has been. */
	settled: boolean;
}

/** What the systems that people settled are called, by their numbers. */
const SETTLED: Record<string, string> = {
	'8293': 'Kettle',
	'9441': 'Tarry',
	'5670': 'Far Enough'
};

const idOf = (number: string) => `ds-${number}`;

/** Each way in: the system outside, and the first one past it. */
export const ENTRANCES = saved.entrances.map(([outside, inside]) => ({
	outside,
	inside: idOf(inside)
}));

export const LIVABLE = idOf(saved.livable);

export const DISSONANT_PLACES = new Map(
	(saved.systems as [string, number, number, SectorId][]).map(
		([number, x, y, sector]): [string, DissonantPlace] => [
			idOf(number),
			{
				id: idOf(number),
				name: SETTLED[number] ?? `DS-${number}`,
				map: { x, y },
				sector,
				lanes: [],
				settled: number in SETTLED
			}
		]
	)
);

for (const [a, b] of saved.lanes.map((lane) => lane.map(idOf))) {
	DISSONANT_PLACES.get(a)!.lanes.push(b);
	DISSONANT_PLACES.get(b)!.lanes.push(a);
}
for (const [a, b] of saved.wormholes.map((ends) => ends.map(idOf))) {
	DISSONANT_PLACES.get(a)!.wormhole = b;
	DISSONANT_PLACES.get(b)!.wormhole = a;
}
for (const { outside, inside } of ENTRANCES) DISSONANT_PLACES.get(inside)!.lanes.push(outside);

export const isDissonant = (id: string | null | undefined): boolean =>
	!!id && DISSONANT_PLACES.has(id);

export const isSettled = (id: string): boolean => !!DISSONANT_PLACES.get(id)?.settled;

/** Whether a system stays on the map of pilots who have been to it, as the ways in and settled ones do. */
export const staysFound = (id: string): boolean =>
	isSettled(id) || ENTRANCES.some(({ inside }) => inside === id);

export const placeIn = (sector: SectorId, inhabited = false): string =>
	[...DISSONANT_PLACES.values()].find(
		({ id, sector: own, settled }) => own === sector && id !== LIVABLE && settled === inhabited
	)!.id;

export function sectorOf(id: string): Sector | null {
	const place = DISSONANT_PLACES.get(id);
	return place ? SECTORS[place.sector] : null;
}

/** The ID of the system outside that takes the fewest jumps to get to, wormholes included. */
export function wayOut(id: string): string | null {
	const found = new Set([id]);
	for (const at of found) {
		const place = DISSONANT_PLACES.get(at);
		if (!place) return at;
		for (const next of place.lanes) found.add(next);
		if (place.wormhole) found.add(place.wormhole);
	}
	return null;
}

/** The IDs of the systems a jump away by a lane that isn't in a system's own links. */
export const hiddenLanes = (id: string): string[] =>
	DISSONANT_PLACES.get(id)?.lanes ??
	ENTRANCES.flatMap(({ outside, inside }) => (outside === id ? [inside] : []));

/** How many times the usual each effect is in a system: less for explorers, and in settled ones. */
export function easedIn(id: string, resilient = false) {
	const times = (effect: 'drain' | 'damage' | 'snow' | 'spacing') =>
		(resilient ? DISSONANT.resilient[effect] : 1) * (isSettled(id) ? DISSONANT.mild[effect] : 1);
	return {
		drain: times('drain'),
		damage: times('damage'),
		snow: times('snow'),
		spacing: times('spacing')
	};
}

/** How many times as often anomalies happen in a system as in normal space. */
export const anomaliesIn = (id: string): number =>
	isDissonant(id) ? (isSettled(id) ? DISSONANT.mild : DISSONANT).anomalies : 1;

/** The share of its full shield a ship loses each second in a system, which is none in the livable one. */
export const drainIn = (id: string, resilient = false): number =>
	isDissonant(id) && id !== LIVABLE
		? ((sectorOf(id)?.drain ?? 1) * easedIn(id, resilient).drain) / DISSONANT.shieldSeconds
		: 0;

/**
 * How visible a system is on the map to a pilot in the system `from`, 0 to 1. Each fades out and
 * back at a pace of its own, by the clock, so everyone there sees the same. `calm` has it come and
 * go at once. Settled ones hold still.
 */
export function visibilityOf(id: string, from: string, now: number, calm = false): number {
	if (!isDissonant(id) || isSettled(id)) return 1;
	const { picked, inside, outside } = DISSONANT.fade;
	const { stays, gone, takes } = isDissonant(from) ? inside : outside;
	const own = hashText(`fade:${id}`);
	const pace = (own % 101) / 100;
	const out = gone[0] + (gone[1] - gone[0]) * pace;
	const turn = stays[0] + (stays[1] - stays[0]) * pace + out;
	const at = (now / 1000 + ((own % 997) / 997) * turn) % turn;
	const shown = picked + (Math.abs(at - turn / 2) - out / 2) / takes;
	return calm ? Number(shown > picked) : Math.min(1, Math.max(0, shown));
}

const GLIMPSED = [...DISSONANT_PLACES.values()].filter(
	({ id }) => id !== LIVABLE && !staysFound(id)
);

/** The system that shows for a moment on the map outside, if one does now, and how far along that is, 0 to 1. */
export function glimpseAt(now: number): { place: DissonantPlace; along: number } | null {
	const { every, lasts } = DISSONANT.glimpse;
	const turn = (every[0] + every[1]) / 2;
	const count = Math.floor(now / turn);
	const random = seededRandom(hashText(`glimpse:${count}`));
	const late = (random() * (every[1] - every[0])) / 2;
	const along = (now - count * turn - late) / lasts;
	if (along < 0 || along >= 1) return null;
	return { place: GLIMPSED[Math.floor(random() * GLIMPSED.length)], along };
}

/** Whether a pilot in the system `from` can pick a system on the map, and jump there. */
export const canPick = (id: string, from: string, now: number, calm = false): boolean =>
	visibilityOf(id, from, now, calm) > DISSONANT.fade.picked;
