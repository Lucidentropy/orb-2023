import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive, director } from './capitalParts';
import { LIT, near, nearBoth, steps } from './hullForms';
import { CARGO, manifest, onSide, stow, type Slot } from './loads';
import {
	block,
	engineType,
	lathe,
	MIRROR,
	pair,
	plate,
	retroDrive,
	sideLights,
	type ShipDesign
} from './shipParts';
import { beam, blend, both, fine, solid, type More, type Paint, type Point } from './solidParts';
import { panes, type Section } from './structures';
import { hulk, railing } from './vise';

type Span = [number, number];

const SMOOTH = { surface: undefined };
const PAINTED = { ...both, ...SMOOTH };
const LAMP = { ...MIRROR, ...LIT };
const NEAR_LAMP = { ...nearBoth, ...LIT };

const BAYS = 7;
const REAR = -0.74;
const FORE = 0.6;
const PITCH = (FORE - REAR) / BAYS;
const bays = Array.from({ length: BAYS }, (_, i) => REAR + PITCH * i);

const ROOF = 0.104;
const RIM = 0.15;
const ROOF_Z = 0.207;
const RIM_Z = 0.066;
const HOLD = { half: 0.091, floor: 0.084, wall: 0.014 };

const BOW: [y: number, half: number, rim: number, roof: number][] = [
	[0.93, 0.094, -0.098, -0.05],
	[0.905, 0.108, -0.085, 0.012],
	[0.868, 0.122, -0.056, 0.074],
	[0.82, 0.134, -0.022, 0.127],
	[0.765, 0.143, 0.012, 0.166],
	[0.705, 0.148, 0.042, 0.192],
	[FORE, RIM, RIM_Z, ROOF_Z]
];
const shell = hulk(
	[...BOW, [REAR, RIM, RIM_Z, ROOF_Z] as const].map(([y, half, rim, roof]): Section => [
		y,
		-half,
		half,
		rim,
		roof
	]),
	[0.153, 0.153, 0.93, 0]
);
const keel = hulk(
	[
		[0.93, -0.088, 0.088, -0.135, -0.1],
		[0.84, -0.124, 0.124, -0.168, -0.04],
		[0.72, -0.142, 0.142, -0.196, 0.03],
		[FORE, -0.147, 0.147, -0.222, 0.06],
		[REAR, -0.147, 0.147, -0.222, 0.06]
	],
	[0.14, 0.14, 0.06, 0.2]
);
const ledge = hulk(
	[
		[0.74, 0.12, 0.145, -0.022, 0.004],
		[0.66, 0.13, 0.186, -0.036, 0.032],
		[FORE, 0.13, 0.2, -0.042, 0.044],
		[REAR, 0.13, 0.2, -0.042, 0.044]
	],
	[0.02, 0.24, 0.34, 0.34]
);
const [TOP, SLOPE, SIDE, , UNDER] = [0, 1, 2, 3, 4];

const box = (
	color: Paint,
	[x, y, z]: Point,
	size: Point,
	more: Parameters<typeof block>[3] = {}
): ModelPart => block(color, [x, y, z], size, { mirror: x !== 0, ...more });

function hull(color: Paint, slices: [y: number, right: Span[]][], more: More = {}): ModelPart[] {
	const outline = ([y, right]: [number, Span[]]) => [
		...right.map(([x, z]): Point => [x, y, z]),
		...right.toReversed().map(([x, z]): Point => [-x, y, z])
	];
	return slices
		.slice(1)
		.map((slice, i) => solid(color, outline(slices[i]), outline(slice), { ...SMOOTH, ...more }));
}

const octagon = (x: number, y: number, r: number): Span[] =>
	Array.from({ length: 8 }, (_, i): Span => {
		const angle = ((i + 0.5) * Math.PI) / 4;
		return [x + r * Math.cos(angle), y + r * Math.sin(angle)];
	});

function leaf(open: boolean) {
	const lean = open ? 0.96 : Math.PI - 0.04;
	const [dx, dz] = [Math.cos(lean), Math.sin(lean)];
	const [hx, hz] = open ? [ROOF + 0.002, ROOF_Z + 0.006] : [ROOF - 0.004, ROOF_Z + 0.003];
	const at = (y: number, out: number, off: number): Point => [
		hx + dx * out + dz * off,
		y,
		hz + dz * out - dx * off
	];
	const piece = (
		color: Paint,
		[aft, fore]: Span,
		[from, to]: Span,
		[low, high]: Span,
		more: More = MIRROR
	) => {
		const loop = (off: number) => [
			at(aft, from, off),
			at(fore, from, off),
			at(fore, to, off),
			at(aft, to, off)
		];
		return solid(color, loop(low), loop(high), { ...SMOOTH, ...more });
	};
	return { at, piece };
}

const LEAF = 0.0985;

