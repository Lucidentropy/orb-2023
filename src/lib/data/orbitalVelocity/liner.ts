import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import { dice, drum, form, lamps, LIT, near, nearBoth, steps, type Form } from './hullForms';
import { framedGlass, PASSENGER_PAINT } from './passengerLook';
import { block, engineType, mast, MIRROR, pair, retroDrive, type ShipDesign } from './shipParts';
import { beam, solid, type Point } from './solidParts';
import { panes } from './structures';
import { sunDeck } from './sunDeck';

type Span = [number, number];
const NOSE = [
	[0.995, 0.012, -0.04, -0.05, -0.062, 1],
	[0.985, 0.038, -0.02, -0.05, -0.08, 1],
	[0.94, 0.076, 0.016, -0.036, -0.112, 1],
	[0.87, 0.122, 0.06, -0.022, -0.148, 0.96],
	[0.77, 0.176, 0.104, -0.008, -0.186, 0.9],
	[0.67, 0.218, 0.128, 0, -0.21, 0.85]
];
const BODY = [
	NOSE[NOSE.length - 1],
	[0.56, 0.234, 0.134, 0, -0.218, 0.82],
	[0.46, 0.24, 0.136, 0, -0.222, 0.8],
	[-0.44, 0.24, 0.136, 0, -0.222, 0.8],
	[-0.56, 0.222, 0.132, 0, -0.206, 0.84],
	[-0.66, 0.18, 0.122, 0, -0.166, 0.92]
];
const STERN = [
	[-0.62, 0.15, 0.12, 0, -0.14],
	[-0.72, 0.13, 0.12, 0, -0.125],
	[-0.82, 0.108, 0.108, 0, -0.108]
];
const POD: Span[] = [
	[-0.3, 0.07],
	[-0.315, 0.08],
	[-0.38, 0.08],
	[-0.386, 0.072],
	[-0.5, 0.072],
	[-0.506, 0.08],
	[-0.86, 0.08],
	[-0.935, 0.066]
];
const POD_X = 0.292;
const POD_Z = 0.165;
const UP = 180 / Math.PI / 0.25;
export function scrollwork(hull: Form, [from, to]: Span, height: number, tall: number, waves: number) {
	const ridge = (path: (at: number) => Span, count: number, wide: (at: number) => number) => ({
		color: 'crates' as const,
		gloss: 0.7,
		...nearBoth,
		skin: steps(count).map((at): Point[] => {
			const [y, up] = path(at);
			const [a, b] = [path(at - 0.01), path(at + 0.01)];
			const [dy, dz] = [b[0] - a[0], b[1] - a[1]];
			const size = wide(at) / (Math.hypot(dy, dz) || 1);
			const spot = (side: number, lift: number) =>
				hull.on(y + dz * size * side, (up - dy * size * side) * UP, lift);
			return [spot(-1, -0.001), spot(0, 0.004), spot(1, -0.001)];
		})
	});
	const long = to - from;
	const share = (at: number) => 1 - 0.6 * at;
	const parts: ModelPart[] = [
		ridge(
			(at) => [from + long * at, height + tall * share(at) * 0.55 * Math.sin(at * waves * Math.PI)],
			waves * 6,
			(at) => 0.0045 * share(at)
		),
		ridge(
			(at) => [
				from + Math.cos(at * Math.PI * 2) * 0.008,
				height + Math.sin(at * Math.PI * 2) * 0.008
			],
			20,
			() => 0.007
		)
	];
	for (let i = 0; i < waves; i++) {
		const side = i % 2 ? -1 : 1;
		const scale = share((i + 0.5) / waves);
		const middle: Span = [from + (long * (i + 0.5)) / waves, height - side * tall * 0.1 * scale];
		const size = Math.min(long / waves / 2, tall * 0.5 * scale);
		parts.push(
			ridge(
				(at) => {
					const turn = side * at * Math.PI * 3.2;
					const r = size * (1 - 0.8 * at);
					return [middle[0] + Math.cos(turn) * r, middle[1] - Math.sin(turn) * r * 0.95];
				},
				14,
				(at) => 0.0042 * scale * (1 - 0.4 * at)
			),
			...[-0.7, -0.1, 0.5].map((lean) =>
				ridge(
					(at) => [
						middle[0] + long * 0.035 * lean + at * size * lean * 0.9,
						height + side * tall * scale * (0.5 + at * 0.5 - at * at * 0.12)
					],
					5,
					(at) => 0.0065 * scale * Math.sin(Math.PI * (0.12 + 0.86 * at))
				)
			)
		);
	}
	return parts;
}
function cabins(hull: Form): ModelPart[] {
	const random = dice(211);
	const pitch = 0.0135;
	return (
		[
			[23.5, 4.5, 0.06, 0.6],
			[16, 4, -0.26, 0.62],
			[9.5, 4, -0.34, 0.64],
			[-12.5, 3, -0.4, 0.64],
			[-18, 3.2, -0.4, 0.62],
			[-24.5, 3.5, -0.36, 0.6]
		] as const
	).flatMap(([angle, tall, from, to], deck) => {
		const parts: ModelPart[] = [
			hull.plate('hull', [from - 0.01, to + 0.01], [angle - 1.6, angle - 0.2], 0.0075, MIRROR),
			hull.patch('nozzles', [from, to], [angle, angle + tall], 0.002, MIRROR)
		];
		for (let y: number = from; y < to - pitch;) {
			const count = Math.min(4 + Math.floor(random() * 5), Math.floor((to - y) / pitch));
			const end = y + count * pitch;
			const lounge = random() < 0.2;
			parts.push(
				hull.plate('hull', [y - 0.0012, y + 0.0022], [angle, angle + tall], 0.006, nearBoth)
			);
			if (lounge)
				parts.push(
					hull.patch(
						'windows',
						[y + 0.005, end - 0.004],
						[angle + tall * 0.1, angle + tall * 0.9],
						0.004,
						{
							...LIT,
							...MIRROR
						}
					),
					...steps(count)
						.slice(1, -1)
						.map((at) =>
							hull.patch(
								'trim',
								[y + (end - y) * at - 0.0008, y + (end - y) * at + 0.0008],
								[angle, angle + tall],
								0.005,
								nearBoth
							)
						)
				);
			else
				for (let i = 0; i < count; i++) {
					const [a, b] = [y + pitch * (i + 0.26), y + pitch * (i + 0.86)];
					const dark = random() < 0.18;
					parts.push(
						hull.patch(
							dark ? 'glass' : 'windows',
							[a, b],
							[angle + tall * 0.16, angle + tall * 0.84],
							0.004,
							{
								...MIRROR,
								closeUp: dark || deck > 2,
								...(dark ? { gloss: 0.7 } : LIT)
							}
						)
					);
					if (random() < 0.4)
						parts.push(
							hull.patch(
								deck % 2 ? 'faction' : 'crates',
								[a, a + (b - a) * 0.3],
								[angle + tall * 0.16, angle + tall * 0.84],
								0.0048,
								nearBoth
							)
						);
				}
			y = end;
		}
		return parts;
	});
}

