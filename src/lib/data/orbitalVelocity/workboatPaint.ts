import { shiftColor } from '$lib/orbitalVelocity/colors';
import { between, type Random } from '$lib/orbitalVelocity/random';
import type { LinearColor, ShipColors } from '$lib/types/orbitalVelocity';

const PAINTS = {
	white: [
		[0.72, 0.72, 0.69],
		[0.66, 0.62, 0.52],
		[0.58, 0.54, 0.43]
	],
	gray: [
		[0.4, 0.42, 0.42],
		[0.25, 0.265, 0.27],
		[0.34, 0.33, 0.29]
	],
	orange: [
		[0.7, 0.24, 0.035],
		[0.6, 0.17, 0.025],
		[0.66, 0.33, 0.05]
	],
	green: [
		[0.14, 0.33, 0.19],
		[0.08, 0.2, 0.12],
		[0.27, 0.34, 0.16]
	]
} satisfies Record<string, LinearColor[]>;
type Paint = keyof typeof PAINTS;

const SCHEMES: [hull: Paint, accent: Paint, second: Paint][] = [
	['white', 'orange', 'gray'],
	['white', 'orange', 'green'],
	['white', 'green', 'orange'],
	['white', 'green', 'gray'],
	['gray', 'orange', 'white'],
	['gray', 'green', 'white'],
	['gray', 'orange', 'green'],
	['orange', 'white', 'gray'],
	['orange', 'gray', 'white'],
	['green', 'orange', 'white'],
	['green', 'white', 'gray']
];

export function workboatColors(colors: ShipColors, random: Random): ShipColors {
	const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)];
	const shade = (color: LinearColor, spread = 0.08): LinearColor =>
		shiftColor(color, {
			hue: 0,
			saturation: 0,
			lightness: between(random, [1 - spread, 1 + spread])
		});
	const [hull, crates, otherCrates] = pick(SCHEMES).map((paint) => shade(pick(PAINTS[paint])));
	return {
		...colors,
		hull,
		crates,
		otherCrates,
		plating: shade(colors.plating, 0.2),
		trim: shade(colors.trim, 0.2)
	};
}
