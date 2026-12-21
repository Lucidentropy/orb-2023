import type { ModelPart } from '$lib/types/orbitalVelocity';
import { block, drive, engineType, pair, sideLights, type ShipDesign } from './shipParts';
import {
	add,
	beam,
	between,
	blend,
	both,
	fine,
	fineBoth,
	sheet,
	solid,
	spike,
	type Paint,
	type Point
} from './solidParts';

type Span = [number, number];

/** The hull from bow to stern: where, half its width, the height of its rail, and of its keel. */
const HULL: [y: number, width: number, rail: number, keel: number][] = [
	[0.66, 0.012, 0.15, 0.06],
	[0.6, 0.06, 0.135, -0.03],
	[0.5, 0.115, 0.11, -0.11],
	[0.36, 0.158, 0.085, -0.17],
	[0.18, 0.183, 0.065, -0.2],
	[0, 0.192, 0.058, -0.21],
	[-0.18, 0.19, 0.062, -0.205],
	[-0.36, 0.18, 0.078, -0.185],
	[-0.52, 0.165, 0.1, -0.145],
	[-0.66, 0.15, 0.125, -0.09],
	[-0.76, 0.14, 0.145, -0.03]
];
const STATIONS = HULL.map(([y]) => y);

/** A place on the hull's side, `up` from 0 at the keel to 1 at the rail, and `out` from the planks. */
function onHull(y: number, up: number, out = 0): Point {
	const next = Math.max(
		1,
		STATIONS.findIndex((at) => at <= y)
	);
	const [ahead, behind] = [HULL[next - 1], HULL[next]];
	const share = (ahead[0] - y) / (ahead[0] - behind[0]);
	const [width, rail, keel] = [1, 2, 3].map((i) => blend(ahead[i], behind[i], share));
	const curve = Math.sin((Math.min(up, 1) * 0.86 + 0.06) * (Math.PI / 2)) ** 0.62;
	return [width * curve + out, y, blend(keel, rail, up)];
}

/** Each stretch of the hull between two sections, from the front one to the one behind. */
const stretches = (from = 0, to = STATIONS.length - 1): Span[] =>
	STATIONS.slice(from, to).map((y, i) => [y, STATIONS[from + i + 1]]);

/** Planks all the way across the hull, between two heights. */
function strake(color: Paint, from: number, to: number, out = 0): ModelPart[] {
	const ring = (y: number): Point[] => {
		const [low, high] = [onHull(y, from, out), onHull(y, to, out)];
		return [low, high, [-high[0], y, high[2]], [-low[0], y, low[2]]];
	};
	return stretches().map(([y0, y1]) => solid(color, ring(y0), ring(y1)));
}

function hull(): ModelPart[] {
	const railAt = (y: number, out = 0): Point => add(onHull(y, 1, out), [0, 0, 0.013]);
	const parts: ModelPart[] = [
		...strake('otherCrates', 0, 0.2),
		...strake('otherCrates', 0.2, 0.42),
		...strake('otherCrates', 0.42, 0.58),
		...strake('trim', 0.56, 0.61, 0.006),
		...strake('plating', 0.6, 0.72, 0.002),
		...strake('hull', 0.71, 0.86, 0.005),
		...strake('trim', 0.85, 0.89, 0.01),
		...stretches().flatMap(([y0, y1]) => {
			const wall = (out: number): Point[] => [
				onHull(y0, 0.86, out),
				onHull(y1, 0.86, out),
				railAt(y1, out),
				railAt(y0, out)
			];
			return [
				solid('plating', wall(-0.012), wall(0.002), both),
				beam('trim', railAt(y0), railAt(y1), 0.009, undefined, both),
				...[0.2, 0.42].map((up) =>
					beam('plating', onHull(y0, up), onHull(y1, up), 0.0035, undefined, fineBoth)
				)
			];
		})
	];
	// Gold frames up the sides, with rivets.
	for (const y of [0.53, 0.4, 0.24, 0.08, -0.08, -0.24, -0.4, -0.55, -0.7]) {
		const frame = [0.06, 0.22, 0.4, 0.58].map((up) => onHull(y, up, 0.002));
		parts.push(
			...frame.slice(1).map((end, i) => beam('trim', frame[i], end, 0.008, undefined, both)),
			...[0.14, 0.31, 0.49].flatMap((up) =>
				[y - 0.03, y + 0.03].map((at) =>
					beam('trim', onHull(at, up, -0.001), onHull(at, up, 0.005), 0.005, undefined, fineBoth)
				)
			)
		);
	}
	// Guns run out of ports in the blue band.
	for (const y of [0.34, 0.2, 0.06, -0.08, -0.22, -0.36]) {
		const port = onHull(y, 0.785);
		parts.push(
			block('trim', [port[0] + 0.004, y, port[2]], [0.012, 0.052, 0.04], fineBoth),
			block('nozzles', [port[0] + 0.009, y, port[2]], [0.008, 0.036, 0.026], fineBoth),
			beam('plating', port, add(port, [0.045, 0, 0]), 0.011, 0.009, both),
			beam('trim', add(port, [0.038, 0, 0]), add(port, [0.05, 0, 0]), 0.0125, undefined, fineBoth)
		);
	}
	return parts;
}

