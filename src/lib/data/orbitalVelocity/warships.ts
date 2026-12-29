import { capitalDrive, battleDeck, capacitor, cruiserDeck, dreadnoughtDeck } from './capitalParts';
import { dreadnoughtBelly } from './dreadnoughtBelly';
import { cruiserBelly } from './cruiserBelly';
import type { ModelPart } from '$lib/types/orbitalVelocity';
import { lightBar, PATROL_PAINT } from './patrolLook';
import { tilesOver } from './platedHull';
import { prismHull } from './prismHull';
import {
	band,
	block,
	bothSides,
	bridge,
	clutter,
	deckWindows,
	engineType,
	mast,
	MIRROR,
	pair,
	pipes,
	plate,
	ribs,
	retroDrive,
	ROUND,
	sideLights,
	slab,
	vents,
	windows,
	type ShipDesign
} from './shipParts';

export { CORVETTE } from './corvette';
export { DESTROYER } from './escorts';

export const BATTLECRUISER: ShipDesign = {
	id: 'battlecruiser',
	name: 'Battlecruiser',
	maker: 'corran',
	tier: 5,
	description:
		'The guns of a capital ship on a frame that’s mostly engine. It gets there first, and it’s armed.',
	model: {
		colors: {
			hull: [0.33, 0.33, 0.315],
			trim: [0.3, 0.295, 0.28],
			...PATROL_PAINT
		},
		finish: 1,
		details: {
			engine: engineType('Clusters'),
			segments: { label: 'Armor segments', min: 4, max: 9, step: 1, start: 6 },
			width: { label: 'Armor width', min: 0.7, max: 1.4, step: 0.05, start: 1 },
			tower: { label: 'Bridge height', min: 0.5, max: 1.8, step: 0.05, start: 1 }
		},
		build: ({ engine, segments, width, tower }) => {
			const pitch = 0.92 / segments;
			const x = 0.1 * width;
			const stern = block('hull', [0, -0.68, 0.01], [0.3, 0.46, 0.24], {
				front: [0.86, 0.84],
				bevel: 0.05
			});
			const sternHull = prismHull([
				[-0.45, 0.129, 0.111, -0.091, 0.36],
				[-0.91, 0.15, 0.13, -0.11, 0.36]
			]);
			// A hooked prow that hangs below the rest.
			const prow = prismHull([
				[0.97, 0.034, 0.045, -0.048, 0.4],
				[0.88, 0.087, 0.05, -0.05, 0.36],
				[0.7, 0.102, 0.05, -0.05, 0.36],
				[0.6, 0.058, 0.048, -0.05, 0.36]
			]);
			const roof = 0.145 + 0.07 * tower;
			/** A band around the prow and the raised deck on it, between two distances along them. */
			const prowBand = (color: ModelPart['color'], aft: number, fore: number) => {
				const over = (y: number) => 0.053 - ((y - 0.82) / 0.08) * 0.03;
				return [
					prow.band(color, [aft, fore], 0.004),
					plate(
						color,
						bothSides([
							[over(fore), fore],
							[over(aft), aft]
						]),
						[0.044, 0.069],
						{ top: 0.87 }
					)
				];
			};
			const main = capitalDrive(engine, [
				[0.075, -0.92, 0.01, 0.05],
				[0.2, -0.88, -0.01, 0.034]
			]);
			const slowing = retroDrive([
				[x * 0.86, 0.5, 0, 0.014],
				[0.245, -0.64, -0.01, 0.014, true]
			]);
			return {
				parts: [
					...prow.body('hull'),
					...tilesOver(prow.panel)(
						593,
						[0.615, 0.795],
						{ 0: 6, 1: 1, 2: 2, 3: 1, 5: 1, 6: 2, 7: 1 },
						'hull',
						0.03
					),
					...tilesOver(prow.panel)(
						599,
						[0.885, 0.965],
						{ 1: 1, 2: 2, 3: 1, 5: 1, 6: 2, 7: 1 },
						'hull',
						0.027
					),
					prow.panel('plating', [0.9, 0.968], 0, [0.04, 0.96], 0.002),
					prow.panel('glass', [0.906, 0.961], 0, [0.1, 0.9], 0.004, { gloss: 1 }),
					prow.panel('windows', [0.963, 0.9665], 0, [0.1, 0.9], 0.004, { light: 'steady' }),
					...prow.ribs('plating', 3, [0.92, 0.948], 0, [0.08, 0.92], 0.003, 0.005),
					slab(
						'plating',
						[
							[0.97, -0.02],
							[0.93, -0.17],
							[0.84, -0.17],
							[0.7, -0.04]
						],
						0,
						0.1
					),
					plate(
						'plating',
						bothSides([
							[0.02, 0.9],
							[0.05, 0.82],
							[0.055, 0.68]
						]),
						[0.045, 0.066],
						{ top: 0.85 }
					),
					...prowBand('faction', 0.826, 0.876),
					...prowBand('otherCrates', 0.802, 0.812),
					...windows(4, 0.1, [0.69, 0.79], 0.0, 0.008),

					// The spine, showing between the segments.
					block('trim', [0, 0.06, 0], [0.07, 1.14, 0.07], ROUND),
					...pipes(2, 0.03, [-0.46, 0.6], 0.03, 0.016),
					...Array.from({ length: segments }, (_, i): ModelPart[] => {
						const y = 0.5 - pitch * (i + 0.5);
						const wide = i % 2 ? 1 : 0.86;
						const striped = i === 1;
						const half = pitch * 0.41;
						const armor = prismHull(
							[
								[y + half, 0.054 * width, 0.069, -0.069, 0.42],
								[y + half - 0.007, 0.06 * width, 0.075, -0.075, 0.42],
								[y - half + 0.007, 0.06 * width, 0.075, -0.075, 0.42],
								[y - half, 0.054 * width, 0.069, -0.069, 0.42]
							],
							x * wide
						);
						return [
							...armor.body('hull'),
							...tilesOver(armor.panel)(
								601 + i,
								[y - half + 0.008, y + half - 0.008],
								{ 0: 4, 1: 1, 2: 3, 3: 1, 7: 1 },
								'hull',
								0.03
							),
							...(striped
								? [
										armor.band('faction', [y - pitch * 0.13, y + pitch * 0.33], 0.0045),
										armor.band('otherCrates', [y - pitch * 0.25, y - pitch * 0.18], 0.0045)
									]
								: [armor.band('plating', [y - pitch * 0.4, y - pitch * 0.3], 0.004)]),
							block('hull', [x * wide, y, 0.083], [0.08 * width, pitch * 0.6, 0.024], {
								front: [0.9, 0.8],
								mirror: true
							}),
							block(
								striped ? 'faction' : 'plating',
								[x * wide + 0.068 * width, y + pitch * 0.1, 0.0],
								[0.03, pitch * 0.46, 0.09],
								{ bevel: 0.01, mirror: true }
							),
							block('plating', [0, y, 0.055], [0.06, pitch * 0.5, 0.05], { front: [0.9, 0.7] }),
							...capacitor(x * wide, y, pitch, width, i)
						];
					}).flat(),
					...sternHull.body('hull'),
					...tilesOver(sternHull.panel)(
						617,
						[-0.9, -0.55],
						{ 0: 6, 1: 1, 2: 4, 3: 1, 5: 1, 6: 4, 7: 1 },
						'hull',
						0.034
					),
					...tilesOver(sternHull.panel)(619, [-0.488, -0.452], {
						0: 5,
						1: 1,
						2: 4,
						3: 1,
						5: 1,
						6: 4,
						7: 1
					}),
					sternHull.band('faction', [-0.53, -0.49], 0.004),
					sternHull.band('otherCrates', [-0.548, -0.54], 0.004),
					band(stern, [0.06, 0.12], 'trim', 0.01),
					plate(
						'plating',
						bothSides([
							[0.06, -0.48],
							[0.1, -0.56],
							[0.1, -0.86]
						]),
						[0.11, 0.15],
						{ top: 0.92 }
					),
					...bridge([0, -0.58, 0.145], [0.11, 0.12, 0.1 * tower]),
					// The bridge glass: a dark band across the front and sides, over a thin light.
					block('glass', [0, -0.586, roof + 0.002], [0.097, 0.084, 0.017], {
						front: [0.93, 0.9],
						gloss: 1
					}),
					block('windows', [0, -0.586, roof - 0.0075], [0.0975, 0.0845, 0.002], {
						front: [0.93, 1],
						light: 'steady'
					}),
					...[0, 0.012, 0.024, 0.036].map((at) =>
						block('plating', [at, -0.5435, roof + 0.002], [0.002, 0.003, 0.0175], {
							mirror: at > 0
						})
					),
					...[-0.62, -0.608, -0.596, -0.584, -0.572, -0.56].map((y) =>
						block('plating', [0, y, roof + 0.002], [0.0965, 0.002, 0.018])
					),
					...lightBar(-0.562, roof + 0.012, 0.05),
					...vents(7, [0, 0.1], [-0.86, -0.7], 0.153),

					...deckWindows(stern, 15, 0.012, 0.05, 0.006),
					...windows(10, 0.152, [-0.86, -0.52], 0.03, 0.009),
					...windows(10, 0.152, [-0.86, -0.52], -0.01, 0.009),
					// Outer engines on short arms.
					block('plating', [0.2, -0.72, -0.01], [0.09, 0.3, 0.11], {
						front: [0.6, 0.6],
						bevel: 0.02,
						mirror: true
					}),
					...pipes(2, 0.16, [-0.8, -0.6], 0.05, 0.016),
					mast([0.05, -0.76, 0.15], 0.1, MIRROR),
					...battleDeck(),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.25, -0.7, -0.01, 0.35),
					...sideLights(0.108, 0.74, 0, 0.3)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: [...pair(0.09, 0.86, 0), ...pair(0.2, -0.61, 0.035), ...pair(x + 0.05, 0.5, 0)],
					turrets: [
						[0, 0.73, 0.072],
						...pair(x, 0.5 - pitch * 0.5, 0.1),
						...pair(x, 0.5 - pitch * 2.5, 0.1),
						...pair(x, 0.5 - pitch * (segments - 0.5), 0.1),
						[0, -0.78, 0.158]
					]
				}
			};
		}
	}
};

