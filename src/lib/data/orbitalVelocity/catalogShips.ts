import type { ShipClassId, ShipColors, ShipMakerId } from '$lib/types/orbitalVelocity';
import { frameKit } from './facetShips';
import { dice, dressed, tailFin } from './hullForms';
import { block, engineType, mast, MIRROR, slab, type ShipDesign } from './shipParts';
import shipStats from './shipStats.json';
import { beam, between, solid, type Point } from './solidParts';
import { flightDeck, island } from './sund';

type Kit = ReturnType<typeof frameKit>;
type Paint = Parameters<Kit['box']>[0];
type Span = [number, number];

/** Each yard's paint, so its ships can be told apart at a glance. */
const LIVERY: Partial<Record<ShipMakerId, Partial<ShipColors>>> = {
	sund: {
		hull: [0.67, 0.68, 0.65],
		trim: [0.85, 0.84, 0.77],
		plating: [0.104, 0.127, 0.155],
		crates: [0.52, 0.125, 0.042],
		windows: [0.41, 0.86, 1]
	},
	vey: {
		hull: [0.6, 0.57, 0.5],
		trim: [0.78, 0.76, 0.69],
		plating: [0.13, 0.14, 0.16],
		crates: [0.1, 0.3, 0.55],
		otherCrates: [0.5, 0.36, 0.1]
	},
	hallam: {
		hull: [0.49, 0.46, 0.38],
		trim: [0.6, 0.58, 0.52],
		plating: [0.15, 0.15, 0.15],
		crates: [0.5, 0.2, 0.05],
		otherCrates: [0.12, 0.22, 0.26]
	},
	corran: {
		hull: [0.33, 0.33, 0.315],
		trim: [0.5, 0.5, 0.47],
		plating: [0.1, 0.105, 0.12],
		crates: [0.45, 0.07, 0.04]
	},
	meridian: {
		hull: [0.72, 0.7, 0.64],
		trim: [0.86, 0.85, 0.8],
		plating: [0.16, 0.19, 0.24],
		crates: [0.6, 0.12, 0.3],
		windows: [1, 0.86, 0.6]
	},
	harrow: {
		hull: [0.17, 0.075, 0.05],
		trim: [0.55, 0.47, 0.36],
		plating: [0.09, 0.085, 0.085],
		crates: [0.75, 0.5, 0.12],
		windows: [1, 0.6, 0.25]
	}
};

function design(
	id: ShipClassId,
	name: string,
	maker: ShipMakerId,
	tier: number,
	style: Parameters<typeof engineType>[0],
	description: string,
	build: (kit: Kit, engine: number, length: number) => ReturnType<Kit['finish']>
): ShipDesign {
	return {
		id,
		name,
		maker,
		tier,
		description,
		model: {
			colors: {
				nozzles: [0.03, 0.035, 0.045],
				glass: [0.012, 0.045, 0.07],
				...LIVERY[maker]
			},
			details: { engine: engineType(style) },
			// The cockpit is sized to its crew, so it needs the ship's real length.
			build: ({ engine }) => {
				const { length } = (shipStats as Record<string, { length: number }>)[id];
				return build(frameKit(length), engine, length);
			}
		}
	};
}

/** A pair of fins leaning outward with a marked tip and a fairing, the mark of a Meridian ship. */
const twinFins = (x: number, front: number, z: number, height: number, color: Paint = 'hull') => [
	slab(
		color,
		[
			[front, z],
			[front - 0.37, z + height],
			[front - 0.51, z + height],
			[front - 0.45, z]
		],
		x,
		0.022,
		{ ...MIRROR, lean: 0.32 }
	),
	slab(
		'plating',
		[
			[front - 0.02, z],
			[front - 0.1, z + height * 0.2],
			[front - 0.45, z + height * 0.2],
			[front - 0.46, z]
		],
		x,
		0.034,
		{ ...MIRROR, lean: 0.32 }
	)
];

const lit = (x: number, y: number, z: number, w: number, l: number, h: number) =>
	block('windows', [x, y, z], [w, l, h], { mirror: !!x, light: 'steady', closeUp: true });

/** A row of lit cabin windows along a flat side or deck edge. */
function portholes(k: Kit, x: number, [aft, fore]: Span, z: number, count: number, size: number) {
	for (let i = 0; i < count; i++) {
		const y = aft + ((fore - aft) * (i + 0.5)) / count;
		k.parts.push(lit(x, y, z, size * 0.5, size, size * 0.7));
	}
}

/** Bars across a stretch, for frames, radiator fins and deck ribs. */
function ribs(
	k: Kit,
	color: Paint,
	x: number,
	[aft, fore]: Span,
	z: number,
	w: number,
	h: number,
	count: number,
	thick = 0.012,
	near = false
) {
	for (let i = 0; i < count; i++)
		k.box(color, x, aft + ((fore - aft) * (i + 0.5)) / count, z, w, thick, h, 0, near);
}

/** Machinery scattered over a flat patch: `way` is 1 on a deck and -1 on an underside. */
function clutter(
	k: Kit,
	seed: number,
	xs: Span,
	ys: Span,
	z: number,
	size: number,
	count: number,
	way = 1
) {
	const random = dice(seed);
	const paints: Paint[] = ['plating', 'nozzles', 'trim', 'hull', 'plating', 'nozzles'];
	for (let i = 0; i < count; i++) {
		const w = size * (0.5 + random() * 1.2);
		const l = size * (0.6 + random() * 1.8);
		const h = size * (0.25 + random() * 0.6);
		const x = Math.max(w / 2 + 0.004, xs[0] + (xs[1] - xs[0]) * random());
		const y = ys[0] + (ys[1] - ys[0]) * random();
		const color = paints[Math.floor(random() * paints.length)];
		k.box(color, x, y, z + (way * h) / 2, w, l, h, Math.min(w, l, h) * 0.2, i % 3 !== 0);
		if (i % 4 === 0)
			k.box('trim', x, y, z + way * (h + size * 0.07), w * 0.5, l * 0.5, size * 0.14, 0, true);
	}
}

/**
 * Everything below a hull: a bed, a keel, frames, tanks, pipe runs and a lit bay. `z` is the hull's
 * underside, `w` about half its width there and `depth` how far it all hangs down.
 */
function belly(k: Kit, [aft, fore]: Span, w: number, z: number, depth: number, seed: number) {
	const length = fore - aft;
	const middle = (fore + aft) / 2;
	const at = (share: number) => aft + length * share;
	k.box('plating', 0, middle, z - depth * 0.3, w * 1.5, length, depth * 0.6, depth * 0.2);
	k.box('hull', 0, middle, z - depth * 0.75, w * 0.7, length * 0.88, depth * 0.5, depth * 0.15);
	k.box('plating', 0, at(0.42), z - depth * 1.05, w * 0.3, length * 0.5, depth * 0.3, depth * 0.1);
	ribs(
		k,
		'nozzles',
		0,
		[at(0.04), at(0.96)],
		z - depth * 0.62,
		w * 1.56,
		depth * 0.16,
		Math.max(4, Math.round(length / 0.085)),
		Math.min(0.014, length * 0.02)
	);
	for (const share of [0.2, 0.5, 0.8]) {
		const spot: Point = [w * 0.56, at(share), z - depth * 0.74];
		const size = depth * 0.5;
		k.parts.push(
			block('trim', spot, [size, length * 0.22, size], { round: true, mirror: true }),
			...[-0.07, 0.07].map((off) =>
				block(
					'crates',
					[spot[0], spot[1] + length * off, spot[2]],
					[size * 1.08, length * 0.018, size * 1.08],
					{ round: true, mirror: true, closeUp: true }
				)
			)
		);
	}
	k.link(
		[w * 0.56, at(0.06), z - depth * 0.74],
		[w * 0.56, at(0.94), z - depth * 0.74],
		depth * 0.07,
		'nozzles'
	);
	k.link(
		[w * 0.28, at(0.02), z - depth * 1.02],
		[w * 0.2, at(0.98), z - depth * 0.92],
		depth * 0.05,
		'trim'
	);
	k.link(
		[w * 0.7, at(0.1), z - depth * 0.45],
		[w * 0.7, at(0.9), z - depth * 0.45],
		depth * 0.045,
		'trim'
	);
	// A lit bay, open toward the bow.
	k.box('nozzles', 0, at(0.82), z - depth * 1.01, w * 0.56, length * 0.2, depth * 0.05);
	for (let i = 0; i < 5; i++)
		k.parts.push(
			lit(w * 0.2, at(0.75 + i * 0.035), z - depth * 1.04, w * 0.07, length * 0.02, depth * 0.03)
		);
	clutter(k, seed, [w * 0.04, w * 0.32], [at(0.05), at(0.68)], z - depth, depth * 0.22, 14, -1);
	clutter(
		k,
		seed + 5,
		[w * 0.4, w * 0.72],
		[at(0.04), at(0.96)],
		z - depth * 0.6,
		depth * 0.16,
		12,
		-1
	);
}

