import {
	LOOK_CONTROLS,
	STARTING_SHELL,
	startingLook,
	surfaceControls,
	type LookControls
} from '$lib/data/orbitalVelocity/lookTuning';
import { PLANET_LOOKS } from '$lib/data/orbitalVelocity/planets';
import { startingShipLook } from '$lib/data/orbitalVelocity/ships';
import { startingStationLook } from '$lib/data/orbitalVelocity/stations';
import { stationCounts, stationLook } from '$lib/data/orbitalVelocity/stationTuning';
import { toShown, toStored, type NumberControl } from '$lib/data/orbitalVelocity/tuning';
import type {
	LinearColor,
	ObjectProps,
	PlanetLook,
	PlanetRings,
	ShipClass,
	ShipColors,
	ShipLook,
	Station,
	StationColors,
	StationLook,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { shiftColor } from './colors';
import { between } from './random';

/** How far a setting strays from its ready-made value, as a share of its whole range. */
const SPREAD = 0.35;
const MIN_RING_WIDTH = 0.3;

const range = (min: number, max: number, random = Math.random) => between(random, [min, max]);

/** Mostly near the ready-made value, so the result still looks like its type. */
function randomNumber(control: NumberControl, start: number, random = Math.random): number {
	const { min, max, step } = control;
	const strayed = toShown(control, start) + range(-1, 1, random) * random() * (max - min) * SPREAD;
	return toStored(control, Number((Math.round(strayed / step) * step).toFixed(4)));
}

function randomNumbers(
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
export function randomLook({ surface, atmosphere, rings }: PlanetLook): PlanetLook {
	const hue = range(0, 360);
	const tint = range(-0.15, 0.2);
	const recolor = (color: LinearColor) =>
		shiftColor(color, {
			hue: hue + range(-25, 25),
			saturation: tint + range(-0.05, 0.05),
			lightness: range(0.85, 1.15)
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
			...randomNumbers(surfaceControls(surface.type), start.surface),
			colors: recolorAll(start.surface.colors)
		},
		atmosphere: atmosphere && {
			...atmosphere,
			...randomNumbers(LOOK_CONTROLS.atmosphere, air),
			color: recolor(air.color),
			clouds: atmosphere.clouds && {
				...atmosphere.clouds,
				...randomNumbers(LOOK_CONTROLS.clouds, clouds),
				color: recolor(clouds.color)
			},
			shell: atmosphere.shell && {
				...atmosphere.shell,
				...randomNumbers(LOOK_CONTROLS.shell, STARTING_SHELL),
				color: recolor(STARTING_SHELL.color)
			}
		},
		rings: rings && {
			...rings,
			...randomNumbers(LOOK_CONTROLS.rings, ringStart),
			colors: recolorAll(ringStart.colors) as PlanetRings['colors']
		}
	} as PlanetLook;
	if (next.rings) {
		const { inner, outer } = next.rings;
		next.rings.inner = Number(Math.min(inner, 2.5).toFixed(2));
		next.rings.outer = Number(Math.max(outer, next.rings.inner + MIN_RING_WIDTH).toFixed(2));
	}
	return next;
}

/** Other colors and part counts for a station. Its lights and damage are left alone. */
export function randomStationLook(station: Station): StationLook {
	const start = startingStationLook(station.stationClass);
	const hue = range(0, 360);
	const tint = range(0, 0.09);
	const recolor = (color: LinearColor, saturation: number) =>
		shiftColor(color, { hue: hue + range(-25, 25), saturation, lightness: range(0.8, 1.15) });
	const { hull, plating, frame, accent, windows, lights } = start.colors;
	const colors: StationColors = {
		hull: recolor(hull, tint),
		plating: recolor(plating, tint * 0.7),
		frame: recolor(frame, tint),
		accent: recolor(accent, 0),
		windows: recolor(windows, 0),
		lights: recolor(lights, 0)
	};
	const counts = randomNumbers(
		{ numbers: stationCounts(station.stationClass), colors: {} },
		start.counts
	);
	return { ...stationLook(station), colors, counts };
}

/** Other colors and details for a ship. Its lights, wear and damage are left alone. */
export function randomShipLook({ look, model }: ShipClass, random = Math.random): ShipLook {
	const start = startingShipLook(model);
	const hue = range(0, 360, random);
	const tint = range(0, 0.15, random);
	const tints: Partial<Record<keyof ShipColors, number>> = {
		hull: tint,
		plating: tint * 0.7,
		trim: tint * 0.7,
		glass: 0,
		crates: 0,
		otherCrates: 0
	};
	const colors = { ...look.colors };
	for (const [key, saturation] of Object.entries(tints) as [keyof ShipColors, number][])
		colors[key] = shiftColor(start.colors[key], {
			hue: hue + range(-25, 25, random),
			saturation,
			lightness: range(0.8, 1.15, random)
		});
	const details = randomNumbers({ numbers: model.details, colors: {} }, start.details, random);
	return { ...look, colors, details };
}

/** Another size, spin and axis. Its name, description, flags and place are left alone. */
export function randomProps({
	kind
}: Pick<SystemObject, 'kind'>): Pick<ObjectProps, 'radius' | 'spin' | 'axis'> {
	const round = (value: number) => Number(value.toFixed(2));
	const [radius, spin] =
		kind === 'planet' ? [range(50, 240), range(0.005, 0.07)] : [range(35, 90), range(0.08, 0.4)];
	return {
		radius: Math.round(radius),
		spin: Number((Math.random() < 0.5 ? -spin : spin).toFixed(3)),
		axis: [round(range(-0.6, 0.6)), round(range(0.6, 1)), round(range(0.1, 0.6))]
	};
}