export const CRUISER: ShipDesign = {
	id: 'cruiser',
	name: 'Cruiser',
	maker: 'corran',
	tier: 5,
	description:
		'A long gray wedge that other ships make way for. Turrets all over, so there’s no good side to come at it from.',
	model: {
		colors: { hull: [0.33, 0.33, 0.315], ...PATROL_PAINT },
		details: {
			engine: engineType('Drums'),
			flanks: { label: 'Side hull width', min: 0.6, max: 1.4, step: 0.05, start: 1 },
			tower: { label: 'Bridge height', min: 0.4, max: 1.8, step: 0.05, start: 1 }
		},
		build: ({ engine, flanks, tower }) => {
			const side = 0.24 + 0.12 * flanks;
			const main = capitalDrive(engine, [
				[0.28, -0.92, 0, 0.08],
				[0.1, -0.88, 0.01, 0.05]
			]);
			const slowing = retroDrive([
				[0.24, 0.372, -0.02, 0.014],
				[side, 0.0, -0.03, 0.013, true]
			]);
			const roof = 0.16 + 0.112 * tower;
			/** A band around the bow between two distances along it. */
			const bow = (color: ModelPart['color'], aft: number, fore: number) => {
				const out = (y: number) => 0.24 - ((y - 0.1) / 0.62) * 0.09 + 0.005;
				return plate(
					color,
					bothSides([
						[out(fore), fore],
						[out(aft), aft]
					]),
					[-0.113, 0.074],
					{ top: 0.935 }
				);
			};
			/** Half the width of the main hull's top. */
			const edge = (y: number) => (y > 0.1 ? 0.24 - ((y - 0.1) / 0.62) * 0.09 : 0.24) * 0.95;
			const decks = block('hull', [0, -0.3, 0.19], [0.13, 0.3, 0.07], {
				front: [0.8, 0.7],
				bevel: 0.012
			});
			const belt = block('plating', [side - 0.01, -0.26, -0.065], [0.05, 0.58, 0.045], {
				front: [0.8, 0.8],
				mirror: true
			});
			return {
				parts: [
					// Armor on the edge of the deck, in pieces with gaps between them.
					...Array.from({ length: 8 }, (_, i): ModelPart => {
						const [back, front] = [-0.02 + i * 0.085, 0.052 + i * 0.085];
						return plate(
							i % 3 === 1 ? 'plating' : 'hull',
							[
								[edge(back) - 0.055, back],
								[edge(front) - 0.05, front],
								[edge(front) - 0.005, front - 0.012],
								[edge(back) - 0.005, back]
							],
							[0.064, 0.082],
							{ top: 0.94, mirror: true }
						);
					}),
					// A sharp prow with sensors in it.
					plate(
						'plating',
						bothSides([
							[0.025, 0.99],
							[0.065, 0.93],
							[0.09, 0.86],
							[0.05, 0.82]
						]),
						[0.05, 0.085],
						{ top: 0.85 }
					),
					block('nozzles', [0, 0.885, 0.088], [0.05, 0.05, 0.01]),
					block('trim', [0, 0.885, 0.096], [0.03, 0.03, 0.014], { ...ROUND, front: [0.8, 0.8] }),
					...[0.02, -0.02, -0.06].map((z) =>
						block('trim', [0.11, 0.84, z], [0.012, 0.16, 0.008], MIRROR)
					),
					mast([0.03, 0.8, 0.1], 0.07, MIRROR),
					// Missile hatches ahead of the first turret's deck.
					...[0.3, 0.345, 0.39].flatMap((y) => [
						block('trim', [0.07, y, 0.121], [0.036, 0.036, 0.01], MIRROR),
						block('nozzles', [0.07, y, 0.127], [0.022, 0.022, 0.006], MIRROR)
					]),
					// Rings under the turrets.
					...(
						[
							[0, 0.6, 0.118],
							[0, 0.04, 0.168],
							[side - 0.08, 0.04, 0.09],
							[side - 0.08, -0.48, 0.09],
							[side - 0.08, -0.2, 0.09],
							[0.28, -0.7, 0.146]
						] as const
					).map(([x, y, z]) =>
						block('trim', [x, y, z], [0.1, 0.1, 0.016], { bevel: 0.004, mirror: x !== 0 })
					),
					// Decks in steps in front of the tower.
					decks,
					...deckWindows(decks, 9, 0.012, 0.012, 0.006),
					...deckWindows(decks, 9, 0.008, -0.012, 0.006),
					block('plating', [0, -0.24, 0.23], [0.08, 0.12, 0.03], { front: [0.8, 0.7] }),
					block('accent', [0, -0.14, 0.2], [0.07, 0.014, 0.05]),
					...clutter(33, 6, [0.01, 0.045], [-0.4, -0.3], 0.224, 0.018),
					...pipes(3, 0.055, [-0.1, 0.16], 0.172, 0.012),
					...vents(5, [0, 0.05], [-0.1, 0], 0.172),
					block('faction', [0, 0.2, 0.171], [0.03, 0.14, 0.008], { front: [0.2, 1] }),
					// A small tower on each side, for landings.
					block('hull', [0.13, -0.56, 0.15], [0.05, 0.12, 0.07], {
						front: [0.8, 0.8],
						bevel: 0.01,
						mirror: true
					}),
					block('windows', [0.13, -0.505, 0.172], [0.036, 0.02, 0.012], {
						light: 'steady',
						mirror: true
					}),
					mast([0.13, -0.6, 0.18], 0.09, MIRROR),
					belt,
					...ribs(belt, 9, 'trim', 0.008),
					...windows(12, side - 0.002, [-0.52, 0.02], 0.04, 0.008),

					plate(
						'hull',
						bothSides([
							[0.05, 0.98],
							[0.15, 0.72],
							[0.24, 0.1],
							[0.26, -0.8]
						]),
						[-0.11, 0.07],
						{ top: 0.93 }
					),
					plate(
						'plating',
						bothSides([
							[0.04, 0.8],
							[0.1, 0.62],
							[0.15, 0.08],
							[0.16, -0.72]
						]),
						[0.06, 0.12],
						{ top: 0.94 }
					),
					plate(
						'hull',
						bothSides([
							[0.04, 0.34],
							[0.09, 0.2],
							[0.1, -0.7]
						]),
						[0.11, 0.17],
						{ top: 0.9 }
					),
					bow('faction', 0.65, 0.71),
					bow('otherCrates', 0.625, 0.638),

					...vents(6, [0, 0.07], [0.36, 0.56], 0.118),
					...bridge([0, -0.46, 0.16], [0.18, 0.22, 0.16 * tower]),
					// The bridge glass: a dark band across the front and sides, over a thin light.
					block('glass', [0, -0.47, roof + 0.002], [0.156, 0.15, 0.026], {
						front: [0.93, 0.9],
						gloss: 1
					}),
					block('windows', [0, -0.47, roof - 0.012], [0.157, 0.151, 0.003], {
						front: [0.93, 1],
						light: 'steady'
					}),
					...[0, 0.018, 0.036, 0.054].map((x) =>
						block('plating', [x, -0.394, roof + 0.002], [0.003, 0.004, 0.026], { mirror: x > 0 })
					),
					...[-0.53, -0.51, -0.49, -0.47, -0.45, -0.43].map((y) =>
						block('plating', [0, y, roof + 0.002], [0.1555, 0.003, 0.028])
					),
					...lightBar(-0.425, roof + 0.017, 0.085),
					...windows(16, 0.247, [-0.62, 0.1], 0.02, 0.013),
					...windows(16, 0.25, [-0.62, 0.1], -0.04, 0.013),
					// Side hulls that start behind the bow.
					plate(
						'hull',
						[
							[0.2, 0.36],
							[0.28, 0.36],
							[side, 0.06],
							[side, -0.58],
							[0.2, -0.7]
						],
						[-0.09, 0.06],
						{ top: 0.92, mirror: true }
					),
					plate(
						'plating',
						[
							[0.23, 0.24],
							[side - 0.04, 0.02],
							[side - 0.04, -0.5],
							[0.23, -0.56]
						],
						[0.05, 0.09],
						{ top: 0.9, mirror: true }
					),
					block('faction', [(0.23 + side) / 2, -0.4, 0.085], [side - 0.28, 0.07, 0.016], MIRROR),
					block(
						'otherCrates',
						[(0.23 + side) / 2, -0.34, 0.085],
						[side - 0.28, 0.018, 0.016],
						MIRROR
					),

					// Hangar doors along the sides.
					block('nozzles', [side - 0.004, -0.24, -0.02], [0.02, 0.26, 0.06], MIRROR),
					...[-0.375, -0.24, -0.105].map((y) =>
						block('trim', [side, y, -0.02], [0.022, 0.012, 0.07], MIRROR)
					),
					...windows(5, side + 0.004, [-0.36, -0.12], 0.018, 0.012),
					// Engine blocks.
					block('plating', [0.28, -0.76, 0], [0.26, 0.36, 0.25], {
						front: [0.75, 0.7],
						bevel: 0.05,
						mirror: true
					}),
					block('accent', [0.28, -0.8, 0], [0.262, 0.04, 0.25], { bevel: 0.05, mirror: true }),
					block('trim', [0.28, -0.9, 0], [0.268, 0.02, 0.256], { bevel: 0.05, mirror: true }),
					block('hull', [0.28, -0.7, 0.1], [0.12, 0.14, 0.05], { front: [0.8, 0.5], mirror: true }),

					...windows(5, 0.41, [-0.76, -0.64], -0.02, 0.01),
					...vents(4, [0.28, 0.12], [-0.92, -0.82], 0.12),
					...pipes(3, 0.22, [-0.76, -0.62], 0.118, 0.018),
					block('plating', [0, -0.82, 0.01], [0.32, 0.14, 0.2], { bevel: 0.04 }),
					mast([0.05, -0.64, 0.17], 0.16, MIRROR),
					...cruiserBelly(side),
					...cruiserDeck(side),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(side + 0.01, 0.02, -0.01, 0.45),
					...sideLights(0.42, -0.8, 0, 0.45)
				],
				bellyShade: true,
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: [...pair(0.1, 0.8, 0.05), ...pair(0.27, 0.32, 0.07)],
					turrets: [
						[0, 0.6, 0.13],
						[0, 0.04, 0.18],
						...pair(side - 0.08, 0.04, 0.1),
						...pair(side - 0.08, -0.48, 0.1),
						...pair(side - 0.08, -0.2, 0.1),
						...pair(0.28, -0.7, 0.156)
					]
				}
			};
		}
	}
};

