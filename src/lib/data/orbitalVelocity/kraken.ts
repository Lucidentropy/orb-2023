import { design } from './catalogKit';
import { mineRack } from './fighterGear';
import { near, nearBoth } from './hullForms';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, MIRROR } from './shipParts';
import { beam, blend, sheet, solid, type Paint, type Point } from './solidParts';
import { canopy } from './strikeShips';

/** The mantle: a long arrowhead split down the middle by its gun. */
const MANTLE: Station[] = [
	[0.8, 0.034, 0.022, -0.03, 0.5],
	[0.66, 0.078, 0.042, -0.052, 0.5],
	[0.4, 0.13, 0.07, -0.074, 0.5],
	[0.08, 0.158, 0.088, -0.086, 0.5],
	[-0.2, 0.15, 0.086, -0.084, 0.5],
	[-0.42, 0.112, 0.066, -0.066, 0.5],
	[-0.54, 0.076, 0.046, -0.046, 0.5]
];
/** The lifting plates along its sides, seen from above. */
const SHROUD: [number, number][] = [
	[0.07, 0.62],
	[0.24, 0.24],
	[0.47, -0.1],
	[0.52, -0.24],
	[0.4, -0.3],
	[0.3, -0.2],
	[0.13, -0.3]
];
/** Where each arm runs, from the collar back to its tip. */
const ARMS: Point[][] = [
	[
		[0.1, -0.3, 0.05],
		[0.2, -0.42, 0.1],
		[0.255, -0.58, 0.115],
		[0.245, -0.74, 0.1],
		[0.19, -0.87, 0.07],
		[0.13, -0.975, 0.052]
	],
	[
		[0.12, -0.28, -0.04],
		[0.28, -0.38, -0.07],
		[0.38, -0.53, -0.09],
		[0.4, -0.7, -0.09],
		[0.35, -0.86, -0.07],
		[0.27, -0.99, -0.05]
	]
];

