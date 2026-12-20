import {
	band,
	block,
	bothSides,
	cannon,
	canopy,
	clutter,
	drive,
	engineType,
	fin,
	FINS,
	MIRROR,
	pair,
	pipes,
	plate,
	ribs,
	ROUND,
	sideLights,
	slab,
	vents,
	wing,
	WINGS,
	type ShipDesign
} from './shipParts';

/** Models run from about -1 at the engines to 1 at the nose. */
export const SHUTTLE: ShipDesign = {
	id: 'shuttle',
	name: 'Shuttle',
	maker: 'hallam',
	tier: 1,
	description: 'A boxy little short-hop craft. Everyone starts in one.',
	model: {
		details: {
			engine: engineType('Bells'),
			fins: FINS,
			pods: { label: 'Side engine size', min: 0.7, max: 1.4, step: 0.05, start: 1 }
		},
		build: ({ engine, fins, pods }) => {
			const x = 0.42 + 0.17 * pods;
			const body = block('hull', [0, -0.1, 0], [0.84, 1.26, 0.52], { bevel: 0.1 });
			const nose = block('hull', [0, 0.73, 0], [0.84, 0.42, 0.52], {
				front: [0.62, 0.46],
				drop: 0.11,
				bevel: 0.1
			});
			const pod = block('plating', [x, -0.42, -0.06], [0.34 * pods, 1, 0.36 * pods], {
				front: [0.75, 0.7],
				bevel: 0.07,
				hollow: 0.72,
				open: 'front',
				mirror: true
			});
			const main = drive(engine, [[x, -0.9, -0.06, 0.13 * pods]]);
			return {
				parts: [
					body,
					nose,
					band(body, [0.8, 0.94], 'accent', 0.03),
					band(body, [0.06, 0.12], 'trim', 0.02),
					band(nose, [0.86, 1.02], 'plating', 0.02),
					...canopy(
						block('glass', [0, 0.62, 0.23], [0.6, 0.46, 0.2], { front: [0.8, 0.12], drop: 0.1 }),
						1
					),
					block('trim', [0, -0.28, 0.28], [0.46, 0.84, 0.07], { front: [0.85, 0.6] }),
					block('plating', [0, -0.16, 0.33], [0.26, 0.3, 0.07], { bevel: 0.02 }),
					...vents(4, [0, 0.3], [-0.64, -0.4], 0.32),
					block('faction', [0.33, -0.15, 0.262], [0.08, 0.7, 0.012], MIRROR),
					pod,
					band(pod, [0.3, 0.42], 'accent', 0.025),
					block('trim', [x, -0.5, -0.06 + 0.17 * pods], [0.13 * pods, 0.5, 0.06], MIRROR),
					...fin(0.36 * fins, { x: 0.33, z: 0.24, rear: -0.76, front: -0.36, lean: 0.25 }),
					block('plating', [0, -0.76, 0], [0.56, 0.12, 0.34], { bevel: 0.06 }),
					...vents(3, [0.14, 0.2], [-0.74, -0.68], 0.2),
					...main.nozzles,
					...sideLights(0.42 + 0.34 * pods, -0.1, -0.02)
				],
				engines: main.engines,
				hardpoints: {
					guns: [[0, 0.9, 0.08], ...pair(0.5, 0.1, -0.06)],
					turrets: [[0, -0.16, 0.38]]
				}
			};
		}
	}
};