/**
 * A cockpit of flat panes for a faceted hull: a coaming, a raked windscreen and side glass under a
 * small solid roof, with a fairing behind. `y` is the foot of the windscreen and `z` the deck.
 */
function canopy(k: Kit, y: number, z: number, w: number, l: number, h: number) {
	const loop = (half: number, front: number, back: number, height: number): Point[] => [
		[-half, front, height],
		[half, front, height],
		[half, back, height],
		[-half, back, height]
	];
	const sill = loop(w / 2, y, y - l, z + h * 0.18);
	const roof = loop(w * 0.3, y - l * 0.42, y - l * 0.92, z + h);
	k.box('plating', 0, y - l / 2, z + h * 0.1, w * 1.12, l * 1.1, h * 0.2, h * 0.06);
	k.parts.push(
		solid('glass', sill, roof, { gloss: 1 }),
		solid('plating', roof, loop(w * 0.27, y - l * 0.46, y - l * 0.9, z + h * 1.09)),
		solid(
			'hull',
			loop(w * 0.46, y - l * 0.96, y - l * 2, z),
			loop(w * 0.27, y - l * 0.92, y - l * 1.5, z + h * 0.96)
		),
		...sill.map((corner, i) => beam('plating', corner, roof[i], h * 0.06)),
		...[0, 1, 3].map((i) =>
			beam(
				'plating',
				between(sill[i], sill[(i + 1) % 4], 0.5),
				between(roof[i], roof[(i + 1) % 4], 0.5),
				h * 0.045
			)
		)
	);
}

/** A long gun in a sleeve with a collar and a muzzle brake, braced to the hull. `y` is its muzzle. */
function longGun(
	k: Kit,
	x: number,
	y: number,
	z: number,
	length: number,
	r: number,
	inboard: number
) {
	k.box('plating', x, y - length * 0.62, z, r * 3.4, length * 0.76, r * 3.6, r * 0.6);
	k.box('hull', x, y - length * 0.66, z + r * 1.9, r * 2.4, length * 0.5, r * 0.6, r * 0.2);
	k.box('crates', x, y - length * 0.27, z, r * 3.7, r * 1.2, r * 3.9);
	k.box('nozzles', x, y - length * 0.2, z, r * 2.6, length * 0.2, r * 2.6, r * 0.5);
	k.box('trim', x, y - r * 1.6, z, r * 3, r * 1.6, r * 3, r * 0.4);
	ribs(
		k,
		'nozzles',
		x,
		[y - length * 0.96, y - length * 0.45],
		z,
		r * 3.7,
		r * 3.9,
		6,
		r * 0.5,
		true
	);
	for (const share of [0.45, 0.85])
		k.link([inboard, y - length * share - r * 2, z], [x, y - length * share, z], r * 0.9, 'hull');
	k.battery(x, y, z, r);
}

/** A funnel with a dark mouth and a band, for ships that vent their reactors upward. */
function funnel(k: Kit, x: number, y: number, z: number, w: number, l: number, h: number) {
	k.box('plating', x, y, z + h / 2, w, l, h, w * 0.18);
	k.box('nozzles', x, y, z + h, w * 0.8, l * 0.8, h * 0.08);
	k.box('crates', x, y, z + h * 0.72, w * 1.04, l * 1.04, h * 0.1);
	ribs(k, 'trim', x, [y - l * 0.4, y + l * 0.4], z + h * 0.3, w * 1.06, h * 0.3, 4, l * 0.05, true);
}

export const dinghy = design(
	'dinghy',
	'Dinghy',
	'sund',
	1,
	'Bells',
	'A lifeboat for six, with a week of air and one small drive. Most ships carry a few and hope never to count them.',
	(k, e) => {
		const { parts, hull, box, link, grille, finish } = k;
		hull(
			[
				[0.92, 0.16, 0.14],
				[0.78, 0.34, 0.28],
				[0.5, 0.44, 0.36],
				[-0.3, 0.44, 0.36],
				[-0.6, 0.36, 0.3],
				[-0.76, 0.26, 0.22]
			],
			0,
			'hull',
			11
		);
		// Framed panes around the bow, and a hatch on the roof.
		for (const x of [0.07, 0.2]) {
			parts.push(
				block('plating', [x, 0.66, 0.318], [0.125, 0.23, 0.03], MIRROR),
				block('glass', [x, 0.66, 0.326], [0.1, 0.2, 0.03], { ...MIRROR, gloss: 1 })
			);
		}
		box('crates', 0, 0.42, 0, 0.9, 0.05, 0.74, 0.02);
		box('plating', 0, 0, 0.36, 0.3, 0.3, 0.03, 0.01);
		box('trim', 0, 0, 0.38, 0.2, 0.2, 0.02, 0.01);
		grille(0.2, -0.36, 0.34, 0.14, 0.2);
		portholes(k, 0.445, [-0.25, 0.35], 0.1, 3, 0.07);
		for (const z of [0.12, -0.12]) link([0.47, 0.3, z], [0.47, -0.3, z], 0.018, 'trim');
		// Skids, and the charges that throw it clear of its ship.
		box('plating', 0.24, -0.05, -0.4, 0.1, 0.9, 0.08, 0.03);
		box('nozzles', 0.24, -0.05, -0.45, 0.06, 0.7, 0.04);
		for (const y of [0.3, -0.3]) box('crates', 0.36, y, -0.3, 0.1, 0.12, 0.1, 0.02);
		return finish(e, [[0, -0.76, 0, 0.19]], [], [0.46, -0.4, 0.2]);
	}
);

export const jitney = design(
	'jitney',
	'Jitney',
	'vey',
	2,
	'Drums',
	'A shuttle stretched to seat thirty, or twelve and their luggage. It runs between a port and whatever is parked in orbit above it.',
	(k, e, length) => {
		const { parts, shell, panel, box, pod, link, grille, battery, station, finish } = k;
		const h = shell(
			[
				[0.97, 0.07, 0.05, 0.08],
				[0.9, 0.14, 0.1, 0.13],
				[0.76, 0.2, 0.16, 0.17],
				[0.5, 0.23, 0.2, 0.2],
				[-0.35, 0.23, 0.2, 0.2],
				[-0.62, 0.21, 0.19, 0.17],
				[-0.84, 0.14, 0.12, 0.11]
			],
			0,
			0,
			0.38
		);
		parts.push(
			...flightDeck(h, 0.84, length),
			...h.windows(10, [-0.42, 0.34], [20, 28], MIRROR),
			h.hoop('accent', [0.4, 0.43], 0.008),
			h.plate('plating', [-0.6, -0.47], [2, 34], 0.006, MIRROR),
			h.plate('plating', [0.36, 0.47], [2, 34], 0.006, MIRROR)
		);
		panel(
			'hull',
			[
				[0.18, 0.12],
				[0.46, -0.3],
				[0.46, -0.66],
				[0.18, -0.52]
			],
			-0.06,
			-0.015
		);
		panel(
			'plating',
			[
				[0.2, 0.02],
				[0.44, -0.33],
				[0.44, -0.4],
				[0.2, -0.08]
			],
			-0.016,
			-0.008
		);
		pod(0.4, -0.84, -0.03, 0.085, 0.62);
		link([0.2, -0.3, -0.03], [0.4, -0.4, -0.03], 0.03, 'hull');
		// Luggage racks along the roof.
		box('plating', 0, -0.2, 0.205, 0.24, 0.62, 0.03, 0.012);
		ribs(k, 'trim', 0, [-0.48, 0.08], 0.228, 0.22, 0.018, 7, 0.02, true);
		box('crates', 0.07, -0.32, 0.245, 0.1, 0.2, 0.05, 0.012);
		grille(0.12, -0.62, 0.19, 0.1, 0.12);
		belly(k, [-0.6, 0.55], 0.19, -0.17, 0.07, 31);
		battery(0, 0.985, -0.06, 0.018);
		station(0, 0.2, 0.215, 0.045);
		return finish(
			e,
			[
				[0.4, -0.84, -0.03, 0.07],
				[0, -0.84, 0, 0.075]
			],
			[],
			[0.47, -0.45, -0.03]
		);
	}
);

