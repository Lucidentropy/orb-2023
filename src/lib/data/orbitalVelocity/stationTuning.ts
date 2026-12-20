import type {
	Station,
	StationClassId,
	StationColors,
	StationLook
} from '$lib/types/orbitalVelocity';
import { SURFACE_NUMBERS } from './finishes';
import { differences, isColor, isObject, readNumbers, SEED } from './lookTuning';
import { startingStationLook, STATIONS, type SavedStationLook } from './stations';
import type { NumberControl } from './tuning';

type StationNumber = Exclude<keyof StationLook, 'powered' | 'colors' | 'counts'>;

export const STATION_NUMBERS: Record<StationNumber, NumberControl> = {
	litWindows: { label: 'Lit windows', min: 0, max: 2, step: 0.05 },
	damage: { label: 'Damage', min: 0, max: 1, step: 0.01 },
	...SURFACE_NUMBERS,
	wear: { label: 'Wear', min: 0, max: 1, step: 0.01 },
	seed: { ...SEED, label: 'Wear and damage seed' }
};

const COLORS: Record<keyof StationColors, string> = {
	hull: 'Hull',
	plating: 'Plating',
	frame: 'Framework',
	accent: 'Accent',
	windows: 'Windows',
	lights: 'Dock lights'
};

export function stationCounts(stationClass: StationClassId): Record<string, NumberControl> {
	const { counts } = STATIONS[stationClass].model;
	return Object.fromEntries(
		Object.entries(counts).map(([key, { label, min, max }]) => [key, { label, min, max, step: 1 }])
	);
}

/** Labels for the colors that a class has any parts in. */
export function stationColors(stationClass: StationClassId): [keyof StationColors, string][] {
	const { model } = STATIONS[stationClass];
	const used = new Set<unknown>(
		model.parts(startingStationLook(stationClass).counts).map(({ color }) => color)
	);
	return (Object.entries(COLORS) as [keyof StationColors, string][]).filter(
		([key]) => key === 'windows' || used.has(key)
	);
}

/** A copy of a station's look. */
export function stationLook(station: Station): StationLook {
	const { powered, litWindows, damage, finish, texture, wear, seed, colors, counts } = station;
	const numbers = { litWindows, damage, finish, texture, wear, seed };
	return structuredClone({ powered, ...numbers, colors, counts });
}

/** What to keep in the file: whatever differs from the station's class, or null if nothing does. */
export function savedStationLook(station: Station): SavedStationLook | null {
	const look = differences(stationLook(station), startingStationLook(station.stationClass));
	return Object.keys(look).length ? look : null;
}

/** Reads a station's look from a request, or null if any of it is missing or not allowed. */
export function readStationLook(stationClass: StationClassId, value: unknown): StationLook | null {
	if (!isObject(value) || !isObject(value.colors) || !isObject(value.counts)) return null;
	const { powered, colors } = value;
	const numbers = readNumbers(STATION_NUMBERS, value);
	const counts = readNumbers(stationCounts(stationClass), value.counts);
	const names = Object.keys(COLORS);
	if (typeof powered !== 'boolean' || !numbers || !counts) return null;
	if (!Object.values(counts).every(Number.isInteger)) return null;
	if (!names.every((key) => isColor(colors[key]))) return null;
	return {
		powered,
		...numbers,
		colors: Object.fromEntries(names.map((key) => [key, colors[key]])),
		counts
	} as StationLook;
}
