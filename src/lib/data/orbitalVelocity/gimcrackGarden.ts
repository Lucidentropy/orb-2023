import { turn } from './campaignParts';
import { dice, LIT, near, steps } from './hullForms';
import { block } from './shipParts';
import { add, beam, blend, sheet, solid, type Paint, type Point } from './solidParts';
import type { ModelPart } from '$lib/types/orbitalVelocity';

type Span = [number, number];

const LEAF = 'rightLight';
const gold = { gloss: 0.7, closeUp: true };

const circle = ([x, y, z]: Point, r: number, count = 10): Point[] =>
	Array.from({ length: count }, (_, i) => [
		x + r * Math.cos((turn * i) / count),
		y + r * Math.sin((turn * i) / count),
		z
	]);

const disc = (color: Paint, at: Point, r: number, tall: number, count = 14, more = {}): ModelPart =>
	solid(color, circle(at, r, count), circle(add(at, [0, 0, 1], tall), r, count), more);

function leaves(random: () => number, at: Point, wide: number, tall: number, more = {}): ModelPart {
	const count = 9;
	const rows = [-90, -50, -12, 25, 58, 90].map((tilt) => {
		const [across, up] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)];
		const loop = Array.from({ length: count }, (_, i): Point => {
			const r = wide * across * (0.58 + random() * 0.72);
			const angle = (turn * (i + random() * 0.4)) / count;
			return [
				at[0] + r * Math.cos(angle),
				at[1] + r * Math.sin(angle),
				at[2] + tall * (up + across * (random() - 0.5) * 0.9)
			];
		});
		return [...loop, loop[0]];
	});
	return { color: LEAF, skin: rows, ...more };
}

function tree(random: () => number, [x, y, z]: Point, tall: number): ModelPart[] {
	const fork: Point = [x + (random() - 0.5) * 0.006, y + (random() - 0.5) * 0.006, z + tall * 0.45];
	const wide = tall * 0.27;
	const boughs = Array.from({ length: 9 }, (_, i): Point => {
		const angle = i * 2.4 + random() * 0.6;
		const out = wide * (0.95 - i * 0.085);
		return [
			fork[0] + Math.cos(angle) * out,
			fork[1] + Math.sin(angle) * out,
			z + tall * (0.52 + i * 0.048 + random() * 0.05)
		];
	});
	return [
		beam('trim', [x, y, z], fork, 0.0055, 0.0055, {}, 0.7),
		...boughs.slice(0, 5).map((bough) => beam('trim', fork, bough, 0.0026, 0.0026, near, 0.6)),
		...boughs.map((bough, i) => leaves(random, bough, wide * 0.5, tall * 0.065, i % 2 ? near : {}))
	];
}

function palm(random: () => number, [x, y, z]: Point, tall: number): ModelPart[] {
	const bend = (random() - 0.5) * 0.02;
	const trunk = steps(5).map(
		(at): Point => [x + bend * at * at, y - bend * at * at, z + tall * at]
	);
	const top = trunk[5];
	const fronds = 9;
	const start = random() * turn;
	return [
		...trunk
			.slice(1)
			.map((point, i) =>
				beam('trim', trunk[i], point, 0.0056 - i * 0.0005, 0.0056 - i * 0.0005, {}, 0.86)
			),
		...Array.from({ length: fronds }, (_, i): ModelPart => {
			const angle = start + (turn * i) / fronds;
			const long = 0.03 + random() * 0.007;
			const lift = i % 2 ? 0.012 : 0.005;
			const rib = steps(4).map(
				(at): Point => [
					top[0] + Math.cos(angle) * long * at,
					top[1] + Math.sin(angle) * long * at,
					top[2] + lift * Math.sin(at * 2.2) - 0.017 * at * at
				]
			);
			const half = [0.0015, 0.0058, 0.0068, 0.0045, 0.0003];
			const side: Point = [-Math.sin(angle), Math.cos(angle), 0];
			const row = (sign: number, under: number): Point[] =>
				rib.map((point, n) => {
					const [a, b, c] = add(point, side, sign * half[n]);
					return [a, b, c - Math.abs(sign) * half[n] * 0.35 - under];
				});
			const edges = [row(1, 0), row(0, 0), row(-1, 0), row(0, 0.0012), row(1, 0)];
			return { color: LEAF, skin: rib.map((_, n) => edges.map((edge) => edge[n])) };
		})
	];
}

