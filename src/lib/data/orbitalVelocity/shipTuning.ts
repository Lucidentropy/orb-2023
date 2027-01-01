import type {
	ShipClass,
	ShipClassId,
	ShipColors,
	ShipExhaust,
	ShipFlags,
	ShipLook,
	ShipSpecs,
	ShipStats,
	ShipTuning
} from '$lib/types/orbitalVelocity';
import { isCargoGroup } from './cargoGroups';
import { SURFACE_NUMBERS } from './finishes';
import { differences, isColor, isObject, readNumbers, SEED } from './lookTuning';
import { SHIPS, startingShipLook } from './ships';
import type { NumberControl } from './tuning';

/** One slider for every ship stat, with the limits it's shown and saved within. */
export const STAT_NUMBERS: Record<keyof ShipStats, NumberControl> = {
	maxSpeed: { label: 'Top speed', min: 50, max: 2000, step: 10 },
	acceleration: { label: 'Acceleration', min: 20, max: 1500, step: 10 },
	turnRate: { label: 'Turning (°/s)', min: 5, max: 400, step: 1, degrees: true },
	lean: { label: 'Lean in turns (°)', min: 0, max: 85, step: 1, degrees: true },
	length: { label: 'Length (px)', min: 10, max: 5000, step: 1 }
};

type ExhaustColor = 'color' | 'sparkColor';

/** In the order they're shown. */
export const EXHAUST_COLORS: Record<ExhaustColor, string> = {
	color: 'Trail color',
	sparkColor: 'Spark color'
};

export const EXHAUST_NUMBERS: Record<Exclude<keyof ShipExhaust, ExhaustColor>, NumberControl> = {
	length: { label: 'Trail length', min: 0.2, max: 10, step: 0.1 },
	life: { label: 'Bend in turns', min: 0.1, max: 1.5, step: 0.05 },
	width: { label: 'Trail width', min: 0.2, max: 5, step: 0.05 },
	endWidth: { label: 'Width at the end', min: 0, max: 8, step: 0.05 },
	falloff: { label: 'Fade', min: 0.5, max: 6, step: 0.1 },
	brightness: { label: 'Brightness', min: 0, max: 4, step: 0.05 },
	heat: { label: 'White core', min: 0, max: 1, step: 0.01 },
	flicker: { label: 'Flicker', min: 0, max: 1, step: 0.01 },
	glow: { label: 'Engine glow', min: 0, max: 4, step: 0.05 },
	sparks: { label: 'Sparks per second', min: 0, max: 200, step: 1 },
	sparkLife: { label: 'Sparks last (s)', min: 0.1, max: 3, step: 0.05 },
	sparkSize: { label: 'Spark size', min: 0.5, max: 8, step: 0.1 },
	sparkSpread: { label: 'Spark spread (°)', min: 0, max: 90, step: 1, degrees: true },
	sparkBrightness: { label: 'Spark brightness', min: 0, max: 3, step: 0.05 }
};

function readShipExhaust(value: unknown): ShipExhaust | null {
	if (!isObject(value)) return null;
	const { color, sparkColor } = value;
	const numbers = readNumbers(EXHAUST_NUMBERS, value);
	if (!numbers || !isColor(color) || !isColor(sparkColor)) return null;
	return { color, ...numbers, sparkColor } as ShipExhaust;
}

export const LOOK_NUMBERS: Record<
	Exclude<keyof ShipLook, 'powered' | 'colors' | 'details'>,
	NumberControl
> = {
	...SURFACE_NUMBERS,
	shine: { label: 'Shine', min: 0, max: 3, step: 0.05 },
	panelLines: { label: 'Panel lines', min: 0, max: 1, step: 0.01 },
	wear: { label: 'Wear and dirt', min: 0, max: 1, step: 0.01 },
	damage: { label: 'Damage', min: 0, max: 1, step: 0.01 },
	seed: { ...SEED, label: 'Wear and damage seed' }
};

const LOOK_COLORS: Record<keyof ShipColors, string> = {
	hull: 'Hull',
	plating: 'Plating',
	trim: 'Trim',
	nozzles: 'Nozzles',
	glass: 'Cockpit glass',
	windows: 'Windows',
	crates: 'Containers',
	otherCrates: 'Other containers',
	leftLight: 'Left light',
	rightLight: 'Right light'
};

