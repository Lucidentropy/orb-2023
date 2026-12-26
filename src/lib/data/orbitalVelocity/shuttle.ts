import type { LinearColor, ModelPart, ShipLamp } from '$lib/types/orbitalVelocity';
import { LIVERY } from './catalogKit';
import { hose } from './hullForms';
import { prismHull, type Station } from './prismHull';
import {
	bothSides,
	block,
	engineType,
	FINS,
	MIRROR,
	plate,
	ROUND,
	slab,
	type ShipDesign
} from './shipParts';
import {
	beam,
	between,
	fine,
	fineBoth,
	sheet,
	solid,
	type More,
	type Paint,
	type Point
} from './solidParts';
import { yard } from './sund';

type Span = [number, number];
/** Which wall something is on: both, only the right or only the left. */
type Side = 0 | 1 | -1;

/** The box: half its width, its roof, its floor, and the bulkhead and doors it runs between. */
const WIDE = 0.36;
const ROOF = 0.255;
const FLOOR = -0.245;
const BULKHEAD = 0.56;
const TAIL = -0.75;
/** Height of the cab's windowsills. */
const SILL = 0.04;

const BOX: Station[] = [
	[BULKHEAD, WIDE, ROOF, FLOOR, 0.14],
	[TAIL + 0.03, WIDE, ROOF, FLOOR, 0.14],
	[TAIL, WIDE - 0.015, ROOF - 0.015, FLOOR + 0.015, 0.14]
];
/** The cab below its windows, down to a snub nose. */
const TUB: Station[] = [
	[0.962, 0.29, -0.03, -0.19, 0.14],
	[0.945, 0.325, 0.0, -0.235, 0.14],
	[0.875, 0.345, SILL, FLOOR, 0.1],
	[BULKHEAD, WIDE, SILL, FLOOR, 0.1]
];
/** The box of radiators and air plant along the roof. */
const HUMP: Station[] = [
	[-0.05, 0.13, 0.285, 0.24, 0.3],
	[-0.09, 0.19, 0.318, 0.24, 0.24],
	[-0.55, 0.19, 0.318, 0.24, 0.24],
	[-0.61, 0.15, 0.29, 0.24, 0.3]
];

/**
 * The cab's one window, from the bulkhead on the right around the front to the bulkhead on the left:
 * a row of points along its foot and one along its head.
 */
const [FOOT, HEAD] = [
	{
		door: [0.353, 0.622],
		turn: [0.342, 0.79],
		corner: [0.332, 0.872],
		nose: [0.24, 0.882],
		z: SILL
	},
	{
		door: [0.328, 0.622],
		turn: [0.318, 0.67],
		corner: [0.306, 0.72],
		nose: [0.22, 0.727],
		z: 0.222
	}
].map(({ door, turn, corner, nose, z }) => {
	const right = [
		door,
		...Array.from({ length: 9 }, (_, i) => {
			const t = i / 8;
			return [0, 1].map(
				(axis) => (1 - t) ** 2 * turn[axis] + 2 * t * (1 - t) * corner[axis] + t ** 2 * nose[axis]
			);
		})
	];
	return [...right, ...right.toReversed().map(([x, y]) => [-x, y])].map(
		([x, y]): Point => [x, y, z]
	);
});

const HEADLIGHT: LinearColor = [1, 0.64, 0.32];
/** How fast the lamp on the roof turns, in radians per second. */
const LAMP_SPEED = 5;

const LIT = { light: 'steady' } as const;

/** Pieces that lie on the flat walls, roof and doors of the box, `lift` proud of them. */
function onBox(parts: ModelPart[]) {
	const wall = (
		color: Paint,
		side: Side,
		[aft, fore]: Span,
		[low, high]: Span,
		lift: number,
		more: Partial<ModelPart> = {}
	) =>
		parts.push(
			block(
				color,
				[(side || 1) * (WIDE + lift / 2 - 0.002), (aft + fore) / 2, (low + high) / 2],
				[lift + 0.004, fore - aft, high - low],
				{ mirror: !side, ...(more as object) }
			)
		);
	const roof = (
		color: Paint,
		[left, right]: Span,
		[aft, fore]: Span,
		lift: number,
		more: Partial<ModelPart> = {}
	) =>
		parts.push(
			block(
				color,
				[(left + right) / 2, (aft + fore) / 2, ROOF + lift / 2 - 0.002],
				[right - left, fore - aft, lift + 0.004],
				more as object
			)
		);
	const back = (
		color: Paint,
		[left, right]: Span,
		[low, high]: Span,
		lift: number,
		more: Partial<ModelPart> = {}
	) =>
		parts.push(
			block(
				color,
				[(left + right) / 2, TAIL - lift / 2 + 0.002, (low + high) / 2],
				[right - left, lift + 0.004, high - low],
				{ mirror: true, ...(more as object) }
			)
		);
	return { wall, roof, back };
}

