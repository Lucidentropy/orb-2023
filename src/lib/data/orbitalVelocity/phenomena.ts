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
	/** Covers so much of the view that it's drawn small and stretched. */
	soft?: boolean;
}

const LIGHT: Record<'light' | 'lightReach', NumberControl> = {
	light: { label: 'Light on ships', min: 0, max: 3, step: 0.05 },
	lightReach: { label: 'Light reach', min: 0, max: 150, step: 1 }
};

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
				jets: 100,
				width: 3.2,
				wobble: 0.31416,
				turn: 0.7,
				swing: 0.55,
				orb: 1,
				style: 1,
				shine: 1.2,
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

/** The light an object gives to what's around it, or null if it gives none. */
export function lightSourceOf(object: SystemObject): LightSource | null {
	if (object.kind === 'planet') {
		if (object.surface.type !== 'star') return null;
		const { light, lightReach, colors } = object.surface;
		return { light, lightReach, color: colors.light };
	}
	if (object.kind !== 'phenomenon' || !object.settings.light) return null;
	const { light, lightReach } = object.settings;
	return { light, lightReach, color: object.colors.light };
}

/** Whether a system's light can come from an object. Wormholes only light what's next to them. */
export const isSun = (object: SystemObject): boolean =>
	!!lightSourceOf(object) && !(object.kind === 'phenomenon' && object.phenomenon === 'wormhole');

/** Whether a system has a black hole, which bends the light so that what's near it seems to be somewhere else. */
export const hasBlackHole = ({ objects }: StarSystem): boolean =>
	objects.some((object) => object.kind === 'phenomenon' && object.phenomenon === 'black-hole');