function doors(aft: number, i: number, open: boolean, loaded: boolean): ModelPart[] {
	const { at, piece } = leaf(open);
	const [a, b] = [aft + 0.016, aft + PITCH - 0.016];
	const y = (share: number) => blend(a, b, share);
	const slant = (from: number): ModelPart => {
		const loop = (off: number) => [
			at(y(from), 0.079, off),
			at(y(from + 0.045), 0.079, off),
			at(y(from + 0.085), 0.0945, off),
			at(y(from + 0.04), 0.0945, off)
		];
		return solid('crates', loop(0.006), loop(0.0088), { ...nearBoth, ...SMOOTH });
	};
	return [
		piece('plating', [a, b], [0, LEAF], [0, 0.006]),
		piece('hull', [y(0.02), y(0.485)], [0.008, 0.043], [0.004, 0.0105]),
		piece('hull', [y(0.515), y(0.98)], [0.008, 0.043], [0.004, 0.0105]),
		piece('hull', [y(0.02), y(0.98)], [0.047, 0.075], [0.004, 0.0095]),
		piece('plating', [y(0.09), y(0.41)], [0.014, 0.037], [0.01, 0.0125], nearBoth),
		...steps(5).map((share) =>
			piece(
				loaded ? 'windows' : 'nozzles',
				[y(0.565 + share * 0.34), y(0.595 + share * 0.34)],
				[0.014, 0.037],
				[0.01, 0.013],
				loaded ? LAMP : nearBoth
			)
		),
		...Array.from({ length: i + 1 }, (_, n) =>
			piece(
				'trim',
				[y(0.08 + n * 0.055), y(0.105 + n * 0.055)],
				[0.053, 0.069],
				[0.009, 0.0108],
				nearBoth
			)
		),
		piece('nozzles', [y(0.62), y(0.92)], [0.053, 0.069], [0.009, 0.0105], nearBoth),
		piece(
			loaded ? 'windows' : 'nozzles',
			[y(0.03), y(0.97)],
			[0.0435, 0.0465],
			[0.004, 0.0088],
			loaded ? LAMP : nearBoth
		),
		piece('nozzles', [a, b], [0.0775, LEAF], [0.004, 0.0072]),
		...steps(8).map((share) => slant(0.03 + share * 0.86)),
		piece('trim', [a, b], [0.0955, LEAF + 0.0015], [-0.004, 0.009]),
		...[0.06, 0.36, 0.64, 0.94].map((share) =>
			piece('trim', [y(share) - 0.006, y(share) + 0.006], [-0.006, 0.009], [-0.005, 0.0125])
		),
		...(open
			? [
					piece('nozzles', [y(0.01), y(0.99)], [0.004, 0.094], [-0.002, 0.001]),
					...[0.03, 0.27, 0.5, 0.73, 0.97].map((share) =>
						piece('hull', [y(share) - 0.0035, y(share) + 0.0035], [0.003, 0.095], [-0.0075, 0])
					),
					...[0.034, 0.066].map((out) =>
						piece('hull', [y(0.03), y(0.97)], [out, out + 0.004], [-0.0055, 0], nearBoth)
					),
					...[0.15, 0.385, 0.615, 0.85].flatMap((share, n) => [
						piece(
							n % 2 ? 'plating' : 'trim',
							[y(share - 0.075), y(share + 0.075)],
							[0.041, 0.061],
							[-0.0045, 0],
							nearBoth
						),
						piece('windows', [y(share - 0.07), y(share + 0.07)], [0.084, 0.088], [-0.0035, 0], LAMP)
					]),
					...[0.16, 0.84].flatMap((share) => {
						const [from, to]: Point[] = [
							[HOLD.half - 0.004, y(share), ROOF_Z - 0.02],
							at(y(share), 0.06, -0.006)
						];
						const middle = from.map((value, n) => blend(value, to[n], 0.55)) as Point;
						return [
							beam('plating', from, middle, 0.0055, 0.0055, MIRROR),
							beam('trim', middle, to, 0.0032, 0.0032, MIRROR),
							piece('crates', [y(share) - 0.006, y(share) + 0.006], [0.055, 0.065], [-0.01, 0])
						];
					})
				]
			: [])
	];
}

function stowed(slot: Slot, aft: number, i: number, mixed: boolean): ModelPart[] {
	const [wide, long, high] = [HOLD.half * 2 - 0.012, PITCH - HOLD.wall * 2 - 0.01, 0.112];
	const [y, floor] = [aft + PITCH / 2, HOLD.floor + 0.004];
	const large = slot.kind === 'hopper' || slot.kind === 'machine';
	const slim = ['tank', 'pipes', 'cabin', 'rover', 'drums', 'crates', 'tarp'];
	const [columns, rows, tiers] = large
		? [1, 1, 1]
		: slot.kind === 'spheres'
			? [2, 2, 1]
			: slim.includes(slot.kind)
				? [2, 1, 1]
				: [
						[3, 1, 2],
						[2, 2, 2],
						[4, 1, 2]
					][i % 3];
	const [w, l, h] = [wide / columns, long / rows, high / tiers];
	const plain: Paint[] = ['crates', 'trim', 'otherCrates', 'crates', 'plating', 'otherCrates'];
	return Array.from({ length: columns * rows * tiers }, (_, n) => {
		const [column, row] = [n % columns, Math.floor(n / columns) % rows];
		const tier = Math.floor(n / (columns * rows));
		const paint = mixed
			? slot.random() < 0.55
				? slot.paint
				: slot.paints[Math.floor(slot.random() * slot.paints.length)]
			: plain[(n * 5 + i * 2 + tier) % plain.length];
		return stow(
			{ ...slot, paint },
			[(column + 0.5) * w - wide / 2, y + (row + 0.5) * l - long / 2, floor + (tier + 0.5) * h],
			[w * 0.94, l * 0.97, h * 0.97]
		);
	}).flat();
}

