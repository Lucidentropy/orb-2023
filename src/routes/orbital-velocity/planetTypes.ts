import type { PlanetSurface } from '$lib/types/orbitalVelocity';
import {
	CRATER_COLOR,
	CRATER_HEIGHT,
	DUNE_COLOR,
	DUNE_HEIGHT,
	GAS_COLOR,
	GAS_HEIGHT,
	ICE_COLOR,
	ICE_HEIGHT,
	LAVA_COLOR,
	LAVA_HEIGHT,
	STAR_BAKE,
	TERRAN_COLOR,
	TERRAN_HEIGHT
} from './planetBakes';
import { seededRandom, type Random } from '$lib/orbitalVelocity/random';

export type UniformValue = number | readonly number[];
export type Uniforms = Record<string, UniformValue>;

/** How to generate one type of planet's ground, and how it's lit. */
export interface PlanetRecipe {
	/** Null where the color needs no ground to work from. */
	height: string | null;
	color: string;
	/** For both bakes. */
	settings: Uniforms;
	/** Directions over the sphere with a size each, four numbers apiece. */
	points: number[];
	/** How strongly slopes show. */
	bump: number;
	/** Ground below this height is flat. */
	floor: number;
	/** For drawing the surface. */
	lighting: Uniforms;
}

const NO_FLOOR = -10;
const MATTE: Uniforms = { uGlint: 0, uGlow: [0, 0, 0], uSoftness: 0, uFlow: 0, uFlowBands: 0 };

function direction(random: Random): [number, number, number] {
	const y = random() * 2 - 1;
	const angle = random() * Math.PI * 2;
	const across = Math.sqrt(1 - y * y);
	return [Math.cos(angle) * across, y, Math.sin(angle) * across];
}

/** Many small impacts and few big ones, biggest first, then the fresh ones on top. */
function craters(random: Random, count: number, largest: number, fresh: number): number[] {
	const smallest = 0.02;
	const sizes = Array.from({ length: count }, () =>
		Math.min(largest * (0.75 + random() * 0.25), smallest * (1 - random()) ** (-1 / 1.7))
	).sort((a, b) => b - a);
	for (let i = 0; i < fresh; i++) sizes.push(0.03 + random() * 0.05);
	return sizes.flatMap((size) => [...direction(random), size]);
}

/** One big storm near the equator and smaller ones elsewhere, all away from the poles. */
function storms(random: Random, count: number): number[] {
	return Array.from({ length: count }, (_, i) => {
		const y = i ? random() * 1.3 - 0.65 : -0.36;
		const angle = random() * Math.PI * 2;
		const across = Math.sqrt(1 - y * y);
		const size = i ? 0.05 + random() * 0.07 : 0.24;
		return [Math.cos(angle) * across, y, Math.sin(angle) * across, size];
	}).flat();
}

/** A fixed place in the noise for each seed. */
export function seedOffset(seed: number): number[] {
	const random = seededRandom(seed);
	return [random() * 90, random() * 90, random() * 90];
}

export function planetRecipe(surface: PlanetSurface): PlanetRecipe {
	const random = seededRandom(surface.seed + 1000);
	const place = { uOffset: seedOffset(surface.seed), uScale: surface.scale };
	switch (surface.type) {
		case 'terran':
			return {
				height: TERRAN_HEIGHT,
				color: TERRAN_COLOR,
				settings: {
					...place,
					uWater: surface.water,
					uIceCaps: surface.iceCaps,
					uDeep: surface.colors.deep,
					uShallow: surface.colors.shallow,
					uSand: surface.colors.sand,
					uLush: surface.colors.lush,
					uDry: surface.colors.dry,
					uRock: surface.colors.rock,
					uIce: surface.colors.ice
				},
				points: [],
				bump: 0.26,
				floor: 0,
				lighting: { ...MATTE, uGlint: 1 }
			};
		case 'gas':
			return {
				height: GAS_HEIGHT,
				color: GAS_COLOR,
				settings: {
					...place,
					uBands: surface.bands,
					uTurbulence: surface.turbulence,
					uPrimary: surface.colors.primary,
					uSecondary: surface.colors.secondary,
					uAccent: surface.colors.accent,
					uStorm: surface.colors.storm
				},
				points: storms(random, surface.storms),
				bump: 0,
				floor: NO_FLOOR,
				lighting: { ...MATTE, uSoftness: 0.12, uFlow: surface.flow, uFlowBands: surface.bands }
			};
		case 'cratered':
			return {
				height: CRATER_HEIGHT,
				color: CRATER_COLOR,
				settings: {
					...place,
					uRoughness: surface.roughness,
					uFresh: surface.fresh,
					uHighland: surface.colors.primary,
					uPlain: surface.colors.secondary,
					uDust: surface.colors.dust
				},
				points: craters(random, surface.craters, surface.largest, surface.fresh),
				bump: 0.85,
				floor: NO_FLOOR,
				lighting: MATTE
			};
		case 'dunes':
			return {
				height: DUNE_HEIGHT,
				color: DUNE_COLOR,
				settings: {
					...place,
					uDunes: surface.dunes,
					uRockShare: surface.rock,
					uPrimary: surface.colors.primary,
					uSecondary: surface.colors.secondary,
					uCrest: surface.colors.crest,
					uRock: surface.colors.rock
				},
				points: [],
				bump: 0.42,
				floor: NO_FLOOR,
				lighting: MATTE
			};
		case 'lava':
			return {
				height: LAVA_HEIGHT,
				color: LAVA_COLOR,
				settings: {
					...place,
					uMolten: surface.molten,
					uCrust: surface.colors.primary,
					uAsh: surface.colors.secondary
				},
				points: Array.from({ length: surface.plates * 7 }, () => [...direction(random), 0]).flat(),
				bump: 0.7,
				floor: NO_FLOOR,
				lighting: { ...MATTE, uGlow: surface.colors.glow }
			};
		case 'ice':
			return {
				height: ICE_HEIGHT,
				color: ICE_COLOR,
				settings: {
					...place,
					uPrimary: surface.colors.primary,
					uSecondary: surface.colors.secondary,
					uCrack: surface.colors.crack
				},
				points: Array.from({ length: surface.cracks }, () => [
					...direction(random),
					0.005 + random() ** 3 * 0.022
				]).flat(),
				bump: 0.42,
				floor: NO_FLOOR,
				lighting: { ...MATTE, uGlint: 1 }
			};
		case 'star':
			return {
				height: null,
				color: STAR_BAKE,
				settings: place,
				points: [],
				bump: 0,
				floor: NO_FLOOR,
				lighting: {
					uCorona: surface.corona,
					uHot: surface.colors.hot,
					uPrimary: surface.colors.primary,
					uSecondary: surface.colors.secondary
				}
			};
	}
}