export const SCOUT: ShipDesign = {
	id: 'scout',
	name: 'Scout',
	maker: 'vey',
	tier: 2,
	description: 'A light, narrow ship that is quicker in every direction.',
	model: {
		details: {
			engine: engineType('Spikes'),
			wings: { label: 'Wingspan', min: 0.65, max: 1.5, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, wings, fins }) => {
			const spine = block('hull', [0, -0.28, 0.03], [0.34, 1.08, 0.3], {
				front: [0.85, 0.9],
				bevel: 0.07
			});
			const nose = block('hull', [0, 0.62, 0.015], [0.29, 0.74, 0.27], {
				front: [0.18, 0.25],
				drop: 0.08,
				bevel: 0.05
			});
			const pod = block('plating', [0.3, -0.56, 0], [0.24, 0.66, 0.24], {
				front: [0.8, 0.8],
				bevel: 0.05,
				hollow: 0.74,
				open: 'front',
				mirror: true
			});
			const tip = 0.78 * wings;
			const main = drive(engine, [
				[0, -0.8, 0.02, 0.13],
				[0.3, -0.87, 0, 0.085]
			]);
			return {
				parts: [
					...wing({
						root: { x: 0.12, y: [-0.82, 0.22], z: [-0.09, 0.02] },
						tip: { x: tip, y: [-0.92, -0.56], z: [-0.06, -0.02] }
					}),
					spine,
					nose,
					band(nose, [0.04, 0.12], 'accent', 0.02),
					band(nose, [0.9, 1.02], 'plating', 0.012),
					band(spine, [0.1, 0.16], 'trim', 0.02),
					...canopy(
						block('glass', [0, 0.4, 0.17], [0.2, 0.54, 0.16], { front: [0.4, 0.2], drop: 0.08 }),
						2
					),
					block('plating', [0, -0.22, 0.19], [0.16, 0.68, 0.08], { front: [0.8, 0.7] }),
					...vents(4, [0, 0.12], [-0.5, -0.3], 0.235),
					pod,
					band(pod, [0.78, 0.9], 'accent', 0.016),
					// Small wings beside the nose.
					plate(
						'trim',
						[
							[0.08, 0.5],
							[0.08, 0.7],
							[0.28, 0.5],
							[0.28, 0.44]
						],
						[-0.03, 0.01],
						MIRROR
					),
					slab(
						'plating',
						[
							[-1, -0.1],
							[-0.5, -0.1],
							[-0.66, 0.1],
							[-0.96, 0.1]
						],
						tip,
						0.04,
						MIRROR
					),
					...fin(0.34 * fins, { x: 0.28, z: 0.1, rear: -0.86, front: -0.42, lean: 0.35 }),
					...main.nozzles,
					...sideLights(tip + 0.03, -0.6, 0)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.26, -0.06, 0.04), ...pair(0.6 * wings, -0.5, -0.08)],
					turrets: [[0, -0.2, 0.24]]
				}
			};
		}
	}
};

