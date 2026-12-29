import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import { barrel, drum, form, hose, lamps, LIT, near, steps } from './hullForms';
import { CARGO, levels, onSide } from './loads';
import { heap } from './miningParts';
import { block, engineType, GLASS, mast, MIRROR, pair, type ShipDesign } from './shipParts';
import { prismHull } from './prismHull';
import { beam, solid, type Point } from './solidParts';

const TURN = Math.PI * 2;

export const MINER: ShipDesign = {
	id: 'miner',
	name: 'Miner',
	maker: 'hallam',
	tier: 3,
	description: 'A grinder with a ship behind it. Rocks go in the front, gravel goes in the tanks.',
	model: {
		colors: { otherCrates: [0.16, 0.135, 0.11] },
		details: {
			engine: engineType('Clusters'),
			mouth: { label: 'Mouth size', min: 0.7, max: 1.25, step: 0.05, start: 1 },
			tanks: { label: 'Rows of tanks', min: 1, max: 4, step: 1, start: 3 },
			...CARGO.details
		},
		capacity: CARGO.capacity,
		build: ({ engine, mouth, tanks, load, seed }) => {
			const full = levels({ load, seed }, tanks * 2);
			const r = 0.42 * mouth;
			const high = 0.78;
			const maw = drum(
				[0, 0],
				[
					[0.72, r * 1.05],
					[0.68, r * 1.08],
					[0.5, r * 1.04],
					[0.34, r * 0.98],
					[0.26, r * 0.86],
					[0.16, r * 0.62],
					[0.08, r * 0.45]
				],
				high
			);
			const on = (angle: number, share: number, y: number): Point => [
				Math.cos(angle) * r * share,
				y,
				Math.sin(angle) * r * share * high
			];
			/** A cutting tooth on the rim, hooked inward. */
			const tooth = (i: number): ModelPart[] => {
				const angle = ((i + 0.5) / 16) * TURN;
				const wide = 0.075;
				const across = (share: number, y: number, half: number): Point[] => [
					on(angle - half, share, y),
					on(angle + half, share, y)
				];
				return [
					solid(
						'trim',
						[...across(1.1, 0.67, wide), ...across(0.92, 0.67, wide).reverse()],
						[...across(1.0, 0.8, wide * 0.45), ...across(0.93, 0.8, wide * 0.45).reverse()]
					),
					solid(
						'plating',
						[...across(1.13, 0.62, wide * 1.2), ...across(1.0, 0.62, wide * 1.2).reverse()],
						[...across(1.12, 0.7, wide * 1.1), ...across(1.0, 0.7, wide * 1.1).reverse()],
						near
					)
				];
			};
			const pitch = 0.78 / tanks;
			const half = Math.min(0.135, pitch * 0.45);
			const keel = form([
				[0.2, 0.17, 0.15, 0, -0.15, 0.7],
				[0.05, 0.155, 0.15, 0, -0.15, 0.6],
				[-0.5, 0.155, 0.15, 0, -0.15, 0.6],
				[-0.8, 0.17, 0.16, 0, -0.15, 0.65]
			]);
			const stern = form([
				[-0.63, 0.3, 0.145, 0, -0.14, 0.62],
				[-0.67, 0.35, 0.175, 0, -0.17, 0.55],
				[-0.8, 0.36, 0.18, 0, -0.175, 0.55],
				[-0.86, 0.32, 0.155, 0, -0.15, 0.62]
			]);
			const cabin = prismHull([
				[-0.36, 0.05, 0.27, 0.22, 0.3],
				[-0.38, 0.072, 0.305, 0.22, 0.3],
				[-0.42, 0.075, 0.31, 0.22, 0.3],
				[-0.55, 0.075, 0.31, 0.22, 0.3],
				[-0.57, 0.062, 0.29, 0.22, 0.3]
			]);
			const main = capitalDrive(engine, [
				[0.17, -0.82, 0.02, 0.1],
				[0.42, -0.74, -0.04, 0.06]
			]);
			return {
				parts: [
					...maw.body('hull', { front: 0.84, depth: 0.36 }),
					maw.hoop('plating', [0.64, 0.7], 0.012),
					maw.hoop('trim', [0.52, 0.55], 0.016),
					maw.hoop('faction', [0.42, 0.49], 0.007),
					maw.hoop('trim', [0.34, 0.37], 0.016),
					...maw.plates(131, [0.2, 0.62], [0, 360], [2, 14]),
					// Rams that push the cutting ring forward.
					...steps(8)
						.slice(1)
						.flatMap((turn) => {
							const angle = turn * TURN + 0.2;
							return [
								beam('plating', on(angle, 1.09, 0.3), on(angle, 1.11, 0.5), 0.024),
								beam('trim', on(angle, 1.11, 0.48), on(angle, 1.12, 0.64), 0.013)
							];
						}),
					...Array.from({ length: 16 }, (_, i) => tooth(i)).flat(),
					// The grinder: a spiked cone in the throat, with blades around it.
					...drum(
						[0, 0],
						[
							[0.7, 0.004],
							[0.62, 0.05],
							[0.5, 0.1],
							[0.38, 0.13]
						],
						1
					).body('plating'),
					...Array.from({ length: 6 }, (_, i) => {
						const angle = (i / 6) * TURN;
						const [a, b] = [angle, angle + 0.42];
						return solid(
							'trim',
							[
								on(a, 0.12, 0.6),
								on(a, 0.2, 0.42),
								on(a + 0.12, 0.2, 0.4),
								on(a + 0.12, 0.12, 0.58)
							],
							[on(b, 0.8, 0.52), on(b, 0.8, 0.42), on(b + 0.1, 0.8, 0.4), on(b + 0.1, 0.8, 0.5)]
						);
					}),
					// Work lights inside the mouth.
					...[0.7, 1.2, 1.94, 2.44].map((angle) =>
						beam('windows', on(angle, 0.82, 0.6), on(angle, 0.82, 0.64), 0.016, 0.016, LIT)
					),
					...keel.body('plating'),
					...keel.plates(133, [-0.6, 0.1], [40, 78], [6, 1], MIRROR),
					// Square hoppers of gravel on each side, with a feed chute to each.
					...Array.from({ length: tanks }, (_, i): ModelPart[] => {
						const y = 0.1 - pitch * (i + 0.5);
						const long = pitch / 2 - 0.018;
						const hopper = prismHull(
							[
								[y + long, half, 0.11, -0.13, 0.22],
								[y - long, half, 0.11, -0.13, 0.22]
							],
							0.31
						);
						return [
							...hopper.body('crates'),
							hopper.panel('nozzles', [y - long * 0.84, y + long * 0.84], 0, [0.1, 0.9], 0.003),
							...[1, -1].flatMap((side, n) => {
								const level = full[i * 2 + n];
								if (!level) return [];
								const [wide, deep] = [half * 0.68, long * 0.8];
								return onSide(
									heap(
										151 + i + seed + n,
										[0.31 - wide, 0.31 + wide],
										[y - deep, y + deep],
										0.094 + 0.014 * level,
										0.034 * level,
										0.026,
										Math.round(((wide * deep) / 0.00026) * (0.4 + 0.6 * level))
									),
									side
								);
							}),
							...[-1, 1].flatMap((s) => [
								block(
									'trim',
									[0.31 + s * half * 0.76, y, 0.114],
									[0.014, long * 1.76, 0.02],
									MIRROR
								),
								block(
									'trim',
									[0.31, y + s * long * 0.86, 0.114],
									[half * 1.56, 0.014, 0.02],
									MIRROR
								)
							]),
							...hopper.ribs(
								'trim',
								3,
								[y - long * 0.85, y + long * 0.85],
								2,
								[0, 1],
								0.012,
								0.006
							),
							...hopper.ribs('trim', 2, [y - long * 0.9, y + long * 0.9], 0, [0, 1], 0.01, 0.006),
							hopper.panel('otherCrates', [y - long * 0.3, y + long * 0.3], 2, [0.1, 0.3], 0.007),
							block('nozzles', [0.31, y, -0.14], [half * 1.2, long * 0.7, 0.03], MIRROR),
							hose(
								'trim',
								[
									[0.31, y, 0.12],
									[0.24, y, 0.18],
									[0.16, y, 0.17]
								],
								0.014
							),
							block('plating', [0.2, y, -0.04], [0.06, long * 1.4, 0.1], MIRROR)
						];
					}).flat(),
					// The conveyor's feed lines along the keel.
					...[0, 1].map((n) =>
						hose(
							'trim',
							[
								[0.07 + n * 0.05, 0.26, 0.16],
								[0.09 + n * 0.045, 0.12, 0.175],
								[0.09 + n * 0.045, -0.3, 0.175],
								[0.09 + n * 0.045, -0.64, 0.16]
							],
							0.016,
							MIRROR
						)
					),
					...keel.works(135, 14, [-0.3, 0.08], [72, 108], 0.04),
					// The cab sits high at the back on a pedestal, glazed all round to watch the mouth.
					...form([
						[-0.34, 0.08, 0.2, 0.1, 0.05, 0.9],
						[-0.38, 0.11, 0.225, 0.1, 0.05, 0.9],
						[-0.6, 0.11, 0.235, 0.1, 0.05, 0.9],
						[-0.66, 0.09, 0.2, 0.1, 0.05, 0.9]
					]).body('hull'),
					...cabin.body('hull'),
					...[1, 2, 7].map((face) =>
						cabin.panel('glass', [-0.55, -0.385], face, [0.08, 0.92], 0.004, GLASS)
					),
					...[1, 2, 7].flatMap((face) =>
						[-0.5, -0.46, -0.42].map((y) =>
							cabin.panel('hull', [y - 0.004, y + 0.004], face, [0, 1], 0.007)
						)
					),
					block('glass', [0, -0.357, 0.272], [0.085, 0.006, 0.05], GLASS),
					block('hull', [0, -0.355, 0.272], [0.006, 0.01, 0.05]),
					cabin.panel('plating', [-0.53, -0.4], 0, [0.2, 0.8], 0.004),
					...[-1, 1].map((side) =>
						block('windows', [side * 0.03, -0.36, 0.285], [0.016, 0.01, 0.01], LIT)
					),
					mast([0.1, -0.6, 0.2], 0.2, MIRROR),
					...stern.body('hull'),
					stern.hoop('accent', [-0.79, -0.75], 0.009),
					...stern.louvre(3, [-0.74, -0.68], [50, 74], MIRROR),
					...stern.works(137, 10, [-0.84, -0.68], [100, 128], 0.035),
					block('plating', [0.42, -0.72, -0.04], [0.16, 0.1, 0.15], { ...MIRROR, bevel: 0.03 }),
					// Cutting lasers on arms either side of the mouth.
					...barrel([0.5 * mouth, 0.28, 0.02], 0.5, 0.06),
					block('plating', [0.46 * mouth, 0.34, 0.02], [0.14, 0.12, 0.08], {
						...MIRROR,
						bevel: 0.015
					}),
					...main.nozzles,
					...lamps(r * 1.1, 0.42, 0.06, 0.8)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.5 * mouth, 0.78, 0.02),
					turrets: [
						[0, 0.42, r * high + 0.012],
						[0, -0.75, 0.19]
					]
				}
			};
		}
	}
};