function person(random: () => number, [x, y, z]: Point): ModelPart[] {
	const coats: Paint[] = ['hull', 'otherCrates', 'glass', 'crates', 'nozzles'];
	const coat = coats[Math.floor(random() * coats.length)];
	return [
		block('nozzles', [x, y, z + 0.0065], [0.0055, 0.004, 0.013], near),
		block(coat, [x, y, z + 0.0185], [0.0078, 0.005, 0.0115], near),
		block('trim', [x, y, z + 0.0272], [0.0036, 0.0038, 0.0046], near)
	];
}

function bench([x, y, z]: Point): ModelPart[] {
	const back = Math.sign(x) * 0.0045;
	return [
		block('trim', [x, y, z + 0.0075], [0.008, 0.03, 0.0014], near),
		block('trim', [x + back, y, z + 0.0125], [0.0014, 0.03, 0.006], near),
		...[-0.012, 0.012].map((at) =>
			block('crates', [x, y + at, z + 0.0035], [0.008, 0.0016, 0.007], gold)
		)
	];
}

function lantern([x, y, z]: Point): ModelPart[] {
	return [
		beam('crates', [x, y, z], [x, y, z + 0.044], 0.0018, 0.0018, gold),
		disc('windows', [x, y, z + 0.044], 0.0036, 0.006, 6, { ...LIT, closeUp: true }),
		disc('crates', [x, y, z + 0.05], 0.0048, 0.0014, 6, gold)
	];
}

function table(random: () => number, [x, y, z]: Point): ModelPart[] {
	const spin = random() * turn;
	return [
		disc('hull', [x, y, z + 0.0115], 0.0085, 0.0012, 10, near),
		beam('crates', [x, y, z], [x, y, z + 0.0115], 0.0018, 0.0018, gold),
		...[0, 1, 2].flatMap((i) => {
			const angle = spin + (turn * i) / 3;
			const [a, b] = [x + Math.cos(angle) * 0.0155, y + Math.sin(angle) * 0.0155];
			return [
				block('otherCrates', [a, b, z + 0.0075], [0.007, 0.007, 0.0014], near),
				block(
					'otherCrates',
					[x + Math.cos(angle) * 0.0188, y + Math.sin(angle) * 0.0188, z + 0.011],
					[
						0.0014 + Math.abs(Math.sin(angle)) * 0.0055,
						0.0014 + Math.abs(Math.cos(angle)) * 0.0055,
						0.008
					],
					near
				),
				block('nozzles', [a, b, z + 0.0035], [0.0016, 0.0016, 0.007], near)
			];
		})
	];
}

function footbridge(y: number, wide: number, z: number): ModelPart[] {
	const arch = steps(8).map(
		(at): Point => [blend(-wide, wide, at), y, z + 0.0025 + Math.sin(at * Math.PI) * 0.011]
	);
	const at = ([x, , up]: Point, side: number, lift: number): Point => [x, y + side, up + lift];
	return arch
		.slice(1)
		.flatMap((point, i): ModelPart[] => [
			solid(
				'trim',
				[
					at(arch[i], -0.013, -0.002),
					at(point, -0.013, -0.002),
					at(point, 0.013, -0.002),
					at(arch[i], 0.013, -0.002)
				],
				[at(arch[i], -0.013, 0), at(point, -0.013, 0), at(point, 0.013, 0), at(arch[i], 0.013, 0)],
				near
			),
			...[-0.0125, 0.0125].flatMap((side) => [
				beam('crates', at(arch[i], side, 0.017), at(point, side, 0.017), 0.0014, 0.0014, gold),
				beam('crates', at(point, side, 0), at(point, side, 0.017), 0.001, 0.001, gold)
			])
		]);
}

