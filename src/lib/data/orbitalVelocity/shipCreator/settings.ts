import { hashText, seededRandom } from '$lib/orbitalVelocity/random';
import { SHIP_METERS } from '../shipMeters';
import specs from '../shipSpecs.json';
import { SIZE_CLASSES, sizeClassOf } from '../sizeClasses';

export const GENERATOR_VERSION = '6';
const VERSIONS = ['1', '2', '3', '4', '5', GENERATOR_VERSION] as const;
export const DEFAULT_SEED = 'wayfarer';
export const SEED_LENGTH = 64;
export const MIN_LENGTH = SHIP_METERS.shuttle;
export const MAX_LENGTH = SHIP_METERS.spearhead;
export const MAX_TURRETS = specs.spearhead.turrets;
export const MAX_DRIVES = 6;
export const FORM_RANGES = {
	beam: [75, 130],
	depth: [75, 130],
	span: [65, 125],
	rounding: [0, 100],
	rake: [0, 65],
	waist: [0, 42]
} as const;
export const DETAIL_RANGES = {
	detail: [0, 100],
	wear: [0, 45],
	grain: [0, 100],
	sheen: [0, 100],
	seams: [0, 100]
} as const;
export const SHIP_SECTIONS = {
	hull: ['hull', 'beam', 'depth', 'rounding', 'rake', 'waist', 'wings', 'span', 'deck', 'cockpit'],
	drives: ['drives', 'mount', 'nozzle', 'engine', 'intakes'],
	detail: ['kit', 'detail', 'turrets'],
	color: ['livery', 'scheme', 'wear', 'finish', 'cladding', 'grain', 'sheen', 'seams']
} as const;
export type ShipSection = keyof typeof SHIP_SECTIONS;

export const CHOICES = {
	role: {
		transport: 'Transport',
		freight: 'Freighter',
		survey: 'Survey',
		combat: 'Combat',
		mining: 'Mining'
	},
	hull: {
		capsule: 'Capsule',
		wedge: 'Wedge',
		clipper: 'Clipper',
		bastion: 'Bastion',
		spindle: 'Spindle',
		fork: 'Split bow',
		booms: 'Twin boom',
		cabover: 'Cab-over',
		catamaran: 'Twin hull',
		needle: 'Needle',
		spine: 'Open spine',
		flatbed: 'Flatbed',
		hammer: 'Hammerhead',
		layered: 'Layered armor',
		drums: 'Segmented drums',
		ring: 'Ring frame',
		manta: 'Manta'
	},
	wings: {
		none: 'None',
		swept: 'Swept',
		delta: 'Delta',
		shoulder: 'Shoulders',
		outrigger: 'Outriggers',
		taper: 'Tapered',
		crank: 'Cranked delta',
		forward: 'Forward sweep',
		gull: 'Gull wings',
		stub: 'Stub wings',
		tandem: 'Canards and wings',
		panels: 'Radiator panels'
	},
	cockpit: {
		canopy: 'Framed canopy',
		cab: 'Wraparound cab',
		split: 'Split windscreen',
		visor: 'Flush visor',
		bridge: 'Armored bridge',
		tower: 'Command tower'
	},
	mount: {
		bank: 'Stern bank',
		shoulders: 'Shoulder nacelles',
		pylons: 'Pylon nacelles',
		stacked: 'Stacked stern'
	},
	engine: {
		faired: 'Faired housings',
		exposed: 'Exposed manifolds',
		shrouded: 'Heat shrouds',
		actuated: 'Vectoring collars'
	},
	intakes: {
		none: 'None',
		scoop: 'Ram scoops',
		flush: 'Flush ducts',
		split: 'Split intakes',
		annular: 'Annular inlets'
	},
	nozzle: {
		bells: 'Bells',
		drums: 'Drums',
		slots: 'Slots',
		spikes: 'Spikes',
		clusters: 'Clusters',
		iris: 'Iris bells',
		blade: 'Blade slots',
		gimbal: 'Twin gimbals'
	},
	deck: { flush: 'Flush', stepped: 'Stepped', tall: 'Tall' },
	kit: {
		utility: 'Service ports',
		radiators: 'Radiator banks',
		sensor: 'Sensor arrays',
		armor: 'Armor belts',
		tanks: 'Tank farm',
		cargo: 'Deck cargo',
		rig: 'Cranes and stacks',
		hangar: 'Landing deck'
	},
	finish: {
		lacquer: 'Painted alloy',
		satin: 'Satin anodized',
		ceramic: 'Ceramic shell',
		forged: 'Heat-darkened alloy',
		blankets: 'Insulated blankets',
		legacy: 'Plated metal'
	},
	cladding: {
		skin: 'Continuous shell',
		swept: 'Swept body panels',
		belts: 'Armor strakes',
		service: 'Service bands'
	},
	scheme: {
		plain: 'Plain',
		band: 'Band',
		stripe: 'Side stripe',
		split: 'Two-tone',
		hazard: 'Hazard stripes',
		checkers: 'Checkers',
		patched: 'Patched up',
		racing: 'Racing stripes'
	},
	livery: {
		survey: 'Survey blue',
		rescue: 'Rescue red',
		industrial: 'Industrial ochre',
		naval: 'Fleet slate',
		ivory: 'Ivory and teal',
		carbon: 'Carbon and copper',
		blueSteel: 'Blue steel',
		moss: 'Moss and cream',
		clay: 'Clay and charcoal'
	}
} as const;

