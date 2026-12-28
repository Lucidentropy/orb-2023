import { barrel, blade, drum, dressed, form, hose, LIT, near } from './hullForms';
import { lit } from './kitParts';
import { block, engineType, FINS, WINGS, type ShipDesign } from './shipParts';
import { blend, type Point } from './solidParts';
import { yard } from './sund';

type Span = [number, number];

/** The stern, which holds the hangar bay: widest in the middle, narrowing to the engine and the neck. */
const STERN: Span[] = [
	[-0.11, 0.064],
	[-0.226, 0.071],
	[-0.395, 0.108],
	[-0.502, 0.124],
	[-0.591, 0.127],
	[-0.733, 0.117],
	[-0.858, 0.099],
	[-0.938, 0.091]
];
/** The bridge, a pod half as wide again as the neck behind it. */
const BRIDGE: number[][] = [
	[1, 0.005, -0.011, -0.017, -0.023],
	[0.978, 0.019, 0.006, -0.015, -0.034],
	[0.929, 0.04, 0.028, -0.011, -0.051],
	[0.84, 0.063, 0.053, -0.006, -0.07],
	[0.733, 0.076, 0.07, 0, -0.078],
	[0.644, 0.076, 0.074, 0.002, -0.074],
	[0.573, 0.067, 0.067, 0.002, -0.063],
	[0.528, 0.055, 0.055, 0, -0.053]
];
/** How far below level the two lower wings hang. */
const DROOP = (-26 * Math.PI) / 180;

/** The edges of a wing from its foot to its tip, by how far out from the middle of the ship. */
export type Edges = [out: number, front: number, back: number][];

/** The two lower wings reach forward, and their back edges do so even more. */
const LOWER: Edges = [
	[0.076, -0.377, -0.911],
	[0.361, -0.163, -0.582],
	[0.681, 0.077, -0.208]
];
/** The tail leans back like the sail of a shark. */
const TAIL: Edges = [
	[0.076, -0.306, -0.893],
	[0.361, -0.555, -0.938],
	[0.628, -0.786, -0.982]
];

/**
 * A straight-edged wing, standing out from the ship at `angle` above level. Windhovers have them
 * too, so that they look like they belong to the Kestrel that launches them. `fins` is 0 for no end
 * plate.
 */
export function wingAt(
	angle: number,
	edges: Edges,
	{
		wings,
		fins = 0,
		mirror = false,
		seed,
		thick = [0.027, 0.009]
	}: { wings: number; fins?: number; mirror?: boolean; seed: number; thick?: Span }
) {
	const [[foot]] = edges;
	const [out, up] = [Math.cos(angle), Math.sin(angle)];
	/** A spot `r` out along the wing and `off` to its upper side. */
	const at = (r: number, y: number, off = 0): Point => [r * out - off * up, y, r * up + off * out];
	const reach = (r: number) => foot + (r - foot) * wings;
	const shape = {
		front: edges.map(([r, front]) => at(reach(r), front)),
		back: edges.map(([r, , back]) => at(reach(r), back)),
		thick,
		mirror
	};
	const wing = blade(shape);
	const [end, front, back] = edges[edges.length - 1];
	const tip = reach(end);
	const both = [1, -1];
	return {
		at,
		tip,
		parts: [
			...dressed(shape, { marked: 0, seed, flap: [0.16, 0.6] }),
			// A bright leading edge, a stripe near the tip, and lines and hatches on both faces.
			...both.flatMap((side) => [
				wing.plate('trim', [0.05, 0.4], [0.01, 0.09], 0.004, side),
				wing.plate('hull', [0.41, 0.66], [0.01, 0.1], 0.006, side),
				wing.plate('trim', [0.67, 0.98], [0.01, 0.12], 0.004, side),
				wing.patch('faction', [0.87, 0.91], [0.13, 0.97], 0.008, side),
				wing.plate('plating', [0.1, 0.24], [0.28, 0.6], 0.01, side),
				wing.plate('hull', [0.13, 0.17], [0.34, 0.54], 0.017, side),
				wing.plate('trim', [0.2, 0.23], [0.3, 0.44], 0.015, side, near),
				...[0.36, 0.42].map((span) =>
					wing.plate('plating', [span, span + 0.03], [0.34, 0.4], 0.013, side, near)
				),
				...[0.57, 0.61].map((span) =>
					wing.plate('nozzles', [span, span + 0.02], [0.3, 0.5], 0.011, side, near)
				)
			]),
			// Rods that trail from the back edge.
			...[0.3, 0.72].map((share) => {
				const r = reach(foot + (end - foot) * share);
				const y = edges[0][2] + (back - edges[0][2]) * share;
				return hose('trim', [at(r, y + 0.05), at(r, y - 0.02), at(r, y - 0.07)], 0.004);
			}),
			// The plate across the tip, raked to a point at the back.
			...both.flatMap((side) => {
				if (!fins) return [];
				const fin = blade({
					front: [at(tip, front + 0.04), at(tip + 0.01, front - 0.05, side * 0.09 * fins)],
					back: [at(tip, back - 0.03), at(tip + 0.01, back - 0.09, side * 0.09 * fins)],
					thick: [0.018, 0.01],
					mirror
				});
				return [fin.body('hull'), fin.body('plating', [0.86, 1], 0.002)];
			})
		]
	};
}

