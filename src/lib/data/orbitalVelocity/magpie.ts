import type { ModelPart, ShipShape } from '$lib/types/orbitalVelocity';
import { design } from './catalogKit';
import { barrel, dice, hose, near, nearBoth } from './hullForms';
import { belly, clutter, lit, portholes, ribs } from './kitParts';
import { CARGO, levels, onSide } from './loads';
import { beltStretches, bins, conveyor, DUSTY, hazard, lookout, roller } from './miningParts';
import { knuckle, robotArm } from './robotArm';
import { block, mast, MIRROR, slab, type ShipDesign } from './shipParts';
import { add, beam, solid, type Paint, type Point } from './solidParts';
import { truss } from './structures';

const TURN = Math.PI * 2;

/** A handrail along the edge of a deck. */
export function rail(points: Point[], high: number): ModelPart[] {
	const top = points.map(([x, y, z]): Point => [x, y, z + high]);
	return points.flatMap((point, i) => [
		beam('trim', point, top[i], 0.0022, 0.0022, nearBoth),
		...(i ? [beam('trim', top[i - 1], top[i], 0.0022, 0.0022, nearBoth)] : [])
	]);
}

export const spread = (count: number, [from, to]: [number, number]) =>
	Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1));

const ladder = (x: number, y: number, [low, high]: [number, number], rungs: number): ModelPart[] => [
	...[-0.011, 0.011].map((side) =>
		beam('trim', [x, y + side, low], [x, y + side, high], 0.0022, 0.0022, nearBoth)
	),
	...spread(rungs, [low, high]).map((z) =>
		beam('trim', [x, y - 0.011, z], [x, y + 0.011, z], 0.0018, 0.0018, nearBoth)
	)
];

/** Floodlights on a post, turned to the bay. */
const flood = ([x, y, z]: Point, high: number): ModelPart[] => [
	beam('trim', [x, y, z], [x, y, z + high], 0.005, 0.0035, nearBoth),
	block('nozzles', [x - 0.004, y, z + high], [0.016, 0.044, 0.02], nearBoth),
	...[-0.011, 0.011].map((side) =>
		block('windows', [x - 0.013, y + side, z + high], [0.003, 0.016, 0.014], {
			...nearBoth,
			light: 'steady'
		})
	)
];

const SCRAP: Paint[] = ['trim', 'hull', 'plating', 'otherCrates', 'trim', 'faction'];

/** Pressed blocks of scrap stacked in a bin, with bits sticking out of them. */
export function bales(
	seed: number,
	[inner, outer]: [number, number],
	[aft, fore]: [number, number],
	[floor, top]: [number, number],
	full: number
): ModelPart[] {
	const random = dice(seed);
	const [across, along, layers] = [4, 3, 3];
	const [w, l, h] = [(outer - inner) / across, (fore - aft) / along, (top - floor) / (layers - 0.6)];
	const count = Math.round(across * along * layers * full);
	return Array.from({ length: count }, (_, i): ModelPart[] => {
		const [column, row, layer] = [
			i % across,
			Math.floor(i / across) % along,
			Math.floor(i / (across * along))
		];
		const at: Point = [
			inner + (column + 0.5) * w + (random() - 0.5) * w * 0.12,
			aft + (row + 0.5) * l + (random() - 0.5) * l * 0.12,
			floor + (layer + 0.5) * h
		];
		const paint = SCRAP[Math.floor(random() ** 1.5 * SCRAP.length)];
		const size: Point = [w * (0.82 + random() * 0.1), l * (0.82 + random() * 0.1), h * 0.9];
		const strap = random() < 0.5;
		const out: Point = [(random() - 0.5) * w, (random() - 0.5) * l, h * (0.6 + random() * 0.5)];
		return [
			block(paint, at, size, { bevel: Math.min(...size) * 0.14, surface: 'rough' }),
			block('nozzles', at, strap ? [size[0] * 1.03, l * 0.08, h * 0.93] : [w * 0.08, size[1] * 1.03, h * 0.93], near),
			beam(SCRAP[Math.floor(random() * SCRAP.length)], at, add(at, out), h * 0.09, h * 0.05, near)
		];
	}).flat();
}