function bay(aft: number, i: number, slot: Slot, mixed: boolean, open: boolean): ModelPart[] {
	const [from, to] = [aft + 0.004, aft + PITCH - 0.004];
	const at = (share: number) => aft + PITCH * share;
	const middle = at(0.5);
	const wall = (y: number): Point[] => [
		[HOLD.half, y, ROOF_Z],
		[ROOF, y, ROOF_Z - 0.001],
		[RIM, y, RIM_Z + 0.008],
		[RIM, y, RIM_Z - 0.01],
		[HOLD.half, y, RIM_Z - 0.01]
	];
	const lengths = [to - 0.012, at(0.5), from + 0.012];
	return [
		solid('plating', wall(aft), wall(aft + PITCH), MIRROR),
		...shell.cladding(71 + (i % 3), SLOPE, lengths, [0.03, 0.34, 0.66, 0.98], 0.006),
		...shell.fixtures(81 + i, SLOPE, [from + 0.02, to - 0.02], [0.2, 0.75], 2, 0.0065),
		...doors(aft, i, open, slot.aboard),
		box('nozzles', [0, middle, HOLD.floor - 0.004], [HOLD.half * 2, PITCH, 0.012]),
		...(open && slot.aboard
			? [
					...stowed(slot, aft, i, mixed),
					...steps(6).map((share) =>
						box(
							'windows',
							[HOLD.half - 0.001, at(0.14 + share * 0.72), ROOF_Z - 0.012],
							[0.003, 0.012, 0.005],
							LAMP
						)
					)
				]
			: []),

		...ledge.cladding(91 + (i % 2), TOP, [to, at(0.68)], [0.42, 1], 0.004),
		...ledge.cladding(93 + (i % 2), TOP, [at(0.32), from], [0.42, 1], 0.004),
		...ledge.cladding(95 + (i % 2), SLOPE, [to, at(0.66), at(0.34), from], [0, 1], 0.005),
		...ledge.cladding(97 + (i % 2), SIDE, [to, at(0.62), at(0.38), from], [0, 1], 0.005),
		...ledge.fixtures(101 + i, SIDE, [from + 0.02, to - 0.02], [0.4, 0.6], 2, 0.0055),
		...railing(
			[0.06, 0.18, 0.3].map((share) => ledge.spot(TOP, at(share), 0.93, 0.004)),
			0.0075
		),
		...railing(
			[0.7, 0.82, 0.94].map((share) => ledge.spot(TOP, at(share), 0.93, 0.004)),
			0.0075
		),
		...[0, 0.0065].map((off) =>
			beam(
				off ? 'crates' : 'trim',
				[0.1565 + off, at(0.09), 0.0465],
				[0.1565 + off, at(0.91), 0.0465],
				0.0024,
				0.0024,
				{ ...nearBoth, ...SMOOTH }
			)
		),
		...[0.14, 0.34, 0.66, 0.86].map((share) =>
			box('plating', [0.16, at(share), 0.0465], [0.016, 0.007, 0.007], nearBoth)
		),
		plate('plating', octagon(0.178, middle, 0.027), [0.02, 0.046], { ...MIRROR, top: 0.94 }),
		plate('trim', octagon(0.178, middle, 0.0225), [0.044, 0.05], MIRROR),
		plate('nozzles', octagon(0.178, middle, 0.019), [0.048, 0.0525], MIRROR),

		keel.panel('nozzles', SIDE, [at(0.12), at(0.88)], [0.46, 0.94], 0.002),
		...[0.05, 0.95].map((share) =>
			box('hull', [0.153, at(share), -0.108], [0.02, 0.02, 0.126], { bevel: 0.003 })
		),
		...steps(5).map((share) =>
			box('plating', [0.1505, at(0.17 + share * 0.66), -0.108], [0.006, 0.005, 0.11], nearBoth)
		),
		...[0.22, 0.5, 0.78].map((share) =>
			box('windows', [0.152, at(share), -0.052], [0.006, 0.024, 0.006], LAMP)
		)
	];
}

function locker(aft: number, i: number, slots: Slot[], mixed: boolean): ModelPart[] {
	const y = aft + PITCH / 2;
	const paints: Paint[] = ['trim', 'crates', 'otherCrates'];
	return [
		...[1, -1].flatMap((side, n) => {
			const slot = slots[i * 2 + n];
			if (!slot.aboard) return [];
			const paint = mixed ? slot.paint : paints[(i + n) % 3];
			return onSide(stow({ ...slot, paint }, [0.194, y, -0.09], [0.072, 0.118, 0.068]), side);
		}),
		...[-0.066, 0.066].flatMap((off) => [
			box('trim', [0.19, y + off, -0.13], [0.09, 0.009, 0.009]),
			beam('plating', [0.15, y + off, -0.165], [0.228, y + off, -0.134], 0.0045, 0.0045, MIRROR),
			box('crates', [0.234, y + off, -0.122], [0.006, 0.013, 0.026], nearBoth)
		]),
		box('plating', [0.232, y, -0.131], [0.007, 0.135, 0.007])
	];
}

