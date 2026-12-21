import type { ModelPart } from '$lib/types/orbitalVelocity';
import { batWing, JAWBONE } from './jawbone';
import { block, drive, engineType, pair, sideLights, type ShipDesign } from './shipParts';
import {
	add,
	beam,
	between,
	blend,
	both,
	chain,
	fine,
	fineBoth,
	sheet,
	solid,
	spike,
	type More,
	type Paint,
	type Point
} from './solidParts';

/** A hull's cross-section: where it is along the ship, its half width, and its deck, waist and keel. */
type Slice = [y: number, w: number, deck: number, waist: number, keel: number];

const ring = ([y, w, deck, waist, keel]: Slice): Point[] => [
	[w, y, waist],
	[w * 0.62, y, deck],
	[-w * 0.62, y, deck],
	[-w, y, waist],
	[-w * 0.5, y, keel],
	[w * 0.5, y, keel]
];

/** A body through its slices, tail first, each stretch in the next of `paints`. */
const loft = (slices: Slice[], paints: Paint[]): ModelPart[] =>
	slices.slice(1).map((slice, i) => solid(paints[i % paints.length], ring(slices[i]), ring(slice)));

/** A body's cross-section at any `y` between its slices. */
function section(slices: Slice[], y: number): Slice {
	let i = 1;
	while (i < slices.length - 1 && slices[i][0] < y) i++;
	const [from, to] = [slices[i - 1], slices[i]];
	const share = Math.max(0, Math.min(1, (y - from[0]) / (to[0] - from[0])));
	return from.map((value, n) => blend(value, to[n], share)) as Slice;
}

/** An iron rail along the edge of the deck with a row of studs, and a strake along the waist. */
const rails = (hull: Slice[]): ModelPart[] =>
	hull.slice(1).flatMap((slice, i): ModelPart[] => {
		const edge = ([y, w, deck]: Slice, lift = 0.008): Point => [w * 0.62, y, deck + lift];
		const side = ([y, w, , waist]: Slice): Point => [w + 0.004, y, waist];
		const [from, to] = [hull[i], slice];
		return [
			beam('trim', edge(from), edge(to), 0.016, undefined, both),
			beam('nozzles', side(from), side(to), 0.02, undefined, both),
			...[0.25, 0.75].map((share) => {
				const at = between(edge(from), edge(to), share);
				return spike('trim', at, add(at, [0.03, 0, 0.035]), 0.016, undefined, fineBoth);
			})
		];
	});

/** Dark seams across the deck. */
const planks = (hull: Slice[], from: number, to: number, count: number): ModelPart[] =>
	Array.from({ length: count }, (_, i) => {
		const [y, w, deck] = section(hull, blend(from, to, i / (count - 1)));
		return block('nozzles', [0, y, deck + 0.002], [w * 1.16, 0.012, 0.006], fine);
	});

/** Blades swept back along both sides, each over the next. */
const blades = (hull: Slice[], from: number, step: number, count: number, reach: number) =>
	Array.from({ length: count }, (_, i) => {
		const y = from - i * step;
		const x = section(hull, y)[1] - 0.02;
		const tip: Point = [x + reach * (1 + (i % 2) * 0.3), y - step * 1.2, -0.03];
		return solid(
			i % 3 === 1 ? 'faction' : i % 2 ? 'plating' : 'hull',
			[[x, y - step * 0.3, -0.03], [x, y + step * 0.8, -0.03], tip],
			[[x, y - step * 0.3, 0.035], [x, y + step * 0.7, 0.035], add(tip, [0, 0, 0.012])],
			both
		);
	});

/** Spikes under the keel that stick out past the sides. */
const keelSpikes = (hull: Slice[], from: number, step: number, count: number, reach: number) =>
	Array.from({ length: count }, (_, i) => {
		const [y, w, , , keel] = section(hull, from - i * step);
		return spike(
			i % 3 ? 'trim' : 'crates',
			[w * 0.5, y, keel + 0.03],
			[w + reach * (1 + (i % 2) * 0.35), y - step * 0.8, keel - 0.06 - (i % 3) * 0.025],
			0.026,
			undefined,
			both
		);
	});

