import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import { design } from './catalogKit';
import { dice, drum, LIT, near, nearBoth, steps } from './hullForms';
import { belly, clutter, type Span } from './kitParts';
import { CARGO, manifest, onSide, STAGES, stow, type Slot } from './loads';
import { block, mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, blend, solid, type More, type Paint, type Point } from './solidParts';
import { house, truss } from './structures';

/** How many model units a meter is. */
const M = 1 / 585;

/** Half of a hull from the bow back: its y, half its width and how far it stands from the gap. */
type Station = [y: number, wide: number, tall: number];

/** The upper and lower hulls. They never touch: racks of cargo fill the gap between them. */
const UPPER: Station[] = [
	[0.95, 0.3, 0.065],
	[0.86, 0.345, 0.105],
	[0.66, 0.435, 0.14],
	[0.34, 0.49, 0.155],
	[-0.3, 0.49, 0.155],
	[-0.58, 0.46, 0.145],
	[-0.7, 0.44, 0.125]
];
const LOWER: Station[] = [
	[0.985, 0.2, 0.03],
	[0.86, 0.315, 0.075],
	[0.66, 0.405, 0.11],
	[0.34, 0.455, 0.125],
	[-0.3, 0.455, 0.125],
	[-0.62, 0.42, 0.11]
];
const RIM = 0.05;
const SILL = -0.055;
/** Half the width of the slot from the bow down the back, and where its raised floor starts and ends. */
const TRENCH = 0.118;
const OPEN: Span = [-0.56, 0.74];
const FLOOR = 0.075;

const at = (rows: Station[], y: number): Station => {
	const i = Math.max(
		1,
		rows.findIndex((row, n) => row[0] <= y || n === rows.length - 1)
	);
	const [a, b] = [rows[i - 1], rows[i]];
	const share = Math.max(0, Math.min(1, (a[0] - y) / (a[0] - b[0])));
	return [y, blend(a[1], b[1], share), blend(a[2], b[2], share)];
};

/** The silos on a shoulder: x, y and radius. */
const SILOS: Point[] = [
	[0.21, 0.44, 0.046],
	[0.208, 0.315, 0.05]
];
/** The open holds on a shoulder: how far along their middles are, and how long and wide they are. */
const HOLDS = [0.145, -0.055, -0.255];
const HOLD: Span = [0.17, 0.138];
/** How far along the two big cranes stand, and how far out their legs. */
const CRANES = [0.06, -0.25];
const LEG = 0.288;

/** Where the turrets on one side stand. */
const TURRETS: Span[] = [
	[0.36, 0.5],
	[0.41, 0.02],
	[0.41, -0.2],
	[0.22, 0.83],
	[0.41, 0.25],
	[0.4, -0.72],
	[0.22, -0.8],
	[0.17, 0.555]
];

/** The outline of the right half at some y, from the middle out and back in at the gap. */
function outline(way: 1 | -1, y: number, inner: number): Point[] {
	const [, wide, tall] = at(way > 0 ? UPPER : LOWER, y);
	const foot = way > 0 ? RIM : SILL;
	return (
		way > 0
			? [
					[inner, tall],
					[wide * 0.6, tall],
					[wide * 0.86, tall * 0.66],
					[wide, tall * 0.2],
					[wide, 0],
					[inner, 0]
				]
			: [
					[inner, tall],
					[wide * 0.62, tall],
					[wide * 0.96, tall * 0.42],
					[wide, 0],
					[inner, 0]
				]
	).map(([x, up]): Point => [x, y, foot + up * way]);
}

/** A spot on a face of a hull, `share` of the way from its inner to its outer edge. */
function spot(way: 1 | -1, face: number, y: number, share: number, lift: number, inner = 0): Point {
	const loop = outline(way, y, inner);
	const [a, b] = [loop[face], loop[face + 1]];
	const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
	const size = Math.hypot(dx, dz) || 1;
	return [
		blend(a[0], b[0], share) - (dz / size) * way * lift,
		y,
		blend(a[2], b[2], share) + (dx / size) * way * lift
	];
}

/** A panel on one face, between two distances along the ship and two shares across it. */
function panel(
	color: Paint,
	way: 1 | -1,
	face: number,
	[aft, fore]: Span,
	[from, to]: Span,
	lift: number | Span,
	more: More = MIRROR,
	inner = 0
): ModelPart {
	const [low, high] = typeof lift === 'number' ? [-0.003, lift] : lift;
	const loop = (up: number): Point[] => [
		spot(way, face, aft, from, up, inner),
		spot(way, face, fore, from, up, inner),
		spot(way, face, fore, to, up, inner),
		spot(way, face, aft, to, up, inner)
	];
	return solid(color, loop(low), loop(high), { surface: undefined, ...more });
}

/** A hull in straight lengths, with armor over it in uneven plates. */
function hull(way: 1 | -1, inner: (y: number) => number, stops: number[]): ModelPart[] {
	return stops
		.slice(1)
		.map((y, i) =>
			solid(
				'hull',
				outline(way, y, inner((y + stops[i]) / 2)),
				outline(way, stops[i], inner((y + stops[i]) / 2)),
				MIRROR
			)
		);
}

function armor(
	seed: number,
	way: 1 | -1,
	face: number,
	[aft, fore]: Span,
	[from, to]: Span,
	[long, wide]: Span,
	inner = 0
): ModelPart[] {
	const random = dice(seed);
	return Array.from({ length: long * wide }, (_, i): ModelPart[] => {
		const [row, column] = [Math.floor(i / wide), i % wide];
		const pick = random();
		const lift = 0.0025 + random() * 0.0035;
		if (pick < 0.14) return [];
		const [a, b] = [0.03, 0.97].map((edge) => blend(aft, fore, (row + edge) / long));
		const [c, d] = [0.03, 0.97].map((edge) => blend(from, to, (column + edge) / wide));
		const color: Paint = pick < 0.155 ? 'trim' : pick < 0.33 ? 'plating' : 'hull';
		const plate = panel(color, way, face, [a, b], [c, d], lift, nearBoth, inner);
		if (pick < 0.8) {
			if (random() < 0.35) return [plate];
			// A second layer over part of the plate, and a seam next to it.
			const [cut, side] = [0.3 + random() * 0.35, random() < 0.5];
			const long = (share: number) => blend(a, b, share);
			const wide = (share: number) => blend(c, d, share);
			const patch = (paint: Paint, [near, far]: Span, up: number) =>
				panel(
					paint,
					way,
					face,
					side ? [long(near), long(far)] : [long(0.08), long(0.92)],
					side ? [wide(0.08), wide(0.92)] : [wide(near), wide(far)],
					lift + up,
					nearBoth,
					inner
				);
			return [
				plate,
				patch(color === 'hull' && random() < 0.3 ? 'plating' : color, [0.06, cut], 0.0022),
				patch('nozzles', [cut + 0.05, cut + 0.09], 0.0006)
			];
		}
		// Slats over a vent.
		return [
			plate,
			...steps(4).map((share) => {
				const y = blend(a, b, 0.14 + share * 0.68);
				return panel(
					'nozzles',
					way,
					face,
					[y, y + (b - a) * 0.07],
					[blend(c, d, 0.14), blend(c, d, 0.86)],
					lift + 0.0015,
					nearBoth,
					inner
				);
			})
		];
	}).flat();
}