function frame(y: number, i: number): ModelPart[] {
	const [half, reach] = [HOLD.wall - 0.002, 0.009];
	const span: Span = i === 0 ? [y, y + half] : i === BAYS ? [y - half, y] : [y - half, y + half];
	const inner = span.map((end) => blend(y, end, 0.55)) as Span;
	const middle = (span[0] + span[1]) / 2;
	return [
		box(
			'plating',
			[0, middle, (ROOF_Z + HOLD.floor) / 2],
			[HOLD.half * 2, span[1] - span[0], ROOF_Z - HOLD.floor]
		),
		box('hull', [0, middle, ROOF_Z + 0.004], [ROOF * 2 + 0.006, span[1] - span[0], 0.013], {
			bevel: 0.003
		}),
		box('trim', [0, middle, ROOF_Z + 0.0105], [0.15, (span[1] - span[0]) * 0.3, 0.004]),
		...[0.03, 0.062, 0.09].map((x) =>
			box(
				x === 0.09 ? 'crates' : 'plating',
				[x, middle, ROOF_Z + 0.011],
				[0.013, (span[1] - span[0]) * 0.62, 0.007],
				nearBoth
			)
		),
		box('windows', [0.047, middle, ROOF_Z + 0.013], [0.006, 0.006, 0.004], NEAR_LAMP),
		shell.slab('hull', SLOPE, span, [-0.02, 0.99], reach),
		shell.panel('trim', SLOPE, inner, [0.0, 0.5], [reach - 0.001, reach + 0.003]),
		shell.panel('nozzles', SLOPE, inner, [0.58, 0.9], [reach - 0.001, reach + 0.0015], nearBoth),
		ledge.slab('plating', SLOPE, span, [0, 1], 0.007),
		ledge.slab('plating', SIDE, span, [0, 1], 0.007)
	];
}

function windowLine(): ModelPart[] {
	const rim = (y: number) => shell.spot(2, y, 1);
	const strip = (color: Paint, ys: number[], out: Span, z: Span, more: More = MIRROR) =>
		ys.slice(1).map((y, i) => {
			const loop = (at: number): Point[] => {
				const [x, , low] = rim(at);
				return [
					[x + out[0], at, low + z[0]],
					[x + out[1], at, low + z[0]],
					[x + out[1], at, low + z[1]],
					[x + out[0], at, low + z[1]]
				];
			};
			return solid(color, loop(ys[i]), loop(y), { ...SMOOTH, ...more });
		});
	const stops = [REAR, ...BOW.map(([y]) => y).toReversed()];
	const count = 92;
	const lamps = steps(count).flatMap((share, n) => {
		const y = blend(REAR + 0.01, 0.905, share);
		if (n % 9 === 4) return [];
		return strip(
			'windows',
			[y, y + (n % 3 ? 0.0105 : 0.0065)],
			[0, 0.0042],
			[-0.0065, -0.0125],
			LAMP
		);
	});
	return [
		...strip('nozzles', stops, [-0.012, 0.0015], [0.004, -0.02]),
		...strip('trim', stops, [-0.012, 0.007], [-0.0175, -0.022]),
		...strip('hull', stops, [-0.012, 0.007], [0.006, 0.0]),
		...lamps
	];
}

