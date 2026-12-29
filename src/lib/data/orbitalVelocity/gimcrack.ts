import { special, turn } from './campaignParts';
import { belly } from './gimcrackBelly';
import { garden } from './gimcrackGarden';
import { dice, form, lamps, LIT, near, nearBoth, steps, type Form } from './hullForms';
import { scrollwork } from './liner';
import { collars, ringedPod } from './passengerLook';
import { block, mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, blend, solid, type Paint, type Point } from './solidParts';
import type { ModelPart } from '$lib/types/orbitalVelocity';

type Span = [number, number];

const METERS = 60;
const FLOOR = 0.118;
const GALLERY: Span = [-0.2, 0.3];
const VAULT = { wide: 0.128, high: 0.115 };
const gold = { gloss: 0.7 };
const goldBoth = { ...gold, ...MIRROR };
const goldNear = { ...gold, ...near };

function globe(color: Paint, at: Point, r: number, more: Partial<ModelPart> = {}): ModelPart {
	const rows = [-90, -60, -30, 0, 30, 60, 90].map((tilt) =>
		Array.from({ length: 17 }, (_, i): Point => {
			const [t, a] = [(tilt * Math.PI) / 180, (turn * (i % 16)) / 16];
			return [
				at[0] + r * Math.cos(t) * Math.cos(a),
				at[1] + r * Math.cos(t) * Math.sin(a),
				at[2] + r * Math.sin(t)
			];
		})
	);
	return { color, skin: rows, ...more } as ModelPart;
}

function ring([x, y, z]: Point, r: number, thick: number, tilt = 0): ModelPart[] {
	const at = (a: number): Point => [
		x + r * Math.cos(a),
		y + r * Math.sin(a),
		z + r * tilt * Math.sin(a)
	];
	return Array.from({ length: 16 }, (_, i) =>
		beam('crates', at((turn * i) / 16), at((turn * (i + 1)) / 16), thick, thick, goldNear)
	);
}

function gallery(): ModelPart[] {
	const [from, to] = GALLERY;
	const long = to - from;
	const middle = (from + to) / 2;
	const { wide, high } = VAULT;
	const arch = (y: number, grow = 0): Point[] =>
		steps(8).map((at) => {
			const angle = (at * Math.PI) / 2;
			return [
				(wide + grow) * Math.cos(angle) ** 0.8,
				y,
				FLOOR + (high + grow) * Math.sin(angle) ** 0.9
			];
		});
	const bays = 10;
	const rows = steps(bays).map((at) => arch(blend(from, to, at)));
	const wall = (y: number, thick: number): ModelPart => {
		const right = arch(y);
		const loop = [
			...right,
			...right
				.slice(0, -1)
				.reverse()
				.map(([x, , z]): Point => [-x, y, z])
		];
		const back = loop.map(([x, , z]): Point => [x, y - thick, z]);
		return solid('hull', back, loop);
	};
	return [
		block('hull', [0, middle, FLOOR - 0.012], [wide * 2 + 0.026, long + 0.03, 0.022], {
			bevel: 0.004
		}),
		block('crates', [0, middle, FLOOR - 0.004], [wide * 2 + 0.03, long + 0.034, 0.004], gold),
		block('trim', [0, middle, FLOOR], [wide * 2 - 0.006, long, 0.003], {}),
		...garden(GALLERY, wide, FLOOR),
		wall(to, 0.008),
		wall(from + 0.008, 0.008),
		{ color: 'glass', skin: rows, clear: true, mirror: true },
		...rows.flatMap((row, i) => {
			const thick = i % bays ? (i % 2 ? 0.0022 : 0.0042) : 0.007;
			return row.slice(1).map((point, n) => beam('crates', row[n], point, thick, thick, goldBoth));
		}),
		...[0, 2, 4, 6, 8].flatMap((n) =>
			rows
				.slice(1)
				.map((row, i) =>
					beam(
						'crates',
						rows[i][n],
						row[n],
						n % 8 ? 0.0017 : 0.0045,
						undefined,
						n === 8 ? gold : goldBoth
					)
				)
		),
		...steps(bays / 2).map((at) =>
			globe('crates', [0, blend(from, to, at), FLOOR + high + 0.007], 0.006, goldNear)
		),
		...steps(5).flatMap((at) => [
			beam(
				'crates',
				[0, blend(from + 0.05, to - 0.05, at), FLOOR + high],
				[0, blend(from + 0.05, to - 0.05, at), FLOOR + high - 0.022],
				0.0014,
				0.0014,
				goldNear
			),
			globe('windows', [0, blend(from + 0.05, to - 0.05, at), FLOOR + high - 0.026], 0.0075, LIT)
		])
	];
}

