import type {
	ObjectOrbit,
	ObjectProps,
	Planet,
	PlanetFeatures,
	PlanetLook,
	PlanetSurface,
	SystemObject
} from '$lib/types/orbitalVelocity';
import { fillRings, RING_STYLES, type SavedRings } from './ringLooks';
import { phenomenonGrowth, PLANET_SIZE, STAR_SIZE } from './space';

/** Every special feature switched off, with the colors each starts in. */
export const NO_FEATURES: PlanetFeatures = {
	seed: 1,
	caps: 0,
	sunSide: 0,
	sunSideGlow: 0,
	ragged: 0.4,
	aurora: 0,
	heat: 0,
	lightning: 0,
	plumes: 0,
	plumeHeight: 0.3,
	stain: 0,
	twoFaced: 0,
	nightGlow: 0,
	airglow: 0,
	escape: 0,
	moons: 0,
	moonSize: 0.05,
	impacts: 0,
	impactSize: 0.3,
	broken: 0,
	debris: 0.6,
	embers: 0.4,
	colors: {
		caps: [0.78, 0.84, 0.9],
		sunSide: [0.4, 0.07, 0.02],
		aurora: [0.1, 1, 0.45],
		heat: [0.7, 0.12, 0.03],
		plumes: [0.7, 0.8, 0.9],
		stain: [0.35, 0.12, 0.06],
		darkFace: [0.05, 0.04, 0.035],
		nightGlow: [0.05, 0.75, 0.65],
		airglow: [0.2, 0.9, 0.4],
		escape: [0.5, 0.7, 1],
		moons: [0.6, 0.57, 0.52],
		inside: [0.11, 0.088, 0.072],
		embers: [1, 0.16, 0.025]
	}
};

/** Settings that types of ground have gained since the first planets were saved, all off. */
const LATER_SETTINGS: Partial<Record<PlanetSurface['type'], object>> = {
	terran: { ranges: 0, snow: 0, rivers: 0, tundra: 0, shine: 1, coasts: 1 },
	ice: { stripes: 0, chaos: 0 },
	gas: { polar: 0, haze: 0, streaks: 0 },
	cratered: { smooth: 0, metal: 0, basin: 0 },
	dunes: { craters: 0, canyons: 0, volcanoes: 0, flats: 0 },
	star: {
		spots: 0,
		oblate: 0,
		disc: 0,
		discSize: 2.5,
		companion: 0,
		companionFar: 2.4,
		stream: 0,
		companionHeat: 0,
		dust: 0,
		dustSize: 8,
		dustGaps: 2,
		nova: 0,
		dips: 0
	}
};

const LATER_CLOUDS: object = { cyclones: 0, bands: 0, high: 0, churn: 0.5, storms: 0, tones: 1 };
const LATER_AIR: object = { veil: 0, layers: 0, dust: 0, sunset: 0 };

/**
 * Whether a planet that looks like this has ground to set down on: not a star, a gas planet or molten
 * rock, not all sea, and not under air too thick to see through.
 */
export function landableLook({ surface, atmosphere }: Pick<PlanetLook, 'surface' | 'atmosphere'>) {
	if (surface.type === 'star' || surface.type === 'gas' || surface.type === 'lava') return false;
	if (surface.type === 'terran' && surface.water >= 1) return false;
	return (atmosphere?.veil ?? 0) < 0.5;
}

/** How much bigger than its file says a planet or star with this look is. */
export const sizeOf = ({ surface }: Pick<PlanetLook, 'surface'>) =>
	surface.type === 'star' ? STAR_SIZE : PLANET_SIZE;

/** How many times the radius in its system's file an object is. */
export function growthOf(object: SystemObject): number {
	if (object.kind === 'planet') return sizeOf(object);
	return object.kind === 'phenomenon' ? phenomenonGrowth(object.phenomenon, object.radius) : 1;
}

/** An object's radius as its file has it, before `PLANET_SIZE` and the like. */
export const ownRadius = (object: SystemObject): number => object.radius / growthOf(object);

/** An object's radius, or how far out its companion star goes if it has one. */
export function reachWithCompanion(object: SystemObject): number {
	if (object.kind === 'phenomenon' && object.phenomenon === 'microquasar') {
		const { donor, donorFar } = object.settings;
		return object.radius * (donor ? donorFar + donor : 1);
	}
	if (object.kind !== 'planet' || object.surface.type !== 'star') return object.radius;
	const { companion, companionFar } = object.surface;
	return object.radius * (companion ? companionFar + companion : 1);
}