/** A horned beast's skull lying on the bow, snout first, `s` times the usual size. */
function beastSkull(y: number, z: number, s: number, horns: number): ModelPart[] {
	const bone: Slice[] = [
		[y - 0.2 * s, 0.1 * s, z + 0.1 * s, z + 0.02 * s, z - 0.06 * s],
		[y - 0.08 * s, 0.2 * s, z + 0.16 * s, z + 0.04 * s, z - 0.07 * s],
		[y + 0.06 * s, 0.17 * s, z + 0.13 * s, z + 0.03 * s, z - 0.06 * s],
		[y + 0.2 * s, 0.1 * s, z + 0.08 * s, z + 0.01 * s, z - 0.05 * s],
		[y + 0.4 * s, 0.065 * s, z + 0.045 * s, z - 0.005 * s, z - 0.045 * s]
	];
	/** A spot on the crown: `u` across, `v` along from the brow and `up` off the bone. */
	const on = (u: number, v: number, up = 0): Point => [
		u * s,
		y + v * s,
		section(bone, y + v * s)[2] + up * s
	];
	const hole = (outline: [number, number][], deep: number, proud: number, more: More = both) =>
		solid(
			more.light ? 'windows' : 'nozzles',
			outline.map(([u, v]) => on(u, v, deep)),
			outline.map(([u, v]) => on(u, v, proud)),
			more
		);
	const root: Point = [0.17 * s, y - 0.08 * s, z + 0.08 * s];
	const elbow: Point = [(0.17 + 0.1 * horns) * s, y - 0.22 * s, z + 0.17 * s];
	const tip: Point = [(0.19 + 0.06 * horns) * s, y - (0.3 + 0.2 * horns) * s, z + 0.36 * s];
	const hinge: Point = [0.09 * s, y + 0.3 * s, z - 0.16 * s];
	return [
		...loft(bone, ['crates']),
		hole(
			[
				[0.03, -0.06],
				[0.105, -0.07],
				[0.1, 0.02],
				[0.045, 0.05]
			],
			-0.02,
			0.006
		),
		hole(
			[
				[0.055, -0.035],
				[0.085, -0.04],
				[0.082, 0],
				[0.06, 0.012]
			],
			0.004,
			0.014,
			{ ...both, light: 'steady' }
		),
		hole(
			[
				[0.004, 0.24],
				[0.03, 0.3],
				[0.004, 0.31]
			],
			-0.01,
			0.006
		),
		beam('crates', on(0.015, -0.03, 0.02), on(0.13, -0.095, 0.012), 0.022 * s, 0.014 * s, both),
		beam('plating', on(-0.1, -0.14, 0.004), on(0.1, -0.14, 0.004), 0.026 * s, undefined, {}, 0.4),
		...[-0.12, -0.04, 0.04].map((v) => spike('trim', on(0, v), on(0, v - 0.06, 0.09), 0.018 * s)),
		beam('crates', root, elbow, 0.045 * s, 0.035 * s, both),
		spike('crates', elbow, tip, 0.035 * s, undefined, both),
		beam('trim', between(root, elbow, 0.75), between(root, elbow, 0.95), 0.05 * s, undefined, both),
		...[0, 1, 2].map((i) =>
			spike(
				'crates',
				[(0.085 - i * 0.012) * s, y + (0.14 + i * 0.08) * s, z - 0.03 * s],
				[(0.095 - i * 0.012) * s, y + (0.15 + i * 0.08) * s, z - 0.14 * s],
				0.022 * s,
				undefined,
				both
			)
		),
		// The lower jaw hangs open.
		beam('crates', [0.16 * s, y - 0.04 * s, z - 0.07 * s], hinge, 0.035 * s, 0.028 * s, both),
		beam('crates', hinge, [0, y + 0.4 * s, z - 0.17 * s], 0.028 * s, undefined, both),
		...[0.2, 0.28].map((v) =>
			spike(
				'crates',
				[0.1 * s, y + v * s, z - 0.14 * s],
				[0.1 * s, y + (v + 0.01) * s, z - 0.06 * s],
				0.02 * s,
				undefined,
				both
			)
		)
	];
}

/** A lamp under a pointed iron cap. */
const lantern = (at: Point, size: number, more: More = {}): ModelPart[] => [
	beam('windows', add(at, [0, 0, -size]), add(at, [0, 0, size]), size * 0.75, size, {
		...more,
		light: 'steady'
	}),
	spike(
		'hull',
		add(at, [0, 0, size]),
		add(at, [0, -size * 0.4, size * 3.4]),
		size * 1.4,
		undefined,
		more
	)
];

