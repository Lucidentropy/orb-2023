import type {
	LinearColor,
	Planet,
	PlanetAtmosphere,
	PlanetCities,
	PlanetLook,
	PlanetRings,
	PlanetSurface
} from '$lib/types/orbitalVelocity';
import { PLANET_LOOKS } from './planets';
import { isAllowed, type NumberControl } from './tuning';

export type SurfaceType = PlanetSurface['type'];
type Clouds = NonNullable<PlanetAtmosphere['clouds']>;
type Shell = NonNullable<PlanetAtmosphere['shell']>;

/** Controls for one part of a look. Keys are the same as in the part itself. */
export interface LookControls {
	numbers: Record<string, NumberControl>;
	/** Labels for the part's `colors`. */
	colors: Record<string, string>;
}

/** Makes a part without a control for one of its settings or colors fail the type check. */
interface ControlsFor<Part, Colors> {
	numbers: Record<
		Exclude<keyof Part, 'type' | 'color' | 'colors' | 'clouds' | 'shell'>,
		NumberControl
	>;
	colors: Record<keyof Colors, string>;
}

type SurfaceControls = {
	[Type in SurfaceType]: ControlsFor<
		Extract<PlanetSurface, { type: Type }>,
		Extract<PlanetSurface, { type: Type }>['colors']
	> & {
		name: string;
		/** What a planet switched to this type starts out as. */
		start: PlanetLook;
	};
};

export const SEED: NumberControl = { label: 'Seed', min: 1, max: 999, step: 1 };
const SCALE: NumberControl = { label: 'Feature scale', min: 0.3, max: 5, step: 0.05 };
const share = (label: string): NumberControl => ({ label, min: 0, max: 1, step: 0.01 });

const SURFACES: SurfaceControls = {
	terran: {
		name: 'Land and sea',
		start: PLANET_LOOKS.earthlike,
		numbers: { seed: SEED, scale: SCALE, water: share('Sea'), iceCaps: share('Ice caps') },
		colors: {
			deep: 'Deep sea',
			shallow: 'Shallow sea',
			sand: 'Beaches',
			lush: 'Green land',
			dry: 'Dry land',
			rock: 'Mountains',
			ice: 'Ice'
		}
	},
	gas: {
		name: 'Gas giant',
		start: PLANET_LOOKS.gasGiant,
		numbers: {
			seed: SEED,
			scale: SCALE,
			bands: { label: 'Bands', min: 2, max: 20, step: 0.5 },
			turbulence: { label: 'Turbulence', min: 0, max: 2, step: 0.05 },
			storms: { label: 'Storms', min: 0, max: 12, step: 1 },
			flow: { label: 'Band movement', min: 0, max: 1, step: 0.05 }
		},
		colors: { primary: 'Primary', secondary: 'Secondary', accent: 'Accent', storm: 'Storms' }
	},
	cratered: {
		name: 'Cratered rock',
		start: PLANET_LOOKS.crateredRock,
		numbers: {
			seed: SEED,
			scale: SCALE,
			craters: { label: 'Craters', min: 0, max: 2000, step: 10 },
			largest: { label: 'Largest crater', min: 0.05, max: 0.6, step: 0.01 },
			fresh: { label: 'Craters with rays', min: 0, max: 12, step: 1 },
			roughness: { label: 'Roughness', min: 0, max: 3, step: 0.05 }
		},
		colors: { primary: 'Highlands', secondary: 'Plains', dust: 'Rays' }
	},
	dunes: {
		name: 'Desert',
		start: PLANET_LOOKS.desert,
		numbers: {
			seed: SEED,
			scale: SCALE,
			dunes: { label: 'Dunes', min: 5, max: 50, step: 1 },
			rock: share('Bare rock')
		},
		colors: { primary: 'Primary sand', secondary: 'Secondary sand', crest: 'Crests', rock: 'Rock' }
	},
	lava: {
		name: 'Lava world',
		start: PLANET_LOOKS.lava,
		numbers: {
			seed: SEED,
			scale: SCALE,
			plates: { label: 'Plates', min: 5, max: 60, step: 1 },
			molten: share('Lava lakes')
		},
		colors: { primary: 'Primary crust', secondary: 'Secondary crust', glow: 'Glow' }
	},
	ice: {
		name: 'Ice world',
		start: PLANET_LOOKS.ice,
		numbers: {
			seed: SEED,
			scale: SCALE,
			cracks: { label: 'Cracks', min: 0, max: 150, step: 1 }
		},
		colors: { primary: 'Primary ice', secondary: 'Secondary ice', crack: 'Cracks' }
	},
	star: {
		name: 'Star',
		start: PLANET_LOOKS.star,
		numbers: {
			seed: SEED,
			scale: SCALE,
			corona: { label: 'Flame reach', min: 0.1, max: 1.5, step: 0.05 },
			light: { label: 'Light on ships', min: 0, max: 3, step: 0.05 },
			lightReach: { label: 'Light reach', min: 0.5, max: 8, step: 0.1 },
			flares: { label: 'Flares a minute', min: 0, max: 60, step: 1 },
			flarePlumes: { label: 'Plumes per flare', min: 1, max: 8, step: 1 },
			flareHeight: { label: 'Plume height', min: 0.1, max: 1.5, step: 0.05 },
			flareWidth: { label: 'Plume width', min: 0.02, max: 0.4, step: 0.01 },
			flareTime: { label: 'Flare length (s)', min: 2, max: 30, step: 0.5 }
		},
		colors: {
			hot: 'Hottest',
			primary: 'Primary',
			secondary: 'Secondary',
			light: 'Light on ships'
		}
	}
};