/** Parts that designs from before version 6 don't know. */
const NEW_PARTS: Partial<Record<keyof typeof CHOICES, readonly string[]>> = {
	role: ['mining'],
	hull: ['spine', 'flatbed', 'hammer', 'layered', 'drums', 'ring', 'manta'],
	wings: ['panels'],
	cockpit: ['tower'],
	kit: ['tanks', 'cargo', 'rig', 'hangar']
};

type Choice = keyof typeof CHOICES;
type Choices = { [K in Choice]: keyof (typeof CHOICES)[K] };
type Form = keyof typeof FORM_RANGES;
type Measurements = { meters: number; drives: number; turrets: number } & Record<
	Form | keyof typeof DETAIL_RANGES,
	number
>;
export type ShipOverrides = Partial<Choices & Measurements>;
type GeneratorVersion = (typeof VERSIONS)[number];
type SectionSeeds = Partial<Record<ShipSection, string>>;
export type ShipSettings = {
	seed: string;
	overrides: ShipOverrides;
	version?: GeneratorVersion;
	rolls?: SectionSeeds;
};
export type ShipPlan = Required<ShipOverrides> & {
	seed: string;
	version: GeneratorVersion;
	seeds: Record<ShipSection, string>;
	size: ReturnType<typeof sizeClassOf>;
	turretLimit: number;
};