function lifeboats(hull: Form): ModelPart[] {
	return steps(11).flatMap((at) => {
		const y = -0.22 + at * 0.76;
		const [x, , z] = hull.on(y, -8.5, 0.004);
		return [
			block('crates', [x, y, z], [0.012, 0.036, 0.009], {
				...MIRROR,
				bevel: 0.003,
				front: [0.6, 0.6]
			}),
			block('hull', [x, y, z + 0.005], [0.01, 0.024, 0.005], { ...nearBoth, bevel: 0.002 }),
			...[-0.014, 0.014].map((off) =>
				block('trim', [x - 0.003, y + off, z + 0.007], [0.012, 0.0024, 0.012], nearBoth)
			)
		];
	});
}

function cockpit(): ModelPart[] {
	const tier = (
		w: number,
		[back, front]: Span,
		z: number,
		high: number,
		{ corner, lean, across, seed }: { corner: number; lean: number; across: number; seed: number }
	): ModelPart[] => {
		const loop = (inset: number, height: number): Point[] => {
			const [x, fore] = [w - inset, front - inset];
			return [
				[-x, back, height],
				[-x, fore - corner, height],
				[-x + corner, fore, height],
				[x - corner, fore, height],
				[x, fore - corner, height],
				[x, back, height]
			];
		};
		const [low, tall] = [0.22, 0.6];
		const at = lean * low;
		const foot = z + high * low;
		const rise = (x: number, y: number): Point => [-lean * tall * x, -lean * tall * y, high * tall];
		const pane = (w * 2 - corner * 2) / across;
		const look = { gap: 0.16, dark: 0.06 };
		return [
			solid('hull', loop(0, z), loop(lean, z + high)),
			solid('plating', loop(lean - 0.005, z + high), loop(lean - 0.003, z + high + 0.004)),
			solid('crates', loop(-0.0025, z), loop(-0.0025, z + 0.003), near),
			...panes(
				[w - corner - at, front - at, foot],
				[-w + corner + at, front - at, foot],
				rise(0, 1),
				[across, 1],
				{ seed, ...look }
			),
			...panes(
				[w - at, front - corner - at, foot],
				[w - corner - at, front - at, foot],
				rise(1, 1),
				[Math.max(2, Math.round((corner * 1.41) / pane)), 1],
				{ seed: seed + 1, mirror: true, ...look }
			),
			...panes(
				[w - at, back + 0.01, foot],
				[w - at, front - corner - at - 0.004, foot],
				rise(1, 0),
				[Math.round((front - corner - back) / pane), 1],
				{ seed: seed + 2, mirror: true, gap: 0.22, dark: 0.25 }
			)
		];
	};
	const base = (out: number, height: number): Point[] => [
		[-0.112 - out, 0.575, height],
		[-0.112 - out, 0.735 + out, height],
		[-0.062 - out, 0.785 + out, height],
		[0.062 + out, 0.785 + out, height],
		[0.112 + out, 0.735 + out, height],
		[0.112 + out, 0.575, height]
	];
	const rail = (x: number, ys: Span, z: number): ModelPart[] => [
		beam('hull', [x, ys[0], z + 0.008], [x, ys[1], z + 0.008], 0.0011, 0.0011, nearBoth),
		...steps(6).map((at) =>
			block('hull', [x, ys[0] + (ys[1] - ys[0]) * at, z + 0.004], [0.001, 0.001, 0.008], nearBoth)
		)
	];
	return [
		solid('hull', base(0.004, 0.07), base(-0.004, 0.13)),
		solid('trim', base(-0.001, 0.127), base(-0.002, 0.131), near),
		...tier(0.108, [0.585, 0.785], 0.13, 0.028, {
			corner: 0.05,
			lean: 0.007,
			across: 13,
			seed: 71
		}),
		...tier(0.078, [0.592, 0.752], 0.162, 0.026, {
			corner: 0.036,
			lean: 0.011,
			across: 9,
			seed: 75
		}),
		...tier(0.048, [0.6, 0.705], 0.192, 0.02, { corner: 0.02, lean: 0.008, across: 6, seed: 79 }),
		block('hull', [0.098, 0.682, 0.171], [0.05, 0.024, 0.01], { ...MIRROR, bevel: 0.002 }),
		block('hull', [0.124, 0.682, 0.176], [0.02, 0.03, 0.018], { ...MIRROR, bevel: 0.003 }),
		block('windows', [0.124, 0.6975, 0.179], [0.015, 0.0015, 0.007], { ...MIRROR, ...LIT }),
		block('windows', [0.1345, 0.682, 0.179], [0.0015, 0.02, 0.007], { ...MIRROR, ...LIT }),
		block('plating', [0.124, 0.682, 0.186], [0.023, 0.033, 0.003], MIRROR),
		...rail(0.094, [0.6, 0.72], 0.162),
		...rail(0.062, [0.605, 0.7], 0.192),
		beam('hull', [0.034, 0.618, 0.214], [0.02, 0.612, 0.25], 0.004, 0.006, MIRROR),
		block('hull', [0, 0.612, 0.251], [0.054, 0.012, 0.005], { bevel: 0.001 }),
		block('trim', [0, 0.614, 0.258], [0.046, 0.005, 0.007], { bevel: 0.001 }),
		mast([0.022, 0.612, 0.253], 0.028, nearBoth),
		mast([0, 0.605, 0.253], 0.04),
		...steps(4)
			.slice(0, -1)
			.map((at) =>
				block(
					'hull',
					[0.024, 0.665, 0.219 + at * 0.012],
					[0.022 * Math.cos(at * 1.4), 0.022 * Math.cos(at * 1.4), 0.004],
					{ bevel: 0.006 * Math.cos(at * 1.4), ...near }
				)
			),
		block('trim', [0.05, 0.73, 0.196], [0.007, 0.008, 0.008], nearBoth),
		block('windows', [0.05, 0.7345, 0.196], [0.005, 0.0015, 0.005], { ...nearBoth, ...LIT }),
		block('trim', [-0.022, 0.655, 0.219], [0.02, 0.05, 0.008], { ...near, surface: 'radiator' }),
		block('faction', [0, 0.69, 0.2165], [0.03, 0.008, 0.002]),
		block('trim', [0.085, 0.63, 0.165], [0.012, 0.03, 0.006], { ...nearBoth, surface: 'radiator' })
	];
}

