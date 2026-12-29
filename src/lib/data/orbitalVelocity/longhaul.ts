import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import { CARGO, manifest, onSide, stow, UNLIT, type Slot } from './loads';
import {
	block,
	bothSides,
	engineType,
	lathe,
	MIRROR,
	pair,
	plate,
	retroDrive,
	sideLights,
	type ShipDesign
} from './shipParts';
import {
	beam,
	blend,
	both,
	fine,
	fineBoth,
	solid,
	spike,
	type More,
	type Paint,
	type Point
} from './solidParts';

type Span = [number, number];
/** A slice across the ship: its place along y, and the right half of its outline as x and z, from the top down. */
type Slice = [y: number, right: Span[]];

const LIT = { light: 'steady' } as const;
/** Smooth paint, as the crate colors are rough on solid parts. */
const SMOOTH = { surface: undefined };
const PAINTED = { ...both, ...SMOOTH };

/** The hull is built in equal lengths between these two. */
const SEGMENTS = 7;
const REAR = -0.74;
const FORE = 0.6;
const PITCH = (FORE - REAR) / SEGMENTS;
/** The flat front of the bow. */
const FRONT = 0.93;
/** Half the width of the roof's flat part, of its edge, and of the shell's lower rim. */
const ROOF = 0.082;
const EAVE = 0.108;
const RIM = 0.15;
const RIM_Z = 0.068;
const ROOF_Z = 0.205;

/** The bow from the side: where the roof and the shell's lower rim are at each y. */
const BOW: [y: number, roof: number, rim: number][] = [
	[FORE, ROOF_Z, RIM_Z],
	[0.66, 0.202, 0.06],
	[0.72, 0.188, 0.04],
	[0.775, 0.163, 0.013],
	[0.825, 0.126, -0.018],
	[0.868, 0.08, -0.05],
	[0.9, 0.034, -0.074],
	[0.92, -0.008, -0.088],
	[FRONT, -0.045, -0.095]
];

/** The gun ledge along both sides, from above. */
const LEDGE: Span[] = [
	[0.15, 0.046],
	[0.194, 0.027],
	[0.198, -0.022],
	[0.172, -0.042]
];

const segments = Array.from({ length: SEGMENTS }, (_, i) => REAR + PITCH * i);

/** How much narrower the ship is toward the front of the bow. */
const taper = (y: number) => 1 - 0.33 * Math.max(0, (y - FORE) / (FRONT - FORE)) ** 1.7;

/** A hull joined from slices across the ship. */
function loft(color: Paint, slices: Slice[], more: More = {}): ModelPart[] {
	const outline = ([y, right]: Slice) => bothSides(right).map(([x, z]): Point => [x, y, z]);
	return slices.slice(1).map((slice, i) => solid(color, outline(slices[i]), outline(slice), more));
}

const straight = (from: number, to: number, right: Span[]): Slice[] => [
	[from, right],
	[to, right]
];

const octagon = (x: number, y: number, r: number): Span[] =>
	Array.from({ length: 8 }, (_, i): Span => {
		const angle = ((i + 0.5) * Math.PI) / 4;
		return [x + r * Math.cos(angle), y + r * Math.sin(angle)];
	});

/** A drum on the side of the ship, pointing outward. */
function sideDrum(
	color: Paint,
	y: number,
	z: number,
	r: number,
	[from, to]: Span,
	more: More = both
) {
	const outline = (x: number) => octagon(y, z, r).map(([at, up]): Point => [x, at, up]);
	return solid(color, outline(from), outline(to), more);
}

/** A spot on the sloping side of the shell, from its eave at 0 to its rim at 1, `out` from the plating. */
const onShell = (y: number, down: number, out = 0): Point => [
	blend(EAVE, RIM, down) + out * 0.95,
	y,
	blend(ROOF_Z - 0.026, RIM_Z, down) + out * 0.35
];

/** A flat panel lying on the side of the shell. */
function shellPanel(
	color: Paint,
	[back, front]: Span,
	[top, low]: Span,
	out: number,
	more: More = both
) {
	const outline = (off: number) => [
		onShell(back, top, off),
		onShell(front, top, off),
		onShell(front, low, off),
		onShell(back, low, off)
	];
	return solid(color, outline(-0.004), outline(out), more);
}

