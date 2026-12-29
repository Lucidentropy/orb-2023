import type { ModelPart, ShipColors } from '$lib/types/orbitalVelocity';
import { blade, dice, drum, form, LIT, near, nearBoth, steps, type Form } from './hullForms';
import { block, MIRROR } from './shipParts';
import { beam, blend, solid, type More, type Paint, type Point } from './solidParts';

type Span = [number, number];

/** The Transit's white, navy glass and red, with green for what grows on board. */
export const PASSENGER_PAINT: Partial<ShipColors> = {
	hull: [0.56, 0.565, 0.58],
	plating: [0.13, 0.135, 0.15],
	trim: [0.4, 0.405, 0.42],
	glass: [0.012, 0.035, 0.17],
	windows: [1, 0.8, 0.48],
	crates: [0.42, 0.012, 0.012],
	otherCrates: [0.05, 0.2, 0.05]
};

/** Meters, the same on every ship, so the windows tell how big each one is. */
const CABIN = { pitch: 3.6, wide: 2.3, tall: 1.9, bay: 5, gap: 4 };

/** A long nose like the Transit's that droops to its tip, as slices for `form`. */
export const longNose = (tip: number, long: number, r: number, tall = r): number[][] =>
	[
		[0, 0.03, -0.25, -0.28, -0.31],
		[0.031, 0.23, -0.05, -0.28, -0.48],
		[0.125, 0.43, 0.185, -0.23, -0.65],
		[0.29, 0.65, 0.51, -0.17, -0.8],
		[0.5, 0.815, 0.8, -0.09, -0.91],
		[0.75, 0.93, 0.96, -0.03, -0.97],
		[1, 1, 1, 0, -1]
	].map(([at, wide, ...heights]) => [tip - at * long, wide * r, ...heights.map((z) => z * tall)]);

/** The angle at which a hull's side is at some height. */
function angleAt(hull: Form, y: number, z: number): number {
	let [low, high] = [-89, 89];
	for (let i = 0; i < 24; i++) {
		const middle = (low + high) / 2;
		if (hull.on(y, middle)[2] < z) low = middle;
		else high = middle;
	}
	return low;
}

/**
 * A deck of cabins down both sides of a hull, in framed bays with bare hull between them. `z` is its
 * floor and `unit` how many meters a unit of the model is.
 */
export function cabinDeck(
	hull: Form,
	unit: number,
	z: number,
	[from, to]: Span,
	seed: number,
	more: { closeUp?: boolean } = {}
): ModelPart[] {
	const random = dice(seed);
	const angle = (up: number) => angleAt(hull, (from + to) / 2, z + up / unit);
	const [sill, low, high, head] = [0.3, 0.75, 0.75 + CABIN.tall, 1.2 + CABIN.tall].map(angle);
	const m = 1 / unit;
	const bay = CABIN.bay * CABIN.pitch;
	const count = Math.max(1, Math.round(((to - from) * unit) / (bay + CABIN.gap)));
	const long = (to - from) / count;
	const pitch = (long - CABIN.gap * m) / CABIN.bay;
	return Array.from({ length: count }, (_, i): ModelPart[] => {
		const start = from + long * i + (CABIN.gap * m) / 2;
		return [
			hull.plate('trim', [start, start + pitch * CABIN.bay], [sill, head], 0.3 * m, {
				...MIRROR,
				...more
			}),
			...Array.from({ length: CABIN.bay }, (_, n) => {
				const y = start + pitch * (n + 0.5);
				const lit = random() < 0.62;
				return hull.patch(
					lit ? 'windows' : 'glass',
					[y - (CABIN.wide / 2) * m, y + (CABIN.wide / 2) * m],
					[low, high],
					0.42 * m,
					{ ...MIRROR, ...(lit ? LIT : { gloss: 1 }), ...more }
				);
			})
		];
	}).flat();
}