/** Whether something already stands at a spot on the back. */
type Taken = (x: number, y: number) => boolean;

/** Machinery bolted to a face of a hull, wherever nothing else stands. */
function works(
	seed: number,
	way: 1 | -1,
	face: number,
	[aft, fore]: Span,
	[from, to]: Span,
	count: number,
	taken: Taken = () => false,
	inner = 0
): ModelPart[] {
	const random = dice(seed);
	return Array.from({ length: count }, (_, i): ModelPart[] => {
		const y = blend(aft, fore, (i + 0.2 + random() * 0.6) / count);
		const share = blend(from, to, random());
		const [kind, flip, size] = [Math.floor(random() * 7), random() < 0.5, 0.85 + random() * 0.4];
		if (taken(spot(way, face, y, share, 0, inner)[0], y)) return [];
		const [a, b] = [spot(way, face, y, 0, 0, inner), spot(way, face, y, 1, 0, inner)];
		const across = Math.hypot(b[0] - a[0], b[2] - a[2]);
		/** A box on the face: its middle, its length and width, and how high it starts and ends. */
		const put = (
			color: Paint,
			[along, over]: Span,
			[long, wide]: Span,
			height: Span,
			more: More = nearBoth
		) =>
			panel(
				color,
				way,
				face,
				[y + (along - long / 2) * size, y + (along + long / 2) * size],
				[share + ((over - wide / 2) * size) / across, share + ((over + wide / 2) * size) / across],
				height,
				more,
				inner
			);
		const lit = { ...nearBoth, ...LIT };
		const s = flip ? -1 : 1;
		switch (kind) {
			case 0: // An air handler with a duct.
				return [
					put('nozzles', [0, 0], [0.036, 0.026], [0, 0.008]),
					put('hull', [0, 0], [0.032, 0.022], [0.008, 0.016]),
					...[-0.009, -0.003, 0.003, 0.009].map((along) =>
						put('nozzles', [along, 0], [0.003, 0.018], [0.016, 0.0175])
					),
					put('trim', [s * 0.026, 0.005], [0.018, 0.007], [0, 0.011]),
					put('trim', [s * 0.036, 0.005], [0.006, 0.01], [0, 0.013])
				];
			case 1: // A cargo hatch in a striped frame.
				return [
					put('plating', [0, 0], [0.046, 0.034], [0, 0.0075]),
					...[-0.0095, 0.0095].map((along) =>
						put('hull', [along, 0], [0.017, 0.026], [0.0075, 0.0095])
					),
					...[-0.0205, 0.0205].map((along) =>
						put('crates', [along, 0], [0.003, 0.03], [0.0075, 0.0092])
					),
					...[-0.012, 0.012].map((over) =>
						put('nozzles', [0, over], [0.006, 0.005], [0.0095, 0.0115])
					)
				];
			case 2: // Two tanks in straps.
				return [
					put('nozzles', [0, 0], [0.04, 0.03], [0, 0.006]),
					...[-0.0075, 0.0075].flatMap((over, n) => {
						const paint = n === Number(flip) ? 'otherCrates' : 'hull';
						return [
							put(paint, [0, over], [0.036, 0.012], [0.006, 0.014]),
							put(paint, [0, over], [0.032, 0.007], [0.014, 0.017])
						];
					}),
					...[-0.01, 0.01].map((along) => put('trim', [along, 0], [0.003, 0.029], [0.006, 0.0182]))
				];
			case 3: // A radiator.
				return [
					put('nozzles', [0, 0], [0.05, 0.028], [0, 0.007]),
					...steps(7).map((step) =>
						put('plating', [-0.021 + step * 0.042, 0], [0.0025, 0.024], [0.007, 0.015])
					),
					...[-0.0135, 0.0135].map((over) => put('hull', [0, over], [0.052, 0.003], [0.004, 0.012]))
				];
			case 4: // Pipes from one valve box to another.
				return [
					...[-0.008, 0, 0.008].map((over) =>
						put(over ? 'trim' : 'crates', [0, over], [0.075, 0.0035], [0.004, 0.0105])
					),
					...[-0.02, 0.012].map((along) => put('nozzles', [along, 0], [0.004, 0.024], [0, 0.012])),
					...[-0.038, 0.038].map((along) => put('hull', [along, 0], [0.012, 0.027], [0, 0.0145]))
				];
			case 5: // Sheds of different heights, with a lit window.
				return [
					put('plating', [0, 0], [0.04, 0.034], [0, 0.0065]),
					put('hull', [-0.009, s * 0.006], [0.018, 0.016], [0.0065, 0.02]),
					put('trim', [-0.009, s * 0.006], [0.012, 0.01], [0.02, 0.0215]),
					put('hull', [0.009, -s * 0.007], [0.014, 0.014], [0.0065, 0.013]),
					put('nozzles', [0.01, s * 0.008], [0.011, 0.009], [0.0065, 0.011]),
					put('windows', [0.0005, s * 0.006], [0.0015, 0.011], [0.0125, 0.0165], lit)
				];
			default: // A skylight over a workshop.
				return [
					put('nozzles', [0, 0], [0.04, 0.02], [0, 0.0075]),
					...[-0.0125, 0, 0.0125].map((along) =>
						put(along ? 'windows' : 'glass', [along, 0], [0.0085, 0.01], [0.0075, 0.0085], lit)
					),
					...[-0.0095, 0.0095].map((over) =>
						put('hull', [0, over], [0.043, 0.003], [0.004, 0.0105])
					)
				];
		}
	}).flat();
}

/** A handrail along a line of points, on posts. */
function railing(points: Point[], high: number, more: More = nearBoth, up: Point = [0, 0, 1]) {
	const top = points.map((point) => point.map((n, i) => n + up[i] * high) as Point);
	return points.flatMap((point, i) => [
		beam('trim', point, top[i], 0.0018, 0.0018, more),
		...(i ? [beam('trim', top[i - 1], top[i], 0.0018, 0.0018, more)] : [])
	]);
}

