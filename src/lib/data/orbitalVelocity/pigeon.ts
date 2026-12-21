import type { ModelPart, SkinPart } from '$lib/types/orbitalVelocity';
import { block, GLASS, MIRROR, pair, sideLights, type ShipDesign } from './shipParts';
import {
	add,
	beam,
	blend,
	minus,
	solid,
	unit,
	type More,
	type Paint,
	type Point
} from './solidParts';

type Span = [number, number];
type SkinMore = Partial<Omit<SkinPart, 'skin' | 'color'>>;

const near = { closeUp: true };
const nearBoth = { ...MIRROR, ...near };
const RADIANS = Math.PI / 180;

/** Even shares from 0 to 1. */
export const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count);

/** A repeatable run of numbers from 0 to 1. */
export function dice(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state * 16807) % 2147483647;
		return state / 2147483647;
	};
}

export const oneOf = (paints: Paint[], share: number) => paints[Math.floor(share * paints.length)];

const cross = (a: Point, b: Point): Point => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];

/** The same piece on the underside. */
export function under<T extends ModelPart>(part: T): T {
	const down = ([x, y, z]: Point): Point => [x, y, -z];
	if ('low' in part) return { ...part, low: part.low.map(down), high: part.high.map(down) };
	if ('skin' in part) return { ...part, skin: part.skin.map((row) => row.map(down).reverse()) };
	return part;
}

export const bothWays = (parts: ModelPart[]) => [...parts, ...parts.map(under)];

/**
 * A piece turned around any line, its radius given at each distance along that. Corners stay sharp
 * unless it's `smooth`.
 */