export function garden([from, to]: Span, wide: number, floor: number): ModelPart[] {
	const random = dice(62);
	const z = floor + 0.0015;
	const soil = floor + 0.007;
	const pond: Span = [0.115, 0.262];
	const cafe = -0.085;
	const heart = 0.03;
	const beds: { y: Span; x: Span }[] = [
		{ y: [0.092, to - 0.022], x: [0.054, wide - 0.004] },
		{ y: [cafe + 0.012, -0.012], x: [0.024, wide - 0.004] }
	];
	const flower = (at: Point): ModelPart =>
		block(
			random() < 0.55 ? 'otherCrates' : random() < 0.5 ? 'crates' : 'hull',
			at,
			[0.0042, 0.0042, 0.0034],
			near
		);
	const spot = ({ x, y }: { x: Span; y: Span }, side: number): Point => [
		side * blend(x[0] + 0.012, x[1] - 0.012, random()),
		blend(y[0] + 0.01, y[1] - 0.01, random()),
		soil
	];

	const paving = (span: Span): ModelPart[] => {
		const long = span[1] - span[0];
		const middle = (span[0] + span[1]) / 2;
		const rows = Math.round(long / 0.02);
		return [
			block('hull', [0, middle, floor + 0.001], [wide * 2 - 0.008, long, 0.002]),
			...steps(rows).map((at) =>
				block(
					'trim',
					[0, blend(span[0], span[1], at), floor + 0.0021],
					[wide * 2 - 0.01, 0.0007, 0.0004],
					near
				)
			),
			...steps(10).map((at) =>
				block(
					'trim',
					[blend(-wide + 0.008, wide - 0.008, at), middle, floor + 0.0021],
					[0.0007, long, 0.0004],
					near
				)
			)
		];
	};

	return [
		...paving([cafe, to - 0.002]),
		...[-1, 1].flatMap((side) => [
			disc('hull', [side * 0.099, heart + 0.012, floor], 0.021, 0.0095, 16),
			disc('crates', [side * 0.099, heart + 0.012, floor + 0.0082], 0.0218, 0.0014, 16, gold),
			disc(LEAF, [side * 0.099, heart + 0.012, floor + 0.0092], 0.0185, 0.0012, 16),
			...palm(random, [side * 0.099, heart + 0.012, floor + 0.01], 0.057),
			...[0, 1, 2, 3, 4].map((i) =>
				flower([
					side * 0.099 + 0.013 * Math.cos((turn * i) / 5),
					heart + 0.012 + 0.013 * Math.sin((turn * i) / 5),
					floor + 0.0115
				])
			)
		]),
		...beds.flatMap(({ x, y }) =>
			[-1, 1].flatMap((side): ModelPart[] => {
				const [cx, cy] = [(side * (x[0] + x[1])) / 2, (y[0] + y[1]) / 2];
				const [w, l] = [x[1] - x[0], y[1] - y[0]];
				return [
					block('hull', [cx, cy, floor + 0.003], [w, l, 0.006], { bevel: 0.0012 }),
					block(LEAF, [cx, cy, floor + 0.0062], [w - 0.005, l - 0.005, 0.0016]),
					...Array.from({ length: 5 }, () =>
						leaves(random, add(spot({ x, y }, side), [0, 0, 1], 0.004), 0.008, 0.0065, near)
					),
					...Array.from({ length: 12 }, () => flower(add(spot({ x, y }, side), [0, 0, 1], 0.002))),
					block(LEAF, [side * (x[0] + 0.0055), cy, soil + 0.005], [0.006, l - 0.02, 0.011], near)
				];
			})
		),
		...[-1, 1].flatMap((side) => [
			...tree(random, [side * 0.098, 0.25, soil], 0.062),
			...palm(random, [side * 0.074, 0.196, soil], 0.074),
			...tree(random, [side * 0.1, 0.142, soil], 0.058),
			...palm(random, [side * 0.052, -0.038, soil], 0.08),
			...tree(random, [side * 0.096, -0.048, soil], 0.058)
		]),

		block('hull', [0, (pond[0] + pond[1]) / 2, floor + 0.0035], [0.066, pond[1] - pond[0], 0.007], {
			bevel: 0.0015
		}),
		block(
			'glass',
			[0, (pond[0] + pond[1]) / 2, floor + 0.0066],
			[0.058, pond[1] - pond[0] - 0.008, 0.0016],
			{ gloss: 1 }
		),
		...Array.from({ length: 16 }, (): ModelPart => {
			const at: Point = [
				(random() - 0.5) * 0.05,
				blend(pond[0] + 0.01, pond[1] - 0.01, random()),
				floor + 0.0074
			];
			return disc(LEAF, at, 0.0024 + random() * 0.0014, 0.0008, 7, near);
		}),
		...footbridge(0.188, 0.04, z),

		disc('hull', [0, heart, floor + 0.0005], 0.03, 0.008, 20),
		disc('glass', [0, heart, floor + 0.0078], 0.0265, 0.0014, 20, { gloss: 1 }),
		disc('crates', [0, heart, floor + 0.008], 0.0045, 0.013, 10, gold),
		disc('hull', [0, heart, floor + 0.021], 0.0135, 0.0028, 14),
		disc('glass', [0, heart, floor + 0.0236], 0.0118, 0.0008, 14, { gloss: 1, closeUp: true }),
		disc('crates', [0, heart, floor + 0.0238], 0.0022, 0.009, 8, gold),
		...circle([0, heart, floor + 0.0004], 0.044, 24).map((point, i, all) =>
			sheet(
				i % 2 ? 'trim' : 'hull',
				[
					point,
					all[(i + 1) % 24],
					add(all[(i + 1) % 24], [0, heart - all[(i + 1) % 24][1], 0], 0.24).map((value, n) =>
						n ? value : all[(i + 1) % 24][0] * 0.76
					) as Point,
					add(point, [0, heart - point[1], 0], 0.24).map((value, n) =>
						n ? value : point[0] * 0.76
					) as Point
				],
				0.0024,
				near
			)
		),

		block(
			'trim',
			[0, (from + cafe) / 2 + 0.004, floor + 0.0024],
			[wide * 2 - 0.012, cafe - from - 0.012, 0.002]
		),
		...steps(16).map((at) =>
			block(
				'nozzles',
				[blend(-wide + 0.012, wide - 0.012, at), (from + cafe) / 2 + 0.004, floor + 0.0036],
				[0.0008, cafe - from - 0.014, 0.0006],
				near
			)
		),
		...(
			[
				[0.092, -0.115],
				[0.05, -0.125],
				[-0.052, -0.113],
				[-0.094, -0.128],
				[0.098, -0.163],
				[-0.095, -0.17]
			] as Span[]
		).flatMap(([x, y]) => table(random, [x, y, floor + 0.0034])),
		block('trim', [0, -0.172, floor + 0.0105], [0.062, 0.01, 0.016], { bevel: 0.0015 }),
		block('hull', [0, -0.172, floor + 0.0193], [0.066, 0.013, 0.0018], near),
		block('crates', [0, -0.1666, floor + 0.006], [0.062, 0.0012, 0.0016], gold),
		...[-0.024, -0.012, 0, 0.012, 0.024].flatMap((x) => [
			disc('otherCrates', [x, -0.159, floor + 0.0125], 0.0032, 0.0014, 8, near),
			beam('crates', [x, -0.159, floor + 0.0034], [x, -0.159, floor + 0.0125], 0.0014, 0.0014, gold)
		]),
		...[-0.02, 0.004, 0.022].map((x) =>
			block('glass', [x, -0.174, floor + 0.0225], [0.0022, 0.0022, 0.005], { ...near, gloss: 1 })
		),

		...[-1, 1].flatMap((side) => [
			...[0.225, 0.15].flatMap((y) => bench([side * 0.0485, y, z])),
			...bench([side * 0.066, heart, z]),
			...[0.27, 0.101, -0.003, -0.083].flatMap((y) => lantern([side * 0.044, y, z]))
		]),
		...(
			[
				[0.041, 0.232],
				[-0.042, 0.175],
				[0.006, 0.188, 0.0125],
				[0.056, 0.056],
				[-0.05, 0.018],
				[-0.057, 0.024],
				[0.008, -0.05],
				[-0.006, -0.045],
				[0.012, -0.153],
				[-0.014, -0.152],
				[0.004, -0.183],
				[0.074, -0.14]
			] as [number, number, number?][]
		).flatMap(([x, y, up = 0.001]) => person(random, [x, y, z + up]))
	];
}
