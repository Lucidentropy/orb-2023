import type { Planet, SystemObject } from '$lib/types/orbitalVelocity';
import { SYSTEMS } from './systems';

/**
 * Surveying a planet, after the surface scanner in Elite Dangerous: probes come down on it, each
 * scans the ground around where it lands, and the planet is surveyed once enough of it is covered.
 * A planet is a ball seen from above, so half of it is out of sight: a probe aimed a little past
 * the edge swings around and comes down on that half.
 */
export const SURVEY = {
	/** The share of a planet that has to be covered. */
	cover: 0.95,
	/** How far around the smallest planets one probe scans, in radians. */
	reach: 1.66,
	/** The same on the largest planets, for each grade of probe system. Over a quarter turn, a pair covers it all. */
	reachLarge: [1.2, 1.35, 1.58],
	/** The radii those two are for, in pixels. */
	radii: [50, 320] as [number, number],
	/** How far past the edge a probe can be aimed and still come down, in planet radii. */
	wrap: 1.3,
	/** How much further out than that still counts as aimed at the planet, landing at the very back. */
	slack: 0.12,
	/** Pixels a second, on average: a probe starts faster and slows as it comes down. */
	speed: 620,
	/** Seconds between two probes. */
	reload: 0.4,
	/** Seconds a scan takes to spread out from where its probe landed. */
	sweep: 2.4,
	/** Seconds a scan that isn't added to is kept. */
	keep: 90,
	/** Seconds the finished scan stays on the planet. */
	finish: 2.6,
	/** The most scans one planet shows at once. */
	mostHits: 16,
	/** What a mission pays on top of the survey itself: a fee, and so much per jump there and back. */
	fee: 900,
	perJump: 800
};

export type PlanetClassId =
	| 'earthlike'
	| 'water'
	| 'gas'
	| 'rocky'
	| 'barren'
	| 'desert'
	| 'lava'
	| 'ice';

export interface PlanetClass {
	name: string;
	description: string;
	/** Credits a pilot's first survey of one pays. */
	pay: number;
}

export const PLANET_CLASSES: Record<PlanetClassId, PlanetClass> = {
	earthlike: {
		name: 'Earth-like world',
		description: 'Land, open water and air that can be breathed. The rarest find there is.',
		pay: 4000
	},
	water: {
		name: 'Water world',
		description: 'Sea from pole to pole, with hardly any land above it.',
		pay: 2500
	},
	gas: {
		name: 'Gas giant',
		description: 'Bands of gas and storms with no ground under them.',
		pay: 1200
	},
	lava: {
		name: 'Lava world',
		description: 'A thin crust over molten rock, split and glowing.',
		pay: 900
	},
	rocky: {
		name: 'Rocky world',
		description: 'Cratered rock under an atmosphere.',
		pay: 700
	},
	desert: {
		name: 'Desert world',
		description: 'Sand seas and bare rock, with no open water.',
		pay: 600
	},
	ice: {
		name: 'Icy body',
		description: 'Smooth ice crossed by long cracks.',
		pay: 500
	},
	barren: {
		name: 'Barren rock',
		description: 'Airless rock covered in craters.',
		pay: 300
	}
};

/** Planets and moons can be surveyed. Stars can't. */
export const canSurvey = (object: SystemObject | null | undefined): object is Planet =>
	object?.kind === 'planet' && object.surface.type !== 'star';

export function planetClassOf({ surface, atmosphere }: Planet): PlanetClassId {
	switch (surface.type) {
		case 'terran':
			return surface.water > 0.85 ? 'water' : 'earthlike';
		case 'gas':
			return 'gas';
		case 'cratered':
			return atmosphere ? 'rocky' : 'barren';
		case 'dunes':
			return 'desert';
		case 'lava':
			return 'lava';
		case 'ice':
			return 'ice';
		case 'star':
			return 'barren';
	}
}

/** What a survey found, in a few words: "Gas giant · Ringed". */
export function surveyText(planet: Planet): string {
	const notes = [PLANET_CLASSES[planetClassOf(planet)].name];
	if (planet.rings) notes.push('Ringed');
	if (planet.cities) notes.push('Settled');
	return notes.join(' · ');
}

