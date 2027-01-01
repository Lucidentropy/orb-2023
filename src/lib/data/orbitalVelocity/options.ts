import type { GameOptions, GraphicsQuality, RadarRange } from '$lib/types/orbitalVelocity';
import { STATIONS } from './flightMusic';
import { isDiscipline, isFormation } from './formations';
import { readKeys } from './keyBindings';
import { readPadBindings } from './padBindings';
import { isAllowed, type NumberControl } from './tuning';

export type LevelKey =
	| 'resolution'
	| 'nebula'
	| 'stars'
	| 'fog'
	| 'sparks'
	| 'flightMusic'
	| 'music'
	| 'crowd';

const HIGH: GraphicsQuality = {
	resolution: 100,
	pixelLimit: 0,
	smoothing: true,
	shipDetail: 1,
	shadows: true,
	planetDetail: 1,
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
			pixelLimit: 0.5,
			smoothing: false,
			shipDetail: 0.35,
			shadows: false,
			planetDetail: 0.5,
			stars: 50,
			fog: 0,
			sparks: 25,
			twinkle: false
		}
	},
	{
		name: 'Medium',
		quality: { ...HIGH, pixelLimit: 1.2, shipDetail: 0.6, planetDetail: 0.75, sparks: 60 }
	},
	{ name: 'High', quality: HIGH }
];

/** The preset the options are the same as, or null when they're a mix. */
export const matchingPreset = (options: GameOptions) =>
	PRESETS.find(({ quality }) =>
		Object.entries(quality).every(([key, value]) => options[key as keyof GameOptions] === value)
	) ?? null;

/** The order that the radar's button goes through its ranges in. */
export const RADAR_RANGE_ORDER: RadarRange[] = ['auto', 'close', 'wide'];

export const DEFAULT_OPTIONS: GameOptions = {
	...HIGH,
	pixelated: false,
	frameLimit: 0,
	pauseUnfocused: false,
	metrics: false,
	hudSize: 1,
	ownRing: false,
	shipFlipped: false,
	radarRange: 'auto',
	directional: true,
	clickToFly: true,
	autoLoad: false,
	reducedMotion: null,
	flightMusic: 40,
	station: 'scan',
	music: 50,
	crowd: 50,
	formation: 'vee',
	discipline: 0.85,
	autoFuel: true,
	autoAmmo: false,
	comms: true,
	keys: {},
	padButtons: {}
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
	sparks: percent('Engine sparks', 0, 100),
	flightMusic: percent('Radio', 0, 100),
	music: percent('Music in bars', 0, 100),
	crowd: percent('Crowd in bars', 0, 100)
};

interface Choice {
	value: number;
	label: string;
}

export const SHIP_DETAIL: Choice[] = [
	{ value: 0.35, label: 'Low' },
	{ value: 0.6, label: 'Medium' },
	{ value: 1, label: 'High' }
];

export const PLANET_DETAIL: Choice[] = [
	{ value: 0.5, label: 'Low' },
	{ value: 0.75, label: 'Medium' },
	{ value: 1, label: 'High' }
];

export const PIXEL_LIMITS: Choice[] = [
	{ value: 0, label: 'All' },
	...[2, 1.2, 0.8, 0.5].map((value) => ({ value, label: `${value}M` }))
];

export const FRAME_LIMITS: Choice[] = [
	{ value: 0, label: 'None' },
	...[120, 60, 30].map((value) => ({ value, label: String(value) }))
];

export const HUD_SIZES: Choice[] = [
	{ value: 1, label: 'Normal' },
	{ value: 1.4, label: 'Large' },
	{ value: 1.8, label: 'Huge' }
];

const oneOf = (choices: Choice[]) => (value: unknown) =>
	choices.some((choice) => choice.value === value);
const level = (key: LevelKey) => (value: unknown) => isAllowed(LEVELS[key], value);
const flag = (value: unknown) => typeof value === 'boolean';

const CHECKS: Record<Exclude<keyof GameOptions, 'keys' | 'padButtons'>, (value: unknown) => boolean> = {
	resolution: level('resolution'),
	pixelLimit: oneOf(PIXEL_LIMITS),
	nebula: level('nebula'),
	stars: level('stars'),
	fog: level('fog'),
	sparks: level('sparks'),
	flightMusic: level('flightMusic'),
	station: (value) => STATIONS.some(({ id }) => id === value),
	music: level('music'),
	crowd: level('crowd'),
	smoothing: flag,
	shipDetail: oneOf(SHIP_DETAIL),
	shadows: flag,
	planetDetail: oneOf(PLANET_DETAIL),
	frameLimit: oneOf(FRAME_LIMITS),
	pauseUnfocused: flag,
	pixelated: flag,
	twinkle: flag,
	asteroids: flag,
	metrics: flag,
	hudSize: oneOf(HUD_SIZES),
	ownRing: flag,
	shipFlipped: flag,
	radarRange: (value) => RADAR_RANGE_ORDER.some((range) => range === value),
	directional: flag,
	clickToFly: flag,
	autoLoad: flag,
	reducedMotion: (value) => value === null || flag(value),
	formation: isFormation,
	discipline: isDiscipline,
	autoFuel: flag,
	autoAmmo: flag,
	comms: flag
};

/**
 * Reads saved options. Anything missing or not allowed gets its default, so old saves keep working.
 * Where the saved ones can only be one preset, what that preset has gained since comes from it instead.
 * The crowd starts as loud as the music, which used to set both.
 */
export function readOptions(value: unknown): GameOptions {
	const given = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	const fine = Object.fromEntries(
		Object.entries(CHECKS)
			.filter(([key, isFine]) => isFine(given[key]))
			.map(([key]) => [key, given[key]])
	);
	const matching = PRESETS.filter(({ quality }) =>
		Object.entries(quality).every(([key, value]) => !(key in fine) || fine[key] === value)
	);
	const preset = matching.length === 1 ? matching[0].quality : null;
	const crowd = 'music' in fine ? { crowd: fine.music as number } : null;
	const controls = { keys: readKeys(given.keys), padButtons: readPadBindings(given.padButtons) };
	return { ...DEFAULT_OPTIONS, ...preset, ...crowd, ...fine, ...controls };
}
