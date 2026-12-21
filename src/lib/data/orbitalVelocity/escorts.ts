import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import {
	barrel,
	dressed,
	drum,
	form,
	hose,
	lamps,
	near,
	steps,
	tailFin,
	type Form
} from './hullForms';
import {
	block,
	engineType,
	FINS,
	mast,
	MIRROR,
	pair,
	retroDrive,
	type ShipDesign
} from './shipParts';
import { beam, blend } from './solidParts';
import { armored, husk, type Section } from './structures';

type Span = [number, number];

/** A command tower with a wraparound window, a roof deck and masts. `y` is its middle and `z` its foot. */
export function tower(
	y: number,
	z: number,
	[wide, long, high]: [number, number, number]
): ModelPart[] {
	const [w, l] = [wide / 2, long / 2];
	const base = form([
		[y + l * 1.25, w * 0.5, z + high * 0.12, z, z - 0.03, 0.75],
		[y + l * 0.85, w * 0.88, z + high * 0.5, z, z - 0.03, 0.62],
		[y - l * 0.6, w, z + high * 0.56, z, z - 0.03, 0.58],
		[y - l * 1.1, w * 0.72, z + high * 0.3, z, z - 0.03, 0.7]
	]);
	const deck = form([
		[y + l * 0.72, w * 0.52, z + high * 0.72, z + high * 0.5, z + high * 0.34, 0.75],
		[y + l * 0.55, w * 0.72, z + high * 0.86, z + high * 0.5, z + high * 0.3, 0.62],
		[y - l * 0.35, w * 0.78, z + high * 0.9, z + high * 0.5, z + high * 0.3, 0.58],
		[y - l * 0.75, w * 0.52, z + high * 0.76, z + high * 0.5, z + high * 0.34, 0.7]
	]);
	const roof = z + high * 0.9;
	const panes = Math.round(14 + long * 20);
	return [
		...base.body('hull'),
		base.hoop('faction', [y - l * 0.72, y - l * 0.58], 0.004),
		...base.works(Math.round(y * 100) + 200, 8, [y - l * 0.9, y + l * 0.6], [20, 60], high * 0.13, {
			...MIRROR
		}),
		...deck.body('plating'),
		...deck.windows(panes, [y - l * 0.6, y + l * 0.5], [14, 34], MIRROR),
		// The windows across the front.
		...steps(6).map((share) => {
			const across = blend(-0.4, 0.4, share) * w;
			return block(
				'windows',
				[across, y + l * 0.67 - Math.abs(across) * 0.35, z + high * 0.68],
				[w * 0.095, 0.012, high * 0.1],
				{ light: 'steady' }
			);
		}),
		block('hull', [0, y - l * 0.1, roof], [w * 1.1, l * 0.75, high * 0.09], {
			bevel: high * 0.03,
			front: [0.8, 0.8]
		}),
		mast([-w * 0.42, y - l * 0.4, roof - 0.01], high * 0.75),
		mast([w * 0.5, y - l * 0.3, roof - 0.01], high * 0.45),
		// A dish on a post.
		beam('trim', [w * 0.12, y - l * 0.3, roof], [w * 0.12, y - l * 0.3, roof + high * 0.24], 0.004),
		...drum(
			[w * 0.12, roof + high * 0.28],
			[
				[y - l * 0.18, high * 0.17],
				[y - l * 0.24, high * 0.13],
				[y - l * 0.32, high * 0.03]
			]
		).body('trim', { front: 0.86, depth: l * 0.1 })
	];
}

/** Raised armor in a row along a hull, with gaps between the slabs. */
const slabbed = (hull: Form, count: number, [back, front]: Span, angles: Span, lift: number) =>
	Array.from({ length: count }, (_, i) =>
		hull.plate(
			'hull',
			[blend(back, front, (i + 0.04) / count), blend(back, front, (i + 0.96) / count)],
			angles,
			lift
		)
	);

/** Side armor for a gun housing at `z`: three stepped plates with bolts, a hatch and a stripe. */
function cheek(z: number): ModelPart[] {
	return [0.43, 0.29, 0.15].flatMap((y, i): ModelPart[] => {
		const tall = 0.068 - i * 0.004;
		return [
			...husk('hull', [
				[y + 0.066, 0.31, 0.334, z - tall * 0.7, z + tall * 0.7],
				[y + 0.04, 0.31, 0.35, z - tall, z + tall],
				[y - 0.054, 0.31, 0.354, z - tall, z + tall],
				[y - 0.066, 0.31, 0.344, z - tall * 0.86, z + tall * 0.86]
			]),
			block(i === 1 ? 'accent' : 'plating', [0.354, y - 0.006, z], [0.008, 0.07, tall * 0.9], {
				...MIRROR,
				bevel: 0.002
			}),
			block('nozzles', [0.358, y - 0.006, z], [0.006, 0.044, tall * 0.42], { ...MIRROR, ...near }),
			...[-1, 1].flatMap((dy) =>
				[-1, 1].map((dz) =>
					block(
						'trim',
						[0.353, y - 0.006 + dy * 0.044, z + dz * tall * 0.74],
						[0.008, 0.008, 0.008],
						{ ...MIRROR, ...near }
					)
				)
			)
		];
	});
}