/** What the first survey of a planet pays. Rings are worth a little extra. */
export const surveyPay = (planet: Planet) =>
	Math.round(PLANET_CLASSES[planetClassOf(planet)].pay * (planet.rings ? 1.25 : 1));

/** How far around a planet one probe from a probe system of a grade scans, in radians. */
export function reachOf({ radius }: Pick<Planet, 'radius'>, grade: number): number {
	const [small, large] = SURVEY.radii;
	const share = Math.max(0, Math.min(1, (radius - small) / (large - small)));
	const widest = SURVEY.reachLarge;
	const most = widest[Math.max(0, Math.min(widest.length, Math.round(grade)) - 1)];
	return SURVEY.reach + (most - SURVEY.reach) * share;
}

/** A place on a planet as a direction from its middle: x right, y down the screen, z toward the viewer. */
export type SurfacePoint = [number, number, number];

/**
 * Where on a planet a probe comes down that was aimed (`dx`, `dy`) pixels from its middle, or null
 * if that's too far out. Past the edge it lands on the far side, further around the further out.
 */
export function landingAt(planet: Pick<Planet, 'radius'>, dx: number, dy: number): SurfacePoint | null {
	const aimed = Math.hypot(dx, dy) / planet.radius;
	if (aimed > SURVEY.wrap + SURVEY.slack) return null;
	if (aimed <= 1) return [dx / planet.radius, dy / planet.radius, Math.sqrt(1 - aimed * aimed)];
	const out = Math.min(aimed, SURVEY.wrap);
	const around = Math.PI / 2 + ((out - 1) / (SURVEY.wrap - 1)) * (Math.PI / 2);
	const flat = Math.sin(around) / (aimed * planet.radius);
	return [dx * flat, dy * flat, Math.cos(around)];
}

/** A probe's scan: where it landed and when, in seconds. */
export interface ProbeScan {
	at: SurfacePoint;
	since: number;
}

/** How far a scan has spread by `now`, in radians. */
export function spreadOf({ since }: ProbeScan, reach: number, now: number): number {
	const share = Math.max(0, Math.min(1, (now - since) / SURVEY.sweep));
	return reach * (1 - (1 - share) ** 2);
}

const SAMPLES = 900;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** Points spread evenly over a ball. */
const POINTS: SurfacePoint[] = Array.from({ length: SAMPLES }, (_, i) => {
	const z = 1 - (2 * (i + 0.5)) / SAMPLES;
	const flat = Math.sqrt(1 - z * z);
	return [flat * Math.cos(GOLDEN * i), flat * Math.sin(GOLDEN * i), z];
});

/** The share of a planet its scans have covered by `now`. */
export function coverOf(scans: ProbeScan[], reach: number, now: number): number {
	const within = scans.map((scan) => Math.cos(spreadOf(scan, reach, now)));
	let covered = 0;
	for (const [x, y, z] of POINTS)
		if (scans.some(({ at }, i) => x * at[0] + y * at[1] + z * at[2] >= within[i])) covered++;
	return covered / SAMPLES;
}

/** A surveyed planet by its ID, wherever it is. */
export function surveyedPlanet(id: string): Planet | null {
	for (const system of SYSTEMS) {
		const object = system.objects.find((object) => object.id === id);
		if (object) return canSurvey(object) ? object : null;
	}
	return null;
}

/** How many of each class a pilot has surveyed, the most valuable first. */
export function surveyCounts(surveys: string[]): { name: string; count: number }[] {
	const counts = new Map<PlanetClassId, number>();
	for (const id of surveys) {
		const planet = surveyedPlanet(id);
		if (!planet) continue;
		const kind = planetClassOf(planet);
		counts.set(kind, (counts.get(kind) ?? 0) + 1);
	}
	return (Object.keys(PLANET_CLASSES) as PlanetClassId[]).flatMap((kind) =>
		counts.has(kind) ? [{ name: PLANET_CLASSES[kind].name, count: counts.get(kind)! }] : []
	);
}
