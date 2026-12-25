import type { ModelPart } from '$lib/types/orbitalVelocity';
import { dice, LIT, near, nearBoth, steps, type Form } from './hullForms';
import { clutter } from './kitParts';
import { block, mast, MIRROR } from './shipParts';
import { add, beam, between, blend, solid, type More, type Paint, type Point } from './solidParts';
import { disc, house, panes } from './structures';
import { yard } from './sund';

type Span = [number, number];

/** How far apart the roof's thin ribs are, and how many of those there are to each heavy one. */
const RIB = 0.0245;
const HEAVY = 4;
/** How far past the town the roof runs down to the hull, and in how many bays. */
const SLOPE = 0.12;
const SLOPE_BAYS = 5;
/** How high the roof stands over its sill, and the panes from there to its ridge. */
const ROOF = 0.148;
const PANES = 4;
/** How square its section is: 1 is an ellipse. */
const SHOULDER = 0.8;

/**
 * The Liner's sun deck: a small town with parks, lagoons and hotels under a glass roof as wide as the
 * ship. The town fills the deck between two distances along the hull, and the roof runs down to the
 * hull past both ends of it.
 */
export function sunDeck(hull: Form, [from, to]: Span): ModelPart[] {
	const bays = Math.max(3, Math.round((to - from) / RIB / HEAVY)) * HEAVY;
	const middle = (from + to) / 2;
	const reach = (to - from) / 2 + SLOPE;
	/** How high the roof is at one place, as a share of its full height. */
	const rise = (y: number) =>
		Math.max(0, 1 - Math.min(1, Math.abs(y - middle) / reach) ** 3.4) ** 0.8;
	const sill = (y: number) => hull.on(y, 40, 0.004);
	/** The roof's corners from the sill to the ridge. */
	const arch = (y: number): Point[] => {
		const [x, , z] = sill(y);
		return steps(PANES).map((at) => {
			const [c, s] = [Math.cos((at * Math.PI) / 2), Math.sin((at * Math.PI) / 2)];
			return [
				x * Math.max(0, c) ** SHOULDER,
				y,
				z + 0.002 + ROOF * rise(y) * Math.max(0, s) ** SHOULDER
			];
		});
	};
	/** How much room there is over a spot on the deck. */
	const headroom = ([x, y, z]: Point) => {
		const [wide, , low] = sill(y);
		const c = Math.min(1, Math.abs(x) / wide) ** (1 / SHOULDER);
		return low + ROOF * rise(y) * Math.sqrt(1 - c * c) ** SHOULDER - z;
	};
	const slope = steps(SLOPE_BAYS).slice(1);
	const rows = [
		...slope.map((at) => from - SLOPE * at).reverse(),
		...steps(bays).map((at) => blend(from, to, at)),
		...slope.map((at) => to + SLOPE * at)
	].map(arch);
	const random = dice(131);
	const size = (from: number, to: number) => from + random() * (to - from);

	/** Something small standing on the deck, narrowing toward its top, or hung `up` over it. */
	const stand = (
		color: Paint,
		y: number,
		angle: number,
		[wide, high, top]: Point,
		{ up = 0, sides = 5, ...more }: More & { up?: number; sides?: number } = {}
	): ModelPart => {
		const [x, , z] = hull.on(y, angle, 0.005);
		const ring = (r: number, up: number) =>
			steps(sides)
				.slice(1)
				.map((at): Point => {
					const turn = at * Math.PI * 2;
					return [x + Math.cos(turn) * r, y + Math.sin(turn) * r, z + up];
				});
		return solid(color, ring(wide, up), ring(wide * top, up + high), more);
	};
	/** A stack of rooms from `z` up, lit floor by floor. */
	const rooms = ([x, y, z]: Point, [w, l, h]: Point, floors: number): ModelPart[] => [
		block('hull', [x, y, z + h / 2], [w, l, h]),
		...steps(floors - 1).map((at) =>
			block(
				'windows',
				[x, y, z + h * blend(0.5 / floors, 1 - 0.5 / floors, at)],
				[w + 0.0016, l + 0.0016, h / floors / 2.1],
				{ ...near, ...LIT, surface: 'ports' }
			)
		),
		// Piers up the walls, which split each floor into rooms.
		...[-0.5, -0.17, 0.17, 0.5].flatMap((at) => [
			block('hull', [x, y + at * l, z + h / 2], [w + 0.0034, 0.0013, h], near),
			block('hull', [x + at * w, y, z + h / 2], [0.0013, l + 0.0034, h], near)
		]),
		block('plating', [x, y, z + h], [w * 1.12, l * 1.08, 0.0022])
	];
	/** A hotel that steps in once on its way up, with a pool, a garden or a mast on its roof. */
	const hotel = (y: number, angle: number, [w, l, tall]: Point, floors: number): ModelPart[] => {
		const [x, , z] = hull.on(y, angle);
		const h = Math.min(tall, 0.88 * headroom([Math.abs(x) + w / 2, y, z]));
		const stepped = floors > 5;
		const low = stepped ? h * 0.62 : h;
		const under = Math.max(2, Math.round((floors * low) / tall));
		const roof = z + low + 0.0022;
		const top: Paint = random() < 0.4 ? 'glass' : random() < 0.5 ? 'faction' : 'otherCrates';
		const terrace = (at: number, wide: number, long: number) => [
			block(top, [x, y, at], [wide * 0.72, long * 0.72, 0.0026], {
				...near,
				...(top === 'glass' ? LIT : {})
			}),
			block(
				'trim',
				[x + wide * 0.32, y + long * 0.3, at + 0.002],
				[wide * 0.2, long * 0.2, 0.005],
				near
			)
		];
		if (!stepped) return [...rooms([x, y, z], [w, l, low], under), ...terrace(roof, w, l)];
		const upper = z + h + 0.0022;
		return [
			...rooms([x, y, z], [w, l, low], under),
			...rooms([x, y, z + low], [w * 0.68, l * 0.66, h - low], Math.max(2, floors - under)),
			...terrace(upper, w * 0.68, l * 0.66)
		];
	};
	/** Trees scattered over a stretch of park. */
	const trees = (ys: Span, angles: Span, count: number) =>
		Array.from({ length: count }, () => {
			const wide = size(0.0026, 0.0048);
			return stand(
				'otherCrates',
				blend(ys[0], ys[1], random()),
				blend(angles[0], angles[1], random()),
				[wide, wide * size(1.8, 3), 0.3],
				near
			);
		});
	/** People out for a walk, which tell how big the rest is. */
	const people = (ys: Span, angles: Span, count: number) =>
		Array.from({ length: count }, () =>
			stand(
				(['hull', 'faction', 'crates', 'trim'] as const)[Math.floor(random() * 4)],
				blend(ys[0], ys[1], random()),
				blend(angles[0], angles[1], random()),
				[0.0011, 0.0062, 0.6],
				{ ...near, sides: 3 }
			)
		);
	const parasol = (y: number, angle: number, color: Paint): ModelPart =>
		stand(color, y, angle, [0.0042, 0.0022, 0.1], { ...near, up: 0.0065, sides: 6 });

	const lagoon = ([a, b]: Span): ModelPart[] => {
		const [y, l] = [(a + b) / 2, b - a];
		const [bridge, slide] = [a + l * 0.68, a + l * 0.3];
		const [x, , z] = hull.on(slide, 118);
		return [
			hull.patch('hull', [a, b], [54, 126], 0.0066),
			hull.patch('glass', [a + l * 0.1, b - l * 0.1], [57, 123], 0.0078, LIT),
			stand('crates', y, 90, [0.0095, 0.0028, 0.8], { sides: 9 }),
			...trees([y - 0.005, y + 0.005], [87, 93], 6),
			...[60, 118].map((angle) => stand('crates', y, angle, [0.006, 0.0026, 0.7], { sides: 7 })),
			hull.plate('hull', [bridge - 0.0016, bridge + 0.0016], [55, 125], 0.012, near),
			...people([bridge, bridge], [62, 118], 5),
			// Boats at their moorings, and a slide down into the water.
			...[70, 76, 103, 109].map((angle) => {
				const [bx, , bz] = hull.on(slide, angle, 0.009);
				return block('hull', [bx, slide, bz], [0.0034, 0.009, 0.0026], {
					...near,
					front: [0.2, 0.8]
				});
			}),
			beam('trim', [x, slide, z], [x, slide, z + 0.026], 0.0022, 0.0014, near),
			beam(
				'faction',
				[x, slide, z + 0.025],
				[x + 0.03, slide + 0.004, z + 0.017],
				0.0022,
				0.0022,
				near
			),
			beam(
				'faction',
				[x + 0.03, slide + 0.004, z + 0.018],
				[x + 0.04, slide - 0.006, z + 0.018],
				0.0022,
				0.0026,
				near
			)
		];
	};
	/** The middle of town: towers either side of a square with a fountain. */
	const square = ([a, b]: Span, tall: number): ModelPart[] => {
		const [y, l] = [(a + b) / 2, b - a];
		const [x, , z] = hull.on(y, 90);
		const peak = Math.min(tall, 0.88 * headroom([0.01, y, z]));
		return [
			hull.patch('plating', [a + l * 0.04, b - l * 0.04], [66, 114], 0.0064),
			...hotel(y, 90, [0.019, l * 0.36, tall], 10),
			mast([x, y, z + peak], Math.min(0.012, headroom([x, y, z + peak]) * 0.8), near),
			...hotel(y - l * 0.28, 77, [0.021, l * 0.3, tall * 0.62], 7),
			...hotel(y - l * 0.28, 103, [0.021, l * 0.3, tall * 0.72], 8),
			...hotel(y + l * 0.28, 74, [0.023, l * 0.28, tall * 0.5], 5),
			...hotel(y + l * 0.28, 106, [0.023, l * 0.28, tall * 0.42], 4),
			...hotel(y, 62, [0.013, l * 0.6, tall * 0.3], 3),
			...hotel(y, 118, [0.013, l * 0.6, tall * 0.26], 3),
			stand('hull', y + l * 0.36, 90, [0.0065, 0.002, 0.9], { ...near, sides: 10 }),
			stand('glass', y + l * 0.36, 90, [0.005, 0.0026, 0.9], { ...near, ...LIT, sides: 10 }),
			stand('windows', y + l * 0.36, 90, [0.0012, 0.0075, 0.3], { ...near, ...LIT }),
			...people([y + l * 0.2, y + l * 0.46], [84, 96], 8)
		];
	};
	/** Terraces of cabanas around small pools, with a park between them. */
	const terraces = ([a, b]: Span): ModelPart[] => {
		const [y, l] = [(a + b) / 2, b - a];
		return [
			hull.patch('otherCrates', [a + l * 0.06, b - l * 0.06], [80, 100], 0.0062),
			hull.patch('crates', [a + l * 0.06, b - l * 0.06], [89.2, 90.8], 0.0068, near),
			...trees([a + l * 0.1, b - l * 0.1], [81, 88], 11),
			...trees([a + l * 0.1, b - l * 0.1], [92, 99], 11),
			...people([a, b], [89, 91], 4),
			...[66, 114].flatMap((angle, side) => [
				hull.plate('hull', [y - l * 0.36, y + l * 0.36], [angle - 9, angle + 9], 0.0075),
				hull.patch('glass', [y - l * 0.24, y + l * 0.1], [angle - 5, angle + 5], 0.009, LIT),
				...steps(6).map((at) =>
					hull.patch(
						at * 6 === 3 ? 'faction' : 'crates',
						[y + l * (0.16 + at * 0.17), y + l * (0.175 + at * 0.17)],
						[angle - 6, angle + 6],
						0.0088,
						near
					)
				),
				...[-7, 7].flatMap((off, i) =>
					[-0.2, -0.06, 0.08].map((at) =>
						parasol(y + l * at, angle + off, i === side ? 'faction' : 'hull')
					)
				),
				...people([y - l * 0.24, y + l * 0.3], [angle - 8, angle + 8], 5),
				...hotel(y - l * 0.32, side ? angle - 4 : angle + 4, [0.014, l * 0.12, 0.016], 2)
			])
		];
	};
	/** A round theater with rows of seats down to a lit stage. */
	const theater = ([a, b]: Span): ModelPart[] => {
		const [y, l] = [(a + b) / 2, b - a];
		const z = hull.on(y, 90)[2];
		return [
			hull.patch('plating', [a + l * 0.04, b - l * 0.04], [66, 114], 0.0064),
			...[0, 1, 2, 3].flatMap((row) =>
				disc(
					row % 2 ? 'faction' : 'hull',
					[0, y],
					l * (0.46 - row * 0.07),
					[z, z + 0.02 - row * 0.0045],
					{ sides: 20, inner: 0.84, closeUp: row > 0 }
				)
			),
			...disc('windows', [0, y], l * 0.17, [z, z + 0.007], { ...LIT, sides: 14 }),
			...[-1, 1].flatMap((side) => [
				...hotel(y - l * 0.2, 90 + side * 24, [0.018, l * 0.4, 0.034], 4),
				...hotel(y + l * 0.26, 90 + side * 25, [0.018, l * 0.36, 0.024], 3)
			]),
			...people([y - l * 0.1, y + l * 0.1], [87, 93], 4)
		];
	};
	/** A fairground with a big wheel. */
	const fair = ([a, b]: Span): ModelPart[] => {
		const [y, l] = [(a + b) / 2, b - a];
		const z = hull.on(y, 90)[2];
		const r = Math.min(0.036, 0.4 * headroom([0.036, y, z]));
		const hub: Point = [0, y, z + r + 0.009];
		const rim = (i: number, x = 0): Point => {
			const turn = (i / 12) * Math.PI * 2;
			return [hub[0] + Math.cos(turn) * r, y + x, hub[2] + Math.sin(turn) * r];
		};
		return [
			hull.patch('crates', [a + l * 0.04, b - l * 0.04], [60, 120], 0.0064),
			...[-0.0035, 0.0035].map(
				(off): ModelPart => ({
					color: 'hull',
					ring: r,
					at: [0, y + off, hub[2]],
					tube: [0.0014, 0.0014]
				})
			),
			...Array.from({ length: 12 }, (_, i) => [
				beam('trim', hub, rim(i), 0.0006, undefined, near),
				block(i % 2 ? 'faction' : 'windows', add(rim(i), [0, 0, -0.002]), [0.0052, 0.0062, 0.005], {
					...near,
					...(i % 2 ? {} : LIT)
				})
			]).flat(),
			...[-0.0065, 0.0065].flatMap((off) =>
				[-1, 1].map((side) =>
					beam('hull', [side * r * 0.5, y + off, z], add(hub, [0, off, 0]), 0.0016, 0.001)
				)
			),
			...[66, 73, 107, 114].flatMap((angle, i) => [
				stand('hull', y - l * 0.2, angle, [0.0072, 0.006, 1], { ...near, sides: 8 }),
				stand(i % 2 ? 'faction' : 'crates', y - l * 0.2, angle, [0.0088, 0.007, 0.05], {
					...near,
					up: 0.006,
					sides: 8
				}),
				parasol(y + l * 0.2, angle, i % 2 ? 'hull' : 'faction')
			]),
			...people([a + l * 0.1, b - l * 0.1], [62, 118], 16)
		];
	};

	const lots = Math.max(6, Math.round((to - from) / 0.055));
	const show = Math.floor(lots / 8) * 4;
	const town = Array.from({ length: lots }, (_, i): ModelPart[] => {
		const lot = [i, i + 1].map((at) => blend(from, to, at / lots)) as Span;
		if (i % 4 === 1) return lagoon(lot);
		if (i % 4 === 3) return square(lot, i % 8 === 3 ? 0.086 : 0.1);
		if (i === show) return theater(lot);
		return i === show + 4 ? fair(lot) : terraces(lot);
	}).flat();

	/** A thin strip along some points, as wide as `w`, which costs far less than a rod. */
	const strip = (points: Point[], w: number, along: boolean): ModelPart => {
		const side = (sign: number) =>
			points.map((point) =>
				add(point, along ? [w * sign * 0.7, 0, -w * sign * 0.7] : [0, w * sign, 0])
			);
		return { color: 'hull', skin: [side(1), side(-1)], ...nearBoth };
	};

	return [
		hull.patch('crates', [from - SLOPE * 0.8, to + SLOPE * 0.8], [43, 137], 0.004),
		// Gardens along the glass, and a promenade with lamps beside them.
		...[
			[45, 52],
			[128, 135]
		].flatMap((angles) => [
			hull.patch('otherCrates', [from - SLOPE * 0.5, to + SLOPE * 0.5], angles as Span, 0.0055),
			...trees([from, to], angles as Span, Math.round((to - from) * 90))
		]),
		// A park at each end, where the roof is too low for buildings.
		...[
			[from - SLOPE * 0.55, from - 0.004],
			[to + 0.004, to + SLOPE * 0.55]
		].flatMap((ys) => [
			hull.patch('otherCrates', ys as Span, [58, 122], 0.0062),
			hull.patch('crates', ys as Span, [88.5, 91.5], 0.007, near),
			...trees(ys as Span, [60, 87], 14),
			...trees(ys as Span, [93, 120], 14)
		]),
		...[54.5, 125.5].flatMap((angle) => [
			hull.patch('hull', [from, to], [angle - 1.2, angle + 1.2], 0.006),
			...steps(Math.round((to - from) / 0.022)).map((at) =>
				stand('windows', blend(from, to, at), angle, [0.0009, 0.0075, 0.6], {
					...near,
					...LIT,
					sides: 3
				})
			),
			...people([from, to], [angle - 1, angle + 1], 14)
		]),
		...town,
		hull.plate('hull', [from - SLOPE, to + SLOPE], [36, 41], 0.009, MIRROR),
		...rows.flatMap((row, i): ModelPart[] => {
			const next = rows[i + 1];
			const heavy = (i - SLOPE_BAYS) % HEAVY === 0 || i === 0 || !next;
			return [
				...(heavy
					? row.slice(1).map((point, n) => beam('hull', row[n], point, 0.003, undefined, MIRROR))
					: [strip(row, 0.0009, false)]),
				...(next
					? row.slice(1).map(
							(_, n): ModelPart => ({
								color: 'glass',
								skin: [
									[row[n], row[n + 1]],
									[next[n], next[n + 1]]
								],
								clear: true,
								mirror: true
							})
						)
					: [])
			];
		}),
		// Rails the length of the roof, and thinner bars halfway between them.
		...steps(PANES)
			.slice(1, -1)
			.map((_, n) =>
				strip(
					rows.map((row) => row[n + 1]),
					0.0018,
					true
				)
			),
		...steps(PANES)
			.slice(1)
			.map((_, n) =>
				strip(
					rows.map((row) => between(row[n], row[n + 1], 0.5)),
					0.0007,
					true
				)
			),
		// A walkway along the ridge, for whoever cleans the glass.
		...rows
			.slice(SLOPE_BAYS, -SLOPE_BAYS - 1)
			.filter((_, i) => i % HEAVY === 0)
			.map((row) => {
				const end = rows[rows.indexOf(row) + HEAVY];
				return beam(
					'plating',
					add(row[PANES], [0, 0, 0.002]),
					add(end[PANES], [0, 0, 0.002]),
					0.003
				);
			})
	];
}

