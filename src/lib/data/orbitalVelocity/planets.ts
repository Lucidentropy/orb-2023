import type { ObjectOrbit, ObjectProps, Planet, PlanetLook } from '$lib/types/orbitalVelocity';

/** Puts a planet in a system from its entry in the system's data file. */
export function placePlanet(id: string, entry: unknown): Planet {
	const {
		look,
		orbit = null,
		...props
	} = entry as Omit<ObjectProps, 'outfitter'> & {
		look: Omit<PlanetLook, 'cities'> & Partial<PlanetLook>;
		orbit?: ObjectOrbit;
	};
	// Looks saved before there were shells or cities don't mention any.
	const atmosphere = look.atmosphere && {
		...look.atmosphere,
		shell: look.atmosphere.shell ?? null
	};
	// Nor do planets saved before there were outfitters mention one.
	return {
		id,
		kind: 'planet',
		outfitter: false,
		...props,
		orbit,
		...look,
		atmosphere,
		cities: look.cities ?? null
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
			clouds: { seed: 4, cover: 0.48, color: [0.9, 0.92, 0.95], drift: 0.007 },
			shell: null
		},
		rings: null,
		cities: null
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
			colors: {
				primary: [0.6, 0.42, 0.25],
				secondary: [0.27, 0.1, 0.045],
				accent: [0.8, 0.72, 0.58],
				storm: [0.38, 0.12, 0.055]
			}
		},
		atmosphere: { color: [0.75, 0.5, 0.3], thickness: 0.05, haze: 0.45, clouds: null, shell: null },
		rings: null,
		cities: null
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
			clouds: null,
			shell: null
		},
		rings: {
			seed: 3,
			inner: 1.28,
			outer: 2.25,
			gap: 0.7,
			gapWidth: 0.04,
			ringlets: 6,
			opacity: 0.95,
			tilt: 0,
			angle: 0,
			colors: { primary: [0.62, 0.52, 0.38], secondary: [0.3, 0.23, 0.16] }
		},
		cities: null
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
			colors: {
				hot: [1, 0.8, 0.36],
				primary: [1, 0.27, 0.025],
				secondary: [0.3, 0.022, 0.002],
				light: [1, 0.5, 0.18]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null
	},
	waterWorld: {
		surface: {
			type: 'terran',
			seed: 31,
			scale: 2.4,
			water: 0.98,
			iceCaps: 0.12,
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
			clouds: { seed: 17, cover: 0.42, color: [0.92, 0.95, 0.97], drift: 0.01 },
			shell: null
		},
		rings: null,
		cities: null
	},
	desert: {
		surface: {
			type: 'dunes',
			seed: 14,
			scale: 1.5,
			dunes: 26,
			rock: 0.8,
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
			clouds: { seed: 9, cover: 0.12, color: [0.75, 0.52, 0.3], drift: 0.012 },
			shell: null
		},
		rings: null,
		cities: null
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
			colors: {
				primary: [0.27, 0.26, 0.245],
				secondary: [0.105, 0.105, 0.11],
				dust: [0.55, 0.54, 0.51]
			}
		},
		atmosphere: null,
		rings: null,
		cities: null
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
			clouds: { seed: 23, cover: 0.16, color: [0.13, 0.11, 0.1], drift: 0.009 },
			shell: null
		},
		rings: null,
		cities: null
	},
	ice: {
		surface: {
			type: 'ice',
			seed: 19,
			scale: 1.5,
			cracks: 70,
			colors: {
				primary: [0.46, 0.57, 0.64],
				secondary: [0.16, 0.31, 0.43],
				crack: [0.26, 0.12, 0.07]
			}
		},
		atmosphere: { color: [0.45, 0.75, 1], thickness: 0.05, haze: 0.4, clouds: null, shell: null },
		rings: null,
		cities: null
	}
} satisfies Record<string, PlanetLook>;