/** Navy glass in a raised frame, cut into panes. */
export function framedGlass(
	hull: Form,
	ys: Span,
	angles: Span,
	[long, across]: Span,
	{ edge = 0.006, turn = 3, more = MIRROR }: { edge?: number; turn?: number; more?: object } = {}
): ModelPart[] {
	const [dy, da] = [(ys[1] - ys[0]) / long, (angles[1] - angles[0]) / across];
	return [
		hull.plate(
			'hull',
			[ys[0] - edge, ys[1] + edge],
			[angles[0] - turn, angles[1] + turn],
			0.004,
			more
		),
		...Array.from({ length: long * across }, (_, i) => {
			const [row, column] = [i % long, Math.floor(i / long)];
			const [y, angle] = [ys[0] + dy * row, angles[0] + da * column];
			return hull.patch(
				'glass',
				[y + (long > 1 ? edge * 0.3 : 0), y + dy - (long > 1 ? edge * 0.3 : 0)],
				[angle + (across > 1 ? turn * 0.25 : 0), angle + da - (across > 1 ? turn * 0.25 : 0)],
				0.0055,
				{ gloss: 1, ...more }
			);
		})
	];
}

/** An open joint between two stretches of hull: a dark core with struts zigzagging around it. */
export function trussJoint([x, z]: Span, r: number, [back, front]: Span, bays = 10): ModelPart[] {
	const twin: More = x ? MIRROR : {};
	const core = drum(
		[x, z],
		[
			[front + 0.02, r * 0.54],
			[back - 0.02, r * 0.54]
		]
	);
	const joint = (y: number, turn: number): Point => {
		const angle = (turn / bays) * Math.PI * 2;
		return [x + Math.cos(angle) * r * 0.91, y, z + Math.sin(angle) * r * 0.91];
	};
	const middle = (front + back) / 2;
	return [
		...core.body('plating'),
		core.hoop('trim', [middle - 0.008, middle + 0.008], r * 0.08),
		...Array.from({ length: bays }, (_, i) => [
			beam('trim', joint(front, i), joint(back, i + 0.5), r * 0.054, r * 0.054, twin),
			beam('trim', joint(front, i + 1), joint(back, i + 0.5), r * 0.054, r * 0.054, twin)
		]).flat()
	];
}

/** Rings around a stretch of hull where it ends, with a stripe in the faction's color behind the front one. */
export const collars = (hull: Form, [back, front]: Span, wide = 0.02): ModelPart[] => [
	hull.hoop('hull', [front - wide, front], 0.006),
	hull.hoop('hull', [back, back + wide], 0.006),
	hull.hoop('faction', [front - wide * 2, front - wide * 1.55], 0.003)
];

/** An engine pod like the Transit's: an open intake, a red band and dark rings toward the back. */
export function ringedPod([x, z]: Span, [back, front]: Span, r: number): ModelPart[] {
	const long = front - back;
	const at = (share: number) => front - long * share;
	const pod = drum(
		[x, z],
		[
			[at(0), r * 0.88],
			[at(0.04), r],
			[at(0.15), r],
			[at(0.165), r * 0.9],
			[at(0.38), r * 0.9],
			[at(0.395), r],
			[at(0.9), r],
			[at(1), r * 0.88]
		]
	);
	return [
		...pod.body('hull', { front: 0.84, back: 0.84, depth: long * 0.18 }),
		pod.hoop('crates', [at(0.37), at(0.18)], r * 0.035, { gloss: 0.6 }),
		pod.hoop('faction', [at(0.455), at(0.435)], r * 0.04),
		...[0.56, 0.72, 0.84].map((share) =>
			pod.hoop('trim', [at(share + 0.015), at(share - 0.015)], r * 0.05)
		),
		...pod.louvre(5, [at(0.7), at(0.58)], [60, 120], near)
	];
}

