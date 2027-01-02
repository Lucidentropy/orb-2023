import type { ModelPart, ShipShape } from '$lib/types/orbitalVelocity';
import { design } from './catalogKit';
import { barrel, dice, drum, hose, near, nearBoth, steps } from './hullForms';
import { belly, clutter, lit, portholes, ribs, type Span } from './kitParts';
import { CARGO, levels, onSide } from './loads';
import { bales, rail, spread } from './magpie';
import { beltStretches, bins, conveyor, DUSTY, hazard, heap, lookout, roller } from './miningParts';
import { knuckle, robotArm } from './robotArm';
import { block, mast, MIRROR, slab, type ShipDesign } from './shipParts';
import { add, beam, solid, type Point } from './solidParts';
import { disc, truss } from './structures';

const TURN = Math.PI * 2;

/** Where the cutting wheels and the crusher turn. */
const WHEEL = { y: 0.79, z: -0.005, r: 0.165, x: [0.062, 0.168] as Span };
const PIT = { y: 0.17, r: 0.19 };

/** A spot on a wheel that stands along the ship, `share` of the way around from its front. */
const onWheel = (x: number, r: number, share: number): Point => [
	x,
	WHEEL.y + Math.cos(share * TURN) * r,
	WHEEL.z + Math.sin(share * TURN) * r
];

/** A bucket wheel: two spoked rims on a drum with toothed buckets between them. */
function bucketWheel(side: number): ModelPart[] {
	const [inner, outer] = WHEEL.x.map((x) => x * side);
	const { r } = WHEEL;
	const middle = (inner + outer) / 2;
	const buckets = 11;
	const ring = (x: number, size: number, count = 16): Point[] =>
		Array.from({ length: count }, (_, i) => onWheel(x, size, i / count));
	return [
		solid('plating', ring(inner, r * 0.34), ring(outer, r * 0.34)),
		solid('crates', ring(outer, r * 0.27), ring(outer + side * 0.01, r * 0.22)),
		solid('trim', ring(outer + side * 0.01, r * 0.14, 8), ring(outer + side * 0.018, r * 0.11, 8)),
		...[inner, outer].flatMap((x, edge) => [
			...Array.from({ length: 22 }, (_, i) => {
				const at = (size: number, n: number, dx: number) =>
					add(onWheel(x, r * size, n / 22), [dx, 0, 0]);
				return solid(
					i % 2 ? 'hull' : 'crates',
					[at(0.74, i, -0.005), at(0.9, i, -0.005), at(0.9, i + 1, -0.005), at(0.74, i + 1, -0.005)],
					[at(0.74, i, 0.005), at(0.9, i, 0.005), at(0.9, i + 1, 0.005), at(0.74, i + 1, 0.005)]
				);
			}),
			...Array.from({ length: 6 }, (_, i) =>
				beam('hull', onWheel(x, r * 0.3, i / 6), onWheel(x, r * 0.78, i / 6), 0.011, 0.008)
			),
			...Array.from({ length: 22 }, (_, i) =>
				block('trim', onWheel(x + (edge ? side : -side) * 0.005, r * 0.82, (i + 0.5) / 22), [0.004, 0.006, 0.006], near)
			)
		]),
		...Array.from({ length: buckets }, (_, i): ModelPart[] => {
			const t = i / buckets;
			const at = (x: number, size: number, turn: number) => onWheel(x, r * size, t + turn);
			const [a, b] = [inner + side * 0.004, outer - side * 0.004];
			return [
				solid(
					'plating',
					[at(a, 0.76, 0), at(b, 0.76, 0), at(b, 0.8, 0.055), at(a, 0.8, 0.055)],
					[at(a, 1.03, 0.012), at(b, 1.03, 0.012), at(b, 0.93, 0.055), at(a, 0.93, 0.055)]
				),
				solid(
					'crates',
					[at(a, 0.98, -0.004), at(b, 0.98, -0.004), at(b, 0.98, 0.012), at(a, 0.98, 0.012)],
					[at(a, 1.06, -0.008), at(b, 1.06, -0.008), at(b, 1.05, 0.01), at(a, 1.05, 0.01)]
				),
				...[0.1, 0.37, 0.63, 0.9].map((share) =>
					beam('trim', at(a + (b - a) * share, 1.02, -0.002), at(a + (b - a) * share, 1.15, -0.022), 0.008, 0.002)
				)
			];
		}).flat(),
		block('windows', onWheel(middle, r * 0.36, 0.25), [0.03, 0.01, 0.006], { ...near, light: 'steady' })
	];
}