function sail(): ModelPart[] {
	const root: Point = [0.155, 0.02, 0.052];
	const ribs = 9;
	const spar = (i: number): Point => {
		const angle = ((16 + (54 * i) / (ribs - 1)) * Math.PI) / 180;
		const long = 0.56 - 0.026 * Math.abs(i - 1.5) ** 1.25;
		return [
			root[0] + long * Math.cos(angle),
			root[1] - long * Math.sin(angle),
			root[2] + 0.085 - i * 0.011
		];
	};
	const along = (tip: Point, share: number, sag = 0): Point => [
		blend(root[0], tip[0], share),
		blend(root[1], tip[1], share),
		blend(root[2], tip[2], share) + Math.sin(share * Math.PI) * 0.012 - sag
	];
	return Array.from({ length: ribs }, (_, i): ModelPart[] => {
		const tip = spar(i);
		const parts: ModelPart[] = steps(5)
			.slice(1)
			.map((share, n) => {
				const [a, b] = [along(tip, share - 0.2), along(tip, share)];
				return beam('crates', a, b, 0.0062 - n * 0.0007, 0.0055 - n * 0.0007, goldBoth);
			});
		parts.push(globe('crates', tip, 0.0085, { ...gold, mirror: true }));
		if (i === ribs - 1) return parts;
		const next = spar(i + 1);
		const cloth = (lift: number) =>
			steps(8).map((share) =>
				steps(4).map((over): Point => {
					const reach = 0.1 + share * (0.86 - 0.1 * Math.sin(over * Math.PI));
					const [a, b] = [along(tip, reach), along(next, reach)];
					return [
						blend(a[0], b[0], over),
						blend(a[1], b[1], over),
						blend(a[2], b[2], over) - Math.sin(over * Math.PI) * 0.018 * share + lift
					];
				})
			);
		const top = cloth(0.0012);
		parts.push(
			{ color: 'otherCrates', skin: top, mirror: true },
			{ color: 'otherCrates', skin: cloth(-0.0012).reverse(), mirror: true },
			...top[8]
				.slice(1)
				.map((point, n) => beam('crates', top[8][n], point, 0.0026, 0.0026, goldBoth)),
			...[2, 4, 6].flatMap((row) =>
				top[row]
					.slice(1)
					.map((point, n) =>
						beam('crates', top[row][n], point, 0.0012, 0.0012, { ...goldNear, ...MIRROR })
					)
			)
		);
		return parts;
	}).flat();
}

function railing(points: Point[], tall = 0.018): ModelPart[] {
	return points.slice(1).flatMap((end, i): ModelPart[] => {
		const start = points[i];
		const count = Math.max(1, Math.round(Math.hypot(end[0] - start[0], end[1] - start[1]) / 0.022));
		const lift = ([x, y, z]: Point): Point => [x, y, z + tall];
		return [
			beam('crates', lift(start), lift(end), 0.0016, 0.0016, { ...goldNear, ...MIRROR }),
			...steps(count).map((at) => {
				const foot: Point = [blend(start[0], end[0], at), blend(start[1], end[1], at), start[2]];
				return beam('hull', foot, lift(foot), 0.0012, 0.0012, nearBoth);
			})
		];
	});
}