export const handcart = design(
	'handcart',
	'Handcart',
	'hallam',
	2,
	'Slots',
	'A cab, a spine and six boxes. It carries what a shuttle cannot and a freighter would not bother with.',
	(k, e, length) => {
		const { hull, box, link, grille, battery, finish } = k;
		const u = 2 / length;
		hull(
			[
				[0.97, 0.1, 0.07],
				[0.88, 0.2, 0.13],
				[0.72, 0.25, 0.17],
				[0.5, 0.25, 0.17],
				[0.42, 0.16, 0.12]
			],
			0,
			'hull',
			14
		);
		canopy(k, 0.86, 0.15, 5 * u, 5 * u, 2.2 * u);
		box('plating', 0, 0.56, 0.18, 0.3, 0.1, 0.05, 0.012);
		grille(0.16, 0.62, 0.17, 0.08, 0.1);
		// The spine, with a walkway and pipe runs on top.
		box('plating', 0, -0.1, 0, 0.13, 1.08, 0.14, 0.02);
		box('nozzles', 0, -0.1, 0.075, 0.07, 1.04, 0.012);
		ribs(k, 'trim', 0, [-0.6, 0.4], 0.085, 0.09, 0.008, 22, 0.012, true);
		link([0.05, 0.4, 0.09], [0.05, -0.6, 0.09], 0.008, 'trim');
		for (let i = 0; i < 3; i++) {
			const y = 0.22 - i * 0.3;
			const color = i === 1 ? 'crates' : 'otherCrates';
			box(color, 0.24, y, 0, 0.24, 0.27, 0.3, 0.02);
			box('plating', 0.24, y, 0, 0.25, 0.03, 0.31, 0, true);
			for (const off of [-0.11, 0.11]) box('nozzles', 0.24, y + off, 0, 0.255, 0.014, 0.315);
			box('plating', 0.366, y, 0, 0.012, 0.2, 0.22, 0.004, true);
			grille(0.24, y, 0.155, 0.16, 0.14);
			link([0.05, y + 0.14, 0.1], [0.36, y + 0.14, 0.1], 0.012, 'trim');
			link([0.05, y + 0.14, -0.1], [0.36, y + 0.14, -0.1], 0.012, 'trim');
			box('nozzles', 0.14, y, -0.155, 0.04, 0.2, 0.02);
		}
		hull(
			[
				[-0.5, 0.18, 0.13],
				[-0.58, 0.3, 0.2],
				[-0.8, 0.3, 0.2],
				[-0.87, 0.24, 0.15]
			],
			0,
			'plating',
			16
		);
		funnel(k, 0.14, -0.7, 0.19, 0.08, 0.1, 0.09);
		clutter(k, 17, [0.02, 0.2], [-0.8, -0.6], 0.2, 0.03, 8);
		clutter(k, 19, [0.02, 0.2], [-0.82, -0.56], -0.2, 0.035, 10, -1);
		clutter(k, 23, [0.02, 0.16], [0.5, 0.9], -0.15, 0.03, 8, -1);
		battery(0, 0.995, -0.03, 0.018);
		return finish(e, [[0.16, -0.87, 0, 0.1]], [], [0.37, -0.7, 0]);
	}
);

export const doorstop = design(
	'doorstop',
	'Doorstop',
	'harrow',
	2,
	'Spikes',
	'A wedge of armor with a seat in it. Stations buy them by the dozen to sit outside the door and discourage visitors.',
	(k, e, length) => {
		const { parts, hull, panel, box, grille, finish } = k;
		const u = 2 / length;
		hull(
			[
				[0.97, 0.06, 0.04],
				[0.8, 0.13, 0.08],
				[0.5, 0.22, 0.12],
				[0.1, 0.34, 0.17],
				[-0.3, 0.42, 0.2],
				[-0.62, 0.42, 0.2],
				[-0.84, 0.3, 0.15]
			],
			0,
			'hull',
			17
		);
		canopy(k, 0.36, 0.14, 5 * u, 6 * u, 2.4 * u);
		// Slabs bolted over the shoulders, and a strake down each flank.
		panel(
			'plating',
			[
				[0.2, 0.52],
				[0.5, -0.12],
				[0.54, -0.7],
				[0.3, -0.78]
			],
			-0.07,
			0.07,
			0.88
		);
		panel(
			'hull',
			[
				[0.27, 0.3],
				[0.47, -0.14],
				[0.5, -0.62],
				[0.33, -0.68]
			],
			0.07,
			0.095,
			0.9
		);
		panel(
			'crates',
			[
				[0.36, -0.2],
				[0.46, -0.2],
				[0.48, -0.3],
				[0.36, -0.3]
			],
			0.095,
			0.1
		);
		ribs(k, 'nozzles', 0.41, [-0.6, -0.36], 0.1, 0.13, 0.012, 6, 0.02, true);
		grille(0.14, -0.5, 0.2, 0.14, 0.2);
		box('plating', 0, -0.3, 0.2, 0.1, 0.5, 0.04, 0.012);
		parts.push(
			slab(
				'plating',
				[
					[-0.3, 0.15],
					[-0.68, 0.4],
					[-0.84, 0.4],
					[-0.8, 0.15]
				],
				0.3,
				0.035,
				{ ...MIRROR, lean: 0.3 }
			)
		);
		longGun(k, 0.36, 0.7, -0.01, 0.6, 0.026, 0.2);
		belly(k, [-0.7, 0.3], 0.3, -0.16, 0.07, 41);
		return finish(
			e,
			[
				[0, -0.84, 0, 0.14],
				[0.26, -0.84, 0, 0.08]
			],
			[],
			[0.55, -0.5, 0.03]
		);
	}
);

export const azimuth = design(
	'azimuth',
	'Azimuth',
	'meridian',
	3,
	'Bells',
	'The smallest ship in the Meridian catalog, and the first armed ship most pilots own. Parts for it are sold in every port.',
	(k, e, length) => {
		const { parts, shell, panel, box, grille, battery, finish } = k;
		const h = shell(
			[
				[0.985, 0.025, 0.02],
				[0.86, 0.06, 0.045, 0.04],
				[0.66, 0.1, 0.075, 0.06],
				[0.34, 0.15, 0.11, 0.085],
				[-0.1, 0.19, 0.125, 0.1],
				[-0.5, 0.2, 0.125, 0.1],
				[-0.74, 0.17, 0.11],
				[-0.85, 0.12, 0.08]
			],
			0,
			0,
			0.36
		);
		parts.push(
			...flightDeck(h, 0.52, length),
			h.hoop('faction', [0.6, 0.63], 0.006),
			...dressed(
				{
					front: [
						[0.15, 0.1, -0.02],
						[0.74, -0.52, -0.04]
					],
					back: [
						[0.15, -0.62, -0.02],
						[0.74, -0.76, -0.04]
					],
					thick: [0.05, 0.014]
				},
				{ marked: 0.13, seed: 11 }
			),
			...twinFins(0.13, -0.36, 0.1, 0.26)
		);
		// Wing root gloves with an intake each.
		panel(
			'hull',
			[
				[0.1, 0.34],
				[0.26, 0.02],
				[0.26, -0.5],
				[0.1, -0.5]
			],
			-0.05,
			0.04,
			0.86
		);
		box('nozzles', 0.2, 0.04, -0.005, 0.1, 0.03, 0.07);
		grille(0.19, -0.3, 0.045, 0.09, 0.16);
		box('plating', 0, -0.4, 0.125, 0.12, 0.5, 0.03, 0.012);
		ribs(k, 'trim', 0, [-0.62, -0.2], 0.143, 0.1, 0.01, 6, 0.016, true);
		// A store under each wing.
		box('plating', 0.42, -0.34, -0.06, 0.02, 0.2, 0.04);
		box('trim', 0.42, -0.32, -0.1, 0.05, 0.36, 0.05, 0.02);
		box('crates', 0.42, -0.2, -0.1, 0.054, 0.03, 0.054);
		clutter(k, 7, [0.02, 0.16], [-0.7, 0.4], -0.1, 0.03, 14, -1);
		battery(0.34, -0.06, -0.01, 0.02);
		battery(0.06, 0.86, -0.04, 0.012);
		return finish(e, [[0.09, -0.85, 0, 0.085]], [], [0.74, -0.64, -0.03]);
	}
);

export const zenith = design(
	'zenith',
	'Zenith',
	'meridian',
	3,
	'Bells',
	'An interceptor that is mostly intake and drive. It reaches a contact before anything else in the catalog, and has to turn wide once it gets there.',
	(k, e, length) => {
		const { parts, shell, panel, box, pod, grille, battery, finish } = k;
		const h = shell(
			[
				[0.99, 0.015, 0.015],
				[0.88, 0.04, 0.035],
				[0.7, 0.07, 0.055, 0.05],
				[0.4, 0.1, 0.085, 0.07],
				[0, 0.12, 0.1, 0.08],
				[-0.5, 0.12, 0.1, 0.08],
				[-0.74, 0.1, 0.085],
				[-0.84, 0.07, 0.06]
			],
			0,
			0,
			0.4
		);
		pod(0.25, -0.86, 0, 0.1, 0.8);
		// The intake lips, raked back from the inboard edge.
		panel(
			'plating',
			[
				[0.12, 0.2],
				[0.36, -0.04],
				[0.36, -0.1],
				[0.12, -0.02]
			],
			-0.1,
			0.1
		);
		panel(
			'hull',
			[
				[0.1, 0.1],
				[0.16, 0.1],
				[0.16, -0.7],
				[0.1, -0.7]
			],
			-0.06,
			0.06
		);
		parts.push(
			...flightDeck(h, 0.5, length),
			h.hoop('faction', [0.58, 0.6], 0.005),
			...dressed(
				{
					front: [
						[0.34, -0.2, 0],
						[0.68, -0.62, 0]
					],
					back: [
						[0.34, -0.76, 0],
						[0.68, -0.86, 0]
					],
					thick: [0.04, 0.012]
				},
				{ marked: 0.16, seed: 23 }
			),
			...dressed(
				{
					front: [
						[0.07, 0.66, 0],
						[0.27, 0.5, 0]
					],
					back: [
						[0.07, 0.46, 0],
						[0.27, 0.43, 0]
					],
					thick: [0.02, 0.008]
				},
				{ marked: 0, flap: null, seed: 5 }
			),
			...twinFins(0.25, -0.4, 0.1, 0.22)
		);
		box('plating', 0, -0.3, 0.1, 0.1, 0.7, 0.03, 0.01);
		ribs(k, 'trim', 0, [-0.6, 0], 0.118, 0.08, 0.008, 9, 0.014, true);
		grille(0.25, -0.62, 0.105, 0.1, 0.14);
		box('plating', 0.5, -0.56, -0.04, 0.016, 0.16, 0.04);
		box('trim', 0.5, -0.54, -0.075, 0.04, 0.34, 0.04, 0.015);
		clutter(k, 13, [0.02, 0.1], [-0.7, 0.5], -0.08, 0.024, 14, -1);
		clutter(k, 15, [0.18, 0.32], [-0.8, -0.1], -0.1, 0.024, 10, -1);
		battery(0.06, 0.82, -0.03, 0.012);
		battery(0.46, -0.3, 0, 0.014);
		return finish(e, [[0.25, -0.86, 0, 0.08]], [], [0.68, -0.74, 0]);
	}
);