/** The planked deck and what stands on it, between the masts. */
function deck(): ModelPart[] {
	const edge = (y: number): Point => onHull(y, 0.9, -0.008);
	const parts: ModelPart[] = stretches(1, 9).flatMap(([y0, y1]) => {
		const [a, b] = [edge(y0), edge(y1)];
		const floor = (dz: number): Point[] => [
			add(a, [0, 0, dz]),
			add(b, [0, 0, dz]),
			[-b[0], y1, b[2] + dz],
			[-a[0], y0, a[2] + dz]
		];
		const seams = [-0.12, -0.09, -0.06, -0.03, 0, 0.03, 0.06, 0.09, 0.12].filter(
			(x) => Math.abs(x) < Math.min(a[0], b[0])
		);
		return [
			solid('otherCrates', floor(-0.01), floor(0.002)),
			...seams.map((x) =>
				beam('plating', [x, y0, a[2] + 0.002], [x, y1, b[2] + 0.002], 0.0022, undefined, fine)
			)
		];
	});
	for (const y of [0.14, -0.18]) {
		const z = edge(y)[2];
		parts.push(
			block('trim', [0, y, z + 0.008], [0.11, 0.09, 0.018]),
			block('nozzles', [0, y, z + 0.015], [0.09, 0.07, 0.01]),
			...[-0.03, -0.01, 0.01, 0.03].map((x) =>
				block('plating', [x, y, z + 0.02], [0.006, 0.07, 0.006], fine)
			),
			block('plating', [0.13, y, z + 0.016], [0.035, 0.05, 0.03], fineBoth),
			block('trim', [0.13, y, z + 0.032], [0.037, 0.008, 0.004], fineBoth)
		);
	}
	return parts;
}

/** The bowsprit and a gilded figurehead. */
function bow(): ModelPart[] {
	const [foot, tip]: Point[] = [
		[0, 0.48, 0.12],
		[0, 0.985, 0.27]
	];
	const along = (share: number) => between(foot, tip, share);
	return [
		beam('plating', foot, tip, 0.03, 0.014),
		...[0.16, 0.36, 0.54, 0.74].map((share) =>
			beam('trim', along(share), along(share + 0.05), 0.036 - share * 0.017)
		),
		spike('trim', along(0.94), [0, 1, 0.274], 0.018),
		// A bird with its wings laid back along the bow.
		spike('trim', [0, 0.6, 0.08], [0, 0.78, 0.13], 0.032, 0.042),
		beam('trim', [0, 0.655, 0], [0, 0.63, 0.1], 0.02, 0.03),
		...[0, 1, 2].map((i) =>
			spike(
				'trim',
				[0.03, 0.645 - i * 0.012, 0.09 - i * 0.03],
				[0.128 - i * 0.012, 0.5 - i * 0.02, 0.115 - i * 0.04],
				0.018,
				0.011,
				both
			)
		),
		beam('trim', [0, 0.64, 0.02], [0, 0.5, -0.115], 0.014, 0.016),
		beam('trim', [0, 0.5, -0.115], [0, 0.36, -0.178], 0.016),
		block('plating', [0, 0.52, 0.112], [0.15, 0.09, 0.02], { front: [0.55, 1] }),
		block('trim', [0.05, 0.505, 0.13], [0.03, 0.05, 0.024], both)
	];
}