function house(
	[back, front]: Span,
	wide: number,
	z: number,
	high: number,
	{ round = 0.05, lean = 0.012 } = {}
): ModelPart[] {
	const loop = (inset: number, up: number): Point[] => {
		const [x, fore, aft] = [wide - inset, front - inset, back + inset * 0.4];
		const bend = steps(4).map((at): Point => {
			const angle = (at * Math.PI) / 2;
			return [x - round + round * Math.cos(angle), fore - round + round * Math.sin(angle), up];
		});
		const right: Point[] = [[x, aft, up], ...bend];
		return [...right, ...right.toReversed().map(([a, b, c]): Point => [-a, b, c])];
	};
	const edge = (share: number, out = 0) => loop(lean * share - out, z + high * share);
	const low = edge(0.3, 0.0015);
	const tall = edge(0.78, 0.0015);
	return [
		solid('hull', edge(0), edge(1)),
		solid('glass', low, tall, { gloss: 1 }),
		...low.map((point, i) => beam('hull', point, tall[i], 0.0025, 0.0025, near)),
		...steps(Math.round((front - back - round) / 0.024))
			.slice(1)
			.map((at) => {
				const y = blend(back + 0.004, front - round, at);
				return beam(
					'hull',
					[wide - lean * 0.3 + 0.0015, y, z + high * 0.3],
					[wide - lean * 0.78 + 0.0015, y, z + high * 0.78],
					0.0018,
					0.0018,
					nearBoth
				);
			}),
		solid('crates', edge(0.96, 0.004), edge(1.04, 0.004), gold),
		solid('hull', edge(1.04, 0.009), edge(1.16, 0.006))
	];
}

function cabins(hull: Form, floor: number, [from, to]: Span, seed: number): ModelPart[] {
	const random = dice(seed);
	const angleOf = (up: number): number => {
		let [low, high] = [-89, 89];
		for (let i = 0; i < 24; i++) {
			const middle = (low + high) / 2;
			if (hull.on((from + to) / 2, middle)[2] < floor + up / METERS) low = middle;
			else high = middle;
		}
		return low;
	};
	const [sill, low, high, head] = [0.5, 0.85, 2.15, 2.5].map(angleOf);
	const [rooms, wide, gap] = [8, 1.15 / METERS, 2.4 / METERS];
	const bays = Math.round((to - from) / ((rooms * 1.7) / METERS + gap));
	const long = (to - from) / bays;
	const pitch = (long - gap) / rooms;
	return Array.from({ length: bays }, (_, i): ModelPart[] => {
		const start = from + long * i + gap / 2;
		return [
			hull.plate('trim', [start, start + pitch * rooms], [sill, head], 0.004, MIRROR),
			hull.plate(
				'crates',
				[start - 0.003, start + pitch * rooms + 0.003],
				[sill - 1.6, sill],
				0.006,
				goldBoth
			),
			...Array.from({ length: rooms }, (_, n) => {
				const y = start + pitch * (n + 0.5);
				const lit = random() < 0.55;
				return hull.patch(
					lit ? 'windows' : 'glass',
					[y - wide / 2, y + wide / 2],
					[low, high],
					0.0062,
					{ ...MIRROR, ...(lit ? LIT : { gloss: 1 }) }
				);
			})
		];
	}).flat();
}

function lounge(hull: Form, ys: Span, [low, high]: Span, panes: number): ModelPart[] {
	const [from, to] = ys;
	const pitch = (to - from) / panes;
	const middle = (low + high) / 2;
	const floors: Span[] = [
		[low, middle - 2],
		[middle + 2, high]
	];
	return [
		hull.plate('hull', [from - 0.006, to + 0.006], [low - 4, high + 4], 0.004, MIRROR),
		hull.plate('trim', [from - 0.004, to + 0.004], [middle - 1.6, middle + 1.6], 0.008, MIRROR),
		...floors.flatMap(([a, b], floor) => [
			...Array.from({ length: panes }, (_, i) => {
				const lit = (i + floor * 2) % 5 === 1;
				return hull.patch(
					lit ? 'windows' : 'glass',
					[from + pitch * i + 0.002, from + pitch * (i + 1) - 0.002],
					[a, b],
					0.0056,
					{ ...MIRROR, ...(lit ? LIT : { gloss: 1 }) }
				);
			}),
			hull.plate('crates', [from, to], [blend(a, b, 0.36), blend(a, b, 0.36) + 1.1], 0.0072, {
				...goldNear,
				...MIRROR
			})
		])
	];
}

function door(y: number, z: number): ModelPart[] {
	return [
		block('crates', [0, y, z + 0.018], [0.036, 0.003, 0.036], goldNear),
		...[-0.008, 0.008].map((x) =>
			block('glass', [x, y - 0.001, z + 0.017], [0.0145, 0.003, 0.033], { ...near, gloss: 1 })
		)
	];
}

