import { startingShipLook } from '$lib/data/orbitalVelocity/ships';
import { startingStationLook } from '$lib/data/orbitalVelocity/stations';
import { stationCounts, stationLook } from '$lib/data/orbitalVelocity/stationTuning';
import { workboatColors } from '$lib/data/orbitalVelocity/workboatPaint';
import { randomNumbers, range } from '$lib/orbitalVelocity/randomLook';
import type {
	LinearColor,
	ObjectProps,
	ShipClass,
	ShipColors,
	ShipLook,
	Station,
	StationColors,
	StationLook,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { shiftColor } from '$lib/orbitalVelocity/colors';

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
export function randomShipLook(
	{ look, model, portWorkboat }: ShipClass,
	random = Math.random
): ShipLook {
	const start = startingShipLook(model);
	const partsOf = () =>
		randomNumbers({ numbers: model.details, colors: {} }, start.details, random);
	if (portWorkboat)
		return { ...look, colors: workboatColors(start.colors, random), details: partsOf() };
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
	return { ...look, colors, details: partsOf() };
}

/** Another size, spin and axis. Its name, description, flags and place are left alone. */
export function randomProps(
	{ kind }: Pick<SystemObject, 'kind'>,
	random = Math.random
): Pick<ObjectProps, 'radius' | 'spin' | 'axis'> {
	const between = (min: number, max: number) => range(min, max, random);
	const round = (value: number) => Number(value.toFixed(2));
	const [radius, spin] =
		kind === 'planet'
			? [between(50, 240), between(0.005, 0.07)]
			: [between(35, 90), between(0.08, 0.4)];
	return {
		radius: Math.round(radius),
		spin: Number((random() < 0.5 ? -spin : spin).toFixed(3)),
		axis: [round(between(-0.6, 0.6)), round(between(0.6, 1)), round(between(0.1, 0.6))]
	};
}