/**
 * Puts a planet in a system from its entry in the system's data file. An entry only says whether
 * the planet can be landed on when that differs from what its look suggests.
 */
export function placePlanet(id: string, entry: unknown): Planet {
	const {
		look,
		orbit = null,
		...props
	} = entry as Omit<ObjectProps, 'outfitter' | 'postOffice' | 'landable'> & {
		landable?: boolean;
		look: Omit<PlanetLook, 'cities' | 'rings' | 'moonlets' | 'features'> &
			Partial<Pick<PlanetLook, 'cities' | 'moonlets' | 'features'>> & { rings: SavedRings | null };
		orbit?: ObjectOrbit;
	};
	// Looks saved before there were shells, cities, moonlets or special features don't mention any.
	const atmosphere = look.atmosphere && {
		...LATER_AIR,
		...look.atmosphere,
		clouds: look.atmosphere.clouds && { ...LATER_CLOUDS, ...look.atmosphere.clouds },
		shell: look.atmosphere.shell ?? null
	};
	const landable = props.landable ?? landableLook(look);
	// Nor do planets saved before there were outfitters or post offices mention one.
	return {
		id,
		kind: 'planet',
		outfitter: false,
		postOffice: landable && !!look.cities,
		...props,
		radius: props.radius * sizeOf(look),
		landable,
		orbit,
		...look,
		surface: { ...LATER_SETTINGS[look.surface.type], ...look.surface },
		atmosphere,
		rings: look.rings && fillRings(look.rings),
		cities: look.cities ?? null,
		moonlets: look.moonlets ?? null,
		features: look.features
			? {
					...NO_FEATURES,
					...look.features,
					colors: { ...NO_FEATURES.colors, ...look.features.colors }
				}
			: null
	};
}

