import type { SystemLight } from '$lib/types/orbitalVelocity';
import { isColor, isObject, readNumbers } from './lookTuning';
import type { NumberControl } from './tuning';

/** Light from the system's own star, until a system gets its own. The rest is for when Global light is on. */
export const DEFAULT_LIGHT: SystemLight = {
	global: false,
	color: [1, 1, 1],
	strength: 1,
	angle: 5.4507
};

export const LIGHT_NUMBERS: Record<'strength' | 'angle', NumberControl> = {
	strength: { label: 'Brightness', min: 0, max: 3, step: 0.05 },
	angle: { label: 'Comes from (°)', min: 0, max: 360, step: 1, degrees: true }
};

export function readSystemLight(value: unknown): SystemLight | null {
	if (!isObject(value) || typeof value.global !== 'boolean' || !isColor(value.color)) return null;
	const numbers = readNumbers(LIGHT_NUMBERS, value);
	return numbers && ({ global: value.global, color: value.color, ...numbers } as SystemLight);
}

/** The light in a system's file, which only has one after it was edited. */
export function savedLight(file: object, start: Partial<SystemLight> = {}): SystemLight {
	return ('light' in file && readSystemLight(file.light)) || { ...DEFAULT_LIGHT, ...start };
}