/** A lit cabin window set back in a raised frame with a blind partly down. */
function cabinWindow(
	{ wall }: ReturnType<typeof onBox>,
	side: Side,
	y: number,
	z: number,
	long: number,
	tall: number,
	blind: number
) {
	const [l, h] = [long / 2, tall / 2];
	const edge = 0.012;
	wall('nozzles', side, [y - l, y + l], [z - h, z + h], 0.001);
	wall('windows', side, [y - l + edge, y + l - edge], [z - h + edge, z + h - edge], 0.003, LIT);
	for (const [aft, fore, low, high] of [
		[-l, l, h - edge, h],
		[-l, l, -h, -h + edge],
		[-l, -l + edge, -h, h],
		[l - edge, l, -h, h]
	])
		wall('plating', side, [y + aft, y + fore], [z + low, z + high], 0.012, fine);
	wall('trim', side, [y - l, y + l], [z - h - 0.008, z - h], 0.016, fine);
	wall(
		'crates',
		side,
		[y - l + edge, y + l - edge],
		[z + h - edge - blind, z + h - edge],
		0.005,
		fine
	);
}

/** The cab: posts and a roof around two seats, a dashboard and see-through glass. */
function cab(): ModelPart[] {
	const parts: ModelPart[] = [];
	const add2 = (color: Paint, at: Point, size: Point, more: object = {}) =>
		parts.push(block(color, at, size, more));

	// The roof over the seats, curling down to the head of the windscreen.
	const lid = prismHull([
		[0.735, 0.3, 0.232, 0.214, 0.2],
		[0.7, 0.325, ROOF, 0.214, 0.5],
		[BULKHEAD, WIDE, ROOF, 0.214, 0.75]
	]);
	parts.push(...lid.body('hull'));

	parts.push(
		solid(
			'hull',
			[
				[0.31, BULKHEAD, SILL - 0.01],
				[WIDE, BULKHEAD, SILL - 0.01],
				[0.356, 0.622, SILL - 0.01],
				[0.31, 0.622, SILL - 0.01]
			],
			[
				[0.29, BULKHEAD, 0.23],
				[0.342, BULKHEAD, 0.23],
				[0.332, 0.622, 0.23],
				[0.29, 0.622, 0.23]
			],
			MIRROR
		)
	);
	// Rubber around the glass, which is one pane from door to door.
	for (const edge of [FOOT, HEAD])
		for (let i = 1; i < edge.length; i++) parts.push(beam('nozzles', edge[i - 1], edge[i], 0.009));
	parts.push(beam('nozzles', FOOT[0], HEAD[0], 0.008, 0.008, MIRROR), {
		color: 'glass',
		skin: [FOOT, HEAD],
		clear: true
	});
	parts.push(
		plate(
			'nozzles',
			[...FOOT, [-0.353, BULKHEAD], [0.353, BULKHEAD]].map(([x, y]): Span => [x, y]),
			[SILL - 0.001, SILL + 0.005]
		)
	);
	add2('plating', [0, BULKHEAD + 0.004, 0.13], [0.64, 0.012, 0.18]);

	// Two seats, a dashboard full of lights and a pair of yokes.
	for (const x of [0.155, -0.155]) {
		add2('otherCrates', [x, 0.612, 0.09], [0.15, 0.04, 0.12], { bevel: 0.014, closeUp: true });
		add2('crates', [x, 0.634, 0.09], [0.08, 0.01, 0.1], fine);
		add2('otherCrates', [x, 0.612, 0.172], [0.075, 0.03, 0.036], { bevel: 0.01, closeUp: true });
		add2('otherCrates', [x, 0.67, 0.052], [0.15, 0.1, 0.024], { bevel: 0.01, closeUp: true });
		add2('trim', [x, 0.79, 0.075], [0.008, 0.05, 0.008], fine);
		parts.push({
			color: 'nozzles',
			ring: 0.032,
			at: [x, 0.768, 0.082],
			tube: [0.008, 0.008],
			closeUp: true
		});
	}
	parts.push(
		plate(
			'plating',
			bothSides([
				[0, 0.843],
				[0.225, 0.843],
				[0.285, 0.822],
				[0.29, 0.81],
				[0, 0.81]
			]),
			[0.037, 0.073]
		)
	);
	add2('plating', [0, 0.74, 0.056], [0.07, 0.14, 0.03], { bevel: 0.006, closeUp: true });
	for (let i = 0; i < 14; i++) {
		if (i === 6 || i === 7) continue;
		add2(
			i % 5 === 2 ? 'rightLight' : i % 7 === 4 ? 'leftLight' : 'windows',
			[-0.26 + i * 0.04, 0.808, 0.062 + (i % 2) * 0.012],
			[0.022, 0.003, 0.007],
			{ light: i % 3 ? 'steady' : 'blips', closeUp: true }
		);
	}
	for (const x of [0.155, -0.155])
		add2('windows', [x, 0.822, 0.0745], [0.07, 0.02, 0.002], { ...LIT, closeUp: true });
	return parts;
}