export const picket = design(
	'picket',
	'Picket',
	'corran',
	3,
	'Slots',
	'A carrier fighter with wings that fold to fit a launch rack. It has no jump drive and nowhere to sleep, so it never strays far from its deck.',
	(k, e, length) => {
		const { parts, shell, panel, box, link, grille, battery, finish } = k;
		const h = shell(
			[
				[0.97, 0.04, 0.035],
				[0.84, 0.1, 0.07, 0.07],
				[0.62, 0.16, 0.1, 0.1],
				[0.2, 0.2, 0.13, 0.12],
				[-0.45, 0.2, 0.13, 0.12],
				[-0.7, 0.18, 0.12],
				[-0.83, 0.14, 0.1]
			],
			0,
			0,
			0.3
		);
		panel(
			'hull',
			[
				[0.18, 0.14],
				[0.42, -0.08],
				[0.42, -0.62],
				[0.18, -0.62]
			],
			-0.035,
			0.025
		);
		panel(
			'plating',
			[
				[0.2, 0.06],
				[0.4, -0.12],
				[0.4, -0.2],
				[0.2, -0.04]
			],
			0.025,
			0.032
		);
		// The fold: a hinge line with a jack at each end.
		box('plating', 0.42, -0.35, 0, 0.05, 0.58, 0.07, 0.015);
		ribs(k, 'trim', 0.42, [-0.62, -0.08], 0, 0.058, 0.078, 7, 0.02, true);
		for (const y of [-0.12, -0.58]) link([0.34, y, 0.03], [0.5, y, 0.1], 0.012, 'trim');
		parts.push(
			...flightDeck(h, 0.62, length),
			h.hoop('faction', [0.7, 0.73], 0.006),
			...dressed(
				{
					front: [
						[0.42, -0.08, 0],
						[0.66, -0.3, 0.22]
					],
					back: [
						[0.42, -0.62, 0],
						[0.66, -0.68, 0.22]
					],
					thick: [0.03, 0.012]
				},
				{ marked: 0.2, seed: 41 }
			),
			...tailFin(0.3, { rear: -0.8, front: -0.35, z: 0.12, sweep: 0.1, thick: 0.02, seed: 7 })
		);
		grille(0.12, -0.5, 0.13, 0.08, 0.2);
		box('plating', 0.3, -0.36, 0.03, 0.12, 0.3, 0.02, 0.006);
		// The catch for the launch rack, and a hook astern.
		box('plating', 0, 0.2, -0.13, 0.12, 0.5, 0.04, 0.012);
		box('crates', 0, 0.4, -0.155, 0.06, 0.08, 0.03);
		parts.push(beam('trim', [0, -0.6, -0.12], [0, -0.86, -0.2], 0.014));
		clutter(k, 29, [0.02, 0.16], [-0.7, -0.1], -0.12, 0.03, 12, -1);
		clutter(k, 31, [0.2, 0.4], [-0.58, -0.1], -0.035, 0.025, 8, -1);
		battery(0.42, 0.04, 0, 0.022);
		return finish(e, [[0, -0.83, 0, 0.12]], [], [0.66, -0.5, 0.22]);
	}
);

export const sledge = design(
	'sledge',
	'Sledge',
	'harrow',
	3,
	'Spikes',
	'A bomber built around two launch tubes as long as itself. It is slow for its size and does not much mind being shot at.',
	(k, e, length) => {
		const { parts, hull, panel, box, pod, link, grille, battery, station, finish } = k;
		const u = 2 / length;
		hull(
			[
				[0.96, 0.08, 0.05],
				[0.84, 0.16, 0.09],
				[0.6, 0.25, 0.13],
				[0.3, 0.3, 0.15],
				[0.24, 0.34, 0.17],
				[-0.56, 0.34, 0.17],
				[-0.72, 0.3, 0.15],
				[-0.84, 0.24, 0.12]
			],
			0,
			'hull',
			20
		);
		canopy(k, 0.72, 0.105, 5 * u, 6 * u, 2.3 * u);
		// The tubes, each in a cradle of frames with a loading hatch on top.
		pod(0.48, -0.62, -0.02, 0.09, 1.16, 'plating');
		for (const y of [0.3, 0.02, -0.26, -0.5]) {
			link([0.3, y, 0.02], [0.48, y - 0.04, 0], 0.035, 'hull');
			box('nozzles', 0.48, y - 0.04, -0.02, 0.2, 0.04, 0.2, 0.01);
		}
		box('nozzles', 0.48, 0.5, -0.02, 0.196, 0.03, 0.196);
		box('crates', 0.48, 0.44, -0.02, 0.2, 0.012, 0.2);
		box('hull', 0.48, -0.1, 0.075, 0.1, 0.3, 0.02, 0.006);
		panel(
			'plating',
			[
				[0.08, 0.56],
				[0.26, 0.28],
				[0.3, -0.5],
				[0.08, -0.6]
			],
			0.15,
			0.19,
			0.9
		);
		panel(
			'hull',
			[
				[0.1, 0.2],
				[0.24, 0.1],
				[0.26, -0.44],
				[0.1, -0.5]
			],
			0.19,
			0.205,
			0.94
		);
		grille(0.17, -0.3, 0.212, 0.1, 0.2);
		funnel(k, 0.12, -0.62, 0.17, 0.09, 0.1, 0.07);
		parts.push(
			slab(
				'plating',
				[
					[-0.4, 0.14],
					[-0.72, 0.36],
					[-0.86, 0.36],
					[-0.8, 0.14]
				],
				0.22,
				0.03,
				{ ...MIRROR, lean: 0.2 }
			)
		);
		belly(k, [-0.72, 0.56], 0.26, -0.14, 0.06, 53);
		battery(0.48, 0.58, -0.02, 0.03);
		station(0, -0.14, 0.215, 0.055);
		return finish(
			e,
			[
				[0.15, -0.84, 0, 0.1],
				[0.48, -0.62, -0.02, 0.06]
			],
			[],
			[0.58, -0.3, 0]
		);
	}
);

