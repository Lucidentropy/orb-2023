import type { PlanetRings } from '$lib/types/orbitalVelocity';

type NewSettings =
	| 'softness'
	| 'contrast'
	| 'gaps'
	| 'accents'
	| 'clumps'
	| 'waves'
	| 'arms'
	| 'rocks'
	| 'rockSize'
	| 'sparkle'
	| 'glow'
	| 'spokes'
	| 'shepherd';

/** Rings as they may be in a system's file, where older ones have fewer settings. */
export type SavedRings = Omit<PlanetRings, NewSettings | 'colors'> &
	Partial<Pick<PlanetRings, NewSettings>> & {
		colors: Omit<PlanetRings['colors'], 'accent'> & Partial<PlanetRings['colors']>;
	};

/** Plain bands. What a ring's settings are when its file doesn't mention them. */
const PLAIN: Pick<PlanetRings, NewSettings> = {
	softness: 0,
	contrast: 0.5,
	gaps: 0,
	accents: 0,
	clumps: 0,
	waves: 0,
	arms: 2,
	rocks: 0,
	rockSize: 0.03,
	sparkle: 0,
	glow: 0,
	spokes: 0,
	shepherd: 0
};

export function fillRings(saved: SavedRings): PlanetRings {
	const { primary, secondary, accent = primary } = saved.colors;
	return { ...PLAIN, ...saved, colors: { primary, secondary, accent } };
}

interface RingStyle {
	name: string;
	look: PlanetRings;
}

const style = (name: string, look: Omit<SavedRings, 'seed' | 'tilt' | 'angle'>): RingStyle => ({
	name,
	look: fillRings({ seed: 3, tilt: 0, angle: 0, ...look })
});

/** Ready-made rings to start from. Each planet keeps its own copy with its other data. */
export const RING_STYLES = {
	banded: style('Banded', {
		inner: 1.28,
		outer: 2.25,
		gap: 0.7,
		gapWidth: 0.04,
		ringlets: 6,
		opacity: 0.95,
		colors: { primary: [0.62, 0.52, 0.38], secondary: [0.3, 0.23, 0.16] }
	}),
	grooved: style('Grooved', {
		inner: 1.22,
		outer: 2.4,
		gap: 0.62,
		gapWidth: 0.05,
		ringlets: 13,
		opacity: 1,
		contrast: 0.7,
		gaps: 7,
		accents: 0.4,
		colors: {
			primary: [0.7, 0.6, 0.46],
			secondary: [0.27, 0.19, 0.13],
			accent: [0.5, 0.27, 0.13]
		}
	}),
	hoops: style('Thin hoops', {
		inner: 1.35,
		outer: 2.3,
		gap: 0.5,
		gapWidth: 0,
		ringlets: 11,
		opacity: 0.9,
		contrast: 1,
		accents: 0.35,
		colors: {
			primary: [0.55, 0.72, 0.8],
			secondary: [0.22, 0.34, 0.46],
			accent: [0.85, 0.88, 0.9]
		}
	}),
	ice: style('Glittering ice', {
		inner: 1.25,
		outer: 2.1,
		gap: 0.75,
		gapWidth: 0.05,
		ringlets: 8,
		opacity: 0.8,
		contrast: 0.45,
		gaps: 3,
		accents: 0.3,
		sparkle: 0.7,
		colors: {
			primary: [0.72, 0.85, 0.95],
			secondary: [0.25, 0.42, 0.6],
			accent: [0.45, 0.8, 0.85]
		}
	}),
	dust: style('Dust haze', {
		inner: 1.15,
		outer: 2.5,
		gap: 0.5,
		gapWidth: 0,
		ringlets: 3,
		opacity: 0.5,
		softness: 0.85,
		contrast: 0.12,
		accents: 0.5,
		clumps: 0.15,
		colors: {
			primary: [0.55, 0.36, 0.22],
			secondary: [0.32, 0.16, 0.12],
			accent: [0.62, 0.48, 0.3]
		}
	}),
	rubble: style('Rubble', {
		inner: 1.4,
		outer: 2.2,
		gap: 0.5,
		gapWidth: 0,
		ringlets: 4,
		opacity: 0.3,
		softness: 0.4,
		contrast: 0.35,
		clumps: 0.2,
		rocks: 0.6,
		rockSize: 0.035,
		colors: {
			primary: [0.36, 0.32, 0.28],
			secondary: [0.17, 0.14, 0.12],
			accent: [0.42, 0.28, 0.18]
		}
	}),
	arcs: style('Broken arcs', {
		inner: 1.4,
		outer: 2.15,
		gap: 0.5,
		gapWidth: 0,
		ringlets: 6,
		opacity: 0.9,
		contrast: 0.85,
		accents: 0.4,
		clumps: 0.8,
		rocks: 0.15,
		rockSize: 0.02,
		colors: {
			primary: [0.6, 0.5, 0.62],
			secondary: [0.26, 0.18, 0.36],
			accent: [0.75, 0.48, 0.4]
		}
	}),
	spiral: style('Spiral', {
		inner: 1.2,
		outer: 2.4,
		gap: 0.5,
		gapWidth: 0,
		ringlets: 5,
		opacity: 0.85,
		softness: 0.4,
		contrast: 0.3,
		accents: 0.4,
		waves: 0.95,
		arms: 3,
		colors: {
			primary: [0.45, 0.6, 0.55],
			secondary: [0.14, 0.28, 0.34],
			accent: [0.75, 0.68, 0.42]
		}
	}),
	ember: style('Embers', {
		inner: 1.25,
		outer: 1.95,
		gap: 0.6,
		gapWidth: 0.05,
		ringlets: 7,
		opacity: 0.75,
		softness: 0.25,
		contrast: 0.75,
		accents: 0.35,
		clumps: 0.35,
		rocks: 0.3,
		rockSize: 0.022,
		sparkle: 0.3,
		glow: 0.5,
		colors: {
			primary: [0.7, 0.1, 0.015],
			secondary: [0.2, 0.025, 0.01],
			accent: [0.95, 0.3, 0.04]
		}
	}),
	halo: style('Halo', {
		inner: 1.55,
		outer: 1.75,
		gap: 0.5,
		gapWidth: 0.12,
		ringlets: 3,
		opacity: 1,
		softness: 0.2,
		contrast: 0.25,
		accents: 0.3,
		glow: 0.45,
		colors: {
			primary: [0.3, 0.75, 0.8],
			secondary: [0.1, 0.35, 0.55],
			accent: [0.7, 0.95, 0.9]
		}
	})
} satisfies Record<string, RingStyle>;

export type RingStyleId = keyof typeof RING_STYLES;

/** Rings in another style, with the same seed and facing the same way as before. */
export function restyleRings({ seed, tilt, angle }: PlanetRings, id: RingStyleId): PlanetRings {
	return { ...structuredClone(RING_STYLES[id].look), seed, tilt, angle };
}

/** The style that rings have, whatever their seed and direction, or null if they were changed. */
export function ringStyleOf(rings: PlanetRings): RingStyleId | null {
	const { colors } = rings;
	const same = (id: RingStyleId) => {
		const { colors: usual, ...numbers } = restyleRings(rings, id);
		return (
			Object.entries(numbers).every(([key, value]) => rings[key as keyof PlanetRings] === value) &&
			Object.entries(usual).every(
				([key, value]) => String(colors[key as keyof typeof colors]) === String(value)
			)
		);
	};
	return (Object.keys(RING_STYLES) as RingStyleId[]).find(same) ?? null;
}