function bow(foot: number): ModelPart[] {
	const stops = BOW.map(([y]) => y);
	const inside = stops.map((y, i) =>
		i === 0 ? y - 0.003 : i === stops.length - 1 ? y + 0.003 : y
	);
	const nose = hulk(
		BOW.map(([y, half, rim, roof]): Section => [y, -half, half, rim, roof]),
		[0.153, 0.153, 0.93, 0]
	);
	const ridge = (y: number) => nose.spot(TOP, y, 1, 0.006);
	const prong = (y: number, [inner, outer]: Span, [low, high]: Span): Point[] => [
		[inner, y, low],
		[outer, y, low + 0.008],
		[outer, y, high - 0.008],
		[inner, y, high]
	];
	return [
		...nose.body('plating', false),
		...nose.cladding(111, TOP, inside, [0.63, 0.99], 0.007),
		...nose.cladding(112, SLOPE, inside, [0.02, 0.5, 0.98], 0.007),
		...keel.body('plating', false),
		...keel.cladding(113, SIDE, [0.925, 0.85, 0.78, 0.7, 0.605], [0.02, 0.5, 0.97], 0.006),
		...keel.fixtures(114, SIDE, [0.62, 0.84], [0.3, 0.7], 4, 0.0065),

		...stops
			.slice(1)
			.flatMap((aft, i) => [
				nose.panel('nozzles', TOP, [aft, stops[i]], [0.385, 0.615], 0.002, SMOOTH),
				nose.panel('trim', TOP, [aft, stops[i]], [0.61, 0.632], 0.0125),
				beam('trim', ridge(aft), ridge(stops[i]), 0.0042, 0.0042, MIRROR)
			]),
		...steps(25).map((share, n) =>
			nose.slab(
				n % 6 === 3 ? 'crates' : 'hull',
				TOP,
				[0.618 + share * 0.29, 0.6255 + share * 0.29],
				[0.4, 0.6],
				0.0095,
				SMOOTH
			)
		),
		...steps(8).map((share) =>
			nose.panel(
				'windows',
				TOP,
				[0.6275 + share * 0.27, 0.6295 + share * 0.27],
				[0.645, 0.69],
				0.009,
				NEAR_LAMP
			)
		),
		...[TOP, SLOPE].map((face) =>
			nose.panel('faction', face, [0.713, 0.737], [face ? 0.02 : 0.65, 0.97], [0.004, 0.0118])
		),
		...steps(3).map((share) =>
			nose.panel(
				'crates',
				SLOPE,
				[0.838 + share * 0.036, 0.848 + share * 0.036],
				[0.04, 0.96],
				[0.004, 0.0108],
				PAINTED
			)
		),

		solid(
			'plating',
			prong(0.88, [0.03, 0.106], [-0.152, -0.056]),
			prong(0.966, [0.036, 0.084], [-0.14, -0.084]),
			PAINTED
		),
		solid(
			'plating',
			prong(0.965, [0.038, 0.08], [-0.136, -0.088]),
			prong(0.986, [0.044, 0.068], [-0.126, -0.098]),
			PAINTED
		),
		...(
			[
				['hull', 0.892, 0.917],
				['hull', 0.921, 0.94],
				['crates', 0.944, 0.96]
			] as const
		).flatMap(([color, aft, fore]) => {
			const slope = (y: number) => blend(-0.056, -0.084, (y - 0.88) / 0.086);
			const wide = (y: number) => blend(0.099, 0.079, (y - 0.88) / 0.086);
			const loop = (lift: number): Point[] => [
				[0.04, aft, slope(aft) + lift],
				[wide(aft), aft, slope(aft) - 0.0055 + lift],
				[wide(fore), fore, slope(fore) - 0.0055 + lift],
				[0.04, fore, slope(fore) + lift]
			];
			return [
				solid(color, loop(-0.003), loop(0.0055), PAINTED),
				box(
					'trim',
					[0.047, (aft + fore) / 2, slope((aft + fore) / 2) + 0.005],
					[0.004, fore - aft - 0.008, 0.003],
					nearBoth
				)
			];
		}),
		...[-0.13, -0.11, -0.09].map((z) =>
			box('trim', [0.058, 0.978, z], [0.036, 0.008, 0.004], nearBoth)
		),
		box('nozzles', [0, 0.915, -0.105], [0.075, 0.05, 0.08]),
		...steps(4).map((share) =>
			box('plating', [0, 0.942, -0.135 + share * 0.062], [0.066, 0.008, 0.005])
		),
		...steps(3).map((share) =>
			box('windows', [0, 0.942, -0.127 + share * 0.047], [0.05, 0.004, 0.006], LIT)
		),
		beam('trim', [0.016, 0.93, -0.1], [0.016, 1, -0.1], 0.0036, 0.0018, MIRROR),
		beam('trim', [0.054, 0.96, -0.084], [0.054, 0.998, -0.08], 0.0024, 0.001, nearBoth),

		...hull('plating', [
			[
				0.72,
				[
					[0.09, -0.185],
					[0.05, -0.215]
				]
			],
			[
				0.905,
				[
					[0.075, -0.13],
					[0.04, -0.19]
				]
			]
		]),
		...fin(foot)
	];
}

function fin(foot: number): ModelPart[] {
	const [top, tall] = [-0.12, -0.12 - foot];
	const [rear, front] = [0.8, 0.952];
	const spot = (x: number, down: number, ahead: number): Point => [
		x,
		blend(blend(rear, 0.885, down), blend(front, 0.965, down), ahead),
		top - tall * down
	];
	const piece = (
		color: Paint,
		half: number,
		[from, to]: Span,
		[back, fore]: Span,
		more: More = {}
	) => {
		const side = (x: number) => [
			spot(x, from, back),
			spot(x, from, fore),
			spot(x, to, fore),
			spot(x, to, back)
		];
		return solid(color, side(-half), side(half), { ...SMOOTH, ...more });
	};
	return [
		piece('plating', 0.02, [0, 1], [0, 1]),
		...[0.3, 0.52, 0.74].map((down) =>
			piece('hull', 0.0245, [down + 0.01, down + 0.2], [0.06, 0.55])
		),
		piece('hull', 0.0245, [0.31, 0.72], [0.59, 0.92]),
		piece('faction', 0.0245, [0.75, 0.94], [0.59, 0.92]),
		piece('trim', 0.0265, [0.95, 1.02], [-0.03, 1.03]),
		piece('trim', 0.0225, [0.2, 0.96], [-0.03, 0.03]),
		...steps(4).map((share) =>
			piece('nozzles', 0.0262, [0.35 + share * 0.3, 0.375 + share * 0.3], [0.63, 0.88], near)
		),
		...steps(6).map((share) => {
			const [, y, z] = spot(0, 0.32 + share * 0.56, 1);
			return box('windows', [0, y + 0.001, z], [0.007, 0.005, 0.008], LIT);
		}),
		beam('trim', spot(0, 1, 0.5), [0, 0.92, foot - 0.07], 0.0035, 0.001)
	];
}