export const bailiff = design(
	'bailiff',
	'Bailiff',
	'corran',
	3,
	'Slots',
	'A patrol cutter for customs stops and traffic duty. It can outrun most freighters and outgun most of what it cannot outrun.',
	(k, e, length) => {
		const { parts, shell, panel, box, pod, link, grille, battery, station, finish } = k;
		const h = shell(
			[
				[0.985, 0.03, 0.03, 0.045],
				[0.9, 0.07, 0.055, 0.075],
				[0.74, 0.11, 0.08, 0.1],
				[0.42, 0.15, 0.105, 0.12],
				[0, 0.17, 0.115, 0.12],
				[-0.5, 0.17, 0.115, 0.12],
				[-0.74, 0.15, 0.1],
				[-0.85, 0.11, 0.075]
			],
			0,
			0,
			0.3
		);
		parts.push(
			...flightDeck(h, 0.6, length),
			...h.windows(12, [-0.5, 0.3], [20, 27], MIRROR),
			h.hoop('faction', [0.7, 0.74], 0.006),
			...island(-0.02, 0.105, [0.16, 0.2, 0.09]),
			mast([0, -0.06, 0.195], 0.2),
			mast([0.05, 0.02, 0.195], 0.1, MIRROR),
			...tailFin(0.22, { rear: -0.82, front: -0.5, z: 0.1, sweep: 0.08, thick: 0.018, seed: 17 })
		);
		// Side decks for the boarding party, with a boat slung under each.
		panel(
			'hull',
			[
				[0.12, 0.26],
				[0.34, 0.04],
				[0.36, -0.44],
				[0.12, -0.54]
			],
			-0.05,
			0.03,
			0.9
		);
		panel(
			'plating',
			[
				[0.15, 0.16],
				[0.32, 0.01],
				[0.33, -0.4],
				[0.15, -0.46]
			],
			0.03,
			0.036
		);
		portholes(k, 0.352, [-0.4, 0.02], -0.01, 9, 0.016);
		ribs(k, 'trim', 0.24, [-0.4, 0.04], 0.04, 0.16, 0.006, 9, 0.008, true);
		box('trim', 0.3, -0.2, -0.085, 0.07, 0.24, 0.05, 0.02);
		box('crates', 0.3, -0.12, -0.085, 0.074, 0.02, 0.054);
		pod(0.31, -0.85, 0.02, 0.085, 0.5, 'hull');
		link([0.16, -0.56, 0], [0.31, -0.62, 0.02], 0.035, 'hull');
		grille(0.09, -0.56, 0.12, 0.07, 0.14);
		box('plating', 0, -0.34, 0.118, 0.14, 0.2, 0.03, 0.01);
		// A searchlight on the bow.
		box('plating', 0, 0.78, 0.075, 0.04, 0.04, 0.03, 0.008);
		parts.push(lit(0, 0.802, 0.078, 0.026, 0.006, 0.02));
		belly(k, [-0.66, 0.5], 0.13, -0.105, 0.045, 61);
		battery(0.06, 0.92, -0.03, 0.014);
		station(0.25, -0.12, 0.05, 0.04);
		station(0, -0.34, 0.145, 0.04);
		return finish(
			e,
			[
				[0.31, -0.85, 0.02, 0.065],
				[0, -0.85, 0, 0.07]
			],
			[[0.13, 0.66, -0.03, 0.018]],
			[0.37, -0.3, 0]
		);
	}
);

export const transit = design(
	'transit',
	'Transit',
	'meridian',
	4,
	'Bells',
	'The middle of the Meridian catalog and its best seller. It hauls a fair load, holds its own in a fight and does neither well enough to annoy a specialist.',
	(k, e, length) => {
		const { parts, shell, panel, box, pod, grille, battery, station, finish } = k;
		const h = shell(
			[
				[0.98, 0.05, 0.03, 0.04],
				[0.9, 0.12, 0.06, 0.06],
				[0.76, 0.2, 0.095, 0.085],
				[0.5, 0.28, 0.13, 0.11],
				[0.1, 0.33, 0.15, 0.125],
				[-0.4, 0.34, 0.15, 0.125],
				[-0.7, 0.3, 0.135, 0.11],
				[-0.85, 0.22, 0.095]
			],
			0,
			0,
			0.32
		);
		parts.push(
			...flightDeck(h, 0.76, length),
			...h.windows(9, [0.04, 0.5], [28, 36], MIRROR),
			h.plate('plating', [-0.52, -0.1], [4, 24], 0.006, MIRROR),
			h.plate('hull', [-0.5, -0.12], [6, 22], 0.009, MIRROR),
			h.hoop('faction', [0.56, 0.59], 0.006),
			...dressed(
				{
					front: [
						[0.3, -0.08, 0],
						[0.7, -0.5, 0]
					],
					back: [
						[0.3, -0.72, 0],
						[0.7, -0.8, 0]
					],
					thick: [0.05, 0.015]
				},
				{ marked: 0.14, seed: 57 }
			),
			...twinFins(0.2, -0.35, 0.13, 0.24)
		);
		// The hold's roof hatch, and the plant behind it.
		box('plating', 0, 0.04, 0.15, 0.3, 0.44, 0.03, 0.012);
		for (const y of [0.15, -0.07]) {
			box('hull', 0, y, 0.166, 0.26, 0.19, 0.012, 0.004);
			box('nozzles', 0.1, y, 0.174, 0.01, 0.16, 0.006, 0, true);
		}
		box('plating', 0, -0.46, 0.15, 0.22, 0.4, 0.05, 0.015);
		ribs(k, 'trim', 0, [-0.64, -0.28], 0.178, 0.2, 0.01, 8, 0.016, true);
		grille(0.2, -0.46, 0.145, 0.1, 0.16);
		pod(0.2, -0.85, 0, 0.085, 0.3);
		panel(
			'plating',
			[
				[0.32, -0.16],
				[0.6, -0.45],
				[0.6, -0.52],
				[0.32, -0.26]
			],
			0.02,
			0.03
		);
		box('plating', 0.5, -0.5, -0.045, 0.018, 0.2, 0.04);
		box('trim', 0.5, -0.48, -0.085, 0.045, 0.36, 0.045, 0.018);
		box('crates', 0.5, -0.36, -0.085, 0.05, 0.025, 0.05);
		belly(k, [-0.7, 0.6], 0.25, -0.105, 0.05, 71);
		battery(0.12, 0.9, -0.03, 0.014);
		station(0, 0.3, 0.155, 0.036);
		station(0, -0.46, 0.2, 0.036);
		return finish(
			e,
			[
				[0.2, -0.85, 0, 0.08],
				[0, -0.85, 0, 0.07]
			],
			[[0.2, 0.74, -0.03, 0.018]],
			[0.7, -0.65, 0]
		);
	}
);

export const sextant = design(
	'sextant',
	'Sextant',
	'meridian',
	4,
	'Bells',
	'The top of the Meridian catalog: the same hull lines as its smaller ships, with a gun boom along each side of the bow. Militias and bounty hunters buy most of them.',
	(k, e, length) => {
		const { parts, shell, hull, panel, box, pod, link, grille, battery, station, finish } = k;
		const h = shell(
			[
				[0.985, 0.035, 0.03, 0.035],
				[0.9, 0.08, 0.055, 0.055],
				[0.74, 0.13, 0.085, 0.08],
				[0.4, 0.19, 0.12, 0.105],
				[0, 0.24, 0.14, 0.12],
				[-0.45, 0.25, 0.14, 0.12],
				[-0.72, 0.23, 0.13, 0.11],
				[-0.86, 0.17, 0.095]
			],
			0,
			0,
			0.3
		);
		// The booms: armored, with a magazine at the root of each.
		hull(
			[
				[0.72, 0.025, 0.025, -0.03],
				[0.62, 0.05, 0.045, -0.03],
				[0.2, 0.06, 0.05, -0.03],
				[0.14, 0.075, 0.062, -0.03],
				[-0.14, 0.075, 0.062, -0.03],
				[-0.24, 0.045, 0.04, -0.03]
			],
			0.31,
			'plating',
			14
		);
		for (const y of [0.4, 0.14, -0.1])
			link([0.17, y - 0.04, -0.02], [0.31, y, -0.03], 0.028, 'hull');
		box('crates', 0.31, 0.2, -0.03, 0.125, 0.014, 0.105);
		parts.push(
			...flightDeck(h, 0.68, length),
			...h.windows(14, [-0.4, 0.44], [24, 31], MIRROR),
			h.hoop('faction', [0.5, 0.53], 0.006),
			...dressed(
				{
					front: [
						[0.24, -0.25, 0],
						[0.64, -0.55, 0]
					],
					back: [
						[0.24, -0.74, 0],
						[0.64, -0.82, 0]
					],
					thick: [0.05, 0.015]
				},
				{ marked: 0.14, seed: 77 }
			),
			...twinFins(0.17, -0.4, 0.125, 0.22)
		);
		panel(
			'plating',
			[
				[0.26, -0.32],
				[0.56, -0.55],
				[0.56, -0.62],
				[0.26, -0.42]
			],
			0.02,
			0.03
		);
		box('plating', 0, -0.36, 0.14, 0.18, 0.44, 0.05, 0.015);
		box('hull', 0, -0.3, 0.17, 0.13, 0.2, 0.03, 0.01);
		ribs(k, 'trim', 0, [-0.56, -0.42], 0.168, 0.16, 0.01, 4, 0.016, true);
		grille(0.16, -0.5, 0.135, 0.09, 0.16);
		portholes(k, 0.092, [-0.38, -0.22], 0.172, 5, 0.014);
		pod(0.17, -0.86, 0, 0.08, 0.3);
		belly(k, [-0.72, 0.56], 0.18, -0.1, 0.045, 83);
		battery(0.31, 0.8, -0.03, 0.016);
		battery(0.07, 0.94, -0.03, 0.012);
		station(0, 0.22, 0.14, 0.036);
		station(0, -0.3, 0.2, 0.036);
		return finish(
			e,
			[
				[0.17, -0.86, 0, 0.075],
				[0, -0.86, 0, 0.06]
			],
			[
				[0.13, 0.66, -0.03, 0.016],
				[0.33, -0.5, 0, 0.013, true]
			],
			[0.64, -0.68, 0]
		);
	}
);