/** One of the great drums that the landers carry: eight flat sides, a belt, clamps and a hatch on top. */
function vat(color: Paint, y: number, long: number, r: number, z: number, i: number): ModelPart[] {
	const ring = (size: number, along: number): Point[] =>
		Array.from({ length: 8 }, (_, n) => {
			const turn = ((n + 0.5) / 8) * Math.PI * 2;
			return [Math.cos(turn) * size, along, z + Math.sin(turn) * size];
		});
	const half = long / 2;
	const piece = (paint: Paint, [a, ra]: Span, [b, rb]: Span, more: More = {}) =>
		solid(paint, ring(ra, y + a), ring(rb, y + b), { surface: undefined, ...more });
	const top = z + r * Math.cos(Math.PI / 8);
	return [
		piece(color, [-half * 0.86, r], [half * 0.86, r]),
		piece('trim', [half * 0.86, r], [half, r * 0.7]),
		piece('trim', [-half, r * 0.7], [-half * 0.86, r]),
		piece('nozzles', [-half * 1.06, r * 0.4], [half * 1.06, r * 0.4]),
		...[-0.62, 0.62].map((share) =>
			piece('plating', [half * share - 0.006, r * 1.035], [half * share + 0.006, r * 1.035])
		),
		piece('nozzles', [-0.004, r * 1.012], [0.004, r * 1.012], near),
		...[-0.42, -0.21, 0.21, 0.42].map((share) =>
			piece(color, [half * share - 0.002, r * 1.02], [half * share + 0.002, r * 1.02], near)
		),
		// A ladder up to a catwalk around the hatch.
		...[-0.007, 0.007].map((off) =>
			beam(
				'trim',
				[r * 0.98, y + half * 0.74 + off, z + r * 0.3],
				[r * 0.42, y + half * 0.74 + off, z + r * 0.96],
				0.0018,
				0.0018,
				nearBoth
			)
		),
		...steps(8).map((share) =>
			block(
				'trim',
				[blend(r * 0.96, r * 0.44, share), y + half * 0.74, z + blend(r * 0.32, r * 0.94, share)],
				[0.002, 0.014, 0.002],
				nearBoth
			)
		),
		...railing(
			[-0.17, -0.057, 0.057, 0.17].map((share): Point => [r * 0.26, y + long * share, top + 0.006]),
			0.011
		),
		...[-0.3, 0.3].map((share) =>
			block('nozzles', [0, y + long * share, top + 0.004], [r * 0.3, 0.012, 0.01], near)
		),
		block('plating', [0, y, top + 0.003], [r * 0.5, long * 0.34, 0.008], { bevel: 0.002 }),
		block('trim', [0, y + long * 0.05, top + 0.009], [r * 0.26, long * 0.14, 0.006], near),
		block('windows', [0, y - long * 0.1, top + 0.0085], [r * 0.3, 0.004, 0.003], {
			...near,
			light: i % 2 ? 'steady' : 'blips'
		}),
		...steps(5).map((share) =>
			block(
				'nozzles',
				[r * 0.62, y + (share - 0.5) * long * 0.5, z + r * 0.75],
				[r * 0.2, 0.004, 0.01],
				nearBoth
			)
		)
	];
}

/**
 * A lander that takes one drum or something as large down to a planet: a frame around it, a cab in
 * front and an engine at each corner.
 */
function lander(color: Paint, y: number, z: number, i: number, slot: Slot): ModelPart[] {
	const r = 0.075;
	const ring = (x: number, along: number, size: number, height: number): Point[] =>
		Array.from({ length: 8 }, (_, n) => {
			const turn = ((n + 0.5) / 8) * Math.PI * 2;
			return [x + Math.cos(turn) * size, along + Math.sin(turn) * size, height];
		});
	const pod = (along: number, paint: Paint, a: Span, b: Span, more: More = MIRROR) =>
		solid(paint, ring(0.091, along, a[0], z + a[1]), ring(0.091, along, b[0], z + b[1]), {
			surface: undefined,
			...more
		});
	const cab = (from: Span, to: Span, low: number, high: number): [Point[], Point[]] => {
		const loop = ([wide, along]: Span, height: number): Point[] => [
			[-wide, y + 0.06, z + height],
			[wide, y + 0.06, z + height],
			[wide * 0.8, y + along, z + height],
			[-wide * 0.8, y + along, z + height]
		];
		return [loop(from, low), loop(to, high)];
	};
	const plain = { surface: undefined };
	return [
		...(slot.aboard
			? slot.kind === 'own'
				? vat(color, y, 0.116, r, z, i)
				: stow({ ...slot, paint: color }, [0, y, z], [0.112, 0.114, 0.142])
			: [-0.024, 0.024].map((x) =>
					block('trim', [x, y, z - r + 0.008], [0.012, 0.13, 0.012], { bevel: 0.002 })
				)),
		block('nozzles', [0, y, z - r - 0.002], [0.12, 0.15, 0.012], { bevel: 0.004 }),
		...[-0.05, 0.05].flatMap((off) => [
			block('hull', [0.066, y + off, z + 0.012], [0.05, 0.016, 0.05], { ...MIRROR, bevel: 0.004 }),
			block('plating', [0, y + off, z + r - 0.001], [0.09, 0.014, 0.012], { bevel: 0.003 }),
			pod(y + off, 'nozzles', [0.015, -0.075], [0.012, -0.05]),
			pod(y + off, 'hull', [0.021, -0.052], [0.021, 0.028]),
			pod(y + off, 'crates', [0.0225, 0.012], [0.0225, 0.02]),
			pod(y + off, 'hull', [0.021, 0.028], [0.014, 0.038]),
			pod(y + off, 'nozzles', [0.01, 0.036], [0.01, 0.0395], nearBoth)
		]),
		...[-0.016, 0.016].map((off) =>
			block('trim', [0.091, y + off, z + 0.012], [0.007, 0.036, 0.007], nearBoth)
		),
		solid('hull', ...cab([0.05, 0.088], [0.046, 0.086], -0.03, 0.03), plain),
		solid('glass', ...cab([0.047, 0.0865], [0.036, 0.08], 0.03, 0.041), { ...plain, gloss: 1 }),
		solid('hull', ...cab([0.036, 0.079], [0.032, 0.076], 0.041, 0.047), plain),
		block('faction', [0, y + 0.067, z + 0.0475], [0.05, 0.007, 0.002]),
		...[0.012, 0.03].map((x) =>
			block('windows', [x, y + 0.0885, z - 0.008], [0.009, 0.003, 0.006], { ...MIRROR, ...LIT })
		),
		// Hatches, vents and a striped sill on the cab, and ribs around the engines.
		block('plating', [0.024, y + 0.0885, z - 0.0205], [0.02, 0.003, 0.012], nearBoth),
		block('crates', [0, y + 0.089, z - 0.0005], [0.08, 0.002, 0.003], near),
		...[0.066, 0.072, 0.078].map((along) =>
			block('nozzles', [0.0445, y + along, z + 0.004], [0.009, 0.0025, 0.026], nearBoth)
		),
		...[-0.05, 0.05].flatMap((off) =>
			[-0.036, -0.022, -0.008].map((up) =>
				pod(y + off, 'plating', [0.0225, up], [0.0225, up + 0.004], nearBoth)
			)
		),
		block('trim', [0, y - 0.068, z], [0.07, 0.016, 0.06], { bevel: 0.004 }),
		...[-0.02, 0.02].map((x) =>
			block('nozzles', [x, y - 0.0765, z + 0.01], [0.02, 0.003, 0.02], near)
		)
	];
}

