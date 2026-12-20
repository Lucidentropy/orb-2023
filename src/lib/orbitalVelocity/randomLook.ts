import {
	LOOK_CONTROLS,
	STARTING_CITIES,
	STARTING_SHELL,
	startingLook,
	surfaceControls,
	type LookControls
} from '$lib/data/orbitalVelocity/lookTuning';
import { PLANET_LOOKS } from '$lib/data/orbitalVelocity/planets';
import { toShown, toStored, type NumberControl } from '$lib/data/orbitalVelocity/tuning';
import type { LinearColor, PlanetLook, PlanetRings } from '$lib/types/orbitalVelocity';
import { shiftColor } from './colors';
import { between } from './random';

/** How far a setting strays from its ready-made value, as a share of its whole range. */
const SPREAD = 0.35;
const MIN_RING_WIDTH = 0.3;

export const range = (min: number, max: number, random = Math.random) =>
	between(random, [min, max]);

/** Mostly near the ready-made value, so the result still looks like its type. */
function randomNumber(control: NumberControl, start: number, random = Math.random): number {
	const { min, max, step } = control;
	const strayed = toShown(control, start) + range(-1, 1, random) * random() * (max - min) * SPREAD;
	return toStored(control, Number((Math.round(strayed / step) * step).toFixed(4)));
}

export function randomNumbers(
	{ numbers }: LookControls,
	start: object,
	random = Math.random
): Record<string, number> {
	const from = start as Record<string, number>;
	return Object.fromEntries(
		Object.entries(numbers).map(([key, control]) => [
			key,
			key === 'seed' || 'names' in control
				? Math.floor(range(control.min, control.max + 1, random))
				: randomNumber(control, from[key], random)
		])
	);
}

/**
 * Other settings and colors for a planet, keeping its type and which of atmosphere, clouds and
 * rings it has. Colors come from the type's own, all turned about as far around the color wheel,
 * so they still go together and keep their light and dark.
 */
export function randomLook(
	{ surface, atmosphere, rings, cities }: PlanetLook,
	random = Math.random,
	/** The most the colors turn, in degrees. */
	turn = 360
): PlanetLook {
	const hue = range(0, turn, random);
	const tint = range(-0.15, 0.2, random);
	const recolor = (color: LinearColor) =>
		shiftColor(color, {
			hue: hue + range(-25, 25, random),
			saturation: tint + range(-0.05, 0.05, random),
			lightness: range(0.85, 1.15, random)
		});
	const recolorAll = (colors: Record<string, LinearColor>) =>
		Object.fromEntries(Object.entries(colors).map(([name, color]) => [name, recolor(color)]));

	const start = startingLook(surface.type);
	const air = start.atmosphere ?? PLANET_LOOKS.earthlike.atmosphere;
	const clouds = air.clouds ?? PLANET_LOOKS.earthlike.atmosphere.clouds;
	const ringStart = PLANET_LOOKS.ringedGiant.rings;
	const next = {
		surface: {
			...surface,
			...randomNumbers(surfaceControls(surface.type), start.surface, random),
			colors: recolorAll(start.surface.colors)
		},
		atmosphere: atmosphere && {
			...atmosphere,
			...randomNumbers(LOOK_CONTROLS.atmosphere, air, random),
			color: recolor(air.color),
			clouds: atmosphere.clouds && {
				...atmosphere.clouds,
				...randomNumbers(LOOK_CONTROLS.clouds, clouds, random),
				color: recolor(clouds.color)
			},
			shell: atmosphere.shell && {
				...atmosphere.shell,
				...randomNumbers(LOOK_CONTROLS.shell, STARTING_SHELL, random),
				color: recolor(STARTING_SHELL.color)
			}
		},
		rings: rings && {
			...rings,
			...randomNumbers(LOOK_CONTROLS.rings, ringStart, random),
			colors: recolorAll(ringStart.colors) as PlanetRings['colors']
		},
		cities: cities && {
			...cities,
			...randomNumbers(LOOK_CONTROLS.cities, STARTING_CITIES, random)
		}
	} as PlanetLook;
	if (next.rings) {
		const { inner, outer } = next.rings;
		next.rings.inner = Number(Math.min(inner, 2.5).toFixed(2));
		next.rings.outer = Number(Math.max(outer, next.rings.inner + MIN_RING_WIDTH).toFixed(2));
	}
	return next;
}
