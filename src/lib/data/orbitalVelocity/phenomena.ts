import { brightnessOf } from '$lib/orbitalVelocity/starChanges';
import type {
	LinearColor,
	ObjectOrbit,
	ObjectProps,
	Phenomenon,
	PhenomenonColors,
	PhenomenonId,
	PhenomenonLook,
	StarSystem,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { isColor, isObject, readNumbers, SEED } from './lookTuning';
import { PHENOMENON_SIZE, phenomenonGrowth } from './space';
import type { NumberControl } from './tuning';

interface PhenomenonKind {
	name: string;
	description: string;
	/** Labels for its colors, as each kind uses them for something else. */
	colors: Record<Exclude<keyof PhenomenonColors, 'fade' | 'core'>, string> & {
		fade?: string;
		core?: string;
	};
	controls: Record<string, NumberControl>;
	start: Omit<PhenomenonLook, 'phenomenon'>;
	/** How far it's drawn from its middle, in its radii. */
	reach: (settings: PhenomenonLook['settings']) => number;
	/** Bends the light of whatever is behind it. */
	bends?: boolean;
	/** A cloud that ships fly through. It's drawn small and stretched, behind everything else. */
	soft?: boolean;
	/** The star or hole in the middle of something that's mostly empty, as a share of its radius. */
	core?: (settings: PhenomenonLook['settings']) => number;
}

const LIGHT: Record<'light' | 'lightReach', NumberControl> = {
	light: { label: 'Light on ships', min: 0, max: 3, step: 0.05 },
	lightReach: { label: 'Light reach', min: 0, max: 150, step: 1 }
};

/** Clouds are far larger than what lights them, so their light is measured in much larger radii. */
const CLOUD_LIGHT: typeof LIGHT = {
	light: LIGHT.light,
	lightReach: { ...LIGHT.lightReach, max: 10, step: 0.1 }
};
const CORE: NumberControl = { label: 'Star size', min: 0, max: 0.1, step: 0.001 };

export const PHENOMENA: Record<PhenomenonId, PhenomenonKind> = {
	'neutron-star': {
		name: 'Neutron star',
		description: 'What’s left of a much bigger star, with a beam of plasma out of each pole.',
		colors: {
			primary: 'Jets',
			fade: 'Jets, cooled',
			core: 'Orb and shine',
			secondary: 'Glow',
			light: 'Light on ships'
		},
		controls: {
			seed: SEED,
			jets: { label: 'Jet length', min: 4, max: 160, step: 1 },
			width: { label: 'Jet width', min: 0.2, max: 12, step: 0.05 },
			wobble: { label: 'Lean off the axis (°)', min: 0, max: 60, step: 1, degrees: true },
			turn: { label: 'Beam speed', min: 0, max: 4, step: 0.05 },
			swing: { label: 'Beam swing', min: 0, max: 1.5, step: 0.05 },
			orb: { label: 'Orb size', min: 0.3, max: 4, step: 0.05 },
			style: {
				label: 'Orb style',
				min: 0,
				max: 2,
				step: 1,
				names: ['Smooth', 'Boiling', 'Pulsing']
			},
			shine: { label: 'Shine', min: 0, max: 3, step: 0.05 },
			cooling: { label: 'Cooling along the jets', min: 0, max: 1, step: 0.05 },
			...LIGHT
		},
		start: {
			settings: {
				seed: 1,
				jets: 20,
				width: 3.2,
				wobble: 0.31416,
				turn: 0.7,
				swing: 0.55,
				orb: 1,
				style: 1,
				shine: 0.4,
				cooling: 0.55,
				light: 1.3,
				lightReach: 70
			},
			colors: {
				primary: [0.1, 0.34, 1],
				fade: [0.75, 0.08, 0.1],
				core: [0.6, 0.8, 1],
				secondary: [0.16, 0.4, 1],
				light: [0.55, 0.75, 1]
			}
		},
		reach: ({ jets, orb, shine }) => Math.max(jets, orb * shine * 14) + 1
	},
	'black-hole': {
		name: 'Black hole',
		description: 'Everything behind it looks bent, because it is.',
		colors: { primary: 'Hot gas', secondary: 'Cooler gas', light: 'Light on ships' },
		controls: {
			seed: SEED,
			disk: { label: 'Disk size', min: 1.6, max: 8, step: 0.1 },
			heat: { label: 'Disk brightness', min: 0, max: 3, step: 0.05 },
			turn: { label: 'Turning speed', min: 0, max: 3, step: 0.05 },
			bend: { label: 'Bending', min: 1, max: 2.5, step: 0.05 },
			...LIGHT
		},
		start: {
			settings: { seed: 1, disk: 4.4, heat: 0.7, turn: 0.8, bend: 1.7, light: 0.8, lightReach: 12 },
			colors: { primary: [1, 0.62, 0.26], secondary: [0.7, 0.13, 0.02], light: [1, 0.66, 0.36] }
		},
		reach: ({ disk, bend }) => Math.max(disk * 1.15, bend * 3.2),
		bends: true
	},
	microquasar: {
		name: 'Microquasar',
		description:
			'A black hole that’s eating the star next to it. What it can’t swallow gets thrown out from both poles.',
		colors: {
			primary: 'Hot gas',
			secondary: 'Cooler gas',
			core: 'Jets',
			fade: 'Companion star',
			light: 'Light on ships'
		},
		controls: {
			seed: SEED,
			disk: { label: 'Disk size', min: 1.6, max: 8, step: 0.1 },
			heat: { label: 'Disk brightness', min: 0, max: 3, step: 0.05 },
			turn: { label: 'Turning speed', min: 0, max: 3, step: 0.05 },
			bend: { label: 'Bending', min: 1, max: 2.5, step: 0.05 },
			jets: { label: 'Jet length', min: 4, max: 60, step: 1 },
			jetWidth: { label: 'Jet width', min: 0.2, max: 3, step: 0.05 },
			corkscrew: { label: 'Corkscrew (°)', min: 0, max: 30, step: 1, degrees: true },
			donor: { label: 'Companion size', min: 0, max: 5, step: 0.1 },
			donorFar: { label: 'Companion distance', min: 5, max: 16, step: 0.1 },
			...LIGHT
		},
		start: {
			settings: {
				seed: 1,
				disk: 4,
				heat: 0.75,
				turn: 0.8,
				bend: 1.7,
				jets: 14,
				jetWidth: 1.1,
				corkscrew: 0.13963,
				donor: 2,
				donorFar: 8.5,
				light: 0.9,
				lightReach: 14
			},
			colors: {
				primary: [0.62, 0.5, 0.95],
				secondary: [0.34, 0.09, 0.26],
				core: [0.7, 0.34, 0.46],
				fade: [1, 0.42, 0.14],
				light: [0.85, 0.76, 1]
			}
		},
		reach: ({ disk, bend, jets, donor, donorFar }) =>
			Math.max(disk * 1.15, bend * 3.2, jets * 1.25, donor && donorFar + donor * 3),
		bends: true
	},
	wormhole: {
		name: 'Wormhole',
		description: 'A round hole with somewhere else inside it.',
		colors: { primary: 'Far side', secondary: 'Far side, darker', light: 'Edge' },
		controls: {
			seed: SEED,
			swirl: { label: 'Swirl', min: 0, max: 4, step: 0.05 },
			glow: { label: 'Edge glow', min: 0, max: 3, step: 0.05 },
			turn: { label: 'Turning speed', min: 0, max: 3, step: 0.05 },
			bend: { label: 'Bending', min: 0, max: 1.5, step: 0.05 },
			...LIGHT
		},
		start: {
			settings: { seed: 1, swirl: 1.4, glow: 1, turn: 0.5, bend: 1, light: 0.5, lightReach: 3 },
			colors: { primary: [0.2, 0.55, 1], secondary: [0.1, 0.03, 0.32], light: [0.45, 0.75, 1] }
		},
		reach: () => 2.6,
		bends: true
	},
	remnant: {
		name: 'Supernova remnant',
		description: 'A bubble of gas that’s still on its way out, long after the bang.',
		colors: { primary: 'Gas', secondary: 'Gas, other color', light: 'Haze' },
		controls: {
			seed: SEED,
			threads: { label: 'Threads', min: 0.5, max: 6, step: 0.1 },
			glow: { label: 'Brightness', min: 0, max: 3, step: 0.05 },
			ragged: { label: 'Raggedness', min: 0, max: 1, step: 0.01 }
		},
		start: {
			settings: { seed: 1, threads: 2.8, glow: 0.9, ragged: 0.5 },
			colors: {
				primary: [0.62, 0.22, 0.17],
				secondary: [0.14, 0.38, 0.42],
				light: [0.1, 0.1, 0.16]
			}
		},
		reach: () => 1.3,
		soft: true
	},
	'planetary-nebula': {
		name: 'Planetary nebula',
		description:
			'The shell a dying star puffed off, lit up by the white dwarf in the middle. No planets involved.',
		colors: {
			primary: 'Outer gas',
			secondary: 'Inner gas',
			core: 'White dwarf',
			light: 'Haze and light on ships'
		},
		controls: {
			seed: SEED,
			stretch: { label: 'Stretched along the axis', min: 0.6, max: 1.6, step: 0.05 },
			open: { label: 'Open at the poles', min: 0, max: 1, step: 0.01 },
			knots: { label: 'Knots with tails', min: 0, max: 1, step: 0.01 },
			halo: { label: 'Glow around it', min: 0, max: 2, step: 0.05 },
			glow: { label: 'Brightness', min: 0, max: 3, step: 0.05 },
			star: CORE,
			...CLOUD_LIGHT
		},
		start: {
			settings: {
				seed: 1,
				stretch: 1.1,
				open: 0.6,
				knots: 0.5,
				halo: 1,
				glow: 1,
				star: 0.016,
				light: 1,
				lightReach: 2
			},
			colors: {
				primary: [0.55, 0.18, 0.12],
				secondary: [0.1, 0.42, 0.4],
				core: [0.75, 0.87, 1],
				light: [0.6, 0.75, 1]
			}
		},
		reach: ({ stretch }) => Math.max(1, stretch) * 2.6,
		soft: true,
		core: ({ star }) => star
	},
	'lobed-nebula': {
		name: 'Two-lobed nebula',
		description:
			'Two clouds of dust blown off a huge star that nearly went and then didn’t. It might yet.',
		colors: {
			primary: 'Dust near the star',
			secondary: 'Dust further out',
			core: 'Star',
			light: 'Light on ships'
		},
		controls: {
			seed: SEED,
			wide: { label: 'Lobe width', min: 0.4, max: 1.2, step: 0.05 },
			billows: { label: 'Billows', min: 0, max: 1, step: 0.01 },
			skirt: { label: 'Skirt', min: 0, max: 1, step: 0.01 },
			halo: { label: 'Glow around it', min: 0, max: 2, step: 0.05 },
			glow: { label: 'Brightness', min: 0, max: 3, step: 0.05 },
			star: CORE,
			...CLOUD_LIGHT
		},
		start: {
			settings: {
				seed: 1,
				wide: 0.8,
				billows: 0.75,
				skirt: 0.5,
				halo: 1,
				glow: 1,
				star: 0.025,
				light: 1.5,
				lightReach: 2
			},
			colors: {
				primary: [0.8, 0.5, 0.3],
				secondary: [0.42, 0.15, 0.12],
				core: [1, 0.9, 0.7],
				light: [1, 0.85, 0.66]
			}
		},
		reach: () => 2.6,
		soft: true,
		core: ({ star }) => star
	},
	pinwheel: {
		name: 'Dust pinwheel',
		description:
			'Two hot stars circling each other. Where their winds meet, dust forms, and it trails off in a spiral.',
		colors: {
			primary: 'Hot dust',
			secondary: 'Cooler dust',
			core: 'Stars',
			light: 'Light on ships'
		},
		controls: {
			seed: SEED,
			turns: { label: 'Turns', min: 1, max: 6, step: 0.1 },
			arms: { label: 'Arms', min: 1, max: 4, step: 1 },
			width: { label: 'Arm width', min: 0.1, max: 1, step: 0.01 },
			turn: { label: 'Turning speed', min: 0, max: 3, step: 0.05 },
			ragged: { label: 'Raggedness', min: 0, max: 1, step: 0.01 },
			glow: { label: 'Brightness', min: 0, max: 3, step: 0.05 },
			star: CORE,
			...CLOUD_LIGHT
		},
		start: {
			settings: {
				seed: 1,
				turns: 2.6,
				arms: 1,
				width: 0.35,
				turn: 0.4,
				ragged: 0.4,
				glow: 1,
				star: 0.016,
				light: 1.3,
				lightReach: 2
			},
			colors: {
				primary: [1, 0.55, 0.24],
				secondary: [0.42, 0.12, 0.07],
				core: [0.7, 0.82, 1],
				light: [0.85, 0.88, 1]
			}
		},
		reach: () => 1.1,
		soft: true,
		core: ({ star }) => star * 2.5
	},
	comet: {
		name: 'Comet',
		description: 'A dirty snowball with a very long tail.',
		colors: { primary: 'Dust tail', secondary: 'Gas tail', light: 'Haze' },
		controls: {
			seed: SEED,
			tail: { label: 'Tail length', min: 4, max: 40, step: 1 },
			width: { label: 'Tail width', min: 0.3, max: 4, step: 0.05 },
			glow: { label: 'Brightness', min: 0, max: 3, step: 0.05 }
		},
		start: {
			settings: { seed: 1, tail: 26, width: 1.4, glow: 1 },
			colors: { primary: [0.75, 0.66, 0.5], secondary: [0.1, 0.4, 1], light: [0.35, 0.75, 0.7] }
		},
		reach: ({ tail }) => tail + 2
	}
};

/** A copy of a phenomenon's look. */
export function phenomenonLook({ phenomenon, settings, colors }: PhenomenonLook): PhenomenonLook {
	return structuredClone({ phenomenon, settings, colors });
}

export function startingPhenomenon(phenomenon: PhenomenonId): PhenomenonLook {
	return phenomenonLook({ phenomenon, ...PHENOMENA[phenomenon].start });
}

type PhenomenonPlace = Pick<ObjectProps, 'x' | 'y' | 'radius'> &
	Partial<ObjectProps> & {
		look: { phenomenon: PhenomenonId } & Partial<PhenomenonLook>;
		orbit?: ObjectOrbit;
		gateway?: Phenomenon['gateway'];
		adrift?: boolean;
	};

/** Puts a phenomenon in a system. Anything left out comes from its kind. */
export function placePhenomenon(id: string, entry: unknown): Phenomenon {
	const { look, orbit = null, ...props } = entry as PhenomenonPlace;
	const { name, description } = PHENOMENA[look.phenomenon];
	const start = startingPhenomenon(look.phenomenon);
	return {
		id,
		kind: 'phenomenon',
		name,
		description,
		landable: false,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		axis: [0.2, 0.9, 0.38],
		spin: 0,
		...props,
		radius: props.radius * phenomenonGrowth(look.phenomenon, props.radius * PHENOMENON_SIZE),
		orbit,
		phenomenon: look.phenomenon,
		settings: { ...start.settings, ...look.settings },
		colors: { ...start.colors, ...look.colors }
	};
}

/** Reads a phenomenon's look from a request, or null if any of it is missing or not allowed. */
export function readPhenomenonLook(value: unknown): PhenomenonLook | null {
	if (!isObject(value) || !isObject(value.settings) || !isObject(value.colors)) return null;
	const { phenomenon, colors } = value;
	if (typeof phenomenon !== 'string' || !Object.hasOwn(PHENOMENA, phenomenon)) return null;
	const kind = PHENOMENA[phenomenon as PhenomenonId];
	const settings = readNumbers(kind.controls, value.settings);
	const names = Object.keys(kind.colors);
	if (!settings || !names.every((name) => isColor(colors[name]))) return null;
	return {
		phenomenon,
		settings,
		colors: Object.fromEntries(names.map((name) => [name, colors[name]]))
	} as PhenomenonLook;
}

export interface LightSource {
	color: LinearColor;
	/** How brightly it lights ships. */
	light: number;
	/** How far from its surface that reaches, in its radii. */
	lightReach: number;
}

/** The light an object gives to what's around it right now, or null if it gives none. */
export function lightSourceOf(object: SystemObject): LightSource | null {
	if (object.kind === 'planet') {
		if (object.surface.type !== 'star') return null;
		const { light, lightReach, colors } = object.surface;
		return { light: light * brightnessOf(object.surface), lightReach, color: colors.light };
	}
	if (object.kind !== 'phenomenon' || !object.settings.light) return null;
	const { light, lightReach } = object.settings;
	const growth = phenomenonGrowth(object.phenomenon, object.radius);
	return { light, lightReach: lightReach / growth, color: object.colors.light };
}

/** Whether a system's light can come from an object. Wormholes only light what's next to them. */
export const isSun = (object: SystemObject): boolean =>
	!!lightSourceOf(object) && !(object.kind === 'phenomenon' && object.phenomenon === 'wormhole');

export const isBlackHole = (object: SystemObject): boolean =>
	object.kind === 'phenomenon' &&
	(object.phenomenon === 'black-hole' || object.phenomenon === 'microquasar');

/** Whether an object is a cloud that ships fly through, with little or nothing solid in it. */
export const isCloud = (object: SystemObject): boolean =>
	object.kind === 'phenomenon' && !!PHENOMENA[object.phenomenon].soft;

/** The radius of the part of an object that shines, which in a cloud is only the star in the middle. */
export function shiningRadius(object: SystemObject): number {
	const core = object.kind === 'phenomenon' && PHENOMENA[object.phenomenon].core;
	return core ? object.radius * core(object.settings) : object.radius;
}

/** Whether a system has a black hole, which bends the light so that what's near it seems to be somewhere else. */
export const hasBlackHole = ({ objects }: StarSystem): boolean => objects.some(isBlackHole);