/** A thin swept wing with dark seams, and red and faction stripes that curve across its tip. */
export function stripedWing(
	front: Point[],
	back: Point[],
	thick: Span,
	{ mark = 0.6, flap = 0.8 }: { mark?: number; flap?: number } = {}
): ModelPart[] {
	const wing = blade({ front, back, thick });
	const curve = (span: number) =>
		Math.max(0, Math.min(1, Math.max(0, (span - mark) / (0.96 - mark)) ** 1.3));
	const band = (1 - mark) * 0.3;
	return [
		wing.body('hull'),
		...wing.swath('crates', [mark - band, 1], curve, (span) => curve(span + band), 0.002),
		...wing.swath('faction', [mark, 1], () => 0, curve, 0.0022),
		wing.patch('nozzles', [0.04, mark], [flap, flap + 0.01], 0.002, 1, near),
		wing.patch('nozzles', [mark * 0.52, mark * 0.52 + 0.006], [0.05, flap], 0.002, 1, near),
		wing.patch('nozzles', [mark * 0.52, mark], [0.42, 0.43], 0.002, 1, near),
		wing.plate('nozzles', [mark * 0.24, mark * 0.3], [0.34, 0.66], 0.002)
	];
}

/**
 * A stretch of hull whose upper half is glass, straight along its length and as wide as the hull it
 * joins, with a park on its floor. `high` is how far the glass stands over the floor.
 */