/** An open hold full of containers, stacked to different heights, or of larger things in rows. */
function hold(y: number, seed: number, share: number, slot: Slot): ModelPart[] {
	const random = dice(seed);
	const [long, wide] = HOLD;
	const [x, z] = [0.203, RIM + at(UPPER, y)[2]];
	const paints: Paint[] = [
		'crates',
		'otherCrates',
		'crates',
		'hull',
		'otherCrates',
		'plating',
		'crates'
	];
	const paint = () => paints[Math.floor(random() * paints.length)];
	const [columns, rows] = [8, 6];
	const [w, l] = [(wide - 0.012) / columns, (long - 0.012) / rows];
	const place = (column: number, row: number): Span => [
		x + (column + 0.5 - columns / 2) * w,
		y + (row + 0.5 - rows / 2) * l
	];
	return [
		block('nozzles', [x, y, z + 0.004], [wide, long, 0.012], MIRROR),
		...[-1, 1].flatMap((side) => [
			block('hull', [x + (side * wide) / 2, y, z + 0.008], [0.008, long + 0.008, 0.022], MIRROR),
			block('hull', [x, y + (side * long) / 2, z + 0.008], [wide, 0.008, 0.022], MIRROR),
			block('crates', [x, y + (side * long) / 2, z + 0.0195], [wide * 0.96, 0.004, 0.002], nearBoth)
		]),
		...(slot.kind === 'own'
			? []
			: Array.from({ length: 6 }, (_, n): ModelPart[] =>
					n + 0.5 > share * 6
						? []
						: stow(
								{ ...slot, paint: paint() },
								[
									x + ((n % 2) - 0.5) * wide * 0.47,
									y + (1 - Math.floor(n / 2)) * long * 0.31,
									z + 0.04
								],
								[wide * 0.44, long * 0.29, 0.058]
							)
				).flat()),
		// The lower tiers, and the tops of the stacks as separate containers up close.
		...Array.from({ length: slot.kind === 'own' ? 8 : 0 }, (_, n) => {
			const [a, b] = [place((n % 4) * 2 + 0.5, 0)[0], place(0, Math.floor(n / 4) * 3 + 1)[1]];
			const color = paint();
			return ((n * 5) % 8) + 0.5 > share * 8
				? []
				: [block(color, [a, b, z + 0.018], [w * 1.9, l * 2.92, 0.02], MIRROR)];
		}).flat(),
		...Array.from({ length: slot.kind === 'own' ? columns * rows : 0 }, (_, n): ModelPart[] => {
			const tiers = Math.floor(random() * 4.4);
			const color = paint();
			const under = Math.floor((n % columns) / 2) + Math.floor(n / columns / 3) * 4;
			if (!tiers || ((under * 5) % 8) + 0.5 > share * 8) return [];
			const high = tiers * 0.0075;
			return [
				block(
					color,
					[...place(n % columns, Math.floor(n / columns)), z + 0.028 + high / 2],
					[w * 0.88, l * 0.92, high],
					nearBoth
				)
			];
		}).flat()
	];
}

/** A crane as wide as the ship's back, over the slot and the holds on both sides of it. */
function gantry(y: number, hook: number, cargo: Paint): ModelPart[] {
	const foot = RIM + at(UPPER, y)[2];
	const top = foot + 0.125;
	return [
		...[-0.026, 0.026].flatMap((off) => [
			beam('crates', [LEG, y + off, foot], [LEG - 0.012, y + off, top], 0.012, 0.012, MIRROR),
			block('hull', [LEG, y + off, foot + 0.008], [0.022, 0.026, 0.014], {
				...MIRROR,
				bevel: 0.003
			}),
			block('crates', [0, y + off, top], [LEG * 2 + 0.02, 0.011, 0.02]),
			...railing(
				steps(16).map((share): Point => [blend(-LEG, LEG, share), y + off * 1.25, top + 0.01]),
				0.011,
				near
			)
		]),
		...[0, 1, 2, 3, 4].map((n) => {
			const side = n % 2 ? 0.026 : -0.026;
			return beam(
				'crates',
				[LEG - n * 0.0024, y + side, foot + 0.012 + n * 0.021],
				[LEG - (n + 1) * 0.0024, y - side, foot + 0.012 + (n + 1) * 0.021],
				0.004,
				0.004,
				nearBoth
			);
		}),
		...steps(18).map((share, n) =>
			beam(
				'trim',
				[blend(-0.27, 0.24, share), y - 0.026, top],
				[blend(-0.24, 0.27, share), y + 0.026, top],
				n % 2 ? 0.003 : 0.004,
				0.003,
				near
			)
		),
		// The cab, and what it's lifting.
		block('hull', [hook, y, top + 0.018], [0.056, 0.062, 0.022], { bevel: 0.004 }),
		block('windows', [hook, y + 0.032, top + 0.018], [0.042, 0.003, 0.009], LIT),
		...steps(3).map((share) =>
			block(
				'nozzles',
				[hook - 0.015 + share * 0.03, y - 0.006, top + 0.0295],
				[0.004, 0.034, 0.002],
				near
			)
		),
		...[-0.014, 0.014].flatMap((off) =>
			[-0.016, 0.016].map((over) =>
				block('nozzles', [hook + over, y + off, top - 0.022], [0.0018, 0.0018, 0.034], near)
			)
		),
		block('trim', [hook, y, top - 0.04], [0.042, 0.04, 0.005]),
		...[-0.0105, 0.0105].map((over, n) =>
			block(n ? cargo : 'hull', [hook + over, y, top - 0.053], [0.019, 0.046, 0.02])
		)
	];
}