export const chandler = design(
	'chandler',
	'Chandler',
	'hallam',
	4,
	'Slots',
	'A merchantman with a gun tub on each corner. It sells to captains whose routes are profitable because nobody else will fly them.',
	(k, e) => {
		const { parts, hull, panel, box, link, grille, battery, station, finish } = k;
		hull(
			[
				[0.96, 0.1, 0.07],
				[0.88, 0.2, 0.13],
				[0.76, 0.26, 0.17],
				[0.7, 0.28, 0.18],
				[-0.44, 0.28, 0.18],
				[-0.5, 0.3, 0.2],
				[-0.76, 0.3, 0.2],
				[-0.86, 0.22, 0.14]
			],
			0,
			'hull',
			24
		);
		// Four holds under hatch covers, with a rail down each side and a derrick over the second.
		for (let i = 0; i < 4; i++) {
			const y = 0.54 - i * 0.25;
			const color = i % 2 ? 'crates' : 'otherCrates';
			box('plating', 0, y, 0.185, 0.34, 0.22, 0.02, 0.006);
			box(color, 0, y, 0.2, 0.3, 0.19, 0.022, 0.008);
			ribs(k, 'nozzles', 0, [y - 0.08, y + 0.08], 0.213, 0.3, 0.006, 5, 0.008, true);
			box('trim', 0.08, y, 0.216, 0.02, 0.17, 0.006, 0, true);
			grille(0.22, y, 0.19, 0.06, 0.12);
		}
		link([0.175, 0.66, 0.2], [0.175, -0.34, 0.2], 0.008, 'trim');
		box('plating', 0, 0.74, 0.185, 0.2, 0.1, 0.04, 0.01);
		parts.push(
			...island(-0.62, 0.2, [0.4, 0.24, 0.16]),
			mast([0, -0.68, 0.36], 0.18),
			mast([0.12, -0.6, 0.36], 0.08, MIRROR),
			mast([0, 0.415, 0.2], 0.2),
			beam('trim', [0, 0.415, 0.4], [0, 0.62, 0.28], 0.008, 0.005)
		);
		funnel(k, 0.1, -0.8, 0.2, 0.08, 0.07, 0.12);
		// Gun tubs on sponsons, braced from below.
		for (const y of [0.58, -0.3]) {
			box('plating', 0.31, y, 0.06, 0.14, 0.18, 0.16, 0.025);
			box('hull', 0.31, y, 0.135, 0.16, 0.2, 0.02, 0.006);
			link([0.26, y, -0.14], [0.36, y, -0.02], 0.016, 'trim');
			ribs(k, 'nozzles', 0.383, [y - 0.07, y + 0.07], 0.06, 0.006, 0.12, 5, 0.012, true);
			station(0.32, y, 0.172, 0.045);
		}
		panel(
			'plating',
			[
				[0.27, 0.46],
				[0.31, 0.46],
				[0.31, -0.18],
				[0.27, -0.18]
			],
			-0.06,
			0.1
		);
		portholes(k, 0.312, [-0.14, 0.42], 0.06, 14, 0.012);
		portholes(k, 0.312, [-0.14, 0.42], 0.01, 14, 0.012);
		belly(k, [-0.74, 0.7], 0.24, -0.16, 0.06, 97);
		battery(0.09, 0.98, 0, 0.016);
		return finish(
			e,
			[[0.13, -0.86, 0, 0.09]],
			[
				[0.16, 0.84, -0.04, 0.018],
				[0.31, -0.55, 0, 0.014, true]
			],
			[0.32, -0.7, 0.05]
		);
	}
);

export const warden = design(
	'warden',
	'Warden',
	'corran',
	4,
	'Slots',
	'A frigate: the smallest ship a navy will send somewhere alone. It escorts convoys, shows the flag and holds a system until something bigger arrives.',
	(k, e) => {
		const { parts, shell, panel, box, pod, link, grille, battery, station, finish } = k;
		const h = shell(
			[
				[0.99, 0.025, 0.025, 0.035],
				[0.92, 0.055, 0.045, 0.06],
				[0.78, 0.09, 0.07, 0.085],
				[0.5, 0.13, 0.095, 0.105],
				[0.1, 0.16, 0.11, 0.115],
				[-0.4, 0.17, 0.115, 0.115],
				[-0.7, 0.16, 0.105],
				[-0.86, 0.11, 0.075]
			],
			0,
			0,
			0.28
		);
		parts.push(
			...h.windows(26, [-0.6, 0.66], [22, 26], MIRROR),
			...h.windows(18, [-0.4, 0.56], [9, 13], MIRROR),
			...island(-0.1, 0.11, [0.17, 0.26, 0.12]),
			...island(0.2, 0.105, [0.1, 0.12, 0.06]),
			mast([0, -0.16, 0.235], 0.18),
			mast([0.045, -0.04, 0.235], 0.09, MIRROR),
			h.hoop('faction', [0.74, 0.77], 0.006),
			h.hoop('plating', [0.6, 0.62], 0.005)
		);
		// The armor belt, and a weather deck over it for the secondary guns.
		panel(
			'plating',
			[
				[0.09, 0.6],
				[0.25, 0.32],
				[0.27, -0.52],
				[0.09, -0.64]
			],
			-0.06,
			0.02,
			0.92
		);
		panel(
			'hull',
			[
				[0.12, 0.48],
				[0.235, 0.29],
				[0.25, -0.48],
				[0.12, -0.56]
			],
			0.02,
			0.03
		);
		portholes(k, 0.262, [-0.48, 0.28], -0.01, 22, 0.01);
		ribs(k, 'trim', 0.19, [-0.46, 0.26], 0.032, 0.1, 0.004, 16, 0.006, true);
		ribs(k, 'nozzles', 0.266, [-0.5, 0.3], -0.035, 0.008, 0.04, 12, 0.03, true);
		pod(0.32, -0.86, 0, 0.08, 0.48, 'hull');
		for (const y of [-0.46, -0.62]) link([0.16, y + 0.03, 0], [0.32, y, 0], 0.032, 'hull');
		funnel(k, 0, -0.42, 0.115, 0.09, 0.12, 0.09);
		grille(0.07, -0.62, 0.11, 0.07, 0.12);
		box('plating', 0, 0.42, 0.1, 0.1, 0.12, 0.03, 0.01);
		box('plating', 0, -0.58, 0.108, 0.1, 0.1, 0.03, 0.01);
		clutter(k, 101, [0.02, 0.1], [-0.3, 0.12], 0.115, 0.018, 12);
		belly(k, [-0.7, 0.6], 0.12, -0.1, 0.045, 103);
		battery(0.04, 0.97, -0.03, 0.011);
		battery(0.11, 0.78, -0.04, 0.012);
		station(0, 0.42, 0.128, 0.03);
		station(0, -0.58, 0.136, 0.03);
		station(0.185, 0.06, 0.044, 0.026);
		return finish(
			e,
			[
				[0.32, -0.86, 0, 0.06],
				[0, -0.86, 0, 0.07]
			],
			[
				[0.11, 0.8, -0.04, 0.014],
				[0.28, 0.1, -0.02, 0.011, true],
				[0.4, -0.6, 0, 0.011, true]
			],
			[0.4, -0.5, 0]
		);
	}
);

export const drover = design(
	'drover',
	'Drover',
	'vey',
	5,
	'Drums',
	'A fast freighter with twelve sealed canisters slung along its sides. It carries half a bulk load and arrives a week sooner.',
	(k, e, length) => {
		const { parts, shell, hull, box, pod, link, grille, battery, station, finish } = k;
		const h = shell(
			[
				[0.992, 0.02, 0.02, 0.03],
				[0.94, 0.05, 0.045, 0.055],
				[0.84, 0.085, 0.07, 0.08],
				[0.6, 0.11, 0.09, 0.095],
				[0.1, 0.12, 0.095, 0.1],
				[-0.42, 0.13, 0.1, 0.1],
				[-0.66, 0.16, 0.12],
				[-0.86, 0.12, 0.09]
			],
			0,
			0,
			0.36
		);
		parts.push(
			...flightDeck(h, 0.93, length),
			...h.windows(34, [-0.3, 0.84], [24, 28], MIRROR),
			...h.windows(20, [0.2, 0.8], [10, 14], MIRROR),
			h.hoop('accent', [0.66, 0.68], 0.005),
			...dressed(
				{
					front: [
						[0.14, -0.45, 0.02],
						[0.62, -0.7, 0.02]
					],
					back: [
						[0.14, -0.8, 0.02],
						[0.62, -0.88, 0.02]
					],
					thick: [0.04, 0.012]
				},
				{ marked: 0.12, seed: 91 }
			),
			...tailFin(0.25, { rear: -0.84, front: -0.5, z: 0.11, sweep: 0.1, thick: 0.016, seed: 29 })
		);
		// A rail down each side, with six canisters clamped to it.
		box('plating', 0.15, 0, -0.02, 0.06, 1.06, 0.05, 0.012);
		link([0.2, 0.52, 0.03], [0.2, -0.5, 0.03], 0.01, 'trim');
		for (let i = 0; i < 6; i++) {
			const y = 0.42 - i * 0.17;
			hull(
				[
					[y + 0.075, 0.05, 0.06, -0.02],
					[y + 0.06, 0.07, 0.08, -0.02],
					[y - 0.06, 0.07, 0.08, -0.02],
					[y - 0.075, 0.05, 0.06, -0.02]
				],
				0.24,
				i % 3 ? 'trim' : 'crates',
				8
			);
			box('nozzles', 0.24, y, -0.02, 0.146, 0.016, 0.166, 0, true);
			box('plating', 0.24, y, 0.062, 0.06, 0.08, 0.008, 0, true);
			link([0.1, y, 0], [0.2, y, -0.02], 0.014, 'trim');
			link([0.1, y, -0.05], [0.2, y, -0.06], 0.01, 'plating');
		}
		pod(0.37, -0.86, 0.02, 0.07, 0.42);
		grille(0.07, -0.6, 0.12, 0.07, 0.12);
		box('plating', 0, -0.2, 0.1, 0.1, 0.6, 0.025, 0.01);
		ribs(k, 'trim', 0, [-0.48, 0.08], 0.115, 0.08, 0.006, 14, 0.008, true);
		belly(k, [-0.7, 0.62], 0.1, -0.09, 0.04, 109);
		battery(0, 0.997, -0.05, 0.01);
		station(0, 0.34, 0.11, 0.026);
		station(0, -0.2, 0.125, 0.026);
		station(0.24, -0.43, 0.075, 0.026);
		return finish(
			e,
			[
				[0.37, -0.86, 0.02, 0.055],
				[0, -0.86, 0, 0.075]
			],
			[
				[0.09, 0.84, -0.03, 0.012],
				[0.32, -0.2, -0.02, 0.011, true]
			],
			[0.62, -0.8, 0.02]
		);
	}
);