export const COURIER: ShipDesign = {
	id: 'courier',
	name: 'Courier',
	maker: 'vey',
	tier: 2,
	description: 'A long-bodied runner with a cargo pod on each side.',
	model: {
		details: {
			engine: engineType('Bells'),
			pods: { label: 'Cargo pod length', min: 0.5, max: 1.3, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, pods, fins }) => {
			const body = block('hull', [0, -0.12, 0], [0.42, 1.24, 0.36], { bevel: 0.08 });
			const nose = block('hull', [0, 0.72, 0], [0.42, 0.44, 0.36], {
				front: [0.48, 0.42],
				drop: 0.09,
				bevel: 0.08
			});
			const tank = block('hull', [0.46, -0.15, -0.04], [0.32, 0.86 * pods, 0.3], {
				round: true,
				mirror: true
			});
			const front = 0.43 * pods - 0.15;
			const back = -0.43 * pods - 0.15;
			const main = drive(engine, [
				[0.12, -0.76, 0, 0.1],
				[0.46, back - 0.05, -0.04, 0.07]
			]);
			return {
				parts: [
					body,
					nose,
					band(nose, [0, 0.12], 'accent', 0.025),
					band(nose, [0.84, 1.02], 'plating', 0.015),
					...canopy(
						block('glass', [0, 0.62, 0.18], [0.3, 0.42, 0.15], { front: [0.7, 0.15], drop: 0.09 }),
						1
					),
					block('plating', [0, -0.26, 0.19], [0.2, 0.9, 0.08], { front: [0.8, 0.6] }),
					...clutter(4, 7, [-0.06, 0.06], [-0.5, 0.1], 0.22, 0.05),
					...pipes(2, 0.135, [-0.66, 0.36], 0.18, 0.035),
					// Arms that hold the pods.
					...[-0.36, 0.08].map((y) =>
						block('plating', [0.26, y * pods - 0.15, -0.02], [0.26, 0.13, 0.1], MIRROR)
					),
					tank,
					...ribs(tank, 3, 'trim', 0.02),
					band(tank, [0.4, 0.6], 'faction', 0.014),
					block('plating', [0.46, front + 0.07, -0.04], [0.32, 0.15, 0.3], {
						front: [0.5, 0.5],
						...ROUND,
						...MIRROR
					}),
					block('plating', [0.46, back - 0.03, -0.04], [0.24, 0.06, 0.23], {
						front: [1.3, 1.3],
						...ROUND,
						...MIRROR
					}),
					block('trim', [0.46, -0.15, 0.115], [0.08, 0.7 * pods, 0.03], MIRROR),
					...fin(0.36 * fins, { z: 0.18, rear: -0.76, front: -0.34 }),
					block('plating', [0, -0.74, 0], [0.46, 0.08, 0.3], { bevel: 0.06 }),
					...main.nozzles,
					...sideLights(0.63, -0.1, -0.04)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.18, 0.7, -0.12), ...pair(0.27, 0.1, -0.08)],
					turrets: [
						[0, 0.24, 0.2],
						[0, -0.3, 0.25]
					]
				}
			};
		}
	}
};

export const FIGHTER: ShipDesign = {
	id: 'fighter',
	name: 'Fighter',
	maker: 'corran',
	tier: 3,
	description: 'Two big engines, forward-swept wings and one seat.',
	model: {
		details: {
			engine: engineType('Drums'),
			wings: { label: 'Wingspan', min: 0.8, max: 1.4, step: 0.05, start: 1 },
			guns: { label: 'Guns on each wing', min: 0, max: 3, step: 1, start: 1 },
			fins: FINS
		},
		build: ({ engine, wings, guns, fins }) => {
			const body = block('hull', [0, -0.14, 0.01], [0.28, 1.1, 0.27], { bevel: 0.06 });
			const nose = block('hull', [0, 0.65, 0.01], [0.28, 0.5, 0.27], {
				front: [0.22, 0.28],
				drop: 0.07,
				bevel: 0.06
			});
			const intake = block('plating', [0.23, -0.4, 0], [0.28, 0.78, 0.28], {
				front: [0.85, 0.92],
				bevel: 0.05,
				hollow: 0.78,
				open: 'front',
				mirror: true
			});
			const tip = 0.74 * wings;
			const main = drive(engine, [[0.22, -0.78, 0, 0.13]]);
			return {
				parts: [
					...wing({
						root: { x: 0.2, y: [-0.64, -0.12], z: [-0.07, 0.02] },
						tip: { x: tip, y: [-0.22, 0.04], z: [-0.05, 0] },
						marked: 0.22
					}),
					body,
					nose,
					band(body, [0.9, 1], 'accent', 0.025),
					band(nose, [0.82, 1.02], 'plating', 0.012),
					...canopy(
						block('glass', [0, 0.34, 0.18], [0.18, 0.5, 0.17], { front: [0.5, 0.2], drop: 0.08 }),
						2
					),
					block('plating', [0, -0.28, 0.16], [0.14, 0.72, 0.1], { front: [0.9, 0.9] }),
					...vents(5, [0, 0.1], [-0.58, -0.3], 0.213),
					intake,
					band(intake, [0.3, 0.36], 'trim', 0.014),
					block('trim', [0.23, -0.42, 0.14], [0.1, 0.4, 0.03], MIRROR),
					// The pod on each wing tip.
					block('plating', [tip, -0.1, -0.025], [0.11, 0.44, 0.13], {
						front: [0.6, 0.6],
						bevel: 0.03,
						mirror: true
					}),
					block('accent', [tip, -0.16, 0.045], [0.05, 0.22, 0.015], MIRROR),
					...Array.from({ length: guns }, (_, i) =>
						cannon([tip - i * 0.15, i ? -0.12 : 0.04, i ? -0.06 : -0.025], 0.44, 0.045)
					).flat(),
					...fin(0.4 * fins, { x: 0.32, z: 0.08, rear: -0.86, front: -0.44, lean: 0.3 }),
					...main.nozzles,
					...sideLights(tip + 0.07, -0.12, -0.03)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.6 * wings, 0.06, -0.06), ...pair(0.17, 0.4, -0.09)],
					turrets: [[0, -0.12, 0.22]]
				}
			};
		}
	}
};