/** The crusher's turning cone with its spiral of teeth. */
function cone(): ModelPart[] {
	const { y } = PIT;
	const at = (r: number, angle: number, z: number): Point => [Math.cos(angle) * r, y + Math.sin(angle) * r, z];
	return [
		...disc('plating', [0, y], 0.13, [-0.06, 0.0], { sides: 18, top: 0.74 }),
		...disc('hull', [0, y], 0.096, [0, 0.045], { sides: 18, top: 0.66 }),
		...disc('crates', [0, y], 0.062, [0.045, 0.062], { sides: 14, top: 0.8 }),
		...disc('trim', [0, y], 0.034, [0.062, 0.084], { sides: 8, top: 0.7 }),
		...Array.from({ length: 6 }, (_, arm) =>
			steps(5).map((t) => {
				const angle = (arm / 6) * TURN + t * 0.95;
				const r = 0.066 + t * 0.06;
				const z = 0.05 - t * 0.075;
				return beam('trim', at(r, angle, z), at(r + 0.014, angle + 0.16, z + 0.03), 0.013, 0.003);
			})
		).flat()
	];
}

/** The jaws around the cone, which go the other way. */
function jaws(): ModelPart[] {
	const count = 24;
	const at = (r: number, n: number, z: number): Point => {
		const angle = (n / count) * TURN;
		return [Math.cos(angle) * r, PIT.y + Math.sin(angle) * r, z];
	};
	return Array.from({ length: count }, (_, i): ModelPart[] => [
		solid(
			i % 4 ? 'plating' : 'crates',
			[at(0.168, i, -0.03), at(0.187, i, -0.03), at(0.187, i + 1, -0.03), at(0.168, i + 1, -0.03)],
			[at(0.174, i, 0.05), at(0.187, i, 0.05), at(0.187, i + 1, 0.05), at(0.174, i + 1, 0.05)]
		),
		beam('trim', at(0.178, i + 0.5, 0.034), at(0.143, i + 0.2, 0.012), 0.013, 0.003)
	]).flat();
}

/** A freighter's engine that was cut loose, on its side in a cradle. */
function engineWreck(x: number, y: number, z: number): ModelPart[] {
	const r = 0.052;
	const body = drum(
		[x, z + r],
		[
			[y + 0.12, r * 0.55],
			[y + 0.1, r * 0.9],
			[y + 0.02, r],
			[y - 0.06, r * 0.92],
			[y - 0.08, r * 0.6]
		]
	);
	const bell = drum(
		[x, z + r],
		[
			[y - 0.08, r * 0.55],
			[y - 0.1, r * 0.7],
			[y - 0.15, r * 1.08]
		]
	);
	const parts = [
		...body.body('hull'),
		...bell.body('nozzles', { front: 0 }),
		body.hoop('faction', [y + 0.04, y + 0.07], 0.003),
		...steps(4).map((t) => body.hoop('trim', [y - 0.05 + t * 0.12, y - 0.044 + t * 0.12], 0.004)),
		body.patch('nozzles', [y - 0.04, y + 0.03], [30, 75], 0.003),
		body.patch('plating', [y + 0.03, y + 0.09], [100, 140], 0.003)
	].map((part): ModelPart => ({ ...part, mirror: false }));
	return [
		...parts,
		...[-0.05, 0.06].map((at) => block('crates', [x, y + at, z + 0.012], [0.11, 0.016, 0.03], { bevel: 0.004 })),
		...[0, 1, 2].map((i) =>
			beam('nozzles', [x - 0.03 + i * 0.022, y + 0.11, z + r], [x - 0.05 + i * 0.05, y + 0.155, z + 0.03 + i * 0.03], 0.005, 0.002, near)
		)
	];
}

/** A slice of some hull with its frames showing and most of its skin gone. */
function frameWreck(x: number, y: number, z: number, seed: number): ModelPart[] {
	const random = dice(seed);
	const rings = spread(6, [y - 0.13, y + 0.12]).map((at, n): Point[] =>
		Array.from({ length: 8 }, (_, i) => {
			const angle = ((i + 0.5) / 8) * TURN;
			const size = 1 - Math.max(0, n - 3) * 0.13;
			return [x + Math.cos(angle) * 0.068 * size, at, z + 0.058 + Math.sin(angle) * 0.056 * size];
		})
	);
	return [
		...rings.flatMap((ring) => ring.map((corner, i) => beam('trim', corner, ring[(i + 1) % 8], 0.0042))),
		...rings.slice(1).flatMap((ring, n) =>
			ring.flatMap((corner, i): ModelPart[] => {
				const old = rings[n];
				const skin = [old[i], corner, ring[(i + 1) % 8], old[(i + 1) % 8]];
				const out = skin.map(([a, b, c]): Point => [x + (a - x) * 1.06, b, z + 0.058 + (c - z - 0.058) * 1.06]);
				return [
					beam('nozzles', old[i], corner, 0.0028, 0.0028, near),
					...(random() < 0.38 ? [solid(random() < 0.3 ? 'faction' : 'hull', skin, out)] : [])
				];
			})
		),
		block('nozzles', [x, y - 0.03, z + 0.05], [0.06, 0.13, 0.04], { bevel: 0.008 }),
		block('crates', [x + 0.01, y + 0.03, z + 0.075], [0.03, 0.05, 0.02], near)
	];
}