export const DREADNOUGHT: ShipDesign = {
	id: 'dreadnought',
	name: 'Dreadnought',
	maker: 'corran',
	tier: 6,
	description:
		'Bastion’s flagship. A shipyard spent years on it. It has its own weather, and its own idea of when to stop.',
	model: {
		finish: 1,
		details: {
			engine: engineType('Drums'),
			prongs: { label: 'Prong length', min: 0.5, max: 1.05, step: 0.05, start: 1 },
			flanks: { label: 'Side hull width', min: 0.7, max: 1.3, step: 0.05, start: 1 },
			tower: { label: 'Bridge height', min: 0.5, max: 1.8, step: 0.05, start: 1 }
		},
		build: ({ engine, prongs, flanks, tower }) => {
			const tip = 0.12 + 0.86 * prongs;
			const side = 0.28 + 0.1 * flanks;
			const batteries = [0.18, 0.06, -0.06, -0.18, -0.3, -0.42];
			const main = capitalDrive(engine, [
				[0.15, -0.93, 0.01, 0.055],
				[0.28, -0.9, 0, 0.038],
				[0.28, -0.9, 0.07, 0.02],
				[0, -0.92, 0.04, 0.03],
				[0, -0.92, -0.03, 0.03]
			]);
			const slowing = retroDrive([
				[0.296, 0.262, -0.018, 0.007],
				[0.102, tip, -0.015, 0.006],
				[side, 0.04, -0.018, 0.006, true],
				[side, -0.3, -0.018, 0.006, true],
				[0.21, tip * 0.42, -0.02, 0.006, true],
				[0.3, -0.66, -0.03, 0.006, true]
			]);
			return {
				parts: [
					// Two prongs with the launch deck between them.
					plate(
						'hull',
						[
							[0.065, 0.02],
							[0.065, tip - 0.06],
							[0.085, tip],
							[0.12, tip],
							[0.21, tip * 0.45],
							[0.26, 0.02]
						],
						[-0.06, 0.03],
						{ top: 0.94, mirror: true }
					),
					plate(
						'plating',
						[
							[0.085, 0.04],
							[0.085, tip * 0.84],
							[0.11, tip * 0.84],
							[0.18, tip * 0.42],
							[0.21, 0.04]
						],
						[0.025, 0.05],
						{ top: 0.92, mirror: true }
					),
					plate(
						'hull',
						[
							[0.1, 0.06],
							[0.1, tip * 0.56],
							[0.15, tip * 0.36],
							[0.17, 0.06]
						],
						[0.048, 0.068],
						{ top: 0.88, mirror: true }
					),
					block('faction', [0.107, tip * 0.9, 0.02], [0.05, 0.05, 0.035], MIRROR),
					block('accent', [0.09, tip * 0.7, 0.049], [0.016, tip * 0.2, 0.01], MIRROR),
					...windows(26, 0.0655, [0.16, tip * 0.8], 0.0, 0.007),
					...windows(26, 0.0655, [0.16, tip * 0.8], -0.025, 0.007),

					...vents(8, [0.115, 0.03], [tip * 0.62, tip * 0.78], 0.052),

					// The launch deck, and the dark mouth of the hangar behind it.
					block('nozzles', [0, 0.16, -0.035], [0.135, 0.34, 0.03]),
					block('trim', [0, 0.18, -0.019], [0.006, 0.28, 0.003]),
					...windows(9, 0.05, [0.04, 0.32], -0.018, 0.006),
					block('plating', [0, -0.02, 0], [0.135, 0.14, 0.09], { hollow: 0.86, open: 'front' }),
					block('accent', [0, 0.048, 0.048], [0.135, 0.016, 0.012]),

					// The main hull, in steps.
					plate(
						'hull',
						bothSides([
							[0.26, 0.04],
							[0.3, -0.1],
							[0.3, -0.62],
							[0.24, -0.72]
						]),
						[-0.085, 0.045],
						{ top: 0.95 }
					),
					plate(
						'plating',
						bothSides([
							[0.17, -0.02],
							[0.22, -0.12],
							[0.22, -0.66]
						]),
						[0.04, 0.08],
						{ top: 0.95 }
					),
					plate(
						'hull',
						bothSides([
							[0.09, -0.06],
							[0.14, -0.14],
							[0.14, -0.7]
						]),
						[0.078, 0.112],
						{ top: 0.93 }
					),
					block('plating', [0, -0.42, 0.125], [0.15, 0.46, 0.035], { front: [0.6, 0.7] }),

					...pipes(4, 0.145, [-0.64, -0.36], 0.084, 0.01),
					...vents(10, [0, 0.07], [-0.3, -0.12], 0.114),
					...windows(34, 0.222, [-0.64, -0.14], 0.06, 0.007),
					...windows(40, 0.142, [-0.68, -0.18], 0.094, 0.006),
					...windows(40, 0.142, [-0.68, -0.18], 0.104, 0.004),
					...windows(34, 0.302, [-0.6, -0.12], -0.02, 0.006),
					...windows(34, 0.302, [-0.6, -0.12], -0.045, 0.006),

					// Gun decks along both sides.
					plate(
						'plating',
						[
							[0.28, 0.26],
							[0.31, 0.26],
							[side, 0.16],
							[side, -0.5],
							[0.28, -0.58]
						],
						[-0.055, 0.02],
						{ top: 0.94, mirror: true }
					),
					plate(
						'hull',
						[
							[0.29, 0.21],
							[side - 0.015, 0.13],
							[side - 0.015, -0.47],
							[0.29, -0.52]
						],
						[0.015, 0.036],
						{ top: 0.94, mirror: true }
					),
					...batteries.map((y) =>
						block('trim', [side - 0.04, y - 0.02, 0.038], [0.05, 0.06, 0.012], {
							bevel: 0.004,
							mirror: true
						})
					),
					...batteries.map((y) =>
						block('nozzles', [side, y - 0.08, -0.018], [0.01, 0.045, 0.03], MIRROR)
					),
					...windows(30, side + 0.001, [-0.48, 0.14], 0.008, 0.006),
					block('faction', [0.315, -0.02, 0.038], [0.03, 0.32, 0.006], MIRROR),
					block('faction', [0.315, -0.34, 0.038], [0.03, 0.16, 0.006], MIRROR),

					// The command tower, and a smaller one for traffic control over the hangar.
					...bridge([0, -0.5, 0.125], [0.13, 0.15, 0.12 * tower]),
					block('hull', [0.1, -0.52, 0.13], [0.05, 0.12, 0.06], {
						front: [0.8, 0.7],
						bevel: 0.01,
						mirror: true
					}),
					...bridge([0, -0.06, 0.08], [0.07, 0.07, 0.05]),
					mast([0.06, -0.62, 0.11], 0.12, MIRROR),
					mast([0.19, -0.2, 0.08], 0.08, MIRROR),

					// The engine block.
					block('hull', [0, -0.8, 0], [0.5, 0.2, 0.19], { front: [1.05, 0.8], bevel: 0.04 }),
					block('plating', [0.24, -0.76, 0.01], [0.2, 0.26, 0.21], {
						front: [0.8, 0.6],
						bevel: 0.03,
						mirror: true
					}),
					block('accent', [0.24, -0.82, 0.01], [0.204, 0.02, 0.21], { bevel: 0.03, mirror: true }),
					block('plating', [0, -0.89, 0.01], [0.62, 0.05, 0.16], { bevel: 0.03 }),
					...vents(7, [0.24, 0.11], [-0.86, -0.72], 0.112),

					...windows(8, 0.342, [-0.86, -0.68], 0.03, 0.007),
					...dreadnoughtDeck(tip),
					...dreadnoughtBelly(tip, side),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(side + 0.006, 0.12, -0.01, 0.22),
					...sideLights(0.35, -0.8, 0.02, 0.22),
					...sideLights(0.125, tip - 0.02, -0.02, 0.2)
				],
				engines: main.engines,
				retros: slowing.retros,
				bellyShade: true,
				hardpoints: {
					guns: [
						...pair(0.1, tip - 0.06, 0.038),
						...pair(0.15, tip * 0.72, 0.038),
						...pair(0.19, tip * 0.5, 0.038),
						...pair(0.29, 0.2, 0.03)
					],
					turrets: [
						...pair(0.135, tip * 0.3, 0.07),
						...pair(0.135, 0.12, 0.07),
						...batteries.flatMap((y) => pair(side - 0.04, y - 0.02, 0.046)),
						...pair(0.18, -0.22, 0.082),
						...pair(0.18, -0.54, 0.082),
						...pair(0.12, tip * 0.6, 0.052),
						...pair(0.24, -0.72, 0.1)
					]
				}
			};
		}
	}
};

export { SPEARHEAD } from './spearhead';