export const HEAVY_FIGHTER: ShipDesign = {
	id: 'heavy-fighter',
	name: 'Heavy fighter',
	maker: 'corran',
	tier: 3,
	description: 'A seat strapped between two engines, each with a cannon through the middle.',
	model: {
		details: {
			engine: engineType('Bells'),
			nacelles: { label: 'Nacelle size', min: 0.8, max: 1.25, step: 0.05, start: 1 },
			barrels: { label: 'Barrel length', min: 0.3, max: 1.3, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, nacelles, barrels, fins }) => {
			const x = 0.32 + 0.17 * nacelles;
			const size = 0.32 * nacelles;
			const body = block('hull', [0, -0.16, 0.02], [0.26, 0.8, 0.28], {
				front: [1, 0.95],
				bevel: 0.07
			});
			const nose = block('trim', [0, 0.5, 0.015], [0.26, 0.52, 0.266], {
				front: [0.14, 0.2],
				drop: 0.07,
				bevel: 0.06
			});
			const nacelle = block('plating', [x, -0.26, 0], [size, 0.84, size], {
				round: true,
				mirror: true
			});
			const main = drive(engine, [
				[x, -0.72, 0, 0.12 * nacelles],
				[0, -0.6, 0.02, 0.07]
			]);
			return {
				parts: [
					...wing({
						root: { x: 0.08, y: [-0.5, 0.06], z: [-0.07, 0.05] },
						tip: { x, y: [-0.56, -0.08], z: [-0.06, 0.04] },
						marked: 0
					}),
					body,
					nose,
					band(nose, [0, 0.1], 'accent', 0.02),
					...canopy(
						block('glass', [0, 0.16, 0.19], [0.17, 0.5, 0.17], { front: [0.5, 0.2], drop: 0.07 }),
						2
					),
					block('plating', [0, -0.34, 0.17], [0.15, 0.4, 0.1], { front: [0.9, 0.9] }),
					...vents(3, [0, 0.11], [-0.5, -0.3], 0.222),
					nacelle,
					band(nacelle, [0.02, 0.1], 'trim', 0.03),
					band(nacelle, [0.2, 0.42], 'faction', 0.014),
					band(nacelle, [0.5, 0.54], 'nozzles', 0.02),
					band(nacelle, [0.58, 0.62], 'nozzles', 0.02),
					block('plating', [x, 0.24, 0], [size, 0.18, size], {
						front: [0.55, 0.55],
						...ROUND,
						...MIRROR
					}),
					// Armor over the outside of each nacelle.
					block('hull', [x + size * 0.36, -0.26, 0.02], [size * 0.42, 0.62, size * 0.86], {
						front: [0.8, 0.7],
						bevel: 0.04,
						mirror: true
					}),
					...clutter(9, 5, [x - 0.05, x + 0.03], [-0.6, 0], size * 0.46, 0.045),
					...cannon([x, 0.3, 0], 0.66 * barrels, 0.1 * nacelles),
					...fin(0.3 * fins, {
						x: x + 0.02,
						z: size * 0.42,
						rear: -0.68,
						front: -0.32,
						lean: 0.4
					}),
					...main.nozzles,
					...sideLights(x + size * 0.6, -0.2, 0)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.24, 0.08, -0.08), ...pair(0.1, 0.5, -0.1)],
					turrets: [[0, -0.34, 0.23]]
				}
			};
		}
	}
};