/** Ingots fresh from the furnace, stacked crosswise. */
function ingots([x, y, z]: Point, rows: number): ModelPart[] {
	return Array.from({ length: rows * 4 }, (_, i) => {
		const row = Math.floor(i / 4);
		const off = ((i % 4) - 1.5) * 0.014;
		return block(
			'crates',
			row % 2 ? [x + off, y, z + row * 0.009] : [x, y + off, z + row * 0.009],
			row % 2 ? [0.011, 0.054, 0.008] : [0.054, 0.011, 0.008],
			{ bevel: 0.002, closeUp: row < rows - 1 }
		);
	});
}

const base = design(
	'wolverine',
	'Wolverine',
	'hallam',
	4,
	'Clusters',
	'It eats what it kills and what it finds. Two bucket wheels go through rock, eight arms go through whatever used to fly, and it all drops down the same hole in the middle. The crew walk around the hole.',
	(k, e, _length, details) => {
		const { parts, hull, box, link, grille, battery, station, finish } = k;
		const { load, seed } = details;
		const full = levels(details, 8);

		// The boom: a heavy neck from the crusher out to the wheels, with a belt up its back.
		box('hull', 0, 0.56, -0.02, 0.1, 0.4, 0.13, 0.016);
		box('plating', 0, 0.55, -0.02, 0.17, 0.3, 0.075, 0.012);
		box('plating', 0, 0.79, -0.005, 0.094, 0.15, 0.12, 0.02);
		box('hull', 0, 0.85, -0.005, 0.07, 0.1, 0.075, 0.014);
		parts.push(
			...drum(
				[0, -0.01],
				[
					[1, 0.007],
					[0.965, 0.016],
					[0.96, 0.023],
					[0.93, 0.029],
					[0.925, 0.036],
					[0.88, 0.04]
				]
			).body('plating'),
			...Array.from({ length: 12 }, (_, n) => {
				const [angle, y] = [(n / 4 + Math.floor(n / 4) * 0.09) * TURN, 0.915 + Math.floor(n / 4) * 0.032];
				const r = 0.034 - Math.floor(n / 4) * 0.008;
				const at = (size: number, ahead: number): Point => [
					Math.cos(angle) * size,
					y + ahead,
					-0.01 + Math.sin(angle) * size
				];
				return beam('trim', at(r, 0), at(r + 0.014, 0.022), 0.007, 0.002);
			}),
			...steps(7).flatMap((t) => [
				beam('trim', [0.094, 0.42 + t * 0.26, -0.056], [0.094, 0.45 + t * 0.26, 0.016], 0.0055, 0.0055, MIRROR)
			]),
			...[
				[-0.06, 0.06],
				[0.026, 0.06]
			].map(([z]) => beam('crates', [0.094, 0.4, z], [0.094, 0.7, z], 0.008, 0.008, MIRROR)),
			...onSide([block('crates', [0.05, 0.79, 0.062], [0.02, 0.11, 0.02], { bevel: 0.004 })], 1),
			...onSide([block('crates', [0.05, 0.79, 0.062], [0.02, 0.11, 0.02], { bevel: 0.004 })], -1)
		);
		hazard(k, 0.072, [0.46, 0.68], 0.022, 0.022, 9);
		for (const y of [0.46, 0.53, 0.6]) parts.push(lit(0.087, y, -0.02, 0.005, 0.022, 0.011));
		parts.push(
			...[1, -1].flatMap((side) =>
				onSide(
					[
						beam('plating', [0.06, 0.46, 0.06], [0.185, 0.72, 0.055], 0.011, 0.011),
						beam('trim', [0.1, 0.545, 0.058], [0.185, 0.72, 0.055], 0.0065, 0.0065),
						beam('plating', [0.185, 0.72, 0.055], [0.185, WHEEL.y, WHEEL.z], 0.016, 0.022),
						...knuckle([0.186, WHEEL.y, WHEEL.z], 0.006, 0.03, 'hull'),
						hose('nozzles', [[0.07, 0.42, 0.055], [0.12, 0.52, 0.085], [0.17, 0.64, 0.07], [0.188, 0.74, 0.03]], 0.0045, {}),
						hose('faction', [[0.06, 0.42, 0.055], [0.11, 0.53, 0.092], [0.175, 0.66, 0.072], [0.19, 0.75, 0.02]], 0.003, near)
					],
					side
				)
			)
		);
		box('nozzles', 0, 0.58, 0.05, 0.066, 0.42, 0.016);
		box('trim', 0.038, 0.58, 0.058, 0.007, 0.43, 0.02);
		ribs(k, 'trim', 0, [0.38, 0.78], 0.059, 0.066, 0.005, 20, 0.007);
		ribs(k, 'crates', 0.042, [0.38, 0.78], 0.05, 0.006, 0.026, 11, 0.01);
		if (load > 0) parts.push(...heap(53, [-0.028, 0.028], [0.38, 0.77], 0.066, 0.003, 0.013, 16 + load * 5));
		for (const y of [0.5, 0.66])
			parts.push(
				beam('plating', [0.045, y, 0.05], [0.045, y, 0.096], 0.006, 0.006, MIRROR),
				block('hull', [0, y, 0.098], [0.1, 0.022, 0.012], { bevel: 0.003 }),
				block('windows', [0, y + 0.012, 0.096], [0.06, 0.003, 0.006], { light: 'steady', ...near })
			);

		// Shoulders: an armored ring around the crusher, with a working deck ahead of it on both sides.
		box('plating', 0, 0.17, -0.1, 0.84, 0.44, 0.07, 0.03);
		parts.push(
			slab(
				'hull',
				[
					[-0.06, -0.12],
					[0.5, -0.12],
					[0.6, -0.07],
					[0.6, 0.0],
					[0.53, 0.045],
					[-0.06, 0.045]
				],
				0.45,
				0.09,
				MIRROR
			),
			slab(
				'otherCrates',
				[
					[-0.03, -0.045],
					[0.52, -0.045],
					[0.56, -0.02],
					[0.53, 0.012],
					[-0.03, 0.012]
				],
				0.5,
				0.014,
				MIRROR
			),
			slab(
				'plating',
				[
					[0.49, -0.1],
					[0.6, -0.1],
					[0.68, -0.05],
					[0.68, -0.01],
					[0.58, 0.03],
					[0.49, 0.03]
				],
				0.45,
				0.055,
				MIRROR
			)
		);
		box('plating', 0.45, 0.23, 0.052, 0.1, 0.56, 0.016, 0.004);
		box('crates', 0.45, 0.665, -0.03, 0.06, 0.016, 0.05, 0.004);
		for (const [y, l] of [
			[0.07, 0.19],
			[0.28, 0.2],
			[0.455, 0.12]
		])
			box('otherCrates', 0.482, y, 0.0605, 0.025, l, 0.004, 0.001);

		// Plant in the corners behind the crusher.
		box('hull', 0.34, 0.33, -0.035, 0.12, 0.07, 0.075, 0.01);
		grille(0.34, 0.33, 0.004, 0.09, 0.05);
		box('hull', 0.345, 0.085, -0.01, 0.11, 0.1, 0.12, 0.012);
		grille(0.37, 0.09, 0.052, 0.05, 0.07);
		parts.push(
			...[0.062, 0.085, 0.108].map((y) =>
				hose('trim', [[0.33, y, 0.05], [0.29, y + 0.01, 0.075], [0.255, y + 0.015, 0.045]], 0.006)
			)
		);
		ribs(k, 'plating', 0.499, [-0.02, 0.52], -0.08, 0.012, 0.055, 17, 0.011);
		ribs(k, 'nozzles', 0.506, [-0.01, 0.52], -0.017, 0.005, 0.058, 5, 0.005);
		for (const [y, l] of [
			[0.03, 0.03],
			[0.15, 0.05],
			[0.3, 0.036],
			[0.43, 0.05]
		]) {
			box('plating', 0.497, y, 0.03, 0.008, l, 0.022, 0.002);
			box('crates', 0.502, y - l * 0.3, 0.03, 0.003, 0.005, 0.014, 0, true);
		}
		for (const y of [0.09, 0.23, 0.37]) box('windows', 0.497, y, 0.03, 0.004, 0.022, 0.006);
		portholes(k, 0.501, [0.01, 0.48], -0.055, 26, 0.009);
		hazard(k, 0.45, [0.5, 0.6], 0.044, 0.05, 5);

		box('plating', 0.27, 0.46, -0.085, 0.3, 0.2, 0.035, 0.008);
		box('nozzles', 0.265, 0.46, -0.066, 0.24, 0.17, 0.006);
		for (const x of [0.19, 0.27, 0.35]) box('trim', x, 0.46, -0.061, 0.008, 0.17, 0.006);
		ribs(k, 'hull', 0.265, [0.385, 0.54], -0.061, 0.24, 0.005, 9, 0.005, true);
		hazard(k, 0.265, [0.55, 0.566], -0.07, 0.25, 1);
		parts.push(...rail(spread(9, [0.19, 0.38]).map((x): Point => [x, 0.562, -0.066]), 0.016));
		box('hull', 0.265, 0.363, -0.03, 0.27, 0.02, 0.09, 0.005);
		for (const x of [0.19, 0.24, 0.29, 0.34]) parts.push(lit(x, 0.374, -0.015, 0.024, 0.004, 0.011));
		clutter(k, 23, [0.15, 0.39], [0.39, 0.54], -0.063, 0.011, 12);
		for (const y of [0.4, 0.5])
			parts.push(beam('trim', [0.4, y, -0.02], [0.35, y, -0.075], 0.009, 0.007, MIRROR));

		// The crusher, a pit that glows from underneath.
		const { y: middle, r: wide } = PIT;
		parts.push(
			...disc('nozzles', [0, middle], wide, [-0.07, -0.062], { sides: 24 }),
			...disc('windows', [0, middle], 0.16, [-0.062, -0.058], { sides: 24, inner: 0.84, light: 'steady' }),
			...disc('hull', [0, middle], 0.262, [-0.07, 0.052], { sides: 24, inner: 0.755 }),
			...disc('plating', [0, middle], 0.25, [0.052, 0.062], { sides: 24, inner: 0.77 }),
			...disc('crates', [0, middle], 0.208, [0.062, 0.071], { sides: 24, inner: 0.95 }),
			...Array.from({ length: 24 }, (_, i): ModelPart[] => {
				const angle = ((i + 0.5) / 24) * TURN;
				const at = (r: number, z: number): Point => [Math.cos(angle) * r, middle + Math.sin(angle) * r, z];
				return [
					beam(i % 2 ? 'plating' : 'trim', at(0.266, -0.06), at(0.266, 0.045), 0.009, 0.009),
					block('trim', at(0.232, 0.064), [0.007, 0.007, 0.005], near),
					...(i % 3 ? [] : [block('windows', at(0.221, 0.065), [0.009, 0.009, 0.005], { light: 'steady' as const })])
				];
			}).flat()
		);
		const around = (r: number, z: number) =>
			Array.from({ length: 33 }, (_, i): Point => {
				const angle = (i / 32) * TURN;
				return [Math.cos(angle) * r, middle + Math.sin(angle) * r, z];
			});
		const ringRail = around(0.246, 0.062);
		parts.push(
			...ringRail.flatMap((point, i) => {
				const top = add(point, [0, 0, 0.014]);
				return [
					beam('trim', point, top, 0.0016, 0.0016, near),
					...(i ? [beam('trim', add(ringRail[i - 1], [0, 0, 0.014]), top, 0.0016, 0.0016, near)] : [])
				];
			})
		);
		if (load > 0)
			for (const side of [-1, 1])
				parts.push(
					...heap(37 + side, side > 0 ? [0.1, 0.16] : [-0.16, -0.1], [middle - 0.09, middle + 0.09], -0.04, 0.005, 0.019, 8 + load)
				);

		// Six arms on the shoulders and two cutters beside the boom.
		const arms = [
			robotArm([0.45, 0.53, 0.05], [0.42, 0.4, 0.2], [0.35, 0.6, 0.26], [0.32, 0.68, 0.21], 0.019, {
				drop: [0.27, 0.46, 0.01],
				ready: [0.33, 0.96, 0.17]
			}),
			robotArm([0.45, 0.53, 0.05], [0.47, 0.37, 0.19], [0.4, 0.57, 0.28], [0.35, 0.64, 0.24], 0.019, {
				drop: [0.27, 0.46, 0.01],
				ready: [0.3, 0.98, 0.19],
				side: -1
			}),
			robotArm([0.45, 0.38, 0.05], [0.41, 0.3, 0.18], [0.32, 0.4, 0.12], [0.29, 0.43, 0.07], 0.016, {
				drop: [0.06, 0.24, 0.1],
				ready: [0.45, 0.66, 0.24]
			}),
			robotArm([0.45, 0.35, 0.05], [0.38, 0.28, 0.19], [0.31, 0.41, 0.15], [0.27, 0.45, 0.09], 0.016, {
				drop: [0.06, 0.24, 0.1],
				ready: [0.47, 0.64, 0.22],
				side: -1
			}),
			robotArm([0.45, 0.2, 0.05], [0.36, 0.24, 0.19], [0.24, 0.2, 0.15], [0.2, 0.18, 0.09], 0.016, {
				drop: [0.05, 0.14, 0.11],
				ready: [0.5, 0.42, 0.24]
			}),
			robotArm([0.45, 0.17, 0.05], [0.38, 0.1, 0.2], [0.26, 0.15, 0.17], [0.21, 0.17, 0.1], 0.016, {
				drop: [0.05, 0.14, 0.11],
				ready: [0.5, 0.4, 0.26],
				side: -1
			}),
			...[1, -1].map((side) =>
				robotArm([0.19, 0.4, 0.012], [0.22, 0.34, 0.15], [0.245, 0.48, 0.17], [0.25, 0.535, 0.13], 0.0145, {
					ready: [0.28, 0.6, 0.19],
					side,
					paint: 'faction',
					torch: true
				})
			)
		];
		box('hull', 0.19, 0.4, -0.03, 0.06, 0.06, 0.085, 0.008);
		if (load > 0) parts.push(...engineWreck(0.28, 0.47, -0.058));
		if (load > 1) parts.push(...frameWreck(-0.28, 0.465, -0.058, 5 + seed));

		parts.push(...rail(spread(15, [0.0, 0.5]).map((y): Point => [0.494, y, 0.06]), 0.014));
		for (const [y, l, paint] of [
			[0.29, 0.03, 'crates'],
			[0.445, 0.04, 'hull'],
			[0.1, 0.036, 'plating'],
			[0.03, 0.024, 'crates']
		] as const)
			parts.push(
				block(paint, [0.475, y, 0.067], [0.02, l, 0.016], { ...nearBoth, bevel: 0.002 }),
				block('trim', [0.475, y, 0.076], [0.014, l * 0.7, 0.002], nearBoth)
			);
		for (const [a, b] of [
			[0.22, 0.34],
			[0.4, 0.51],
			[0.05, 0.17]
		])
			for (const [x, paint] of [
				[0.412, 'faction'],
				[0.419, 'nozzles']
			] as const)
				parts.push(hose(paint, [[x, a, 0.062], [x - 0.006, (a + b) / 2, 0.066], [x + 0.004, b, 0.063]], 0.0022));

		// Ore on one side, pressed scrap on the other, and the belt from the crusher between them.
		const back = -0.56;
		hull(
			[
				[-0.06, 0.4, 0.055, -0.08],
				[back, 0.38, 0.055, -0.08]
			],
			0,
			'plating',
			14
		);
		box('hull', 0.4, -0.32, -0.07, 0.03, 0.5, 0.05, 0.006);
		const long = (-0.1 - back) / 4;
		for (let i = 0; i < 4; i++) {
			const y = -0.1 - long * (i + 0.5);
			const ys: Span = [y - long * 0.45, y + long * 0.45];
			bins(k, 31 + i * 2 + seed, [0.085, 0.225], ys, [-0.04, 0.062], 0.008, 0.02, [full[i], 0]);
			bins(k, 32 + i * 2 + seed, [0.238, 0.392], ys, [-0.04, 0.045], 0.008, 0.02, [full[i + 4], 0]);
			for (const [n, [inner, outer, top]] of [
				[0.096, 0.215, 0.074],
				[0.249, 0.381, 0.058]
			].entries())
				parts.push(
					...onSide(
						bales(seed * 13 + i * 5 + n + 3, [inner, outer], [ys[0] + 0.01, ys[1] - 0.01], [-0.022, top], full[(i * 3 + n * 4 + 2) % 8]),
						-1
					)
				);
		}
		const span: Span = [back, -0.08];
		conveyor(k, 21, span, 0.082, 0.046, 0.015, false);
		const belt: ShipShape['belt'] = {
			stretches: beltStretches(21, span, 0.082, 0.046, 0.016, 18, load > 0),
			span,
			z: 0.082,
			speed: 0.07
		};
		parts.push(...rail(spread(22, [back + 0.01, -0.1]).map((y): Point => [0.066, y, 0.07]), 0.014));
		portholes(k, 0.418, [back + 0.01, -0.1], -0.07, 30, 0.009);
		truss(k, 0.445, [back - 0.02, -0.08], -0.04, [0.015, 0.02], 17, 0.005);
		for (let i = 0; i < 5; i++) {
			const y = -0.125 - i * 0.098;
			box('otherCrates', 0.452, y, -0.011, 0.044, 0.09, 0.008, 0.002);
			box('plating', 0.452, y - 0.049, -0.011, 0.036, 0.006, 0.012);
		}
		for (const y of [-0.5, -0.36, -0.22, -0.12]) link([0.39, y, -0.04], [0.45, y, -0.04], 0.009);

		// The bridge, off center, looks down into the crusher.
		box('plating', 0, -0.085, 0.05, 0.5, 0.05, 0.07, 0.01);
		parts.push(
			block('plating', [0.34, -0.03, 0.09], [0.12, 0.13, 0.09], { bevel: 0.01 }),
			...lookout([0.34, -0.025, 0.13], [0.1, 0.1, 0.105], 3, 0.013, 5),
			mast([0.31, -0.06, 0.24], 0.1),
			mast([0.365, -0.065, 0.24], 0.055),
			block('crates', [0.34, -0.062, 0.244], [0.11, 0.012, 0.008]),
			block('hull', [0.35, -0.02, 0.244], [0.05, 0.035, 0.012], { bevel: 0.003 }),
			block('trim', [0.318, -0.02, 0.246], [0.016, 0.016, 0.014], { round: true, ...near }),
			...rail(spread(8, [-0.08, 0.025]).map((y): Point => [0.398, y, 0.135]), 0.012).map((part): ModelPart => ({ ...part, mirror: false })),
			block('windows', [0.34, 0.036, 0.095], [0.05, 0.004, 0.012], { light: 'steady' }),
			block('hull', [-0.33, -0.03, 0.085], [0.14, 0.11, 0.07], { bevel: 0.01 }),
			block('crates', [-0.385, -0.03, 0.14], [0.012, 0.085, 0.06], { bevel: 0.003 }),
			block('crates', [-0.285, -0.03, 0.14], [0.012, 0.085, 0.06], { bevel: 0.003 }),
			hose('trim', [[-0.33, 0.0, 0.15], [-0.28, 0.08, 0.12], [-0.2, 0.13, 0.16], [-0.14, 0.17, 0.09]], 0.003, near)
		);

		// The furnace: it melts down what the crusher lets through.
		box('hull', 0, -0.75, -0.02, 0.66, 0.36, 0.19, 0.024);
		box('plating', 0, -0.592, 0.05, 0.6, 0.045, 0.1, 0.01);
		box('plating', 0, -0.93, -0.02, 0.6, 0.05, 0.16, 0.016);
		box('plating', 0.38, -0.76, -0.045, 0.14, 0.3, 0.14, 0.02);
		box('otherCrates', 0.452, -0.76, -0.03, 0.008, 0.26, 0.05, 0.002);
		for (const y of [-0.66, -0.76, -0.86]) box('otherCrates', 0.43, y, 0.026, 0.036, 0.085, 0.006, 0.002);
		box('hull', 0.362, -0.86, 0.033, 0.06, 0.07, 0.02, 0.005);
		grille(0.362, -0.86, 0.045, 0.045, 0.05);
		box('hull', 0.27, -0.895, 0.082, 0.08, 0.06, 0.024, 0.006);
		grille(0.27, -0.895, 0.096, 0.06, 0.04);
		for (const x of [0.09, 0.115, 0.14])
			parts.push(hose('trim', [[x, -0.6, 0.08], [x, -0.63, 0.1], [x + 0.03, -0.64, 0.086], [0.2, -0.655, 0.1]], 0.0045, {}));
		for (const [x, y] of [
			[0.18, -0.885],
			[0.05, -0.845]
		])
			parts.push(
				...[-1, 1].flatMap((side) =>
					[
						...disc('hull', [0, 0], 0.03, [0.074, 0.086], { sides: 14 }),
						...disc('nozzles', [0, 0], 0.025, [0.086, 0.088], { sides: 14 }),
						...disc('trim', [0, 0], 0.008, [0.088, 0.092], { sides: 8 })
					].map((part) =>
						'plan' in part ? { ...part, plan: part.plan.map(([a, b]): Span => [a + x * side, b + y]) } : part
					)
				),
				...Array.from({ length: 5 }, (_, i) => {
					const angle = (i / 5) * TURN;
					return beam('plating', [x, y, 0.0895], [x + Math.cos(angle) * 0.024, y + Math.sin(angle) * 0.024, 0.0895], 0.004, 0.006, MIRROR, 0.3);
				})
			);
		ribs(k, 'nozzles', 0.455, [-0.88, -0.64], -0.03, 0.006, 0.05, 6, 0.007, true);
		portholes(k, 0.332, [-0.91, -0.6], 0.04, 20, 0.009);
		box('faction', 0, -0.622, 0.1, 0.5, 0.012, 0.01);
		const kiln = drum(
			[0, 0.102],
			[
				[-0.63, 0.05],
				[-0.64, 0.072],
				[-0.8, 0.072],
				[-0.81, 0.05]
			]
		);
		parts.push(
			...kiln.body('plating'),
			...steps(4).map((t) => kiln.hoop('crates', [-0.655 - t * 0.14, -0.645 - t * 0.14], 0.006)),
			...steps(3).map((t) => ({
				...kiln.hoop('windows', [-0.682 - t * 0.105, -0.67 - t * 0.105], 0.002),
				light: 'steady' as const
			})),
			block('nozzles', [0, -0.622, 0.125], [0.07, 0.03, 0.04], { bevel: 0.006 }),
			block('windows', [0, -0.606, 0.122], [0.05, 0.004, 0.022], { light: 'steady' }),
			...[-0.67, -0.73, -0.79].flatMap((y, i): ModelPart[] => {
				const x = -0.2;
				const top = 0.21 - i * 0.012;
				return [
					block('plating', [x, y, 0.09], [0.062, 0.05, 0.05], { bevel: 0.006 }),
					beam('trim', [x, y, 0.09], [x, y, top], 0.021, 0.018),
					beam('crates', [x, y, top - 0.03], [x, y, top - 0.018], 0.0215, 0.0215),
					beam('windows', [x, y, top - 0.002], [x, y, top + 0.001], 0.013, 0.013, { light: 'steady' }),
					hose('nozzles', [[x + 0.02, y, 0.15], [x + 0.06, y, 0.17], [-0.085, y, 0.15], [-0.05, y, 0.13]], 0.008, {})
				];
			}),
			...[
				[0.13, -0.68],
				[0.13, -0.77]
			].flatMap(([x, y], i) => (full[i * 3] ? ingots([x, y, 0.082], 2 + Math.round(full[i * 3] * 5)) : [])),
			...[-0.665, -0.755].map((y) => block('trim', [0.245, y, 0.1], [0.07, 0.07, 0.06], { round: true })),
			...[-0.665, -0.755].map((y) => block('crates', [0.245, y, 0.1], [0.073, 0.012, 0.063], { round: true })),
			beam('crates', [0.3, -0.84, 0.08], [0.3, -0.84, 0.17], 0.016, 0.014),
			beam('crates', [0.3, -0.84, 0.17], [0.1, -0.72, 0.19], 0.012, 0.007),
			beam('trim', [0.1, -0.72, 0.19], [0.1, -0.72, 0.15], 0.002),
			block('nozzles', [0.1, -0.72, 0.145], [0.026, 0.026, 0.01], { bevel: 0.002 }),
			...rail(spread(13, [-0.92, -0.61]).map((y): Point => [0.322, y, 0.075]), 0.014)
		);
		clutter(k, 77, [0.03, 0.3], [-0.91, -0.83], 0.076, 0.012, 12);
		clutter(k, 78, [0.34, 0.43], [-0.88, -0.65], 0.026, 0.013, 12);

		parts.push(
			beam('crates', [0.08, -0.93, 0.05], [0, -0.995, 0.08], 0.012, 0.009, MIRROR),
			...knuckle([0, -0.99, 0.08], 0.02, 0.016),
			beam('trim', [0, -0.99, 0.08], [0, -1, 0.03], 0.008, 0.011)
		);
		parts.push(
			...[0.222, 0.282].map((x) => block('crates', [x, -0.96, -0.02], [0.012, 0.016, 0.15], { ...MIRROR, bevel: 0.003 })),
			block('crates', [0.03, -0.96, -0.02], [0.01, 0.016, 0.15], { ...MIRROR, bevel: 0.003 }),
			...[0.05, -0.02, -0.09].map((z) => block('otherCrates', [0.126, -0.958, z], [0.19, 0.01, 0.007], { ...MIRROR, bevel: 0.002 })),
			block('nozzles', [0.252, -0.956, -0.02], [0.042, 0.006, 0.12], MIRROR),
			...spread(9, [-0.07, 0.03]).map((z) => block('plating', [0.252, -0.961, z], [0.042, 0.008, 0.005], MIRROR)),
			...[0.045, -0.085].map((z) => block('windows', [0.252, -0.961, z], [0.026, 0.006, 0.006], { ...MIRROR, light: 'steady' })),
			block('nozzles', [0, -0.956, -0.045], [0.038, 0.006, 0.06]),
			...spread(5, [-0.068, -0.022]).map((z) => block('trim', [0, -0.961, z], [0.038, 0.006, 0.004])),
			hose('trim', [[0.24, -0.93, 0.07], [0.24, -0.972, 0.05], [0.31, -0.972, 0.03], [0.335, -0.92, 0.01]], 0.0055, MIRROR),
			hose('faction', [[0.265, -0.93, 0.07], [0.265, -0.97, 0.056], [0.32, -0.97, 0.045], [0.34, -0.92, 0.03]], 0.0045, MIRROR)
		);
		for (const [i, aft] of [-0.9, -0.48, -0.06].entries())
			belly(k, [aft, aft + 0.38], 0.25, -0.13, 0.04, 101 + i);

		// Cutting lasers under the shoulders, aimed past the wheels.
		parts.push(
			...barrel([0.395, 0.56, -0.03], 0.26, 0.04),
			...[0.6, 0.66].map((y) => block('crates', [0.42, y, -0.03], [0.05, 0.014, 0.05], { ...MIRROR, bevel: 0.004 }))
		);
		battery(0.395, 0.83, -0.03, 0.013);
		battery(0.24, 0.57, -0.088, 0.01);

		const beacons: Point[] = [
			[0.45, 0.58, 0.07],
			[-0.45, 0.58, 0.07],
			[0.3, -0.91, 0.1],
			[-0.3, -0.91, 0.1],
			[0.0, 0.7, 0.08]
		];
		for (const at of beacons)
			parts.push(
				block('nozzles', add(at, [0, 0, -0.008]), [0.018, 0.018, 0.008]),
				block('crates', at, [0.012, 0.012, 0.014], { bevel: 0.003 })
			);

		station(0.45, 0.455, 0.08, 0.021);
		station(0.45, 0.27, 0.08, 0.021);
		station(0.38, -0.72, 0.05, 0.022);

		return {
			...finish(
				e,
				[
					[0.12, -0.95, -0.02, 0.068],
					[0.38, -0.92, -0.045, 0.048]
				],
				[
					[0.45, 0.68, -0.03, 0.01],
					[0.495, 0.1, -0.03, 0.009, true],
					[0.45, -0.68, -0.05, 0.009, true]
				],
				[0.47, 0.62, 0.03]
			),
			arms,
			rolling: [
				...[1, -1].map((side) => ({
					parts: bucketWheel(side),
					at: [WHEEL.y, WHEEL.z] as [number, number],
					speed: -1.5
				})),
				{ parts: roller([-0.085, 0.085], 0.2, 0.022, 13), at: [-0.085, 0.085], speed: 3 },
				{ parts: knuckle([-0.335, -0.03, 0.14], 0.042, 0.03, 'nozzles'), at: [-0.03, 0.14], speed: 1.4 }
			],
			turning: [
				{ parts: cone(), at: [0, middle], speed: 1.1, geared: true },
				{ parts: jaws(), at: [0, middle], speed: -0.45, geared: true }
			],
			belt,
			beacons,
			sparks: [[0, -0.6, 0.12]],
			bellyShade: true,
			panels: 3
		};
	},
	CARGO
);

export const WOLVERINE: ShipDesign = {
	...base,
	model: {
		...base.model,
		colors: {
			...base.model.colors,
			...DUSTY,
			hull: [0.2, 0.165, 0.125],
			crates: [0.55, 0.27, 0.03],
			otherCrates: [0.74, 0.6, 0.38]
		}
	}
};