/** Two shelves of containers along the gap, in lengths between pillars, with lit walkways. */
function racks([aft, fore]: Span, bays: number, share: number, seed: number): ModelPart[] {
	const random = dice(613 + seed);
	const pitch = (fore - aft) / bays;
	const paints: Paint[] = [
		'crates',
		'otherCrates',
		'trim',
		'hull',
		'otherCrates',
		'crates',
		'plating'
	];
	const edge = (y: number) => Math.min(at(UPPER, y)[1], at(LOWER, y)[1]);
	return Array.from({ length: bays }, (_, bay): ModelPart[] => {
		const [y, next] = [aft + pitch * bay, aft + pitch * (bay + 1)];
		const [a, b] = [edge(y), edge(next)];
		const strip = (color: Paint, inset: Span, zs: Span, more: More = MIRROR) => {
			const loop = (z: number): Point[] => [
				[a - inset[0], y, z],
				[b - inset[0], next, z],
				[b - inset[1], next, z],
				[a - inset[1], y, z]
			];
			return solid(color, loop(zs[0]), loop(zs[1]), { surface: undefined, ...more });
		};
		const count = 5;
		return [
			strip('trim', [0.006, 0.06], [-0.005, 0.0]),
			strip('windows', [0.0035, 0.006], [-0.0045, -0.0005], { ...MIRROR, ...LIT }),
			beam(
				'trim',
				[a - 0.008, y, SILL - 0.004],
				[a - 0.008, y, RIM + 0.004],
				0.0065,
				0.0065,
				MIRROR
			),
			beam('hull', [a - 0.012, y, SILL], [b - 0.012, next, 0], 0.003, 0.003, nearBoth),
			...[SILL, 0].flatMap((floor) =>
				Array.from({ length: count }, (_, n): ModelPart[] => {
					const chance = random();
					const along = (n + 0.5) / count;
					const x = blend(a, b, along) - 0.032;
					const tall = floor < 0 ? 0.044 : 0.041;
					const stacked = random() < 0.45;
					const long = (pitch / count) * 0.86;
					const paint = () => paints[Math.floor(random() * paints.length)];
					return (stacked ? [0, 1] : [0]).flatMap((level) => {
						const high = stacked ? tall / 2 - 0.002 : tall * (0.7 + random() * 0.3);
						const color = paint();
						if (chance > share * 0.88) return [];
						return block(
							color,
							[x, blend(y, next, along), floor + 0.001 + high / 2 + level * (high + 0.002)],
							[0.036, long, high],
							MIRROR
						);
					});
				}).flat()
			)
		];
	}).flat();
}

/** Half the width of an engine house, its middle, and its top and bottom. */
const ENGINE = { x: 0.3, wide: 0.175, top: 0.125, low: -0.15 };

/** An engine house as wide as a town block, wrapped in cooling fins, with a deep mouth at the back. */
function engineHouse(): ModelPart[] {
	const { x, wide, top, low } = ENGINE;
	const loop = (y: number, grow: number): Point[] => {
		const [w, t, b] = [wide + grow, top + grow, low - grow];
		const cut = 0.045;
		return [
			[x - w + cut, y, t],
			[x + w - cut, y, t],
			[x + w, y, t - cut],
			[x + w, y, b + cut],
			[x + w - cut, y, b],
			[x - w + cut, y, b],
			[x - w, y, b + cut],
			[x - w, y, t - cut]
		];
	};
	const middle = (top + low) / 2;
	const ring = (
		color: Paint,
		[aft, fore]: Span,
		inside: number,
		outside: number,
		more: More = MIRROR
	) => {
		const [ia, ib, oa, ob] = [
			loop(aft, inside),
			loop(fore, inside),
			loop(aft, outside),
			loop(fore, outside)
		];
		return ia.map((_, n) => {
			const next = (n + 1) % 8;
			return solid(color, [ia[n], ib[n], ib[next], ia[next]], [oa[n], ob[n], ob[next], oa[next]], {
				surface: undefined,
				...more
			});
		});
	};
	return [
		solid('plating', loop(-0.86, -0.012), loop(-0.6, -0.012), MIRROR),
		solid('hull', loop(-0.6, -0.012), loop(-0.55, -0.05), MIRROR),
		...steps(8).flatMap((share) => {
			const y = -0.845 + share * 0.2;
			return [
				solid(share === 0.5 ? 'crates' : 'hull', loop(y, 0), loop(y + 0.012, 0), {
					surface: undefined,
					...MIRROR
				})
			];
		}),
		...ring('hull', [-0.97, -0.86], -0.022, 0.003),
		...ring('faction', [-0.945, -0.93], 0, 0.006),
		...ring('plating', [-0.918, -0.9], 0, 0.0055, nearBoth),
		...ring('trim', [-0.967, -0.962], 0, 0.0055, nearBoth),
		...ring('nozzles', [-0.884, -0.878], 0, 0.0045, nearBoth),
		// Ducts over the fins with valve boxes on them, and lit doors by the mouth.
		...[-0.085, -0.035, 0.05, 0.095].flatMap((over) => [
			block(
				over === 0.05 ? 'crates' : 'trim',
				[x + over, -0.735, top + 0.004],
				[0.007, 0.245, 0.007],
				nearBoth
			),
			...[-0.832, -0.732, -0.657].map((y) =>
				block('hull', [x + over, y, top + 0.004], [0.017, 0.014, 0.012], nearBoth)
			)
		]),
		...[-0.055, 0.02].flatMap((up) => [
			block(
				up > 0 ? 'crates' : 'trim',
				[x + wide + 0.004, -0.735, middle + up],
				[0.007, 0.245, 0.007],
				nearBoth
			),
			...[-0.832, -0.782, -0.707, -0.657].map((y) =>
				block('hull', [x + wide + 0.004, y, middle + up], [0.012, 0.012, 0.018], nearBoth)
			)
		]),
		...steps(5).flatMap((share) => {
			const z = blend(low + 0.065, top - 0.065, share);
			return [
				block('nozzles', [x + wide + 0.004, -0.89, z], [0.006, 0.012, 0.016], nearBoth),
				block('windows', [x + wide + 0.0075, -0.89, z], [0.002, 0.007, 0.009], {
					...nearBoth,
					...LIT
				})
			];
		}),
		block('nozzles', [x, -0.865, middle], [wide * 1.9, 0.01, (top - low) * 0.9], MIRROR),
		// A walkway with offices across the mouth.
		block('trim', [x, -0.93, middle], [wide * 1.9, 0.05, 0.012], MIRROR),
		block('windows', [x, -0.956, middle], [wide * 1.8, 0.003, 0.006], { ...MIRROR, ...LIT }),
		...[-0.5, 0, 0.5].map((share) =>
			block(
				'trim',
				[x + share * wide * 1.32 + (share ? 0 : 0.0001), -0.9, middle],
				[0.01, 0.06, (top - low) * 0.88],
				nearBoth
			)
		)
	];
}

