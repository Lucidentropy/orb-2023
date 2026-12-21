import { capitalDrive } from './capitalParts';
import { cargoHold, holdPaint } from './cargoHold';
import { hallamPaint, lightPods, powerBay, wheelhouse, manifold } from './hallam';
import type { ModelPart } from '$lib/types/orbitalVelocity';
import {
	band,
	block,
	bridge,
	deckWindows,
	engineType,
	mast,
	MIRROR,
	pair,
	pipes,
	ribs,
	retroDrive,
	ROUND,
	sideLights,
	vents,
	windows,
	type ShipDesign
} from './shipParts';

export { BLOCKADE_RUNNER, CLIPPER, LINER } from './fastTraders';
export { MINER } from './miner';

export const LIGHT_FREIGHTER: ShipDesign = {
	id: 'light-freighter',
	name: 'Light freighter',
	maker: 'hallam',
	tier: 3,
	description: 'A compact hauler with detachable cargo pods locked to a central keel.',
	model: {
		colors: hallamPaint,
		details: {
			engine: engineType('Drums'),
			rows: { label: 'Pod pairs', min: 0, max: 5, step: 1, start: 3 },
			layers: { label: 'Pod layers', min: 1, max: 2, step: 1, start: 1 }
		},
		build: ({ engine, rows, layers }) => {
			const cab = block('hull', [0, 0.79, 0.02], [0.54, 0.36, 0.38], {
				front: [0.7, 0.55],
				drop: 0.06,
				bevel: 0.08
			});
			const stern = block('hull', [0, -0.79, 0], [0.88, 0.32, 0.44], {
				front: [0.82, 0.9],
				bevel: 0.1
			});
			const spine = block('plating', [0, -0.03, 0], [0.22, 1.46, 0.24], { bevel: 0.04 });
			const main = capitalDrive(engine, [
				[0.11, -0.92, 0, 0.075],
				[0.33, -0.92, 0, 0.095]
			]);
			return {
				parts: [
					spine,
					...ribs(spine, 6, 'trim', 0.02),
					...pipes(2, 0.035, [-0.6, 0.56], 0.14, 0.035),
					cab,
					band(cab, [0.02, 0.18], 'accent', 0.02),
					band(cab, [0.86, 1.01], 'plating', 0.015),
					...wheelhouse(0.414, 0.812, 0.168),
					...lightPods(rows, layers),
					...powerBay(0.285, 0.221, 0.124),
					// The cab's jaw, and the arms that carry its thrusters.
					block('plating', [0.2, 0.9, -0.1], [0.1, 0.22, 0.14], { front: [0.7, 0.5], ...MIRROR }),
					block('trim', [0.3, 0.72, 0.02], [0.08, 0.16, 0.16], { bevel: 0.02, ...MIRROR }),
					stern,
					band(stern, [0.3, 0.42], 'accent', 0.02),
					block('plating', [0, -0.78, 0.24], [0.44, 0.24, 0.07], { front: [0.9, 0.7] }),
					...vents(4, [0.12, 0.14], [-0.86, -0.7], 0.275),
					mast([0.18, -0.7, 0.26], 0.2, MIRROR),
					...main.nozzles,
					...sideLights(0.438, -0.72, 0, 0.43)
				],
				engines: main.engines,
				hardpoints: {
					guns: [[0, 0.94, 0.18], ...pair(0.28, 0.82, -0.04)],
					turrets: [
						[0, 0.66, 0.22],
						[0, -0.76, 0.28]
					]
				}
			};
		}
	}
};

