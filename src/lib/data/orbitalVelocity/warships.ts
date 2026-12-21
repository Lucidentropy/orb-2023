import type { ModelPart } from '$lib/types/orbitalVelocity';
import {
	band,
	block,
	bothSides,
	bridge,
	cannon,
	clutter,
	deckWindows,
	drive,
	engineType,
	fin,
	lathe,
	FINS,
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
	wing,
	type ShipDesign
} from './shipParts';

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
			const body = block('hull', [0, -0.24, 0], [0.42, 1.14, 0.32], { bevel: 0.08 });
			const neck = block('plating', [0, 0.48, 0], [0.26, 0.4, 0.22], { bevel: 0.05 });
			const head = block('hull', [0, 0.78, 0], [0.62 * bow, 0.34, 0.26], {
				front: [0.66, 0.46],
				drop: 0.04,
				bevel: 0.07
			});
			const belt = block('plating', [side, -0.2, -0.01], [0.18 * armor, 0.94, 0.28], {
				front: [0.6, 0.7],
				bevel: 0.04,
				mirror: true
			});
			const main = drive(engine, [
				[0.21, -0.86, 0, 0.085],
				[0, -0.86, 0.02, 0.06]
			]);
			return {
				parts: [
					body,
					neck,
					...ribs(neck, 4, 'trim', 0.02),
					...pipes(2, 0.04, [0.32, 0.64], 0.12, 0.03),
					head,
					band(head, [0.08, 0.2], 'accent', 0.016),
					band(head, [0.86, 1.01], 'plating', 0.012),
					...vents(3, [0.16 * bow, 0.1], [0.72, 0.84], 0.115),
					block('trim', [0, 0.8, 0.11], [0.12, 0.2, 0.05], { front: [0.7, 0.4], drop: 0.02 }),
					...bridge([0, -0.26, 0.15], [0.24, 0.34, 0.2]),
					belt,
					...ribs(belt, 5, 'hull', 0.014),
					band(belt, [0.56, 0.72], 'faction', 0.02),
					block('plating', [0, 0.08, 0.17], [0.26, 0.36, 0.05], { front: [0.8, 0.7] }),
					block('plating', [0, -0.64, 0.17], [0.3, 0.32, 0.07], { front: [0.9, 0.8] }),
					...vents(5, [0, 0.2], [-0.76, -0.54], 0.208),
					...clutter(5, 8, [0.13, 0.18], [-0.7, 0.2], 0.155, 0.04),
					...wing({
						root: { x: 0.24, y: [-0.7, -0.28], z: [-0.07, 0.03] },
						tip: { x: 0.68, y: [-0.74, -0.52], z: [-0.05, 0] }
					}),
					block('plating', [0, -0.82, 0], [0.62, 0.1, 0.28], { bevel: 0.07 }),
					...windows(6, 0.215, [0.02, 0.3], 0.06, 0.018),
					...main.nozzles,
					...sideLights(0.7, -0.6, -0.02, 0.7)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.25 * bow, 0.86, -0.04), ...pair(side, 0.26, 0.105)],
					turrets: [[0, 0.1, 0.2], ...pair(0.46, -0.56, 0.02)]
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
			const front = block('hull', [0, 0.3, 0.03], [0.32, 0.5, 0.36], {
				front: [0.8, 0.82],
				bevel: 0.08
			});
			const stern = block('hull', [0, -0.76, 0], [0.34, 0.3, 0.32], { bevel: 0.1 });
			const main = drive(engine, [
				[0, -0.9, 0, 0.09],
				[0.2, -0.82, -0.02, 0.05]
			]);
			const slowing = retroDrive([
				[0.07, 0.56, 0.02, 0.018],
				[0.335, 0.2, -0.01, 0.016, true]
			]);
			return {
				parts: [
					front,
					band(front, [0.86, 0.94], 'accent', 0.012),
					band(front, [0.08, 0.14], 'trim', 0.012),
					block('faction', [0, 0.28, 0.214], [0.06, 0.34, 0.012], { front: [0.2, 1] }),
					...windows(7, 0.162, [0.1, 0.42], 0.08, 0.02),
					...clutter(13, 10, [0.04, 0.12], [0.08, 0.46], 0.2, 0.032),
					// Gun housings, one above the other on each side.
					...[0.1, -0.12].flatMap((z): ModelPart[] => {
						const housing = block('plating', [0.24, 0.28, z], [0.18, 0.48, 0.19], {
							bevel: 0.03,
							mirror: true
						});
						return [
							housing,
							band(housing, [0.42, 0.48], 'nozzles', 0.01),
							band(housing, [0.04, 0.1], 'trim', 0.014),
							...cannon([0.24, 0.48, z], 0.5 * barrels, 0.085)
						];
					}),
					...clutter(21, 6, [0.2, 0.28], [0.08, 0.46], 0.195, 0.03),
					// An open frame with the reactor drums inside.
					block('plating', [0, -0.28, 0], [0.12, 0.72, 0.12]),
					...Array.from({ length: tanks }, (_, i): ModelPart[] => {
						const drum = block(
							'hull',
							[0, 0.02 - pitch * (i + 0.5), 0.03],
							[0.32, pitch - 0.05, 0.32],
							ROUND
						);
						return [
							drum,
							band(drum, [0.1, 0.2], 'trim', 0.012),
							band(drum, [0.8, 0.9], 'trim', 0.012),
							block('plating', [0, drum.at[1], 0.19], [0.08, pitch * 0.6, 0.02])
						];
					}).flat(),
					...[0.06, -0.12].map((z) =>
						block('plating', [0.225, -0.29, z], [0.035, 0.68, 0.035], MIRROR)
					),
					...Array.from({ length: 6 }, (_, i) =>
						block('trim', [0.225, 0 - i * 0.116, -0.03], [0.03, 0.022, 0.17], MIRROR)
					),
					...[0.04, -0.62].map((y) => block('plating', [0.13, y, 0.0], [0.22, 0.05, 0.2], MIRROR)),
					stern,
					band(stern, [0.5, 0.6], 'accent', 0.014),
					...vents(4, [0, 0.16], [-0.88, -0.72], 0.162),
					...bridge([0, 0.16, 0.2], [0.18, 0.18, 0.15]),
					...fin(0.4 * fins, { z: 0.14, rear: -0.9, front: -0.6, sweep: 0.18, thick: 0.045 }),
					// The lower fins, angled down like wings.
					...wing({
						root: { x: 0.14, y: [-0.88, -0.6], z: [-0.1, -0.05] },
						tip: { x: 0.2 + 0.36 * fins, y: [-1, -0.86], z: [-0.34, -0.31] },
						marked: 0.24
					}),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.335, 0.3, 0.1, 0.5)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: [...pair(0.24, muzzle, 0.1), ...pair(0.24, muzzle, -0.12)],
					turrets: [
						[0, 0.4, 0.21],
						[0, -0.3, 0.215],
						...pair(0.24, 0.12, 0.21),
						...pair(0.34, -0.78, -0.12)
					]
				}
			};
		}
	}
};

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
			plating: [0.1, 0.103, 0.112],
			trim: [0.3, 0.295, 0.28]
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
			const main = drive(engine, [
				[0.075, -0.92, 0.01, 0.05],
				[0.2, -0.88, -0.01, 0.034]
			]);
			const slowing = retroDrive([
				[x * 0.86, 0.5, 0, 0.014],
				[0.245, -0.64, -0.01, 0.014, true]
			]);
			return {
				parts: [
					// A hooked prow that hangs below the rest.
					plate(
						'plating',
						bothSides([
							[0.035, 0.97],
							[0.09, 0.88],
							[0.105, 0.7],
							[0.06, 0.6]
						]),
						[-0.05, 0.05],
						{ top: 0.86 }
					),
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
						'hull',
						bothSides([
							[0.02, 0.9],
							[0.05, 0.82],
							[0.055, 0.68]
						]),
						[0.045, 0.066],
						{ top: 0.85 }
					),
					block('faction', [0.077, 0.79, 0.044], [0.02, 0.11, 0.02], MIRROR),
					block('windows', [0.028, 0.955, 0.03], [0.016, 0.02, 0.014], {
						light: 'steady',
						mirror: true
					}),
					...windows(5, 0.1, [0.71, 0.86], 0.0, 0.008),
					...clutter(101, 8, [0.01, 0.04], [0.69, 0.86], 0.064, 0.016),
					// The spine, showing between the segments.
					block('trim', [0, 0.06, 0], [0.07, 1.14, 0.07], ROUND),
					...pipes(2, 0.03, [-0.46, 0.6], 0.03, 0.016),
					...Array.from({ length: segments }, (_, i): ModelPart[] => {
						const y = 0.5 - pitch * (i + 0.5);
						const wide = i % 2 ? 1 : 0.86;
						const marked = i % 3 === 1;
						const armor = block('plating', [x * wide, y, 0], [0.12 * width, pitch * 0.82, 0.15], {
							bevel: 0.025,
							mirror: true
						});
						return [
							armor,
							band(armor, [0.42, 0.58], 'nozzles', 0.006),
							block('hull', [x * wide, y, 0.083], [0.08 * width, pitch * 0.6, 0.024], {
								front: [0.9, 0.8],
								mirror: true
							}),
							block(
								marked ? 'faction' : 'hull',
								[x * wide + 0.068 * width, y + pitch * 0.1, 0.0],
								[0.03, pitch * 0.46, 0.09],
								{ bevel: 0.01, mirror: true }
							),
							block('plating', [0, y, 0.055], [0.06, pitch * 0.5, 0.05], { front: [0.9, 0.7] }),
							...clutter(
								110 + i,
								3,
								[x * 0.8, x * 1.2],
								[y - pitch * 0.2, y + pitch * 0.2],
								0.093,
								0.016
							)
						];
					}).flat(),
					stern,
					band(stern, [0.84, 0.9], 'accent', 0.008),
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
					...vents(7, [0, 0.1], [-0.86, -0.7], 0.153),
					...clutter(131, 14, [0.11, 0.135], [-0.86, -0.5], 0.118, 0.02),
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
	description: 'A long gray wedge that other ships make way for. Turrets all over.',
	model: {
		details: {
			engine: engineType('Drums'),
			flanks: { label: 'Side hull width', min: 0.6, max: 1.4, step: 0.05, start: 1 },
			tower: { label: 'Bridge height', min: 0.4, max: 1.8, step: 0.05, start: 1 }
		},
		build: ({ engine, flanks, tower }) => {
			const side = 0.24 + 0.12 * flanks;
			const main = drive(engine, [
				[0.28, -0.92, 0, 0.08],
				[0.1, -0.88, 0.01, 0.05]
			]);
			const slowing = retroDrive([
				[0.24, 0.372, -0.02, 0.014],
				[side, 0.0, -0.03, 0.013, true]
			]);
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
							[side - 0.08, -0.48, 0.09]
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
					...clutter(37, 10, [0.2, 0.22], [-0.66, -0.1], 0.066, 0.022),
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
					block('accent', [0.112, 0.64, 0.07], [0.03, 0.14, 0.012], MIRROR),
					...clutter(31, 18, [0.04, 0.12], [-0.6, 0.6], 0.12, 0.028),
					...vents(6, [0, 0.07], [0.36, 0.56], 0.118),
					...bridge([0, -0.46, 0.16], [0.18, 0.22, 0.16 * tower]),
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
					block('faction', [(0.23 + side) / 2, -0.29, 0.085], [side - 0.28, 0.03, 0.016], MIRROR),
					...clutter(17, 10, [0.25, side - 0.06], [-0.22, 0.04], 0.088, 0.026),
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
					...clutter(39, 8, [0.2, 0.36], [-0.78, -0.64], 0.112, 0.024),
					...windows(5, 0.41, [-0.76, -0.64], -0.02, 0.01),
					...vents(4, [0.28, 0.12], [-0.92, -0.82], 0.12),
					...pipes(3, 0.22, [-0.76, -0.62], 0.118, 0.018),
					block('plating', [0, -0.82, 0.01], [0.32, 0.14, 0.2], { bevel: 0.04 }),
					mast([0.05, -0.64, 0.17], 0.16, MIRROR),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(side + 0.01, 0.02, -0.01, 0.45),
					...sideLights(0.42, -0.8, 0, 0.45)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: [...pair(0.1, 0.8, 0.05), ...pair(0.27, 0.32, 0.07)],
					turrets: [
						[0, 0.6, 0.13],
						[0, 0.04, 0.18],
						...pair(side - 0.08, 0.04, 0.1),
						...pair(side - 0.08, -0.48, 0.1)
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
		'A shipyard spent years on this one. It has its own weather, and its own idea of when to stop.',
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
			const main = drive(engine, [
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
					...clutter(41, 26, [0.1, 0.155], [0.08, tip * 0.5], 0.066, 0.016),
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
					...clutter(51, 34, [0.03, 0.12], [-0.66, -0.1], 0.111, 0.016),
					...clutter(61, 30, [0.15, 0.2], [-0.64, -0.12], 0.079, 0.016),
					...clutter(71, 24, [0.24, 0.28], [-0.6, -0.06], 0.044, 0.016),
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
					...clutter(81, 16, [0.03, 0.12], [-0.88, -0.74], 0.09, 0.018),
					...windows(8, 0.342, [-0.86, -0.68], 0.03, 0.007),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(side + 0.006, 0.12, -0.01, 0.22),
					...sideLights(0.35, -0.8, 0.02, 0.22),
					...sideLights(0.125, tip - 0.02, -0.02, 0.2)
				],
				engines: main.engines,
				retros: slowing.retros,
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

/** How far the upper wedge of the spearhead reaches to each side at `y`, from its nose back. */
const spearEdge = (y: number) => 0.018 + (0.382 * (0.98 - y)) / 1.7;

/** Boxes on the spearhead's deck between `back` and `front`, kept to `share` of the way out to its edge. */
function deckClutter(
	seed: number,
	share: number,
	back: number,
	front: number,
	z: number,
	size: number
): ModelPart[] {
	const parts: ModelPart[] = [];
	for (let y = back; y < front; y += 0.1)
		parts.push(
			...clutter(seed + y * 100, 6, [0.03, spearEdge(y + 0.1) * share], [y, y + 0.1], z, size)
		);
	return parts;
}

/** A circle seen from above, as an outline for `plate`. */
const circle = (x: number, y: number, r: number, sides = 18): [number, number][] =>
	Array.from({ length: sides }, (_, i) => {
		const angle = (i / sides) * Math.PI * 2;
		return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
	});

/** A flat round habitat deck on a short stalk, with lit windows around its rim. */
function habitatDish(x: number, y: number, z: number, r: number): ModelPart[] {
	const lift = r * 0.5;
	return [
		block('plating', [x, y, z + lift / 2], [r * 0.3, r * 0.3, lift], MIRROR),
		plate('hull', circle(x, y, r), [z + lift, z + lift + r * 0.14], { top: 0.85, mirror: true }),
		plate('plating', circle(x, y, r * 0.55), [z + lift + r * 0.14, z + lift + r * 0.2], {
			mirror: true
		}),
		...Array.from({ length: 10 }, (_, i) => {
			const angle = (i / 10) * Math.PI * 2;
			return block(
				'windows',
				[x + Math.cos(angle) * r * 0.93, y + Math.sin(angle) * r * 0.93, z + lift + r * 0.07],
				[r * 0.08, r * 0.08, r * 0.05],
				{ light: 'steady', mirror: true }
			);
		})
	];
}

/** A flat radar array tilted up on a mast, and a small tracking head beside it. */
function radar(x: number, y: number, z: number, size: number): ModelPart[] {
	return [
		mast([x, y, z], size * 1.2, MIRROR),
		block('trim', [x, y + size * 0.1, z + size * 1.3], [size * 1.4, size * 0.12, size * 0.7], {
			front: [1, 0.6],
			mirror: true
		}),
		block('plating', [x + size * 0.9, y, z + size * 0.25], [size * 0.4, size * 0.4, size * 0.5], {
			bevel: size * 0.05,
			mirror: true
		}),
		block(
			'nozzles',
			[x + size * 0.9, y + size * 0.1, z + size * 0.65],
			[size * 0.3, size * 0.3, size * 0.3],
			{
				round: true,
				mirror: true
			}
		)
	];
}

/** The spearhead's command tower: a stepped neck under a wide bridge, with sensor globes on top. */
function commandTower(z: number, height: number): ModelPart[] {
	const h = 0.12 * height;
	const neck = block('hull', [0, -0.67, z + h * 0.35], [0.07, 0.09, h * 0.7], { bevel: 0.008 });
	const deck = block('hull', [0, -0.655, z + h * 0.82], [0.2, 0.07, h * 0.26], {
		bevel: 0.01,
		front: [0.75, 0.7]
	});
	return [
		block('plating', [0, -0.68, z + 0.012], [0.12, 0.13, 0.024], { bevel: 0.008 }),
		neck,
		...ribs(neck, 5, 'plating', 0.006),
		deck,
		band(deck, [0.15, 0.3], 'faction', 0.004),
		...deckWindows(deck, 12, h * 0.07, h * 0.1, 0.004),
		block('plating', [0, -0.67, z + h + 0.008], [0.16, 0.05, 0.016], { bevel: 0.005 }),
		...[-1, 1].flatMap((side) => [
			mast([side * 0.05, -0.67, z + h + 0.016], 0.018),
			lathe(
				'plating',
				[side * 0.05, z + h + 0.046],
				[
					[-0.685, 0],
					[-0.678, 0.011],
					[-0.67, 0.015],
					[-0.662, 0.011],
					[-0.655, 0]
				]
			)
		]),
		mast([0, -0.69, z + h + 0.016], 0.08),
		mast([0.02, -0.7, z + h + 0.016], 0.05)
	];
}

export const SPEARHEAD: ShipDesign = {
	id: 'spearhead',
	name: 'Spearhead',
	maker: 'corran',
	tier: 7,
	description:
		'A flying arrowhead with a hangar down its back. It carries more fighters than some systems have pilots.',
	model: {
		finish: 1,
		details: {
			engine: engineType('Bells'),
			spine: { label: 'Spine height', min: 0.5, max: 1.6, step: 0.05, start: 1 },
			tower: { label: 'Bridge height', min: 0.5, max: 1.8, step: 0.05, start: 1 },
			doors: { label: 'Hangar door length', min: 0.4, max: 1, step: 0.05, start: 1 }
		},
		build: ({ engine, spine, tower, doors }) => {
			const rise = 0.03 * spine;
			const top = 0.05 + rise * 2;
			const doorFront = -0.25 + 0.75 * doors;
			/** The inner edge of a hangar door at `y`, which follows the spine. */
			const doorEdge = (y: number) => 0.175 - 0.16 * (y + 0.25);
			const main = drive(engine, [
				[0, -0.93, -0.02, 0.075],
				[0.2, -0.92, -0.02, 0.075],
				[0.34, -0.9, -0.035, 0.04]
			]);
			const slowing = retroDrive([
				[0.05, 0.86, -0.055, 0.005],
				...[0.6, 0.35, 0.1, -0.15, -0.4, -0.62].map(
					(y): [number, number, number, number, boolean] => [
						spearEdge(y) - 0.012,
						y,
						-0.065,
						0.006,
						true
					]
				)
			]);
			/** Short runs of windows that follow the slanted sides, a little inside them. */
			const sideWindows = (z: number, inset: number) =>
				Array.from({ length: 12 }, (_, i) => {
					const back = -0.7 + i * 0.13;
					return windows(6, spearEdge(back + 0.065) - inset, [back, back + 0.13], z, 0.006);
				}).flat();
			const batteries = [-0.6, -0.48, -0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36, 0.48];
			return {
				parts: [
					// The lower and upper wedges, with a dark trench between them along the sides.
					plate(
						'hull',
						bothSides([
							[0.02, 0.99],
							[0.4, -0.72],
							[0.4, -0.8]
						]),
						[-0.1, -0.03],
						{ top: 0.97 }
					),
					plate(
						'plating',
						bothSides([
							[0.015, 0.96],
							[0.385, -0.72],
							[0.385, -0.8]
						]),
						[-0.03, -0.005]
					),
					...sideWindows(-0.018, 0.017),
					plate(
						'hull',
						bothSides([
							[0.018, 0.98],
							[0.4, -0.72],
							[0.4, -0.8]
						]),
						[-0.005, 0.05],
						{ top: 0.94 }
					),

					// Markings on the nose and along both edges.
					plate(
						'faction',
						bothSides([
							[0.016, 0.965],
							[0.05, 0.8]
						]),
						[0.047, 0.053]
					),
					plate(
						'faction',
						[
							[0.03, 0.93],
							[0.04, 0.93],
							[spearEdge(-0.62) - 0.03, -0.62],
							[spearEdge(-0.62) - 0.045, -0.62]
						],
						[0.044, 0.05],
						MIRROR
					),

					// The hangar doors down the back, either side of the spine.
					plate(
						'nozzles',
						[
							[doorEdge(doorFront), doorFront],
							[doorEdge(doorFront) + 0.02, doorFront],
							[0.215, -0.25],
							[0.175, -0.25]
						],
						[0.05, 0.056],
						MIRROR
					),
					...Array.from({ length: Math.round(8 * doors) }, (_, i) => {
						const y = -0.22 + i * 0.09;
						return block('trim', [doorEdge(y) + 0.01, y, 0.057], [0.024, 0.004, 0.002], MIRROR);
					}),

					// The spine, in steps, rising toward the stern.
					plate(
						'plating',
						bothSides([
							[0.01, 0.6],
							[0.2, -0.4],
							[0.2, -0.78]
						]),
						[0.05, 0.05 + rise],
						{ top: 0.93 }
					),
					plate(
						'hull',
						bothSides([
							[0.008, 0.25],
							[0.12, -0.45],
							[0.12, -0.76]
						]),
						[0.05 + rise, top],
						{ top: 0.92 }
					),
					plate(
						'faction',
						bothSides([
							[0.005, 0.22],
							[0.012, 0.15]
						]),
						[top, top + 0.003]
					),
					...clutter(91, 40, [0.03, 0.12], [-0.7, -0.35], 0.05 + rise, 0.014),
					...clutter(93, 30, [0.02, 0.1], [-0.7, -0.4], top, 0.012),
					...clutter(95, 30, [0.22, 0.25], [-0.66, -0.3], 0.05, 0.014),
					...vents(12, [0.06, 0.04], [-0.42, 0.1], 0.05 + rise),
					...windows(30, 0.121, [-0.74, -0.47], 0.05 + rise * 1.5, 0.006),

					// The stern superstructure and its two bridge towers.
					block('hull', [0, -0.64, top + 0.03], [0.26, 0.24, 0.06], {
						front: [0.7, 0.8],
						bevel: 0.015
					}),
					...commandTower(top + 0.06, tower),
					// The fighters' loading bay opens out of the front of the superstructure.
					block('nozzles', [0, -0.523, top + 0.026], [0.13, 0.008, 0.034], { bevel: 0.002 }),
					block('trim', [0, -0.522, top + 0.046], [0.15, 0.01, 0.006]),
					block('accent', [0, -0.522, top + 0.006], [0.15, 0.01, 0.006]),
					...windows(6, 0.05, [-0.51, -0.43], top + 0.002, 0.004),
					...windows(6, 0.02, [-0.51, -0.43], top + 0.002, 0.004),
					...habitatDish(0.105, -0.6, top + 0.06, 0.03),
					...radar(0.1, -0.73, top + 0.06, 0.016),
					...radar(0.075, -0.68, top + 0.12 * tower + 0.08, 0.009),
					block('plating', [0.11, -0.73, top + 0.07], [0.05, 0.08, 0.02], {
						bevel: 0.005,
						...MIRROR
					}),
					...clutter(97, 16, [0.04, 0.12], [-0.76, -0.54], top + 0.06, 0.01),

					// Terraces stepping up the upper wedge, as on a real hull built in layers.
					...[0.85, 0.7].map((share, i) =>
						plate(
							i ? 'plating' : 'hull',
							bothSides([
								[0.014, 0.9 - i * 0.12],
								[0.4 * share, -0.6 + i * 0.04],
								[0.4 * share, -0.7]
							]),
							[0.05, 0.056 + i * 0.006],
							{ top: 0.95 }
						)
					),
					// Armor belts and gun galleries along both sides, inside the edge.
					...Array.from({ length: 14 }, (_, i) => {
						const y = -0.66 + i * 0.11;
						const x = spearEdge(y + 0.05) * 0.94 - 0.028;
						return block(i % 3 ? 'plating' : 'trim', [x, y + 0.05, 0.05], [0.04, 0.09, 0.014], {
							bevel: 0.004,
							...MIRROR
						});
					}),
					...Array.from({ length: 28 }, (_, i) => {
						const y = -0.7 + i * 0.058;
						return block(
							'nozzles',
							[spearEdge(y) - 0.004, y, -0.017],
							[0.01, 0.012, 0.022],
							MIRROR
						);
					}),
					...Array.from({ length: 9 }, (_, i) => {
						const y = -0.62 + i * 0.16;
						return block('trim', [spearEdge(y) - 0.07, y, -0.06], [0.08, 0.05, 0.03], {
							bevel: 0.006,
							...MIRROR
						});
					}),
					...deckClutter(101, 0.7, -0.3, 0.34, 0.058, 0.009),
					...deckClutter(103, 0.42, -0.5, 0.62, 0.064, 0.012),

					// Launch bays for the fighters on the forward deck, lit down their length.
					...[0.06, 0.1].flatMap((x) => [
						block('nozzles', [x, 0.32, 0.063], [0.022, 0.34, 0.004], MIRROR),
						...windows(9, x - 0.011, [0.17, 0.48], 0.066, 0.003),
						...windows(9, x + 0.011, [0.17, 0.48], 0.066, 0.003),
						block('accent', [x, 0.5, 0.064], [0.026, 0.008, 0.004], MIRROR)
					]),
					// Docking ports along the spine, each a collar with a light.
					...[-0.35, -0.2, -0.05].flatMap((y) => [
						block('trim', [0.17, y, 0.062], [0.032, 0.032, 0.008], { bevel: 0.004, ...MIRROR }),
						block('nozzles', [0.17, y, 0.065], [0.018, 0.018, 0.006], { round: true, ...MIRROR }),
						block('windows', [0.185, y + 0.012, 0.068], [0.004, 0.004, 0.004], {
							light: 'blink',
							...MIRROR
						})
					]),

					// The engine block.
					block('hull', [0, -0.84, -0.025], [0.78, 0.14, 0.17], { front: [1, 0.85], bevel: 0.03 }),
					block('plating', [0.2, -0.86, -0.02], [0.2, 0.12, 0.19], { bevel: 0.03, mirror: true }),
					block('accent', [0.2, -0.88, -0.02], [0.204, 0.015, 0.192], {
						bevel: 0.03,
						mirror: true
					}),
					...vents(6, [0.3, 0.06], [-0.88, -0.78], 0.06),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.4, -0.76, -0.02, 0.4),
					...sideLights(0.03, 0.95, -0.03, 0.2)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: [
						...pair(0.03, 0.9, 0.03),
						...pair(0.06, 0.8, 0.03),
						...pair(0.09, 0.7, 0.03),
						...pair(0.12, 0.6, 0.03),
						...pair(0.15, 0.5, 0.03),
						...pair(0.18, 0.4, 0.03)
					],
					turrets: [
						...batteries.flatMap((y) => pair(spearEdge(y) - 0.05, y, 0.05)),
						...pair(0.16, -0.5, 0.05 + rise),
						...pair(0.16, -0.3, 0.05 + rise),
						...pair(0.09, -0.55, top),
						...pair(0.09, -0.4, top),
						...pair(0.3, -0.8, 0.06),
						[0, 0.4, 0.05],
						[0, -0.2, top]
					]
				}
			};
		}
	}
};