function bridge(): ModelPart[] {
	const parts: ModelPart[] = [];
	const decks: [wide: number, fore: number, aft: number, foot: number][] = [
		[0.088, -0.775, -0.862, 0.246],
		[0.074, -0.784, -0.858, 0.268],
		[0.1, -0.776, -0.838, 0.29]
	];
	for (const [n, [wide, fore, aft, foot]] of decks.entries()) {
		const loop = (grow: number, z: number): Point[] => [
			[-wide - grow, aft - grow, z],
			[-wide - grow, fore - 0.022, z],
			[-wide * 0.62, fore + grow, z],
			[wide * 0.62, fore + grow, z],
			[wide + grow, fore - 0.022, z],
			[wide + grow, aft - grow, z]
		];
		const top = foot + 0.021;
		parts.push(
			solid('hull', loop(0, foot), loop(-0.002, top)),
			solid('plating', loop(0.004, top - 0.003), loop(0.002, top + 0.002)),
			solid('trim', loop(0.0055, foot - 0.001), loop(0.0055, foot + 0.0015), near),
			...panes(
				[wide * 0.6, fore + 0.0006, foot + 0.005],
				[-wide * 0.6, fore + 0.0006, foot + 0.005],
				[0, -0.0014, 0.012],
				[Math.round(wide * 130), 1],
				{ seed: 21 + n, dark: 0.12 }
			),
			...panes(
				[wide + 0.0004, fore - 0.024, foot + 0.005],
				[wide * 0.63, fore - 0.001, foot + 0.005],
				[-0.0008, -0.0008, 0.012],
				[4, 1],
				{ seed: 31 + n, dark: 0.2, mirror: true }
			),
			...panes(
				[wide + 0.0006, aft + 0.004, foot + 0.006],
				[wide + 0.0006, fore - 0.026, foot + 0.006],
				[-0.0012, 0, 0.0095],
				[Math.round((fore - aft) * 90), 1],
				{ seed: 41 + n, dark: 0.35, mirror: true }
			)
		);
	}
	const roof = 0.313;
	return [
		...parts,
		box('hull', [0, -0.81, roof], [0.13, 0.044, 0.006], { bevel: 0.002 }),
		box('nozzles', [0, -0.814, roof + 0.003], [0.07, 0.026, 0.004], { surface: 'radiator' }),
		box('crates', [0.082, -0.808, roof + 0.001], [0.014, 0.05, 0.003], nearBoth),
		...director(0.05, -0.808, roof + 0.008, 0.012),
		...railing(
			[
				[0.097, -0.835, roof],
				[0.097, -0.8, roof],
				[0.06, -0.779, roof],
				[0, -0.779, roof]
			],
			0.006
		)
	];
}

/** The outline of the whole stern seen from behind, right half, clockwise from the top. */
const STERN: Span[] = [
	[0, 0.246],
	[0.1, 0.246],
	[0.164, 0.045],
	[0.184, 0.045],
	[0.214, 0.026],
	[0.214, -0.04],
	[0.188, -0.058],
	[0.167, -0.058],
	[0.164, -0.16],
	[0.118, -0.248],
	[0, -0.248]
];
/** Where the stern's back wall stands, inside the rim that runs on to the end. */
const STERN_WALL = -0.815;
const STERN_END = -0.95;
const MAIN = { radius: 0.082, heights: [0.113, -0.121] };
const TRIM = { x: 0.178, y: -0.892, z: -0.007, radius: 0.022 };

/**
 * A wall along the stern's outline from `back` to `front`, between `outer` and `inner`, measured
 * inward from the outline.
 */
function rim(
	color: Paint,
	[back, front]: Span,
	[outer, inner]: Span,
	more: More = {}
): ModelPart[] {
	return STERN.slice(1).map((b, i) => {
		const a = STERN[i];
		const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
		const length = Math.hypot(dx, dz);
		const [nx, nz] = [dz / length, -dx / length];
		const quad = (y: number): Point[] => [
			[a[0] + nx * outer, y, a[1] + nz * outer],
			[b[0] + nx * outer, y, b[1] + nz * outer],
			[b[0] + nx * inner, y, b[1] + nz * inner],
			[a[0] + nx * inner, y, a[1] + nz * inner]
		];
		return solid(color, quad(back), quad(front), { ...both, ...more });
	});
}

