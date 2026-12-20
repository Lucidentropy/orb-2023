import type { GameOptions, GraphicsQuality } from '$lib/types/orbitalVelocity';
import { isAllowed, type NumberControl } from './tuning';

export type LevelKey = 'resolution' | 'nebula' | 'stars' | 'fog' | 'sparks';

const HIGH: GraphicsQuality = {
	resolution: 100,
	smoothing: 2,
	nebula: 100,
	stars: 100,
	fog: 100,
	sparks: 100,
	twinkle: true,
	asteroids: true
};

export const PRESETS: { name: string; quality: GraphicsQuality }[] = [
	{
		name: 'Low',
		quality: {
			...HIGH,
			resolution: 60,
			smoothing: 1,
			stars: 50,
			fog: 0,
			sparks: 25,
			twinkle: false
		}
	},
	{ name: 'Medium', quality: { ...HIGH, resolution: 80, smoothing: 1.5, sparks: 60 } },
	{ name: 'High', quality: HIGH }
];

export const DEFAULT_OPTIONS: GameOptions = {
	...HIGH,
	pixelated: false,
	frameLimit: 0,
	metrics: true,
	autoLoad: false,
	reducedMotion: null
};

const percent = (label: string, min: number, max: number): NumberControl => ({
	label: `${label} (%)`,
	min,
	max,
	step: 5
});

export const LEVELS: Record<LevelKey, NumberControl> = {
	resolution: percent('Resolution', 50, 100),
	nebula: percent('Nebula brightness', 0, 100),
	stars: percent('Stars', 0, 100),
	fog: percent('Fog', 0, 200),
	sparks: percent('Engine sparks', 0, 100)
};

interface Choice {
	value: number;
	label: string;
}

export const SMOOTHING: Choice[] = [
	{ value: 1, label: 'Off' },
	{ value: 1.5, label: 'Medium' },
	{ value: 2, label: 'High' }
];

export const FRAME_LIMITS: Choice[] = [
	{ value: 0, label: 'None' },
	...[120, 60, 30].map((value) => ({ value, label: `${value} FPS` }))
];

const oneOf = (choices: Choice[]) => (value: unknown) =>
	choices.some((choice) => choice.value === value);
const level = (key: LevelKey) => (value: unknown) => isAllowed(LEVELS[key], value);
const flag = (value: unknown) => typeof value === 'boolean';

const CHECKS: Record<keyof GameOptions, (value: unknown) => boolean> = {
	resolution: level('resolution'),
	nebula: level('nebula'),
	stars: level('stars'),
	fog: level('fog'),
	sparks: level('sparks'),
	smoothing: oneOf(SMOOTHING),
	frameLimit: oneOf(FRAME_LIMITS),
	pixelated: flag,
	twinkle: flag,
	asteroids: flag,
	metrics: flag,
	autoLoad: flag,
	reducedMotion: (value) => value === null || flag(value)
};

/** Reads saved options. Anything missing or not allowed gets its default, so old saves keep working. */
export function readOptions(value: unknown): GameOptions {
	const given = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const fine = Object.entries(CHECKS).filter(([key, isFine]) => isFine(given[key]));
	return { ...DEFAULT_OPTIONS, ...Object.fromEntries(fine.map(([key]) => [key, given[key]])) };
}
