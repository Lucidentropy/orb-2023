import {
	LOOK_CONTROLS,
	STARTING_CITIES,
	STARTING_MOONLETS,
	STARTING_SHELL,
	startingLook,
	surfaceControls,
	type LookControls
} from '$lib/data/orbitalVelocity/lookTuning';
import { PLANET_LOOKS } from '$lib/data/orbitalVelocity/planets';
import { RING_STYLES } from '$lib/data/orbitalVelocity/ringLooks';
import { toShown, toStored, type NumberControl } from '$lib/data/orbitalVelocity/tuning';
import type {
	LinearColor,
	PlanetLook,
	PlanetMoonlets,
	PlanetRings
} from '$lib/types/orbitalVelocity';
import { shiftColor } from './colors';
import { between, seededRandom, type Random } from './random';

/** How far a setting strays from its ready-made value, as a share of its whole range. */
const SPREAD = 0.35;
const MIN_RING_WIDTH = 0.12;
const MIN_MOONLET_WIDTH = 0.1;
const RING_REACH = { inner: 2.5, outer: 3.25 };
/** How many random numbers rings took before they had styles. */
const RING_DRAWS = 23;

type Recolor = (color: LinearColor, random?: Random) => LinearColor;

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
		Object.entries(numbers).flatMap(([key, control]) => {
			if (control.later) return [];
			const whole = key === 'seed' || 'names' in control;
			return [
				[
					key,
					whole
						? Math.floor(range(control.min, control.max + 1, random))
						: randomNumber(control, from[key], random)
				]
			];
		})
	);
}

/**
 * Rings in any of the styles, with other settings and colors, but no rocks or such unless the style
 * has them. Always takes as many numbers from `random` as rings used to, so that everything made after
 * them from the same seed stays as it was.
 */
function randomRings(random: Random, recolor: Recolor): PlanetRings {
	const own = seededRandom(random() * 2 ** 32);
	for (let i = 1; i < RING_DRAWS; i++) random();
	const styles = Object.values(RING_STYLES);
	const { look } = styles[Math.floor(own() * styles.length)];
	const next: PlanetRings = { ...look, ...randomNumbers(LOOK_CONTROLS.rings, look, own) };
	for (const key of ['gapWidth', 'gaps', 'clumps', 'waves', 'rocks', 'sparkle', 'glow'] as const)
		if (!look[key]) next[key] = 0;
	const inner = Math.min(next.inner, RING_REACH.inner);
	const width = Math.max(MIN_RING_WIDTH, (look.outer - look.inner) * range(0.7, 1.35, own));
	const { primary, secondary, accent } = look.colors;
	return {
		...next,
		inner: Number(inner.toFixed(2)),
		outer: Number(Math.min(inner + width, RING_REACH.outer).toFixed(2)),
		opacity: Math.max(next.opacity, Number((look.opacity * 0.7).toFixed(2))),
		colors: {
			primary: recolor(primary, own),
			secondary: recolor(secondary, own),
			accent: recolor(accent, own)
		}
	};
}

/** Other rocks in orbit, about as many and as far out as they start. */
function randomMoonlets(
	moonlets: PlanetMoonlets,
	random: Random,
	recolor: Recolor
): PlanetMoonlets {
	const next = {
		...moonlets,
		...randomNumbers(LOOK_CONTROLS.moonlets, STARTING_MOONLETS, random)
	};
	const { rock, scrap } = STARTING_MOONLETS.colors;
	return {
		...next,
		scrap: moonlets.scrap && next.scrap,
		outer: Math.max(next.outer, next.inner + MIN_MOONLET_WIDTH),
		colors: { rock: recolor(rock, random), scrap: recolor(scrap, random) }
	};
}

/** Other colors for a planet, with everything else about it as it was. */
export function randomColors(look: PlanetLook, random = Math.random): PlanetLook {
	const { surface, atmosphere, rings } = randomLook(look, random);
	const air = look.atmosphere;
	return {
		...look,
		surface: { ...look.surface, colors: surface.colors },
		atmosphere: air &&
			atmosphere && {
				...air,
				color: atmosphere.color,
				clouds: air.clouds &&
					atmosphere.clouds && { ...air.clouds, color: atmosphere.clouds.color },
				shell: air.shell && atmosphere.shell && { ...air.shell, color: atmosphere.shell.color }
			},
		rings: look.rings && rings && { ...look.rings, colors: rings.colors }
	} as PlanetLook;
}

/**
 * Other settings and colors for a planet, keeping its type and which of atmosphere, clouds and
 * rings it has. Colors come from the type's own, all turned about as far around the color wheel,
 * so they still go together and keep their light and dark.
 */
export function randomLook(
	{ surface, atmosphere, rings, cities, moonlets, features }: PlanetLook,
	random = Math.random,
	/** The most the colors turn, in degrees. */
	turn = 360
): PlanetLook {
	const hue = range(0, turn, random);
	const tint = range(-0.15, 0.2, random);
	const recolor: Recolor = (color, from = random) =>
		shiftColor(color, {
			hue: hue + range(-25, 25, from),
			saturation: tint + range(-0.05, 0.05, from),
			lightness: range(0.85, 1.15, from)
		});
	const recolorAll = (colors: Record<string, LinearColor>) =>
		Object.fromEntries(Object.entries(colors).map(([name, color]) => [name, recolor(color)]));

	const start = startingLook(surface.type);
	const air = start.atmosphere ?? PLANET_LOOKS.earthlike.atmosphere;
	const clouds = air.clouds ?? PLANET_LOOKS.earthlike.atmosphere.clouds;
	return {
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
		rings: rings && randomRings(random, recolor),
		cities: cities && {
			...cities,
			...randomNumbers(LOOK_CONTROLS.cities, STARTING_CITIES, random)
		},
		moonlets: moonlets && randomMoonlets(moonlets, seededRandom(random() * 2 ** 32), recolor),
		features
	} as PlanetLook;
}