/**
 * The Liner's decks and bridge: rows of cabins the whole length of the hull, boats under them, and a
 * flat-fronted bridge right across the bow, with panes that show how big the rest is.
 */
export function linerDecks(hull: Form): ModelPart[] {
	const k = yard();
	const { parts, box } = k;
	for (const [i, [angle, count, ends]] of (
		[
			[33, 108, [-0.64, 0.6]],
			[29.5, 108, [-0.64, 0.6]],
			[20, 124, [-0.72, 0.7]],
			[16.5, 124, [-0.72, 0.7]],
			[13, 124, [-0.72, 0.7]],
			[-13, 74, [-0.4, 0.46]],
			[-17, 74, [-0.4, 0.46]],
			[-21, 74, [-0.4, 0.46]]
		] as [number, number, Span][]
	).entries())
		parts.push(...hull.windows(count, ends, [angle, angle + 2.6], i % 2 ? nearBoth : MIRROR));
	for (let i = 0; i < 24; i++) {
		const y = -0.38 + i * 0.036;
		const [x, , z] = hull.on(y, -32, 0.003);
		box('nozzles', x, y, z, 0.006, 0.028, 0.014);
		box('crates', x + 0.004, y, z - 0.002, 0.007, 0.021, 0.006, 0.002, true);
		box('trim', x + 0.005, y, z + 0.007, 0.012, 0.004, 0.003, 0, true);
	}

	const pane = 0.0048;
	const foot = hull.on(0.73, 90)[2] - 0.012;
	const roof = house(k, 0.8, foot, [0.112, 0.17, 0.062], 4, pane, { seed: 121, narrows: 0.07 });
	const wing = foot + 0.046;
	box('hull', 0.066, 0.728, wing, 0.05, 0.02, 0.011, 0.003);
	box('plating', 0.066, 0.728, wing + 0.007, 0.053, 0.024, 0.003, 0.001);
	parts.push(
		...panes([0.09, 0.7386, wing - 0.003], [0.046, 0.7386, wing - 0.003], [0, 0, 0.0065], [8, 1], {
			seed: 125,
			dark: 0,
			mirror: true
		}),
		...panes([0.0914, 0.72, wing - 0.003], [0.0914, 0.736, wing - 0.003], [0, 0, 0.0065], [2, 1], {
			seed: 127,
			dark: 0,
			mirror: true
		}),
		mast([0.02, 0.69, roof], 0.03, MIRROR),
		mast([0, 0.68, roof], 0.05)
	);
	box('trim', 0, 0.7, roof + 0.008, 0.045, 0.005, 0.007, 0.002);
	box('plating', 0, 0.7, roof + 0.003, 0.014, 0.013, 0.007, 0.002);
	box('faction', 0, 0.724, roof + 0.002, 0.056, 0.006, 0.003);
	clutter(k, 397, [0.008, 0.036], [0.665, 0.712], roof, 0.005, 12);
	// The foredeck, with hatches and lights along it.
	for (let i = 0; i < 5; i++) {
		const y = 0.83 + i * 0.022;
		const [, , z] = hull.on(y, 90);
		box(i % 2 ? 'trim' : 'plating', 0, y, z + 0.001, 0.026 - i * 0.003, 0.011, 0.005, 0.001);
		box('windows', 0.019 - i * 0.0025, y + 0.01, z, 0.002, 0.002, 0.003);
	}
	return parts;
}
