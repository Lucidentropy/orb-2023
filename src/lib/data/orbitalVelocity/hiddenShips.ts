import { capitalDrive, thresholdDeck, bulwarkDeck } from './capitalParts';
import type { ModelPart } from '$lib/types/orbitalVelocity';
import {
	block,
	bothSides,
	bridge,
	canopy,
	clutter,
	drive,
	engineType,
	GLASS,
	lathe,
	mast,
	MIRROR,
	pair,
	plate,
	retroDrive,
	ribs,
	ROUND,
	sideLights,
	slab,
	vents,
	windows,
	type ShipDesign
} from './shipParts';
import { solid } from './solidParts';

/** A ball along y, as a lathe profile, `r` across with its middle at `y`. */
const ball = (y: number, r: number, steps = 10): [number, number][] =>
	Array.from({ length: steps + 1 }, (_, i) => {
		const angle = Math.PI * (1 - i / steps);
		return [y + Math.cos(angle) * r, Math.sin(angle) * r];
	});

/** An octagon seen from above, `r` from its middle to each corner. */
const octagon = (r: number): [number, number][] =>
	Array.from({ length: 8 }, (_, i) => {
		const angle = ((i + 0.5) / 8) * Math.PI * 2;
		return [Math.cos(angle) * r, Math.sin(angle) * r];
	});

export const DEFENSE_PLATFORM: ShipDesign = {
	id: 'defense-platform',
	name: 'Defense platform',
	maker: 'corran',
	tier: 1,
	hidden: true,
	description:
		'A gun on an armored platform, anchored next to a station. It never leaves: when one is destroyed, its wreck stays where it was.',
	model: {
		colors: {
			hull: [0.13, 0.135, 0.145],
			plating: [0.07, 0.072, 0.08],
			trim: [0.22, 0.22, 0.21]
		},
		details: {},
		build: () => ({
			parts: [
				plate('plating', octagon(0.9), [-0.2, -0.05], { top: 0.85 }),
				plate('hull', octagon(0.82), [-0.05, 0.08], { top: 0.88 }),
				plate('faction', octagon(0.84), [0.02, 0.05]),
				plate('trim', octagon(0.5), [0.08, 0.14], { top: 0.85 }),
				...[0, 1, 2, 3].flatMap((i) => {
					const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
					const [c, s] = [Math.cos(angle), Math.sin(angle)];
					return [
						block('plating', [c * 0.78, s * 0.78, -0.1], [0.2, 0.2, 0.22], { bevel: 0.04 }),
						block('windows', [c * 0.86, s * 0.86, 0.03], [0.05, 0.05, 0.04], { light: 'blink' })
					];
				}),
				...clutter(7, 10, [0.55, 0.7], [-0.4, 0.4], 0.08, 0.08),
				mast([0.42, -0.42, 0.1], 0.45),
				block('trim', [-0.45, 0.4, 0.12], [0.12, 0.12, 0.08], { round: true })
			],
			engines: [],
			hardpoints: { guns: [], turrets: [[0, 0, 0.14]] }
		})
	}
};

