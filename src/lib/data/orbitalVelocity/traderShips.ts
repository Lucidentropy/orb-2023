import type { ModelPart } from '$lib/types/orbitalVelocity';
import {
	band,
	block,
	bridge,
	cannon,
	canopy,
	clutter,
	deckWindows,
	drive,
	engineType,
	fin,
	FINS,
	lathe,
	mast,
	MIRROR,
	pair,
	pipes,
	plate,
	ribs,
	retroDrive,
	ROUND,
	sideLights,
	vents,
	windows,
	wing,
	WINGS,
	type ShipDesign
} from './shipParts';

/** Painted at random, but always the same for a place in the stack. A few belong to whoever it flies for. */
function container(
	index: number,
	at: [number, number, number],
	size: [number, number, number]
): ModelPart {
	const paints: ModelPart['color'][] = [
		'crates',
		'otherCrates',
		'crates',
		'trim',
		'otherCrates',
		'faction',
		'crates',
		'plating'
	];
	const pick = Math.floor(((index * 0.618034 + 0.3) % 1) * paints.length);
	return block(paints[pick], at, size, { container: true });
}

export const MINER: ShipDesign = {
	id: 'miner',
	name: 'Miner',
	maker: 'hallam',
	tier: 3,
	description: 'A grinder with a ship behind it. Rocks go in the front, gravel goes in the tanks.',
	model: {
		details: {
			engine: engineType('Clusters'),
			mouth: { label: 'Mouth size', min: 0.7, max: 1.25, step: 0.05, start: 1 },
			tanks: { label: 'Rows of tanks', min: 1, max: 4, step: 1, start: 3 }
		},
		build: ({ engine, mouth, tanks }) => {
			const wide = 0.84 * mouth;
			const drum = block('hull', [0, 0.5, 0], [wide, 0.42, wide * 0.76], {
				round: true,
				front: [1.06, 1.06],
				hollow: 0.82,
				open: 'front'
			});
			const pitch = 0.78 / tanks;
			const main = drive(engine, [
				[0.17, -0.82, 0.02, 0.1],
				[0.42, -0.74, -0.04, 0.06]
			]);
			return {
				parts: [
					drum,
					band(drum, [0.04, 0.16], 'plating', 0.03),
					band(drum, [0.36, 0.5], 'faction', 0.012),
					band(drum, [0.6, 0.68], 'trim', 0.025),
					// Cutting teeth around the mouth.
					...Array.from({ length: 12 }, (_, i) => {
						const angle = ((i + 0.5) / 12) * Math.PI * 2;
						return block(
							'trim',
							[Math.cos(angle) * wide * 0.48, 0.76, Math.sin(angle) * wide * 0.37],
							[0.08, 0.08, 0.08],
							{ front: [0.6, 0.6] }
						);
					}),
					block('nozzles', [0, 0.5, 0], [0.12, 0.3, 0.12], { ...ROUND, front: [0.3, 0.3] }),
					block('plating', [0, 0.2, 0], [wide * 0.62, 0.22, wide * 0.5], {
						round: true,
						front: [1.4, 1.35]
					}),
					block('plating', [0, -0.32, 0], [0.3, 0.98, 0.3], { bevel: 0.07 }),
					...Array.from({ length: tanks }, (_, i): ModelPart[] => {
						const y = 0.1 - pitch * (i + 0.5);
						const size = Math.min(0.27, pitch * 0.9);
						const tank = block('crates', [0.31, y, -0.02], [size, pitch - 0.05, 0.27], {
							...ROUND,
							...MIRROR
						});
						return [tank, band(tank, [0.42, 0.58], 'otherCrates', 0.012)];
					}).flat(),
					...pipes(2, 0.12, [-0.66, 0.14], 0.17, 0.035),
					...bridge([0, -0.5, 0.13], [0.26, 0.26, 0.2]),
					block('hull', [0, -0.76, 0], [0.72, 0.2, 0.36], { front: [0.85, 0.9], bevel: 0.08 }),
					block('accent', [0, -0.78, 0], [0.74, 0.05, 0.38], { bevel: 0.08 }),
					...vents(3, [0.22, 0.14], [-0.74, -0.68], 0.178),
					...cannon([0.5 * mouth, 0.28, 0.02], 0.5, 0.05),
					block('plating', [0.46 * mouth, 0.34, 0.02], [0.14, 0.12, 0.08], MIRROR),
					...main.nozzles,
					...sideLights(wide * 0.53, 0.46, 0.06)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.36 * mouth, 0.66, 0.2 * mouth),
					turrets: [
						[0, 0.42, 0.34 * mouth],
						[0, -0.52, 0.31]
					]
				}
			};
		}
	}
};