/** The engine on each side of the box: an intake with a fan, a cowling full of hatches, a fin and the bracket that holds it. */
function sidePod(x: number, z: number, s: number, fins: number): ModelPart[] {
	const parts: ModelPart[] = [];
	const pod = prismHull(
		[
			[0.125, 0.1 * s, z + 0.085 * s, z - 0.105 * s, 0.32],
			[0.085, 0.115 * s, z + 0.1 * s, z - 0.12 * s, 0.3],
			[-0.7, 0.115 * s, z + 0.1 * s, z - 0.12 * s, 0.3],
			[-0.79, 0.098 * s, z + 0.083 * s, z - 0.103 * s, 0.36]
		],
		x
	);
	const mid = z - 0.01 * s;
	parts.push(
		...pod.body('plating'),
		pod.band('hull', [0.02, 0.09], 0.007),
		pod.band('accent', [-0.065, -0.02], 0.006),
		block('nozzles', [x, -0.8, z], [0.17 * s, 0.05, 0.17 * s], { ...ROUND, ...MIRROR }),
		pod.band('trim', [-0.105, -0.095], 0.004, fine),
		pod.band('trim', [-0.7, -0.675], 0.009),
		pod.band('nozzles', [-0.665, -0.655], 0.003, fine),
		pod.band('trim', [-0.645, -0.63], 0.006, fine)
	);

	// The intake: a round lip in the square cowling, with a fan and its hub a little way in.
	const lip = { ...ROUND, ...MIRROR, segments: 28 };
	parts.push(
		block('trim', [x, 0.13, mid], [0.178 * s, 0.05, 0.178 * s], {
			...lip,
			hollow: 0.84,
			open: 'front'
		}),
		block('nozzles', [x, 0.13, mid], [0.15 * s, 0.018, 0.15 * s], lip),
		block('hull', [x, 0.145, mid], [0.05 * s, 0.03, 0.05 * s], { ...lip, front: [0.3, 0.3] })
	);
	for (let i = 0; i < 12; i++) {
		const [a, twist] = [(i / 12) * Math.PI * 2, 0.16];
		const at = (r: number, angle: number, y: number): Point => [
			x + Math.cos(angle) * r * s,
			y,
			mid + Math.sin(angle) * r * s
		];
		parts.push(
			sheet(
				'trim',
				[
					at(0.02, a, 0.14),
					at(0.072, a, 0.14),
					at(0.072, a + twist * 1.7, 0.15),
					at(0.02, a + twist, 0.15)
				],
				0.002,
				fineBoth
			)
		);
	}

	// On top: a radiator between two rails, then the fin's footing.
	const top = z + 0.1 * s;
	const on = (color: Paint, dx: number, y: number, size: Point, more: object = {}) =>
		parts.push(
			block(color, [x + dx * s, y, top + size[2] / 2 - 0.002], [size[0] * s, size[1], size[2]], {
				...MIRROR,
				...more
			})
		);
	on('nozzles', 0, -0.25, [0.13, 0.24, 0.006]);
	for (let i = 0; i < 13; i++) on('trim', 0, -0.36 + i * 0.0185, [0.12, 0.006, 0.014], fine);
	for (const dx of [-0.07, 0.07]) on('hull', dx, -0.25, [0.014, 0.26, 0.018]);
	for (const y of [-0.38, -0.12]) on('hull', 0, y, [0.154, 0.014, 0.018]);

	// Outboard: a long hatch with latches, louvers and a warning stripe behind the intake.
	const out = x + 0.115 * s;
	const side = (color: Paint, y: number, h: number, size: Span, lift: number, more: object = {}) =>
		parts.push(
			block(color, [out + lift / 2 - 0.002, y, mid + h * s], [lift + 0.004, size[0], size[1] * s], {
				...MIRROR,
				...more
			})
		);
	side('hull', -0.27, 0.0, [0.26, 0.11], 0.005);
	side('plating', -0.27, 0.0, [0.244, 0.096], 0.007, fine);
	for (const y of [-0.37, -0.27, -0.17]) side('trim', y, 0.052, [0.022, 0.012], 0.011, fine);
	for (let i = 0; i < 7; i++) {
		side('nozzles', -0.445 - i * 0.026, 0, [0.014, 0.1], 0.002, fine);
		side('trim', -0.437 - i * 0.026, 0, [0.005, 0.104], 0.009, fine);
	}
	for (const y of [-0.22, -0.26]) side('crates', y, -0.018, [0.02, 0.03], 0.009, fine);

	// The bracket that holds it: two arms, a tray between them and the lines that feed the engine.
	const inner = x - 0.115 * s;
	const arm = (y: number) =>
		parts.push(
			block('hull', [(WIDE + inner) / 2, y, z + 0.01], [inner - WIDE + 0.03, 0.08, 0.1], {
				...MIRROR,
				bevel: 0.012
			}),
			block(
				'trim',
				[(WIDE + inner) / 2, y, z + 0.063],
				[inner - WIDE + 0.01, 0.04, 0.008],
				fineBoth
			),
			beam(
				'plating',
				[WIDE - 0.01, y, 0.13],
				[inner + 0.03, y, z + 0.09 * s],
				0.014,
				0.014,
				MIRROR
			),
			beam(
				'trim',
				[WIDE - 0.01, y, 0.13],
				between([WIDE - 0.01, y, 0.13], [inner + 0.03, y, z + 0.09 * s], 0.55),
				0.019,
				0.019,
				fineBoth
			)
		);
	arm(-0.14);
	arm(-0.54);
	parts.push(
		block(
			'plating',
			[(WIDE + inner) / 2, -0.34, z - 0.02],
			[inner - WIDE + 0.02, 0.34, 0.03],
			MIRROR
		)
	);
	for (const [y, color, lift] of [
		[-0.24, 'crates', 0.05],
		[-0.3, 'trim', 0.035],
		[-0.43, 'nozzles', 0.055]
	] as [number, Paint, number][])
		parts.push(
			hose(
				color,
				[
					[WIDE - 0.01, y, 0.04],
					[WIDE + 0.03, y - 0.005, 0.03 + lift * 0.4],
					[inner - 0.03, y - 0.03, z + lift],
					[inner + 0.01, y - 0.035, z + 0.02]
				],
				0.0085
			)
		);

	// A plain bolted fin with a marked tip.
	if (fins) {
		const h = 0.29 * fins;
		const fin = (color: Paint, [low, high]: Span, grow: number, more: object = {}) => {
			const rear = (t: number) => -0.76 - 0.13 * t;
			const fore = (t: number) => -0.44 - 0.27 * t;
			parts.push(
				slab(
					color,
					[
						[rear(low), top + h * low],
						[fore(low), top + h * low],
						[fore(high), top + h * high],
						[rear(high), top + h * high]
					],
					x,
					0.024 + grow,
					{ ...MIRROR, lean: 0.2, foot: top, ...more }
				)
			);
		};
		fin('hull', [0, 0.76], 0);
		fin('faction', [0.76, 0.97], 0);
		fin('plating', [0.97, 1.02], 0.008);
		fin('plating', [-0.02, 0.1], 0.022);
		fin('trim', [0.1, 0.125], 0.012, fine);
		fin('plating', [0.34, 0.37], 0.006, fine);
		fin('plating', [0.7, 0.76], 0.006);
	}
	return parts;
}