/** A hatch hinged at its top edge, standing open over a dark hole. */
function flap(y: number): ModelPart[] {
	const [back, front] = [y - 0.017, y + 0.017];
	const outline = (off: number) => [
		onShell(back, 0.2, off),
		onShell(front, 0.2, off),
		onShell(front, 0.5, off + 0.017),
		onShell(back, 0.5, off + 0.017)
	];
	return [
		shellPanel('nozzles', [back - 0.002, front + 0.002], [0.2, 0.58], 0.001),
		solid('hull', outline(0.001), outline(0.005), both)
	];
}

/** One length of the hull, from the roof down to the belly. */
function segment(back: number, i: number): ModelPart[] {
	const [from, to] = [back + 0.0035, back + PITCH - 0.0035];
	const at = (share: number) => back + PITCH * share;
	const middle = at(0.5);
	const odd = i % 2 === 1;
	return [
		...loft(
			'hull',
			straight(from, to, [
				[ROOF, ROOF_Z],
				[EAVE, ROOF_Z - 0.026],
				[RIM, RIM_Z]
			])
		),
		...flap(at(0.3)),
		...flap(at(0.62)),
		shellPanel('plating', [at(0.06), at(0.17)], [0.1, 0.92], 0.0015, fineBoth),
		shellPanel('plating', [at(0.42), at(0.5)], [0.06, 0.4], 0.002, fineBoth),
		shellPanel('plating', [at(0.78), at(0.95)], odd ? [0.45, 0.92] : [0.08, 0.6], 0.002, fineBoth),
		shellPanel('crates', [at(0.1), at(0.9)], [0.012, 0.03], 0.002, { ...fineBoth, ...SMOOTH }),

		// The roof: raised pads, a radiator and hatches.
		block('plating', [0, middle, ROOF_Z], [0.05, PITCH * 0.86, 0.012], { bevel: 0.003 }),
		block('nozzles', [0, at(0.28), ROOF_Z + 0.007], [0.034, 0.05, 0.006], { surface: 'radiator' }),
		block('hull', [0, at(0.72), ROOF_Z + 0.008], [0.036, 0.044, 0.01], { bevel: 0.003 }),
		block('nozzles', [0.056, at(odd ? 0.34 : 0.6), ROOF_Z + 0.002], [0.026, 0.07, 0.01], {
			...MIRROR,
			bevel: 0.002
		}),
		block('plating', [0.055, at(odd ? 0.74 : 0.2), ROOF_Z + 0.001], [0.03, 0.034, 0.008], fineBoth),
		block('crates', [0.0775, middle, ROOF_Z], [0.004, PITCH * 0.9, 0.004], MIRROR),

		// The gun ledge, with a tub on top for a turret and a cannon on its side.
		...loft('hull', straight(from, to, LEDGE)),
		plate('crates', octagon(0.181, middle, 0.0225), [0.02, 0.05], { ...MIRROR, top: 0.94 }),
		plate('nozzles', octagon(0.181, middle, 0.017), [0.048, 0.053], MIRROR),
		sideDrum('crates', middle, -0.004, 0.0175, [0.194, 0.212], PAINTED),
		sideDrum('nozzles', middle, -0.004, 0.011, [0.208, 0.2145]),
		sideDrum('trim', middle, -0.004, 0.004, [0.212, 0.236]),
		...[
			[0.16, 0.36],
			[0.84, 0.64]
		].map(([a, b]) =>
			beam('trim', [0.2, at(a), -0.004], [0.2, at(b), -0.004], 0.0025, 0.0025, fineBoth)
		),
		block('plating', [0.199, at(0.24), 0.008], [0.008, 0.03, 0.022], fineBoth),
		block('nozzles', [0.199, at(0.77), 0.006], [0.008, 0.024, 0.024], fineBoth),
		...[
			[0.03, 0.36],
			[0.64, 0.97]
		].map(([a, b]) =>
			beam('crates', [0.1935, at(a), 0.0285], [0.1935, at(b), 0.0285], 0.0028, 0.0028, PAINTED)
		),

		// The machinery deck under it.
		...loft(
			'hull',
			straight(from, to, [
				[0.17, -0.03],
				[0.172, -0.092],
				[0.158, -0.098]
			])
		),
		sideDrum('crates', at(0.1), -0.062, 0.0085, [0.168, 0.18], PAINTED),
		block('plating', [0.173, at(0.32), -0.064], [0.008, 0.05, 0.04], MIRROR),
		block('nozzles', [0.173, at(0.72), -0.066], [0.006, 0.075, 0.034], MIRROR),
		...[0.56, 0.7, 0.84].flatMap((share) =>
			[-0.056, -0.076].map((z) =>
				sideDrum('crates', at(share), z, 0.0035, [0.174, 0.179], { ...fineBoth, ...SMOOTH })
			)
		),

		// The hold, set back under the decks, with lamps over its pods.
		...loft(
			'plating',
			straight(from, to, [
				[0.15, -0.09],
				[0.146, -0.195],
				[0.115, -0.222]
			])
		),
		...[0.06, 0.94].map((share) =>
			block('hull', [0.1475, at(share), -0.142], [0.012, 0.012, 0.1], MIRROR)
		),
		...[0.3, 0.68].flatMap((share) => [
			sideDrum('nozzles', at(share), -0.146, 0.0115, [0.145, 0.153]),
			sideDrum('otherCrates', at(share), -0.146, 0.007, [0.15, 0.158], { ...both, ...LIT })
		])
	];
}