const LENGTHS = [
	MIN_LENGTH,
	...SIZE_CLASSES.slice(0, -1).map(({ below }) => below),
	MAX_LENGTH + 1
];
const TURRET_LIMITS = [
	specs.gunboat.turrets,
	specs.corvette.turrets,
	specs.cruiser.turrets,
	specs.cruiser.turrets,
	specs.dreadnought.turrets,
	MAX_TURRETS
];
/** The limits that designs from before version 6 were drawn with, whatever the catalog has now. */
const OLD_TURRET_LIMITS = [0, 3, 10, 10, 24, 32];
const ROLES = ['transport', 'freight', 'survey', 'combat'] as const;
const YARD_ROLES = [...ROLES, 'freight', 'combat', 'mining'] as const;
const HULLS = {
	transport: ['capsule', 'clipper', 'spindle', 'capsule', 'bastion'],
	freight: ['bastion', 'fork', 'capsule', 'bastion', 'spindle'],
	survey: ['spindle', 'fork', 'clipper', 'capsule'],
	combat: ['wedge', 'clipper', 'wedge', 'fork', 'bastion'],
	mining: ['bastion', 'fork', 'cabover']
} as const satisfies Record<ShipPlan['role'], readonly ShipPlan['hull'][]>;
const YARD_HULLS = {
	transport: ['capsule', 'clipper', 'cabover', 'needle', 'spindle', 'catamaran'],
	freight: ['bastion', 'fork', 'cabover', 'booms', 'catamaran', 'capsule'],
	survey: ['spindle', 'booms', 'needle', 'catamaran', 'fork', 'clipper'],
	combat: ['wedge', 'wedge', 'needle', 'fork', 'bastion', 'clipper'],
	mining: ['bastion', 'fork', 'cabover', 'booms']
} as const satisfies Record<ShipPlan['role'], readonly ShipPlan['hull'][]>;
const FRAMES = {
	transport: [
		...['drums', 'drums', 'ring', 'capsule', 'clipper', 'cabover', 'spine'],
		...['needle', 'catamaran', 'manta', 'spindle']
	],
	freight: [
		...['spine', 'spine', 'flatbed', 'flatbed', 'flatbed', 'bastion', 'cabover'],
		...['booms', 'fork', 'hammer', 'catamaran']
	],
	survey: ['ring', 'spine', 'drums', 'spindle', 'booms', 'needle', 'hammer', 'catamaran', 'fork'],
	combat: [
		...['layered', 'layered', 'hammer', 'hammer', 'wedge', 'wedge', 'manta'],
		...['needle', 'fork', 'bastion', 'clipper', 'booms']
	],
	mining: ['bastion', 'fork', 'cabover', 'spine', 'flatbed', 'hammer', 'booms']
} as Record<ShipPlan['role'], ShipPlan['hull'][]>;
/** Frames whose parts are too small to read on a ship shorter than this many meters. */
const LEAST_METERS: Partial<Record<ShipPlan['hull'], number>> = {
	spine: 30,
	flatbed: 30,
	hammer: 30,
	layered: 70,
	ring: 70
};
const FRAME_WINGS: Partial<Record<ShipPlan['hull'], ShipPlan['wings'][]>> = {
	spine: ['none', 'none', 'panels'],
	flatbed: ['none', 'none', 'stub'],
	layered: ['none', 'none', 'stub'],
	ring: ['none', 'none', 'panels'],
	manta: ['none'],
	drums: ['none', 'taper', 'swept', 'stub', 'gull', 'panels']
};
const KITS = {
	transport: ['utility', 'radiators', 'utility'],
	freight: ['utility', 'radiators', 'armor'],
	survey: ['sensor', 'sensor', 'radiators'],
	combat: ['armor', 'sensor', 'radiators', 'armor'],
	mining: ['utility', 'armor']
} as const satisfies Record<ShipPlan['role'], readonly ShipPlan['kit'][]>;
const YARD_KITS = {
	transport: ['utility', 'radiators', 'hangar', 'sensor'],
	freight: ['cargo', 'cargo', 'tanks', 'rig', 'utility', 'radiators'],
	survey: ['sensor', 'sensor', 'radiators', 'tanks', 'hangar'],
	combat: ['armor', 'armor', 'sensor', 'radiators', 'hangar'],
	mining: ['rig', 'rig', 'cargo', 'tanks', 'utility']
} as const satisfies Record<ShipPlan['role'], readonly ShipPlan['kit'][]>;
const SCHEMES = {
	transport: ['plain', 'band', 'stripe', 'split', 'racing'],
	freight: ['plain', 'band', 'hazard', 'patched', 'split', 'stripe'],
	survey: ['plain', 'band', 'stripe', 'checkers', 'split'],
	combat: ['plain', 'plain', 'band', 'stripe', 'racing', 'split'],
	mining: ['hazard', 'hazard', 'patched', 'band', 'plain']
} as const satisfies Record<ShipPlan['role'], readonly ShipPlan['scheme'][]>;
const WINGS = {
	capsule: ['none', 'shoulder', 'swept'],
	wedge: ['none', 'swept', 'delta', 'shoulder'],
	clipper: ['none', 'swept', 'delta', 'outrigger'],
	bastion: ['none', 'none', 'shoulder', 'outrigger'],
	spindle: ['none', 'shoulder', 'outrigger', 'swept'],
	fork: ['none', 'none', 'shoulder', 'outrigger'],
	booms: ['none', 'none', 'shoulder', 'swept'],
	cabover: ['none', 'none', 'shoulder', 'outrigger'],
	catamaran: ['none', 'none', 'shoulder'],
	needle: ['swept', 'delta', 'shoulder', 'none']
} as const satisfies Partial<Record<ShipPlan['hull'], readonly ShipPlan['wings'][]>>;
const YARD_WINGS = {
	transport: ['none', 'shoulder', 'taper', 'gull', 'stub'],
	freight: ['none', 'none', 'stub', 'shoulder', 'outrigger', 'taper'],
	survey: ['none', 'outrigger', 'gull', 'taper', 'forward', 'tandem'],
	combat: ['delta', 'crank', 'swept', 'forward', 'tandem', 'stub', 'shoulder', 'taper', 'none'],
	mining: ['none', 'none', 'stub', 'shoulder']
} as const satisfies Record<ShipPlan['role'], readonly ShipPlan['wings'][]>;
const COCKPITS = {
	transport: ['cab', 'cab', 'split', 'visor'],
	freight: ['cab', 'split', 'split', 'bridge'],
	survey: ['visor', 'canopy', 'cab', 'split'],
	combat: ['canopy', 'visor', 'visor', 'bridge'],
	mining: ['cab', 'split', 'bridge']
} as const satisfies Record<ShipPlan['role'], readonly ShipPlan['cockpit'][]>;

