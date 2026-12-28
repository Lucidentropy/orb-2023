import type { AilmentKind } from '$lib/types/orbitalVelocity';

/** Something that's affecting the pilot's ship, as its icon shows it. */
export interface EffectNow {
	id: string;
	name: string;
	/** What it does. */
	about: string;
	/** A drawing on a 24 by 24 grid. */
	shape: string;
	tone: string;
	good: boolean;
	/** Seconds left and how many it started with, or null for one that lasts as long as its cause does. */
	left: number | null;
	full: number;
	/** Shown in place of the time for those that have none. */
	note?: string;
}

type EffectLook = Pick<EffectNow, 'name' | 'about' | 'shape' | 'tone'> & {
	/** What the message line says when it starts. */
	starts: string;
	/** What a weapon that causes it does to its target. */
	does: string;
};

const SHAPES = {
	bolt: 'M14 1L4 14h6l-1 9 11-14h-7z',
	flame:
		'M12 1c1 4 7 7 7 13a7 7 0 0 1-14 0c0-3 1.5-5 3-7 .5 2 1.5 3 2.5 3.5C10 7 10.5 4 12 1zM12 13c-1.5 1.5-2.5 2.5-2.5 4.5a2.5 2.5 0 0 0 5 0c0-2-1-3-2.5-4.5z',
	gauge:
		'M10 2h4v11.3a5.5 5.5 0 1 1-4 0zM11.3 6v8.6a3.2 3.2 0 1 0 1.4 0V6zM16 3h4v2h-4zM16 7h3v2h-3zM16 11h4v2h-4z',
	chain:
		'M7 2h4a5 5 0 0 1 5 5v3h-3V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3a2 2 0 0 0 2 2h1v3H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM16 9h1a5 5 0 0 1 5 5v3a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5v-3h3v3a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2h-1z',
	anchor:
		'M12 1a3 3 0 0 1 1.5 5.6V9H17v2.5h-3.5v7.8c2.6-.5 4.6-2.2 5-4.3l-1.8.6L20 11l2.5 5-1.9-.6C19.800 19.600 16.300 23 12 23s-7.800-3.400-8.600-7.600L1.500 16 4 11l3.300 4.600-1.800-.6c.4 2.100 2.400 3.800 5 4.300v-7.800H7V9h3.500V6.600A3 3 0 0 1 12 1z',
	static:
		'M1 11h4l2-6 3 14 3-17 3 16 2-7h5v2.500h-3.300L16 22.500 13 11l-2.500 12L7 11l-.5 2.500H1z',
	drip: 'M12 1c3 5 6.500 8.500 6.500 13a6.500 6.500 0 0 1-13 0C5.500 9.500 9 6 12 1zM9 13a3.500 3.500 0 0 0 3.500 4.500V16A2 2 0 0 1 10.500 13z',
	leak: 'M4 1h11v12H4zM6.500 3.500V7h6V3.500zM18.500 9c1.500 2.500 3 4 3 6a3 3 0 0 1-6 0c0-2 1.500-3.500 3-6zM7 15c1.300 2 2.500 3.300 2.500 5a2.500 2.500 0 0 1-5 0c0-1.700 1.200-3 2.500-5z',
	cracked:
		'M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4zM13.500 4l-4 6.500 3 1.500-2.500 7L16 11.500l-3-1.500z',
	sun: 'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4.900 3.500l2.800 2.800-1.400 1.400-2.800-2.800zM17.700 16.300l2.800 2.800-1.400 1.400-2.800-2.800zM19.100 3.500l1.400 1.400-2.800 2.800-1.400-1.400zM6.300 16.300l1.400 1.400-2.800 2.800-1.400-1.400z',
	truce: 'M5 1h2.500v22H5zM8.500 3h12l-3 4.500 3 4.500h-12z'
};

/** How each thing a hit can leave a ship with is shown. */
export const AILMENTS: Record<AilmentKind, EffectLook> = {
	emp: {
		name: 'EMP',
		about: 'Your weapons are offline.',
		starts: 'EMP hit. Weapons are offline',
		does: 'Takes weapons offline',
		shape: SHAPES.bolt,
		tone: '#73ccff'
	},
	slow: {
		name: 'Held back',
		about: 'Something has hold of your ship. It’s slower and speeds up less.',
		starts: 'Something has hold of the ship. The engines are straining',
		does: 'Holds a ship back',
		shape: SHAPES.chain,
		tone: '#8dffb3'
	},
	interdict: {
		name: 'Jump drive held',
		about: 'You can’t jump until it clears.',
		starts: 'The jump drive is being held. No hyperspace until it clears',
		does: 'Keeps a ship out of hyperspace',
		shape: SHAPES.anchor,
		tone: '#c79bff'
	},
	scramble: {
		name: 'Scrambled',
		about: 'Your instruments garble and your aim strays.',
		starts: 'Instruments and aim are being scrambled',
		does: 'Scrambles instruments and aim',
		shape: SHAPES.static,
		tone: '#ffe64d'
	},
	corrode: {
		name: 'Corroding',
		about: 'Acid is eating the hull. A repair beam or bot washes it off.',
		starts: 'Acid on the hull, and it’s eating through',
		does: 'Eats at a bare hull',
		shape: SHAPES.drip,
		tone: '#a6f03c'
	},
	leak: {
		name: 'Fuel leak',
		about: 'Fuel is running out of the tanks, and the engines have less to push with.',
		starts: 'The tanks are holed and leaking fuel',
		does: 'Holes the tanks of a ship with no shield',
		shape: SHAPES.leak,
		tone: '#7ee08a'
	},
	disrupt: {
		name: 'Shield disrupted',
		about: 'Hits take more off your shield than they should.',
		starts: 'The shield is disrupted. Hits on it do more damage',
		does: 'Weakens the shield against every hit',
		shape: SHAPES.cracked,
		tone: '#ff7ad9'
	}
};

/** Other things that get an icon. */
export const OTHER_EFFECTS = {
	burning: {
		name: 'On fire',
		about: 'The hull is burning. It goes out by itself, or when something mends the ship.',
		shape: SHAPES.flame,
		tone: '#ff6a3d'
	},
	hot: {
		name: 'Running hot',
		about:
			'Weapons reload slower, the ship turns slower, and the shield and weapon power are slower to come back.',
		shape: SHAPES.gauge,
		tone: '#ff9440'
	},
	overheated: {
		name: 'Overheated',
		about:
			'Weapon power doesn’t come back, weapons are very slow to reload and the afterburner won’t light until the ship cools to 70%.',
		shape: SHAPES.gauge,
		tone: '#ff5a2a'
	},
	sunshine: { name: 'Close to a star', shape: SHAPES.sun, tone: '#ffd24d' },
	truce: { name: 'Truce', shape: SHAPES.truce, tone: '#ffffff' }
};

/** What hangs around in space and gets at ships. */
export const HAZARDS = {
	/** Gusts of an ion storm: seconds between them, and what each does. */
	storm: {
		every: [20, 45] as [number, number],
		effect: { kind: 'scramble', seconds: 5, strength: 0.55 } as const
	},
	/**
	 * Flying right over a star heats the ship by this share of what its class holds, each second,
	 * divided by its `growthOf`, as bigger ones take longer to cross.
	 */
	star: { heat: 0.3 }
};