/** One sail, full of light: a fan of panels that spreads up from the middle of its yard and billows out ahead. */
function sail(y: number, z: number, wide: number, deep: number, tall: number): ModelPart[] {
	const [panels, folds, rows] = [9, 4, 7];
	const steps = panels * folds;
	const at = (row: number, step: number): Point => {
		const angle = (step / steps) * Math.PI;
		const puff = Math.sin((step / folds) * Math.PI) ** 2;
		const out = (row / rows) * (0.93 + 0.07 * puff);
		const full = Math.sin(angle) ** 0.7;
		return [
			Math.cos(angle) * wide * out,
			y +
				Math.sin(out * 2.75) * deep * (0.12 + 0.88 * full) +
				puff * out * deep * 0.16 -
				0.05 * Math.cos(angle) ** 2 * out,
			z + Math.sin(angle) ** 0.85 * tall * out
		];
	};
	const yard: Point = [0, y - 0.014, z - 0.004];
	const arm: Point = add(at(rows, 0), [0.02, -0.014, -0.004]);
	return [
		{
			color: 'crates',
			panels,
			cloth: Array.from({ length: rows + 1 }, (_, row) =>
				Array.from({ length: steps + 1 }, (_, step) => at(row, step))
			)
		},
		beam('plating', yard, arm, 0.018, 0.011, both),
		spike('trim', arm, add(arm, [0.05, -0.012, -0.002]), 0.014, undefined, both),
		// The gilded clasp that holds the cloth.
		beam('trim', add(yard, [-0.035, 0.006, 0.004]), add(yard, [0.035, 0.006, 0.004]), 0.026),
		beam('windows', add(yard, [0, 0.02, 0.018]), add(yard, [0, 0.036, 0.026]), 0.017, 0.009, {
			light: 'steady'
		}),
		...[0.3, 0.62].map((share) =>
			beam(
				'trim',
				between(yard, arm, share),
				between(yard, arm, share + 0.05),
				0.02,
				undefined,
				both
			)
		),
		// Ropes from the mast down to the yard.
		beam(
			'plating',
			between(yard, arm, 0.85),
			[0.01, y - 0.03, z + tall * 0.9],
			0.0022,
			undefined,
			fineBoth
		)
	];
}

/** A mast in a gilded housing, with sails in tiers that get smaller toward the top. */
function mast(y: number, size: number, sails: number, flag: boolean): ModelPart[] {
	const foot = onHull(y, 0.88)[2];
	/** Masts lean back a little. */
	const at = (z: number): Point => [0, y - 0.09 * size * z, z];
	const tiers = (
		[
			[0.17, 0.37, 0.19, 0.235],
			[0.37, 0.31, 0.16, 0.2],
			[0.54, 0.24, 0.13, 0.165]
		] as const
	).slice(0, sails);
	const [highest, , , height] = tiers[tiers.length - 1];
	const top = 0.09 + (highest + height) * size;
	const tied = at(0.05 + 0.44 * size);
	const rail = (dy: number) => add(onHull(y + dy - 0.02, 1), [0, 0, 0.01]);
	const parts: ModelPart[] = [
		beam('plating', at(foot), at(top), 0.024, 0.013),
		// The housing narrows in steps.
		beam('trim', at(foot - 0.005), at(foot + 0.02), 0.06, 0.056),
		beam('plating', at(foot + 0.02), at(foot + 0.08), 0.046, 0.038),
		beam('trim', at(foot + 0.08), at(foot + 0.095), 0.046),
		beam('plating', at(foot + 0.095), at(foot + 0.13), 0.034, 0.03),
		beam('trim', at(foot + 0.13), at(foot + 0.142), 0.037),
		spike('trim', at(top), at(top + 0.07), 0.018),
		...tiers.flatMap(([up, wide, deep, tall]) => {
			const z = 0.05 + up * size;
			return sail(at(z)[1] + 0.02, z, wide * size, deep * size, tall * size);
		}),
		// Shrouds down to the rail, with rungs.
		...[-0.05, 0, 0.05].map((dy) => beam('plating', tied, rail(dy), 0.0024, undefined, fineBoth)),
		...[0.2, 0.34, 0.48, 0.62, 0.76].map((share) =>
			beam(
				'plating',
				between(rail(-0.05), tied, share),
				between(rail(0.05), tied, share),
				0.002,
				undefined,
				fineBoth
			)
		)
	];
	if (!flag) return parts;
	const nest = top - 0.028;
	const pole = at(top + 0.056);
	parts.push(
		beam('trim', at(nest - 0.012), at(nest), 0.026, 0.036),
		beam('plating', at(nest), at(nest + 0.024), 0.034, 0.038),
		beam('trim', at(nest + 0.024), at(nest + 0.03), 0.041),
		...[-1, 1].map((side) =>
			sheet(
				'faction',
				[
					pole,
					add(pole, [side * 0.004, -0.09, 0.004]),
					add(pole, [side * 0.045, -0.16, -0.004]),
					add(pole, [side * 0.03, -0.01, 0])
				],
				0.006
			)
		)
	);
	return parts;
}

