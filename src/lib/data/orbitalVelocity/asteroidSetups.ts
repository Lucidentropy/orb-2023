import type {
	AsteroidField,
	AsteroidLayerId,
	AsteroidMaterial,
	AsteroidSetupId,
	AsteroidSize,
	RockSettings
} from '$lib/types/orbitalVelocity';
import {
	ASTEROID_MATERIALS,
	asteroidCounts,
	readAsteroidCounts,
	readAsteroidLayers,
	type AsteroidAmount
} from './asteroids';
import { isObject } from './lookTuning';

interface AsteroidSetup {
	name: string;
	sizes?: Partial<Record<AsteroidSize, number>>;
	layers?: Partial<Record<AsteroidLayerId, number>>;
	materials: AsteroidField['materials'];
}

export const ASTEROID_SETUPS: Record<AsteroidSetupId, AsteroidSetup> = {
	mixed: {
		name: 'A bit of everything',
		materials: { stone: 1, brown: 1, rust: 1, carbon: 1, ice: 1, metal: 0.4, copper: 0.4 }
	},
	stony: { name: 'Plain stone', materials: { stone: 3, brown: 2, carbon: 0.5 } },
	iron: { name: 'Iron', materials: { rust: 3, metal: 2, stone: 1 } },
	copper: { name: 'Copper', materials: { copper: 3, brown: 2, stone: 1 } },
	coal: { name: 'Dark', materials: { carbon: 4, stone: 0.5, metal: 0.3 } },
	icy: {
		name: 'Ice',
		sizes: { small: 1.3 },
		materials: { ice: 4, carbon: 0.6, crystal: 0.2 }
	},
	crystal: { name: 'Crystal', materials: { stone: 2, crystal: 1.5, ice: 1 } },
	boulders: {
		name: 'Boulders',
		sizes: { huge: 3, large: 1.6, medium: 0.6, small: 0.3 },
		materials: { stone: 2, brown: 1, rust: 1, metal: 0.3 }
	},
	rubble: {
		name: 'Rubble',
		sizes: { huge: 0, large: 0.3, medium: 1, small: 1.9 },
		materials: { rust: 1, stone: 1, carbon: 1, copper: 0.4 }
	},
	thick: {
		name: 'Rocky all around',
		sizes: { huge: 1.6, large: 1.3 },
		layers: { back: 2.2, level: 1.3, front: 2 },
		materials: { stone: 2, brown: 1, rust: 1, carbon: 1, metal: 0.4 }
	},
	distant: {
		name: 'Mostly in the distance',
		sizes: { large: 1.5 },
		layers: { back: 2.5, level: 0.5, front: 0 },
		materials: { stone: 2, carbon: 1, ice: 0.5 }
	},
	passing: {
		name: 'Mostly up close',
		layers: { back: 0.5, level: 0.7, front: 2.5 },
		materials: { brown: 2, stone: 1, ice: 0.6 }
	}
};

const SETUP_LAYERS: Record<AsteroidLayerId, number> = { back: 1, level: 1, front: 1 };

export function rocksFrom(id: AsteroidSetupId, amount: AsteroidAmount): RockSettings {
	const { sizes = {}, layers, materials } = ASTEROID_SETUPS[id];
	const counts = asteroidCounts(amount);
	for (const size of Object.keys(sizes) as AsteroidSize[])
		counts[size] = Math.round(counts[size] * (sizes[size] ?? 1));
	return {
		counts,
		layers: { ...SETUP_LAYERS, ...layers },
		materials: { ...materials }
	};
}

export function readRocks(value: unknown): RockSettings | null {
	if (!isObject(value) || !isObject(value.materials)) return null;
	const counts = readAsteroidCounts(value.counts);
	const layers = readAsteroidLayers(value.layers);
	const shares = Object.entries(value.materials);
	const known = shares.every(
		([id, share]) =>
			Object.hasOwn(ASTEROID_MATERIALS, id) &&
			typeof share === 'number' &&
			share >= 0 &&
			share <= 100
	);
	if (!counts || !layers || !known || !shares.length) return null;
	return {
		counts,
		layers,
		materials: Object.fromEntries(shares) as Partial<Record<AsteroidMaterial, number>>
	};
}

export const savedRocks = (file: object): RockSettings | null =>
	'asteroids' in file ? readRocks(file.asteroids) : null;

export function setupOf({ layers, materials }: RockSettings): AsteroidSetupId | null {
	const same = (id: AsteroidSetupId) => {
		const setup = rocksFrom(id, 'many');
		return (
			JSON.stringify([setup.layers, setup.materials]) ===
			JSON.stringify([{ ...SETUP_LAYERS, ...layers }, materials])
		);
	};
	return (Object.keys(ASTEROID_SETUPS) as AsteroidSetupId[]).find(same) ?? null;
}