export const KESTREL: ShipDesign = {
	id: 'kestrel',
	name: 'Kestrel',
	maker: 'corran',
	tier: 4,
	description:
		'Closer to a missile with a seat than a ship with guns. Nothing this well armed is faster.',
	model: {
		details: {
			engine: engineType('Bells'),
			wings: WINGS,
			neck: { label: 'Neck thickness', min: 0.7, max: 1.6, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, wings, neck: thick, fins }) => {
			const neck = block('plating', [0, 0.27, 0], [0.12 * thick, 0.66, 0.12 * thick], ROUND);
			const head = block('hull', [0, 0.66, 0], [0.16, 0.22, 0.15], ROUND);
			const nose = block('hull', [0, 0.875, 0], [0.16, 0.25, 0.15], {
				front: [0.14, 0.14],
				drop: 0.025,
				round: true
			});
			const shoulder = block('hull', [0, -0.2, 0], [0.29, 0.42, 0.28], {
				front: [0.5 * thick, 0.5 * thick],
				round: true
			});
			const body = block('hull', [0, -0.56, 0], [0.29, 0.32, 0.28], ROUND);
			const tail = block('plating', [0, -0.78, 0], [0.22, 0.14, 0.22], {
				front: [1.3, 1.27],
				round: true
			});
			const tip = 0.58 * wings;
			const main = drive(engine, [
				[0, -0.83, 0, 0.095],
				[0.2, -0.76, -0.01, 0.045]
			]);
			return {
				parts: [
					neck,
					...ribs(neck, 7, 'trim', 0.022),
					...pipes(1, 0.055 * thick, [-0.02, 0.56], 0.045 * thick, 0.022),
					head,
					band(head, [0.02, 0.2], 'accent', 0.014),
					block('plating', [0, 0.52, 0], [0.12 * thick, 0.08, 0.12 * thick], {
						front: [1.3 / thick, 1.25 / thick],
						round: true
					}),
					nose,
					...canopy(
						block('glass', [0, 0.78, 0.055], [0.11, 0.3, 0.09], { front: [0.35, 0.2], drop: 0.05 }),
						2
					),
					shoulder,
					band(shoulder, [0.8, 0.9], 'accent', 0.018),
					band(shoulder, [0.3, 0.34], 'trim', 0.012),
					body,
					band(body, [0.04, 0.12], 'trim', 0.02),
					band(body, [0.86, 0.94], 'trim', 0.02),
					tail,
					block('plating', [0, -0.42, 0.12], [0.1, 0.56, 0.08], { front: [0.7, 0.5] }),
					...vents(4, [0, 0.08], [-0.68, -0.48], 0.165),
					// Housings where the wings meet the body, with a small engine in each.
					block('plating', [0.2, -0.54, -0.01], [0.12, 0.42, 0.12], {
						front: [0.6, 0.7],
						bevel: 0.025,
						hollow: 0.7,
						open: 'front',
						mirror: true
					}),
					...wing({
						root: { x: 0.2, y: [-0.74, -0.34], z: [-0.035, 0.015] },
						tip: { x: tip, y: [-0.98, -0.82], z: [-0.085, -0.065] },
						marked: 0.2
					}),
					block('nozzles', [tip, -0.84, -0.075], [0.025, 0.34, 0.025], { ...ROUND, ...MIRROR }),
					// Vanes ahead of the wings.
					...wing({
						root: { x: 0.08, y: [-0.18, -0.02], z: [-0.02, 0.005] },
						tip: { x: 0.24, y: [-0.24, -0.17], z: [-0.02, -0.005] },
						marked: 0.3,
						plain: true
					}),
					...fin(0.46 * fins, { z: 0.1, rear: -0.78, front: -0.3, sweep: 0.24, thick: 0.03 }),
					...fin(-0.16, { z: -0.1, rear: -0.76, front: -0.46, thick: 0.03 }),
					...main.nozzles,
					...sideLights(tip + 0.015, -0.9, -0.075, 0.7)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.2, -0.34, 0.045), ...pair(0.36 * wings, -0.56, 0.005)],
					turrets: [[0, -0.2, 0.14]]
				}
			};
		}
	}
};