const limits = {
	meters: [MIN_LENGTH, MAX_LENGTH],
	drives: [1, MAX_DRIVES],
	turrets: [0, MAX_TURRETS],
	...FORM_RANGES,
	...DETAIL_RANGES
} as const;
type Count = keyof typeof limits;
const choiceKeys = Object.keys(CHOICES) as Choice[];
const countKeys = Object.keys(limits) as Count[];
const sections = Object.keys(SHIP_SECTIONS) as ShipSection[];
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)));

export const cleanSeed = (value: string) =>
	value.trim().slice(0, SEED_LENGTH).toWellFormed() || DEFAULT_SEED;
export const shipRandom = (seed: string, section: string) =>
	seededRandom(hashText(`ov/ship-creator/1/${section}/${seed}`));

function readChoice<K extends Choice>(overrides: ShipOverrides, key: K, input: string | null) {
	if (input && Object.hasOwn(CHOICES[key], input)) overrides[key] = input as Choices[K];
}

export function readShipSettings(query: URLSearchParams): ShipSettings | null {
	const code = query.get('v');
	const version = VERSIONS.find((known) => known === code);
	if (code !== null && version === undefined) return null;
	const overrides: ShipOverrides = {};
	for (const key of choiceKeys) readChoice(overrides, key, query.get(key));
	for (const key of countKeys) {
		const input = query.get(key);
		if (input && /^-?\d+$/.test(input) && Number.isSafeInteger(Number(input))) {
			const [min, max] = limits[key];
			overrides[key] = clamp(Number(input), min, max);
		}
	}
	const rolls: SectionSeeds = {};
	for (const section of sections) {
		const seed = query.get(`roll-${section}`);
		if (seed?.trim()) rolls[section] = cleanSeed(seed);
	}
	return {
		seed: cleanSeed(query.get('seed') ?? ''),
		overrides,
		...(version !== undefined && version !== GENERATOR_VERSION ? { version } : {}),
		...(Object.keys(rolls).length ? { rolls } : {})
	};
}

export function shipQuery({
	seed,
	overrides,
	version = GENERATOR_VERSION,
	rolls
}: ShipSettings): URLSearchParams {
	const query = new URLSearchParams({ v: version, seed: cleanSeed(seed) });
	for (const key of [...choiceKeys, ...countKeys]) {
		if (overrides[key] !== undefined) query.set(key, String(overrides[key]));
	}
	for (const section of sections) {
		const rolled = rolls?.[section];
		if (rolled) query.set(`roll-${section}`, cleanSeed(rolled));
	}
	return query;
}

export function rerollShip(
	settings: ShipSettings,
	section: ShipSection,
	entropy: string
): ShipSettings {
	const overrides = { ...settings.overrides };
	for (const key of SHIP_SECTIONS[section]) delete overrides[key];
	return { ...settings, overrides, rolls: { ...settings.rolls, [section]: cleanSeed(entropy) } };
}

/** The choices a design of this version has. */
export const choicesFor = <K extends Choice>(key: K, version: string) =>
	Object.entries(CHOICES[key]).filter(
		([value]) => Number(version) >= 6 || !NEW_PARTS[key]?.includes(value)
	) as [Choices[K], string][];

function knownParts(overrides: ShipOverrides, version: string): ShipOverrides {
	if (Number(version) >= 6) return overrides;
	return Object.fromEntries(
		Object.entries(overrides).filter(
			([key, value]) => !NEW_PARTS[key as Choice]?.includes(String(value))
		)
	);
}