export const THRESHOLD: ShipDesign = {
	id: 'threshold',
	name: 'Far Threshold',
	maker: 'corran',
	tier: 6,
	hidden: true,
	description:
		'A research ship that went out past the charts with an experimental drive and came back years late, with nobody aboard. Nobody will say where it has been since.',
	model: {
		colors: {
			hull: [0.07, 0.075, 0.085],
			plating: [0.045, 0.048, 0.055],
			trim: [0.13, 0.135, 0.145],
			windows: [0.55, 0.75, 1]
		},
		details: {},
		build: () => {
			const main = capitalDrive(1, [
				[0.055, -0.95, 0.055, 0.04],
				[0.055, -0.95, -0.055, 0.04]
			]);
			const pods = capitalDrive(0, [[0.33, -0.28, 0, 0.03]]);
			const spine = block('plating', [0, 0.27, 0], [0.045, 0.72, 0.045]);
			const core = block('plating', [0, -0.3, 0], [0.09, 0.2, 0.09], ROUND);
			return {
				parts: [
					// The long command section at the front, with its antennas.
					block('hull', [0, 0.8, 0.005], [0.085, 0.36, 0.08], { bevel: 0.012, front: [0.8, 0.8] }),
					block('plating', [0, 0.8, 0.05], [0.06, 0.28, 0.025], { bevel: 0.006 }),
					block('hull', [0, 0.72, -0.06], [0.05, 0.14, 0.05], { bevel: 0.008 }),
					block('trim', [0.048, 0.84, 0], [0.012, 0.22, 0.05], MIRROR),

					...windows(14, 0.044, [0.66, 0.95], 0.015, 0.006),
					...[0.9, 0.82, 0.7].map((y, i) => mast([0, y, 0.06], 0.08 + 0.03 * (i % 2))),
					mast([0.025, 0.76, 0.06], 0.06),

					// The thin, ribbed spine back to the drive.
					spine,
					...ribs(spine, 22, 'trim', 0.012),
					block('trim', [0, 0.27, 0.03], [0.012, 0.7, 0.012]),
					...[0.45, 0.2].map((y) => mast([0, y, 0.025], 0.07)),
					mast([0.02, 0.32, 0.025], 0.05),

					// The flat cross section, with an engine pod out on each side.
					plate(
						'hull',
						bothSides([
							[0.05, -0.06],
							[0.3, -0.18],
							[0.3, -0.33],
							[0.07, -0.36]
						]),
						[-0.02, 0.02],
						{ top: 0.8 }
					),
					block('plating', [0, -0.2, 0.025], [0.12, 0.28, 0.03], { bevel: 0.008 }),

					block('hull', [0.33, -0.19, 0], [0.065, 0.2, 0.05], {
						bevel: 0.012,
						front: [0.7, 0.8],
						mirror: true
					}),
					block('plating', [0.33, -0.16, 0.026], [0.045, 0.12, 0.01], MIRROR),

					// The ribbed core, then the great sphere of the drive.
					core,
					...ribs(core, 6, 'hull', 0.02),
					lathe('hull', [0, 0], ball(-0.66, 0.27, 14)),
					...[0.25, 0.4, 0.6, 0.75].map((share) => ({
						color: 'trim' as const,
						ring: 0.27 * Math.sin(share * Math.PI) + 0.004,
						at: [0, -0.66 + 0.27 * Math.cos(share * Math.PI), 0] as [number, number, number],
						tube: [0.008, 0.014] as [number, number]
					})),
					{
						color: 'plating',
						ring: 0.275,
						at: [0, -0.66, 0],
						tube: [0.01, 0.06],
						arc: [0.05, 0.45]
					},
					{
						color: 'plating',
						ring: 0.275,
						at: [0, -0.66, 0],
						tube: [0.01, 0.06],
						arc: [0.55, 0.95]
					},
					block('plating', [0.2, -0.6, 0], [0.12, 0.1, 0.06], { bevel: 0.01, mirror: true }),
					...thresholdDeck(),
					...main.nozzles,
					...pods.nozzles,
					...sideLights(0.36, -0.2, 0, 0.3)
				],
				engines: [...main.engines, ...pods.engines],
				hardpoints: {
					guns: pair(0.03, 0.97, 0),
					turrets: [[0, 0.62, 0.05], ...pair(0.2, -0.2, 0.03)]
				}
			};
		}
	}
};