/** A deckhouse at the stern with lit windows and a jagged crest over its back wall. */
function castle(y: number, z: number, [w, l, h]: Point): ModelPart[] {
	const back = y - l / 2;
	return [
		block('plating', [0, y, z + h / 2], [w, l, h], { bevel: 0.02, front: [0.9, 0.85] }),
		block('hull', [0, y - l * 0.1, z + h + 0.012], [w * 0.8, l * 0.7, 0.024], { bevel: 0.008 }),
		...[-0.25, 0.05].map((along) =>
			block('windows', [w / 2, y + l * along, z + h * 0.55], [0.012, l * 0.16, h * 0.32], {
				...both,
				light: 'steady'
			})
		),
		...[-0.28, 0, 0.28].map((across) =>
			block('windows', [across * w, back, z + h * 0.55], [w * 0.18, 0.012, h * 0.34], {
				light: 'steady'
			})
		),
		...[0.15, 0.38].map((across, i) => {
			const horn = (off: number): Point[] => [
				[across * w - 0.04, back + off, z + h],
				[across * w + 0.04, back + off, z + h],
				[across * w + 0.02, back + off - 0.1, z + h + 0.12 + i * 0.05]
			];
			return solid(i % 2 ? 'plating' : 'hull', horn(0.045), horn(0.02), both);
		}),
		spike('crates', [0, back + 0.03, z + h], [0, back - 0.12, z + h + 0.22], 0.035, 0.02)
	];
}

/** A patched square sail on a mast that leans back, so it's seen from above. */
function sail(y: number, deck: number, tall: number, wide: number): ModelPart[] {
	const [head, foot] = [y - tall * 0.6, y + 0.06];
	const top = deck + tall;
	/** `u` from -1 to 1 across the sail, `v` from 0 at the top to 1 at the bottom. */
	const at = (u: number, v: number, off = 0): Point => {
		const belly = (1 - u * u) * Math.sin(Math.PI * v);
		return [
			u * wide * (1 - 0.2 * Math.sin(Math.PI * v) - 0.1 * v),
			blend(head, foot, v) + belly * 0.08 + off * 0.6,
			blend(top, deck + 0.06, v) + belly * 0.04 + off * 0.8
		];
	};
	const patch = (color: Paint, corners: [number, number][], off: number) =>
		sheet(
			color,
			corners.map(([u, v]) => at(u, v, off)),
			0.006
		);
	const [across, down] = [6, 4];
	const parts: ModelPart[] = [];
	for (let i = 0; i < across; i++)
		for (let j = 0; j < down; j++) {
			const [u0, u1] = [-1 + (2 * i) / across, -1 + (2 * (i + 1)) / across];
			// The bottom edge is torn.
			const v1 = j < down - 1 ? (j + 1) / down : 1 - (i % 2) * 0.14 - (i % 3 ? 0 : 0.06);
			parts.push(
				patch(
					'otherCrates',
					[
						[u0, j / down],
						[u1, j / down],
						[u1, v1],
						[u0, v1]
					],
					0
				)
			);
		}
	const [yard, boom] = [at(0, 0), at(0, 1)];
	const peak: Point = [0, head - 0.06, top + 0.1];
	parts.push(
		patch(
			'plating',
			[
				[-0.82, 0.5],
				[-0.46, 0.46],
				[-0.43, 0.78],
				[-0.8, 0.8]
			],
			0.012
		),
		patch(
			'plating',
			[
				[0.5, 0.12],
				[0.84, 0.1],
				[0.86, 0.36],
				[0.52, 0.4]
			],
			0.012
		),
		// Its colors: a pair of crossed cutlasses.
		...[-1, 1].flatMap((side) => [
			beam(
				'crates',
				at(side * 0.5, 0.2, 0.02),
				at(side * -0.45, 0.84, 0.022),
				0.022,
				0.016,
				{},
				0.3
			),
			spike('crates', at(side * 0.5, 0.2, 0.02), at(side * 0.62, 0.06, 0.02), 0.02, 0.008)
		]),
		beam('hull', [0, y - 0.02, deck - 0.02], peak, 0.036, 0.024),
		spike('trim', peak, add(peak, [0, -0.04, 0.16]), 0.026),
		beam(
			'plating',
			[0, yard[1] - 0.01, yard[2] + 0.015],
			[wide * 1.05, yard[1] - 0.01, yard[2] + 0.015],
			0.022,
			0.017,
			both
		),
		spike(
			'crates',
			[wide * 1.05, yard[1] - 0.01, yard[2] + 0.015],
			[wide * 1.27, yard[1] - 0.03, yard[2] + 0.04],
			0.018,
			undefined,
			both
		),
		beam(
			'plating',
			[0, boom[1] + 0.008, boom[2]],
			[wide * 0.95, boom[1] + 0.008, boom[2]],
			0.018,
			0.017,
			both
		),
		...[0.25, 0.55, 0.85].map((u) =>
			spike(
				'trim',
				[u * wide, yard[1] - 0.01, yard[2] + 0.03],
				[u * wide + 0.015, yard[1] - 0.03, yard[2] + 0.12],
				0.014,
				undefined,
				both
			)
		),
		beam(
			'nozzles',
			[wide, yard[1], yard[2]],
			[wide * 0.6, y - tall * 1.1, deck],
			0.005,
			undefined,
			fineBoth
		),
		...chain([wide * 0.7, yard[1], yard[2] + 0.01], at(0.82, 0.4, 0.014), 0, 0.011)
	);
	return parts;
}