/** Labels for the colors that a ship has any parts in. */
export function shipColors(id: ShipClassId): [keyof ShipColors, string][] {
	const { model } = SHIPS[id];
	const { parts } = model.build(startingShipLook(model).details);
	const used = new Set<string>(parts.map(({ color }) => color));
	return (Object.entries(LOOK_COLORS) as [keyof ShipColors, string][]).filter(([key]) =>
		used.has(key)
	);
}

/** What to keep in the file: whatever differs from how the ship's model starts out. */
export function savedShipLook({ look, model }: ShipClass): object {
	return differences(look, startingShipLook(model));
}

export function readShipLook(id: ShipClassId, value: unknown): ShipLook | null {
	if (!isObject(value) || !isObject(value.colors) || !isObject(value.details)) return null;
	const { powered, colors } = value;
	const controls = SHIPS[id].model.details;
	const numbers = readNumbers(LOOK_NUMBERS, value);
	const details = readNumbers(controls, value.details) as ShipLook['details'] | null;
	const names = Object.keys(LOOK_COLORS);
	if (typeof powered !== 'boolean' || !numbers || !details) return null;
	const counts = Object.keys(controls).filter((key) => controls[key].step === 1);
	if (!counts.every((key) => Number.isInteger(details[key]))) return null;
	if (!names.every((key) => isColor(colors[key]))) return null;
	return {
		powered,
		...numbers,
		colors: Object.fromEntries(names.map((key) => [key, colors[key]])),
		details
	} as unknown as ShipLook;
}

export const SPEC_NUMBERS: Record<Exclude<keyof ShipSpecs, 'specialty'>, NumberControl> = {
	health: { label: 'Health', min: 1, max: 20000, step: 1 },
	healthRepair: { label: 'Health repair per second', min: 0, max: 100, step: 0.5 },
	shield: { label: 'Shield', min: 0, max: 20000, step: 1 },
	shieldRecharge: { label: 'Shield recharge per second', min: 0, max: 100, step: 0.5 },
	cargo: { label: 'Cargo (tons)', min: 0, max: 50000, step: 1 },
	passengers: { label: 'Passengers', min: 0, max: 10000, step: 1 },
	fuel: { label: 'Fuel (jumps)', min: 0, max: 30, step: 1 },
	mass: { label: 'Mass (tons)', min: 0.1, max: 20000, step: 0.1 },
	upgradeSpace: { label: 'Upgrade space (tons)', min: 0, max: 5000, step: 1 },
	guns: { label: 'Most guns', min: 0, max: 64, step: 1 },
	turrets: { label: 'Most turrets', min: 0, max: 64, step: 1 },
	secondaries: { label: 'Secondaries', min: 0, max: 4, step: 1 },
	specialtyRoom: {
		label: 'Tons of its specialty that take 1 t of space',
		min: 1,
		max: 10,
		step: 0.5
	},
	price: { label: 'Hull price (credits)', min: 0, max: 100000000, step: 1000 }
};

export const FLAGS: Record<keyof ShipFlags, string> = {
	canHaveHangarBay: 'Can have a hangar bay',
	fitsInHangarBay: 'Fits in a hangar bay',
	canUseRetroThrusters: 'Can use retro thrusters',
	hasRetroThrusters: 'Retro thrusters built in',
	hasInertiaDampeners: 'Inertia dampeners',
	stationary: 'Stationary',
	untargetable: 'Can’t be targeted',
	allowRandomPalette: 'Random colors when nobody paints it',
	takesLivery: 'Takes its faction’s livery'
};

function readShipFlags(value: unknown): ShipFlags | null {
	if (!isObject(value)) return null;
	const entries = Object.keys(FLAGS).map((key) => [key, value[key]]);
	if (!entries.every(([, on]) => typeof on === 'boolean')) return null;
	return Object.fromEntries(entries) as ShipFlags;
}

/** Reads everything that's tuned about a ship from a request, or null if any of it is missing or not allowed. */
export function readShipTuning(id: ShipClassId, value: unknown): ShipTuning | null {
	if (!isObject(value) || !isObject(value.stats) || !isObject(value.specs)) return null;
	const stats = readNumbers(STAT_NUMBERS, value.stats) as ShipStats | null;
	const exhaust = readShipExhaust(value.exhaust);
	const look = readShipLook(id, value.look);
	const specs = readNumbers(SPEC_NUMBERS, value.specs);
	const { specialty } = value.specs;
	const flags = readShipFlags(value.flags);
	if (!stats || !exhaust || !look || !specs || !flags) return null;
	if (!isCargoGroup(specialty)) return null;
	return { stats, exhaust, look, specs: { ...specs, specialty } as ShipSpecs, flags };
}