export function turned(
	color: Paint,
	from: Point,
	toward: Point,
	profile: Span[],
	{ smooth, count = 24, ...more }: SkinMore & { smooth?: boolean; count?: number } = {}
): SkinPart {
	const axis = unit(toward);
	const u = unit(cross(axis, Math.abs(axis[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]));
	const v = cross(axis, u);
	const rows = smooth
		? profile
		: profile.flatMap((spot, i) => (i && i < profile.length - 1 ? [spot, spot] : [spot]));
	return {
		color,
		skin: rows.map(([r, along]) =>
			steps(count).map((turn) => {
				const angle = turn * Math.PI * 2;
				const out = add(add([0, 0, 0], u, Math.cos(angle)), v, Math.sin(angle));
				return add(add(from, axis, along), out, r);
			})
		),
		...more
	};
}

/** A tile over four corners, from a little below them to `lift` above. */
export const tile = (color: Paint, corners: Point[], lift: number, more: More = {}) =>
	solid(
		color,
		corners.map((corner) => add(corner, [0, 0, -0.008])),
		corners.map((corner) => add(corner, [0, 0, lift])),
		more
	);

/** A pipe through some points. */
export const pipe = (color: Paint, points: Point[], size: number, more: More = near) =>
	points.slice(1).map((to, i) => beam(color, points[i], to, size, size, more));

/** The middle of the saucer along the ship, how far out its rim is, and the ring on top of it. */
const MIDDLE = -0.237;
const RIM = 0.757;
const RING = 0.185;
/** Half the angle of the stern that the engine takes up, in degrees. */
const STERN = 45;

/** How high the saucer is at a distance from its middle. */
const crown = (r: number) => blend(0.142, 0.05, Math.max(0, (r - 0.17) / (RIM - 0.17)));

/** A spot on the saucer, `lift` above it. The angle is in degrees from the nose, clockwise. */
const onSaucer = (r: number, angle: number, lift = 0): Point => [
	r * Math.sin(angle * RADIANS),
	MIDDLE + r * Math.cos(angle * RADIANS),
	crown(r) + lift
];

/** The same at a height of its own. */
function around(r: number, angle: number, z: number): Point {
	const [x, y] = onSaucer(r, angle);
	return [x, y, z];
}

/** A tile on the saucer between two distances and two angles, with a gap around it. */
function wedge(
	color: Paint,
	[inner, outer]: Span,
	[from, to]: Span,
	lift: number,
	gap = 0.003,
	more: More = {}
) {
	const trim = (r: number) => gap / r / RADIANS;
	const [a, b] = [inner + gap, outer - gap];
	return tile(
		color,
		[
			onSaucer(a, from + trim(a)),
			onSaucer(b, from + trim(b)),
			onSaucer(b, to - trim(b)),
			onSaucer(a, to - trim(a))
		],
		lift,
		more
	);
}

const ROWS = [0.18, 0.3, 0.4, 0.51, 0.62, 0.705, RIM + 0.004];

/** Hull plates in rows around the saucer, cut to different widths and none of them quite level. */
function plating(seed: number): ModelPart[] {
	const random = dice(seed);
	const parts: ModelPart[] = [];
	for (let sector = STERN - 180; sector < 180 - STERN; sector += 15)
		for (let i = 1; i < ROWS.length; i++) {
			const cuts = Math.ceil(random() * (i < 3 ? 1 : i < 5 ? 2 : 3));
			for (let cut = 0; cut < cuts; cut++) {
				const pick = random();
				parts.push(
					wedge(
						pick < 0.07 ? 'trim' : pick < 0.1 ? 'plating' : 'hull',
						[ROWS[i - 1], ROWS[i]],
						[sector + (15 * cut) / cuts, sector + (15 * (cut + 1)) / cuts],
						0.002 + random() * 0.0045,
						0.002
					)
				);
			}
		}
	return parts;
}

/** Plates that were replaced with whatever was around, still in the colors they came in. */
const PATCHES: [Paint, Span, Span][] = [
	['crates', [0.3, 0.4], [106, 113]],
	['crates', [0.51, 0.585], [118, 125]],
	['crates', [0.62, 0.705], [-39, -33]],
	['crates', [0.33, 0.4], [21, 28]],
	['otherCrates', [0.51, 0.62], [-120, -109]],
	['otherCrates', [0.4, 0.47], [-128, -120]],
	['otherCrates', [0.51, 0.62], [17, 26]],
	['faction', [0.62, 0.705], [-83, -75]],
	['faction', [0.62, 0.705], [126, 133]]
];

/** Soot that ran outward over the plates. */
function streaks(count: number, angles: Span, seed: number): ModelPart[] {
	const random = dice(seed);
	return Array.from({ length: count }, () => {
		const from = blend(0.26, 0.6, random());
		const to = Math.min(0.75, from + 0.07 + random() * 0.16);
		const angle = blend(angles[0], angles[1], random());
		const wide = (0.002 + random() * 0.004) / from / RADIANS;
		return tile(
			random() < 0.35 ? 'plating' : 'trim',
			[
				onSaucer(from, angle - wide),
				onSaucer(to, angle - wide * 0.15),
				onSaucer(to, angle + wide * 0.15),
				onSaucer(from, angle + wide)
			],
			0.0072,
			near
		);
	});
}

/** The dark gaps where raised parts stand on the saucer. */
function gaps(): ModelPart[] {
	const line = (from: Point, to: Point, size: number, more: More = {}) => {
		const onTop = ([x, y]: Point): Point => [x, y, crown(Math.hypot(x, y - MIDDLE)) + 0.005];
		return steps(5)
			.slice(1)
			.map((share, i) =>
				beam(
					'nozzles',
					onTop(add(from, minus(to, from), i / 5)),
					onTop(add(from, minus(to, from), share)),
					size,
					size,
					more,
					0.5
				)
			);
	};
	return [
		...[-1, 1].flatMap((side) =>
			line([0.18, MIDDLE + side * 0.089, 0], [0.74, MIDDLE + side * 0.089, 0], 0.007, MIRROR)
		),
		...line([0.125, -0.08, 0], [0.108, 0.5, 0], 0.007, MIRROR),
		turned(
			'nozzles',
			[0, MIDDLE, 0],
			[0, 0, 1],
			[
				[RING + 0.012, 0.13],
				[RING + 0.011, 0.147],
				[RING, 0.148]
			],
			{ count: 48 }
		)
	];
}

/** A gap in the plating with the machinery under it showing. */
function pit(range: Span, angles: Span, seed: number): ModelPart[] {
	const random = dice(seed);
	const at = (r: number, share: number, lift = 0.01) =>
		onSaucer(r, blend(angles[0], angles[1], share), lift);
	const [inner, outer] = range;
	const middle = (inner + outer) / 2;
	return [
		wedge('nozzles', range, angles, 0.0085, 0),
		...pipe('hull', [at(inner, 0), at(outer, 0), at(outer, 1), at(inner, 1), at(inner, 0)], 0.004),
		beam('trim', at(inner, 0.5, 0.013), at(outer, 0.65, 0.013), 0.005),
		beam('plating', at(middle, 0.05), at(middle + 0.01, 0.95), 0.006),
		...Array.from({ length: 12 }, (_, i) =>
			block(
				(['trim', 'plating', 'otherCrates', 'plating'] as const)[i % 4],
				at(blend(inner + 0.018, outer - 0.018, random()), blend(0.2, 0.8, random()), 0.008),
				[0.01 + random() * 0.02, 0.01 + random() * 0.025, 0.01 + random() * 0.008],
				near
			)
		)
	];
}

/** Boxes, hatches and conduits on an open stretch of the saucer. */
function litter(count: number, range: Span, angles: Span, seed: number): ModelPart[] {
	const random = dice(seed);
	return Array.from({ length: count }, () => {
		const r = blend(range[0], range[1], random());
		const angle = blend(angles[0], angles[1], random());
		const long = 0.008 + random() * 0.03;
		const spread = (0.004 + random() * 0.01) / r / RADIANS;
		return wedge(
			oneOf(['hull', 'trim', 'plating', 'plating', 'nozzles'], random()),
			[r, Math.min(range[1], r) + long],
			[angle - spread, angle + spread],
			0.01 + random() * 0.009,
			0,
			near
		);
	});
}

/** The machinery that shows between the upper and lower halves of the hull. */
function rimWorks(): ModelPart[] {
	const random = dice(77);
	const parts: ModelPart[] = [];
	for (let angle = 30; angle < 180 - STERN; angle += 1.7) {
		if (Math.abs(angle - 90) < 9) continue;
		const wide = 0.5 + random() * 0.7;
		const [low, high] = [-0.026 + random() * 0.024, 0.004 + random() * 0.022];
		const out = RIM - 0.03 + random() * 0.022;
		const corners = (z: number) => [
			around(RIM - 0.05, angle - wide, z),
			around(out, angle - wide, z),
			around(out, angle + wide, z),
			around(RIM - 0.05, angle + wide, z)
		];
		const color = oneOf(['plating', 'trim', 'nozzles', 'hull', 'plating'], random());
		parts.push(solid(color, corners(low), corners(high), nearBoth));
	}
	return parts;
}

/** A round vent with slats across it. */
function vent(x: number, y: number): ModelPart[] {
	const r = 0.056;
	const at: Point = [x, y, crown(Math.hypot(x, y - MIDDLE)) - 0.004];
	const mirror = { mirror: x !== 0 };
	const collar: Span[] = [
		[r + 0.012, 0],
		[r + 0.007, 0.03],
		[r - 0.003, 0.03],
		[r - 0.004, 0.012]
	];
	const floor: Span[] = [
		[r, 0.017],
		[0, 0.0171]
	];
	return [
		turned('trim', at, [0, 0, 1], collar, mirror),
		turned('nozzles', at, [0, 0, 1], floor, mirror),
		...steps(6).map((share) => {
			const across = blend(-0.82, 0.82, share);
			const half = r * Math.sqrt(1 - across * across) - 0.002;
			return block('plating', add(at, [across * r, 0, 0.022]), [0.0045, half * 2, 0.006], {
				...mirror,
				...near
			});
		})
	];
}

/** Everything between the two edges of the stern: the vents, and the plates around them. */
function stern(): ModelPart[] {
	const edge = 180 - STERN;
	const across = (count: number) =>
		Array.from({ length: count }, (_, i): Span => {
			const wide = (STERN * 2) / count;
			return [edge + i * wide, edge + (i + 1) * wide];
		});
	const tiles = (count: number, rows: Span, seed: number, lift: number) => {
		const random = dice(seed);
		return across(count).map((angles) => {
			const pick = random();
			const color = pick < 0.12 ? 'trim' : pick < 0.2 ? 'crates' : pick < 0.26 ? 'plating' : 'hull';
			return wedge(color, rows, angles, lift + random() * 0.004, 0.002);
		});
	};
	const shade = dice(19);
	return [
		...across(8).map((angles) => wedge('nozzles', [0.18, 0.6], angles, 0.002, 0)),
		...[0.18, 0.29, 0.38, 0.49, 0.6]
			.slice(1)
			.flatMap((to, i, all) =>
				across([6, 9, 11, 14][i]).map((angles) =>
					wedge(
						shade() < 0.3 ? 'trim' : 'plating',
						[all[i - 1] ?? 0.18, to],
						angles,
						0.003 + shade() * 0.004,
						0.0018
					)
				)
			),
		...tiles(11, [0.6, 0.7], 31, 0.006),
		...tiles(22, [0.7, 0.772], 58, 0.008),
		// Raised edges where it meets the rest of the saucer.
		...[edge, 360 - edge].map((angle) =>
			beam('hull', onSaucer(0.19, angle, 0.004), onSaucer(0.768, angle, 0.004), 0.011)
		),
		// Clamps along the lip over the engine.
		...across(22).map(([from]) =>
			wedge('plating', [0.738, 0.777], [from - 0.55, from + 0.55], 0.017, 0, near)
		),
		...litter(70, [0.21, 0.6], [edge + 4, 356 - edge], 9),
		...[-34, -17, 17, 34].flatMap((turn) =>
			pipe(
				'trim',
				[
					onSaucer(0.22, 180 + turn, 0.01),
					onSaucer(0.36, 180 + turn, 0.01),
					onSaucer(0.42, 180 + turn * 1.12, 0.01),
					onSaucer(0.59, 180 + turn * 1.12, 0.01)
				],
				0.004
			)
		),
		...vent(0.128, -0.52),
		...vent(0.19, -0.66),
		...vent(0, -0.545),
		...vent(0, -0.7),
		// Small fins, and a mast between them.
		...[152, 166, 194, 208].map((angle) =>
			beam(
				'plating',
				onSaucer(0.69, angle, 0.006),
				onSaucer(0.715, angle, 0.068),
				0.017,
				0.004,
				{},
				0.25
			)
		),
		beam('trim', onSaucer(0.68, 180), onSaucer(0.68, 180, 0.09), 0.004, 0.002)
	];
}

/** The long strip of light along the stern, held between the halves of the hull. */
function engineStrip(): ModelPart[] {
	const [from, to] = [180 - STERN + 1.5, 180 + STERN - 1.5];
	const rows: Span[] = [
		[0.752, -0.036],
		[0.76, -0.018],
		[0.762, 0],
		[0.76, 0.018],
		[0.752, 0.036]
	];
	return [
		{
			color: 'windows',
			skin: rows.map(([r, z]) => steps(48).map((share) => around(r, blend(from, to, share), z))),
			light: 'steady'
		},
		// Vanes in front of it, thin enough to nearly drown in its light.
		...steps(10).map((share) => {
			const angle = blend(from, to, share);
			return beam(
				'nozzles',
				around(0.763, angle, -0.036),
				around(0.763, angle, 0.036),
				0.0016,
				0.0016,
				near
			);
		})
	];
}

/** Where a mandible's outer edge is at a distance along the ship, and its inner one. */
const outside = (y: number) => blend(0.565, 0.172, (y - 0.215) / 0.77);
const INSIDE = 0.1;
const MANDIBLE = 0.034;

/** A spot on the right mandible, from its inner edge to its outer one. */
const onMandible = (y: number, share: number, z = MANDIBLE): Point => [
	blend(INSIDE, outside(y), share),
	y,
	z
];

/** A round hole in a mandible, with machinery at the bottom. */
function hole(y: number, share: number, random: () => number): ModelPart[] {
	const at = onMandible(y, share);
	const r = 0.044;
	const floor: Span[] = [
		[r, 0],
		[r, 0.0075],
		[0, 0.0076]
	];
	const collar: Span[] = [
		[r + 0.005, 0],
		[r + 0.004, 0.0105],
		[r - 0.002, 0.0105],
		[r - 0.003, 0.004]
	];
	return [
		turned('nozzles', at, [0, 0, 1], floor, MIRROR),
		turned('trim', at, [0, 0, 1], collar, MIRROR),
		...Array.from({ length: 9 }, () => {
			const [turn, out] = [random() * Math.PI * 2, random() * r * 0.68];
			return block(
				oneOf(['trim', 'plating', 'otherCrates'], random()),
				add(at, [Math.cos(turn) * out, Math.sin(turn) * out, 0.008]),
				[0.008 + random() * 0.014, 0.008 + random() * 0.022, 0.008],
				nearBoth
			);
		}),
		beam(
			'trim',
			add(at, [-r * 0.9, -0.012, 0.01]),
			add(at, [r * 0.9, 0.008, 0.01]),
			0.0045,
			0.0045,
			nearBoth
		)
	];
}

function mandibles(): ModelPart[] {
	const random = dice(412);
	const rows = [0.2, 0.36, 0.45, 0.6, 0.76, 0.9, 0.985];
	const cuts = [0, 0.17, 0.62, 1];
	const gap = 0.002;
	const face = (from: number, to: number, trim: number, z: number): Point[] => [
		[INSIDE + trim, from, z],
		[outside(from) - trim, from, z],
		[outside(to) - trim, to, z],
		[INSIDE + trim, to, z]
	];
	const plates = rows.slice(1).flatMap((to, i) =>
		cuts.slice(1).map((out, n) => {
			const [from, inner] = [rows[i], cuts[n]];
			return tile(
				random() < 0.12 ? 'trim' : 'hull',
				[
					add(onMandible(from + gap, inner), [gap, 0, 0]),
					add(onMandible(from + gap, out), [-gap, 0, 0]),
					add(onMandible(to - gap, out), [-gap, 0, 0]),
					add(onMandible(to - gap, inner), [gap, 0, 0])
				],
				0.002 + random() * 0.004,
				MIRROR
			);
		})
	);
	return [
		...bothWays([
			solid(
				'plating',
				face(0.15, 0.985, 0, 0.022),
				face(0.15, 0.985, 0.002, MANDIBLE - 0.001),
				MIRROR
			),
			...plates
		]),
		solid('nozzles', face(0.15, 0.97, 0.02, -0.024), face(0.15, 0.97, 0.02, 0.024), MIRROR),
		...hole(0.52, 0.52, random),
		...hole(0.71, 0.5, random),
		// Rails and pipes that run down to the tips.
		...[0.115, 0.13].map((x) =>
			beam('plating', [x, 0.42, 0.041], [x, 0.93, 0.041], 0.0045, 0.0045, MIRROR)
		),
		...pipe(
			'trim',
			[
				onMandible(0.43, 0.82, 0.041),
				onMandible(0.74, 0.8, 0.041),
				onMandible(0.8, 0.62, 0.041),
				onMandible(0.95, 0.55, 0.041)
			],
			0.0038,
			nearBoth
		),
		// Boxes where they come out from under the saucer.
		block('hull', [0.215, 0.475, 0.054], [0.042, 0.13, 0.036], {
			...MIRROR,
			bevel: 0.006,
			front: [1, 0.7]
		}),
		block('plating', [0.215, 0.543, 0.05], [0.028, 0.012, 0.018], nearBoth),
		block('trim', [0.42, 0.45, 0.043], [0.05, 0.035, 0.022], { ...MIRROR, bevel: 0.005 }),
		tile(
			'crates',
			[
				[-0.145, 0.42, 0.04],
				[-0.19, 0.42, 0.04],
				[-0.19, 0.51, 0.04],
				[-0.145, 0.51, 0.04]
			],
			0.0025
		),
		tile(
			'otherCrates',
			[
				[0.24, 0.79, 0.04],
				[0.2, 0.79, 0.04],
				[0.185, 0.86, 0.04],
				[0.225, 0.86, 0.04]
			],
			0.0025
		),
		// Machinery down both sides.
		...Array.from({ length: 58 }, (_, i) => {
			const y = blend(0.24, 0.955, (i % 29) / 28);
			return block(
				oneOf(['plating', 'trim', 'hull', 'plating', 'nozzles'], random()),
				[i < 29 ? outside(y) - 0.014 : INSIDE + 0.013, y, (random() - 0.5) * 0.02],
				[0.018 + random() * 0.012, 0.01 + random() * 0.018, 0.012 + random() * 0.022],
				nearBoth
			);
		}),
		// Blunt ends with a pair of lamps in each.
		block('plating', [0.137, 0.982, 0], [0.072, 0.034, 0.058], { ...MIRROR, bevel: 0.006 }),
		...[-0.018, 0, 0.018].map((z) =>
			block('trim', [0.137, 0.9955, z], [0.064, 0.009, 0.007], nearBoth)
		),
		...[0.119, 0.155].map((x) =>
			block('windows', [x, 0.9965, 0.009], [0.012, 0.007, 0.008], { ...MIRROR, light: 'steady' })
		)
	];
}

/** The raised hold that runs from the ring to between the mandibles. */
function hold(): ModelPart[] {
	const [back, front] = [MIDDLE + 0.16, 0.6];
	const share = (y: number) => (y - back) / (front - back);
	const top = (y: number) => blend(0.162, 0.094, share(y));
	const wide = (y: number) => blend(0.116, 0.098, share(y));
	const deck = (x: number, y: number, lift = 0.004): Point => [x, y, top(y) + lift];
	/** The four corners between two distances along it, each with a height and how much wider it is. */
	const box = (a: Point, b: Point): Point[] => [
		[-wide(a[0]) - a[2], a[0], a[1]],
		[wide(a[0]) + a[2], a[0], a[1]],
		[wide(b[0]) + b[2], b[0], b[1]],
		[-wide(b[0]) - b[2], b[0], b[1]]
	];
	const bar = (color: Paint, x: Span, y: Span, lift: number, more: More = {}) =>
		tile(
			color,
			[deck(x[0], y[0], 0), deck(x[1], y[0], 0), deck(x[1], y[1], 0), deck(x[0], y[1], 0)],
			lift,
			more
		);
	const body = solid(
		'hull',
		box([back, 0.01, 0.006], [front, 0.01, 0.006]),
		box([back, top(back), -0.006], [front, top(front), -0.006])
	);
	return [
		body,
		under(body),
		// The sloped front, over a dark loading door.
		solid(
			'hull',
			box([front, 0.012, 0.006], [0.668, 0.012, 0.002]),
			box([front, top(front), -0.006], [0.634, 0.082, -0.006])
		),
		block('nozzles', [0, 0.615, -0.018], [0.17, 0.09, 0.06]),
		block('plating', [0, 0.625, -0.052], [0.19, 0.08, 0.014], { bevel: 0.004 }),
		block('trim', [0, 0.662, -0.02], [0.04, 0.006, 0.05], near),
		block('plating', [0.062, 0.66, -0.018], [0.018, 0.01, 0.05], nearBoth),
		// Seams, rails and hatches along its top.
		...[0.04, 0.2, 0.36, 0.5].map((y) =>
			bar('plating', [-0.092, 0.092], [y, y + 0.004], 0.0015, near)
		),
		...[0.092, 0.078].map((x) =>
			beam('trim', deck(x, back + 0.03), deck(x * 0.94, 0.56), 0.0045, 0.0045, MIRROR)
		),
		...[0.024, 0.036].flatMap((x) =>
			pipe(
				'plating',
				[deck(x, -0.02), deck(x, 0.27), deck(x + 0.022, 0.31), deck(x + 0.022, 0.44)],
				0.0036,
				nearBoth
			)
		),
		bar('trim', [-0.03, 0.03], [0.47, 0.55], 0.006),
		bar('nozzles', [-0.018, 0.018], [0.485, 0.535], 0.0085, near),
		bar('trim', [-0.014, 0.014], [0.05, 0.13], 0.009, near),
		bar('otherCrates', [-0.092, -0.044], [0.505, 0.58], 0.0035),
		bar('crates', [0.05, 0.09], [-0.03, 0.036], 0.0035),
		...steps(6).map((part) => {
			const y = blend(0.06, 0.5, part);
			return block('plating', [wide(y) + 0.002, y, top(y) - 0.03], [0.012, 0.03, 0.03], nearBoth);
		}),
		block('plating', [0, back + 0.035, top(back) + 0.002], [0.21, 0.014, 0.012])
	];
}

/** The arms that reach out to a round airlock on each side. */
function arms(): ModelPart[] {
	const [inner, outer] = [0.165, 0.7];
	const top = (x: number) => blend(0.158, 0.124, (Math.abs(x) - inner) / (outer - inner));
	const spot = (x: number, y: number, z: number): Point => [x, MIDDLE + y, z];
	const bar = (color: Paint, x: Span, y: Span, lift: number, more: More = MIRROR) =>
		tile(
			color,
			[
				spot(x[0], y[0], top(x[0])),
				spot(x[1], y[0], top(x[1])),
				spot(x[1], y[1], top(x[1])),
				spot(x[0], y[1], top(x[0]))
			],
			lift,
			more
		);
	const outline = (half: number, z: (x: number) => number): Point[] => [
		spot(inner, -half, z(inner)),
		spot(outer, -half, z(outer)),
		spot(outer, half, z(outer)),
		spot(inner, half, z(inner))
	];
	const hatch = (x: number, r: number) => {
		const at = spot(x, 0.004, top(x));
		const collar: Span[] = [
			[r, 0],
			[r * 0.9, 0.012],
			[r * 0.66, 0.012],
			[r * 0.62, 0.005]
		];
		const floor: Span[] = [
			[r * 0.7, 0.007],
			[0, 0.0071]
		];
		return [
			turned('trim', at, [0, 0, 1], collar, MIRROR),
			turned('nozzles', at, [0, 0, 1], floor, MIRROR)
		];
	};
	const lock = (color: Paint, profile: Span[], count = 24) =>
		turned(color, spot(0.632, 0, 0), [1, 0, 0], profile, { ...MIRROR, count });
	return [
		...bothWays([
			solid(
				'hull',
				outline(0.088, () => 0),
				outline(0.07, top),
				MIRROR
			)
		]),
		...steps(7).map((share) => {
			const x = blend(0.21, 0.66, share);
			return bar('plating', [x, x + 0.004], [-0.069, 0.069], 0.0012, nearBoth);
		}),
		...[-1, 1].flatMap((side) =>
			steps(8).map((share) => {
				const x = blend(0.24, 0.69, share);
				return beam(
					'plating',
					spot(x, side * 0.0835, 0.05),
					spot(x, side * 0.0725, top(x) - 0.006),
					0.0028,
					0.0028,
					nearBoth
				);
			})
		),
		...hatch(0.47, 0.03),
		...hatch(0.62, 0.02),
		bar('trim', [0.27, 0.39], [0.018, 0.03], 0.009),
		bar('trim', [0.27, 0.39], [-0.004, 0.008], 0.009),
		bar('plating', [0.25, 0.36], [-0.048, -0.024], 0.006),
		bar('hull', [0.54, 0.585], [-0.045, 0.045], 0.008),
		bar('plating', [0.55, 0.575], [-0.03, 0.03], 0.011, nearBoth),
		// One arm was repaired with blue plates and the other with red ones.
		bar('otherCrates', [-0.585, -0.65], [-0.068, 0.068], 0.004, {}),
		bar('crates', [0.4, 0.435], [-0.068, -0.02], 0.004, {}),
		bar('crates', [-0.23, -0.25], [-0.068, 0.02], 0.004, {}),
		// The airlocks.
		lock(
			'hull',
			[
				[0.111, 0],
				[0.111, 0.128],
				[0.104, 0.143],
				[0.093, 0.143],
				[0.09, 0.126]
			],
			32
		),
		lock(
			'plating',
			[
				[0.1135, 0.088],
				[0.1135, 0.1]
			],
			32
		),
		lock('nozzles', [
			[0.092, 0.128],
			[0, 0.1281]
		]),
		lock('trim', [
			[0.055, 0.126],
			[0.052, 0.138],
			[0.04, 0.138],
			[0.038, 0.13]
		]),
		...Array.from({ length: 8 }, (_, i) => {
			const angle = (i / 8) * Math.PI * 2;
			const at = (r: number) => spot(0.765, Math.cos(angle) * r, Math.sin(angle) * r);
			return beam('plating', at(0.055), at(0.09), 0.006, 0.006, nearBoth);
		})
	];
}

/** The ring in the middle, with a gunner's well in it. */
function ring(): ModelPart[] {
	const well = 0.078;
	const z = 0.176;
	const colors: Paint[] = ['hull', 'crates', 'hull', 'hull', 'otherCrates', 'hull', 'trim', 'hull'];
	const disc = (color: Paint, profile: Span[], more?: Parameters<typeof turned>[4]) =>
		turned(color, [0, MIDDLE, 0], [0, 0, 1], profile, more);
	return [
		...bothWays([
			disc(
				'hull',
				[
					[RING + 0.004, 0.1],
					[RING, 0.158],
					[RING - 0.022, z],
					[well, z],
					[well, z - 0.026]
				],
				{ count: 48 }
			),
			disc('nozzles', [
				[well, z - 0.024],
				[0, z - 0.0239]
			])
		]),
		...Array.from({ length: 16 }, (_, i) => {
			const [from, to] = [i * 22.5 + 1, i * 22.5 + 21.5];
			return tile(
				colors[(i * 5) % 8],
				[
					around(0.087, from, z - 0.001),
					around(0.157, from, z - 0.001),
					around(0.157, to, z - 0.001),
					around(0.087, to, z - 0.001)
				],
				0.0035
			);
		}),
		// Glass between spokes around the gun.
		disc(
			'trim',
			[
				[well + 0.007, z],
				[well + 0.005, z + 0.008],
				[well - 0.003, z + 0.008],
				[well - 0.004, z - 0.004]
			],
			{ count: 32 }
		),
		disc(
			'glass',
			[
				[well - 0.002, z + 0.002],
				[0.036, z - 0.01]
			],
			GLASS
		),
		...Array.from({ length: 8 }, (_, i) => {
			const angle = i * 45 + 22.5;
			return beam(
				'hull',
				around(0.036, angle, z - 0.008),
				around(well, angle, z + 0.004),
				0.003,
				0.003,
				near
			);
		}),
		// Four barrels on a yoke.
		block('plating', [0, MIDDLE - 0.012, z - 0.002], [0.05, 0.05, 0.03], { bevel: 0.008 }),
		block('trim', [0, MIDDLE - 0.03, z + 0.006], [0.03, 0.03, 0.026], { bevel: 0.006 }),
		...[0.004, 0.018].flatMap((up) => [
			block('trim', [0.012, MIDDLE + 0.045, z + up], [0.008, 0.1, 0.008], {
				...MIRROR,
				round: true
			}),
			block('nozzles', [0.012, MIDDLE + 0.09, z + up], [0.011, 0.016, 0.011], {
				...nearBoth,
				round: true
			})
		])
	];
}

/** The cockpit, out on the end of a tube on the right side. */
function cockpit(): ModelPart[] {
	const root: Point = [0.2, -0.085, 0.066];
	const elbow: Point = [0.655, 0.165, 0.026];
	const along = minus(elbow, root);
	const length = Math.hypot(...along);
	const thick = (share: number) => blend(0.074, 0.094, share);
	const [x, , z] = elbow;
	const [start, end] = [0.362, 0.49];
	const on = (y: number, angle: number, lift: number): Point => {
		const r = blend(0.096, 0.05, (y - start) / (end - start)) + lift;
		return [x + Math.sin(angle) * r, y, z + Math.cos(angle) * r];
	};
	const head = (color: Paint, profile: Span[], more?: Parameters<typeof turned>[4]) =>
		turned(color, [x, 0, z], [0, 1, 0], profile, { count: 40, ...more });
	const band = (color: Paint, from: number, to: number, r: number) =>
		head(color, [
			[r, from],
			[r, to]
		]);
	const pane = (turn: number) => {
		const [a, b] = [turn - 0.4, turn + 0.4].map((n) => (n / 10) * Math.PI * 2);
		const [from, to] = [start + 0.016, end - 0.012];
		const corners = (lift: number) => [
			on(from, a, lift),
			on(from, b, lift),
			on(to, b, lift),
			on(to, a, lift)
		];
		return solid('glass', corners(-0.01), corners(0.0025), { gloss: 0.35 });
	};
	return [
		turned(
			'hull',
			root,
			along,
			[
				[thick(0), 0],
				[thick(1), length],
				[0, length + 0.001]
			],
			{ count: 32 }
		),
		...[0.3, 0.42, 0.54, 0.66, 0.78, 0.9].map((share) =>
			turned(
				'plating',
				root,
				along,
				[
					[thick(share) + 0.0025, length * share],
					[thick(share) + 0.0025, length * share + 0.005]
				],
				{ count: 32, ...near }
			)
		),
		// A spine along the top of the tube.
		beam(
			'trim',
			add(add(root, along, 0.3), [0, 0, thick(0.3)]),
			add(add(root, along, 0.88), [0, 0, thick(0.88)]),
			0.009,
			0.009,
			{},
			0.5
		),
		head('hull', [
			[0, 0.088],
			[0.06, 0.09],
			[0.096, 0.125],
			[0.099, 0.2],
			[0.099, 0.335],
			[0.096, start],
			[0.05, end],
			[0.044, end + 0.004],
			[0, end + 0.0045]
		]),
		band('plating', 0.318, 0.336, 0.1015),
		band('plating', 0.196, 0.201, 0.1005),
		band('trim', 0.25, 0.254, 0.1005),
		...[-3, -2, -1, 0, 1, 2, 3].map(pane),
		// The round window at the front.
		head(
			'glass',
			[
				[0.039, end + 0.005],
				[0, end + 0.007]
			],
			GLASS
		),
		head(
			'hull',
			[
				[0.022, end + 0.005],
				[0.022, end + 0.009],
				[0.018, end + 0.009],
				[0.018, end + 0.005]
			],
			near
		),
		...Array.from({ length: 6 }, (_, i) => {
			const angle = (i / 6) * Math.PI * 2;
			const at = (r: number): Point => [
				x + Math.sin(angle) * r,
				end + 0.007,
				z + Math.cos(angle) * r
			];
			return beam('hull', at(0.02), at(0.042), 0.0025, 0.0025, near);
		}),
		// Boxes over the elbow.
		block('plating', [x, 0.155, z + 0.099], [0.05, 0.05, 0.014], { bevel: 0.004 }),
		block('trim', [x + 0.03, 0.225, z + 0.095], [0.014, 0.05, 0.01], near),
		block('crates', [x - 0.034, 0.28, z + 0.0915], [0.02, 0.05, 0.007], near)
	];
}

/** The dish on the left side, turned up and ahead. */
function dish(): ModelPart[] {
	const foot = onSaucer(0.54, -45);
	const facing = unit([-0.24, 0.68, 0.7]);
	const middle = add(foot, [0, 0.02, 0.118]);
	const u = unit(cross(facing, [0, 0, 1]));
	const v = cross(facing, u);
	const at = (angle: number, r: number, along: number): Point =>
		add(add(add(middle, u, Math.cos(angle) * r), v, Math.sin(angle) * r), facing, along);
	const bowl = (r: number) => -0.036 + 0.05 * (r / 0.126) ** 2;
	const inside = (r: number): Span => [r, bowl(r)];
	const outsideOf = (r: number): Span => [r, bowl(r) - 0.007];
	return [
		turned(
			'plating',
			foot,
			[0, 0, 1],
			[
				[0.058, 0],
				[0.056, 0.014],
				[0.04, 0.016],
				[0.036, 0.034],
				[0, 0.035]
			]
		),
		...[-0.022, 0.022].map((x) =>
			beam('trim', add(foot, [x, -0.008, 0.024]), add(middle, [x, -0.034, -0.03]), 0.009, 0.007)
		),
		turned('trim', middle, facing, [0, 0.03, 0.06, 0.09, 0.115, 0.126].map(outsideOf), {
			smooth: true,
			count: 40
		}),
		turned(
			'trim',
			middle,
			facing,
			[
				outsideOf(0.126),
				[0.13, bowl(0.126) - 0.002],
				[0.126, bowl(0.126) + 0.003],
				[0.12, bowl(0.12) + 0.001]
			],
			{ count: 40 }
		),
		turned('hull', middle, facing, [0.123, 0.105, 0.085, 0.06, 0.03, 0].map(inside), {
			smooth: true,
			count: 40
		}),
		...Array.from({ length: 18 }, (_, i) => {
			const angle = (i / 18) * Math.PI * 2;
			const from = i % 2 ? 0.05 : 0.03;
			return beam(
				'plating',
				at(angle, from, bowl(from) + 0.002),
				at(angle, 0.121, bowl(0.121) + 0.002),
				0.0022,
				0.0022,
				near
			);
		}),
		turned(
			'plating',
			middle,
			facing,
			[
				[0.03, bowl(0.03)],
				[0.022, -0.02],
				[0.012, -0.012],
				[0.006, 0.02],
				[0, 0.032]
			],
			{ count: 16 }
		)
	];
}

export const PIGEON: ShipDesign = {
	id: 'pigeon',
	name: 'Fortnight Pigeon',
	maker: 'hallam',
	tier: 4,
	special: true,
	description:
		'A saucer-shaped freighter that every owner took apart and put back together their own way. It looks like scrap, it rattles, and hardly anything can catch it.',
	model: {
		colors: {
			hull: [0.4, 0.385, 0.34],
			plating: [0.105, 0.105, 0.108],
			trim: [0.25, 0.245, 0.23],
			nozzles: [0.03, 0.03, 0.033],
			glass: [0.012, 0.018, 0.026],
			windows: [0.85, 0.96, 1],
			crates: [0.21, 0.052, 0.032],
			otherCrates: [0.075, 0.145, 0.195]
		},
		details: {},
		build: () => ({
			parts: [
				turned(
					'plating',
					[0, MIDDLE, 0],
					[0, 0, 1],
					[
						[0.17, -crown(0.17)],
						[RIM, -crown(RIM)],
						[RIM, -0.034],
						[RIM - 0.036, -0.032],
						[RIM - 0.036, 0.032],
						[RIM, 0.034],
						[RIM, crown(RIM)],
						[0.17, crown(0.17)]
					],
					{ count: 96 }
				),
				...plating(5),
				...plating(23).map(under),
				...PATCHES.map(([color, range, angles]) => wedge(color, range, angles, 0.008)),
				...rimWorks(),
				...stern(),
				...engineStrip(),
				...streaks(26, [16, 78], 41),
				...streaks(26, [-78, -14], 42),
				...streaks(18, [102, 133], 43),
				...streaks(18, [-133, -102], 44),
				...gaps(),
				...pit([0.42, 0.56], [28, 40], 3),
				...pit([0.42, 0.56], [113, 125], 14),
				...pit([0.4, 0.54], [-126, -114], 8),
				...litter(26, [0.24, 0.7], [18, 60], 61),
				...litter(26, [0.24, 0.7], [-68, -18], 62),
				...litter(22, [0.24, 0.7], [102, 132], 63),
				...litter(22, [0.24, 0.7], [-132, -102], 64),
				// Pipes on the front of the saucer.
				...pipe(
					'plating',
					[
						onSaucer(0.36, -20, 0.008),
						onSaucer(0.5, -15, 0.008),
						onSaucer(0.55, -24, 0.008),
						onSaucer(0.7, -20, 0.008)
					],
					0.0045
				),
				...pipe(
					'plating',
					[
						onSaucer(0.34, 38, 0.008),
						onSaucer(0.58, 26, 0.008),
						onSaucer(0.6, 14, 0.008),
						onSaucer(0.74, 12, 0.008)
					],
					0.0045
				),
				...mandibles(),
				...hold(),
				...arms(),
				...ring(),
				...cockpit(),
				...dish(),
				// Landing gear bays underneath.
				block('plating', [0.27, 0.25, -0.09], [0.09, 0.15, 0.05], { ...MIRROR, bevel: 0.01 }),
				block('plating', [0.27, -0.62, -0.09], [0.09, 0.15, 0.05], { ...MIRROR, bevel: 0.01 }),
				block('plating', [0, -0.62, -0.1], [0.12, 0.16, 0.05], { bevel: 0.01 }),
				...sideLights(0.74, MIDDLE - 0.15, 0.045, 0.3)
			],
			// Hidden inside the hull, where they give the strip its glow and exhaust.
			engines: steps(12).map((share) => {
				const [x, y] = onSaucer(0.738, blend(180 - STERN + 5, 180 + STERN - 5, share));
				return { at: [x, y, 0], radius: 0.033 };
			}),
			hardpoints: {
				guns: pair(0.137, 0.99, 0),
				turrets: [
					[0, MIDDLE, 0.186],
					[0, MIDDLE, -0.2]
				]
			}
		})
	}
};