const { finish, colors } = JAWBONE.model;
const WINGSPAN = { label: 'Wingspan', min: 0.7, max: 1.2, step: 0.05, start: 1 };
/** Moves a wing's tips out from its root at `x`. */
const spread =
	(x: number, wings: number) =>
	(tipX: number, y: number, z: number): Point => [x + (tipX - x) * wings, y, z];

const KNUCKLEBONE_HULL: Slice[] = [
	[-0.84, 0.16, 0.1, 0, -0.1],
	[-0.58, 0.25, 0.13, 0, -0.14],
	[-0.1, 0.23, 0.115, 0, -0.15],
	[0.3, 0.19, 0.1, 0, -0.13],
	[0.6, 0.12, 0.08, 0, -0.1]
];

/** The pack's brawler: a horned skull over a ram, with a gun out on each side. */
export const KNUCKLEBONE: ShipDesign = {
	id: 'knucklebone',
	name: 'Knucklebone',
	maker: 'corran',
	tier: 3,
	special: true,
	faction: 'pirates',
	escortOf: 'jawbone',
	description:
		'The Jawbone’s bruiser. It rams first and boards second, and the crew keeps count of both with notches in the horns.',
	model: {
		finish,
		colors,
		details: {
			engine: engineType('Spikes'),
			horns: { label: 'Horn length', min: 0.5, max: 1.5, step: 0.05, start: 1 },
			wings: WINGSPAN
		},
		build: ({ engine, horns, wings }) => {
			const main = drive(engine, [[0.1, -0.82, -0.01, 0.066]]);
			const out = spread(0.2, wings);
			return {
				parts: [
					...loft(KNUCKLEBONE_HULL, ['hull', 'plating']),
					...rails(KNUCKLEBONE_HULL),
					...planks(KNUCKLEBONE_HULL, -0.3, 0.3, 6),
					...beastSkull(0.6, 0.05, 0.85, horns),
					spike('trim', [0, 0.66, -0.09], [0, 1, -0.03], 0.07, 0.045),
					...[0.74, 0.82, 0.9].map((y, i) =>
						spike(
							'trim',
							[0.04 - i * 0.01, y, -0.08 + i * 0.012],
							[0.11 - i * 0.015, y - 0.06, -0.09],
							0.022,
							undefined,
							both
						)
					),
					block('plating', [0.3, 0.2, 0.02], [0.09, 0.24, 0.08], { ...both, bevel: 0.02 }),
					beam('hull', [0.17, 0.2, 0.02], [0.3, 0.2, 0.02], 0.035, undefined, both),
					spike('trim', [0.3, 0.09, 0.02], [0.37, -0.07, 0.02], 0.032, undefined, both),
					...blades(KNUCKLEBONE_HULL, 0, 0.13, 4, 0.14),
					...keelSpikes(KNUCKLEBONE_HULL, 0.4, 0.2, 5, 0.1),
					...batWing(
						[0.2, -0.4, 0.03],
						[out(0.5, -0.24, 0.1), out(0.58, -0.52, 0.04), out(0.42, -0.8, -0.02)],
						0.04,
						0.016
					),
					...castle(-0.6, 0.12, [0.36, 0.34, 0.1]),
					...lantern([0.13, -0.79, 0.27], 0.028, both),
					...chain([0.2, 0.36, 0.2], [0.21, 0.02, 0.07], 0.03, 0.012),
					...main.nozzles,
					...sideLights(0.27, -0.3, 0.06, 0.45)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.3, 0.3, 0.06),
					turrets: [[0, -0.62, 0.246]]
				}
			};
		}
	}
};

