import type { ModelPart } from '$lib/types/orbitalVelocity';
import { dice, LIT, near, nearBoth, steps, type Form } from './hullForms';
import { clutter } from './kitParts';
import { block, mast, MIRROR } from './shipParts';
import { add, beam, between, blend, solid, type More, type Paint, type Point } from './solidParts';
import { house, panes } from './structures';
import { yard } from './sund';

type Span = [number, number];

/** How far apart the roof's thin ribs are, and how many of those there are to each heavy one. */
const RIB = 0.0245;
const HEAVY = 4;

/**
 * The Liner's sun deck: a small town with parks, lagoons and hotels under a glass roof as wide as the
 * ship. It rests on the hull between two distances along it.
 */
export function sunDeck(hull: Form, [from, to]: Span): ModelPart[] {
	const bays = Math.max(3, Math.round((to - from) / RIB / HEAVY)) * HEAVY;
	/** The roof's corners from the sill to the ridge at one place, `tall` of its full height. */
	const arch = (y: number, tall: number): Point[] => {
		const [x, , z] = hull.on(y, 40, 0.004);
		return [
			[x, y, z],
			[x * (0.62 + 0.24 * tall), y, z + 0.075 * tall],
			[x * (0.3 + 0.16 * tall), y, z + 0.112 * tall + 0.03 * (1 - tall)],
			[0, y, z + 0.124 * tall + 0.036 * (1 - tall)]
		];
	};
	const rows = [
		arch(from - 0.05, 0.08),
		...steps(bays).map((at) => arch(blend(from, to, at), 1)),
		arch(to + 0.055, 0.08)
	];
	const random = dice(131);
	const size = (from: number, to: number) => from + random() * (to - from);

	/** Something small standing on the deck, narrowing toward its top. */
	const stand = (
		color: Paint,
		y: number,
		angle: number,
		[wide, high, top]: Point,
		more: More = {}
	): ModelPart => {
		const [x, , z] = hull.on(y, angle, 0.005);
		const ring = (r: number, up: number) =>
			steps(5)
				.slice(1)
				.map((at): Point => {
					const turn = at * Math.PI * 2;
					return [x + Math.cos(turn) * r, y + Math.sin(turn) * r, z + up];
				});
		return solid(color, ring(wide, 0), ring(wide * top, high), more);
	};
	/** A block of rooms, lit floor by floor. */
	const hotel = (y: number, angle: number, [w, l, h]: Point, floors: number): ModelPart[] => {
		const [x, , z] = hull.on(y, angle);
		return [
			block('hull', [x, y, z + h / 2], [w, l, h]),
			...steps(floors - 1).map((at) =>
				block(
					'windows',
					[x, y, z + h * blend(0.24, 0.86, at)],
					[w + 0.0016, l + 0.0016, h / floors / 2.4],
					{
						...near,
						...LIT,
						surface: 'ports'
					}
				)
			),
			block('plating', [x, y, z + h], [w * 1.12, l * 1.12, 0.0025]),
			block(
				random() < 0.5 ? 'faction' : 'otherCrates',
				[x, y, z + h + 0.002],
				[w * 0.7, l * 0.7, 0.003],
				near
			)
		];
	};
	/** Trees scattered over a stretch of park. */
	const trees = (ys: Span, angles: Span, count: number) =>
		Array.from({ length: count }, () => {
			const wide = size(0.0022, 0.0042);
			return stand(
				'otherCrates',
				blend(ys[0], ys[1], random()),
				blend(angles[0], angles[1], random()),
				[wide, wide * size(1.8, 3), 0.3],
				near
			);
		});

	const town: ModelPart[] = [];
	const lots = Math.max(6, Math.round((to - from) / 0.055));
	for (let i = 0; i < lots; i++) {
		const [a, b] = [i, i + 1].map((at) => blend(from + 0.01, to - 0.01, at / lots));
		const y = (a + b) / 2;
		const l = b - a;
		if (i % 4 === 1) {
			// A lagoon from one side to the other, with an island, footbridges and beaches.
			town.push(
				hull.patch('hull', [a, b], [54, 126], 0.0066),
				hull.patch('glass', [a + l * 0.1, b - l * 0.1], [57, 123], 0.0078, LIT),
				stand('crates', y, 90, [0.0085, 0.0025, 0.8]),
				...trees([y - 0.004, y + 0.004], [87, 93], 5),
				...[0.32, 0.68].map((at) =>
					hull.plate('hull', [a + l * at - 0.0012, a + l * at + 0.0012], [55, 125], 0.012, near)
				)
			);
		} else if (i % 4 === 3) {
			// The middle of town: hotels either side of a square with a fountain.
			const tall = i % 8 === 3 ? 0.066 : 0.05;
			town.push(
				...hotel(y, 90, [0.017, l * 0.34, tall], 7),
				...hotel(y - l * 0.3, 78, [0.02, l * 0.26, tall * 0.55], 4),
				...hotel(y - l * 0.3, 102, [0.02, l * 0.26, tall * 0.62], 5),
				...hotel(y + l * 0.3, 74, [0.022, l * 0.24, tall * 0.42], 3),
				...hotel(y + l * 0.3, 106, [0.022, l * 0.24, tall * 0.36], 3),
				hull.patch('faction', [y + l * 0.24, y + l * 0.36], [86, 94], 0.008, near)
			);
		} else {
			// Terraces of cabanas around small pools, with a park between them.
			town.push(
				hull.patch('otherCrates', [a + l * 0.06, b - l * 0.06], [80, 100], 0.0062),
				...trees([a + l * 0.1, b - l * 0.1], [81, 99], 16),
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
					...hotel(y - l * 0.32, side ? angle - 4 : angle + 4, [0.012, l * 0.1, 0.011], 2)
				])
			);
		}
	}

	return [
		hull.patch('crates', [from - 0.03, to + 0.03], [43, 137], 0.004),
		// Gardens along the glass, and a promenade with lamps beside them.
		...[
			[45, 52],
			[128, 135]
		].flatMap((angles) => [
			hull.patch('otherCrates', [from, to], angles as Span, 0.0055),
			...trees([from, to], angles as Span, Math.round((to - from) * 80))
		]),
		...[54.5, 125.5].flatMap((angle) => [
			hull.patch('hull', [from, to], [angle - 1.2, angle + 1.2], 0.006),
			...steps(Math.round((to - from) / 0.022)).map((at) =>
				stand('windows', blend(from, to, at), angle, [0.0009, 0.0045, 0.6], { ...near, ...LIT })
			)
		]),
		...town,
		hull.plate('hull', [from - 0.05, to + 0.055], [36, 41], 0.011, MIRROR),
		...rows.flatMap((row, i): ModelPart[] => {
			const next = rows[i + 1];
			const heavy = i === 0 || i > bays || (i - 1) % HEAVY === 0;
			const r = heavy ? 0.0036 : 0.0011;
			const more = heavy ? MIRROR : nearBoth;
			return [0, 1, 2].flatMap((n): ModelPart[] => [
				beam('hull', row[n], row[n + 1], r, undefined, more),
				...(next
					? [
							{
								color: 'glass' as const,
								skin: [
									[row[n], row[n + 1]],
									[next[n], next[n + 1]]
								],
								clear: true,
								mirror: true
							},
							...(n < 2 ? [beam('hull', row[n + 1], next[n + 1], 0.0022, undefined, MIRROR)] : []),
							...[0.33, 0.67].map((at) =>
								beam(
									'hull',
									between(row[n], row[n + 1], at),
									between(next[n], next[n + 1], at),
									0.0008,
									undefined,
									nearBoth
								)
							)
						]
					: [])
			]);
		}),
		// A walkway along the ridge, for whoever cleans the glass.
		beam('plating', add(arch(from, 1)[3], [0, 0, 0.002]), add(arch(to, 1)[3], [0, 0, 0.002]), 0.004)
	];
}