/** Rows of containers that fill the space between the cab and the engines, getting shorter past three. */
function containers(rows: number, layers: number): ModelPart[] {
	const pitch = Math.min(0.4, 1.2 / rows);
	const columns = [-0.356, -0.204, 0.204, 0.356];
	return Array.from({ length: rows }, (_, row) =>
		Array.from({ length: layers * 2 }, (_, tier) =>
			columns.map((x, column) =>
				container(
					row * 17 + tier * 5 + column,
					[x, 0.58 - pitch * (row + 0.5), -0.09 + tier * 0.172],
					[0.144, pitch - 0.03, 0.164]
				)
			)
		)
	).flat(2);
}

export const LIGHT_FREIGHTER: ShipDesign = {
	id: 'light-freighter',
	name: 'Light freighter',
	maker: 'hallam',
	tier: 3,
	description: 'A cab and an engine block with containers strapped in between.',
	model: {
		details: {
			engine: engineType('Drums'),
			rows: { label: 'Rows of containers', min: 0, max: 5, step: 1, start: 3 },
			layers: { label: 'Container layers', min: 1, max: 2, step: 1, start: 1 }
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
			const main = drive(engine, [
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
					...canopy(
						block('glass', [0, 0.84, 0.2], [0.38, 0.22, 0.14], { front: [0.85, 0.2], drop: 0.06 }),
						1
					),
					// The cab's jaw, and the arms that carry its thrusters.
					block('plating', [0.2, 0.9, -0.1], [0.1, 0.22, 0.14], { front: [0.7, 0.5], ...MIRROR }),
					block('trim', [0.3, 0.72, 0.02], [0.08, 0.16, 0.16], { bevel: 0.02, ...MIRROR }),
					...containers(rows, layers),
					stern,
					band(stern, [0.3, 0.42], 'accent', 0.02),
					block('plating', [0, -0.78, 0.24], [0.44, 0.24, 0.07], { front: [0.9, 0.7] }),
					...vents(4, [0.12, 0.14], [-0.86, -0.7], 0.275),
					...clutter(12, 5, [0.26, 0.34], [-0.88, -0.7], 0.21, 0.05),
					mast([0.18, -0.7, 0.26], 0.2, MIRROR),
					...main.nozzles,
					...sideLights(0.46, -0.72, 0)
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

export const CLIPPER: ShipDesign = {
	id: 'clipper',
	name: 'Clipper',
	maker: 'vey',
	tier: 4,
	description: 'A long, slim trader that outruns most of what it can’t fight.',
	model: {
		colors: { hull: [0.5, 0.5, 0.48], trim: [0.2, 0.22, 0.26] },
		details: {
			engine: engineType('Spikes'),
			wings: WINGS,
			holds: { label: 'Cargo hold length', min: 0.5, max: 1.2, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, wings, holds, fins }) => {
			const x = 0.5 * wings;
			const body = block('hull', [0, -0.16, 0], [0.28, 1.16, 0.24], {
				front: [0.82, 0.9],
				bevel: 0.07
			});
			const nose = block('hull', [0, 0.7, 0], [0.23, 0.58, 0.216], {
				front: [0.14, 0.2],
				drop: 0.06,
				bevel: 0.05
			});
			const hold = block('plating', [0.18, -0.02, -0.02], [0.17, 0.74 * holds, 0.2], {
				front: [0.6, 0.7],
				bevel: 0.04,
				mirror: true
			});
			const nacelle = block('hull', [x, -0.62, -0.05], [0.15, 0.5, 0.15], {
				front: [0.5, 0.5],
				round: true,
				mirror: true
			});
			const main = drive(engine, [
				[x, -0.86, -0.05, 0.065],
				[0.07, -0.74, 0, 0.055]
			]);
			return {
				parts: [
					// Struts that sweep out and forward to the engines.
					...wing({
						root: { x: 0.1, y: [-0.7, -0.22], z: [-0.03, 0.04] },
						tip: { x, y: [-0.8, -0.52], z: [-0.07, -0.03] },
						marked: 0.3
					}),
					body,
					nose,
					band(nose, [0, 0.06], 'accent', 0.016),
					band(nose, [0.12, 0.15], 'trim', 0.01),
					band(nose, [0.86, 1.01], 'plating', 0.01),
					...canopy(
						block('glass', [0, 0.62, 0.11], [0.15, 0.4, 0.11], { front: [0.4, 0.2], drop: 0.06 }),
						2,
						'trim'
					),
					block('trim', [0, -0.14, 0.125], [0.13, 0.9, 0.05], { front: [0.6, 0.6] }),
					...windows(8, 0.135, [-0.1, 0.36], 0.05, 0.02),
					hold,
					...ribs(hold, 4, 'trim', 0.012),
					...vents(5, [0, 0.08], [-0.56, -0.3], 0.155),
					nacelle,
					band(nacelle, [0.06, 0.16], 'trim', 0.014),
					band(nacelle, [0.5, 0.6], 'accent', 0.012),
					block('plating', [x, -0.35, -0.05], [0.075, 0.1, 0.075], {
						front: [0.2, 0.2],
						...ROUND,
						...MIRROR
					}),
					...fin(0.28 * fins, { z: 0.11, rear: -0.74, front: -0.36, thick: 0.025 }),
					...main.nozzles,
					...sideLights(x + 0.08, -0.6, -0.05, 0.7)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.13, 0.46, -0.07),
					turrets: [
						[0, 0.28, 0.14],
						[0, -0.16, 0.16]
					]
				}
			};
		}
	}
};

export const BLOCKADE_RUNNER: ShipDesign = {
	id: 'blockade-runner',
	name: 'Blockade runner',
	maker: 'nightjar',
	tier: 4,
	description:
		'Gunmetal, rated for cargo, and never where the patrol was told. Four engines for leaving early.',
	model: {
		colors: {
			hull: [0.11, 0.118, 0.128],
			plating: [0.075, 0.08, 0.088],
			trim: [0.16, 0.165, 0.172],
			nozzles: [0.035, 0.036, 0.04],
			windows: [1, 0.72, 0.18]
		},
		details: {
			engine: engineType('Drums'),
			wings: { label: 'Wingspan', min: 0.8, max: 1.3, step: 0.05, start: 1 },
			belly: { label: 'Hull width', min: 0.7, max: 1.4, step: 0.05, start: 1 },
			barrels: { label: 'Barrel length', min: 0.5, max: 1.3, step: 0.05, start: 1 }
		},
		build: ({ engine, wings, belly, barrels }) => {
			const thick = 0.85 + 0.15 * belly;
			const tip = 0.56 * wings;
			/** Around the body, with its height squashed to match. */
			const hoop = (color: 'trim' | 'faction', y: number, r: number, along: number): ModelPart => ({
				color,
				ring: r * thick,
				at: [0, y, 0],
				tube: [0.005, along],
				squash: 0.9
			});
			/** A short, round-nosed engine pod with its nozzle at `back`. */
			const pod = (x: number, z: number, back: number): ModelPart[] => [
				lathe(
					'plating',
					[x, z],
					[
						[back, 0.07],
						[back + 0.02, 0.079],
						[back + 0.19, 0.079],
						[back + 0.24, 0.071],
						[back + 0.28, 0.052],
						[back + 0.305, 0.024],
						[back + 0.31, 0]
					],
					MIRROR
				),
				{ color: 'trim', ring: 0.08, at: [x, back + 0.11, z], tube: [0.005, 0.012], mirror: true },
				{ color: 'faction', ring: 0.08, at: [x, back + 0.17, z], tube: [0.005, 0.02], mirror: true }
			];
			const main = drive(engine, [
				[0.2, -0.66, 0.15, 0.072],
				[tip, -0.62, -0.015, 0.072]
			]);
			return {
				parts: [
					// Nightjar turns its hulls on a lathe, so this is drawn with smooth curves rather than plates.
					lathe(
						'hull',
						[0, 0],
						(
							[
								[-0.8, 0.07],
								[-0.76, 0.11],
								[-0.68, 0.136],
								[-0.52, 0.149],
								[-0.2, 0.153],
								[0.2, 0.151],
								[0.45, 0.143],
								[0.6, 0.13],
								[0.72, 0.11],
								[0.8, 0.088],
								[0.85, 0.064]
							] as [number, number][]
						).map(([y, r]) => [y, r * thick]),
						{ squash: 0.9 }
					),
					lathe(
						'nozzles',
						[0, 0],
						[
							[0.849, 0.065 * thick],
							[0.9, 0.05 * thick],
							[0.95, 0.03 * thick],
							[0.985, 0]
						],
						{ squash: 0.9 }
					),
					// The crescent of glass over the nose.
					{
						color: 'windows',
						ring: 0.1 * thick,
						at: [0, 0.77, 0],
						tube: [0.012, 0.035],
						squash: 0.9,
						arc: [0.08, 0.42],
						light: 'steady'
					},
					hoop('trim', -0.42, 0.15, 0.008),
					hoop('trim', -0.08, 0.153, 0.008),
					hoop('trim', 0.26, 0.15, 0.008),
					block('trim', [0, -0.25, 0.135 * thick], [0.07, 0.36, 0.02], { bevel: 0.008 }),
					...vents(3, [0, 0.08], [-0.66, -0.5], 0.12 * thick),
					// Low, swept-back wings with an engine on each tip.
					plate(
						'plating',
						[
							[0.1, 0.16],
							[tip, -0.36],
							[tip, -0.56],
							[0.1, -0.5]
						],
						[-0.035, -0.005],
						{ mirror: true }
					),
					plate(
						'faction',
						[
							[tip - 0.09, -0.27],
							[tip, -0.36],
							[tip, -0.56],
							[tip - 0.09, -0.55]
						],
						[-0.038, -0.002],
						{ mirror: true }
					),
					// Struts up to the pair of engines over the back.
					block('plating', [0.14, -0.53, 0.1], [0.1, 0.17, 0.025], {
						front: [1, 0.6],
						mirror: true
					}),
					...pod(0.2, 0.15, -0.66),
					...pod(tip, -0.015, -0.62),
					...main.nozzles,
					// Long guns slung along both sides of the nose.
					block('plating', [0.15, 0.2, -0.07], [0.05, 0.4, 0.045], {
						...ROUND,
						...MIRROR,
						front: [0.8, 0.8]
					}),
					block('plating', [0.11, 0.2, -0.05], [0.05, 0.3, 0.02], MIRROR),
					...cannon([0.15, 0.36, -0.07], 0.5 * barrels, 0.032),
					...sideLights(tip + 0.08, -0.5, -0.015, 0.6)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.15, 0.62, -0.07), ...pair(tip, -0.3, -0.02)],
					turrets: [
						[0, 0.18, 0.14],
						[0, -0.3, 0.145],
						[0, -0.62, 0.12]
					]
				}
			};
		}
	}
};

export const LINER: ShipDesign = {
	id: 'liner',
	name: 'Liner',
	maker: 'vey',
	tier: 4,
	description: 'Three decks, a pool, and a glass roof over the good seats. Fly it gently.',
	model: {
		colors: {
			hull: [0.62, 0.62, 0.6],
			plating: [0.3, 0.31, 0.33],
			trim: [0.16, 0.17, 0.19],
			glass: [0.02, 0.05, 0.08]
		},
		details: {
			engine: engineType('Slots'),
			wings: WINGS,
			dome: { label: 'Glass roof length', min: 0.5, max: 1.25, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, wings, dome, fins }) => {
			const body = block('hull', [0, -0.14, 0], [0.38, 1.2, 0.3], { bevel: 0.11 });
			const nose = block('hull', [0, 0.7, 0], [0.38, 0.5, 0.3], {
				front: [0.3, 0.35],
				drop: 0.06,
				bevel: 0.1
			});
			const roof = block('glass', [0, 0.12, 0.14], [0.22, 0.86 * dome, 0.1], {
				front: [0.75, 0.75],
				bevel: 0.035,
				gloss: 1
			});
			const pod = block('hull', [0.28, -0.62, -0.03], [0.17, 0.56, 0.18], {
				front: [0.45, 0.5],
				bevel: 0.05,
				mirror: true
			});
			const main = drive(engine, [
				[0.28, -0.88, -0.03, 0.055],
				[0, -0.74, 0.01, 0.075]
			]);
			const slowing = retroDrive([
				[0.045, 0.955, -0.03, 0.013],
				[0.2, 0.36, -0.07, 0.014, true]
			]);
			return {
				parts: [
					...wing({
						root: { x: 0.14, y: [-0.82, -0.36], z: [-0.07, 0] },
						tip: { x: 0.62 * wings, y: [-0.98, -0.8], z: [-0.06, -0.035] },
						marked: 0.2
					}),
					...wing({
						root: { x: 0.14, y: [0.26, 0.52], z: [-0.04, 0.01] },
						tip: { x: 0.36 * wings, y: [0.18, 0.28], z: [-0.035, -0.01] },
						marked: 0.35,
						plain: true
					}),
					body,
					nose,
					band(body, [0.06, 0.1], 'trim', 0.014),
					band(nose, [0.02, 0.07], 'accent', 0.012),
					roof,
					...ribs(roof, 7, 'hull', 0.01),
					...deckWindows(nose, 11, 0.016, 0.028),
					...deckWindows(nose, 11, 0.012, -0.012),
					block('plating', [0, 0.68, 0.12], [0.16, 0.26, 0.07], { front: [0.5, 0.4], drop: 0.045 }),
					...windows(18, 0.192, [-0.6, 0.42], 0.035, 0.018),
					...windows(18, 0.192, [-0.6, 0.42], -0.02, 0.018),
					block('faction', [0.193, -0.1, 0.007], [0.01, 1, 0.014], MIRROR),
					block('plating', [0, -0.5, 0.15], [0.2, 0.34, 0.07], { front: [0.85, 0.7] }),
					...vents(4, [0, 0.14], [-0.62, -0.48], 0.186),
					pod,
					band(pod, [0.1, 0.2], 'trim', 0.012),
					band(pod, [0.5, 0.56], 'accent', 0.012),
					...fin(0.34 * fins, { z: 0.14, rear: -0.74, front: -0.36, sweep: 0.2, thick: 0.03 }),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.63 * wings, -0.88, -0.045, 0.6)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.12, 0.66, 0.04),
					turrets: [
						[0, -0.34, 0.16],
						[0, 0.6, 0.105]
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
		colors: { crates: [0.23, 0.23, 0.22], otherCrates: [0.2, 0.12, 0.04] },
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
					row % 3 === 1 ? 'otherCrates' : 'crates',
					[Math.cos(angle) * 0.24, 0.48 - pitch * (row + 0.5), Math.sin(angle) * 0.2],
					[size, pitch - 0.07, size],
					ROUND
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
					band(tank, [0.42, 0.56], row === 0 ? 'faction' : 'trim', 0.01)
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
			const main = drive(engine, [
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
					...clutter(14, 5, [0.02, 0.07], [0.76, 0.86], 0.14, 0.024),
					...pipes(3, 0.02, [-0.66, 0.56], 0.34, 0.026),
					stern,
					band(stern, [0.36, 0.5], 'accent', 0.016),
					...bridge([0, -0.76, 0.2], [0.24, 0.16, 0.17]),
					...vents(3, [0.2, 0.1], [-0.86, -0.74], 0.205),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.29, -0.76, 0, 0.7)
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

/** Layers of containers on each side of the spine, lying across the ship. */
function stacks(rows: number, layers: number): ModelPart[] {
	const pitch = 1.28 / Math.max(6, rows);
	return Array.from({ length: rows * layers * 2 }, (_, i) => {
		const row = i % rows;
		const side = Math.floor(i / rows) % 2 ? 1 : -1;
		const layer = Math.floor(i / rows / 2);
		return container(
			i * 3 + layer,
			[side * 0.24, 0.7 - pitch * (row + 0.5), -0.02 + layer * 0.16],
			[0.345, pitch - 0.016, 0.155]
		);
	});
}

export const HEAVY_FREIGHTER: ShipDesign = {
	id: 'heavy-freighter',
	name: 'Heavy freighter',
	maker: 'hallam',
	tier: 4,
	description: 'A small town’s worth of containers with engines on one end. Plan your turns early.',
	model: {
		details: {
			engine: engineType('Drums'),
			rows: { label: 'Rows of containers', min: 0, max: 10, step: 1, start: 9 },
			layers: { label: 'Container layers', min: 1, max: 3, step: 1, start: 2 }
		},
		build: ({ engine, rows, layers }) => {
			const spine = block('plating', [0, 0, 0], [0.12, 1.6, 0.18], { bevel: 0.02 });
			const bow = block('hull', [0, 0.84, 0], [0.5, 0.26, 0.26], {
				front: [0.5, 0.55],
				drop: 0.03,
				bevel: 0.06
			});
			const stern = block('hull', [0, -0.8, 0.02], [0.8, 0.34, 0.34], {
				front: [0.9, 0.9],
				bevel: 0.07
			});
			const main = drive(engine, [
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
					...pipes(2, 0.018, [-0.6, 0.7], 0.1, 0.022),
					bow,
					band(bow, [0.06, 0.16], 'accent', 0.012),
					band(bow, [0.88, 1.01], 'plating', 0.01),
					...deckWindows(bow, 9, 0.02, 0.03),
					...deckWindows(bow, 9, 0.012, -0.012),
					...clutter(8, 8, [0.05, 0.17], [0.76, 0.88], 0.11, 0.028),
					...stacks(rows, layers),
					// Frames that hold the stacks in place.
					...[-0.58, 0.06, 0.7].map((y) =>
						block('trim', [0, y, -0.02 + (layers - 1) * 0.085], [0.74, 0.016, layers * 0.17 + 0.02])
					),
					stern,
					band(stern, [0.28, 0.36], 'accent', 0.012),
					band(stern, [0.7, 0.74], 'trim', 0.008),
					...bridge([0, -0.75, 0.18], [0.34, 0.15, 0.22]),
					...clutter(2, 12, [0.2, 0.34], [-0.92, -0.68], 0.17, 0.035),
					...vents(4, [0.27, 0.1], [-0.94, -0.84], 0.185),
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