export const WREN: ShipDesign = {
	id: 'wren',
	name: 'Wren',
	maker: 'hallam',
	tier: 3,
	hidden: true,
	description:
		'An old mid-bulk transport that has been patched more times than it has been paid. Nine crew, one working stove and a very loyal pilot.',
	model: {
		colors: {
			hull: [0.24, 0.2, 0.15],
			plating: [0.12, 0.1, 0.085],
			trim: [0.3, 0.27, 0.22],
			windows: [1, 0.78, 0.4]
		},
		details: {},
		build: () => {
			const tail = drive(1, [[0, -0.8, 0.05, 0.05]]);
			const pods = drive(1, [[0.46, -0.43, -0.02, 0.034]]);
			return {
				parts: [
					// The head and its long neck.
					lathe(
						'hull',
						[0, 0.03],
						[
							[0.3, 0.06],
							[0.5, 0.065],
							[0.6, 0.09],
							[0.72, 0.12],
							[0.84, 0.115],
							[0.92, 0.085],
							[0.97, 0.045],
							[0.99, 0]
						],
						{ squash: 0.72 }
					),
					block('glass', [0, 0.9, 0.08], [0.11, 0.06, 0.03], { ...GLASS, front: [0.7, 0.6] }),
					block('trim', [0, 0.72, 0.105], [0.05, 0.12, 0.02], { bevel: 0.008 }),

					// The round belly that holds the cargo.
					lathe(
						'hull',
						[0, -0.02],
						[
							[-0.82, 0.07],
							[-0.72, 0.17],
							[-0.52, 0.25],
							[-0.2, 0.27],
							[0.1, 0.24],
							[0.3, 0.16],
							[0.42, 0.07],
							[0.46, 0]
						],
						{ squash: 0.62 }
					),
					block('plating', [0, -0.25, -0.15], [0.3, 0.5, 0.04], { bevel: 0.02 }),
					block('trim', [0, -0.1, 0.16], [0.14, 0.34, 0.03], { bevel: 0.01 }),
					...windows(7, 0.15, [-0.1, 0.2], 0.08, 0.009),

					// Engine pods on arms that swing them, and the great round engine at the tail.
					block('plating', [0.33, -0.2, -0.02], [0.24, 0.08, 0.03], MIRROR),
					lathe(
						'plating',
						[0.46, -0.02],
						[
							[-0.42, 0.06],
							[-0.3, 0.07],
							[-0.05, 0.07],
							[0.04, 0.05],
							[0.08, 0]
						],
						MIRROR
					),
					{
						color: 'accent',
						ring: 0.07,
						at: [0.46, -0.32, -0.02],
						tube: [0.006, 0.02],
						mirror: true
					},
					block('plating', [0, -0.7, 0.05], [0.1, 0.16, 0.08], ROUND),
					{
						color: 'windows',
						ring: 0.1,
						at: [0, -0.8, 0.05],
						tube: [0.025, 0.05],
						light: 'steady'
					},
					{ color: 'trim', ring: 0.13, at: [0, -0.79, 0.05], tube: [0.012, 0.03] },
					...tail.nozzles,
					...pods.nozzles,
					...sideLights(0.5, -0.2, -0.02, 0.6)
				],
				engines: [...tail.engines, ...pods.engines],
				hardpoints: {
					guns: pair(0.05, 0.6, -0.02),
					turrets: [[0, -0.2, 0.16]]
				}
			};
		}
	}
};

export const PARCEL: ShipDesign = {
	id: 'parcel',
	name: 'Parcel Comet',
	maker: 'vey',
	tier: 3,
	hidden: true,
	description:
		'A delivery ship from a small and badly run courier firm. It gets there, more or less, with more or less of the parcel.',
	model: {
		colors: {
			hull: [0.07, 0.3, 0.1],
			plating: [0.04, 0.16, 0.06],
			trim: [0.5, 0.06, 0.04],
			glass: [0.25, 0.4, 0.45]
		},
		details: {},
		build: () => {
			const main = drive(0, [[0, -0.8, 0, 0.075]]);
			return {
				parts: [
					// A long round body that narrows to its one engine.
					lathe(
						'hull',
						[0, 0],
						[
							[-0.82, 0.09],
							[-0.66, 0.16],
							[-0.36, 0.21],
							[0, 0.225],
							[0.3, 0.215],
							[0.52, 0.18],
							[0.66, 0.14],
							[0.74, 0.11]
						]
					),
					// The big round window at the front.
					lathe(
						'glass',
						[0, 0],
						[
							[0.72, 0.115],
							[0.8, 0.105],
							[0.87, 0.08],
							[0.92, 0.045],
							[0.94, 0]
						],
						GLASS
					),
					{ color: 'trim', ring: 0.118, at: [0, 0.725, 0], tube: [0.008, 0.02] },
					{ color: 'trim', ring: 0.2, at: [0, -0.62, 0], tube: [0.008, 0.03] },

					// The fin on top, and two small ones at the sides.
					slab(
						'hull',
						[
							[-0.8, 0.12],
							[-0.4, 0.19],
							[-0.62, 0.44],
							[-0.8, 0.44]
						],
						0,
						0.03
					),
					plate(
						'hull',
						[
							[0.18, -0.38],
							[0.34, -0.62],
							[0.34, -0.76],
							[0.18, -0.7]
						],
						[-0.02, 0.005],
						MIRROR
					),
					...windows(5, 0.2, [-0.25, 0.25], 0.06, 0.012),
					...main.nozzles,
					...sideLights(0.34, -0.7, 0, 0.5)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.1, 0.5, -0.05),
					turrets: [[0, 0, 0.2]]
				}
			};
		}
	}
};