export const mortar = design(
	'mortar',
	'Mortar',
	'harrow',
	5,
	'Spikes',
	'Six long guns in two stepped galleries, and enough armor to stay in front of a station until they have finished with it.',
	(k, e) => {
		const { parts, hull, panel, box, pod, link, grille, station, finish } = k;
		hull(
			[
				[0.94, 0.1, 0.06],
				[0.88, 0.17, 0.095],
				[0.74, 0.25, 0.14],
				[0.5, 0.29, 0.165],
				[0.44, 0.32, 0.185],
				[0.08, 0.33, 0.19],
				[0.02, 0.36, 0.21],
				[-0.5, 0.37, 0.21],
				[-0.56, 0.34, 0.19],
				[-0.76, 0.32, 0.18],
				[-0.86, 0.25, 0.14]
			],
			0,
			'hull',
			24
		);
		// Three layers of plate over the bow, each set back from the one below.
		for (const [i, inset] of [0, 0.03, 0.06].entries()) {
			panel(
				i === 1 ? 'hull' : 'plating',
				[
					[0.04, 0.9 - inset * 2],
					[0.24 - inset, 0.7 - inset],
					[0.29 - inset, 0.14 + inset],
					[0.04, 0.2 + inset]
				],
				0.1 + i * 0.03,
				0.2 + i * 0.016,
				0.9
			);
		}
		ribs(k, 'nozzles', 0.12, [0.3, 0.6], 0.236, 0.12, 0.008, 8, 0.012, true);
		panel(
			'crates',
			[
				[0.06, 0.7],
				[0.14, 0.64],
				[0.14, 0.61],
				[0.06, 0.67]
			],
			0.232,
			0.237
		);
		// The gun decks: a sponson each side with a gallery of windows along its edge.
		panel(
			'hull',
			[
				[0.27, 0.56],
				[0.62, 0.14],
				[0.62, -0.42],
				[0.27, -0.62]
			],
			-0.11,
			0.02,
			0.9
		);
		panel(
			'plating',
			[
				[0.3, 0.44],
				[0.58, 0.1],
				[0.58, -0.38],
				[0.3, -0.52]
			],
			0.02,
			0.032
		);
		portholes(k, 0.612, [-0.38, 0.1], -0.02, 18, 0.011);
		portholes(k, 0.612, [-0.38, 0.1], -0.06, 18, 0.011);
		ribs(k, 'nozzles', 0.45, [-0.44, -0.04], 0.036, 0.22, 0.008, 12, 0.012, true);
		for (const [x, y, z] of [
			[0.37, 0.82, 0.075],
			[0.455, 0.62, 0.07],
			[0.54, 0.42, 0.065]
		])
			longGun(k, x, y, z, 0.6, 0.021, x - 0.07);
		// Magazines behind the guns, and the hoists that feed them.
		for (const y of [-0.12, -0.3]) {
			box('plating', 0.44, y, 0.06, 0.2, 0.14, 0.06, 0.012);
			box('crates', 0.44, y, 0.094, 0.12, 0.08, 0.008);
			link([0.3, y, 0.1], [0.4, y, 0.08], 0.012, 'trim');
		}
		parts.push(
			...island(-0.3, 0.21, [0.22, 0.26, 0.13]),
			...island(0.14, 0.19, [0.12, 0.12, 0.06]),
			mast([0, -0.36, 0.34], 0.15),
			mast([0.06, -0.24, 0.34], 0.08, MIRROR)
		);
		for (const y of [-0.56, -0.68]) funnel(k, 0.13, y, 0.19, 0.085, 0.085, 0.1);
		grille(0.26, -0.62, 0.185, 0.08, 0.16);
		clutter(k, 113, [0.02, 0.3], [-0.5, -0.06], 0.21, 0.022, 22);
		clutter(k, 117, [0.02, 0.2], [-0.84, -0.74], 0.17, 0.022, 8);
		// Skirts hung along the flanks.
		for (const y of [0.3, 0.02, -0.26, -0.54])
			parts.push(
				slab(
					y === 0.02 ? 'hull' : 'plating',
					[
						[y + 0.12, -0.17],
						[y + 0.12, 0],
						[y - 0.12, 0],
						[y - 0.12, -0.17]
					],
					0.635,
					0.014,
					MIRROR
				)
			);
		pod(0.42, -0.86, -0.03, 0.085, 0.36, 'plating');
		link([0.3, -0.7, -0.03], [0.42, -0.7, -0.03], 0.04, 'hull');
		belly(k, [-0.78, 0.74], 0.3, -0.17, 0.075, 127);
		// Recoil spades under the sponsons, and a magazine hatch on each.
		for (const y of [0.2, -0.3]) {
			box('plating', 0.46, y, -0.135, 0.22, 0.2, 0.05, 0.012);
			box('nozzles', 0.46, y, -0.165, 0.16, 0.14, 0.014);
			ribs(k, 'trim', 0.46, [y - 0.08, y + 0.08], -0.165, 0.2, 0.016, 5, 0.008, true);
		}
		clutter(k, 131, [0.3, 0.58], [-0.5, 0.36], -0.11, 0.022, 18, -1);
		station(0, 0.5, 0.25, 0.036);
		station(0.17, -0.06, 0.218, 0.032);
		station(0, -0.8, 0.165, 0.032);
		return finish(
			e,
			[
				[0.42, -0.86, -0.03, 0.06],
				[0.13, -0.86, 0, 0.09]
			],
			[
				[0.19, 0.88, -0.05, 0.016],
				[0.63, -0.1, -0.05, 0.013, true],
				[0.5, -0.7, -0.03, 0.013, true]
			],
			[0.63, -0.3, 0]
		);
	}
);

