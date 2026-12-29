import { turn } from './campaignParts';
import { form, LIT, near, nearBoth, steps, type Form } from './hullForms';
import { block, MIRROR } from './shipParts';
import { beam, blend, solid, type Paint, type Point } from './solidParts';
import type { ModelPart } from '$lib/types/orbitalVelocity';

type Span = [number, number];

const TRANSOM = -0.655;
const STEP = -0.14;
const FORE = 0.84;
const gold = { gloss: 0.7 };
const goldBoth = { ...gold, ...MIRROR };
const goldNear = { ...gold, ...nearBoth };

const DEPTHS: Span[] = [
	[TRANSOM, 1.08],
	[STEP, 1.12],
	[STEP, 1.27],
	[0.45, 1.25],
	[0.62, 1.18],
	[0.76, 1.1],
	[FORE, 1.05]
];

function depthAt(y: number): number {
	const i = Math.max(
		1,
		DEPTHS.findIndex(([to], n) => n > 0 && y <= to && to > DEPTHS[n - 1][0])
	);
	const [[from, a], [to, b]] = [DEPTHS[i - 1], DEPTHS[i]];
	return blend(a, b, (y - from) / (to - from));
}

function keelOf(hull: Form) {
	const section = (y: number, depth = depthAt(y)): Point[] => {
		const [, wide, , , under] = hull.at(y);
		return [
			[wide * 0.86, y, under * 0.5],
			[wide * 0.9, y, under * 0.64],
			[wide * 0.8, y, under * 0.74],
			[wide * 0.46, y, blend(under * 0.74, under * depth, 0.7)],
			[wide * 0.1, y, under * depth * 0.99],
			[0, y, under * depth]
		];
	};
	const on = (y: number, across: number, lift = 0): Point => {
		const points = section(y).slice(2);
		const at = Math.max(0, Math.min(0.9999, across)) * (points.length - 1);
		const i = Math.floor(at);
		const [a, b] = [points[i], points[i + 1]];
		return [blend(a[0], b[0], at - i) + lift * 0.6, y, blend(a[2], b[2], at - i) - lift * 0.8];
	};
	const patch = (
		color: Paint,
		[from, to]: Span,
		[out, inner]: Span,
		lift: number,
		more: object = {}
	): ModelPart => ({
		color,
		skin: steps(Math.max(2, Math.ceil((to - from) / 0.05))).map((row) =>
			steps(4).map((column) => on(blend(to, from, row), blend(inner, out, column), lift))
		),
		mirror: true,
		...more
	});
	return { section, on, patch };
}

const blendPoint = (a: Point, b: Point, share: number) =>
	a.map((value, n) => blend(value, b[n], share)) as Point;

const around = (r: number, at: (across: number, up: number) => Point, count = 14): Point[] =>
	Array.from({ length: count }, (_, i) =>
		at(r * Math.cos((turn * i) / count), r * Math.sin((turn * i) / count))
	);

function tube(slices: [Point, number][], color: Paint, down: boolean, more = {}): ModelPart[] {
	const loops = slices.map(([[x, y, z], r]) =>
		around(r, (a, b) => (down ? [x + a, y + b, z] : [x + a, y, z + b]))
	);
	return loops.slice(1).map((loop, i) => solid(color, loops[i], loop, { ...MIRROR, ...more }));
}

function liftJet(x: number, y: number, z: number, r: number): ModelPart[] {
	return [
		...tube(
			[
				[[x, y, z + 0.05], r * 1.1],
				[[x, y, z + 0.004], r * 1.1]
			],
			'plating',
			true
		),
		...tube(
			[
				[[x, y, z + 0.01], r * 1.2],
				[[x, y, z], r * 1.16]
			],
			'crates',
			true,
			gold
		),
		...tube(
			[
				[[x, y, z + 0.004], r],
				[[x, y, z - 0.0012], r]
			],
			'nozzles',
			true
		),
		...[-0.6, -0.2, 0.2, 0.6].map((at) =>
			block(
				'trim',
				[x, y + at * r, z - 0.002],
				[2 * r * Math.sqrt(1 - at * at) * 0.96, r * 0.12, 0.004],
				nearBoth
			)
		),
		block('trim', [x, y, z - 0.003], [r * 0.16, r * 1.9, 0.004], nearBoth)
	];
}