export const CORVETTE: ShipDesign = {
	id: 'corvette',
	name: 'Corvette',
	maker: 'corran',
	tier: 4,
	description: 'A small warship: armored sides, a hammer-shaped bow and a crew of a dozen.',
	model: {
		details: {
			engine: engineType('Bells'),
			armor: { label: 'Side armor', min: 0.6, max: 1.5, step: 0.05, start: 1 },
			bow: { label: 'Bow width', min: 0.6, max: 1.5, step: 0.05, start: 1 }
		},
		build: ({ engine, armor, bow }) => {
			const side = 0.21 + 0.09 * armor;
			const hull = form([
				[0.62, 0.13, 0.1, 0, -0.11, 0.7],
				[0.42, 0.14, 0.112, 0, -0.12, 0.64],
				[0.3, 0.175, 0.142, 0, -0.148, 0.62],
				[0.12, 0.21, 0.16, 0, -0.162, 0.6],
				[-0.3, 0.216, 0.164, 0, -0.164, 0.58],
				[-0.66, 0.212, 0.16, 0, -0.16, 0.6],
				[-0.8, 0.2, 0.146, 0, -0.146, 0.66],
				[-0.86, 0.175, 0.12, 0, -0.12, 0.74]
			]);
			const head = form([
				[0.985, 0.12 * bow, -0.03, -0.05, -0.085, 0.8],
				[0.95, 0.19 * bow, 0.012, -0.04, -0.105, 0.68],
				[0.86, 0.262 * bow, 0.066, -0.02, -0.126, 0.58],
				[0.74, 0.306 * bow, 0.108, 0, -0.134, 0.54],
				[0.64, 0.3 * bow, 0.118, 0, -0.13, 0.55],
				[0.57, 0.22 * bow, 0.102, 0, -0.112, 0.62]
			]);
			const w = 0.092 * armor;
			const belt = form(
				[
					[0.31, w * 0.3, 0.05, -0.01, -0.08, 0.75],
					[0.22, w * 0.72, 0.098, -0.01, -0.12, 0.6],
					[0, w, 0.128, -0.01, -0.146, 0.52],
					[-0.45, w, 0.13, -0.01, -0.148, 0.5],
					[-0.62, w * 0.86, 0.112, -0.01, -0.13, 0.56],
					[-0.7, w * 0.6, 0.08, -0.01, -0.1, 0.66]
				],
				side
			);
			const main = capitalDrive(engine, [
				[0.21, -0.86, 0, 0.085],
				[0, -0.86, 0.02, 0.06]
			]);
			return {
				parts: [
					...dressed(
						{
							front: [
								[0.2, -0.1, -0.02],
								[0.46, -0.38, -0.022],
								[0.7, -0.54, -0.026]
							],
							back: [
								[0.2, -0.76, -0.02],
								[0.46, -0.74, -0.022],
								[0.7, -0.76, -0.026]
							],
							thick: [0.062, 0.024]
						},
						{ marked: 0.17, seed: 151, flap: [0.42, 0.78] }
					),
					...hull.body('hull'),
					...hull.plates(153, [-0.78, 0.26], [44, 74], [9, 1], MIRROR),
					hull.patch('plating', [-0.8, 0.56], [215, 325], 0.004),
					// The neck, ribbed and full of plumbing.
					...steps(4).map((share) => {
						const y = 0.35 + share * 0.2;
						return hull.hoop('trim', [y - 0.009, y + 0.009], 0.014);
					}),
					...[38, 52, 128, 142].map((angle) =>
						hose(
							'nozzles',
							[0.26, 0.32, 0.45, 0.58, 0.64].map((y, i) =>
								hull.on(Math.min(0.62, y), angle, i % 4 ? 0.018 : 0.004)
							),
							0.01,
							near
						)
					),
					...head.body('hull'),
					...head.plates(155, [0.62, 0.9], [14, 74], [2, 4], MIRROR),
					head.hoop('accent', [0.61, 0.645], 0.01),
					head.hoop('plating', [0.935, 0.98], 0.006),
					...head.louvre(3, [0.68, 0.78], [40, 58], MIRROR),
					head.plate('plating', [0.66, 0.9], [80, 100], 0.016),
					...head.windows(8, [0.7, 0.88], [6, 14], MIRROR),
					// Torpedo doors across the bow.
					...[0.3, 0.62].map((share) =>
						block('nozzles', [0.19 * bow * share, 0.972, -0.062], [0.045 * bow, 0.035, 0.026], {
							...MIRROR,
							bevel: 0.006
						})
					),
					...belt.body('plating'),
					...slabbed(belt, 5, [-0.56, 0.18], [-54, 54], 0.013),
					belt.patch('faction', [-0.09, 0.03], [-54, 54], 0.0155),
					...belt.works(157, 14, [-0.56, 0.16], [66, 98], 0.03),
					belt.hoop('trim', [-0.655, -0.63], 0.007),
					hose(
						'trim',
						[0.1, -0.05, -0.3, -0.5, -0.58].map((y, i) => belt.on(y, 112, i % 4 ? 0.012 : 0)),
						0.009
					),
					// Raised decks fore and aft of the bridge.
					...form([
						[0.27, 0.07, 0.15, 0.1, 0, 0.75],
						[0.2, 0.118, 0.188, 0.1, 0, 0.6],
						[0, 0.128, 0.198, 0.1, 0, 0.58],
						[-0.08, 0.1, 0.185, 0.1, 0, 0.65]
					]).body('plating'),
					...form([
						[-0.44, 0.1, 0.18, 0.1, 0, 0.65],
						[-0.5, 0.145, 0.206, 0.1, 0, 0.58],
						[-0.74, 0.14, 0.2, 0.1, 0, 0.58],
						[-0.82, 0.09, 0.16, 0.1, 0, 0.7]
					]).body('plating'),
					...hull.louvre(6, [-0.74, -0.52], [60, 120]).map((part) => ({
						...part,
						skin: part.skin.map((row) =>
							row.map(([x, y, z]): [number, number, number] => [x, y, z + 0.044])
						)
					})),
					...tower(-0.26, 0.15, [0.25, 0.34, 0.2]),
					...hull.works(159, 16, [-0.76, 0.2], [48, 62], 0.034, MIRROR),
					...hull.windows(6, [0.1, 0.3], [18, 26], MIRROR),
					hull.hoop('plating', [-0.85, -0.79], 0.012),
					...main.nozzles,
					...lamps(0.705, -0.62, -0.025, 0.7)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.25 * bow, 0.8, -0.06), ...pair(side, 0.2, 0.1)],
					turrets: [
						[0, 0.08, 0.198],
						...pair(Math.max(0.46, side + 0.092 * armor + 0.05), -0.62, 0.014)
					]
				}
			};
		}
	}
};

