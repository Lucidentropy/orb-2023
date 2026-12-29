import { SEED } from '$lib/data/orbitalVelocity/lookTuning';
import { toShown, toStored, type NumberControl } from '$lib/data/orbitalVelocity/tuning';
import { shiftColor } from '$lib/orbitalVelocity/colors';
import { range } from '$lib/orbitalVelocity/randomLook';
import { rollNumber } from '$lib/orbitalVelocity/rollLook';
import type { Throw } from './ui/dice';

/** Anywhere in the range except where it is, so that every press shows. */
function anyNumber(control: NumberControl, now: number): number {
	const { min, max, step } = control;
	const steps = Math.round((max - min) / step);
	const at = Math.round((toShown(control, now) - min) / step);
	const picked = Math.floor(Math.random() * steps);
	const next = picked < at ? picked : picked + 1;
	return toStored(control, Number((min + next * step).toFixed(4)));
}

export const oneThrow: Throw = {
	number: anyNumber,
	color: () =>
		shiftColor([1, 0, 0], {
			hue: range(0, 360),
			saturation: -range(0, 0.8),
			lightness: range(0.3, 1.6)
		})
};

/** Colors turn together, and what starts switched off mostly stays off, as with Randomize. */
export function groupThrow(): Throw {
	const hue = range(0, 360);
	const tint = range(-0.15, 0.2);
	return {
		number: (control, now, start) => {
			if (start === undefined || control.names) return anyNumber(control, now);
			const { min, max, step, degrees } = control;
			const name = control === SEED ? '.seed' : '';
			return rollNumber([name, min, max, step, degrees ? 1 : 0], start, Math.random);
		},
		color: (start) =>
			shiftColor(start, {
				hue: hue + range(-25, 25),
				saturation: tint + range(-0.05, 0.05),
				lightness: range(0.85, 1.15)
			})
	};
}