export const kraken = design(
	'kraken',
	'Kraken',
	'corran',
	3,
	'Slots',
	'One gun down the middle, one seat on top of it and a cloak around the lot. The arms at the back spread its heat out until there’s nothing left to see.',
	(k, e, length) => {
		const { parts, box, finish } = k;
		const mantle = prismHull(MANTLE);
		const seat = 10 / length;
		const top = (y: number) => stationAt(MANTLE, y)[2];

		const shroud = (color: Paint, shrink: number, [low, high]: [number, number], more = {}) => {
			const loop = (z: number, s: number): Point[] =>
				SHROUD.map(([x, y]) => [0.24 + (x - 0.24) * s, -0.02 + (y + 0.02) * s, z - x * 0.05]);
			return solid(color, loop(low, shrink), loop(high, shrink * 0.94), { ...MIRROR, ...more });
		};
		parts.push(
			shroud('plating', 1, [-0.012, 0.014]),
			shroud('plating', 0.97, [0.01, -0.03]),
			shroud('hull', 0.86, [0.01, 0.026]),
			shroud('hull', 0.84, [-0.012, -0.034])
		);
		const facet = (color: Paint, corners: [number, number][], z: number, more = {}) =>
			sheet(
				color,
				corners.map(([x, y]): Point => [x, y, z - x * 0.05]),
				0.006,
				{ ...MIRROR, ...more }
			);
		parts.push(
			facet('nozzles', [[0.15, 0.3], [0.158, 0.3], [0.33, -0.14], [0.318, -0.14]], 0.026, near),
			facet('nozzles', [[0.19, 0.07], [0.19, 0.06], [0.4, -0.07], [0.4, -0.058]], 0.026, near),
			facet('plating', [[0.2, 0.2], [0.24, 0.17], [0.3, 0.04], [0.21, 0.09]], 0.027),
			facet('plating', [[0.34, 0.0], [0.42, -0.1], [0.44, -0.17], [0.35, -0.06]], 0.027),
			facet('faction', [[0.37, -0.1], [0.45, -0.18], [0.44, -0.225], [0.36, -0.15]], 0.028),
			facet('windows', [[0.22, -0.11], [0.3, -0.155], [0.3, -0.163], [0.22, -0.12]], 0.027, {
				light: 'steady'
			}),
			...Array.from({ length: 6 }, (_, i) =>
				facet(
					'nozzles',
					[
						[0.185, -0.005 - i * 0.022],
						[0.27, -0.045 - i * 0.022],
						[0.27, -0.055 - i * 0.022],
						[0.185, -0.015 - i * 0.022]
					],
					0.028,
					near
				)
			)
		);

		parts.push(
			...mantle.body('hull'),
			...[1, 2, 3, 5, 6, 7].flatMap((face) => [
				mantle.panel('plating', [0.1, 0.38], face, [0.08, 0.92], 0.004, near),
				mantle.panel('hull', [-0.18, 0.07], face, [0.08, 0.92], 0.005, near),
				mantle.panel('plating', [-0.4, -0.21], face, [0.08, 0.92], 0.004, near),
				mantle.panel('plating', [0.42, 0.64], face, [0.1, 0.9], 0.003, near)
			]),
			...[1, 7].map((face) => mantle.panel('faction', [0.44, 0.5], face, [0, 1], 0.005)),
			...[1, 7].map((face) => mantle.panel('windows', [0.53, 0.545], face, [0.1, 0.9], 0.005, {
				light: 'steady'
			})),
			...[2, 5].flatMap((face) => [
				mantle.panel('nozzles', [-0.14, 0.03], face, [0.2, 0.8], 0.006, near),
				...mantle.ribs('trim', 7, [-0.125, 0.015], face, [0.24, 0.76], 0.006, 0.01, near)
			]),
			mantle.band('plating', [0.655, 0.675], 0.006),
			mantle.band('nozzles', [0.078, 0.086], 0.002, near),
			mantle.band('nozzles', [-0.204, -0.196], 0.002, near),
			mantle.band('plating', [-0.45, -0.4], 0.01),
			mantle.band('trim', [-0.43, -0.424], 0.014, near),
			mantle.panel('nozzles', [-0.1, 0.6], 4, [0.34, 0.66], 0.003),
			...mantle.ribs('plating', 14, [-0.08, 0.58], 4, [0.3, 0.7], 0.014, 0.008, near)
		);

		const rail = (x: number, z: number): Point => [x, 0.97, z];
		for (const z of [0.018, -0.026])
			parts.push(
				beam('trim', [0, 0.5, z], rail(0, z), 0.018, 0.012, {}, 0.9),
				beam('plating', [0, 0.5, z * 1.3], [0, 0.84, z * 1.3], 0.03, 0.02, {}, 0.7)
			);
		parts.push(block('windows', [0, 0.78, -0.004], [0.008, 0.34, 0.012], { light: 'steady' }));
		for (let i = 0; i < 7; i++) {
			const y = 0.69 + i * 0.04;
			const size = blend(0.062, 0.042, i / 6);
			box('plating', 0, y, -0.004, size, 0.014, size * 1.15, 0.006);
			if (i % 2) box('trim', 0, y, -0.004, size * 1.12, 0.005, size * 1.28, 0.004, true);
		}
		box('plating', 0, 0.965, -0.004, 0.04, 0.03, 0.062, 0.006);

		const spine = prismHull([
			[0.2, 0.03, top(0.2) + 0.016, top(0.2) - 0.02, 0.4],
			[0.08, 0.044, top(0.08) + 0.03, top(0.08) - 0.02, 0.4],
			[-0.24, 0.04, top(-0.24) + 0.028, top(-0.24) - 0.02, 0.4],
			[-0.48, 0.018, top(-0.48) + 0.016, top(-0.48) - 0.02, 0.4]
		]);
		parts.push(
			...spine.body('plating'),
			spine.panel('hull', [-0.02, 0.12], 0, [0.1, 0.9], 0.004, near),
			spine.panel('nozzles', [-0.22, -0.04], 0, [0.16, 0.84], 0.003),
			...spine.ribs('trim', 9, [-0.21, -0.05], 0, [0.2, 0.8], 0.007, 0.008, near),
			spine.panel('windows', [-0.4, -0.26], 0, [0.4, 0.6], 0.004, { light: 'steady' }),
			...canopy(0.43, seat * 1.15, seat * 0.2, top(0.34) - 0.004, seat * 0.2)
		);

		for (const [n, path] of ARMS.entries()) {
			const count = path.length - 1;
			for (let i = 0; i < count; i++) {
				const [a, b] = [path[i], path[i + 1]];
				const [from, to] = [i, i + 1].map((at) => blend(0.046, 0.012, at / count));
				const at = (t: number, lift = 0): Point => [
					blend(a[0], b[0], t),
					blend(a[1], b[1], t),
					blend(a[2], b[2], t) + lift
				];
				parts.push(
					beam('nozzles', a, b, from * 0.72, to * 0.72, MIRROR, 0.8),
					beam(i % 2 ? 'hull' : 'plating', at(0.06), at(0.52), from * 1.12, blend(from, to, 0.5), MIRROR, 0.75),
					beam('hull', at(0.5), at(0.96), blend(from, to, 0.45) * 1.1, to, MIRROR, 0.75),
					beam('trim', at(0.5), at(0.54), blend(from, to, 0.5) * 1.16, undefined, nearBoth, 0.76)
				);
				if (i < count - 1)
					parts.push(
						beam('windows', at(0.14, from * 0.8), at(0.46, blend(from, to, 0.5) * 0.76), 0.005, 0.004, {
							...MIRROR,
							light: 'steady'
						})
					);
			}
			const tip = path[count];
			parts.push(block('windows', [tip[0], tip[1], tip[2]], [0.014, 0.02, 0.01], { ...MIRROR, light: 'steady' }));
			if (!n) continue;
			parts.push(
				sheet('hull', [path[1], path[2], path[3], [0.27, -0.56, -0.06]], 0.012, MIRROR),
				sheet('plating', [[0.29, -0.43, -0.064], [0.36, -0.53, -0.08], [0.365, -0.62, -0.08], [0.28, -0.53, -0.062]], 0.02, nearBoth)
			);
		}
		parts.push(
			...mineRack([0.048, -0.5, 0.075], 2, 0.026),
			block('plating', [0.07, -0.56, 0], [0.11, 0.08, 0.08], { ...MIRROR, bevel: 0.012 }),
			block('trim', [0.07, -0.545, 0], [0.118, 0.01, 0.088], { ...nearBoth, bevel: 0.01 })
		);

		const out = finish(e, [[0.07, -0.6, 0, 0.055]], [], [0.505, -0.2, -0.014]);
		return { ...out, hardpoints: { guns: [[0, 0.985, -0.004]], turrets: [] } };
	}
);

kraken.model.colors = {
	hull: [0.095, 0.1, 0.125],
	plating: [0.036, 0.04, 0.056],
	trim: [0.24, 0.25, 0.3],
	nozzles: [0.014, 0.015, 0.022],
	glass: [0.05, 0.02, 0.09],
	windows: [0.42, 0.24, 1],
	crates: [0.3, 0.16, 0.6]
};