function rudder(x: number, y: number, z: number): ModelPart[] {
	const hinge: Point = [x, y, z];
	const long = 0.2;
	const slices = steps(6).map((at): Point[] => {
		const [top, low] = [blend(0.026, 0.016, at), blend(-0.048, -0.012, at ** 1.5)];
		const thick = blend(0.0085, 0.0035, at);
		const back = y - long * at;
		return [
			[x, back, z + top],
			[x + thick, back, z + blend(top, low, 0.35)],
			[x + thick * 0.8, back, z + blend(top, low, 0.7)],
			[x, back - 0.012 * at, z + low],
			[x - thick * 0.8, back, z + blend(top, low, 0.7)],
			[x - thick, back, z + blend(top, low, 0.35)]
		];
	});
	const skinOf = (rows: Point[][]): Point[][] => {
		const loops = rows.map((row) => [...row, row[0]].reverse());
		const end = loops[loops.length - 1];
		return [...loops, end, end.map((): Point => [x, end[0][1], z])];
	};
	const disc = (side: number, r: number, out: number, color: Paint, more = {}): ModelPart => {
		const loop = (across: number) =>
			around(r, (a, b): Point => [x + side * across, y + a, z + b], 18);
		const [inner, outer] = [loop(0.004), loop(out)];
		return side > 0
			? solid(color, inner, outer, { ...MIRROR, ...more })
			: solid(color, outer, inner, { ...MIRROR, ...more });
	};
	return [
		{ color: 'otherCrates', skin: skinOf(slices.slice(0, 6)), mirror: true },
		{ color: 'hull', skin: skinOf(slices.slice(5)), mirror: true },
		...slices
			.slice(1)
			.flatMap((slice, i) =>
				[0, 3].map((n) => beam('crates', slices[i][n], slice[n], 0.0055, 0.0055, goldBoth))
			),
		...[0.3, 0.55, 0.78].map((at) => {
			const [a, b] = [blend(0.026, 0.016, at), blend(-0.048, -0.012, at ** 1.5)];
			return beam(
				'crates',
				[x, y - long * at, z + a],
				[x, y - long * at, z + b],
				0.019 - at * 0.009,
				0.0035,
				goldNear
			);
		}),
		...[-1, 1].flatMap((side) => [
			disc(side, 0.031, 0.016, 'plating'),
			disc(side, 0.024, 0.0185, 'crates', gold),
			disc(side, 0.014, 0.0205, 'trim'),
			disc(side, 0.006, 0.0225, 'crates', gold),
			beam(
				'plating',
				[x + side * 0.014, y + 0.052, z + 0.024],
				[x + side * 0.0125, y - 0.014, z + 0.02],
				0.009,
				0.009,
				MIRROR
			),
			beam(
				'trim',
				[x + side * 0.0125, y - 0.012, z + 0.02],
				[x + side * 0.0085, y - 0.07, z + 0.012],
				0.005,
				0.005,
				MIRROR
			)
		]),
		block('plating', [hinge[0], y + 0.026, z], [0.034, 0.05, 0.046], { ...MIRROR, bevel: 0.006 })
	];
}