/** A ball on a bracket. */
function sphere(x: number, y: number, z: number, r: number): ModelPart[] {
	const steps = 7;
	const profile = Array.from({ length: steps + 1 }, (_, i): Span => {
		const angle = (i / steps) * Math.PI;
		return [y - Math.cos(angle) * r, i % steps ? Math.sin(angle) * r : 0];
	});
	return [
		lathe('crates', [x, z], profile, { ...MIRROR, surface: 'rough' }),
		block('nozzles', [x - r * 0.6, y, z + r * 0.7], [r * 1.5, r * 0.7, r * 0.7], MIRROR)
	];
}

/** A long container slung out sideways in a frame, with a light at its end. */
const container = (x: number, y: number, z: number, r: number): ModelPart[] => [
	block('nozzles', [x, y, z], [r * 3, r * 1.5, r * 1.3], MIRROR),
	...[-1, 1].flatMap((s) =>
		[-1, 1].map((up) =>
			block(
				'crates',
				[x, y + s * r * 0.74, z + up * r * 0.6],
				[r * 3.1, r * 0.22, r * 0.22],
				MIRROR
			)
		)
	),
	...[0.6, -0.7].map((dx) =>
		block('crates', [x + r * dx, y, z + r * 0.68], [r * 0.24, r * 1.5, r * 0.16], MIRROR)
	),
	block('otherCrates', [x + r * 1.5, y, z], [r * 0.1, r * 1.1, r * 0.5], { ...MIRROR, ...LIT })
];

const rack = (y: number): ModelPart[] => [
	...[-0.043, 0.043].flatMap((off) => [
		block('nozzles', [0.216, y + off, -0.1], [0.094, 0.01, 0.01], MIRROR),
		beam('plating', [0.17, y + off, -0.074], [0.24, y + off, -0.1], 0.004, 0.004, fineBoth)
	]),
	block('crates', [0.262, y, -0.1], [0.006, 0.1, 0.012], MIRROR)
];

function outboard(slot: Slot, y: number, side: number, i: number, mixed: boolean): ModelPart[] {
	if (!slot.aboard) return [];
	const paint = mixed ? slot.paint : (['hull', 'crates', 'trim'] as const)[i % 3];
	return stow({ ...slot, paint }, [0.218 * side, y, -0.064], [0.08, 0.1, 0.062]);
}