export const DESTROYER: ShipDesign = {
	id: 'destroyer',
	name: 'Destroyer',
	maker: 'corran',
	tier: 5,
	description: 'Four long guns with a reactor and a crew attached. Point the front at the problem.',
	model: {
		colors: {
			hull: [0.17, 0.168, 0.16],
			plating: [0.085, 0.087, 0.095],
			trim: [0.27, 0.265, 0.25]
		},
		details: {
			engine: engineType('Clusters'),
			barrels: { label: 'Barrel length', min: 0.5, max: 1.2, step: 0.05, start: 1 },
			tanks: { label: 'Reactor drums', min: 1, max: 4, step: 1, start: 3 },
			fins: FINS
		},
		build: ({ engine, barrels, tanks, fins }) => {
			const pitch = 0.6 / tanks;
			const muzzle = 0.45 + 0.5 * barrels;
			const drumY = 0.02 - pitch * (Math.floor(tanks / 2) + 0.5);
			const fore = form([
				[0.62, 0.05, 0.03, -0.01, -0.05, 0.8],
				[0.57, 0.105, 0.115, 0, -0.1, 0.68],
				[0.42, 0.144, 0.182, 0.01, -0.144, 0.6],
				[0.2, 0.162, 0.212, 0.02, -0.158, 0.56],
				[0.08, 0.16, 0.21, 0.02, -0.158, 0.56],
				[0.03, 0.13, 0.17, 0.02, -0.13, 0.65]
			]);
			const stern = form([
				[-0.59, 0.115, 0.12, 0, -0.115, 0.7],
				[-0.64, 0.166, 0.164, 0, -0.16, 0.6],
				[-0.82, 0.172, 0.166, 0, -0.164, 0.58],
				[-0.91, 0.14, 0.132, 0, -0.13, 0.68]
			]);
			const main = capitalDrive(engine, [
				[0, -0.9, 0, 0.09],
				[0.2, -0.82, -0.02, 0.05]
			]);
			const slowing = retroDrive([
				[0.07, 0.6, 0.02, 0.016],
				[0.335, 0.22, -0.01, 0.014, true]
			]);
			return {
				parts: [
					...fore.body('hull'),
					...fore.plates(171, [0.08, 0.54], [18, 72], [5, 3], MIRROR),
					fore.hoop('accent', [0.5, 0.54], 0.008),
					fore.hoop('trim', [0.07, 0.1], 0.008),
					fore.patch('faction', [0.3, 0.48], [82, 98], 0.0085),
					...fore.windows(10, [0.12, 0.44], [22, 28], MIRROR),
					...fore.windows(10, [0.12, 0.44], [34, 40], MIRROR),
					...fore.works(173, 22, [0.1, 0.5], [54, 78], 0.026, MIRROR),
					// Gun housings, one above the other on each side.
					...[0.1, -0.12].flatMap((z): ModelPart[] => {
						const housing: Section[] = [
							[0.55, 0.196, 0.284, z - 0.046, z + 0.046],
							[0.49, 0.162, 0.32, z - 0.082, z + 0.082],
							[0.3, 0.152, 0.332, z - 0.092, z + 0.092],
							[0.09, 0.152, 0.332, z - 0.092, z + 0.092],
							[0.03, 0.18, 0.304, z - 0.066, z + 0.066]
						];
						const way = z > 0 ? 1 : -1;
						return [
							...husk('nozzles', housing, { cut: 0.36 }),
							...armored(['plating', 'plating', 'hull'], housing, 7, 0.006, {
								cut: 0.36,
								gap: 0.12
							}),
							...cheek(z),
							// A hood over the mantlet, and the housing's roof.
							block('hull', [0.24, 0.52, z + way * 0.062], [0.1, 0.1, 0.018], {
								...MIRROR,
								bevel: 0.005
							}),
							block('nozzles', [0.24, 0.32, z + way * 0.101], [0.09, 0.13, 0.008], MIRROR),
							...steps(5).map((share) =>
								block(
									'trim',
									[0.24, blend(0.27, 0.37, share), z + way * 0.106],
									[0.082, 0.009, 0.008],
									{ ...MIRROR, ...near }
								)
							),
							...[0.205, 0.275].map((x) =>
								block('plating', [x, 0.44, z + way * 0.098], [0.034, 0.044, 0.016], {
									...MIRROR,
									bevel: 0.004
								})
							),
							...[0.205, 0.275].map((x) =>
								block('trim', [x, 0.44, z + way * 0.108], [0.016, 0.02, 0.006], {
									...MIRROR,
									...near
								})
							),
							// The mantlet: collars that step down onto the barrel.
							...husk('trim', [
								[0.572, 0.202, 0.278, z - 0.038, z + 0.038],
								[0.54, 0.194, 0.286, z - 0.046, z + 0.046]
							]),
							...husk('nozzles', [
								[0.596, 0.21, 0.27, z - 0.03, z + 0.03],
								[0.57, 0.21, 0.27, z - 0.03, z + 0.03]
							]),
							...[-1, 1].flatMap((dx) =>
								[-1, 1].map((dz) =>
									block('hull', [0.24 + dx * 0.034, 0.574, z + dz * 0.034], [0.012, 0.012, 0.012], {
										...MIRROR,
										...near
									})
								)
							),
							...barrel([0.24, 0.5, z], 0.48 * barrels, 0.088),
							// Cooling fins along the sleeve, and a boxed muzzle brake.
							...steps(6).map((share) =>
								block('plating', [0.24, blend(0.61, 0.69, share), z], [0.085, 0.006, 0.085], {
									...MIRROR,
									...near,
									round: true
								})
							),
							block('plating', [0.24, 0.47 + 0.48 * barrels, z], [0.074, 0.05, 0.05], {
								...MIRROR,
								bevel: 0.01
							}),
							...[-0.011, 0.011].map((dy) =>
								block(
									'nozzles',
									[0.24, 0.47 + 0.48 * barrels + dy, z],
									[0.078, 0.009, 0.03],
									MIRROR
								)
							),
							// Recoil cylinders beside each barrel.
							...[-0.038, 0.038].flatMap((dx) =>
								drum(
									[0.24 + dx, z + 0.05],
									[
										[0.68, 0.008],
										[0.66, 0.012],
										[0.52, 0.012]
									]
								).body('plating', {}, near)
							)
						];
					}),
					// An open frame with the reactor drums inside.
					block('plating', [0, -0.28, 0], [0.12, 0.72, 0.12], { bevel: 0.025 }),
					...Array.from({ length: tanks }, (_, i): ModelPart[] => {
						const y = 0.02 - pitch * (i + 0.5);
						const long = pitch / 2 - 0.018;
						const cap = Math.min(0.05, long * 0.45);
						const tank = drum(
							[0, 0.03],
							[
								[y + long, 0.07],
								[y + long - cap * 0.35, 0.125],
								[y + long - cap, 0.158],
								[y - long + cap, 0.158],
								[y - long + cap * 0.35, 0.125],
								[y - long, 0.07]
							]
						);
						const ring = (share: number, wide: number) =>
							tank.hoop('trim', [y + long * share - wide, y + long * share + wide], 0.007);
						return [
							...tank.body('hull'),
							ring(0.52, 0.008),
							ring(-0.52, 0.008),
							// A glowing inspection slot, and coils around the middle.
							tank.patch('nozzles', [y - long * 0.4, y + long * 0.4], [-20, 200], 0.004),
							...steps(4).map((share) => {
								const at = y + long * blend(-0.32, 0.32, share);
								return tank.plate('plating', [at - 0.007, at + 0.007], [-18, 198], 0.013, near);
							}),
							tank.plate('plating', [y - long * 0.55, y + long * 0.55], [80, 100], 0.024),
							tank.patch('windows', [y - long * 0.3, y + long * 0.3], [87, 93], 0.028, {
								light: 'steady'
							})
						];
					}).flat(),
					...[0.085, -0.13].map((z) =>
						beam('plating', [0.225, 0.08, z], [0.225, -0.64, z], 0.02, 0.02, MIRROR)
					),
					...Array.from({ length: 6 }, (_, i) => {
						const [a, b] = [0.04 - i * 0.112, 0.04 - (i + 1) * 0.112];
						const flip = i % 2 ? -1 : 1;
						return [
							beam(
								'trim',
								[0.225, a, flip > 0 ? 0.085 : -0.13],
								[0.225, b, flip > 0 ? -0.13 : 0.085],
								0.009,
								0.009,
								MIRROR
							),
							beam('plating', [0.225, a, -0.13], [0.225, a, 0.085], 0.012, 0.012, MIRROR)
						];
					}).flat(),
					...[0.03, -0.6].map((y) =>
						block('plating', [0.13, y, 0], [0.22, 0.05, 0.2], { ...MIRROR, bevel: 0.02 })
					),
					hose(
						'trim',
						[
							[0.1, 0.06, 0.18],
							[0.12, -0.04, 0.205],
							[0.12, -0.5, 0.205],
							[0.1, -0.64, 0.16]
						],
						0.011,
						MIRROR
					),
					...stern.body('hull'),
					...stern.plates(181, [-0.86, -0.64], [8, 64], [3, 2], MIRROR),
					stern.hoop('accent', [-0.74, -0.71], 0.009),
					...stern.louvre(4, [-0.86, -0.76], [72, 108]),
					...stern.works(183, 14, [-0.86, -0.64], [40, 66], 0.026, MIRROR),
					block('plating', [0.19, -0.79, -0.02], [0.12, 0.12, 0.11], { ...MIRROR, bevel: 0.025 }),
					...tower(0.14, 0.2, [0.17, 0.2, 0.14]),
					...tailFin(0.4 * fins, {
						z: 0.15,
						rear: -0.9,
						front: -0.58,
						sweep: 0.18,
						thick: 0.024,
						seed: 185
					}),
					// The lower fins, angled down like wings.
					...dressed(
						{
							front: [
								[0.12, -0.56, -0.07],
								[0.16 + 0.17 * fins, -0.73, -0.19],
								[0.2 + 0.36 * fins, -0.84, -0.32]
							],
							back: [
								[0.12, -0.89, -0.07],
								[0.16 + 0.17 * fins, -0.92, -0.19],
								[0.2 + 0.36 * fins, -0.99, -0.32]
							],
							thick: [0.03, 0.014]
						},
						{ marked: 0.24, seed: 187 }
					),
					...main.nozzles,
					...slowing.nozzles,
					...lamps(0.337, 0.3, 0.1, 0.55)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: [...pair(0.24, muzzle, 0.1), ...pair(0.24, muzzle, -0.12)],
					turrets: [
						[0, 0.39, fore.on(0.39, 90)[2] + 0.004],
						[0, drumY, 0.216],
						...pair(0.24, 0.16, 0.203),
						...pair(0.21, -0.77, 0.036)
					]
				}
			};
		}
	}
};