/** The bow of some freighter with its skin half off, held up in the bay. */
function carcass(y: number, z: number, whole: boolean): ModelPart[] {
	const ring = (at: number, wide: number, high: number): Point[] =>
		Array.from({ length: 8 }, (_, i) => {
			const angle = ((i + 0.5) / 8) * TURN;
			return [Math.cos(angle) * wide, at, z + Math.sin(angle) * high];
		});
	const frames = [-0.13, -0.065, 0, 0.065, 0.13].map((at, i) =>
		ring(y + at, 0.135 - Math.max(0, i - 2) * 0.02, 0.085 - Math.max(0, i - 2) * 0.012)
	);
	return [
		...frames.flatMap((frame) =>
			frame.map((corner, i) => beam('trim', corner, frame[(i + 1) % 8], 0.0085, 0.0085, {}))
		),
		...frames.slice(1).flatMap((frame, i) =>
			frame.flatMap((corner, side) => [
				beam('nozzles', frames[i][side], corner, 0.005, 0.005, near),
				...((whole ? (side * 3 + i) % 4 !== 0 : (side * 3 + i) % 5 === 0)
					? [
							solid(
								(side + i) % 3 ? 'faction' : 'hull',
								[frames[i][side], corner, frame[(side + 1) % 8], frames[i][(side + 1) % 8]],
								[frames[i][side], corner, frame[(side + 1) % 8], frames[i][(side + 1) % 8]].map(
									([x, y, up]): Point => [x * 1.04, y, z + (up - z) * 1.06]
								)
							)
						]
					: [])
			])
		),
		block('nozzles', [0, y - 0.02, z], [0.12, 0.2, 0.06], { bevel: 0.015 }),
		block('crates', [0.02, y + 0.03, z + 0.035], [0.05, 0.08, 0.03], near)
	];
}