/** How far back the carved stern is at some height, as it leans away toward the top. */
const sternAt = (z: number) => -0.815 - Math.max(0, z) * 0.13;
/** The carved stern's outline: half its width at each height, sweeping in like a bell. */
const STERN: [z: number, wide: number][] = [
	[0.055, 0.27],
	[0.085, 0.262],
	[0.115, 0.215],
	[0.155, 0.176],
	[0.205, 0.145],
	[0.265, 0.12],
	[0.33, 0.1],
	[0.4, 0.085]
];

/** The raised stern: a cabin and wheel, and behind them a tall carved back full of windows. */
function stern(): ModelPart[] {
	/** One storey, narrower toward the back and wider toward the top. */
	const storey = (color: Paint, [y0, y1]: Span, [z0, z1]: Span, wide: number, flare = 0.01) => {
		const ring = (w: number, back: number, z: number, rise: number): Point[] => [
			[w, y0, z],
			[-w, y0, z],
			[-w * 0.93, back, z + rise],
			[w * 0.93, back, z + rise]
		];
		return solid(color, ring(wide, y1, z0, 0), ring(wide + flare, y1, z1, 0.012));
	};
	const wheel: Point = [0, -0.505, 0.215];
	const rim = (angle: number, r: number): Point => [
		Math.cos(angle) * r,
		wheel[1] + Math.sin(angle) * r * 0.75,
		wheel[2] + Math.sin(angle) * r * 0.65
	];
	/** A place on the carved back, `out` from its face. */
	const onBack = (x: number, z: number, out = 0): Point => [x, sternAt(z) - 0.02 - out, z];
	/** A lit window with a gold sill, taller ones with a pointed top. */
	const pane = (x: number, z: number, w: number, h: number, more = both): ModelPart[] => {
		const outline = (out: number, grow: number): Point[] => [
			onBack(x - w - grow, z - h - grow, out),
			onBack(x + w + grow, z - h - grow, out),
			onBack(x + w + grow, z + h * 0.6, out),
			onBack(x, z + h + grow * 1.6, out),
			onBack(x - w - grow, z + h * 0.6, out)
		];
		return [
			solid('windows', outline(-0.004, 0), outline(0.005, 0), { ...more, light: 'steady' }),
			solid('trim', outline(-0.004, 0.005), outline(0.0025, 0.005), { ...more, closeUp: true })
		];
	};
	/** A curl of gold, wound in toward its middle. */
	const curl = (x: number, z: number, size: number, turn: number, way = 1): ModelPart[] => {
		const spot = (step: number): Point => {
			const angle = turn + step * 0.9 * way;
			const r = size * (1 - step * 0.13);
			return onBack(x + Math.cos(angle) * r, z + Math.sin(angle) * r, 0.006);
		};
		return [0, 1, 2, 3, 4, 5].map((i) =>
			beam('trim', spot(i), spot(i + 1), size * 0.24, size * 0.19, both)
		);
	};
	const parts: ModelPart[] = [
		storey('plating', [-0.46, -0.815], [0.07, 0.15], 0.148),
		storey('trim', [-0.45, -0.815], [0.15, 0.162], 0.158),
		storey('hull', [-0.56, -0.815], [0.16, 0.23], 0.15),
		storey('trim', [-0.55, -0.815], [0.23, 0.243], 0.16),
		storey('otherCrates', [-0.565, -0.8], [0.243, 0.248], 0.142, 0),
		...[-0.62, -0.68, -0.74].flatMap((y) => [
			block('trim', [0.154, y, 0.197], [0.016, 0.046, 0.05], both),
			block('windows', [0.16, y, 0.197], [0.01, 0.032, 0.036], { ...both, light: 'steady' })
		]),
		beam('trim', [0.155, -0.56, 0.288], [0.148, -0.83, 0.302], 0.009, undefined, both),
		beam('trim', [0.155, -0.56, 0.285], [0.05, -0.56, 0.285], 0.007, undefined, both),
		...[-0.56, -0.63, -0.7, -0.77].map((y) =>
			beam('trim', [0.153, y, 0.24], [0.153, y, 0.292], 0.006, undefined, fineBoth)
		),
		beam('plating', [0, -0.505, 0.16], wheel, 0.014, 0.01),
		...Array.from({ length: 10 }, (_, i) =>
			beam('trim', rim((i * Math.PI) / 5, 0.042), rim(((i + 1) * Math.PI) / 5, 0.042), 0.007)
		),
		...Array.from({ length: 8 }, (_, i) =>
			beam('plating', wheel, rim((i * Math.PI) / 4, 0.062), 0.0045, undefined, fine)
		),
		// The flare of the hull out to the corners of the carved back.
		solid(
			'plating',
			[
				[0.12, -0.5, 0.075],
				[0.12, -0.83, 0.03],
				[0.12, -0.83, 0.13]
			],
			[
				[0.172, -0.5, 0.08],
				[0.264, -0.83, 0.058],
				[0.264, -0.83, 0.085]
			],
			both
		)
	];
	STERN.slice(1).forEach(([z1, w1], i) => {
		const [z0, w0] = STERN[i];
		const face = (out: number): Point[] => [
			onBack(-w0, z0, out),
			onBack(w0, z0, out),
			onBack(w1, z1, out),
			onBack(-w1, z1, out)
		];
		parts.push(
			solid(i === 1 || i === 4 ? 'hull' : 'plating', face(-0.035), face(0)),
			beam('trim', onBack(w0, z0), onBack(w1, z1), 0.0095, undefined, both)
		);
		if (i % 2 === 0)
			parts.push(beam('trim', onBack(-w1, z1, 0.002), onBack(w1, z1, 0.002), 0.0065));
	});
	const [[low, widest], [, second]] = STERN;
	const [top, narrow] = STERN[STERN.length - 1];
	parts.push(
		beam('trim', onBack(-widest, low, 0.002), onBack(widest, low, 0.002), 0.012),
		// Rows of small windows, then tall ones under the crest.
		...[0.085, 0.115, 0.145, 0.175, 0.205].flatMap((x) => pane(x, 0.083, 0.0075, 0.013)),
		...[0.075, 0.1, 0.125, 0.15].flatMap((x) => pane(x, 0.135, 0.007, 0.01)),
		...[0.03, 0.055, 0.08, 0.105].flatMap((x) => pane(x, 0.235, 0.0075, 0.012)),
		...[0.045, 0.07, 0.095, 0.12].flatMap((x) => pane(x, 0.182, 0.007, 0.01)),
		...pane(0.042, 0.298, 0.011, 0.024),
		...pane(0, 0.303, 0.012, 0.028, {} as typeof both),
		// A shell of light in the middle, in gold curls.
		...[-2, -1, 0, 1, 2].map((i) =>
			beam(
				'windows',
				onBack(i * 0.005, 0.098, 0.012),
				onBack(i * 0.017, 0.142 - Math.abs(i) * 0.007, 0.012),
				0.005,
				0.0105,
				{ light: 'steady' }
			)
		),
		beam('trim', onBack(-0.028, 0.09, 0.012), onBack(0.028, 0.09, 0.012), 0.009),
		beam('trim', onBack(0.03, 0.09, 0.01), onBack(0.05, 0.13, 0.01), 0.008, 0.006, both),
		beam('trim', onBack(0.05, 0.13, 0.01), onBack(0.028, 0.165, 0.01), 0.006, 0.007, both),
		spike('trim', onBack(0, 0.158, 0.012), onBack(0, 0.2, 0.004), 0.014),
		spike('trim', onBack(0, 0.088, 0.012), onBack(0, 0.03, 0.004), 0.013),
		...curl(0.054, 0.077, 0.018, 2.4, -1),
		// Curls on the shoulders, and the crest with its shield.
		...curl(widest - 0.05, 0.12, 0.02, 3.6),
		...curl(narrow + 0.004, top - 0.004, 0.026, 3.4),
		...curl(0.03, top + 0.018, 0.022, 0.2),
		solid(
			'hull',
			[
				onBack(0, top - 0.055, 0.004),
				onBack(0.028, top - 0.02, 0.004),
				onBack(0.022, top + 0.026, 0.004),
				onBack(-0.022, top + 0.026, 0.004),
				onBack(-0.028, top - 0.02, 0.004)
			],
			[
				onBack(0, top - 0.045, 0.014),
				onBack(0.02, top - 0.016, 0.014),
				onBack(0.016, top + 0.018, 0.014),
				onBack(-0.016, top + 0.018, 0.014),
				onBack(-0.02, top - 0.016, 0.014)
			]
		),
		spike('trim', onBack(0, top + 0.02), onBack(0, top + 0.085), 0.014)
	);
	// A lantern on each corner, with a point above and below.
	const corner = (dz: number): Point => onBack(second + 0.018, 0.07 + dz, -0.012);
	parts.push(
		beam('trim', corner(-0.038), corner(-0.026), 0.016, 0.024, both),
		beam('windows', corner(-0.026), corner(0.026), 0.019, 0.019, { ...both, light: 'steady' }),
		...[-1, 1].map((side) =>
			beam(
				'trim',
				add(corner(-0.028), [side * 0.015, -0.01, 0]),
				add(corner(0.028), [side * 0.015, -0.01, 0]),
				0.004,
				undefined,
				fineBoth
			)
		),
		beam('trim', corner(0.026), corner(0.044), 0.027, 0.016, both),
		spike('trim', corner(0.044), corner(0.095), 0.014, undefined, both),
		spike('trim', corner(-0.038), corner(-0.08), 0.013, undefined, both)
	);
	return parts;
}