export const BULWARK: ShipDesign = {
	id: 'bulwark',
	name: 'Old Bulwark',
	maker: 'corran',
	tier: 6,
	hidden: true,
	description:
		'A carrier from a war most people only read about, kept flying long after its sisters were scrapped. Its crew still runs drills, and they are very good at them.',
	model: {
		colors: {
			hull: [0.2, 0.2, 0.195],
			plating: [0.11, 0.11, 0.11],
			trim: [0.28, 0.275, 0.265]
		},
		details: {},
		build: () => {
			const main = capitalDrive(0, [
				[0.055, -0.86, 0.035, 0.04],
				[0.055, -0.86, -0.045, 0.04],
				[0.15, -0.84, -0.005, 0.04]
			]);
			const slowing = retroDrive([
				[0.06, 0.94, -0.04, 0.01],
				[0.215, 0.7, -0.02, 0.01, true],
				[0.33, 0.35, -0.02, 0.01, true],
				[0.33, -0.35, -0.02, 0.01, true],
				[0.2, -0.72, -0.02, 0.01, true]
			]);
			const body = block('hull', [0, -0.36, 0], [0.26, 0.92, 0.17], {
				front: [0.8, 0.9],
				bevel: 0.02
			});
			return {
				parts: [
					// The flat, wide head.
					plate(
						'hull',
						bothSides([
							[0.05, 0.98],
							[0.2, 0.9],
							[0.22, 0.56],
							[0.12, 0.46]
						]),
						[-0.06, 0.06],
						{ top: 0.92 }
					),
					plate(
						'plating',
						bothSides([
							[0.04, 0.94],
							[0.16, 0.86],
							[0.17, 0.6],
							[0.1, 0.52]
						]),
						[0.06, 0.08],
						{ top: 0.9 }
					),

					// The neck, and the long body behind it.
					block('hull', [0, 0.28, 0], [0.13, 0.42, 0.11], { bevel: 0.015 }),
					...ribs(block('plating', [0, 0.28, 0], [0.13, 0.42, 0.11]), 6, 'plating', 0.02),
					body,
					...ribs(body, 8, 'plating', 0.02),

					...vents(10, [0.08, 0.04], [-0.7, 0], 0.088),
					...bridge([0, -0.12, 0.085], [0.07, 0.08, 0.06]),

					// A flight pod along each side, open at both ends.
					block('plating', [0.29, -0.02, -0.005], [0.1, 1.12, 0.07], {
						front: [1, 0.85],
						bevel: 0.01,
						mirror: true
					}),
					block('nozzles', [0.29, 0.555, -0.005], [0.07, 0.02, 0.045], MIRROR),
					block('nozzles', [0.29, -0.585, -0.005], [0.07, 0.02, 0.045], MIRROR),
					block('trim', [0.29, -0.02, 0.031], [0.06, 1, 0.004], MIRROR),
					...windows(30, 0.341, [-0.5, 0.5], -0.005, 0.006),
					...[0.3, -0.05, -0.4].map((y) => block('hull', [0.2, y, 0], [0.1, 0.08, 0.05], MIRROR)),

					// The engines at the stern.
					block('hull', [0, -0.8, 0], [0.36, 0.1, 0.18], { bevel: 0.02 }),
					...bulwarkDeck(),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.34, -0.5, 0, 0.3),
					...sideLights(0.2, 0.85, 0, 0.25)
				] as ModelPart[],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: [...pair(0.08, 0.92, 0.06), ...pair(0.17, 0.75, 0.06)],
					turrets: [
						...[0.6, 0.4, 0.2, 0, -0.2, -0.4].flatMap((y) => pair(0.32, y, 0.035)),
						...[-0.7, -0.5, -0.3, -0.1, 0.1].flatMap((y) => pair(0.09, y, 0.09)),
						...pair(0.12, 0.75, 0.08)
					]
				}
			};
		}
	}
};