export const TANKER: ShipDesign = {
	id: 'tanker',
	name: 'Tanker',
	maker: 'hallam',
	tier: 4,
	description: 'Rings of pressure tanks around one long pipe. Please don’t shoot near it.',
	model: {
		colors: hallamPaint,
		details: {
			engine: engineType('Clusters'),
			rows: { label: 'Rings of tanks', min: 2, max: 7, step: 1, start: 5 },
			around: { label: 'Tanks in each ring', min: 4, max: 8, step: 1, start: 6 }
		},
		build: ({ engine, rows, around }) => {
			const pitch = 1.14 / rows;
			const tanks = Array.from({ length: rows * around }, (_, i): ModelPart[] => {
				const row = i % rows;
				const angle = ((Math.floor(i / rows) + 0.5) / around) * Math.PI * 2;
				const size = Math.min(0.24, 1.35 / around);
				const tank = block(
					row % 3 === 1 ? 'otherCrates' : 'hull',
					[Math.cos(angle) * 0.24, 0.48 - pitch * (row + 0.5), Math.sin(angle) * 0.2],
					[size, pitch - 0.07, size],
					{ ...ROUND, segments: 20 }
				);
				return [
					tank,
					block(
						'plating',
						[tank.at[0], tank.at[1] + pitch / 2 - 0.02, tank.at[2]],
						[size, 0.04, size],
						{
							...ROUND,
							front: [0.7, 0.7]
						}
					),
					band(tank, [0.08, 0.18], 'plating', 0.009, { closeUp: true }),
					band(tank, [0.72, 0.85], 'crates', 0.012),
					band(tank, [0.88, 0.93], 'plating', 0.009, { closeUp: true }),
					block(
						'trim',
						[tank.at[0], tank.at[1] - (pitch - 0.07) / 2 - 0.012, tank.at[2]],
						[size * 0.66, 0.028, size * 0.66],
						{ ...ROUND, front: [1.44, 1.44], closeUp: true }
					)
				];
			}).flat();
			const cab = block('hull', [0, 0.82, 0.02], [0.3, 0.32, 0.24], {
				front: [0.5, 0.5],
				drop: 0.04,
				bevel: 0.06
			});
			const stern = block('hull', [0, -0.8, 0], [0.56, 0.26, 0.42], {
				front: [0.9, 0.9],
				bevel: 0.12
			});
			const main = capitalDrive(engine, [
				[0.17, -0.91, 0, 0.08],
				[0, -0.91, 0.1, 0.045]
			]);
			const slowing = retroDrive([
				[0.055, 0.99, -0.02, 0.016],
				[0.15, 0.74, -0.02, 0.016, true]
			]);
			return {
				parts: [
					block('plating', [0, 0, 0], [0.14, 1.5, 0.14], ROUND),
					...tanks,
					block('plating', [0, 0.54, 0], [0.5, 0.06, 0.44], { ...ROUND, front: [0.7, 0.7] }),
					block('trim', [0, 0.62, 0], [0.18, 0.12, 0.18], ROUND),
					cab,
					band(cab, [0.04, 0.18], 'accent', 0.014),
					band(cab, [0.86, 1.01], 'plating', 0.01),
					...deckWindows(cab, 7, 0.024, 0.026),
					block('plating', [0, 0.82, 0.125], [0.17, 0.2, 0.05], { front: [0.7, 0.4], drop: 0.04 }),
					...manifold(rows),
					...wheelhouse(0.215, 0.818, 0.148),
					stern,
					band(stern, [0.36, 0.5], 'accent', 0.016),
					...bridge([0, -0.76, 0.2], [0.24, 0.16, 0.17]),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.28, -0.76, 0, 0.38)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.12, 0.84, -0.08),
					turrets: [[0, 0.66, 0.14], ...pair(0.24, -0.8, 0.212)]
				}
			};
		}
	}
};

export const HEAVY_FREIGHTER: ShipDesign = {
	id: 'heavy-freighter',
	name: 'Heavy freighter',
	maker: 'hallam',
	tier: 4,
	description:
		'A small planet’s groceries, sealed in cells under one long ribcage. Plan your turns early.',
	model: {
		colors: holdPaint,
		details: {
			engine: engineType('Drums'),
			rows: { label: 'Rows of cargo', min: 0, max: 10, step: 1, start: 10 },
			layers: { label: 'Cargo layers', min: 2, max: 4, step: 1, start: 3 }
		},
		build: ({ engine, rows, layers }) => {
			const spine = block('plating', [0, 0, -0.113], [0.12, 1.6, 0.088], { bevel: 0.02 });
			const bow = block('hull', [0, 0.84, 0], [0.5, 0.26, 0.26], {
				front: [0.5, 0.55],
				drop: 0.03,
				bevel: 0.06
			});
			const stern = block('hull', [0, -0.8, 0.02], [0.8, 0.34, 0.34], {
				front: [0.9, 0.9],
				bevel: 0.07
			});
			const main = capitalDrive(engine, [
				[0, -0.95, 0.02, 0.05],
				[0.16, -0.95, 0.02, 0.07],
				[0.32, -0.95, 0.02, 0.05]
			]);
			const slowing = retroDrive([
				[0.1, 0.975, -0.03, 0.014],
				[0.235, 0.77, -0.03, 0.013, true]
			]);
			return {
				parts: [
					spine,
					...ribs(spine, 9, 'trim', 0.012),
					...pipes(2, 0.018, [-0.6, 0.7], -0.064, 0.022),
					bow,
					band(bow, [0.06, 0.16], 'accent', 0.012),
					band(bow, [0.88, 1.01], 'plating', 0.01),
					...deckWindows(bow, 9, 0.02, 0.03),
					...deckWindows(bow, 9, 0.012, -0.012),
					...cargoHold(rows, layers),
					...wheelhouse(0.343, 0.842, 0.112),
					...powerBay(0.256, 0.19, 0.148),
					stern,
					band(stern, [0.28, 0.36], 'accent', 0.012),
					band(stern, [0.7, 0.74], 'trim', 0.008),
					...bridge([0, -0.75, 0.18], [0.34, 0.15, 0.22]),
					...windows(6, 0.39, [-0.92, -0.68], 0.05, 0.014),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.42, -0.72, 0.02, 0.5),
					...sideLights(0.25, 0.8, 0, 0.5)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.1, 0.9, 0.075),
					turrets: [[0, 0.8, 0.12], ...pair(0.3, -0.78, 0.19)]
				}
			};
		}
	}
};