/** Two swept fins that splay out from the bottom of the hull and balance the sails like a keel. */
function fins(size: number): ModelPart[] {
	const scale = size / 3;
	/** Where the front and back edges are, from the hull (0) to the tip (1). */
	const edge = (share: number, y: number): Point => [
		0.075 + 0.36 * share * scale,
		-0.56 + y * scale,
		-0.105 - 0.47 * share * scale
	];
	const front = (share: number) => edge(share, 0.51 - 0.55 * Math.max(0, share) ** 1.15);
	const back = (share: number) => edge(share, -0.01 - 0.31 * Math.max(0, share) ** 1.4);
	/** Out from the fin's flat side, toward the outside of the ship. */
	const outward: Point = [0.794, 0, 0.608];
	const ring = (share: number, grow = 0): Point[] => {
		const [a, b] = [front(share), back(share)];
		const thick = (blend(0.034, 0.009, share) + grow) * scale;
		const widest = between(a, b, 0.35);
		return [
			add(a, [0, grow * scale, 0]),
			add(widest, outward, thick),
			add(b, [0, -grow * scale, 0]),
			add(widest, outward, -thick)
		];
	};
	const cuts = [0, 0.25, 0.5, 0.75, 1];
	const paints: Paint[] = ['plating', 'hull', 'hull', 'plating'];
	const flap = (share: number) => between(front(share), back(share), 0.78);
	return [
		...cuts.slice(1).flatMap((end, i): ModelPart[] => [
			solid(paints[i], ring(cuts[i]), ring(end), { ...both, surface: 'rough' }),
			solid('trim', ring(end - 0.024, 0.007), ring(Math.min(1, end + 0.008), 0.007), both),
			beam('trim', front(cuts[i]), front(end), (0.017 - i * 0.002) * scale, undefined, both),
			// The hinged flap along the back edge.
			beam(
				'nozzles',
				flap(cuts[i] + 0.02),
				flap(end - 0.035),
				(0.0165 - i * 0.0025) * scale,
				undefined,
				fineBoth
			)
		]),
		// A root that grows out of the planks.
		solid('trim', ring(-0.12, 0.016), ring(0.02, 0.009), both),
		spike('trim', front(0.98), add(back(1), [0.007, -0.018, -0.01]), 0.007, undefined, both),
		beam(
			'windows',
			add(back(0.985), outward, 0.004),
			add(back(0.985), [0.002, 0.03, 0.002]),
			0.005,
			undefined,
			{ ...both, light: 'steady' }
		)
	];
}