function float(hull: Form): ModelPart[] {
	const [x, z] = [0.168, -0.098];
	const row = (y: number, r: number, round = 1) => [y, r, z + r, z, z - r, round];
	const tail = -0.575;
	const body = form(
		[
			row(0.47, 0.002),
			row(0.455, 0.014),
			row(0.42, 0.027),
			row(0.35, 0.038),
			row(0.24, 0.043),
			row(-0.36, 0.043),
			row(-0.47, 0.037),
			row(tail, 0.026)
		],
		x,
		1.6
	);
	const saddle = (y: number): ModelPart[] => [
		body.hoop('plating', [y - 0.017, y + 0.017], 0.004),
		body.hoop('crates', [y - 0.02, y - 0.014], 0.0065, gold),
		body.hoop('crates', [y + 0.014, y + 0.02], 0.0065, gold)
	];
	const angles = steps(5)
		.slice(1)
		.map((at): Span => [blend(-150, -12, at - 0.2), blend(-150, -12, at)]);
	const join = steps(20).map((at) => blend(0.4, -0.53, at));
	return [
		...body.body('hull'),
		{
			color: 'hull',
			skin: join.map((y) => [
				body.on(y, 58, 0.001),
				blendPoint(body.on(y, 84), hull.on(y, -20), 0.5),
				hull.on(y, -17, -0.004)
			]),
			mirror: true
		},
		...join
			.slice(1)
			.map((y, i) =>
				beam('crates', body.on(join[i], 58, 0.001), body.on(y, 58, 0.001), 0.005, 0.005, goldBoth)
			),
		...angles.map((span) => body.patch('otherCrates', [-0.55, 0.45], span, 0.0025)),
		body.plate('crates', [-0.55, 0.45], [-13, -7], 0.005, gold),
		body.plate('crates', [-0.5, 0.4], [-62, -57], 0.0065, gold),
		body.hoop('crates', [0.428, 0.437], 0.004, gold),
		...[0.33, 0.02, -0.18, -0.44].flatMap(saddle),
		...[0.2, 0.11, -0.08, -0.3].map((y) => body.seam(y, [-170, 60])),
		...body.louvre(6, [0.21, 0.29], [2, 40], near),
		...body.louvre(5, [-0.37, -0.31], [2, 40], near),
		...[0.155, -0.055, -0.245].map((y) =>
			body.plate('plating', [y - 0.012, y + 0.012], [8, 34], 0.003, near)
		),
		...[0.13, 0.085, 0.045, -0.03, -0.13, -0.155, -0.21, -0.275].flatMap((y, i) => [
			body.plate('crates', [y - 0.0095, y + 0.0095], [6, 32], 0.0035, goldNear),
			body.patch('windows', [y - 0.0065, y + 0.0065], [10, 28], 0.0055, i % 3 ? LIT : {})
		]),
		body.hoop('crates', [tail, tail + 0.01], 0.004, gold),
		...rudder(x, tail - 0.03, z)
	];
}

function launch(x: number, y: number, z: number): ModelPart[] {
	const boat = form(
		[
			[y + 0.056, 0.001, z + 0.008, z + 0.004, z, 0.9],
			[y + 0.036, 0.011, z + 0.008, z + 0.004, z - 0.008, 0.9],
			[y + 0.01, 0.0155, z + 0.007, z + 0.003, z - 0.011, 0.85],
			[y - 0.046, 0.0145, z + 0.006, z + 0.002, z - 0.01, 0.8]
		],
		x
	);
	return [
		...boat.body('trim'),
		boat.patch('hull', [y - 0.045, y + 0.04], [-165, -15], 0.0012, near),
		block('otherCrates', [x, y - 0.018, z + 0.0085], [0.02, 0.034, 0.003], nearBoth),
		block('hull', [x, y - 0.012, z + 0.011], [0.018, 0.007, 0.005], nearBoth),
		block('hull', [x, y - 0.03, z + 0.011], [0.018, 0.007, 0.005], nearBoth),
		block('glass', [x, y + 0.004, z + 0.012], [0.02, 0.003, 0.008], { ...nearBoth, gloss: 1 }),
		...[y + 0.026, y - 0.036].flatMap((at) => [
			beam('crates', [x - 0.036, at, z + 0.012], [x - 0.01, at, z + 0.033], 0.005, 0.005, goldBoth),
			beam('crates', [x - 0.01, at, z + 0.033], [x, at, z + 0.03], 0.0045, 0.0045, goldBoth),
			beam('nozzles', [x, at, z + 0.031], [x, at, z + 0.006], 0.0014, 0.0014, nearBoth)
		])
	];
}

function anchor(hull: Form, y: number, angle: number): ModelPart[] {
	const at = (along: number, over: number, lift = 0.009) => hull.on(y + along, angle + over, lift);
	return [
		hull.plate('plating', [y - 0.03, y + 0.036], [angle - 17, angle + 17], 0.003, MIRROR),
		beam('crates', at(0.03, 0), at(-0.02, 0), 0.006, 0.006, goldBoth),
		beam('crates', at(0.018, -8), at(0.018, 8), 0.005, 0.005, goldBoth),
		beam('crates', at(-0.02, 0), at(-0.004, 13), 0.006, 0.006, goldBoth),
		beam('crates', at(-0.02, 0), at(-0.004, -13), 0.006, 0.006, goldBoth)
	];
}