export const SURFACE_TYPES = Object.entries(SURFACES).map(([type, { name }]) => ({
	type: type as SurfaceType,
	name
}));

const ATMOSPHERE: ControlsFor<PlanetAtmosphere, { color: LinearColor }> = {
	numbers: {
		thickness: { label: 'Glow reach', min: 0.01, max: 0.4, step: 0.01 },
		haze: share('Haze')
	},
	colors: { color: 'Air' }
};

const CLOUDS: ControlsFor<Clouds, { color: LinearColor }> = {
	numbers: {
		seed: SEED,
		cover: share('Cloud cover'),
		drift: { label: 'Cloud drift (°/s)', min: -5, max: 5, step: 0.1, degrees: true }
	},
	colors: { color: 'Clouds' }
};

const SHELL: ControlsFor<Shell, { color: LinearColor }> = {
	numbers: {
		height: { label: 'Height', min: 0.02, max: 0.5, step: 0.01 },
		opacity: share('Cover over the face'),
		edge: share('Cover along the edge'),
		softness: share('Edge softness'),
		glow: share('Glow on the night side')
	},
	colors: { color: 'Shell' }
};

/** What a shell starts out as when it's switched on. */
export const STARTING_SHELL: Shell = {
	color: [0.1, 0.55, 0.9],
	height: 0.06,
	opacity: 0.12,
	edge: 0.7,
	softness: 0.5,
	glow: 0.1
};

const RINGS: ControlsFor<PlanetRings, PlanetRings['colors']> = {
	numbers: {
		seed: SEED,
		inner: { label: 'Inner edge', min: 1.05, max: 3.9, step: 0.01 },
		outer: { label: 'Outer edge', min: 1.15, max: 4, step: 0.01 },
		gap: share('Gap position'),
		gapWidth: { label: 'Gap width', min: 0, max: 0.5, step: 0.01 },
		ringlets: { label: 'Bands', min: 1, max: 20, step: 0.5 },
		opacity: share('Opacity'),
		softness: share('Edge softness'),
		contrast: share('Band contrast'),
		gaps: { label: 'Narrow gaps', min: 0, max: 8, step: 1 },
		accents: share('Accent bands'),
		clumps: share('Broken up'),
		waves: share('Spiral arms'),
		arms: { label: 'Number of arms', min: 1, max: 8, step: 1 },
		rocks: share('Rocks'),
		rockSize: { label: 'Rock size', min: 0.01, max: 0.08, step: 0.005 },
		sparkle: share('Glitter'),
		glow: share('Glow'),
		tilt: { label: 'Tilt (°)', min: -90, max: 90, step: 1, degrees: true },
		angle: { label: 'Angle (°)', min: -180, max: 180, step: 1, degrees: true }
	},
	colors: { primary: 'Primary', secondary: 'Secondary', accent: 'Accent' }
};

const CITIES: ControlsFor<PlanetCities, { color: LinearColor }> = {
	numbers: {
		seed: SEED,
		cover: share('How built up'),
		scale: { label: 'City scale', min: 0.4, max: 3, step: 0.05 },
		buildings: share('Buildings by day'),
		lights: { label: 'Lights at night', min: 0, max: 3, step: 0.05 }
	},
	colors: { color: 'City lights' }
};

