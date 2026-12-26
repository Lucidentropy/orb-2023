import type { SystemSky } from '$lib/types/orbitalVelocity';
import { SEED } from './lookTuning';
import type { NumberControl } from './tuning';

type Nebula = NonNullable<SystemSky['nebula']>;

export const SKY_NUMBERS: Record<'seed' | 'starDensity' | 'fog', NumberControl> = {
	seed: SEED,
	starDensity: { label: 'Stars', min: 0, max: 4, step: 0.05 },
	fog: { label: 'Drifting glow', min: 0, max: 1, step: 0.01 }
};

export const NEBULA_NUMBERS: Record<'brightness' | 'zoom' | 'softness', NumberControl> = {
	brightness: { label: 'Brightness', min: 0, max: 4, step: 0.05 },
	zoom: { label: 'Cloud size', min: 0.3, max: 5, step: 0.05 },
	softness: { label: 'Softness', min: 0, max: 1, step: 0.01 }
};

export const NEBULA_COLORS: Record<'cloud' | 'accent' | 'core', string> = {
	cloud: 'Clouds',
	accent: 'Other clouds',
	core: 'Hot spots'
};

export const STARTING_NEBULA: Nebula = {
	brightness: 0.7,
	zoom: 1.5,
	softness: 0.25,
	cloud: [0.005, 0.021, 0.048],
	accent: [0.033, 0.008, 0.038],
	core: [0.17, 0.07, 0.035]
};

export const STARTING_SKY: SystemSky = {
	seed: 7,
	nebula: STARTING_NEBULA,
	fog: 0.3,
	starDensity: 1
};