/** The jib, from the bowsprit to the foremast, set to one side so it shows from above. */
function jib(size: number): ModelPart[] {
	const [tack, head, clew]: Point[] = [
		[0, 0.95, 0.262],
		[0, 0.36, 0.06 + 0.56 * size],
		[0.13, 0.46, 0.2]
	];
	const [rows, steps] = [6, 12];
	/** Spreads from the corner by the mast to the edge along the bowsprit's rope. */
	const at = (row: number, step: number): Point => {
		const [out, share] = [row / rows, step / steps];
		const puff = Math.sin(share * 4 * Math.PI) ** 2;
		const bow = Math.sin(Math.PI * share) * Math.sin(out * 2.6);
		return add(between(clew, between(head, tack, share), out), [
			0.07 * bow + 0.012 * puff * out,
			0,
			0.02 * bow
		]);
	};
	return [
		{
			color: 'crates',
			panels: 4,
			cloth: Array.from({ length: rows + 1 }, (_, row) =>
				Array.from({ length: steps + 1 }, (_, step) => at(row, step))
			)
		},
		beam('plating', tack, add(head, [0, -0.02, 0.03]), 0.0035, undefined, fine),
		beam('plating', clew, onHull(0.4, 1), 0.0025, undefined, fine)
	];
}

export const FAIRWIND: ShipDesign = {
	id: 'fairwind',
	name: 'Fairwind',
	maker: 'vey',
	tier: 3,
	special: true,
	description:
		'A wooden galleon with sails that catch starlight. The two fins underneath keep it from tipping over, which the crew says would be embarrassing.',
	model: {
		finish: 2,
		colors: {
			hull: [0.015, 0.1, 0.36],
			plating: [0.11, 0.048, 0.024],
			trim: [0.72, 0.42, 0.07],
			nozzles: [0.04, 0.055, 0.075],
			windows: [1, 0.72, 0.3],
			crates: [0.02, 0.5, 1],
			otherCrates: [0.44, 0.29, 0.14]
		},
		details: {
			engine: engineType('Bells'),
			sails: { label: 'Sails on each mast', min: 1, max: 3, step: 1, start: 3 },
			size: { label: 'Sail size', min: 0.7, max: 1.2, step: 0.05, start: 1 },
			fins: { label: 'Fin size', min: 0.5, max: 3, step: 0.05, start: 1 }
		},
		build: ({ engine, sails, size, fins: finSize }) => {
			const main = drive(engine, [
				[0.055, -0.77, -0.045, 0.036],
				[0.045, -0.845, 0.022, 0.0145],
				[0.105, -0.845, 0.026, 0.0145]
			]);
			return {
				parts: [
					...hull(),
					...deck(),
					...bow(),
					...mast(0.3, size * 0.92, sails, false),
					...mast(-0.03, size, sails, true),
					...mast(-0.37, size * 0.82, sails, false),
					...jib(size),
					...stern(),
					...fins(finSize),
					...main.nozzles,
					...sideLights(0.17, -0.5, 0.12, 0.5)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.15, 0.42, 0.1),
					turrets: [[0, -0.7, 0.252]]
				}
			};
		}
	}
};