function stern(): ModelPart[] {
	const upper = hulk(
		[
			[-0.745, -0.158, 0.158, 0.03, 0.216],
			[-0.775, -0.166, 0.166, 0.03, 0.246],
			[STERN_END, -0.166, 0.166, 0.03, 0.246]
		],
		[0.199, 0.199, 0.93, 0]
	);
	const deck = hulk(
		[
			[-0.7, 0.13, 0.2, -0.042, 0.044],
			[-0.755, 0.13, 0.214, -0.058, 0.045],
			[STERN_END, 0.13, 0.214, -0.058, 0.045]
		],
		[0.02, 0.35, 0.19, 0.18]
	);
	const lower = hulk(
		[
			[-0.72, -0.15, 0.15, -0.222, 0],
			[-0.77, -0.166, 0.166, -0.248, 0],
			[STERN_END, -0.166, 0.166, -0.248, 0]
		],
		[0.145, 0.145, 0.1, 0.355]
	);
	const walls = (y: number): [number, Span[]] => [y, STERN.slice(1, -1)];
	const back = -0.946;
	const fence = (share: number): Point => upper.spot(TOP, blend(-0.94, -0.875, share), 0.99, 0.008);
	return [
		...hull('plating', [
			[
				-0.72,
				[
					[0.1, 0.205],
					[0.15, 0.05],
					[0.148, -0.19],
					[0.1, -0.22]
				]
			],
			[
				-0.775,
				[
					[0.1, 0.24],
					[0.164, 0.045],
					[0.164, -0.16],
					[0.118, -0.245]
				]
			]
		]),
		...hull('plating', [
			[
				STERN_WALL,
				[
					[0.1, 0.244],
					[0.162, 0.045],
					[0.162, -0.16],
					[0.118, -0.246]
				]
			],
			[
				-0.775,
				[
					[0.1, 0.244],
					[0.162, 0.045],
					[0.162, -0.16],
					[0.118, -0.246]
				]
			]
		]),
		solid(
			'plating',
			[
				[0.15, STERN_WALL, 0.043],
				[0.184, STERN_WALL, 0.043],
				[0.212, STERN_WALL, 0.026],
				[0.212, STERN_WALL, -0.04],
				[0.188, STERN_WALL, -0.056],
				[0.15, STERN_WALL, -0.056]
			],
			[
				[0.15, -0.755, 0.043],
				[0.184, -0.755, 0.043],
				[0.212, -0.755, 0.026],
				[0.212, -0.755, -0.04],
				[0.188, -0.755, -0.056],
				[0.15, -0.755, -0.056]
			],
			MIRROR
		),
		solid(
			'plating',
			[
				[0.15, -0.755, 0.043],
				[0.184, -0.755, 0.043],
				[0.212, -0.755, 0.026],
				[0.212, -0.755, -0.04],
				[0.188, -0.755, -0.056],
				[0.15, -0.755, -0.056]
			],
			[
				[0.15, -0.72, 0.04],
				[0.175, -0.72, 0.04],
				[0.196, -0.72, 0.024],
				[0.196, -0.72, -0.036],
				[0.18, -0.72, -0.04],
				[0.15, -0.72, -0.04]
			],
			MIRROR
		),

		...upper.cladding(121, TOP, [-0.87, back], [0.5, 0.74, 1], 0.007),
		...upper.cladding(122, TOP, [-0.78, -0.866], [0.8, 1], 0.006),
		...upper.cladding(123, SLOPE, [-0.778, -0.84, -0.892, back], [0, 0.34, 0.68, 0.99], 0.008),
		...upper.fixtures(124, SLOPE, [-0.94, -0.79], [0.15, 0.8], 5, 0.0085),
		...upper.fixtures(125, TOP, [-0.94, -0.878], [0.6, 0.9], 3, 0.0075),
		...deck.cladding(126, TOP, [-0.76, -0.8, -0.86, back], [0.62, 1], 0.004),
		...deck.cladding(127, SLOPE, [-0.76, -0.85, back], [0, 1], 0.005),
		...deck.cladding(128, SIDE, [-0.76, -0.82, -0.885, back], [0, 1], 0.007),
		...deck.fixtures(129, SIDE, [-0.94, -0.77], [0.3, 0.7], 4, 0.0075),
		...lower.cladding(130, SIDE, [-0.775, -0.86, back], [0.3, 0.62, 0.98], 0.006),
		...lower.cladding(131, UNDER, [-0.775, -0.86, back], [0.02, 0.5], 0.005),
		upper.panel('faction', SLOPE, [-0.905, -0.885], [0, 0.99], [0.004, 0.0122]),
		...railing(steps(5).map(fence)),

		...steps(5).map((share) => {
			const y = blend(-0.93, -0.8, share);
			const [root, tip] = [upper.spot(SLOPE, y, 0.08, 0.004), upper.spot(SLOPE, y, 0.52, 0.004)];
			const face = (at: number): Point[] => [
				[root[0], at, root[2]],
				[tip[0], at, tip[2]],
				[tip[0] + 0.016, at - 0.012, tip[2] + 0.008],
				[root[0] + 0.02, at - 0.012, root[2] + 0.004]
			];
			return solid('trim', face(y - 0.0022), face(y + 0.0022), MIRROR);
		}),

		// The back is set in behind a rim, so the drives sit in a recess that shows them whole.
		...rim('hull', [STERN_END, STERN_WALL + 0.004], [0, 0.014]),
		...rim('trim', [STERN_END - 0.002, STERN_END + 0.006], [-0.003, 0.009], SMOOTH),
		...rim('plating', [STERN_END - 0.003, STERN_END + 0.004], [0.006, 0.018]),
		...rim('windows', [STERN_WALL + -0.05, STERN_WALL - 0.045], [0.013, 0.017], LIT),
		...hull('nozzles', [walls(STERN_WALL - 0.003), walls(STERN_WALL + 0.002)]),
		box('plating', [0, STERN_WALL - 0.006, -0.004], [0.33, 0.012, 0.02], fine),
		...MAIN.heights.flatMap((z) =>
			[0.12, 0.38, 0.62, 0.88].map((share) => {
				const [across, up] = [Math.sin(share * Math.PI), Math.cos(share * Math.PI)];
				const at = (y: number, out: number): Point => [across * out, y, z + up * out];
				return beam(
					'trim',
					at(STERN_WALL, 0.114),
					at(STERN_WALL - 0.062, MAIN.radius * 1.12),
					0.0075,
					0.006,
					MIRROR
				);
			})
		),
		box(
			'plating',
			[TRIM.x, (STERN_WALL + TRIM.y) / 2, TRIM.z],
			[0.05, STERN_WALL - TRIM.y, 0.056],
			{ bevel: 0.008 }
		),
		...[-0.018, 0.018].map((off) =>
			box('crates', [TRIM.x, TRIM.y + 0.016, TRIM.z + off * 1.6], [0.034, 0.008, 0.003], nearBoth)
		),
		...steps(8).map((share) =>
			box('plating', [0, STERN_WALL - 0.004, -0.22 + share * 0.44], [0.2, 0.006, 0.004], near)
		),

		...bridge(),
		...[0.018, 0.054].map((x) =>
			lathe(
				'trim',
				[x, 0.222],
				[
					[-0.772, 0.011],
					[-0.748, 0.0125],
					[-0.742, 0.009],
					[-0.74, 0]
				],
				MIRROR
			)
		)
	];
}