function storey([back, front]: Span, wide: number, top: number, high: number): ModelPart[] {
	const middle = (back + front) / 2;
	const long = front - back;
	const rooms = Math.round(long / 0.03);
	return [
		block('hull', [0, middle, top - high / 2], [wide * 2, long, high]),
		block('nozzles', [wide, middle, top - 0.02], [0.002, long - 0.014, 0.027], MIRROR),
		...Array.from({ length: rooms }, (_, i) =>
			block(
				i % 3 === 1 ? 'windows' : 'glass',
				[wide + 0.0005, back + (long * (i + 0.5)) / rooms, top - 0.02],
				[0.004, long / rooms - 0.006, 0.023],
				i % 3 === 1 ? { ...MIRROR, ...LIT } : { ...MIRROR, gloss: 1 }
			)
		)
	];
}

function terraces(): ModelPart[] {
	const deck = (y: Span, wide: number, z: number): ModelPart[] => {
		const [back, front] = y;
		const long = front - back;
		return [
			block('hull', [0, (back + front) / 2, z - 0.014], [wide * 2 + 0.01, long + 0.008, 0.026], {
				bevel: 0.004
			}),
			block('trim', [0, (back + front) / 2, z], [wide * 2 - 0.008, long - 0.008, 0.003]),
			...steps(Math.round(wide / 0.007)).map((at) =>
				block(
					'nozzles',
					[at * (wide - 0.007), (back + front) / 2, z + 0.0017],
					[0.0009, long - 0.01, 0.0006],
					nearBoth
				)
			),
			block(
				'crates',
				[0, (back + front) / 2, z - 0.016],
				[wide * 2 + 0.014, long + 0.012, 0.004],
				gold
			)
		];
	};
	const lounger = (x: number, y: number, z: number): ModelPart[] => [
		block('hull', [x, y, z + 0.004], [0.012, 0.03, 0.003], nearBoth),
		block('otherCrates', [x, y - 0.002, z + 0.0062], [0.0105, 0.024, 0.002], nearBoth),
		beam(
			'hull',
			[x, y + 0.013, z + 0.005],
			[x, y + 0.021, z + 0.013],
			0.0055,
			0.0055,
			nearBoth,
			0.3
		)
	];
	const parasol = (x: number, y: number, z: number): ModelPart[] => {
		const rim = Array.from(
			{ length: 8 },
			(_, i): Point => [
				x + 0.019 * Math.cos((turn * i) / 8),
				y + 0.019 * Math.sin((turn * i) / 8),
				z + 0.026
			]
		);
		return [
			solid(
				'otherCrates',
				rim,
				rim.map((): Point => [x, y, z + 0.035]),
				MIRROR
			),
			...rim.map((point) =>
				beam('crates', point, [x, y, z + 0.0355], 0.0009, 0.0009, { ...goldNear, ...MIRROR })
			),
			beam('crates', [x, y, z], [x, y, z + 0.037], 0.0014, 0.0014, { ...goldNear, ...MIRROR })
		];
	};
	const palm = (x: number, y: number, z: number): ModelPart[] => [
		block('hull', [x, y, z + 0.006], [0.013, 0.013, 0.012], { ...nearBoth, bevel: 0.002 }),
		globe('plating', [x, y, z + 0.017], 0.009, { mirror: true, closeUp: true })
	];
	return [
		...deck([-0.4, -0.2], 0.142, 0.186),
		...deck([-0.54, -0.36], 0.136, 0.141),
		...deck([-0.68, -0.5], 0.126, 0.096),
		...storey([-0.4, -0.2], 0.132, 0.162, 0.055),
		...storey([-0.54, -0.36], 0.126, 0.117, 0.045),
		...house([-0.4, -0.215], 0.082, 0.187, 0.048, { round: 0.03, lean: 0.006 }),
		...house([-0.36, -0.235], 0.054, 0.2425, 0.045, { round: 0.024, lean: 0.006 }),
		...[
			[-0.4005, 0.187],
			[-0.3605, 0.2425]
		].flatMap(([y, z]) => door(y, z)),
		block('trim', [0, -0.297, 0.2955], [0.084, 0.1, 0.002], near),
		block('glass', [0, -0.297, 0.297], [0.05, 0.07, 0.005], { ...LIT, gloss: 1 }),
		...[-0.022, 0, 0.022].map((y) =>
			block('crates', [0, -0.297 + y, 0.3], [0.054, 0.003, 0.003], goldNear)
		),
		...[-0.026, 0.026].map((x) =>
			block('crates', [x, -0.297, 0.3], [0.003, 0.074, 0.003], goldNear)
		),
		...palm(0.034, -0.254, 0.296),
		...palm(0.034, -0.34, 0.296),
		...lounger(0.066, -0.335, 0.2435),
		...lounger(0.066, -0.29, 0.2435),
		...parasol(0.066, -0.312, 0.2435),
		...[-0.24, -0.28, -0.32, -0.36].flatMap((y) => lounger(0.114, y, 0.187)),
		...parasol(0.114, -0.26, 0.187),
		...parasol(0.114, -0.34, 0.187),
		...railing([
			[0.078, -0.23, 0.2425],
			[0.078, -0.393, 0.2425],
			[0, -0.393, 0.2425]
		]),
		block('hull', [0, -0.462, 0.144], [0.15, 0.1, 0.008], { bevel: 0.003 }),
		block('crates', [0, -0.462, 0.1475], [0.142, 0.092, 0.002], gold),
		block('glass', [0, -0.462, 0.1488], [0.132, 0.082, 0.002], { gloss: 1, light: 'steady' }),
		...[-0.03, 0, 0.03].map((x) =>
			block('hull', [x, -0.462, 0.1501], [0.0012, 0.074, 0.0008], near)
		),
		...[-0.425, -0.462, -0.5].flatMap((y) => lounger(0.105, y, 0.143)),
		...parasol(0.108, -0.443, 0.143),
		...parasol(0.108, -0.481, 0.143),
		...palm(0.122, -0.395, 0.143),
		...palm(0.122, -0.525, 0.143),
		block('otherCrates', [0, -0.612, 0.0985], [0.07, 0.07, 0.003], { round: true }),
		...ring([0, -0.612, 0.1], 0.04, 0.0022),
		...ring([0, -0.612, 0.1], 0.026, 0.0014),
		...[-0.57, -0.612, -0.654].flatMap((y) => lounger(0.095, y, 0.098)),
		...parasol(0.075, -0.655, 0.098),
		...railing([
			[0.139, -0.21, 0.187],
			[0.139, -0.396, 0.187],
			[0.09, -0.396, 0.187]
		]),
		...railing([
			[0.133, -0.405, 0.142],
			[0.133, -0.536, 0.142],
			[0.03, -0.536, 0.142]
		]),
		...railing([
			[0.123, -0.545, 0.097],
			[0.123, -0.676, 0.097],
			[0, -0.676, 0.097]
		]),
		...steps(5).flatMap((at) =>
			[
				[-0.536, 0.142],
				[-0.396, 0.187]
			].map(([y, z], i) =>
				block('hull', [i ? 0.108 : 0, y - at * 0.035, z - at * 0.045], [0.036, 0.009, 0.004], {
					...near,
					mirror: !!i
				})
			)
		)
	];
}