export const CAMPER: ShipDesign = {
	id: 'camper',
	name: 'Star Camper',
	maker: 'hallam',
	tier: 2,
	hidden: true,
	description:
		'A camper van somebody bolted wings and a pair of rockets to. It still has the bunk beds, the little kitchen and the bumper stickers.',
	model: {
		colors: {
			hull: [0.62, 0.58, 0.48],
			plating: [0.16, 0.15, 0.14],
			trim: [0.45, 0.2, 0.06],
			glass: [0.2, 0.28, 0.32]
		},
		details: {},
		build: () => {
			const main = drive(4, [[0.11, -0.84, 0.02, 0.05]]);
			return {
				parts: [
					// A boxy van with a sloped windscreen at the front.
					block('hull', [0, -0.08, 0.02], [0.34, 1.4, 0.36], { bevel: 0.03 }),
					block('hull', [0, 0.76, -0.04], [0.34, 0.32, 0.24], {
						bevel: 0.03,
						front: [0.96, 0.55]
					}),
					block('glass', [0, 0.73, 0.1], [0.3, 0.1, 0.07], { ...GLASS, front: [1, 0.3] }),
					block('plating', [0, 0.92, -0.1], [0.32, 0.04, 0.06], { bevel: 0.01 }),
					// Stripes down the sides, windows and a door.
					block('trim', [0.171, -0.08, 0.02], [0.004, 1.38, 0.05], MIRROR),
					block('accent', [0.171, -0.08, -0.04], [0.004, 1.38, 0.025], MIRROR),
					...windows(5, 0.172, [-0.6, 0.3], 0.11, 0.02),
					block('plating', [0.172, 0.45, -0.02], [0.004, 0.12, 0.22], MIRROR),
					// The roof: an air conditioner and a ladder.
					block('plating', [0, -0.2, 0.22], [0.16, 0.18, 0.05], { bevel: 0.01 }),
					block('trim', [0.12, -0.78, 0.1], [0.01, 0.02, 0.24], MIRROR),
					// Wheels underneath, which don't do much out here.
					...[0.45, -0.55].map((y) =>
						block('nozzles', [0.15, y, -0.17], [0.05, 0.16, 0.12], { bevel: 0.03, mirror: true })
					),
					// Wings and rockets.
					plate(
						'plating',
						[
							[0.17, 0.1],
							[0.48, -0.32],
							[0.48, -0.46],
							[0.17, -0.38]
						],
						[-0.03, 0.0],
						MIRROR
					),
					block('trim', [0.47, -0.39, -0.015], [0.03, 0.14, 0.04], MIRROR),
					...main.nozzles,
					...sideLights(0.49, -0.4, -0.015, 0.6)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.12, 0.9, -0.08),
					turrets: [[0, 0.2, 0.22]]
				}
			};
		}
	}
};