/** A slim radar mast that narrows toward its end, with crossbars. A `height` below 0 hangs it under the ship. */
function mast(x: number, y: number, z: number, height: number): ModelPart[] {
	const more = { mirror: x !== 0 };
	const wide = Math.abs(height) * 0.055;
	return [
		beam('nozzles', [x, y, z], [x, y, z + height], wide, wide * 0.3, more),
		...[0.45, 0.62, 0.8].map((share) => {
			const reach = wide * 2.4 * (1.3 - share);
			const up = z + height * share;
			return beam('plating', [x, y - reach, up], [x, y + reach, up], wide * 0.22, undefined, {
				...more,
				...fine
			});
		})
	];
}

export const LONGHAUL: ShipDesign = {
	id: 'longhaul',
	name: 'Longhaul',
	maker: 'corran',
	tier: 5,
	description:
		'An armed freighter for routes that nobody insures. Its seven bays open along the back in port, so a crane can fill them all at once, and there’s a gun deck down each side for anyone who comes to look at what’s in them.',
	model: {
		finish: 2,
		colors: {
			hull: [0.092, 0.099, 0.11],
			plating: [0.03, 0.034, 0.041],
			trim: [0.4, 0.41, 0.42],
			nozzles: [0.013, 0.014, 0.018],
			glass: [0.02, 0.03, 0.045],
			windows: [1, 0.68, 0.32],
			crates: [0.62, 0.12, 0.028],
			otherCrates: [0.1, 0.19, 0.225]
		},
		details: {
			engine: engineType('Bells'),
			keel: { label: 'Keel fin', min: 0.6, max: 1.3, step: 0.05, start: 1 },
			open: { label: 'Bay doors open', min: 0, max: 1, step: 1, start: 0 },
			...CARGO.details
		},
		capacity: CARGO.capacity,
		build: ({ engine, keel: long, open, load, seed }) => {
			const main = capitalDrive(engine, [
				...MAIN.heights.map((z): [number, number, number, number] => [
					0,
					STERN_WALL + MAIN.radius * 0.22,
					z,
					MAIN.radius
				]),
				[TRIM.x, TRIM.y, TRIM.z, TRIM.radius]
			]);
			const slowing = retroDrive([
				[0.112, 0.8, -0.13, 0.007],
				[0.19, 0.648, -0.004, 0.006],
				[0.14, 0.66, -0.13, 0.007, true],
				[0.206, -0.745, -0.008, 0.007, true]
			]);
			const mixed = seed > 0;
			const holds = manifest({ load, seed }, BAYS, { own: 0.4 });
			const lockers = manifest({ load, seed }, BAYS * 2, { own: 0.3 });
			return {
				parts: [
					...ledge.body('plating'),
					...bays.flatMap((aft, i) => [
						...bay(aft, i, holds[i], mixed, open > 0),
						...locker(aft, i, lockers, mixed)
					]),
					...[...bays, FORE].flatMap(frame),
					...keel.cladding(
						115,
						UNDER,
						[...bays.toReversed(), FORE].sort((a, b) => b - a),
						[0.02, 0.35, 0.5],
						0.006
					),
					...keel.fixtures(116, UNDER, [-0.7, 0.56], [0.1, 0.4], 14, 0.0065),
					...windowLine(),
					plate('plating', octagon(0.158, 0.64, 0.018), [0.02, 0.043], { ...MIRROR, top: 0.94 }),
					...ledge.cladding(104, SIDE, [0.735, 0.665, 0.605], [0, 1], 0.004),
					...bow(-0.12 - 0.17 * long),
					...stern(),

					...mast(0.07, 0.606, ROOF_Z, 0.06),
					...mast(0.03, -0.925, 0.25, 0.13),
					...mast(0.012, -0.9, 0.25, 0.07),
					...mast(0.06, 0.62, -0.19, -0.1),
					...mast(0, -0.66, -0.215, -0.12),

					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.218, -0.8, 0.02, 0.16),
					...sideLights(0.19, 0.625, 0.022, 0.12)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.158, 0.64, 0.045),
					turrets: [
						...bays
							.map((aft) => aft + PITCH / 2)
							.toReversed()
							.flatMap((y) => pair(0.178, y, 0.0525)),
						...pair(0.194, -0.83, 0.05),
						...pair(0.055, 0.655, 0.21),
						...pair(0.075, -0.905, 0.254)
					]
				},
				turning: [
					{
						parts: [
							box('trim', [0, -0.822, 0.328], [0.006, 0.006, 0.026]),
							box('hull', [0, -0.822, 0.344], [0.062, 0.006, 0.013], { bevel: 0.0015 }),
							box('nozzles', [0, -0.8185, 0.344], [0.055, 0.002, 0.009])
						],
						at: [0, -0.822],
						speed: 0.6
					}
				],
				bellyShade: true,
				panels: 2
			};
		}
	}
};