/** Ready-made looks for planets to start from. Each planet keeps its own copy with its other data. */
export const PLANET_LOOKS = {
	earthlike: {
		surface: {
			type: 'terran',
			seed: 12,
			scale: 1.5,
			water: 0.6,
			iceCaps: 0.5,
			ranges: 0,
			snow: 0,
			rivers: 0,
			tundra: 0,
			shine: 1,
			coasts: 1,
			colors: {
				deep: [0.005, 0.024, 0.08],
				shallow: [0.014, 0.1, 0.16],
				sand: [0.42, 0.33, 0.19],
				lush: [0.04, 0.1, 0.028],
				dry: [0.27, 0.185, 0.095],
				rock: [0.16, 0.13, 0.11],
				ice: [0.75, 0.82, 0.88]
			}
		},
		atmosphere: {
			color: [0.16, 0.42, 1],
			thickness: 0.1,
			haze: 0.8,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: {
				seed: 4,
				cover: 0.48,
				color: [0.9, 0.92, 0.95],
				drift: 0.007,
				cyclones: 0,
				churn: 0.5,
				tones: 1,
				storms: 0,
				bands: 0,
				high: 0
			},
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	gasGiant: {
		surface: {
			type: 'gas',
			seed: 5,
			scale: 1,
			bands: 7,
			turbulence: 1,
			storms: 7,
			flow: 0.35,
			polar: 0,
			haze: 0,
			streaks: 0,
			colors: {
				primary: [0.6, 0.42, 0.25],
				secondary: [0.27, 0.1, 0.045],
				accent: [0.8, 0.72, 0.58],
				storm: [0.38, 0.12, 0.055]
			}
		},
		atmosphere: {
			color: [0.75, 0.5, 0.3],
			thickness: 0.05,
			haze: 0.45,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	ringedGiant: {
		surface: {
			type: 'gas',
			seed: 21,
			scale: 0.8,
			bands: 9,
			turbulence: 0.35,
			storms: 0,
			flow: 0.25,
			polar: 0,
			haze: 0,
			streaks: 0,
			colors: {
				primary: [0.6, 0.46, 0.25],
				secondary: [0.42, 0.28, 0.13],
				accent: [0.74, 0.63, 0.42],
				storm: [0.7, 0.6, 0.4]
			}
		},
		atmosphere: {
			color: [0.85, 0.65, 0.35],
			thickness: 0.05,
			haze: 0.5,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: RING_STYLES.banded.look,
		cities: null,
		moonlets: null,
		features: null
	},
	star: {
		surface: {
			type: 'star',
			seed: 8,
			scale: 1.1,
			corona: 0.75,
			light: 1.2,
			lightReach: 3,
			flares: 12,
			flarePlumes: 3,
			flareHeight: 0.6,
			flareWidth: 0.1,
			flareTime: 9,
			spots: 0,
			oblate: 0,
			disc: 0,
			discSize: 2.5,
			companion: 0,
			companionFar: 2.4,
			stream: 0,
			companionHeat: 0,
			dust: 0,
			dustSize: 8,
			dustGaps: 2,
			nova: 0,
			dips: 0,
			colors: {
				hot: [1, 0.8, 0.36],
				primary: [1, 0.27, 0.025],
				secondary: [0.3, 0.022, 0.002],
				light: [1, 0.5, 0.18]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	waterWorld: {
		surface: {
			type: 'terran',
			seed: 31,
			scale: 2.4,
			water: 0.98,
			iceCaps: 0.12,
			ranges: 0,
			snow: 0,
			rivers: 0,
			tundra: 0,
			shine: 1,
			coasts: 1,
			colors: {
				deep: [0.003, 0.035, 0.13],
				shallow: [0.02, 0.27, 0.32],
				sand: [0.5, 0.42, 0.26],
				lush: [0.05, 0.15, 0.04],
				dry: [0.12, 0.17, 0.06],
				rock: [0.14, 0.13, 0.11],
				ice: [0.75, 0.84, 0.9]
			}
		},
		atmosphere: {
			color: [0.1, 0.5, 1],
			thickness: 0.12,
			haze: 0.9,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: {
				seed: 17,
				cover: 0.42,
				color: [0.92, 0.95, 0.97],
				drift: 0.01,
				cyclones: 0,
				churn: 0.5,
				tones: 1,
				storms: 0,
				bands: 0,
				high: 0
			},
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	desert: {
		surface: {
			type: 'dunes',
			seed: 14,
			scale: 1.5,
			dunes: 26,
			rock: 0.8,
			craters: 0,
			canyons: 0,
			volcanoes: 0,
			flats: 0,
			colors: {
				primary: [0.6, 0.33, 0.12],
				secondary: [0.4, 0.16, 0.055],
				crest: [0.8, 0.56, 0.28],
				rock: [0.2, 0.085, 0.045]
			}
		},
		atmosphere: {
			color: [0.85, 0.48, 0.2],
			thickness: 0.07,
			haze: 0.55,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: {
				seed: 9,
				cover: 0.12,
				color: [0.75, 0.52, 0.3],
				drift: 0.012,
				cyclones: 0,
				churn: 0.5,
				tones: 1,
				storms: 0,
				bands: 0,
				high: 0
			},
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	crateredRock: {
		surface: {
			type: 'cratered',
			seed: 2,
			scale: 1.4,
			craters: 1100,
			largest: 0.34,
			fresh: 4,
			roughness: 1,
			smooth: 0,
			metal: 0,
			basin: 0,
			colors: {
				primary: [0.27, 0.26, 0.245],
				secondary: [0.105, 0.105, 0.11],
				dust: [0.55, 0.54, 0.51]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	lava: {
		surface: {
			type: 'lava',
			seed: 6,
			scale: 1.5,
			plates: 30,
			molten: 0.55,
			colors: {
				primary: [0.035, 0.028, 0.028],
				secondary: [0.12, 0.095, 0.085],
				glow: [1, 0.16, 0.012]
			}
		},
		atmosphere: {
			color: [0.9, 0.25, 0.08],
			thickness: 0.08,
			haze: 0.45,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: {
				seed: 23,
				cover: 0.16,
				color: [0.13, 0.11, 0.1],
				drift: 0.009,
				cyclones: 0,
				churn: 0.5,
				tones: 1,
				storms: 0,
				bands: 0,
				high: 0
			},
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	ice: {
		surface: {
			type: 'ice',
			seed: 19,
			scale: 1.5,
			cracks: 70,
			stripes: 0,
			chaos: 0,
			colors: {
				primary: [0.46, 0.57, 0.64],
				secondary: [0.16, 0.31, 0.43],
				crack: [0.26, 0.12, 0.07]
			}
		},
		atmosphere: {
			color: [0.45, 0.75, 1],
			thickness: 0.05,
			haze: 0.4,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	}
} satisfies Record<string, PlanetLook>;

/**
 * Looks that are rarer finds. They're kept apart because the looks above are picked from by number,
 * for systems and title screen planets made from a seed, which adding to them would change.
 */
export const RARE_LOOKS = {
	redPlanet: {
		surface: {
			type: 'dunes',
			seed: 41,
			scale: 1.4,
			dunes: 18,
			rock: 0.7,
			craters: 320,
			canyons: 0.8,
			volcanoes: 3,
			flats: 0,
			colors: {
				primary: [0.5, 0.2, 0.09],
				secondary: [0.3, 0.1, 0.05],
				crest: [0.62, 0.36, 0.2],
				rock: [0.16, 0.07, 0.045]
			}
		},
		atmosphere: {
			color: [0.8, 0.5, 0.32],
			thickness: 0.04,
			haze: 0.35,
			veil: 0,
			layers: 0,
			dust: 0.3,
			sunset: 0.6,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: { ...NO_FEATURES, caps: 0.22, ragged: 0.5 }
	},
	frozenDwarf: {
		surface: {
			type: 'cratered',
			seed: 33,
			scale: 1.2,
			craters: 700,
			largest: 0.2,
			fresh: 0,
			roughness: 0.8,
			smooth: 0.55,
			metal: 0,
			basin: 0,
			colors: {
				primary: [0.3, 0.17, 0.11],
				secondary: [0.62, 0.58, 0.5],
				dust: [0.7, 0.68, 0.62]
			}
		},
		atmosphere: {
			color: [0.4, 0.55, 0.9],
			thickness: 0.03,
			haze: 0.2,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	eyeball: {
		surface: {
			type: 'ice',
			seed: 27,
			scale: 1.5,
			cracks: 40,
			stripes: 0,
			chaos: 0,
			colors: {
				primary: [0.6, 0.68, 0.74],
				secondary: [0.3, 0.42, 0.52],
				crack: [0.2, 0.3, 0.4]
			}
		},
		atmosphere: {
			color: [0.4, 0.7, 1],
			thickness: 0.06,
			haze: 0.5,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: {
				seed: 11,
				cover: 0.2,
				color: [0.9, 0.93, 0.96],
				drift: 0.004,
				cyclones: 0,
				churn: 0.5,
				tones: 1,
				storms: 0,
				bands: 0,
				high: 0
			},
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: {
			...NO_FEATURES,
			sunSide: 0.4,
			ragged: 0.6,
			colors: { ...NO_FEATURES.colors, sunSide: [0.01, 0.06, 0.16] }
		}
	},
	hotGiant: {
		surface: {
			type: 'gas',
			seed: 44,
			scale: 1,
			bands: 6,
			turbulence: 1.4,
			storms: 4,
			flow: 0.6,
			polar: 0,
			haze: 0,
			streaks: 0,
			colors: {
				primary: [0.2, 0.07, 0.05],
				secondary: [0.06, 0.03, 0.05],
				accent: [0.45, 0.2, 0.1],
				storm: [0.5, 0.16, 0.05]
			}
		},
		atmosphere: {
			color: [0.9, 0.4, 0.2],
			thickness: 0.07,
			haze: 0.5,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: { ...NO_FEATURES, heat: 0.8, lightning: 0.5, escape: 1.6 }
	},
	brownDwarf: {
		surface: {
			type: 'gas',
			seed: 52,
			scale: 0.9,
			bands: 11,
			turbulence: 0.7,
			storms: 2,
			flow: 0.3,
			polar: 0,
			haze: 0,
			streaks: 0,
			colors: {
				primary: [0.22, 0.06, 0.05],
				secondary: [0.07, 0.02, 0.03],
				accent: [0.4, 0.14, 0.07],
				storm: [0.1, 0.03, 0.03]
			}
		},
		atmosphere: {
			color: [0.7, 0.15, 0.1],
			thickness: 0.05,
			haze: 0.3,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: {
			...NO_FEATURES,
			heat: 1.5,
			aurora: 0.6,
			colors: { ...NO_FEATURES.colors, heat: [0.8, 0.14, 0.08], aurora: [0.9, 0.2, 0.5] }
		}
	},
	stormGiant: {
		surface: {
			type: 'gas',
			seed: 63,
			scale: 0.9,
			bands: 10,
			turbulence: 0.5,
			storms: 3,
			flow: 0.3,
			polar: 1,
			haze: 0,
			streaks: 0,
			colors: {
				primary: [0.55, 0.45, 0.28],
				secondary: [0.3, 0.22, 0.12],
				accent: [0.72, 0.64, 0.46],
				storm: [0.2, 0.26, 0.4]
			}
		},
		atmosphere: {
			color: [0.75, 0.65, 0.4],
			thickness: 0.05,
			haze: 0.45,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: { ...NO_FEATURES, moons: 3, moonSize: 0.06, aurora: 1, lightning: 0.7 }
	},
	volcanic: {
		surface: {
			type: 'cratered',
			seed: 71,
			scale: 1.3,
			craters: 90,
			largest: 0.12,
			fresh: 0,
			roughness: 1.6,
			smooth: 0.3,
			metal: 0,
			basin: 0,
			colors: {
				primary: [0.55, 0.42, 0.1],
				secondary: [0.42, 0.16, 0.05],
				dust: [0.8, 0.75, 0.5]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: {
			...NO_FEATURES,
			plumes: 5,
			plumeHeight: 0.3,
			colors: { ...NO_FEATURES.colors, plumes: [0.75, 0.8, 0.6] }
		}
	},
	hazyMoon: {
		surface: {
			type: 'dunes',
			seed: 58,
			scale: 1.3,
			dunes: 20,
			rock: 0.5,
			craters: 0,
			canyons: 0,
			volcanoes: 0,
			flats: 0,
			colors: {
				primary: [0.3, 0.2, 0.08],
				secondary: [0.16, 0.1, 0.05],
				crest: [0.45, 0.32, 0.15],
				rock: [0.1, 0.07, 0.05]
			}
		},
		atmosphere: {
			color: [0.75, 0.45, 0.12],
			thickness: 0.14,
			haze: 0.8,
			veil: 0.93,
			layers: 0.5,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: { ...NO_FEATURES, airglow: 0.7 }
	},
	veiledWorld: {
		surface: {
			type: 'lava',
			seed: 39,
			scale: 1.2,
			molten: 0.3,
			plates: 9,
			colors: { primary: [0.1, 0.08, 0.07], secondary: [0.2, 0.15, 0.1], glow: [1, 0.3, 0.04] }
		},
		atmosphere: {
			color: [0.85, 0.78, 0.55],
			thickness: 0.08,
			haze: 0.7,
			veil: 1,
			layers: 0.9,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	metalWorld: {
		surface: {
			type: 'cratered',
			seed: 64,
			scale: 1.4,
			craters: 380,
			largest: 0.18,
			fresh: 2,
			roughness: 0.8,
			smooth: 0.25,
			metal: 0.9,
			basin: 0,
			colors: {
				primary: [0.3, 0.29, 0.28],
				secondary: [0.17, 0.16, 0.17],
				dust: [0.6, 0.57, 0.5]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	carbonWorld: {
		surface: {
			type: 'cratered',
			seed: 93,
			scale: 1.6,
			craters: 260,
			largest: 0.14,
			fresh: 0,
			roughness: 1.4,
			smooth: 0.15,
			metal: 0.4,
			basin: 0,
			colors: {
				primary: [0.035, 0.035, 0.04],
				secondary: [0.012, 0.012, 0.016],
				dust: [0.16, 0.17, 0.2]
			}
		},
		atmosphere: {
			color: [0.3, 0.3, 0.35],
			thickness: 0.04,
			haze: 0.3,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	oceanWorld: {
		surface: {
			type: 'terran',
			seed: 21,
			scale: 1.3,
			water: 1,
			iceCaps: 0.55,
			ranges: 0,
			snow: 0,
			rivers: 0,
			tundra: 0,
			shine: 1,
			coasts: 1,
			colors: {
				deep: [0.004, 0.03, 0.13],
				shallow: [0.02, 0.2, 0.32],
				sand: [0.5, 0.45, 0.3],
				lush: [0.06, 0.2, 0.05],
				dry: [0.3, 0.25, 0.12],
				rock: [0.2, 0.18, 0.16],
				ice: [0.85, 0.9, 0.95]
			}
		},
		atmosphere: {
			color: [0.35, 0.6, 1],
			thickness: 0.06,
			haze: 0.5,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: {
				seed: 31,
				cover: 0.5,
				color: [0.92, 0.95, 0.97],
				drift: 0.008,
				cyclones: 4,
				churn: 0.5,
				tones: 1,
				storms: 1,
				bands: 0.6,
				high: 0.5
			},
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: { ...NO_FEATURES, nightGlow: 0.6 }
	},
	saltWorld: {
		surface: {
			type: 'dunes',
			seed: 47,
			scale: 1.4,
			dunes: 22,
			rock: 0.45,
			craters: 40,
			canyons: 0.3,
			volcanoes: 0,
			flats: 0.65,
			colors: {
				primary: [0.5, 0.36, 0.2],
				secondary: [0.33, 0.22, 0.13],
				crest: [0.72, 0.62, 0.45],
				rock: [0.2, 0.13, 0.09]
			}
		},
		atmosphere: {
			color: [0.8, 0.7, 0.5],
			thickness: 0.04,
			haze: 0.3,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	twoFaced: {
		surface: {
			type: 'cratered',
			seed: 37,
			scale: 1.3,
			craters: 520,
			largest: 0.2,
			fresh: 0,
			roughness: 1,
			smooth: 0,
			metal: 0,
			basin: 0.5,
			colors: {
				primary: [0.6, 0.58, 0.54],
				secondary: [0.42, 0.4, 0.37],
				dust: [0.8, 0.8, 0.78]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: { ...NO_FEATURES, twoFaced: 1, ragged: 0.7 }
	},
	tigerMoon: {
		surface: {
			type: 'ice',
			seed: 62,
			scale: 1.4,
			cracks: 30,
			stripes: 1,
			chaos: 0.6,
			colors: {
				primary: [0.75, 0.8, 0.84],
				secondary: [0.5, 0.58, 0.66],
				crack: [0.3, 0.16, 0.1]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: { ...NO_FEATURES, stain: 0.6, plumes: 3, plumeHeight: 0.4 }
	},
	basinMoon: {
		surface: {
			type: 'cratered',
			seed: 85,
			scale: 1.2,
			craters: 420,
			largest: 0.14,
			fresh: 3,
			roughness: 1.1,
			smooth: 0,
			metal: 0,
			basin: 0.85,
			colors: {
				primary: [0.33, 0.31, 0.28],
				secondary: [0.13, 0.13, 0.14],
				dust: [0.62, 0.6, 0.56]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	iceGiant: {
		surface: {
			type: 'gas',
			seed: 76,
			scale: 0.8,
			bands: 5,
			turbulence: 0.3,
			storms: 1,
			flow: 0.2,
			polar: 0,
			haze: 0.8,
			streaks: 0.6,
			colors: {
				primary: [0.08, 0.2, 0.6],
				secondary: [0.03, 0.09, 0.4],
				accent: [0.3, 0.5, 0.85],
				storm: [0.015, 0.04, 0.2]
			}
		},
		atmosphere: {
			color: [0.3, 0.5, 1],
			thickness: 0.06,
			haze: 0.5,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	paleGiant: {
		surface: {
			type: 'gas',
			seed: 81,
			scale: 0.8,
			bands: 4,
			turbulence: 0.15,
			storms: 0,
			flow: 0.15,
			polar: 0,
			haze: 0.95,
			streaks: 0.2,
			colors: {
				primary: [0.45, 0.72, 0.74],
				secondary: [0.3, 0.58, 0.64],
				accent: [0.7, 0.88, 0.88],
				storm: [0.2, 0.4, 0.5]
			}
		},
		atmosphere: {
			color: [0.5, 0.85, 0.9],
			thickness: 0.06,
			haze: 0.5,
			veil: 0,
			layers: 0,
			dust: 0,
			sunset: 0,
			clouds: null,
			shell: null
		},
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	shatteredWorld: {
		surface: {
			type: 'cratered',
			seed: 24,
			scale: 1.3,
			craters: 340,
			largest: 0.16,
			fresh: 0,
			roughness: 1.5,
			smooth: 0.35,
			metal: 0,
			basin: 0,
			colors: {
				primary: [0.29, 0.25, 0.21],
				secondary: [0.12, 0.11, 0.105],
				dust: [0.42, 0.38, 0.33]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: {
			seed: 12,
			count: 70,
			inner: 1.25,
			outer: 2.1,
			size: 0.022,
			spread: 0.12,
			speed: 0.03,
			scrap: 0,
			tilt: 0,
			angle: 0,
			colors: { rock: [0.2, 0.17, 0.145], scrap: [0.32, 0.34, 0.38] }
		},
		features: { ...NO_FEATURES, seed: 313, broken: 0.58, debris: 0.85, embers: 0.25 }
	},
	redGiant: {
		surface: {
			type: 'star',
			seed: 15,
			scale: 0.45,
			corona: 1.1,
			light: 1,
			lightReach: 4,
			flares: 3,
			flarePlumes: 2,
			flareHeight: 0.5,
			flareWidth: 0.2,
			flareTime: 20,
			spots: 0.35,
			oblate: 0,
			disc: 0,
			discSize: 2.5,
			companion: 0,
			companionFar: 2.4,
			stream: 0,
			companionHeat: 0,
			dust: 0,
			dustSize: 8,
			dustGaps: 2,
			nova: 0,
			dips: 0,
			colors: {
				hot: [1, 0.5, 0.16],
				primary: [0.8, 0.1, 0.02],
				secondary: [0.2, 0.01, 0.004],
				light: [1, 0.35, 0.14]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	blueGiant: {
		surface: {
			type: 'star',
			seed: 71,
			scale: 0.6,
			corona: 0.9,
			light: 1.6,
			lightReach: 6,
			flares: 6,
			flarePlumes: 3,
			flareHeight: 0.4,
			flareWidth: 0.12,
			flareTime: 10,
			spots: 0,
			oblate: 0,
			disc: 0,
			discSize: 2.5,
			companion: 0,
			companionFar: 2.4,
			stream: 0,
			companionHeat: 0,
			dust: 0,
			dustSize: 8,
			dustGaps: 2,
			nova: 0,
			dips: 0,
			colors: {
				hot: [0.9, 0.95, 1],
				primary: [0.3, 0.5, 1],
				secondary: [0.05, 0.1, 0.45],
				light: [0.7, 0.82, 1]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	redDwarf: {
		surface: {
			type: 'star',
			seed: 83,
			scale: 1.4,
			corona: 0.3,
			light: 0.6,
			lightReach: 2.5,
			flares: 30,
			flarePlumes: 3,
			flareHeight: 0.4,
			flareWidth: 0.12,
			flareTime: 10,
			spots: 0.6,
			oblate: 0,
			disc: 0,
			discSize: 2.5,
			companion: 0,
			companionFar: 2.4,
			stream: 0,
			companionHeat: 0,
			dust: 0,
			dustSize: 8,
			dustGaps: 2,
			nova: 0,
			dips: 0,
			colors: {
				hot: [1, 0.55, 0.25],
				primary: [0.75, 0.16, 0.05],
				secondary: [0.2, 0.02, 0.01],
				light: [1, 0.5, 0.3]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	youngStar: {
		surface: {
			type: 'star',
			seed: 47,
			scale: 1,
			corona: 0.5,
			light: 1,
			lightReach: 4,
			flares: 14,
			flarePlumes: 3,
			flareHeight: 0.4,
			flareWidth: 0.12,
			flareTime: 10,
			spots: 0.2,
			oblate: 0,
			disc: 0.8,
			discSize: 3.2,
			companion: 0,
			companionFar: 2.4,
			stream: 0,
			companionHeat: 0,
			dust: 0,
			dustSize: 8,
			dustGaps: 2,
			nova: 0,
			dips: 0,
			colors: {
				hot: [1, 0.95, 0.75],
				primary: [1, 0.6, 0.15],
				secondary: [0.5, 0.12, 0.02],
				light: [1, 0.85, 0.6]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	flattenedStar: {
		surface: {
			type: 'star',
			seed: 53,
			scale: 0.8,
			corona: 0.5,
			light: 1.3,
			lightReach: 5,
			flares: 4,
			flarePlumes: 3,
			flareHeight: 0.4,
			flareWidth: 0.12,
			flareTime: 10,
			spots: 0,
			oblate: 0.3,
			disc: 0,
			discSize: 2.5,
			companion: 0,
			companionFar: 2.4,
			stream: 0,
			companionHeat: 0,
			dust: 0,
			dustSize: 8,
			dustGaps: 2,
			nova: 0,
			dips: 0,
			colors: {
				hot: [1, 1, 1],
				primary: [0.6, 0.75, 1],
				secondary: [0.2, 0.3, 0.7],
				light: [0.85, 0.9, 1]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	feedingPair: {
		surface: {
			type: 'star',
			seed: 19,
			scale: 0.5,
			corona: 0.8,
			light: 1,
			lightReach: 4,
			flares: 3,
			flarePlumes: 3,
			flareHeight: 0.4,
			flareWidth: 0.12,
			flareTime: 10,
			spots: 0.25,
			oblate: 0,
			disc: 0,
			discSize: 2.5,
			companion: 0.14,
			companionFar: 2.3,
			stream: 0.9,
			companionHeat: 0,
			dust: 0,
			dustSize: 8,
			dustGaps: 2,
			nova: 0,
			dips: 0,
			colors: {
				hot: [1, 0.6, 0.2],
				primary: [0.85, 0.16, 0.03],
				secondary: [0.22, 0.02, 0.005],
				light: [1, 0.45, 0.2]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	whiteDwarf: {
		surface: {
			type: 'star',
			seed: 29,
			scale: 3.5,
			corona: 0.25,
			light: 1.6,
			lightReach: 6,
			flares: 0,
			flarePlumes: 1,
			flareHeight: 0.1,
			flareWidth: 0.05,
			flareTime: 5,
			spots: 0,
			oblate: 0,
			disc: 0,
			discSize: 2.5,
			companion: 0,
			companionFar: 2.4,
			stream: 0,
			companionHeat: 0,
			dust: 0,
			dustSize: 8,
			dustGaps: 2,
			nova: 0,
			dips: 0,
			colors: {
				hot: [1, 1, 1],
				primary: [0.75, 0.86, 1],
				secondary: [0.45, 0.6, 0.95],
				light: [0.8, 0.9, 1]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	dustyStar: {
		surface: {
			type: 'star',
			seed: 37,
			scale: 0.9,
			corona: 0.4,
			light: 1.3,
			lightReach: 6,
			flares: 3,
			flarePlumes: 3,
			flareHeight: 0.4,
			flareWidth: 0.12,
			flareTime: 10,
			spots: 0,
			oblate: 0,
			disc: 0,
			discSize: 2.5,
			companion: 0,
			companionFar: 2.4,
			stream: 0,
			companionHeat: 0,
			dust: 0.75,
			dustSize: 7,
			dustGaps: 2,
			nova: 0,
			dips: 0,
			colors: {
				hot: [1, 1, 1],
				primary: [0.72, 0.82, 1],
				secondary: [0.3, 0.42, 0.8],
				light: [0.88, 0.93, 1]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	twinStars: {
		surface: {
			type: 'star',
			seed: 61,
			scale: 0.8,
			corona: 0.45,
			light: 1.2,
			lightReach: 4,
			flares: 6,
			flarePlumes: 3,
			flareHeight: 0.4,
			flareWidth: 0.12,
			flareTime: 10,
			spots: 0,
			oblate: 0,
			disc: 0,
			discSize: 2.5,
			companion: 0.72,
			companionFar: 2.6,
			stream: 0,
			companionHeat: 0.9,
			dust: 0,
			dustSize: 8,
			dustGaps: 2,
			nova: 0,
			dips: 0,
			colors: {
				hot: [1, 0.8, 0.4],
				primary: [1, 0.42, 0.08],
				secondary: [0.4, 0.07, 0.01],
				light: [1, 0.74, 0.42]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	novaStar: {
		surface: {
			type: 'star',
			seed: 91,
			scale: 0.5,
			corona: 0.6,
			light: 0.8,
			lightReach: 4,
			flares: 3,
			flarePlumes: 3,
			flareHeight: 0.4,
			flareWidth: 0.12,
			flareTime: 10,
			spots: 0.3,
			oblate: 0,
			disc: 0,
			discSize: 2.5,
			companion: 0.09,
			companionFar: 2.2,
			stream: 0.8,
			companionHeat: 0,
			dust: 0,
			dustSize: 8,
			dustGaps: 2,
			nova: 240,
			dips: 0,
			colors: {
				hot: [1, 0.6, 0.25],
				primary: [0.85, 0.18, 0.04],
				secondary: [0.22, 0.02, 0.005],
				light: [1, 0.5, 0.25]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	},
	dimmingStar: {
		surface: {
			type: 'star',
			seed: 43,
			scale: 1,
			corona: 0.4,
			light: 1.2,
			lightReach: 4,
			flares: 5,
			flarePlumes: 3,
			flareHeight: 0.4,
			flareWidth: 0.12,
			flareTime: 10,
			spots: 0.1,
			oblate: 0,
			disc: 0,
			discSize: 2.5,
			companion: 0,
			companionFar: 2.4,
			stream: 0,
			companionHeat: 0,
			dust: 0,
			dustSize: 8,
			dustGaps: 2,
			nova: 0,
			dips: 0.8,
			colors: {
				hot: [1, 1, 0.92],
				primary: [1, 0.84, 0.5],
				secondary: [0.55, 0.32, 0.1],
				light: [1, 0.94, 0.8]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null,
		moonlets: null,
		features: null
	}
} satisfies Record<string, PlanetLook>;

export const EVERY_LOOK = { ...PLANET_LOOKS, ...RARE_LOOKS };