export const LINER: ShipDesign = {
	id: 'liner',
	name: 'Liner',
	maker: 'nightjar',
	tier: 4,
	description: 'Three decks, a pool, and a glass roof over the good seats. Fly it gently.',
	model: {
		finish: 2,
		colors: { ...PASSENGER_PAINT, crates: [0.5, 0.26, 0.04], nozzles: [0.05, 0.05, 0.055] },
		details: {
			engine: engineType('Bells'),
			dome: { label: 'Glass roof length', min: 0.5, max: 1.1, step: 0.05, start: 1 },
			pods: { label: 'Pod length', min: 0.7, max: 1.1, step: 0.05, start: 1 }
		},
		build: ({ engine, dome, pods }) => {
			const hull = form([...NOSE, ...BODY.slice(1)]);
			const stern = form(STERN);
			const gold = { gloss: 0.7 };
			const main = capitalDrive(engine, [
				[0, -0.79, 0, 0.112],
				[0.214, -0.68, 0, 0.036],
				[0, -0.7, 0.19, 0.036],
				[0, -0.7, -0.19, 0.036]
			]);
			const slowing = retroDrive([
				[0.225, 0.685, 0, 0.016],
				[0.24, 0.55, 0, 0.012, true],
				[0.232, -0.41, 0, 0.012, true]
			]);
			const crown = (y: number) => hull.on(y, 90)[2];
			const corner = (z: number): ModelPart[] => {
				const pod = drum(
					[POD_X, z],
					POD.map(([y, r]) => [-0.935 + (y + 0.935) * pods, r])
				);
				const at = (y: number) => -0.935 + (y + 0.935) * pods;
				return [
					...pod.body('hull', { front: 0.84, back: 0.84, depth: 0.1 }),
					pod.hoop('crates', [at(-0.496), at(-0.39)], 0.002, gold),
					pod.hoop('faction', [at(-0.535), at(-0.522)], 0.003),
					...[-0.66, -0.74, -0.8, -0.86].map((y) =>
						pod.hoop('trim', [at(y - 0.007), at(y + 0.007)], 0.004)
					),
					pod.seam(at(-0.6), [0, 360]),
					...pod.louvre(6, [at(-0.73), at(-0.67)], [60, 120], near),
					pod.line(z > 0 ? 34 : -34, [at(-0.65), at(-0.54)]),
					beam('plating', [0.13, -0.5, z * 0.45], [POD_X, -0.56, z], 0.026, 0.02, MIRROR, 0.6),
					beam('plating', [0.12, -0.64, z * 0.45], [POD_X, -0.65, z], 0.022, 0.018, MIRROR, 0.6),
					beam('trim', [0.13, -0.5, z * 0.45], [POD_X, -0.65, z], 0.007, 0.007, nearBoth),
					beam('trim', [0.1, -0.76, z * 0.4], [POD_X - 0.02, -0.7, z], 0.007, 0.007, nearBoth)
				];
			};
			const [from, to] = [0.14 - 0.35 * dome, 0.14 + 0.35 * dome];
			return {
				parts: [
					...hull.body('hull'),
					...framedGlass(hull, [0.9, 0.955], [34, 85], [4, 5], { edge: 0.004 }),
					...framedGlass(hull, [0.82, 0.885], [18, 85], [5, 8], { edge: 0.004 }),
					...framedGlass(hull, [0.73, 0.8], [12, 40], [5, 5], { edge: 0.004 }),
					...[0.81, 0.89].map((y) => hull.seam(y, [-90, 270])),
					hull.line(4, [0.68, 0.94], MIRROR),
					hull.plate('hull', [0.74, 0.8], [-30, -6], 0.005, MIRROR),
					hull.patch('plating', [-0.6, 0.65], [246, 294], 0.002),
					...[0.52, 0.24, -0.04, -0.3, -0.52].map((y) => hull.seam(y, [-90, 270])),
					...[37, -39].map((angle) => hull.line(angle, [-0.6, 0.65], MIRROR)),
					...[5.5, -5.5].map((angle) =>
						hull.plate('hull', [-0.62, 0.66], [angle - 0.8, angle + 0.8], 0.008, MIRROR)
					),
					hull.patch('faction', [-0.6, 0.65], [-41.5, -39.5], 0.003, MIRROR),
					...cabins(hull),
					...lifeboats(hull),
					...cockpit(),
					hull.plate('plating', [-0.185, 0.035], [21.5, 35.5], 0.004, MIRROR),
					...steps(4).map((at) =>
						hull.plate('glass', [-0.173 + at * 0.17, -0.147 + at * 0.17], [23.5, 33.5], 0.007, {
							...MIRROR,
							...LIT
						})
					),
					...sunDeck(hull, [from, to]),
					hull.hoop('crates', [0.663, 0.676], 0.005, gold),
					hull.hoop('crates', [0.65, 0.655], 0.004, gold),
					hull.hoop('crates', [-0.655, -0.635], 0.006, gold),
					...scrollwork(hull, [-0.36, 0.06], -0.004, 0.036, 7),
					...scrollwork(hull, [0.46, 0.17], -0.004, 0.032, 6),
					...form(
						[
							[0.685, 0.023, 0.023, 0, -0.023, 0.8],
							[0.64, 0.027, 0.026, 0, -0.026, 0.8],
							[0.53, 0.02, 0.016, 0, -0.016, 0.9],
							[0.48, 0.004, 0.003, 0, -0.003]
						],
						0.222
					).body('hull'),
					...(
						[
							[-0.44, 0.3, 0.26, 0.14],
							[-0.44, 0.24, 0.21, 0.162],
							[-0.45, 0.17, 0.16, 0.182]
						] as const
					).flatMap(([y, w, l, top]) => [
						block('hull', [0, y, top - 0.02], [w, l, 0.04], { bevel: 0.004 }),
						block('windows', [0, y, top - 0.008], [w + 0.001, l * 0.86, 0.007], {
							...LIT,
							surface: 'ports'
						}),
						block('windows', [0, y, top - 0.008], [w * 0.86, l + 0.001, 0.007], {
							...LIT,
							surface: 'ports'
						})
					]),
					block('plating', [0, -0.44, 0.182], [0.12, 0.13, 0.012], { bevel: 0.003 }),
					...form([
						[-0.4, 0.04, 0.198, 0.18, 0.17, 0.6],
						[-0.5, 0.04, 0.198, 0.18, 0.17, 0.6]
					]).works(213, 14, [-0.49, -0.41], [40, 140], 0.014),
					block('trim', [0, -0.45, 0.2], [0.03, 0.03, 0.03], { bevel: 0.005 }),
					...stern.body('plating'),
					...[-0.68, -0.735, -0.79].map((y) => stern.hoop('trim', [y - 0.007, y + 0.007], 0.007)),
					...stern.works(215, 26, [-0.78, -0.65], [-80, 80], 0.022, MIRROR),
					...[20, 70, 110, 160, 200, 250, 290, 340].map((angle) =>
						beam(
							'trim',
							hull.on(-0.655, angle, -0.02),
							stern.on(-0.815, angle, 0.004),
							0.006,
							0.006,
							near
						)
					),
					...corner(POD_Z),
					...corner(-POD_Z),
					...drum(
						[0.214, 0],
						[
							[-0.5, 0.006],
							[-0.54, 0.028],
							[-0.62, 0.04],
							[-0.68, 0.034]
						]
					).body('hull'),
					...[0.19, -0.19].flatMap((z) =>
						drum(
							[0, z],
							[
								[-0.54, 0.006],
								[-0.58, 0.028],
								[-0.65, 0.04],
								[-0.7, 0.034]
							]
						).body('hull')
					),
					...main.nozzles,
					...slowing.nozzles,
					mast([0.03, -0.38, crown(-0.38)], 0.09, MIRROR),
					...lamps(POD_X + 0.088, -0.5, POD_Z, 0.35)
				],
				turning: [
					{
						parts: drum(
							[0, 0.236],
							[
								[-0.425, 0.048],
								[-0.434, 0.04],
								[-0.446, 0.022],
								[-0.452, 0.006]
							]
						).body('trim', { front: 0.94, depth: 0.012 }),
						at: [0, -0.45],
						speed: 0.4
					}
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.12, 0.64, -0.19),
					turrets: pair(POD_X, -0.52, POD_Z + 0.088)
				}
			};
		}
	}
};