export const SHUTTLE: ShipDesign = {
	id: 'shuttle',
	name: 'Shuttlecraft',
	maker: 'meridian',
	tier: 1,
	description: 'A boxy little short-hop craft. Everyone starts in one.',
	model: {
		colors: { ...LIVERY.hallam, hull: [0.45, 0.42, 0.345], trim: [0.4, 0.39, 0.36] },
		details: {
			engine: engineType('Bells'),
			fins: FINS,
			pods: { label: 'Side engine size', min: 0.7, max: 1.4, step: 0.05, start: 1 }
		},
		build: ({ engine, fins, pods }) => {
			const k = yard();
			const { parts, box, link, finish } = k;
			const body = prismHull(BOX);
			const tub = prismHull(TUB);
			const hump = prismHull(HUMP);
			const on = onBox(parts);
			const { wall, roof, back } = on;
			parts.push(...body.body('hull'), ...tub.body('hull'), ...cab());

			// The nose: a grille between two pairs of lamps, over a heavy bumper.
			box('nozzles', 0, 0.957, -0.085, 0.3, 0.018, 0.085, 0.006);
			for (let i = 0; i < 5; i++)
				box('trim', 0, 0.967, -0.117 + i * 0.016, 0.29, 0.008, 0.006, 0, true);
			parts.push(
				block('trim', [0, 0.969, -0.083], [0.062, 0.012, 0.062], { ...ROUND, segments: 6 }),
				block('accent', [0, 0.973, -0.083], [0.05, 0.012, 0.05], { ...ROUND, segments: 6 })
			);
			for (const [x, d] of [
				[0.232, 0.092],
				[0.17, 0.05]
			]) {
				const round = { ...ROUND, ...MIRROR, segments: 24 };
				const y = 0.952;
				parts.push(
					block('plating', [x, y, -0.085], [d * 1.18, 0.03, d * 1.18], round),
					block('trim', [x, y + 0.008, -0.085], [d, 0.026, d], {
						...round,
						hollow: 0.84,
						open: 'front'
					}),
					block('windows', [x, y + 0.012, -0.085], [d * 0.8, 0.012, d * 0.8], {
						...round,
						front: [0.8, 0.8],
						...LIT
					})
				);
			}
			box('crates', 0.303, 0.945, -0.085, 0.024, 0.02, 0.05, 0.004);
			parts.push(
				plate(
					'plating',
					bothSides([
						[0, 0.992],
						[0.25, 0.988],
						[0.345, 0.945],
						[0.362, 0.87],
						[0.3, 0.87],
						[0, 0.9]
					]),
					[-0.235, -0.155]
				),
				plate(
					'trim',
					bothSides([
						[0, 0.996],
						[0.25, 0.992],
						[0.35, 0.948],
						[0.35, 0.93],
						[0, 0.93]
					]),
					[-0.205, -0.188],
					fine
				)
			);
			for (const x of [0.13, 0.19]) {
				box('nozzles', x, 0.99, -0.215, 0.036, 0.008, 0.02, 0, true);
				parts.push(
					block('windows', [x, 0.993, -0.215], [0.024, 0.008, 0.011], { ...fineBoth, ...LIT })
				);
			}

			// The scuttle under the windscreen, with an air slot.
			parts.push(
				tub.panel('plating', [0.905, 0.935], 0, [0.12, 0.88], 0.003),
				...tub.ribs('nozzles', 3, [0.911, 0.929], 0, [0.16, 0.84], 0.004, 0.005, fine)
			);

			// Cab doors: a seam all the way round, a handle, a rub strip and a step.
			const door = (color: Paint, [a, b]: Span, [l, r]: Span, lift: number, more: More = {}) =>
				parts.push(tub.panel(color, [a, b], 2, [l, r], lift, { ...MIRROR, ...more }));
			door('nozzles', [0.618, 0.624], [0, 0.93], 0.002);
			door('nozzles', [0.858, 0.864], [0, 0.93], 0.002);
			door('nozzles', [0.618, 0.864], [0.91, 0.93], 0.002);
			door('plating', [0.632, 0.85], [0.14, 0.2], 0.006, { closeUp: true });
			door('trim', [0.636, 0.68], [0.25, 0.3], 0.014, { closeUp: true });
			for (const [aft, fore] of [
				[0.562, 0.874],
				[0.876, 0.94]
			]) {
				door('accent', [aft, fore], [0.42, 0.52], 0.004);
				door('plating', [aft, fore], [0.76, 0.99], 0.005);
			}
			box('plating', 0.362, 0.73, -0.228, 0.05, 0.17, 0.014, 0.004);
			box('trim', 0.37, 0.73, -0.219, 0.034, 0.15, 0.004, 0, true);

			// A visor, five marker lamps and a pair of horns over the windscreen.
			parts.push(
				sheet(
					'plating',
					[
						[-0.295, 0.735, 0.24],
						[0.295, 0.735, 0.24],
						[0.285, 0.785, 0.226],
						[-0.285, 0.785, 0.226]
					],
					0.008
				)
			);
			for (const x of [0, 0.1, 0.2]) {
				box('plating', x, 0.7, ROOF + 0.004, 0.044, 0.03, 0.014, 0.004);
				box('crates', x, 0.706, ROOF + 0.012, 0.03, 0.02, 0.012, 0.003);
				parts.push(
					block('windows', [x, 0.717, ROOF + 0.012], [0.026, 0.004, 0.009], {
						mirror: !!x,
						...LIT
					})
				);
			}

			// The box: pressed ribs between a rub rail and a gutter, and the pilot's color behind the cab.
			parts.push(
				body.band('accent', [0.505, 0.545], 0.005),
				body.band('nozzles', [0.553, 0.561], 0.002),
				body.band('plating', [-0.72, -0.695], 0.006),
				...body.ribs('hull', 9, [-0.66, 0.46], 0, [0, 1], 0.014, 0.007, fine),
				...body.ribs('hull', 9, [-0.66, 0.46], 1, [0, 1], 0.014, 0.007, fineBoth)
			);
			wall('plating', 0, [-0.7, 0.5], [0.196, 0.206], 0.012);
			wall('plating', 0, [-0.7, 0.545], [-0.216, -0.172], 0.012);
			wall('trim', 0, [-0.7, 0.545], [-0.198, -0.19], 0.018, fine);
			for (const y of [-0.63, -0.53, -0.43, -0.33, -0.23, -0.13, -0.03])
				wall('hull', 0, [y - 0.012, y + 0.012], [-0.172, 0.196], 0.009, fine);
			for (let i = 0; i < 24; i++)
				wall('trim', 0, [-0.68 + i * 0.05, -0.674 + i * 0.05], [0.199, 0.205], 0.016, fine);
			wall('accent', 0, [-0.7, 0.51], [-0.075, -0.045], 0.005);
			wall('faction', 0, [-0.66, -0.55], [0.03, 0.15], 0.006);

			// Right: the sliding door on its rails, which came off another van. Left: two more windows.
			wall('plating', 1, [0.055, 0.475], [-0.166, 0.186], 0.006);
			wall('otherCrates', 1, [0.075, 0.46], [-0.155, 0.176], 0.014, { bevel: 0.01 });
			wall('accent', 1, [0.075, 0.46], [-0.075, -0.045], 0.0165);
			for (const z of [0.018, 0.176]) {
				wall('nozzles', 1, [-0.4, 0.08], [z - 0.008, z + 0.008], 0.014);
				wall('trim', 1, [-0.4, 0.08], [z - 0.013, z - 0.008], 0.019);
				wall('trim', 1, [0.07, 0.105], [z - 0.014, z + 0.014], 0.026, fine);
			}
			wall('nozzles', 1, [0.4, 0.44], [-0.02, 0.035], 0.0155, fine);
			wall('trim', 1, [0.408, 0.432], [-0.004, 0.018], 0.026, fine);
			for (const z of [-0.115, -0.135])
				wall('plating', 1, [0.1, 0.43], [z - 0.004, z + 0.004], 0.018, fine);
			const door2 = {
				...on,
				wall: ((c, s, a, b, l, m) => wall(c, s, a, b, l + 0.013, m)) as typeof wall
			};
			cabinWindow(door2, 1, 0.315, 0.1, 0.115, 0.11, 0.012);
			cabinWindow(door2, 1, 0.19, 0.1, 0.115, 0.11, 0.034);
			for (const [y, blind] of [
				[0.39, 0.03],
				[0.23, 0.012],
				[0.07, 0.05]
			])
				cabinWindow(on, -1, y, 0.1, 0.125, 0.11, blind);
			// Lockers low on the left, and the filler behind them.
			for (const y of [0.4, 0.2]) {
				wall('plating', -1, [y - 0.09, y + 0.09], [-0.165, -0.085], 0.004);
				wall('hull', -1, [y - 0.082, y + 0.082], [-0.158, -0.092], 0.009);
				wall('trim', -1, [y - 0.02, y + 0.02], [-0.108, -0.1], 0.016, fine);
				wall('nozzles', -1, [y - 0.06, y + 0.06], [-0.148, -0.14], 0.0105, fine);
			}
			wall('plating', -1, [-0.105, -0.055], [0.06, 0.12], 0.01);
			wall('crates', -1, [-0.097, -0.063], [0.068, 0.112], 0.015);
			wall('nozzles', 0, [-0.3, -0.16], [0.055, 0.165], 0.002);
			for (let i = 0; i < 7; i++)
				wall('plating', 0, [-0.3, -0.16], [0.06 + i * 0.015, 0.067 + i * 0.015], 0.011, fine);

			// The roof rack, with what the last job left on it lashed down.
			for (const x of [0.255, -0.255]) {
				parts.push(
					beam('trim', [x, 0.02, ROOF + 0.045], [x, 0.47, ROOF + 0.045], 0.009),
					beam('trim', [x, 0.02, ROOF + 0.02], [x, 0.47, ROOF + 0.02], 0.006, 0.006, fine)
				);
				for (const y of [0.03, 0.175, 0.32, 0.46])
					parts.push(beam('plating', [x, y, ROOF - 0.01], [x, y, ROOF + 0.048], 0.008));
			}
			for (let i = 0; i < 8; i++)
				parts.push(
					beam(
						'trim',
						[-0.255, 0.03 + i * 0.0615, ROOF + 0.02],
						[0.255, 0.03 + i * 0.0615, ROOF + 0.02],
						0.0065
					)
				);
			const load = ROOF + 0.026;
			parts.push(
				block('crates', [-0.105, 0.33, load + 0.034], [0.21, 0.2, 0.068], { container: true }),
				block('otherCrates', [-0.14, 0.13, load + 0.026], [0.14, 0.15, 0.052], { container: true }),
				block('hull', [0.13, 0.245, load + 0.024], [0.05, 0.38, 0.05], {
					...ROUND,
					surface: 'rough',
					segments: 14
				}),
				block('plating', [0.188, 0.25, load + 0.02], [0.042, 0.34, 0.042], {
					...ROUND,
					surface: 'rough',
					segments: 14
				}),
				block('nozzles', [-0.105, 0.38, load + 0.036], [0.216, 0.012, 0.07], fine),
				block('nozzles', [-0.105, 0.28, load + 0.036], [0.216, 0.012, 0.07], fine),
				block('nozzles', [-0.14, 0.13, load + 0.028], [0.146, 0.012, 0.054], fine),
				block('crates', [0.158, 0.15, load + 0.024], [0.112, 0.014, 0.056], {
					...fine,
					bevel: 0.02
				}),
				block('crates', [0.158, 0.36, load + 0.024], [0.112, 0.014, 0.056], {
					...fine,
					bevel: 0.02
				})
			);
			for (const y of [0.075, 0.125, 0.175]) {
				box('crates', 0, y + 0.0, load + 0.028, 0.07, 0.036, 0.056, 0.008);
				parts.push(
					block('trim', [0, y, load + 0.06], [0.034, 0.008, 0.008], fine),
					block('nozzles', [0.022, y, load + 0.062], [0.012, 0.014, 0.012], fine)
				);
			}

			// The air plant behind it: a radiator, two fans under grilles, and pipes down into the box.
			parts.push(
				...hump.body('plating'),
				hump.band('trim', [-0.3, -0.29], 0.004, fine),
				hump.panel('nozzles', [-0.53, -0.11], 2, [0.15, 0.85], 0.003, MIRROR),
				...hump.ribs('trim', 14, [-0.52, -0.12], 2, [0.15, 0.85], 0.008, 0.008, fineBoth),
				hump.panel('nozzles', [-0.275, -0.105], 0, [0.1, 0.9], 0.002),
				...hump.ribs('trim', 12, [-0.265, -0.115], 0, [0.1, 0.9], 0.005, 0.01, fine),
				hump.panel('hull', [-0.275, -0.105], 0, [0.47, 0.53], 0.012)
			);
			const deck = 0.318;
			const fanAt: Span = [0.095, -0.43];
			const disc = (color: Paint, r: number, [low, high]: Span, more: object = {}) =>
				plate(
					color,
					Array.from({ length: 20 }, (_, i): Span => {
						const a = (i / 20) * Math.PI * 2;
						return [fanAt[0] + Math.cos(a) * r, fanAt[1] + Math.sin(a) * r];
					}),
					[deck + low, deck + high],
					{ ...MIRROR, ...more }
				);
			parts.push(
				disc('hull', 0.086, [-0.002, 0.008]),
				disc('nozzles', 0.076, [0.008, 0.01]),
				disc('trim', 0.018, [0.01, 0.026], fine)
			);
			const fan = (side: number): ModelPart[] =>
				Array.from({ length: 7 }, (_, i) => {
					const a = (i / 7) * Math.PI * 2;
					const at = (r: number, turn: number, z: number): Point => [
						side * fanAt[0] + Math.cos(a + turn) * r,
						fanAt[1] + Math.sin(a + turn) * r,
						deck + z
					];
					return sheet(
						'trim',
						[
							at(0.014, 0, 0.013),
							at(0.07, -0.1, 0.012),
							at(0.07, 0.36, 0.019),
							at(0.014, 0.7, 0.019)
						],
						0.002
					);
				});
			for (const side of [1, -1])
				for (const [dx, dy] of [
					[0.082, 0],
					[0, 0.082]
				])
					parts.push(
						beam(
							'plating',
							[side * fanAt[0] - dx, fanAt[1] - dy, deck + 0.026],
							[side * fanAt[0] + dx, fanAt[1] + dy, deck + 0.026],
							0.004,
							0.004,
							fine
						)
					);
			for (const x of [0.215, 0.24])
				parts.push(
					hose(
						x > 0.22 ? 'crates' : 'trim',
						[
							[0.17, -0.56, 0.285],
							[x, -0.56, 0.285],
							[x, -0.45, ROOF + 0.012],
							[x, 0.0, ROOF + 0.012]
						],
						0.008
					)
				);

			// Aerials, and the lamp that turns on the corner of the roof.
			parts.push(
				beam('plating', [0.3, -0.62, ROOF - 0.01], [0.3, -0.66, 0.44], 0.005, 0.002, fine),
				block('plating', [0.29, -0.62, ROOF], [0.03, 0.03, 0.02], fine)
			);
			roof('plating', [-0.31, -0.25], [-0.66, -0.6], 0.012);
			roof('hull', [-0.24, 0.24], [-0.7, -0.645], 0.006);

			// The back: two doors with bars, hinges and small windows, between stacks of lamps.
			back('plating', [0, 0.29], [-0.2, 0.2], 0.006);
			back('hull', [0.006, 0.28], [-0.19, 0.19], 0.014, { bevel: 0.006 });
			back('nozzles', [0.07, 0.22], [0.055, 0.155], 0.0155);
			back('glass', [0.08, 0.21], [0.065, 0.145], 0.0165, { gloss: 0.9 });
			back('nozzles', [0.05, 0.235], [-0.155, -0.01], 0.0155, fine);
			back('hull', [0.056, 0.229], [-0.149, -0.016], 0.018, fine);
			for (const z of [-0.14, 0.02, 0.16])
				back('trim', [0.235, 0.3], [z - 0.011, z + 0.011], 0.022, fine);
			for (const x of [0.03]) {
				link([x, TAIL - 0.026, -0.2], [x, TAIL - 0.026, 0.205], 0.007, 'trim');
				for (const z of [-0.18, -0.05, 0.1, 0.185])
					back('plating', [x - 0.014, x + 0.014], [z - 0.009, z + 0.009], 0.034, fine);
				link([x, TAIL - 0.036, -0.035], [x + 0.07, TAIL - 0.032, -0.035], 0.007, 'crates');
			}
			back('plating', [0.298, 0.342], [-0.16, 0.14], 0.012);
			for (const [z, color] of [
				[-0.125, 'windows'],
				[-0.055, 'leftLight'],
				[0.015, 'leftLight'],
				[0.085, 'crates']
			] as [number, Paint][])
				back(color, [0.304, 0.336], [z - 0.028, z + 0.028], 0.016, color === 'crates' ? {} : LIT);
			back('windows', [0, 0.05], [0.212, 0.222], 0.012, LIT);
			// Its step, striped, with a tow hook, and a ladder up the left door.
			box('plating', 0, TAIL - 0.045, -0.222, 0.66, 0.085, 0.03, 0.006);
			for (let i = 0; i < 6; i++)
				box(
					i % 2 ? 'nozzles' : 'crates',
					0.03 + i * 0.055,
					TAIL - 0.088,
					-0.222,
					0.055,
					0.004,
					0.022,
					0,
					true
				);
			for (let i = 0; i < 5; i++)
				box('trim', 0, TAIL - 0.02 - i * 0.013, -0.206, 0.6, 0.004, 0.004, 0, true);
			box('trim', 0, TAIL - 0.1, -0.222, 0.05, 0.03, 0.02, 0.006, true);

			// Steering jets at all four corners, which fire as it turns.
			const x = 0.42 + 0.17 * pods;
			const z = -0.06;
			parts.push(...sidePod(x, z, pods, fins));

			// Underneath: a tray, two tanks and pipes, then four sprung legs on a pair of skids.
			parts.push(
				body.panel('plating', [-0.68, 0.5], 4, [0.1, 0.9], 0.006),
				...body.ribs('hull', 9, [-0.64, 0.46], 4, [0.06, 0.94], 0.016, 0.014, fine),
				block('trim', [0.11, -0.12, -0.27], [0.13, 0.5, 0.075], {
					...ROUND,
					...MIRROR,
					segments: 18
				})
			);
			for (const y of [-0.3, -0.12, 0.06])
				box('nozzles', 0.11, y, -0.27, 0.138, 0.02, 0.082, 0.03, true);
			for (const px of [0.0, 0.025, -0.025])
				parts.push(
					beam(px ? 'trim' : 'crates', [px, -0.64, -0.262], [px, 0.5, -0.262], 0.008, 0.008, fine)
				);
			for (const y of [0.42, -0.52]) {
				box('plating', 0.255, y, -0.25, 0.11, 0.13, 0.04, 0.012);
				link([0.262, y, -0.25], [0.275, y, -0.3], 0.024, 'plating');
				link([0.268, y, -0.26], [0.276, y, -0.315], 0.015, 'trim');
				link([0.25, y - 0.09, -0.255], [0.275, y - 0.01, -0.31], 0.009, 'trim');
				link([0.25, y + 0.09, -0.255], [0.275, y + 0.01, -0.31], 0.009, 'trim');
			}
			parts.push(
				slab(
					'plating',
					[
						[-0.66, -0.327],
						[0.54, -0.327],
						[0.54, -0.309],
						[-0.66, -0.309]
					],
					0.276,
					0.05,
					MIRROR
				),
				beam('plating', [0.276, 0.52, -0.318], [0.276, 0.62, -0.285], 0.024, 0.02, MIRROR, 0.4)
			);

			const main = finish(
				engine,
				[[x, -0.86, z, 0.11 * pods]],
				[
					[0.352, 0.9, -0.12, 0.019, true],
					[0.362, -0.66, 0.1, 0.021, true]
				],
				[x + 0.115 * pods, -0.6, z]
			);
			const lamp: Span = [-0.28, -0.63];
			return {
				...main,
				panels: 1.5,
				flatShade: true,
				lamps: [
					...[-1, 1].flatMap((side): ShipLamp[] => [
						{ at: [side * 0.232, 0.99, -0.085], radius: 0.2, color: HEADLIGHT },
						{ at: [side * 0.21, 1.09, -0.1], radius: 0.32, color: HEADLIGHT, strength: 0.3 },
						{ at: [side * 0.32, -0.79, -0.02], radius: 0.13, color: [1, 0.05, 0.03] }
					]),
					{
						at: [...lamp, ROOF + 0.05],
						radius: 0.2,
						color: [1, 0.42, 0.05],
						strength: 1.2,
						turns: LAMP_SPEED
					}
				],
				turning: [
					{ parts: fan(1), at: fanAt, speed: 3.2 },
					{ parts: fan(-1), at: [-fanAt[0], fanAt[1]], speed: -3.2 },
					{
						parts: [
							block('crates', [lamp[0], lamp[1], ROOF + 0.027], [0.036, 0.036, 0.032], {
								bevel: 0
							}),
							block('windows', [lamp[0], lamp[1] + 0.013, ROOF + 0.028], [0.03, 0.014, 0.026], LIT)
						],
						at: lamp,
						speed: LAMP_SPEED
					}
				]
			};
		}
	}
};