export const GUNBOAT: ShipDesign = {
	id: 'gunboat',
	name: 'Gunboat',
	maker: 'corran',
	tier: 3,
	description: 'A wide, curved wing with a gun on each tip, and room for a turret on its back.',
	model: {
		details: { engine: engineType('Slots'), wings: WINGS, fins: FINS },
		build: ({ engine, wings, fins }) => {
			const x = 0.7 * wings;
			const body = block('hull', [0, -0.14, 0], [0.42, 1.0, 0.32], { bevel: 0.08 });
			const nose = block('hull', [0, 0.56, 0], [0.42, 0.4, 0.32], {
				front: [0.42, 0.4],
				drop: 0.07,
				bevel: 0.08
			});
			const main = drive(engine, [
				[0.12, -0.62, 0, 0.1],
				[0.42, -0.68, -0.03, 0.065]
			]);
			const prong = (front: number, back: number, inset: number): [number, number][] => [
				[x - 0.11 + inset, back],
				[x - 0.12 + inset, front - 0.34],
				[x - 0.04, front],
				[x + 0.04, front],
				[x + 0.13 - inset, front - 0.46],
				[x + 0.09 - inset, back]
			];
			return {
				parts: [
					plate(
						'hull',
						bothSides([
							[0.18, 0.12],
							[x, -0.1],
							[x, -0.7],
							[0.2, -0.7]
						]),
						[-0.1, 0.04],
						{ top: 0.94 }
					),
					plate(
						'plating',
						[
							[0.24, -0.02],
							[x - 0.14, -0.16],
							[x - 0.14, -0.5],
							[0.24, -0.48]
						],
						[0.02, 0.07],
						{ top: 0.9, mirror: true }
					),
					block('accent', [(0.2 + x) / 2, -0.67, -0.02], [x - 0.24, 0.06, 0.15], MIRROR),
					body,
					nose,
					band(nose, [0, 0.12], 'accent', 0.02),
					band(nose, [0.84, 1.02], 'plating', 0.014),
					...canopy(
						block('glass', [0, 0.42, 0.17], [0.26, 0.46, 0.16], { front: [0.55, 0.2], drop: 0.08 }),
						2
					),
					block('plating', [0, -0.3, 0.18], [0.26, 0.62, 0.08], { front: [0.8, 0.6] }),
					...clutter(3, 6, [0.28, x - 0.2], [-0.44, -0.12], 0.06, 0.06),
					...vents(4, [0.14, 0.09], [-0.58, -0.36], 0.165),
					// The prongs that hold the guns.
					plate('plating', prong(0.44, -0.72, 0), [-0.13, 0.05], MIRROR),
					plate('hull', prong(0.2, -0.62, 0.025), [0.05, 0.1], { top: 0.85, mirror: true }),
					block('faction', [x, -0.36, 0.1], [0.14, 0.12, 0.02], MIRROR),
					block('faction', [x, -0.18, 0.1], [0.12, 0.05, 0.02], MIRROR),
					...cannon([x, 0.3, -0.04], 0.36, 0.06),
					...fin(0.28 * fins, { x: 0.46, z: 0.03, rear: -0.72, front: -0.36, lean: 0.35 }),
					...main.nozzles,
					...sideLights(x + 0.13, -0.3, -0.04)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(x - 0.16, -0.02, -0.06), ...pair(0.26, 0.16, -0.08)],
					turrets: [[0, -0.28, 0.22]]
				}
			};
		}
	}
};