export const KESTREL: ShipDesign = {
	id: 'kestrel',
	name: 'Kestrel',
	maker: 'meridian',
	tier: 4,
	description:
		'A bridge at the end of a long neck, and three long wings at the stern, with a bay for two fighters between them. Pirates and bounty hunters love them, and most people only see one once it has dropped its cloak.',
	model: {
		finish: 3,
		colors: {
			plating: [0.055, 0.058, 0.066],
			trim: [0.32, 0.32, 0.315],
			nozzles: [0.022, 0.024, 0.03],
			windows: [1, 0.055, 0.03],
			crates: [0.3, 0.155, 0.085]
		},
		details: { engine: engineType('Bells'), wings: WINGS, fins: FINS },
		build: ({ engine, wings, fins }) => {
			const k = yard();
			const { parts, box, link, station, finish } = k;
			const stern = drum([0, 0], STERN);
			const bridge = form(BRIDGE);

			const lower = wingAt(DROOP, LOWER, { wings, fins, mirror: true, seed: 31 });
			const upper = wingAt(Math.PI / 2, TAIL, { wings, seed: 47 });
			parts.push(...lower.parts, ...upper.parts);

			// The stern: smooth plating, ribbed where it meets the neck, bare hot metal by the engine.
			parts.push(
				...stern.body('hull'),
				...stern.plates(61, [-0.822, -0.395], [-172, -20], [5, 5]),
				...stern.plates(62, [-0.822, -0.395], [-8, 80], [5, 3]),
				...stern.plates(63, [-0.822, -0.395], [100, 188], [5, 3]),
				...Array.from({ length: 36 }, (_, i) =>
					stern.plate('plating', [-0.35, -0.235], [i * 10 + 2, i * 10 + 7], 0.005, near)
				),
				stern.hoop('plating', [-0.368, -0.355], 0.007),
				stern.hoop('trim', [-0.226, -0.212], 0.006),
				stern.hoop('plating', [-0.764, -0.746], 0.006),
				stern.hoop('faction', [-0.8, -0.782], 0.007),
				stern.hoop('crates', [-0.933, -0.866], 0.005),
				...stern.louvre(5, [-0.84, -0.76], [52, 76]),
				...stern.louvre(5, [-0.84, -0.76], [104, 128])
			);

			// Hangar doors on both flanks, lit around the edge.
			for (const [from, to] of [
				[6, 40],
				[174, 140]
			]) {
				const [a, b] = [Math.min(from, to), Math.max(from, to)];
				parts.push(
					stern.plate('plating', [-0.715, -0.43], [a, b], 0.012),
					stern.plate('nozzles', [-0.702, -0.444], [a + 3, b - 3], 0.014),
					...[0, 1, 2, 3].map((i) =>
						stern.plate(
							'hull',
							[-0.697 + i * 0.063, -0.644 + i * 0.063],
							[a + 4.5, b - 4.5],
							0.017,
							near
						)
					),
					...[a + 1.5, b - 1.5].map((angle) =>
						stern.patch('windows', [-0.697, -0.448], [angle - 0.6, angle + 0.6], 0.0145, LIT)
					)
				);
			}

			// The neck in three stages, each thinner than the last, with its machinery bare at the front.
			const aft = drum(
				[0, 0],
				[
					[0.202, 0.061],
					[0.189, 0.067],
					[-0.137, 0.067],
					[-0.164, 0.063]
				]
			);
			const mid = drum(
				[0, 0],
				[
					[0.433, 0.049],
					[0.42, 0.052],
					[0.162, 0.052],
					[0.134, 0.049]
				]
			);
			const core = drum(
				[0, 0],
				[
					[0.596, 0.044],
					[0.406, 0.044]
				]
			);
			parts.push(
				...aft.body('hull'),
				...aft.plates(66, [-0.11, 0.148], [0, 360], [2, 7]),
				aft.hoop('plating', [0.155, 0.191], 0.006),
				aft.hoop('trim', [0.134, 0.145], 0.004),
				...mid.body('hull'),
				...mid.plates(67, [0.216, 0.365], [0, 360], [1, 6]),
				mid.hoop('plating', [0.386, 0.422], 0.007),
				...core.body('plating'),
				...[0.43, 0.47, 0.51].flatMap((y) => [
					core.hoop('hull', [y - 0.009, y + 0.009], 0.012),
					core.hoop('trim', [y - 0.003, y + 0.003], 0.015)
				]),
				...core.works(68, 30, [0.413, 0.542], [0, 360], 0.014)
			);
			for (let i = 0; i < 8; i++) {
				const angle = ((i + 0.5) / 8) * Math.PI * 2;
				const [x, z] = [Math.cos(angle) * 0.054, Math.sin(angle) * 0.054];
				parts.push(
					hose(
						i % 4 ? 'trim' : 'crates',
						[
							[x, 0.338, z],
							[x, 0.46, z],
							[x, 0.569, z]
						],
						0.004,
						near
					)
				);
			}

			// Weapon bays along the neck, their doors shut.
			for (const angle of [0, 180])
				parts.push(
					aft.plate('plating', [-0.11, 0.107], [angle - 24, angle + 24], 0.01),
					...[-14, 0, 14].map((off) =>
						aft.plate('nozzles', [-0.09, 0.087], [angle + off - 5, angle + off + 5], 0.012)
					)
				);

			// The bridge: smooth armor, with a dark slit of glass on each side that glows red along its edge.
			parts.push(
				...bridge.body('hull'),
				...bridge.plates(69, [0.608, 0.911], [-150, -30], [4, 4]),
				bridge.plate('hull', [0.591, 0.733], [58, 122], 0.004),
				bridge.plate('hull', [0.742, 0.893], [58, 122], 0.004),
				bridge.hoop('trim', [0.537, 0.577], 0.006),
				bridge.patch('plating', [0.956, 0.998], [0, 360], 0.002),
				bridge.patch('faction', [0.586, 0.6], [-60, 50], 0.004),
				bridge.patch('faction', [0.586, 0.6], [130, 240], 0.004)
			);
			for (const flip of [false, true]) {
				const span = (a: number, b: number): Span => (flip ? [180 - b, 180 - a] : [a, b]);
				parts.push(
					bridge.plate('nozzles', [0.626, 0.911], span(22, 46), 0.005),
					bridge.patch('windows', [0.644, 0.898], span(28, 33), 0.007, LIT),
					bridge.patch('windows', [0.933, 0.947], span(42, 60), 0.004, LIT),
					...bridge.windows(7, [0.626, 0.786], span(-14, -8), near)
				);
			}

			// Guns under the bridge and along the tips of the lower wings.
			const [gunX, , gunZ] = lower.at(lower.tip, 0);
			parts.push(
				...barrel([0.05, 0.662, -0.07], 0.23, 0.018),
				...barrel([gunX, 0.068, gunZ], 0.23, 0.02)
			);

			// A fairing at the foot of the tail, a rail along its tip, domes with the turrets, running lights.
			box('plating', 0, -0.324, 0.099, 0.05, 0.1, 0.04, 0.012);
			box('nozzles', 0, -0.275, 0.099, 0.032, 0.012, 0.022);
			const top = upper.at(upper.tip, 0)[2];
			link([0, -0.769, top], [0, -1, top], 0.007, 'trim');
			for (const x of [0.034, -0.034])
				parts.push(block('hull', [x, -0.015, 0.051], [0.056, 0.1, 0.056], { round: true }));
			station(0.034, -0.015, 0.097, 0.015);
			for (const y of [-0.48, -0.54, -0.59]) parts.push(lit(0.076, y, -0.106, 0.012, 0.03, 0.008));

			const out = finish(engine, [[0, -0.911, 0, 0.076]], [], [gunX + 0.02, -0.11, gunZ]);
			return {
				...out,
				hardpoints: {
					...out.hardpoints,
					guns: [
						[gunX, 0.298, gunZ],
						[-gunX, 0.298, gunZ],
						[0.05, 0.892, -0.07],
						[-0.05, 0.892, -0.07]
					]
				}
			};
		}
	}
};