/** In the proportions of a real one, with the hollow that the mortar goes in on top. */
export const BRICK: ShipDesign = {
	id: 'brick',
	name: 'Brick',
	maker: 'hallam',
	tier: 1,
	hidden: true,
	description:
		'A cheap transport from a yard that already had a brick mold. Somebody added a cockpit, two engines and a door, and somebody else signed off on it.',
	model: {
		colors: { hull: [0.23, 0.042, 0.02], crates: [0.16, 0.028, 0.014] },
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const main = drive(engine, [[0.24, -1, -0.03, 0.115]]);
			const clay = { surface: 'rough' } as const;
			return {
				parts: [
					block('hull', [0, 0, -0.05], [0.954, 2, 0.51], clay),
					block('crates', [0, 0, 0.206], [0.6, 1.6, 0.004], clay),
					solid(
						'hull',
						[
							[0.3, -1, 0.205],
							[0.477, -1, 0.205],
							[0.477, 1, 0.205],
							[0.3, 1, 0.205]
						],
						[
							[0.34, -1, 0.305],
							[0.477, -1, 0.305],
							[0.477, 1, 0.305],
							[0.34, 1, 0.305]
						],
						{ ...clay, ...MIRROR }
					),
					...[-1, 1].map((end) =>
						solid(
							'hull',
							[
								[-0.3, end * 0.8, 0.205],
								[0.3, end * 0.8, 0.205],
								[0.3, end, 0.205],
								[-0.3, end, 0.205]
							],
							[
								[-0.34, end * 0.84, 0.305],
								[0.34, end * 0.84, 0.305],
								[0.34, end, 0.305],
								[-0.34, end, 0.305]
							],
							clay
						)
					),
					// The cockpit, set in the front of the hollow.
					block('plating', [0, 0.53, 0.25], [0.44, 0.5, 0.09], { bevel: 0.02 }),
					...canopy(
						block('glass', [0, 0.54, 0.35], [0.36, 0.42, 0.2], { front: [0.8, 0.3], drop: 0.06 }),
						2,
						'trim'
					),
					// A roof hatch, a vent and an aerial behind it.
					block('plating', [0, -0.05, 0.215], [0.26, 0.26, 0.03], { bevel: 0.01 }),
					block('trim', [0, -0.05, 0.235], [0.14, 0.03, 0.02]),
					...vents(4, [0, 0.3], [-0.68, -0.44], 0.212),
					mast([0.22, 0.2, 0.2], 0.34),
					// A door and portholes in each side.
					block('plating', [0.477, 0.42, -0.06], [0.016, 0.24, 0.36], MIRROR),
					block('trim', [0.487, 0.34, -0.06], [0.012, 0.03, 0.07], MIRROR),
					...[0.08, -0.16, -0.4].flatMap((y) => [
						block('plating', [0.477, y, 0.04], [0.016, 0.13, 0.13], MIRROR),
						block('windows', [0.485, y, 0.04], [0.008, 0.08, 0.08], { ...MIRROR, light: 'steady' })
					]),
					// Headlights and a bumper.
					block('plating', [0, 1.01, -0.2], [0.84, 0.04, 0.07], { bevel: 0.01 }),
					block('windows', [0.34, 1.005, 0], [0.1, 0.03, 0.08], { ...MIRROR, light: 'steady' }),
					// Small steering thrusters, strapped on near the corners.
					...[0.8, -0.78].flatMap((y) => [
						block('trim', [0, y, -0.058], [0.966, 0.05, 0.51]),
						block('plating', [0.5, y, 0.02], [0.05, 0.13, 0.13], { ...MIRROR, bevel: 0.01 }),
						block('nozzles', [0.528, y, 0.02], [0.02, 0.08, 0.08], MIRROR)
					]),
					// Landing skids.
					block('trim', [0.32, 0, -0.38], [0.05, 1.5, 0.03], MIRROR),
					...[0.5, -0.5].map((y) => block('plating', [0.32, y, -0.34], [0.04, 0.06, 0.08], MIRROR)),
					block('plating', [0, -1.01, -0.03], [0.84, 0.05, 0.34], { bevel: 0.02 }),
					...main.nozzles,
					...sideLights(0.49, -0.6, 0.12)
				],
				engines: main.engines,
				hardpoints: { guns: [], turrets: [] }
			};
		}
	}
};