/** The rows of cargo pods under the hold, three to a length, and more in the two bays below. */
function cargo(kind: number, load: number, seed: number): ModelPart[] {
	const pod = kind ? container : sphere;
	const pods = manifest({ load, seed }, SEGMENTS * 6);
	const slung = manifest({ load, seed }, SEGMENTS * 2, { own: 0.25, paints: UNLIT });
	const end: Span[] = [
		[0.09, -0.21],
		[0.084, -0.232]
	];
	const full: Span[] = [
		[0.104, -0.21],
		[0.092, -0.262]
	];
	return [
		...segments.flatMap((back, i) =>
			[0.2, 0.5, 0.8].flatMap((share, j) => {
				const parts = pod(0.155, back + PITCH * share, -0.196, 0.0245);
				return [1, -1].flatMap((side, n) =>
					pods[(i * 3 + j) * 2 + n].aboard ? onSide(parts, side) : []
				);
			})
		),
		...segments.flatMap((back, i) => [
			...rack(back + PITCH / 2),
			...[1, -1].flatMap((side, n) => outboard(slung[i * 2 + n], back + PITCH / 2, side, i, !!seed))
		]),
		...[0.1, -0.47].flatMap((y) => [
			...loft('hull', [
				[y - 0.15, end],
				[y - 0.12, full],
				[y + 0.12, full],
				[y + 0.15, end]
			]),
			...[-0.1, 0.1].map((dy) =>
				block('crates', [0.1, y + dy, -0.24], [0.012, 0.014, 0.034], MIRROR)
			),
			...[-0.034, 0.034].flatMap((dy) => sphere(0.096, y + dy, -0.25, 0.029))
		])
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

/** Half the length of a solar pane along the ship, and how far it reaches out. */
const PANE_HALF = 0.024;
const PANE_REACH = 0.066;

/** A framed solar pane on two arms, tilted down by `slope` radians. `root` is the x and z of its inner edge. */
function pane(y: number, root: Span, slope: number, size = 1): ModelPart[] {
	const [half, reach] = [PANE_HALF * size, PANE_REACH * size];
	const [out, down] = [Math.cos(slope), Math.sin(slope)];
	/** A flat piece between two places along the ship and two going out, as shares of the pane. */
	const piece = (color: Paint, along: Span, across: Span, thick: number, more: More = {}) => {
		const face = (off: number) =>
			[
				[along[0], across[0]],
				[along[1], across[0]],
				[along[1], across[1]],
				[along[0], across[1]]
			].map(([at, share]): Point => [
				root[0] + share * reach * out + off * down,
				y + (at * 2 - 1) * half,
				root[1] - share * reach * down + off * out
			]);
		return solid(color, face(-thick), face(thick), { ...both, ...more });
	};
	const [columns, rows] = [3, 4];
	const [from, to] = [0.07, 0.93];
	/** Where one of `count` cells starts and ends, with a gap on both sides. */
	const cell = (i: number, count: number): Span => {
		const step = (to - from) / count;
		return [from + step * (i + 0.07), from + step * (i + 0.93)];
	};
	return [
		...[0.25, 0.75].map((at) => piece('nozzles', [at - 0.05, at + 0.05], [-0.25, 0.05], 0.002)),
		piece('nozzles', [0.02, 0.98], [0.02, 0.98], 0.001),
		piece('trim', [0, from], [0, 1], 0.0024),
		piece('trim', [to, 1], [0, 1], 0.0024),
		piece('trim', [from, to], [0, 0.05], 0.0024),
		piece('trim', [from, to], [0.95, 1], 0.0024),
		...Array.from({ length: columns * rows }, (_, i) =>
			piece('glass', cell(i % columns, columns), cell(Math.floor(i / columns), rows), 0.0018, {
				gloss: 0.6
			})
		)
	];
}

/** How wide the shell is at its lower rim, and how high that is. */
function rimAt(y: number): Span {
	if (y <= FORE) return [RIM, RIM_Z];
	const i = BOW.findIndex(([at]) => at >= y);
	const [a, b] = [BOW[i - 1], BOW[i]];
	const share = (y - a[0]) / (b[0] - a[0]);
	return [RIM * blend(taper(a[0]), taper(b[0]), share), blend(a[2], b[2], share)];
}

/** The lit line and its bright sill, along the lower rim of the shell and down around the bow. */
function windowLine(): ModelPart[] {
	const strip = ([top, low]: Span, grow: number) =>
		[REAR, ...BOW.map(([y]) => y)].map((y): Slice => {
			const [half, z] = rimAt(y);
			return [
				y,
				[
					[half + grow - 0.003, z + top],
					[half + grow, z + low]
				]
			];
		});
	const lamp = (from: number, to: number) => {
		const corners = (y: number, out: number): Point[] => {
			const [half, z] = rimAt(y);
			return [
				[half + out, y, z - 0.005],
				[half + out + 0.001, y, z - 0.0145]
			];
		};
		const face = (out: number) => [...corners(from, out), ...corners(to, out).reverse()];
		return solid('windows', face(0), face(0.0045), { ...both, ...LIT });
	};
	const around = Math.floor((FRONT - FORE - 0.02) / 0.026);
	return [
		...loft('nozzles', strip([0.002, -0.02], 0.002)),
		...loft('crates', strip([-0.019, -0.026], 0.0075), SMOOTH),
		// In pairs of a long and a short one, closer together around the bow.
		...segments.flatMap((back) =>
			Array.from({ length: 5 }, (_, i) => back + PITCH * (0.05 + i * 0.19)).flatMap((y) => [
				lamp(y, y + 0.015),
				lamp(y + 0.018, y + 0.027)
			])
		),
		...Array.from({ length: around }, (_, i) => FORE + 0.008 + i * 0.026).map((y) =>
			lamp(y, y + 0.019)
		)
	];
}

/** A flat panel on the side of the jaw, with its top edge from `back` to `front`. */
function jawPanel(color: Paint, [back, front]: Span, top: Span, low: number, out: number) {
	const spot = (y: number, z: number, off: number): Point => [RIM * taper(y) - 0.004 + off, y, z];
	const outline = (off: number) => [
		spot(back, top[0], off),
		spot(back, low, off),
		spot(front, low, off),
		spot(front, top[1], off)
	];
	return solid(color, outline(0), outline(out), PAINTED);
}

/** The bow: the shell curving over and down to a flat front, a jaw under it, and the long keel fin. */
function bow(keel: number, panes: number): ModelPart[] {
	const eave = ([y, roof, rim]: (typeof BOW)[number]): Span => [
		EAVE * taper(y),
		roof - Math.min(0.026, (roof - rim) * 0.35)
	];
	/** The bright line where the roof meets the side. */
	const edge = (slice: (typeof BOW)[number]): Point[] => {
		const [y, roof] = slice;
		const [x, z] = eave(slice);
		return [
			[blend(ROOF * taper(y), x, 0.45), y, blend(roof, z, 0.45) + 0.003],
			[x + 0.0035, y, z + 0.001],
			[x + 0.0045, y, z - 0.007],
			[x - 0.012, y, z - 0.012]
		];
	};
	/** The raised spine down the middle of the roof. */
	const spine = ([y, roof]: (typeof BOW)[number]): Point[] => {
		const half = 0.034 * taper(y);
		return [
			[-half, y, roof - 0.008],
			[half, y, roof - 0.008],
			[half * 0.86, y + 0.002, roof + 0.007],
			[-half * 0.86, y + 0.002, roof + 0.007]
		];
	};
	return [
		...loft(
			'hull',
			BOW.map((slice): Slice => {
				const [y, roof, rim] = slice;
				return [y, [[ROOF * taper(y), roof], eave(slice), [RIM * taper(y), rim]]];
			})
		),
		...loft(
			'hull',
			BOW.map(([y, , rim]): Slice => {
				const half = RIM * taper(y);
				return [
					y,
					[
						[half - 0.003, rim - 0.022],
						[half - 0.004, -0.126],
						[half - 0.024, blend(-0.165, -0.15, (y - FORE) / (FRONT - FORE))]
					]
				];
			})
		),
		...BOW.slice(2).map((slice, i) => solid('crates', edge(BOW[i + 1]), edge(slice), PAINTED)),
		...BOW.slice(2).map((slice, i) =>
			solid(i === 3 ? 'nozzles' : 'plating', spine(BOW[i + 1]), spine(slice))
		),
		block('crates', [0, 0.69, 0.204], [0.03, 0.05, 0.014], { front: [0.8, 0.8], drop: 0.008 }),
		block('windows', [0, 0.72, 0.196], [0.022, 0.006, 0.01], LIT),

		// The front, with a lit slit down the middle.
		block('nozzles', [0, FRONT, -0.095], [0.05, 0.012, 0.1]),
		...Array.from({ length: 6 }, (_, i) =>
			block('windows', [0, FRONT + 0.007, -0.053 - i * 0.0165], [0.007, 0.004, 0.012], LIT)
		),

		// The chin that the fin hangs from.
		solid(
			'hull',
			[
				[-0.082, 0.74, -0.15],
				[0.082, 0.74, -0.15],
				[0.066, 0.925, -0.13],
				[-0.066, 0.925, -0.13]
			],
			[
				[-0.046, 0.82, -0.222],
				[0.046, 0.82, -0.222],
				[0.05, 0.915, -0.222],
				[-0.05, 0.915, -0.222]
			]
		),
		sideDrum('nozzles', 0.885, -0.19, 0.014, [0.04, 0.062]),
		sideDrum('trim', 0.885, -0.19, 0.008, [0.05, 0.065]),
		sideDrum('nozzles', 0.85, -0.14, 0.011, [0.09, 0.106]),
		...fin(-0.12 - 0.24 * keel),

		jawPanel('crates', [0.752, 0.86], [-0.088, -0.098], -0.128, 0.007),
		jawPanel('faction', [0.7, 0.735], [-0.03, -0.03], -0.07, 0.004),
		block('plating', [0, 0.67, -0.17], [0.22, 0.14, 0.04], { bevel: 0.01 }),
		...[0.625, 0.655, 0.685].map((y) =>
			sideDrum('otherCrates', y, -0.174, 0.0075, [0.1, 0.116], { ...both, ...LIT })
		),
		...[0.695, 0.765].flatMap((y) => pane(y, [0.115, -0.172], 0.75, panes)),

		// Long aerials reaching forward.
		...[
			[0.03, 0.88, 0.05],
			[0.045, 0.91, -0.085],
			[0.03, 0.9, -0.2]
		].map(([x, y, z]) => beam('trim', [x, y, z], [x, 1, z + 0.006], 0.0035, 0.0012, both))
	];
}

/** The keel fin under the bow, down to its spike. `foot` is how low its lower edge is. */
function fin(foot: number): ModelPart[] {
	const piece = (
		color: Paint,
		half: number,
		[back, front]: Span,
		[top, low]: Span,
		slant = 0,
		more: More = {}
	) => {
		const side = (x: number): Point[] => [
			[x, back, top],
			[x, front, top],
			[x, front, low],
			[x, back + slant * 0.4, low + slant]
		];
		return solid(color, side(-half), side(half), more);
	};
	return [
		piece('hull', 0.027, [0.868, 0.958], [-0.1, foot], 0.016),
		piece('plating', 0.0295, [0.875, 0.94], [-0.17, -0.18]),
		piece('crates', 0.0295, [0.872, 0.96], [foot + 0.012, foot - 0.002], 0.008, SMOOTH),
		piece('nozzles', 0.012, [0.95, 0.96], [-0.15, foot + 0.02]),
		piece('faction', 0.0285, [0.895, 0.93], [foot + 0.085, foot + 0.045]),
		...Array.from({ length: 5 }, (_, i) =>
			block('windows', [0, 0.96, -0.165 - i * 0.0165], [0.007, 0.006, 0.012], LIT)
		),
		spike('nozzles', [0, 0.92, foot + 0.01], [0, 0.915, foot - 0.13], 0.011),
		beam('trim', [0, 0.905, foot - 0.05], [0, 0.932, foot - 0.05], 0.002, 0.002, fine)
	];
}

/** A small command tower: a neck, one lit deck that hangs over it, and an aerial. */
const bridge = (y: number): ModelPart[] => [
	block('crates', [0, y, 0.262], [0.036, 0.044, 0.036], { bevel: 0.006 }),
	block('plating', [0, y - 0.004, 0.254], [0.06, 0.07, 0.016], { bevel: 0.004 }),
	plate('hull', octagon(0, y, 0.036), [0.278, 0.286]),
	plate('windows', octagon(0, y, 0.0335), [0.285, 0.292], LIT),
	plate('hull', octagon(0, y, 0.039), [0.292, 0.308], { top: 0.8 }),
	plate('nozzles', octagon(0, y, 0.02), [0.308, 0.312]),
	beam('trim', [0.012, y - 0.008, 0.304], [0.012, y - 0.02, 0.404], 0.0028, 0.001),
	beam('trim', [-0.014, y, 0.304], [-0.014, y, 0.344], 0.002, 0.001, fine)
];

/** The outline of the whole stern seen from behind, right half, clockwise from the top. */
const STERN: Span[] = [
	[0, 0.246],
	[0.088, 0.246],
	[0.12, 0.22],
	[0.162, 0.045],
	[0.182, 0.045],
	[0.212, 0.028],
	[0.212, -0.04],
	[0.186, -0.056],
	[0.167, -0.056],
	[0.164, -0.16],
	[0.118, -0.248],
	[0, -0.248]
];
/** Where the stern's back wall stands, inside the rim that runs on to the end. */
const STERN_WALL = -0.876;
const STERN_END = -0.95;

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

/** The stern: a block taller than the hull, an engine deck around it and a bridge on top. */
function stern(): ModelPart[] {
	const upper = (y: number, grow = 0, roof = 0.246): Slice => [
		y,
		[
			[0.088 + grow, roof + grow],
			[0.12 + grow, roof - 0.026 + grow],
			[0.166 + grow, 0.03]
		]
	];
	const deck = (y: number, half: number, grow = 0): Slice => [
		y,
		[
			[half - 0.03 + grow, 0.045 + grow],
			[half + grow, 0.028 + grow],
			[half + grow, -0.04 - grow],
			[half - 0.026 + grow, -0.056 - grow]
		]
	];
	const lower = (y: number, floor: number): Slice => [
		y,
		[
			[0.168, -0.03],
			[0.164, -0.16],
			[0.118, floor]
		]
	];
	/** Bright lines on the side of the upper block, through places given as y and z. */
	const line = (points: Span[], wide: number): ModelPart[] => {
		const spots = points.map(([y, z]): Point => [
			blend(0.12, 0.166, (0.206 - z) / 0.176) + 0.0015,
			y,
			z
		]);
		return spots.slice(1).map((spot, i) => beam('crates', spots[i], spot, wide, wide, PAINTED));
	};
	const triangle = (x: number): Point[] => [
		[x, -0.893, -0.143],
		[x, -0.835, -0.143],
		[x, -0.835, -0.08],
		[x, -0.85, -0.08]
	];
	return [
		// A low shoulder in front, then the block itself.
		...loft('hull', [upper(-0.79, 0, 0.215), upper(-0.735, 0, 0.215)]),
		...loft('hull', [upper(STERN_WALL), upper(-0.782), upper(-0.772, -0.012)]),
		// The back is set in behind a rim, so the drives sit in a recess that shows them whole.
		...rim('hull', [STERN_END, STERN_WALL + 0.004], [0, 0.014]),
		...rim('crates', [STERN_END - 0.001, STERN_END + 0.012], [-0.003, 0.004], SMOOTH),
		...rim('plating', [STERN_END - 0.003, STERN_END + 0.004], [0.006, 0.018]),
		...rim('otherCrates', [STERN_WALL - 0.06, STERN_WALL - 0.054], [0.013, 0.017], LIT),
		...loft('nozzles', [
			[STERN_WALL - 0.003, STERN],
			[STERN_WALL + 0.002, STERN]
		]),
		block('plating', [0, STERN_WALL - 0.004, 0.04], [0.33, 0.008, 0.008], fine),
		...line(
			[
				[-0.765, 0.05],
				[-0.78, 0.13],
				[-0.815, 0.15],
				[-0.93, 0.15]
			],
			0.0045
		),
		// Three exhausts under a hood on each side.
		...line(
			[
				[-0.915, 0.05],
				[-0.9, 0.082],
				[-0.845, 0.082],
				[-0.83, 0.05]
			],
			0.005
		),
		...[-0.893, -0.8725, -0.852].flatMap((y) => [
			sideDrum('nozzles', y, 0.062, 0.0095, [0.155, 0.166]),
			sideDrum('crates', y, 0.062, 0.004, [0.16, 0.168], { ...fineBoth, ...SMOOTH })
		]),

		...loft('hull', [deck(STERN_WALL, 0.212), deck(-0.79, 0.212), deck(-0.74, 0.198)]),
		block('crates', [0.2, -0.865, 0.039], [0.012, 0.15, 0.008], MIRROR),
		...[-0.915, -0.885, -0.855, -0.825, -0.795].map((y) =>
			block('plating', [0.211, y, -0.012], [0.01, 0.012, 0.05], MIRROR)
		),

		// The lower block.
		...loft('hull', [lower(STERN_WALL, -0.248), lower(-0.8, -0.248), lower(-0.74, -0.215)]),
		beam('crates', [0.168, -0.765, -0.06], [0.166, -0.765, -0.15], 0.004, 0.004, PAINTED),
		beam('crates', [0.166, -0.765, -0.15], [0.158, -0.79, -0.172], 0.004, 0.004, PAINTED),
		block('plating', [0.166, -0.845, -0.11], [0.008, 0.105, 0.07], MIRROR),
		solid('crates', triangle(0.168), triangle(0.172), PAINTED),
		...[-0.822, -0.803].map((y) => sideDrum('nozzles', y, -0.118, 0.0065, [0.168, 0.174])),

		...bridge(-0.875),
		// A row of tanks on the shoulder.
		...[-0.05, -0.025, 0, 0.025, 0.05].map((x) =>
			lathe(
				'trim',
				[x, 0.222],
				[
					[-0.775, 0.009],
					[-0.748, 0.0105],
					[-0.74, 0.0085],
					[-0.738, 0]
				]
			)
		),
		block('nozzles', [0.07, -0.82, 0.247], [0.026, 0.05, 0.008], {
			...MIRROR,
			surface: 'radiator'
		}),
		block('nozzles', [0, -0.815, 0.248], [0.07, 0.03, 0.008])
	];
}

export const LONGHAUL: ShipDesign = {
	id: 'longhaul',
	name: 'Longhaul',
	maker: 'corran',
	tier: 5,
	description:
		'An armed freighter for routes that nobody insures. The hold is slung underneath, and there’s a gun deck down each side for anyone who comes to look at it.',
	model: {
		finish: 1,
		colors: {
			hull: [0.078, 0.09, 0.104],
			plating: [0.036, 0.042, 0.052],
			trim: [0.3, 0.3, 0.29],
			nozzles: [0.016, 0.018, 0.023],
			glass: [0.018, 0.05, 0.2],
			windows: [0.82, 0.94, 1],
			crates: [0.75, 0.13, 0.035],
			otherCrates: [0.04, 0.22, 1]
		},
		details: {
			engine: engineType('Bells'),
			cargo: {
				label: 'Cargo pods',
				min: 0,
				max: 1,
				step: 1,
				start: 0,
				names: ['Spheres', 'Containers']
			},
			panes: { label: 'Solar panes', min: 0.6, max: 1.4, step: 0.05, start: 1 },
			keel: { label: 'Keel fin', min: 0.6, max: 1.3, step: 0.05, start: 1 },
			...CARGO.details
		},
		capacity: CARGO.capacity,
		build: ({ engine, cargo: pods, panes, keel, load, seed }) => {
			// Each drive's mount meets the stern's back wall, inside the rim.
			const main = capitalDrive(
				engine,
				(
					[
						[0.15, -0.008, 0.036],
						[0, -0.008, 0.034],
						[0.055, 0.15, 0.021],
						[0.085, 0.085, 0.021],
						[0.03, 0.085, 0.014],
						[0.085, -0.125, 0.021],
						[0.055, -0.19, 0.019]
					] as const
				).map(([x, z, r]): [number, number, number, number] => [
					x,
					STERN_WALL - 0.004 - r * 0.5,
					z,
					r
				])
			);
			const slowing = retroDrive([
				[0.1, 0.772, -0.13, 0.007],
				[0.186, 0.6, -0.02, 0.006],
				[0.14, 0.64, -0.13, 0.007, true],
				[0.198, -0.77, -0.015, 0.007, true]
			]);
			const core = (right: Span[]) => loft('nozzles', straight(REAR - 0.02, FORE + 0.002, right));
			return {
				parts: [
					// A dark core that shows in the gaps between the lengths of hull.
					...core([
						[ROOF - 0.004, ROOF_Z - 0.005],
						[EAVE - 0.005, ROOF_Z - 0.03],
						[RIM - 0.006, RIM_Z]
					]),
					...core([
						[RIM - 0.004, RIM_Z],
						[0.165, 0.02],
						[0.165, -0.09],
						[0.14, -0.19],
						[0.11, -0.216]
					]),
					...segments.flatMap(segment),
					...windowLine(),
					// The ledge runs out along the bow.
					...loft('hull', [
						[FORE, LEDGE],
						[
							0.665,
							[
								[0.146, 0.034],
								[0.184, 0.02],
								[0.187, -0.02],
								[0.165, -0.038]
							]
						],
						[
							0.69,
							[
								[0.13, 0.006],
								[0.162, 0],
								[0.164, -0.016],
								[0.146, -0.03]
							]
						]
					]),
					block('windows', [0.186, 0.655, 0.002], [0.006, 0.008, 0.028], { ...LIT, ...MIRROR }),
					plate('crates', octagon(0.17, 0.628, 0.017), [0.02, 0.043], { ...MIRROR, top: 0.94 }),
					...bow(keel, panes),
					...cargo(pods, load, seed),
					...segments.slice(1).flatMap((y) => pane(y, [0.21, 0.004], 0.4, panes)),
					...stern(),

					...mast(0, 0.56, ROOF_Z, 0.075),
					...mast(0.02, 0.5, ROOF_Z, 0.05),
					...mast(-0.012, 0.06, ROOF_Z, 0.165),
					...mast(0.02, 0.1, ROOF_Z, 0.09),
					...mast(-0.012, -0.58, ROOF_Z, 0.15),
					...mast(0.022, -0.61, ROOF_Z, 0.09),
					...mast(0.06, 0.6, -0.18, -0.13),
					...mast(0, -0.66, -0.215, -0.14),

					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.213, -0.8, 0.02, 0.16),
					...sideLights(0.185, 0.645, 0.026, 0.12)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.17, 0.628, 0.045),
					turrets: [
						...segments
							.map((back) => back + PITCH / 2)
							.toReversed()
							.flatMap((y) => pair(0.181, y, 0.053)),
						...pair(0.192, -0.83, 0.045),
						[0, 0.33, ROOF_Z + 0.014],
						[0, -0.24, ROOF_Z + 0.014],
						...pair(0.06, -0.775, 0.218)
					]
				}
			};
		}
	}
};