/**
 * The Liner's decks and bridge: rows of cabins the whole length of the hull, boats under them, and a
 * flat-fronted bridge right across the bow, with panes that show how big the rest is.
 */
export function linerDecks(hull: Form): ModelPart[] {
	const k = yard();
	const { parts, box, link } = k;
	for (const [i, [angle, count, ends]] of (
		[
			[33, 96, [-0.6, 0.5]],
			[29.5, 96, [-0.6, 0.5]],
			[20, 110, [-0.6, 0.62]],
			[16.5, 110, [-0.6, 0.62]],
			[13, 110, [-0.6, 0.62]],
			[-7, 80, [-0.6, 0.3]],
			[-10.5, 80, [-0.6, 0.3]],
			[-14, 80, [-0.6, 0.3]]
		] as [number, number, Span][]
	).entries())
		parts.push(...hull.windows(count, ends, [angle, angle + 2.6], i % 2 ? nearBoth : MIRROR));
	for (let i = 0; i < 24; i++) {
		const y = -0.56 + i * 0.036;
		const [x, , z] = hull.on(y, -26, 0.003);
		box('nozzles', x, y, z, 0.006, 0.028, 0.014);
		box('crates', x + 0.004, y, z - 0.002, 0.007, 0.021, 0.006, 0.002, true);
		box('trim', x + 0.005, y, z + 0.007, 0.012, 0.004, 0.003, 0, true);
	}

	const pane = 0.0048;
	const roof = house(k, 0.732, 0.042, [0.19, 0.15, 0.105], 6, pane, { seed: 121, narrows: 0.055 });
	const wing = 0.118;
	box('hull', 0.125, 0.662, wing, 0.1, 0.026, 0.014, 0.003);
	box('plating', 0.125, 0.662, wing + 0.009, 0.105, 0.032, 0.004, 0.001);
	box('plating', 0.125, 0.662, wing - 0.009, 0.1, 0.028, 0.003, 0.001);
	link([0.165, 0.662, wing - 0.008], [0.11, 0.662, 0.06], 0.0035, 'trim');
	parts.push(
		...panes([0.173, 0.6756, wing - 0.004], [0.084, 0.6756, wing - 0.004], [0, 0, 0.008], [14, 1], {
			seed: 125,
			dark: 0,
			mirror: true
		}),
		...panes([0.1757, 0.651, wing - 0.004], [0.1757, 0.673, wing - 0.004], [0, 0, 0.008], [3, 1], {
			seed: 127,
			dark: 0,
			mirror: true
		}),
		mast([0.03, 0.61, roof], 0.05, MIRROR),
		mast([0, 0.6, roof], 0.085)
	);
	box('trim', 0, 0.625, roof + 0.012, 0.07, 0.007, 0.01, 0.002);
	box('plating', 0, 0.625, roof + 0.004, 0.02, 0.018, 0.01, 0.002);
	box('faction', 0, 0.65, roof + 0.003, 0.09, 0.008, 0.003);
	clutter(k, 397, [0.01, 0.06], [0.595, 0.64], roof, 0.007, 12);
	// The foredeck, with hatches and lights along it.
	for (let i = 0; i < 5; i++) {
		const y = 0.77 + i * 0.026;
		const [, , z] = hull.on(y, 90);
		box(i % 2 ? 'trim' : 'plating', 0, y, z + 0.002, 0.04 - i * 0.005, 0.014, 0.006, 0.001);
		box('windows', 0.028 - i * 0.004, y + 0.012, z, 0.003, 0.003, 0.004);
	}
	return parts;
}