const base = design(
	'magpie',
	'Vulture',
	'hallam',
	3,
	'Clusters',
	'It takes ships apart the way a factory puts them together, and in about the same time. Whatever’s left of one goes through the rollers and comes out as a neat little block.',
	(k, e, _length, details) => {
		const { parts, box, link, grille, station, finish } = k;
		const { load, seed } = details;

		// The bay: a deck between two heavy side beams, open to the bow and the sky.
		for (const [x, z, w, h] of [
			[0.4, 0.0, 0.09, 0.15],
			[0.4, 0.09, 0.12, 0.03]
		])
			box(z ? 'plating' : 'hull', x, 0.56, z, w, 0.78, h, 0.012);
		parts.push(
			slab(
				'hull',
				[
					[0.95, -0.075],
					[1, -0.03],
					[1, 0.04],
					[0.95, 0.075]
				],
				0.4,
				0.085,
				MIRROR
			)
		);
		box('crates', 0.447, 0.56, 0.02, 0.008, 0.7, 0.045);
		ribs(k, 'plating', 0.45, [0.22, 0.9], -0.01, 0.018, 0.13, 9, 0.016);
		hazard(k, 0.4, [0.8, 0.97], 0.106, 0.05, 5);
		box('plating', 0, 0.5, -0.14, 0.76, 0.66, 0.04, 0.01);
		box('nozzles', 0, 0.52, -0.117, 0.6, 0.6, 0.012);
		for (const x of [0.1, 0.24]) box('trim', x, 0.52, -0.107, 0.016, 0.62, 0.012);
		ribs(k, 'hull', 0, [0.22, 0.82], -0.106, 0.62, 0.01, 10, 0.012, true);
		for (const y of [0.26, 0.5, 0.74])
			parts.push(beam('trim', [0.37, y, -0.05], [0.3, y, -0.13], 0.016, 0.012, MIRROR));
		for (const y of [0.32, 0.44, 0.56, 0.68, 0.8]) parts.push(lit(0.352, y, 0.03, 0.006, 0.05, 0.02));

		// The arms, two pairs reaching in and a longer one on each side of the mouth reaching out.
		const inside = 0.03 + (seed % 3) * 0.012;
		const arms = [
			robotArm([0.4, 0.86, 0.1], [0.42, 0.59, 0.33], [0.36, 0.93, 0.44], [0.32, 1.02, 0.37], 0.031, {
				drop: [0.13, 0.5, 0.06],
				ready: [0.27, 1.22, 0.31]
			}),
			robotArm([0.4, 0.86, 0.1], [0.42, 0.6, 0.35], [0.37, 0.95, 0.43], [0.34, 1.04, 0.36], 0.031, {
				drop: [0.1, 0.42, 0.06],
				ready: [0.3, 1.24, 0.28],
				side: -1
			}),
			robotArm([0.4, 0.4, 0.1], [0.31, 0.47, 0.33], [0.17, 0.54, 0.17], [0.1, 0.55, 0.08], 0.026, {
				drop: [0.15, 0.2, 0.1]
			}),
			robotArm([0.4, 0.34, 0.1], [0.34, 0.3, 0.32], [0.2, 0.36 + inside, 0.24], [0.12, 0.43, 0.12], 0.026, {
				drop: [0.12, 0.19, 0.1],
				side: -1
			}),
			robotArm([0.4, 0.62, 0.1], [0.35, 0.56, 0.35], [0.2, 0.62, 0.23], [0.11, 0.62, 0.11], 0.026, {
				drop: [0.2, 0.36, 0.04]
			}),
			robotArm([0.4, 0.58, 0.1], [0.28, 0.65, 0.31], [0.17, 0.61, 0.15], [0.11, 0.58, 0.06], 0.026, {
				drop: [0.18, 0.33, 0.04],
				side: -1
			}),
			...[1, -1].map((side) =>
				robotArm(
					[0.19, 0.755, 0.228],
					[0.21, 0.6, 0.5],
					[0.18, 0.87 + side * 0.02, 0.45],
					[0.16, 0.95 + side * 0.02, 0.36],
					0.023,
					{ side, paint: 'faction', torch: true }
				)
			)
		];
		if (load > 0) parts.push(...carcass(0.57, 0.01, load > 2));

		// A cutting bridge that runs along the beams.
		for (const y of [0.735, 0.775]) box('crates', 0, y, 0.215, 0.86, 0.018, 0.03);
		for (let i = 0; i < 7; i++)
			link([i * 0.06, 0.735, 0.215], [i * 0.06 + 0.05, 0.775, 0.215], 0.005);
		box('hull', 0.4, 0.755, 0.155, 0.045, 0.09, 0.13, 0.008);
		parts.push(
			block('plating', [-0.06, 0.755, 0.19], [0.08, 0.1, 0.07], { bevel: 0.01 }),
			beam('trim', [-0.06, 0.755, 0.16], [-0.06, 0.755, 0.1], 0.016, 0.008),
			block('windows', [-0.06, 0.755, 0.096], [0.012, 0.012, 0.012], { light: 'steady' })
		);

		// Chains and hooks along the bridge, and the power for its cutter.
		for (const [x, drop] of [
			[0.13, 0.05],
			[0.27, 0.075]
		])
			parts.push(
				block('nozzles', [x, 0.735, 0.196], [0.036, 0.034, 0.024], nearBoth),
				beam('trim', [x, 0.735, 0.19], [x, 0.735, 0.19 - drop], 0.0028, 0.0028, nearBoth),
				beam('crates', [x, 0.735, 0.19 - drop], [x + 0.01, 0.735, 0.176 - drop], 0.006, 0.004, nearBoth),
				beam('crates', [x + 0.01, 0.735, 0.176 - drop], [x - 0.004, 0.735, 0.168 - drop], 0.004, 0.002, nearBoth)
			);
		parts.push(
			hose('nozzles', [[-0.03, 0.775, 0.22], [0.06, 0.8, 0.19], [0.2, 0.795, 0.24], [0.38, 0.77, 0.2]], 0.0045, near)
		);

		// Rails, ladders, lockers, lines to the arms and light to work by.
		parts.push(...rail(spread(13, [0.2, 0.92]).map((y): Point => [0.455, y, 0.104]), 0.03));
		for (const y of [0.24, 0.5, 0.78]) parts.push(...ladder(0.456, y, [-0.06, 0.1], 7));
		for (const y of [0.27, 0.51, 0.69]) parts.push(...flood([0.352, y, 0.105], 0.075));
		for (const [y, l, paint] of [
			[0.285, 0.036, 'crates'],
			[0.465, 0.05, 'hull'],
			[0.545, 0.03, 'plating'],
			[0.68, 0.044, 'crates'],
			[0.8, 0.036, 'hull']
		] as const)
			parts.push(
				block(paint, [0.437, y, 0.116], [0.024, l, 0.022], { ...nearBoth, bevel: 0.003 }),
				block('trim', [0.437, y, 0.128], [0.018, l * 0.7, 0.003], nearBoth)
			);
		for (const [a, b] of [
			[0.23, 0.34],
			[0.42, 0.6],
			[0.64, 0.84]
		])
			for (const [x, paint] of [
				[0.372, 'faction'],
				[0.381, 'nozzles']
			] as const)
				parts.push(
					hose(paint, [[x, a, 0.107], [x - 0.012, (a + b) / 2, 0.112], [x + 0.008, b, 0.109]], 0.0032)
				);
		for (const y of [0.3, 0.42, 0.54, 0.66]) {
			box('nozzles', 0.356, y, -0.05, 0.004, 0.07, 0.05, 0, true);
			for (let i = 0; i < 4; i++)
				box('trim', 0.353, y - 0.024 + i * 0.016, -0.05, 0.004, 0.006, 0.044, 0, true);
		}
		clutter(k, 41, [0.29, 0.35], [0.24, 0.8], -0.118, 0.016, 9);
		for (const y of [0.22, 0.42, 0.62, 0.8])
			for (const x of [0.05, 0.17]) box('crates', x, y, -0.1055, 0.022, 0.03, 0.006, 0.002, true);

		// What comes off goes through the rollers and onto the belt.
		box('nozzles', 0, 0.16, -0.03, 0.62, 0.12, 0.16);
		const rolling: NonNullable<ShipShape['rolling']> = [
			{ parts: roller([0.2, 0.03], 0.27, 0.042, 9), at: [0.2, 0.03], speed: 3.2 },
			{ parts: roller([0.125, 0.05], 0.27, 0.042, 9), at: [0.125, 0.05], speed: -3.2 },
			{ parts: knuckle([-0.33, 0.06, 0.26], 0.055, 0.045, 'nozzles'), at: [0.06, 0.26], speed: 1.4 }
		];
		const beacons: Point[] = [
			[0.4, 0.755, 0.24],
			[-0.4, 0.755, 0.24],
			[0.27, -0.64, 0.125],
			[-0.27, -0.64, 0.125]
		];
		for (const at of beacons.filter(([x]) => x > 0))
			parts.push(
				block('nozzles', add(at, [0, 0, -0.012]), [0.03, 0.03, 0.012], MIRROR),
				block('crates', at, [0.02, 0.02, 0.022], { ...MIRROR, bevel: 0.004 })
			);
		box('hull', 0.325, 0.14, 0.01, 0.09, 0.2, 0.22, 0.014);
		box('crates', 0.325, 0.14, 0.123, 0.07, 0.15, 0.01);
		box('plating', 0, 0.05, 0.03, 0.62, 0.06, 0.2, 0.012);
		box('crates', 0, 0.05, 0.135, 0.5, 0.045, 0.012);
		grille(0.2, 0.05, 0.142, 0.16, 0.04);

		for (const y of [0.125, 0.2])
			parts.push(
				...onSide(knuckle([0.29, y, 0.05], 0.012, 0.03, 'nozzles'), 1),
				...onSide(knuckle([0.29, y, 0.05], 0.012, 0.03, 'nozzles'), -1),
				hose('trim', [[0.31, y, 0.12], [0.27, y + 0.01, 0.15], [0.21, y, 0.115], [0.19, 0.06, 0.13]], 0.005)
			);
		clutter(k, 58, [0.29, 0.36], [0.06, 0.22], 0.128, 0.015, 5);
		grille(0.09, 0.05, 0.142, 0.1, 0.035);

		box('plating', 0, -0.31, -0.11, 0.68, 0.72, 0.11, 0.02);
		box('hull', 0.34, -0.32, -0.07, 0.05, 0.68, 0.06, 0.01);
		const full = levels(details, 6);
		for (const [i, y] of [-0.095, -0.3, -0.505].entries()) {
			const span: [number, number] = [y - 0.092, y + 0.092];
			bins(k, 31 + i, [0.1, 0.41], span, [-0.06, 0.09], 0.013, 0.034, [0, 0]);
			for (const [n, side] of [1, -1].entries())
				parts.push(
					...onSide(
						bales(
							seed * 13 + i * 5 + n + 3,
							[0.115, 0.395],
							[span[0] + 0.014, span[1] - 0.014],
							[-0.04, 0.1],
							full[i * 2 + n]
						),
						side
					)
				);
		}
		const span: [number, number] = [-0.62, 0.02];
		conveyor(k, 21, span, 0.09, 0.064, 0.024, false);
		const belt: ShipShape['belt'] = {
			stretches: beltStretches(21, span, 0.09, 0.064, 0.024, 16, load > 0),
			span,
			z: 0.09,
			speed: 0.09
		};
		parts.push(...rail(spread(14, [-0.6, 0]).map((y): Point => [0.418, y, 0.09]), 0.024));
		for (const y of [-0.197, -0.402])
			for (const x of [0.16, 0.25, 0.34])
				parts.push(
					block('crates', [x, y, 0.098], [0.03, 0.014, 0.006], nearBoth),
					block('nozzles', [x + 0.036, y, 0.098], [0.012, 0.012, 0.008], nearBoth)
				);
		for (const y of [-0.56, -0.44, -0.24, -0.04]) {
			box('nozzles', 0.417, y, 0.02, 0.006, 0.07, 0.07, 0, true);
			box('plating', 0.42, y, 0.02, 0.006, 0.05, 0.05, 0.002, true);
			box('crates', 0.424, y - 0.015, 0.02, 0.004, 0.008, 0.024, 0, true);
		}
		portholes(k, 0.367, [-0.62, 0], -0.07, 14, 0.015);
		truss(k, 0.46, [-0.64, 0.2], -0.08, [0.018, 0.022], 11, 0.007);
		for (const y of [-0.55, -0.2, 0.12]) link([0.36, y, -0.08], [0.46, y, -0.08], 0.012);

		// The cab looks down into the bay from one corner, with a winch on the other.
		parts.push(
			block('plating', [0.33, 0.06, 0.19], [0.12, 0.13, 0.12], { bevel: 0.01 }),
			...lookout([0.33, 0.07, 0.24], [0.15, 0.17, 0.11], 1, 0.03, 5),
			block('crates', [0.33, 0, 0.355], [0.17, 0.02, 0.012]),
			mast([0.29, 0.02, 0.35], 0.15),
			block('plating', [-0.33, 0.06, 0.18], [0.14, 0.12, 0.1], { bevel: 0.01 }),
			hose('trim', [[-0.33, 0.1, 0.27], [-0.31, 0.2, 0.2], [-0.24, 0.3, 0.02], [-0.2, 0.36, -0.1]], 0.004, near),
			...ladder(0.41, 0.06, [0.1, 0.25], 7),
			beam('trim', [0.37, 0, 0.35], [0.37, 0, 0.44], 0.003, 0.002, near),
			block('hull', [0.345, 0.05, 0.362], [0.05, 0.04, 0.014], { ...near, bevel: 0.003 }),
			block('crates', [-0.392, 0.06, 0.255], [0.014, 0.11, 0.11], { bevel: 0.004 }),
			block('crates', [-0.268, 0.06, 0.255], [0.014, 0.11, 0.11], { bevel: 0.004 })
		);

		box('hull', 0, -0.76, -0.02, 0.62, 0.24, 0.25, 0.03);
		box('plating', 0, -0.87, -0.02, 0.58, 0.05, 0.21, 0.02);
		box('plating', 0.34, -0.75, -0.05, 0.12, 0.2, 0.15, 0.02);
		box('faction', 0, -0.665, 0.107, 0.52, 0.022, 0.008);
		grille(0.2, -0.75, 0.107, 0.15, 0.14);
		parts.push(
			block('plating', [0, -0.76, 0.13], [0.13, 0.16, 0.06], { bevel: 0.01 }),
			...[-0.8, -0.73].map((y) => beam('trim', [0, y, 0.13], [0, y, 0.22], 0.024)),
			...[-0.8, -0.73].map((y) => beam('nozzles', [0, y, 0.215], [0, y, 0.223], 0.019))
		);
		for (const x of [0.05, 0.1])
			parts.push(
				hose('trim', [[x, -0.66, 0.108], [x + 0.01, -0.7, 0.14], [x, -0.74, 0.108]], 0.006),
				hose('nozzles', [[x + 0.16, -0.86, 0.09], [x + 0.17, -0.88, 0.05], [x + 0.14, -0.9, 0.0]], 0.006)
			);
		parts.push(...rail(spread(6, [-0.86, -0.68]).map((y): Point => [0.3, y, 0.104]), 0.024));
		for (const y of [-0.82, -0.76, -0.7]) {
			box('nozzles', 0.403, y, -0.04, 0.006, 0.04, 0.09, 0, true);
			for (let i = 0; i < 4; i++)
				box('trim', 0.407, y, -0.072 + i * 0.021, 0.004, 0.036, 0.007, 0, true);
		}
		clutter(k, 77, [0.09, 0.29], [-0.86, -0.66], 0.106, 0.021, 12);

		// Tow gear at the stern.
		parts.push(
			beam('crates', [0.12, -0.86, 0.09], [0, -1, 0.14], 0.018, 0.013, MIRROR),
			beam('trim', [0, -1, 0.15], [0, -1.01, 0.07], 0.012, 0.018),
			...knuckle([0, -0.99, 0.14], 0.03, 0.024)
		);
		belly(k, [-0.64, 0.24], 0.22, -0.165, 0.045, 93);

		parts.push(...barrel([0.465, 0.9, -0.03], 0.24, 0.04));
		k.battery(0.465, 1.03, -0.03, 0.017);
		station(0.4, 0.73, 0.125, 0.032);
		station(0.33, -0.76, 0.05, 0.032);
		return {
			...finish(
				e,
				[
					[0.17, -0.88, -0.02, 0.08],
					[0.36, -0.84, -0.05, 0.042]
				],
				[
					[0.46, 0.2, -0.08, 0.012],
					[0.41, -0.7, -0.05, 0.012, true]
				],
				[0.45, 0.3, 0.09]
			),
			arms,
			rolling,
			belt,
			beacons,
			bellyShade: true,
			panels: 2
		};
	},
	CARGO
);

export const MAGPIE: ShipDesign = {
	...base,
	model: { ...base.model, colors: { ...base.model.colors, ...DUSTY, crates: [0.55, 0.27, 0.03] } }
};