/** What cities start out as when they're switched on. */
export const STARTING_CITIES: PlanetCities = {
	color: [1, 0.62, 0.25],
	seed: 1,
	cover: 0.4,
	scale: 1,
	buildings: 0.6,
	lights: 1
};

export const LOOK_CONTROLS = {
	cities: CITIES,
	atmosphere: ATMOSPHERE,
	clouds: CLOUDS,
	shell: SHELL,
	rings: RINGS
};

export function surfaceControls(type: SurfaceType): LookControls {
	return SURFACES[type];
}

/** A fresh copy of the look a type starts from. */
export function startingLook(type: SurfaceType): PlanetLook {
	return structuredClone(SURFACES[type].start);
}

/** A copy of a planet's look. */
export function planetLook({ surface, atmosphere, rings, cities }: Planet): PlanetLook {
	return structuredClone({ surface, atmosphere, rings, cities });
}

type Values = Record<string, unknown>;

export const isObject = (value: unknown): value is Values =>
	!!value && typeof value === 'object' && !Array.isArray(value);

export const isColor = (value: unknown): value is LinearColor =>
	Array.isArray(value) &&
	value.length === 3 &&
	value.every((part) => typeof part === 'number' && part >= 0 && part <= 1);

/** Only what differs from `start`, to keep the file short. */
export const differences = (value: object, start: object): object =>
	Object.fromEntries(
		Object.entries(value).flatMap(([key, own]) => {
			const other = (start as Values)[key];
			if (JSON.stringify(own) === JSON.stringify(other)) return [];
			return [[key, isObject(own) && isObject(other) ? differences(own, other) : own]];
		})
	);

export function readNumbers(controls: LookControls['numbers'], value: Values): Values | null {
	const entries = Object.entries(controls);
	if (!entries.every(([key, control]) => isAllowed(control, value[key]))) return null;
	return Object.fromEntries(entries.map(([key]) => [key, value[key]]));
}

/** Reads a part with a group of named `colors`. */
function readColored(controls: LookControls, value: unknown): Values | null {
	if (!isObject(value) || !isObject(value.colors)) return null;
	const { colors } = value;
	const numbers = readNumbers(controls.numbers, value);
	const names = Object.keys(controls.colors);
	if (!numbers || !names.every((name) => isColor(colors[name]))) return null;
	return { ...numbers, colors: Object.fromEntries(names.map((name) => [name, colors[name]])) };
}

/** Reads a part with a single `color`. */
function readTinted(controls: LookControls, value: unknown): Values | null {
	if (!isObject(value) || !isColor(value.color)) return null;
	const numbers = readNumbers(controls.numbers, value);
	return numbers && { color: value.color, ...numbers };
}

/** Reads a planet's look from a request, or null if any of it is missing or not allowed. */
export function readPlanetLook(value: unknown): PlanetLook | null {
	if (!isObject(value) || !isObject(value.surface)) return null;
	const { type } = value.surface;
	if (typeof type !== 'string' || !Object.hasOwn(SURFACES, type)) return null;
	const surface = readColored(surfaceControls(type as SurfaceType), value.surface);
	if (!surface) return null;

	let atmosphere: Values | null = null;
	if (value.atmosphere !== null) {
		const air = readTinted(ATMOSPHERE, value.atmosphere);
		if (!air) return null;
		const given = (value.atmosphere as Values).clouds;
		const clouds = given === null ? null : readTinted(CLOUDS, given);
		if (given !== null && !clouds) return null;
		const { shell: givenShell = null } = value.atmosphere as Values;
		const shell = givenShell === null ? null : readTinted(SHELL, givenShell);
		if (givenShell !== null && !shell) return null;
		atmosphere = { ...air, clouds, shell };
	}

	let rings: Values | null = null;
	if (value.rings !== null) {
		rings = readColored(RINGS, value.rings);
		if (!rings || Number(rings.inner) >= Number(rings.outer)) return null;
	}
	const { cities: given = null } = value;
	const cities = given === null ? null : readTinted(CITIES, given);
	if (given !== null && !cities) return null;
	return { surface: { type, ...surface }, atmosphere, rings, cities } as unknown as PlanetLook;
}
