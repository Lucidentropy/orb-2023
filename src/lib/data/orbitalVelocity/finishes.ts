import type { NumberControl } from './tuning';

/** What a hull is made of, in the order the shader has them. */
export const FINISHES = [
	'Plated',
	'Armored',
	'Bodywork',
	'Brushed metal',
	'Chrome',
	'Carbon fiber',
	'Gold foil',
	'Ceramic tiles'
];

/** Settings that ships and stations share. */
export const SURFACE_NUMBERS = {
	finish: { label: 'Hull material', min: 0, max: FINISHES.length - 1, step: 1, names: FINISHES },
	texture: { label: 'Material strength', min: 0, max: 1, step: 0.01 }
} satisfies Record<string, NumberControl>;