export const caravan = design(
	'caravan',
	'Caravan',
	'hallam',
	5,
	'Slots',
	'A freighter with a flight deck on its roof and room below for a dozen fighters. Convoys club together to hire one rather than pay for an escort each.',
	(k, e) => {
		const { parts, hull, panel, box, link, grille, battery, station, finish } = k;
		hull(
			[
				[0.97, 0.07, 0.05],
				[0.92, 0.14, 0.09],
				[0.82, 0.2, 0.125],
				[0.6, 0.24, 0.14],
				[-0.56, 0.24, 0.14],
				[-0.62, 0.26, 0.16],
				[-0.8, 0.25, 0.15],
				[-0.87, 0.19, 0.11]
			],
			0,
			'hull',
			24
		);
		// The flight deck: a landing strip with lights, lifts and a safety rail.
		box('plating', 0, 0.02, 0.148, 0.42, 1.32, 0.03, 0.01);
		box('nozzles', 0, 0.02, 0.165, 0.11, 1.26, 0.004);
		for (let i = 0; i < 10; i++) parts.push(lit(0, 0.6 - i * 0.13, 0.168, 0.01, 0.05, 0.003));
		for (let i = 0; i < 16; i++) parts.push(lit(0.06, 0.62 - i * 0.08, 0.168, 0.006, 0.012, 0.003));
		for (const y of [0.4, -0.1]) {
			box('hull', 0.13, y, 0.166, 0.1, 0.14, 0.004);
			box('crates', 0.13, y + 0.074, 0.167, 0.1, 0.008, 0.004, 0, true);
			box('crates', 0.13, y - 0.074, 0.167, 0.1, 0.008, 0.004, 0, true);
		}
		link([0.205, 0.66, 0.172], [0.205, -0.62, 0.172], 0.004, 'trim');
		ribs(k, 'trim', 0.205, [-0.62, 0.66], 0.168, 0.006, 0.012, 32, 0.004, true);
		// Hangar mouths along both sides, each lit from inside, with a blast door above.
		for (const y of [0.42, 0.08, -0.26]) {
			box('nozzles', 0.246, y, 0.02, 0.02, 0.26, 0.13);
			parts.push(lit(0.252, y, 0.01, 0.012, 0.22, 0.08));
			box('plating', 0.256, y, 0.076, 0.014, 0.26, 0.03, 0.004);
			box('crates', 0.26, y, 0.062, 0.006, 0.24, 0.006, 0, true);
			for (const off of [-0.14, 0.14]) box('hull', 0.256, y + off, 0.02, 0.02, 0.03, 0.14, 0.004);
		}
		// Freight cells slung below the hangar.
		for (let i = 0; i < 8; i++) {
			const y = 0.56 - i * 0.16;
			const color = (['crates', 'otherCrates', 'trim'] as const)[i % 3];
			box(color, 0.17, y, -0.17, 0.15, 0.14, 0.09, 0.012);
			box('plating', 0.17, y, -0.17, 0.156, 0.014, 0.096, 0, true);
			box('nozzles', 0.248, y, -0.17, 0.006, 0.1, 0.06, 0, true);
		}
		box('plating', 0, -0.03, -0.17, 0.2, 1.3, 0.1, 0.02);
		ribs(k, 'nozzles', 0, [-0.66, 0.6], -0.225, 0.19, 0.016, 16, 0.014);
		link([0.06, 0.6, -0.235], [0.06, -0.66, -0.235], 0.01, 'trim');
		clutter(k, 137, [0.01, 0.08], [-0.6, 0.56], -0.22, 0.02, 20, -1);
		parts.push(
			...island(-0.6, 0.165, [0.22, 0.2, 0.14]),
			...island(-0.42, 0.165, [0.1, 0.08, 0.06]),
			mast([0, -0.66, 0.305], 0.16),
			mast([0.07, -0.56, 0.305], 0.08, MIRROR)
		);
		panel(
			'plating',
			[
				[0.04, 0.84],
				[0.16, 0.72],
				[0.16, 0.66],
				[0.04, 0.72]
			],
			0.12,
			0.15,
			0.9
		);
		funnel(k, 0.14, -0.76, 0.15, 0.07, 0.07, 0.1);
		grille(0.14, -0.66, 0.166, 0.06, 0.08);
		for (const y of [0.64, 0.14, -0.34]) station(0.16, y, 0.178, 0.026);
		battery(0, 0.99, 0, 0.012);
		return finish(
			e,
			[[0.12, -0.87, 0, 0.075]],
			[
				[0.13, 0.88, -0.04, 0.014],
				[0.25, 0.6, -0.08, 0.011, true],
				[0.26, -0.66, -0.08, 0.011, true]
			],
			[0.26, -0.72, 0.05]
		);
	}
);

export const crucible = design(
	'crucible',
	'Crucible',
	'harrow',
	6,
	'Spikes',
	'An armored cruiser with a hull on each side to take the first hits. Harrow forges one a year and has never had to advertise.',
	(k, e) => {
		const { parts, hull, panel, box, link, grille, battery, station, finish } = k;
		hull(
			[
				[0.975, 0.035, 0.03],
				[0.9, 0.075, 0.055],
				[0.74, 0.115, 0.08],
				[0.5, 0.14, 0.095],
				[0.46, 0.155, 0.105],
				[0.02, 0.165, 0.11],
				[-0.02, 0.19, 0.125],
				[-0.52, 0.2, 0.125],
				[-0.58, 0.18, 0.11],
				[-0.86, 0.15, 0.09]
			],
			0,
			'hull',
			20
		);
		hull(
			[
				[0.58, 0.02, 0.02],
				[0.5, 0.045, 0.04],
				[0.34, 0.07, 0.06],
				[0.3, 0.08, 0.068],
				[-0.42, 0.09, 0.072],
				[-0.48, 0.08, 0.062],
				[-0.82, 0.075, 0.058]
			],
			0.31,
			'plating',
			14
		);
		// Decks between the hulls, on three pairs of struts with windows along their edges.
		panel(
			'hull',
			[
				[0.12, 0.34],
				[0.3, 0.24],
				[0.3, -0.64],
				[0.12, -0.64]
			],
			-0.035,
			0.03
		);
		panel(
			'plating',
			[
				[0.16, 0.26],
				[0.27, 0.2],
				[0.27, -0.6],
				[0.16, -0.6]
			],
			0.03,
			0.037
		);
		for (const y of [0.18, -0.2, -0.56]) {
			box('plating', 0.22, y, 0, 0.2, 0.08, 0.1, 0.015);
			link([0.15, y, -0.06], [0.31, y, -0.05], 0.014, 'trim');
		}
		ribs(k, 'nozzles', 0.215, [-0.56, 0.18], 0.04, 0.1, 0.005, 26, 0.008, true);
		portholes(k, 0.392, [-0.4, 0.28], 0.02, 34, 0.007);
		portholes(k, 0.392, [-0.4, 0.28], -0.02, 34, 0.007);
		portholes(k, 0.172, [0.06, 0.44], 0.03, 20, 0.007);
		// Slabs laid over the bow and the side hulls.
		for (const [i, inset] of [0, 0.02].entries())
			panel(
				i ? 'hull' : 'plating',
				[
					[0.02, 0.86 - inset * 2],
					[0.1 - inset, 0.72 - inset],
					[0.13 - inset, 0.5 + inset],
					[0.02, 0.52 + inset]
				],
				0.06 + i * 0.02,
				0.1 + i * 0.012,
				0.9
			);
		panel(
			'hull',
			[
				[0.27, 0.3],
				[0.35, 0.3],
				[0.35, -0.4],
				[0.27, -0.4]
			],
			0.066,
			0.08,
			0.9
		);
		ribs(k, 'nozzles', 0.31, [-0.38, 0.28], 0.082, 0.07, 0.005, 20, 0.008, true);
		parts.push(
			...island(0.3, 0.105, [0.1, 0.12, 0.06]),
			...island(-0.26, 0.125, [0.18, 0.22, 0.14]),
			...island(-0.44, 0.125, [0.12, 0.1, 0.07]),
			mast([0, -0.3, 0.265], 0.14),
			mast([0.05, -0.2, 0.265], 0.07, MIRROR)
		);
		for (const y of [-0.62, -0.72]) funnel(k, 0.07, y, 0.105, 0.05, 0.06, 0.07);
		grille(0.215, -0.4, 0.04, 0.06, 0.1);
		grille(0.215, 0, 0.04, 0.06, 0.1);
		clutter(k, 139, [0.01, 0.15], [-0.2, 0], 0.125, 0.014, 14);
		clutter(k, 149, [0.01, 0.12], [0.06, 0.24], 0.11, 0.014, 12);
		clutter(k, 151, [0.16, 0.27], [-0.6, 0.2], 0.037, 0.012, 26);
		// Skirts along the outer hulls.
		for (let i = 0; i < 6; i++)
			parts.push(
				slab(
					i % 2 ? 'hull' : 'plating',
					[
						[0.26 - i * 0.12, -0.07],
						[0.26 - i * 0.12, 0.02],
						[0.15 - i * 0.12, 0.02],
						[0.15 - i * 0.12, -0.07]
					],
					0.404,
					0.008,
					MIRROR
				)
			);
		belly(k, [-0.8, 0.78], 0.15, -0.1, 0.045, 157);
		// Under the side hulls and the decks.
		box('hull', 0.31, -0.06, -0.085, 0.07, 0.7, 0.03, 0.01);
		ribs(k, 'nozzles', 0.31, [-0.4, 0.28], -0.09, 0.1, 0.03, 14, 0.008);
		link([0.34, 0.3, -0.1], [0.34, -0.44, -0.1], 0.006, 'trim');
		clutter(k, 163, [0.14, 0.28], [-0.6, 0.26], -0.035, 0.014, 26, -1);
		battery(0.025, 0.99, 0, 0.008);
		battery(0.09, 0.84, -0.02, 0.009);
		battery(0.31, 0.6, 0, 0.01);
		station(0, 0.6, 0.128, 0.02);
		station(0, 0.14, 0.123, 0.022);
		station(0, -0.82, 0.105, 0.022);
		for (const y of [0.1, -0.1, -0.5]) station(0.215, y, 0.052, 0.02);
		station(0.31, -0.2, 0.094, 0.02);
		return finish(
			e,
			[
				[0.31, -0.82, 0, 0.05],
				[0.1, -0.86, 0, 0.07]
			],
			[
				[0.09, 0.84, -0.04, 0.01],
				[0.4, 0.2, 0, 0.009, true],
				[0.4, -0.6, 0, 0.009, true]
			],
			[0.4, -0.4, 0]
		);
	}
);