const WISHBONE_HULL: Slice[] = [
	[-0.78, 0.09, 0.08, 0, -0.08],
	[-0.5, 0.16, 0.1, 0, -0.1],
	[0, 0.15, 0.09, 0, -0.1],
	[0.34, 0.11, 0.07, 0, -0.08],
	[0.52, 0.05, 0.05, 0, -0.05]
];

/** The pack's scout: mostly wing, behind a pair of tusks that fork from the bow. */
export const WISHBONE: ShipDesign = {
	id: 'wishbone',
	name: 'Wishbone',
	maker: 'corran',
	tier: 2,
	special: true,
	faction: 'pirates',
	escortOf: 'jawbone',
	description:
		'A fast picket that flies ahead of the Jawbone to see who’s home. Both tusks came off the same animal, and nobody aboard wants to meet another one.',
	model: {
		finish,
		colors,
		details: {
			engine: engineType('Spikes'),
			tusks: { label: 'Tusk length', min: 0.5, max: 1, step: 0.05, start: 1 },
			wings: WINGSPAN
		},
		build: ({ engine, tusks, wings }) => {
			const main = drive(engine, [[0.085, -0.76, 0, 0.052]]);
			const out = spread(0.14, wings);
			const reach = 0.52 + 0.46 * tusks;
			const tusk: Point[] = [
				[0.1, 0.3, 0.02],
				[0.2, blend(0.3, reach, 0.45), 0.035],
				[0.18, blend(0.3, reach, 0.8), 0.05],
				[0.1, reach, 0.07]
			];
			return {
				parts: [
					...loft(WISHBONE_HULL, ['hull', 'plating']),
					...rails(WISHBONE_HULL),
					...beastSkull(0.44, 0.04, 0.5, 0.8),
					beam('crates', tusk[0], tusk[1], 0.05, 0.042, both),
					beam('crates', tusk[1], tusk[2], 0.042, 0.03, both),
					spike('crates', tusk[2], tusk[3], 0.03, undefined, both),
					beam(
						'trim',
						between(tusk[0], tusk[1], 0.1),
						between(tusk[0], tusk[1], 0.28),
						0.056,
						undefined,
						both
					),
					beam(
						'faction',
						between(tusk[1], tusk[2], 0.35),
						between(tusk[1], tusk[2], 0.55),
						0.042,
						undefined,
						both
					),
					...chain([-tusk[2][0], tusk[2][1], tusk[2][2]], tusk[2], 0.05, 0.012, fine),
					block('plating', [0.27, 0.1, 0.02], [0.11, 0.3, 0.075], { ...both, bevel: 0.02 }),
					...batWing(
						[0.14, -0.1, 0.03],
						[
							out(0.5, 0.18, 0.1),
							out(0.7, -0.08, 0.07),
							out(0.72, -0.42, 0.03),
							out(0.5, -0.7, -0.02)
						],
						0.05,
						0.015
					),
					block('plating', [0, -0.22, 0.13], [0.15, 0.3, 0.08], { front: [0.7, 0.6], bevel: 0.02 }),
					block('windows', [0, -0.07, 0.135], [0.09, 0.012, 0.03], { light: 'steady' }),
					...[-0.3, -0.18].map((y) =>
						block('windows', [0.073, y, 0.135], [0.012, 0.05, 0.028], {
							...both,
							light: 'steady'
						})
					),
					...[-0.42, -0.54, -0.66].map((y, i) =>
						spike('trim', [0, y, 0.09], [0, y - 0.09, 0.2 - i * 0.03], 0.028)
					),
					beam('hull', [0, -0.34, 0.16], [0, -0.56, 0.44], 0.022, 0.014),
					sheet(
						'otherCrates',
						[
							[0, -0.555, 0.43],
							[0.012, -0.59, 0.33],
							[0.1, -0.92, 0.36]
						],
						0.006
					),
					...keelSpikes(WISHBONE_HULL, 0.3, 0.22, 4, 0.07),
					...main.nozzles,
					...sideLights(0.325, 0, 0.05, 0.45)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.29, 0.22, 0.058),
					turrets: []
				}
			};
		}
	}
};