/** Each section rolls independently, so a drive override leaves the hull and livery rolls alone. */
export function planShip({
	seed,
	overrides,
	version: savedVersion,
	rolls
}: ShipSettings): ShipPlan {
	const version = savedVersion ?? GENERATOR_VERSION;
	overrides = knownParts(overrides, version);
	seed = cleanSeed(seed);
	const seeds = {
		hull: rolls?.hull ?? seed,
		drives: rolls?.drives ?? seed,
		detail: rolls?.detail ?? seed,
		color: rolls?.color ?? seed
	};
	const roll = (key: string, section?: ShipSection) =>
		shipRandom(section ? seeds[section] : seed, key)();
	const pick = <T>(key: string, options: readonly T[], section?: ShipSection): T =>
		options[Math.floor(roll(key, section) * options.length)];
	const band = pick('size', [0, 0, 1, 1, 2, 2, 3, 4, 5]);
	const randomLength =
		LENGTHS[band] + Math.floor(roll('length') * (LENGTHS[band + 1] - LENGTHS[band]));
	const meters = clamp(overrides.meters ?? randomLength, MIN_LENGTH, MAX_LENGTH);
	const size = sizeClassOf({ meters });
	const sizeIndex = SIZE_CLASSES.indexOf(size);
	const framed = Number(version) >= 6;
	const role = overrides.role ?? pick('role', framed ? YARD_ROLES : ROLES);
	const detailed = Number(version) >= 3;
	const newParts = Number(version) >= 4;
	const hulls: readonly ShipPlan['hull'][] = framed
		? FRAMES[role].filter((frame) => meters >= (LEAST_METERS[frame] ?? 0))
		: detailed
			? YARD_HULLS[role]
			: HULLS[role];
	const hull =
		overrides.hull ??
		(version === '2' &&
		(role === 'survey' || role === 'freight') &&
		roll('twin boom', 'hull') < 0.27
			? 'booms'
			: pick('hull', hulls, 'hull'));
	const wings: readonly ShipPlan['wings'][] = newParts
		? (framed && FRAME_WINGS[hull]) || YARD_WINGS[role]
		: WINGS[hull as keyof typeof WINGS];
	const suitableWings =
		sizeIndex < 3
			? wings
			: wings.filter((wing) =>
					['none', 'stub', 'shoulder', 'outrigger', 'taper', 'panels'].includes(wing)
				);
	const wingChoices = suitableWings.length ? suitableWings : (['shoulder'] as const);
	const drives =
		overrides.drives ?? pick('drives', sizeIndex < 2 ? [1, 2, 2, 3] : [2, 3, 4, 4, 5, 6], 'drives');
	const mount =
		overrides.mount ??
		pick(
			'mount',
			newParts && drives >= 3
				? ['bank', 'shoulders', 'pylons', 'stacked']
				: ['bank', 'shoulders', 'pylons'],
			'drives'
		);
	const turretLimit = (framed ? TURRET_LIMITS : OLD_TURRET_LIMITS)[sizeIndex];
	const armed = { combat: 1, freight: 0.28, survey: 0.15, transport: 0.2, mining: 0.2 }[role];
	const turrets = overrides.turrets ?? Math.round(turretLimit * roll('turrets', 'detail') * armed);
	const form = (key: Form, [min, max]: readonly [number, number]) =>
		clamp(
			overrides[key] ?? (version === '1' ? 100 : min + roll(key, 'hull') * (max - min)),
			FORM_RANGES[key][0],
			FORM_RANGES[key][1]
		);
	/** Nearly every ship has flat faces. Round ones are the odd ones out. */
	const crispness = () => {
		const chance =
			hull === 'drums'
				? 0.3
				: { transport: 0.08, survey: 0.07, combat: 0.03, freight: 0.02, mining: 0 }[role];
		return roll('shell', 'hull') < chance
			? hull === 'drums'
				? 100
				: 20 + roll('rounding', 'hull') * 45
			: 0;
	};
	const finish =
		overrides.finish ??
		pick(
			'finish',
			{
				transport: ['lacquer', 'lacquer', 'satin', 'ceramic'],
				freight: ['satin', 'lacquer', 'forged', 'blankets'],
				survey: ['ceramic', 'satin', 'blankets', 'lacquer'],
				combat: ['forged', 'ceramic', 'forged', 'satin'],
				mining: ['satin', 'forged', 'lacquer']
			}[role] as readonly ShipPlan['finish'][],
			'color'
		);
	const amount = (key: 'grain' | 'sheen' | 'seams', from: number, to: number) =>
		clamp(overrides[key] ?? from + (to - from) * roll(key, 'color'), 0, 100);
	return {
		seed,
		version,
		seeds,
		meters,
		size,
		beam: form('beam', [90, 112]),
		depth: form('depth', [91, 111]),
		span: form('span', [87, 113]),
		rounding: framed
			? clamp(overrides.rounding ?? crispness(), ...FORM_RANGES.rounding)
			: form('rounding', role === 'combat' || role === 'freight' ? [25, 77] : [48, 93]),
		rake: form('rake', role === 'combat' ? [23, 52] : [7, 38]),
		waist: form('waist', role === 'freight' ? [0, 14] : [5, 26]),
		role,
		hull,
		wings: overrides.wings ?? pick('wings', wingChoices, 'hull'),
		cockpit:
			overrides.cockpit ??
			pick(
				'cockpit',
				framed && meters >= 100
					? ['tower', 'tower', 'bridge', 'visor', 'split']
					: sizeIndex >= 4
						? ['bridge', 'bridge', 'visor', 'split']
						: COCKPITS[role],
				'hull'
			),
		deck:
			overrides.deck ??
			pick(
				'deck',
				framed
					? ['flush', 'stepped', 'stepped', 'tall']
					: sizeIndex < 2
						? ['flush', 'flush', 'stepped']
						: ['flush', 'stepped', 'stepped', 'tall'],
				'hull'
			),
		kit: overrides.kit ?? pick('kit', (framed ? YARD_KITS : KITS)[role], 'detail'),
		finish,
		cladding:
			overrides.cladding ??
			pick(
				'cladding',
				{
					transport: ['skin', 'skin', 'swept'],
					freight: ['service', 'skin', 'service', 'belts'],
					survey: ['skin', 'swept', 'service'],
					combat: ['swept', 'belts', 'belts', 'skin'],
					mining: ['service', 'belts']
				}[role] as readonly ShipPlan['cladding'][],
				'color'
			),
		grain: amount('grain', 49, 74),
		sheen: amount('sheen', finish === 'lacquer' ? 53 : 24, finish === 'lacquer' ? 78 : 63),
		seams: amount('seams', finish === 'legacy' ? 13 : 8, finish === 'legacy' ? 38 : 28),
		detail: clamp(overrides.detail ?? 52 + roll('density', 'detail') * 37, 0, 100),
		wear: clamp(
			overrides.wear ?? 5 + roll('weathering', 'color') * (role === 'freight' ? 25 : 14),
			0,
			DETAIL_RANGES.wear[1]
		),
		drives: clamp(drives, 1, MAX_DRIVES),
		mount: drives === 1 || (mount === 'stacked' && drives < 3) ? 'bank' : mount,
		engine:
			overrides.engine ??
			pick('engine', ['faired', 'faired', 'exposed', 'shrouded', 'actuated'], 'drives'),
		intakes:
			overrides.intakes ??
			pick(
				'intakes',
				sizeIndex >= 3
					? ['flush', 'flush', 'split', 'none', 'annular']
					: ['scoop', 'flush', 'split', 'annular'],
				'drives'
			),
		nozzle:
			overrides.nozzle ??
			pick(
				'nozzle',
				newParts
					? ['bells', 'drums', 'slots', 'clusters', 'iris', 'blade', 'gimbal']
					: ['bells', 'drums', 'slots', 'spikes', 'clusters'],
				'drives'
			),
		livery:
			overrides.livery ??
			pick(
				'livery',
				detailed
					? [
							'survey',
							'rescue',
							'industrial',
							'naval',
							'ivory',
							'carbon',
							'blueSteel',
							'moss',
							'clay'
						]
					: ['survey', 'rescue', 'industrial', 'naval', 'ivory', 'carbon'],
				'color'
			),
		scheme: overrides.scheme ?? (framed ? pick('scheme', SCHEMES[role], 'color') : 'plain'),
		turrets: clamp(turrets, 0, turretLimit),
		turretLimit
	};
}