const design = special(
	'gimcrack',
	'Beau Monde',
	196,
	'nightjar',
	4,
	'A rich collector’s yacht, with floats like a seaplane’s for holidays on water worlds. The garden under the glass keeps the air fresh, and everything on board is for sale except the yacht.',
	[0.58, 0.545, 0.47],
	[0.56, 0.29, 0.045],
	[0.19, 0.014, 0.1],
	(k, e) => {
		const { parts, station, battery, finish } = k;
		const nose = [
			[0.96, 0.008, -0.026, -0.032, -0.038],
			[0.935, 0.026, -0.008, -0.032, -0.056],
			[0.87, 0.056, 0.02, -0.028, -0.078],
			[0.76, 0.095, 0.058, -0.02, -0.098],
			[0.62, 0.135, 0.092, -0.01, -0.112],
			[0.48, 0.165, 0.112, -0.003, -0.122],
			[0.36, 0.178, 0.119, 0, -0.127]
		];
		const hull = form([
			...nose.map((row) => [...row, 0.92]),
			[0.2, 0.182, 0.12, 0, -0.128, 0.88],
			[-0.32, 0.182, 0.112, 0, -0.13, 0.88],
			[-0.48, 0.176, 0.086, 0, -0.124, 0.88],
			[-0.62, 0.158, 0.078, 0, -0.11, 0.9],
			[-0.78, 0.112, 0.076, 0, -0.084, 1],
			[-0.88, 0.09, 0.076, 0, -0.076, 1]
		]);
		parts.push(
			...hull.body('hull', { back: 0.84, depth: 0.08 }),
			...lounge(hull, [0.8, 0.88], [24, 84], 4),
			...lounge(hull, [0.695, 0.775], [16, 62], 4),
			...lounge(hull, [0.6, 0.67], [14, 44], 4),
			hull.plate('trim', [0.53, 0.75], [70, 110], 0.004),
			hull.plate('crates', [0.52, 0.526], [68, 112], 0.006, gold),
			...[66, 114].map((angle) =>
				hull.plate('crates', [0.52, 0.76], [angle - 1.2, angle + 1.2], 0.005, gold)
			),
			...steps(9).map((at) => hull.line(72 + at * 36, [0.53, 0.75], near)),
			hull.plate('otherCrates', [0.56, 0.63], [80, 100], 0.007, { gloss: 0.4 }),
			hull.plate('crates', [0.572, 0.618], [84, 96], 0.009, gold),
			hull.plate('otherCrates', [0.582, 0.608], [87, 93], 0.011, near),
			hull.hoop('crates', [0.9, 0.908], 0.004, gold),
			hull.hoop('otherCrates', [0.912, 0.93], 0.002),
			...[0.75, 0.6, 0.42, 0.1, -0.24, -0.5].map((y) => hull.seam(y, [-90, 270])),
			...cabins(hull, 0.018, [-0.54, 0.4], 921),
			...cabins(hull, -0.047, [-0.44, 0.34], 923),
			hull.plate('crates', [-0.7, 0.82], [2.5, 5.5], 0.005, goldBoth),
			hull.patch('otherCrates', [-0.68, 0.7], [-88, -50], 0.003, MIRROR),
			hull.plate('crates', [-0.68, 0.7], [-50.5, -48], 0.004, goldBoth),
			...scrollwork(hull, [0.44, 0.78], -0.002, 0.034, 6),
			...scrollwork(hull, [-0.5, -0.74], -0.004, 0.03, 4),
			...collars(hull, [0.415, 0.46], 0.012),
			hull.hoop('crates', [0.43, 0.438], 0.007, gold),
			hull.hoop('crates', [-0.72, -0.705], 0.007, gold),
			hull.hoop('crates', [-0.8, -0.785], 0.007, gold),
			hull.hoop('crates', [-0.88, -0.865], 0.007, gold),
			...hull.louvre(6, [-0.78, -0.73], [60, 120], near),
			...belly(hull),
			...gallery(),
			...terraces(),
			...sail()
		);

		const curl = steps(16).map((at): Point => {
			const angle = -0.5 * Math.PI + at * 1.5 * Math.PI;
			const r = 0.03 * (1 - 0.55 * at);
			return [0, 0.985 + r * Math.cos(angle), 0.004 + r * Math.sin(angle)];
		});
		parts.push(
			beam('crates', [0, 0.9, -0.022], curl[0], 0.013, 0.007, gold),
			...curl
				.slice(1)
				.map((point, i) =>
					beam('crates', curl[i], point, 0.007 - i * 0.0003, 0.0067 - i * 0.0003, gold)
				),
			globe('windows', [0, 0.983, 0.004], 0.007, LIT)
		);

		parts.push(
			block('hull', [0, 0.4, 0.118], [0.25, 0.19, 0.024], { bevel: 0.006 }),
			block('crates', [0, 0.4, 0.124], [0.254, 0.194, 0.004], gold),
			block('trim', [0, 0.4, 0.13], [0.236, 0.176, 0.003]),
			...house([0.316, 0.47], 0.1, 0.131, 0.05, { round: 0.055 }),
			...house([0.322, 0.436], 0.072, 0.1895, 0.048, { round: 0.045 }),
			...house([0.326, 0.396], 0.044, 0.2447, 0.045, { round: 0.03, lean: 0.008 }),
			...railing([
				[0.116, 0.32, 0.131],
				[0.116, 0.45, 0.131],
				[0.08, 0.485, 0.131],
				[0, 0.485, 0.131]
			]),
			block('hull', [0.12, 0.42, 0.1885], [0.05, 0.02, 0.008], { ...MIRROR, bevel: 0.002 }),
			block('glass', [0.142, 0.422, 0.1965], [0.02, 0.022, 0.014], { ...MIRROR, gloss: 1 }),
			block('crates', [0.142, 0.422, 0.2045], [0.023, 0.025, 0.003], { ...goldBoth }),
			block('trim', [0, 0.36, 0.2975], [0.06, 0.05, 0.002], near),
			block('otherCrates', [0, 0.382, 0.2995], [0.05, 0.006, 0.002], near),
			...[-1, 1].flatMap((side) => [
				block('hull', [side * 0.058, 0.352, 0.247], [0.016, 0.03, 0.008], {
					...near,
					bevel: 0.002
				}),
				block('windows', [side * 0.058, 0.3685, 0.247], [0.011, 0.0015, 0.004], {
					...near,
					...LIT
				}),
				block('trim', [side * 0.087, 0.35, 0.1925], [0.012, 0.032, 0.005], {
					...near,
					surface: 'radiator'
				})
			]),
			...railing([
				[0.094, 0.33, 0.1895],
				[0.094, 0.425, 0.1895]
			]),
			beam('hull', [0.028, 0.35, 0.297], [0.012, 0.336, 0.333], 0.004, 0.003, MIRROR),
			block('crates', [0, 0.337, 0.335], [0.044, 0.01, 0.005], gold),
			mast([0.016, 0.337, 0.337], 0.03, nearBoth),
			mast([0, 0.333, 0.337], 0.05)
		);

		const pod: Span = [0.292, -0.01];
		const cone = form(
			[
				[-0.42, 0.022, 0.012, -0.01, -0.032],
				[-0.44, 0.04, 0.03, -0.01, -0.05],
				[-0.475, 0.057, 0.047, -0.01, -0.067],
				[-0.52, 0.064, 0.054, -0.01, -0.074]
			],
			pod[0]
		);
		parts.push(
			...ringedPod(pod, [-0.92, -0.5], 0.066),
			...cone.body('hull', { front: 0.5, depth: 0.03 }),
			cone.hoop('crates', [-0.44, -0.432], 0.004, gold),
			cone.hoop('crates', [-0.51, -0.5], 0.005, gold),
			...cone.louvre(3, [-0.485, -0.46], [60, 120], near),
			...[-0.55, -0.72].flatMap((y) => [
				beam('hull', [0.11, y + 0.05, 0], [pod[0] - 0.03, y, pod[1]], 0.034, 0.026, MIRROR, 0.42),
				beam(
					'crates',
					[0.11, y + 0.05, 0.016],
					[pod[0] - 0.03, y, pod[1] + 0.013],
					0.006,
					0.005,
					goldBoth
				)
			]),
			...lamps(pod[0] + 0.071, -0.6, pod[1], 0.45)
		);

		battery(0.1, 0.66, -0.06, 0.012);
		station(0.198, 0.24, 0.0, 0.015);
		station(pod[0], -0.64, pod[1] + 0.066, 0.015);

		const done = finish(
			e,
			[
				[pod[0], -0.9, pod[1], 0.056],
				[0, -0.86, 0, 0.066]
			],
			[
				[0.13, 0.62, -0.02, 0.011],
				[0.188, 0.12, -0.03, 0.011, true]
			],
			[0.36, -0.6, 0]
		);
		return {
			...done,
			turning: [
				{
					parts: [
						block('crates', [0, 0.361, 0.308], [0.05, 0.007, 0.007], gold),
						block('hull', [0, 0.361, 0.301], [0.01, 0.01, 0.01], near)
					],
					at: [0, 0.361] as [number, number],
					speed: 0.7
				}
			]
		};
	},
	[0.3, 0.17, 0.085]
);

export const gimcrack: ShipDesign = {
	...design,
	model: {
		...design.model,
		finish: 2,
		colors: {
			...design.model.colors,
			rightLight: [0.06, 0.31, 0.045],
			plating: [0.11, 0.1, 0.12],
			windows: [1, 0.74, 0.4],
			glass: [0.012, 0.07, 0.13]
		}
	}
};