export function belly(hull: Form): ModelPart[] {
	const { section, on, patch } = keelOf(hull);
	const whole = (y: number, depth?: number): Point[] => {
		const right = section(y, depth);
		return [...right.map(([x, , z]): Point => [-x, y, z]), ...right.slice(0, -1).reverse()];
	};
	const run = ([from, to]: Span) =>
		steps(Math.ceil((to - from) / 0.04)).map((at) => blend(to, from, at));
	const shut = (rows: Point[][], end: number) => {
		const loop = rows[end];
		const middle = loop.map((): Point => [0, loop[0][1], loop[0][2]]);
		return end ? [...rows, loop, middle] : [middle, loop, ...rows];
	};
	const fore = run([STEP, FORE]).map((y) => whole(y, y === STEP ? 1.27 : undefined));
	const aft = run([TRANSOM, STEP]).map((y) => whole(y, y === STEP ? 1.12 : undefined));
	const strake = (across: number, [from, to]: Span, wide: number): ModelPart[] => {
		const ys = run([from, to]);
		return ys
			.slice(1)
			.map((y, i) =>
				beam('crates', on(ys[i], across, 0.001), on(y, across, 0.001), wide, wide, goldBoth)
			);
	};
	const ridge = (y: number): Point => {
		const [x, , z] = section(y)[1];
		return [x + 0.001, y, z];
	};
	const chine = run([TRANSOM, FORE]);
	const lounge: Span = [0.49, 0.74];
	const panes = 10;
	const pitch = (lounge[1] - lounge[0]) / panes;
	const [, wide, , , under] = hull.at(TRANSOM);
	return [
		{ color: 'otherCrates', skin: shut(fore, fore.length - 1) },
		{ color: 'otherCrates', skin: shut(aft, aft.length - 1) },
		...steps(4)
			.slice(1)
			.flatMap((at) => {
				const angles: Span = [blend(-152, -28, at - 0.25), blend(-152, -28, at)];
				return [
					hull.patch('otherCrates', [0.68, FORE], angles, 0.0025),
					hull.plate('crates', [FORE - 0.005, FORE + 0.005], angles, 0.006, gold)
				];
			}),
		...chine
			.slice(1)
			.map((y, i) => beam('crates', ridge(chine[i]), ridge(y), 0.007, 0.007, goldBoth)),
		...strake(0.32, [STEP + 0.01, 0.74], 0.0045),
		...strake(0.32, [TRANSOM + 0.01, STEP - 0.01], 0.0045),
		...strake(0.68, [STEP + 0.01, 0.7], 0.0045),
		...strake(0.68, [TRANSOM + 0.01, STEP - 0.01], 0.0045),
		patch('nozzles', [lounge[0] - 0.012, lounge[1] + 0.012], [0.06, 0.28], 0.002),
		...Array.from({ length: panes }, (_, i) =>
			patch(
				'windows',
				[lounge[0] + pitch * (i + 0.1), lounge[0] + pitch * (i + 0.9)],
				[0.09, 0.25],
				0.0035,
				LIT
			)
		),
		...[0.05, 0.29].flatMap((across) => {
			const ys = run([lounge[0] - 0.014, lounge[1] + 0.014]);
			return ys
				.slice(1)
				.map((y, i) =>
					beam('crates', on(ys[i], across, 0.003), on(y, across, 0.003), 0.004, 0.004, goldBoth)
				);
		}),
		...steps(panes).map((at) =>
			beam(
				'crates',
				on(blend(...lounge, at), 0.05, 0.004),
				on(blend(...lounge, at), 0.29, 0.004),
				0.003,
				0.003,
				goldNear
			)
		),
		patch('nozzles', [-0.56, -0.44], [0.38, 0.62], 0.002),
		...steps(8).map((at) =>
			beam(
				'trim',
				on(blend(-0.555, -0.445, at), 0.37, 0.004),
				on(blend(-0.555, -0.445, at), 0.63, 0.004),
				0.004,
				0.004,
				MIRROR
			)
		),
		...liftJet(0.078, 0.1, -0.157, 0.028),
		...liftJet(0.078, -0.3, -0.145, 0.028),
		block('hull', [0, TRANSOM - 0.03, under * 0.62], [wide * 1.5, 0.07, 0.008], { bevel: 0.002 }),
		block('trim', [0, TRANSOM - 0.032, under * 0.62 + 0.0045], [wide * 1.42, 0.06, 0.002]),
		...float(hull),
		...launch(0.222, -0.3, -0.035),
		...anchor(hull, 0.67, -20)
	];
}