const base = design(
	'hinterland',
	'Hinterland',
	'hallam',
	6,
	'Slots',
	'One of these can keep a whole planet fed. The landers down its back each take a drum the size of an office block to the ground, then come back up for the next one. Hallam built the first one by accident: nobody told the second shift to stop.',
	(k, e, _length, details) => {
		const { parts, box, station, finish } = k;
		const share = details.load / STAGES;
		const drums = manifest(details, 7, { own: 0.55 });
		const holds = manifest(details, HOLDS.length * 2, { own: 0.5 });
		const inner = (y: number) => (y > OPEN[0] ? TRENCH : 0);

		// The two hulls, and the dark core that joins them deep inside.
		parts.push(
			...hull(1, inner, [0.95, 0.86, 0.66, 0.34, 0.02, -0.3, OPEN[0], -0.58, -0.7]),
			...hull(-1, () => 0, [0.985, 0.86, 0.66, 0.34, 0.02, -0.3, -0.62])
		);
		for (const [fore, aft, w] of [
			[0.74, 0.52, 0.3],
			[0.52, 0.2, 0.37],
			[0.2, -0.62, 0.38]
		])
			box('nozzles', 0, (fore + aft) / 2, -0.002, w * 2, fore - aft, RIM - SILL + 0.01);

		// Armor, with the largest plates on the back.
		parts.push(
			...armor(11, 1, 0, [0.53, 0.84], [0.1, 0.97], [5, 3], TRENCH),
			...armor(12, 1, 0, [-0.55, 0.51], [0.1, 0.97], [17, 3], TRENCH),
			...armor(13, 1, 1, [-0.68, 0.85], [0.03, 0.97], [24, 3]),
			...armor(14, 1, 2, [-0.68, 0.85], [0.05, 0.62], [26, 1]),
			...armor(15, -1, 1, [-0.6, 0.85], [0.03, 0.97], [22, 3]),
			...armor(17, 1, 0, [-0.69, -0.57], [0.02, 0.97], [2, 5]),
			...armor(18, 1, 0, [0.87, 0.945], [0.12, 0.96], [2, 3], TRENCH),
			...armor(19, -1, 0, [0.6, 0.97], [0.02, 0.97], [6, 4]),
			...armor(16, -1, 2, [-0.6, 0.85], [0.3, 0.94], [22, 1])
		);
		// Bands that every Hallam freighter wears, the owner's stripe, and rows of cabins.
		for (const y of [0.6, -0.4])
			parts.push(
				...[1, 2].map((face) => panel('crates', 1, face, [y - 0.018, y + 0.018], [0, 1], 0.0065)),
				panel('crates', 1, 0, [y - 0.018, y + 0.018], [0.02, 1], 0.0065, MIRROR, inner(y))
			);
		parts.push(
			...[
				[-0.68, -0.44],
				[-0.36, 0.34],
				[0.34, 0.56]
			].map((ys) => panel('faction', 1, 2, ys as Span, [0.68, 0.86], 0.006)),
			...steps(60)
				.slice(0, -1)
				.map((share) =>
					panel(
						'windows',
						1,
						3,
						[blend(-0.68, 0.84, share), blend(-0.68, 0.84, share) + 0.017],
						[0.25, 0.7],
						0.003,
						{ ...MIRROR, ...LIT }
					)
				)
		);
		// Frames that split the cabin windows into three decks of small panes, with some rooms dark.
		const cabins = dice(433);
		const pane = 0.00425;
		const frame = (color: Paint, ys: Span, shares: Span, lift: number) =>
			panel(color, 1, 3, ys, shares, lift, nearBoth);
		for (const share of steps(60).slice(0, -1)) {
			const y = blend(-0.68, 0.84, share);
			const [column, deck] = [Math.floor(cabins() * 4), Math.floor(cabins() * 3)];
			parts.push(
				...[1, 2, 3].map((n) =>
					frame('nozzles', [y + n * pane - 0.0006, y + n * pane + 0.0006], [0.23, 0.72], 0.004)
				),
				frame(
					'nozzles',
					[y + column * pane, y + (column + 1) * pane],
					[0.25 + deck * 0.15, 0.4 + deck * 0.15],
					0.0036
				)
			);
		}
		for (const share of steps(12).slice(0, -1))
			for (const up of [0.4, 0.55])
				parts.push(
					frame(
						'hull',
						[blend(-0.68, 0.84, share), blend(-0.68, 0.84, share + 1 / 12)],
						[up - 0.025, up + 0.025],
						0.0045
					)
				);

		// Machinery on the back and the flanks, clear of what already stands there.
		const taken: Taken = (x, y) =>
			SILOS.some(([sx, sy, r]) => Math.hypot(x - sx, y - sy) < r * 1.2 + 0.026) ||
			TURRETS.some(([tx, ty]) => Math.hypot(x - tx, y - ty) < 0.055) ||
			[0.6, -0.4].some((band) => Math.abs(y - band) < 0.045) ||
			(x < 0.31 && y < 0.27) ||
			(x < 0.42 && y < -0.42);
		parts.push(
			...works(301, 1, 0, [0.5, 0.84], [0.4, 0.85], 8, taken, TRENCH),
			...works(303, 1, 1, [-0.66, 0.84], [0.14, 0.44], 28, taken),
			...works(304, 1, 1, [-0.64, 0.82], [0.58, 0.86], 25, taken),
			...works(305, 1, 2, [-0.64, 0.8], [0.2, 0.42], 26),
			...works(306, -1, 1, [-0.56, 0.8], [0.25, 0.7], 26),
			...works(309, 1, 0, [0.868, 0.935], [0.45, 0.7], 2, taken, TRENCH)
		);

		// The two prongs of the bow, with floodlights along their edges.
		parts.push(
			block('crates', [0.197, 0.951, RIM + 0.007], [0.158, 0.006, 0.014], MIRROR),
			block('nozzles', [0.197, 0.951, RIM + 0.031], [0.15, 0.004, 0.02], MIRROR),
			...steps(5).map((share) =>
				block('windows', [blend(0.135, 0.259, share), 0.953, RIM + 0.031], [0.019, 0.004, 0.011], {
					...MIRROR,
					...LIT
				})
			),
			...[0.155, 0.235].flatMap((x) => [
				block('plating', [x, 0.945, RIM - 0.008], [0.03, 0.02, 0.016], { ...MIRROR, bevel: 0.003 }),
				block('windows', [x, 0.956, RIM - 0.008], [0.022, 0.003, 0.01], { ...MIRROR, ...LIT })
			])
		);

		// Cargo between the hulls, and the open dock between the prongs, where the landers come and go.
		parts.push(...racks([-0.6, 0.72], 22, share, details.seed));
		parts.push(
			...[0.165, 0.255].flatMap((x, i) =>
				[0, 1].map((level) =>
					block(
						i === level ? 'crates' : 'otherCrates',
						[x, 0.775, SILL + 0.022 + level * 0.044],
						[0.085, 0.06, 0.042],
						MIRROR
					)
				)
			),
			block('nozzles', [0, 0.743, 0], [TRENCH * 2, 0.006, 0.11]),
			block('windows', [0, 0.747, -0.006], [0.2, 0.004, 0.075], LIT),
			...steps(6).map((share) =>
				block('trim', [blend(-0.1, 0.1001, share), 0.75, -0.006], [0.004, 0.006, 0.08])
			),
			block('crates', [0, 0.75, RIM + 0.012], [TRENCH * 2, 0.012, 0.016]),
			// The pad, with a lit edge and stripes out to the open end.
			block('plating', [0, 0.87, SILL + 0.001], [0.22, 0.19, 0.006]),
			...steps(11).map((share) =>
				block('windows', [0.105, blend(0.785, 0.955, share), SILL + 0.005], [0.005, 0.008, 0.004], {
					...MIRROR,
					...LIT
				})
			),
			...steps(4).map((share) =>
				block(
					'crates',
					[blend(0.012, 0.09, share), 0.958, SILL + 0.005],
					[0.011, 0.008, 0.002],
					nearBoth
				)
			),
			...lander('otherCrates', 0.872, SILL + 0.094, 3, drums[0]),
			// Rooms with a view of the slot, in two rows down its walls.
			...steps(40).flatMap((share) => {
				const y = blend(-0.52, 0.91, share);
				const top = RIM + at(UPPER, y)[2];
				return [0.022, 0.038].map((down) =>
					block('windows', [TRENCH - 0.001, y, top - down], [0.003, 0.017, 0.006], {
						...nearBoth,
						...LIT
					})
				);
			}),
			beam('trim', [0.235, 0.9, SILL], [0.265, 0.9, RIM], 0.012, 0.012, MIRROR),
			beam('crates', [0.2, 0.93, SILL], [0.25, 0.925, RIM], 0.006, 0.006, MIRROR)
		);

		// The slot, with a line of landers waiting their turn.
		box(
			'nozzles',
			0,
			(OPEN[0] + OPEN[1]) / 2,
			FLOOR - 0.01,
			TRENCH * 2.02,
			OPEN[1] - OPEN[0],
			0.02
		);
		const colors: Paint[] = ['crates', 'hull', 'otherCrates', 'crates', 'otherCrates', 'hull'];
		colors.forEach((color, i) => {
			const slot = drums[i + 1];
			const paint = details.seed ? slot.paint : color;
			parts.push(...lander(paint, 0.64 - i * 0.2, FLOOR + 0.088, i, slot));
		});
		const edges = [0.948, 0.86, 0.66, 0.34, OPEN[0]];
		parts.push(
			...edges
				.slice(1)
				.map((y, i) => panel('trim', 1, 0, [y, edges[i]], [0.001, 0.07], 0.01, MIRROR, TRENCH)),
			...steps(34).flatMap((share, n) => {
				const y = blend(OPEN[0] + 0.02, 0.93, share);
				return block(
					n % 4 ? 'plating' : 'crates',
					[TRENCH + 0.003, y, RIM + at(UPPER, y)[2] + 0.003],
					[0.012, 0.014, 0.018],
					nearBoth
				);
			}),
			...railing(
				steps(32).map((share): Point => {
					const y = blend(OPEN[0] + 0.01, 0.94, share);
					return [TRENCH + 0.009, y, RIM + at(UPPER, y)[2] + 0.009];
				}),
				0.013
			)
		);

		// Holds of containers on both sides of it, and the cranes that load the landers from them.
		HOLDS.forEach((y, i) => {
			for (const [n, side] of [1, -1].entries()) {
				const seed = 511 + i * 17 + details.seed * (n + 1);
				parts.push(...onSide(hold(y, seed, share, holds[i * 2 + n]), side));
			}
		});
		parts.push(
			block('trim', [LEG, -0.09, RIM + 0.156], [0.014, 0.6, 0.012], MIRROR),
			...gantry(CRANES[0], 0.2, 'crates'),
			...gantry(CRANES[1], -0.17, 'otherCrates')
		);

		// Silos on the shoulders.
		for (const [i, [x, y, r]] of SILOS.entries()) {
			const z = RIM + at(UPPER, y)[2];
			const loop = (size: number, up: number): Point[] =>
				Array.from({ length: 8 }, (_, n) => {
					const turn = ((n + 0.5) / 8) * Math.PI * 2;
					return [x + Math.cos(turn) * size, y + Math.sin(turn) * size, z + up];
				});
			const layer = (color: Paint, a: Span, b: Span, more: More = MIRROR) =>
				solid(color, loop(...a), loop(...b), { surface: undefined, ...more });
			parts.push(
				layer('plating', [r * 1.18, -0.01], [r * 1.14, 0.01]),
				layer('trim', [r, 0], [r, r * 0.4]),
				layer(i % 2 ? 'otherCrates' : 'crates', [r, r * 0.4], [r * 0.6, r * 0.72]),
				layer(i % 2 ? 'otherCrates' : 'crates', [r * 0.6, r * 0.72], [r * 0.56, r * 0.78]),
				layer('plating', [r * 0.4, r * 0.76], [r * 0.34, r * 0.9]),
				layer('windows', [r * 1.015, r * 0.2], [r * 1.015, r * 0.26], { ...MIRROR, ...LIT }),
				beam('trim', [x + r * 1.05, y, z], [x + r * 0.4, y, z + r * 0.82], 0.004, 0.004, nearBoth),
				...loop(r * 1.005, r * 0.4).map((foot, n) =>
					beam('plating', foot, loop(r * 0.6, r * 0.73)[n], 0.0035, 0.0035, nearBoth)
				),
				layer('nozzles', [r * 0.83, r * 0.545], [r * 0.81, r * 0.575], nearBoth),
				...[
					[r * 1.13, 0.01],
					[r * 0.53, r * 0.77]
				].flatMap(([size, up]) => {
					const ring = loop(size, up);
					return railing([...ring, ring[0]], 0.01);
				}),
				block('trim', [x, y, z + r * 0.9 + 0.002], [r * 0.3, r * 0.3, 0.005], nearBoth),
				...[-1, 1].map((side) =>
					block(
						'hull',
						[x - r * 0.98, y + side * r * 0.95, z + 0.008],
						[0.018, 0.02, 0.018],
						nearBoth
					)
				),
				block('crates', [x - r * 1.25, y, z + 0.005], [0.004, r * 1.9, 0.004], nearBoth),
				beam('trim', [TRENCH, y, z + 0.006], [x - r, y, z + 0.012], 0.009, 0.009, MIRROR)
			);
		}

		// The bridge at the stern, tall enough to look out over the cranes, and its radar.
		const deck = RIM + at(UPPER, -0.62)[2];
		box('plating', 0, -0.635, deck, 0.32, 0.15, 0.02, 0.004);
		const roof = house(k, -0.572, deck + 0.008, [0.27, 0.13, 0.165], 8, 3 * M, {
			seed: 71,
			narrows: 0.055
		});
		box('hull', 0.1, -0.605, roof - 0.024, 0.13, 0.028, 0.018, 0.003);
		box('windows', 0.1, -0.59, roof - 0.024, 0.12, 0.002, 0.008);
		parts.push(
			mast([0.05, -0.66, roof], 0.07, MIRROR),
			mast([0, -0.67, roof], 0.11),
			...[0.03, 0.055].map((up, n) =>
				block('trim', [0.05, -0.66, roof + up], [0.036 - n * 0.01, 0.002, 0.002], nearBoth)
			),
			...[0.04, 0.07, 0.095].map((up, n) =>
				block('trim', [0, -0.67, roof + up], [0.06 - n * 0.015, 0.0025, 0.0025], near)
			),
			block('windows', [0, -0.67, roof + 0.112], [0.005, 0.005, 0.005], {
				...near,
				light: 'blips'
			}),
			block('crates', [0, -0.655, roof + 0.004], [0.1, 0.04, 0.008])
		);
		clutter(k, 81, [0.15, 0.26], [0.64, 0.8], RIM + at(UPPER, 0.74)[2], 0.012, 14);
		clutter(k, 82, [0.14, 0.27], [-0.45, -0.42], RIM + at(UPPER, -0.44)[2], 0.012, 8);

		// Intakes over the engines.
		for (const [x, y] of [
			[0.232, -0.5],
			[0.345, -0.52]
		]) {
			const z = RIM + 0.1;
			const loop = (along: number, wide: number, tall: number): Point[] =>
				[
					[-1, 0],
					[-1, 0.62],
					[-0.62, 1],
					[0.62, 1],
					[1, 0.62],
					[1, 0]
				].map(([a, b]) => [x + a * wide, along, z + b * tall]);
			const piece = (color: Paint, a: Point[], b: Point[]) =>
				solid(color, a, b, { surface: undefined, ...MIRROR });
			parts.push(
				piece('hull', loop(y - 0.19, 0.036, 0.05), loop(y + 0.04, 0.046, 0.1)),
				piece('crates', loop(y + 0.02, 0.049, 0.104), loop(y + 0.034, 0.049, 0.104)),
				piece('trim', loop(y + 0.04, 0.046, 0.1), loop(y + 0.05, 0.043, 0.096)),
				piece('nozzles', loop(y + 0.05, 0.037, 0.088), loop(y + 0.052, 0.037, 0.088)),
				...[0.03, 0.05, 0.07].map((up) =>
					block('plating', [x, y + 0.053, z + up], [0.07, 0.004, 0.005], MIRROR)
				),
				...steps(5).map((share) =>
					block(
						'plating',
						[x, y - 0.13 + share * 0.12, z + blend(0.066, 0.092, share)],
						[0.04, 0.008, 0.012],
						nearBoth
					)
				)
			);
		}

		parts.push(...engineHouse());
		// Pipes and tanks between the engine houses.
		box('plating', 0, -0.69, -0.01, 0.24, 0.22, 0.2, 0.02);
		for (const [i, z] of [0.092, 0.092, 0.092].entries())
			parts.push(
				...drum(
					[0.03 + i * 0.03, z],
					[
						[-0.5, 0.012],
						[-0.79, 0.012]
					]
				).body(i === 1 ? 'crates' : 'trim')
			);
		truss(k, 0, [-0.8, -0.56], -0.13, [0.09, 0.02], 6, 0.005);

		for (const [i, aft] of [-0.58, -0.2, 0.18].entries())
			belly(k, [aft, aft + 0.36], 0.27, SILL - 0.12, 0.05, 201 + i * 3);

		// Turrets along the shoulders, the bow and the engine houses.
		const crown = (y: number) => RIM + at(UPPER, y)[2] + 0.024;
		for (const [x, y] of TURRETS)
			if (y < -0.7) station(x, y, 0.15, 0.022);
			else station(x, y, x < 0.3 ? crown(y) : 0.17, 0.02);

		const shape = finish(
			e,
			[
				[0.2, -0.885, 0.05, 0.032],
				[0.3, -0.885, 0.05, 0.032],
				[0.4, -0.885, 0.05, 0.032],
				[0.2, -0.885, -0.078, 0.032],
				[0.3, -0.885, -0.078, 0.032],
				[0.4, -0.885, -0.078, 0.032]
			],
			[
				[0.262, 0.9, -0.085, 0.01],
				[0.42, 0.6, -0.08, 0.01, true],
				[0.388, 0.7, -0.08, 0.01, true],
				[0.475, -0.68, -0.02, 0.01, true],
				[0.475, -0.76, -0.02, 0.01, true]
			],
			[0.49, 0.4, 0.07]
		);
		// One bell bigger than most freighters.
		const main = capitalDrive(0, [[0, -0.78, -0.015, 0.085]]);
		return {
			...shape,
			parts: [...shape.parts, ...main.nozzles],
			engines: [...main.engines, ...shape.engines],
			turning: [
				{
					parts: [
						block('trim', [0, -0.625, roof + 0.02], [0.01, 0.01, 0.03]),
						block('hull', [0, -0.625, roof + 0.042], [0.1, 0.008, 0.022], { bevel: 0.002 }),
						block('nozzles', [0, -0.6205, roof + 0.042], [0.09, 0.002, 0.016])
					],
					at: [0, -0.625],
					speed: 0.8
				}
			],
			sparks: [[LEG, CRANES[0], RIM + 0.17]],
			bellyShade: true,
			panels: 4
		};
	},
	CARGO
);

export const HINTERLAND: ShipDesign = base;