const HAMBONE_HULL: Slice[] = [
	[-0.82, 0.2, 0.12, 0, -0.12],
	[-0.55, 0.3, 0.14, 0, -0.17],
	[0, 0.32, 0.13, 0, -0.19],
	[0.45, 0.26, 0.11, 0, -0.16],
	[0.76, 0.13, 0.08, 0, -0.1]
];

/** The pack's tender: a fat hold under a patched sail, with a very large bone lashed across the bow. */
export const HAMBONE: ShipDesign = {
	id: 'hambone',
	name: 'Hambone',
	maker: 'corran',
	tier: 3,
	special: true,
	faction: 'pirates',
	escortOf: 'jawbone',
	description:
		'The Jawbone’s tender. It carries the loot, the spare sailcloth and the cook, which makes it the one ship in the pack that nobody shoots at on purpose.',
	model: {
		finish,
		colors,
		details: {
			engine: engineType('Spikes'),
			mast: { label: 'Mast height', min: 0.6, max: 1.3, step: 0.05, start: 1 },
			wings: WINGSPAN
		},
		build: ({ engine, mast, wings }) => {
			const main = drive(engine, [[0.13, -0.8, -0.02, 0.07]]);
			const out = spread(0.26, wings);
			return {
				parts: [
					...loft(HAMBONE_HULL, ['hull', 'plating']),
					...rails(HAMBONE_HULL),
					...planks(HAMBONE_HULL, -0.36, 0.66, 10),
					// The bone, with a pair of knuckles at each end.
					beam('crates', [-0.3, 0.72, 0.125], [0.3, 0.72, 0.125], 0.045),
					...[-0.04, 0.04].map((dy) =>
						beam(
							'crates',
							[0.27, 0.72 + dy, 0.125],
							[0.37, 0.72 + dy * 1.5, 0.125],
							0.052,
							0.04,
							both
						)
					),
					beam('trim', [0.1, 0.72, 0.125], [0.125, 0.72, 0.125], 0.052, undefined, both),
					...chain([0.2, 0.72, 0.13], [0.19, 0.5, 0.1], 0.015, 0.012),
					spike('trim', [0, 0.7, -0.04], [0, 1, 0], 0.07, 0.045),
					// A grating over the hold, and loot that didn't fit in it.
					block('trim', [0, 0.3, 0.12], [0.24, 0.17, 0.014], { bevel: 0.004 }),
					block('windows', [0, 0.3, 0.126], [0.21, 0.14, 0.008], { light: 'steady' }),
					...[-0.08, -0.04, 0, 0.04, 0.08].map((x) =>
						block('nozzles', [x, 0.3, 0.132], [0.02, 0.15, 0.01])
					),
					...(
						[
							[-0.1, 0.47, 0.09, 0.07, 0.06],
							[0.09, 0.45, 0.07, 0.1, 0.045],
							[0.13, 0.14, 0.08, 0.07, 0.055],
							[-0.14, 0.12, 0.06, 0.09, 0.04]
						] as const
					).flatMap(([x, y, w, l, h], i): ModelPart[] => [
						block(i % 2 ? 'plating' : 'hull', [x, y, 0.118 + h / 2], [w, l, h], { bevel: 0.008 }),
						block('trim', [x, y, 0.118 + h], [w + 0.008, 0.012, 0.008], fine),
						block('trim', [x, y, 0.118 + h], [0.012, l + 0.008, 0.008], fine)
					]),
					...sail(-0.02, 0.13, 0.5 * mast, 0.36),
					...blades(HAMBONE_HULL, 0.1, 0.14, 4, 0.13),
					...keelSpikes(HAMBONE_HULL, 0.5, 0.22, 5, 0.1),
					...batWing(
						[0.26, -0.5, 0.03],
						[out(0.52, -0.4, 0.09), out(0.54, -0.68, 0.03), out(0.38, -0.9, -0.02)],
						0.03,
						0.015
					),
					...castle(-0.62, 0.13, [0.44, 0.36, 0.11]),
					...lantern([0.17, -0.82, 0.29], 0.03, both),
					...main.nozzles,
					...sideLights(0.33, -0.2, 0.06, 0.45)
				],
				engines: main.engines,
				hardpoints: {
					guns: [],
					turrets: [
						[0, 0.6, 0.097],
						[0, -0.64, 0.266]
					]
				}
			};
		}
	}
};