export function glassHall(
	unit: number,
	[from, to]: Span,
	r: number,
	{
		high = r,
		under = r,
		pools = 0,
		lodges = 0,
		seed
	}: { high?: number; under?: number; pools?: number; lodges?: number; seed: number }
): { hull: Form; parts: ModelPart[] } {
	const random = dice(seed);
	const m = 1 / unit;
	const hull = form([
		[to, r, 0.01 * r, 0, -under],
		[from, r, 0.01 * r, 0, -under]
	]);
	const floor = 0.01 * r + 0.3 * m;
	const [long, middle] = [to - from, (to + from) / 2];
	const bays = Math.max(4, Math.round((long * unit) / 9));
	const arch = (y: number): Point[] =>
		steps(8).map((at) => {
			const angle = (at * Math.PI) / 2;
			return [r * 0.985 * Math.cos(angle), y, floor + (high * 0.985 - floor) * Math.sin(angle)];
		});
	const rows = steps(bays).map((at) => arch(blend(from, to, at)));
	const stand = (
		color: Paint,
		[x, y]: Span,
		[wide, tall, top]: Point,
		more: More = near
	): ModelPart => {
		const ring = (size: number, up: number) =>
			steps(5)
				.slice(1)
				.map((at): Point => {
					const turn = at * Math.PI * 2;
					return [x + Math.cos(turn) * size * m, y + Math.sin(turn) * size * m, floor + up * m];
				});
		return solid(color, ring(wide, 0), ring(wide * top, tall), more);
	};
	const slab = (color: Paint, y: number, w: number, l: number, up: number, more: More = {}) =>
		block(color, [0, y, floor + up * m], [w, l, 0.2 * m], { mirror: false, ...more });
	const spots = steps(pools)
		.slice(1)
		.map((at) => blend(from, to, at - 0.5 / pools));
	const reach = Math.min(11 * m, (long / Math.max(1, pools)) * 0.2);
	const path = 1.6 * m;
	const taken: [x: number, y: number, room: number][] = [];
	const houses = Array.from({ length: lodges }, (_, i): ModelPart[] => {
		const y = blend(from, to, (i + 0.5) / lodges);
		const x = (i % 2 ? 1 : -1) * r * 0.42;
		const [w, l, h] = [8 + random() * 3, 10 + random() * 5, i % 3 === 1 ? 7.5 : 4.2];
		taken.push([x, y, l * 0.8 * m]);
		return [
			block('trim', [x, y, floor + 0.2 * m], [(w + 6) * m, (l + 6) * m, 0.3 * m], near),
			block('hull', [x, y, floor + (h / 2) * m], [w * m, l * m, h * m], {
				mirror: false,
				bevel: 0.2 * m
			}),
			...steps(h > 5 ? 1 : 0).map((_, story) =>
				block(
					story ? 'glass' : 'windows',
					[x, y, floor + (2 + story * 3.3) * m],
					[(w + 0.2) * m, (l - 1) * m, 1.5 * m],
					{ ...near, ...LIT, surface: 'ports' }
				)
			),
			block('plating', [x, y, floor + (h + 0.2) * m], [(w + 1.2) * m, (l + 1.2) * m, 0.4 * m], {
				mirror: false
			})
		];
	}).flat();
	const free = (x: number, y: number) =>
		!(Math.abs(x) < r * 0.7 && spots.some((at) => Math.abs(y - at) < reach + 3 * m)) &&
		!taken.some(([a, b, room]) => Math.abs(x - a) < room && Math.abs(y - b) < room);
	const tallest = Math.min(6.5, high * unit * 0.45);
	return {
		hull,
		parts: [
			...hull.body('hull'),
			slab('otherCrates', middle, r * 1.86, long, -0.1),
			slab('trim', middle, path * 2, long, 0.05),
			...spots.flatMap((y) => [
				slab('hull', y, r * 1.36, reach * 2 + 4 * m, 0.1),
				slab('glass', y, r * 1.36 - 4 * m, reach * 2, 0.25, { gloss: 1 }),
				slab('trim', y, path * 2, reach * 2 + 4 * m, 0.5)
			]),
			...houses,
			...Array.from({ length: Math.round(long * unit * r * unit * 0.12) }, (): ModelPart[] => {
				const y = blend(from, to, 0.03 + random() * 0.94);
				const x = (random() < 0.5 ? -1 : 1) * blend(path + 2 * m, r * 0.82, random());
				const tall = tallest * (0.45 + random() * 0.55);
				return free(x, y) ? [stand('otherCrates', [x, y], [tall * 0.3, tall, 0.2])] : [];
			}).flat(),
			...steps(Math.round((long * unit) / 11)).flatMap((at) =>
				[-1, 1].map((side) =>
					stand(
						'windows',
						[side * (path + 0.6 * m), blend(from, to, 0.02 + at * 0.96)],
						[0.25, 3, 0.7],
						{ ...near, ...LIT }
					)
				)
			),
			...[rows[0], rows[bays]].map((row, i) => {
				const wall = [
					...row,
					...row
						.slice(0, -1)
						.reverse()
						.map(([x, y, z]): Point => [-x, y, z])
				];
				const back = wall.map(([x, y, z]): Point => [x, y + (i ? 0.8 : -0.8) * m, z]);
				return i ? solid('trim', wall, back) : solid('trim', back, wall);
			}),
			{ color: 'glass', skin: rows, clear: true, mirror: true },
			...rows.flatMap((row, i) =>
				row
					.slice(1)
					.map((point, n) =>
						beam('hull', row[n], point, (i % bays ? (i % 3 ? 0.22 : 0.5) : 1.1) * m, undefined, {
							mirror: true
						})
					)
			),
			...[0, 3, 6, 8].flatMap((n) =>
				rows
					.slice(1)
					.map((row, i) =>
						beam(
							'hull',
							rows[i][n],
							row[n],
							(n % 8 ? 0.2 : 0.5) * m,
							undefined,
							n === 8 ? {} : MIRROR
						)
					)
			),
			hull.plate('hull', [from, to], [-9, 4], 0.7 * m, MIRROR),
			hull.patch('faction', [from, to], [-7, -4.5], 0.9 * m, MIRROR)
		]
	};
}

/** Ladders, hatches and a radar dome along a hull's back, the small dark things that show its size. */
export const backWorks = (
	hull: Form,
	[from, to]: Span,
	seed: number,
	size: number
): ModelPart[] => {
	const long = to - from;
	return [
		hull.plate('trim', [from, from + long * 0.42], [62, 118], 0.005),
		hull.patch('nozzles', [from + long * 0.03, from + long * 0.39], [65, 115], 0.007),
		...hull.works(seed, 24, [from + long * 0.05, from + long * 0.36], [70, 110], size),
		...hull.louvre(7, [from + long * 0.62, from + long * 0.95], [68, 112]),
		hull.line(52, [from, to], nearBoth)
	];
};
