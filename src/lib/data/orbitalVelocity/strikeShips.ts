import { capitalDrive } from './capitalParts';
import {
	barrel,
	blade,
	bubble,
	cab,
	dressed,
	drum,
	form,
	hose,
	lamps,
	near,
	reshape,
	steps,
	tailFin
} from './hullForms';
import { block, engineType, FINS, GLASS, MIRROR, pair, WINGS, type ShipDesign } from './shipParts';
import type { Point } from './solidParts';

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
			const hull = form([
				[0.92, 0.012, -0.05, -0.06, -0.072],
				[0.84, 0.045, -0.012, -0.05, -0.09, 0.9],
				[0.66, 0.088, 0.048, -0.03, -0.112, 0.78],
				[0.44, 0.122, 0.1, -0.01, -0.125, 0.7],
				[0.18, 0.146, 0.13, 0, -0.13, 0.66],
				[-0.15, 0.156, 0.146, 0.01, -0.13, 0.64],
				[-0.5, 0.146, 0.144, 0.01, -0.125, 0.66],
				[-0.7, 0.115, 0.115, 0.01, -0.1, 0.75]
			]);
			const px = 0.235;
			const intake = form(
				[
					[0.04, 0.108, 0.126, 0, -0.118, 0.55],
					[-0.02, 0.128, 0.142, 0, -0.135, 0.55],
					[-0.25, 0.146, 0.152, 0, -0.146, 0.62],
					[-0.55, 0.15, 0.15, 0, -0.145, 0.78],
					[-0.74, 0.136, 0.136, 0, -0.134, 0.95],
					[-0.8, 0.126, 0.126, 0, -0.126, 1]
				],
				px
			);
			const tip = 0.74 * wings;
			const out = (share: number) => 0.2 + (tip - 0.2) * share;
			const pod = drum(
				[tip, -0.025],
				[
					[0.16, 0.012],
					[0.12, 0.04],
					[0, 0.06],
					[-0.2, 0.06],
					[-0.32, 0.04],
					[-0.36, 0.018]
				],
				1.05,
				0.85
			);
			const main = capitalDrive(engine, [[0.22, -0.78, 0, 0.13]]);
			return {
				parts: [
					// Forward-swept wings, with a pod on each tip.
					...dressed(
						{
							front: [
								[0.2, 0, -0.03],
								[out(0.3), -0.09, -0.03],
								[out(0.7), -0.03, -0.028],
								[tip, 0.06, -0.025]
							],
							back: [
								[0.2, -0.66, -0.03],
								[out(0.3), -0.5, -0.03],
								[out(0.7), -0.32, -0.028],
								[tip, -0.22, -0.025]
							],
							thick: [0.05, 0.02]
						},
						{ marked: 0.2, seed: 8, flap: [0.1, 0.7] }
					),
					...hull.body('hull'),
					...hull.plates(13, [-0.66, 0.12], [20, 72], [5, 2], MIRROR),
					hull.patch('plating', [0.3, 0.9], [205, 335], 0.004),
					hull.hoop('plating', [0.8, 0.915], 0.004),
					hull.hoop('accent', [0.4, 0.46], 0.006),
					hull.patch('accent', [0.5, 0.78], [6, 18], 0.004, MIRROR),
					hull.seam(0.7, [0, 180]),
					hull.seam(0.24, [-20, 200]),
					// Gun ports on both sides of the nose.
					hull.patch('nozzles', [0.54, 0.7], [-26, -10], 0.004, MIRROR),
					...cab(
						hull,
						[
							[0.58, 52, 0.028, 0.084],
							[0.39, 42, 0.04, 0.176],
							[0.21, 38, 0.046, 0.21],
							[0.05, 42, 0.055, 0.214]
						],
						{ open: 1 }
					),
					...form([
						[0.09, 0.07, 0.222, 0.09, 0, 0.86],
						[-0.04, 0.076, 0.23, 0.09, 0, 0.72],
						[-0.3, 0.07, 0.212, 0.09, 0, 0.7],
						[-0.54, 0.05, 0.18, 0.09, 0, 0.75],
						[-0.72, 0.016, 0.13, 0.08, 0]
					]).body('plating'),
					...hull.works(6, 10, [-0.58, 0], [54, 66], 0.03, MIRROR),
					...hull.louvre(5, [-0.6, -0.34], [70, 110]),
					// Intakes that run back into the engines.
					...intake.body('hull', { front: 0.84, depth: 0.24 }),
					intake.hoop('plating', [-0.02, 0.036], 0.008),
					intake.hoop('trim', [-0.3, -0.27], 0.008),
					intake.hoop('plating', [-0.79, -0.7], 0.01),
					...intake.plates(24, [-0.68, -0.32], [-60, 200], [2, 6]),
					intake.plate('accent', [-0.24, -0.06], [66, 114], 0.01),
					...intake.louvre(4, [-0.52, -0.36], [70, 112]),
					...intake.works(18, 7, [-0.68, -0.06], [30, 60], 0.035),
					// A splitter in each intake.
					block('trim', [px, -0.01, 0], [0.012, 0.1, 0.22], MIRROR),
					...pod.body('plating', { back: 0.7, depth: 0.04 }),
					pod.hoop('hull', [-0.05, 0.02], 0.006),
					pod.patch('accent', [-0.26, -0.08], [62, 118], 0.004),
					...Array.from({ length: guns }, (_, i) =>
						barrel([tip - i * 0.15, i ? -0.12 : 0.08, i ? -0.07 : -0.025], 0.44, 0.05)
					).flat(),
					...tailFin(0.4 * fins, {
						x: 0.31,
						z: 0.11,
						rear: -0.84,
						front: -0.38,
						lean: 0.3,
						seed: 14,
						thick: 0.022
					}),
					...tailFin(-0.12 * fins, {
						x: 0.3,
						z: -0.1,
						rear: -0.76,
						front: -0.5,
						lean: -0.4,
						thick: 0.016
					}),
					...main.nozzles,
					...lamps(tip + 0.062, -0.12, -0.03, 0.9)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.6 * wings, 0, -0.06), ...pair(0.13, 0.44, -0.09)],
					turrets: [[0, -0.12, 0.222]]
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
			const r = 0.165 * nacelles;
			const hull = form([
				[0.77, 0.014, -0.05, -0.062, -0.075],
				[0.68, 0.048, -0.012, -0.05, -0.095, 0.9],
				[0.5, 0.092, 0.05, -0.03, -0.12, 0.78],
				[0.28, 0.126, 0.11, 0, -0.13, 0.7],
				[0, 0.142, 0.15, 0.01, -0.13, 0.66],
				[-0.32, 0.138, 0.155, 0.01, -0.125, 0.66],
				[-0.5, 0.112, 0.13, 0.015, -0.1, 0.75],
				[-0.57, 0.085, 0.105, 0.02, -0.07, 0.88]
			]);
			const nacelle = drum(
				[x, 0],
				[
					[0.36, r * 0.52],
					[0.3, r * 0.72],
					[0.18, r * 0.95],
					[0.02, r * 1.03],
					[-0.3, r * 1.03],
					[-0.55, r * 0.95],
					[-0.68, r * 0.8]
				]
			);
			// Armor wrapped around the outside of each nacelle.
			const cowl = form(
				[
					[0.2, r * 0.7, r * 0.5, 0, -r * 0.5, 0.8],
					[0.12, r * 0.92, r * 0.72, 0, -r * 0.72, 0.68],
					[-0.05, r * 0.98, r * 0.8, 0, -r * 0.8, 0.62],
					[-0.4, r * 0.98, r * 0.8, 0, -r * 0.8, 0.62],
					[-0.56, r * 0.82, r * 0.6, 0, -r * 0.6, 0.7]
				],
				x + r * 0.28
			);
			const main = capitalDrive(engine, [
				[x, -0.72, 0, 0.12 * nacelles],
				[0, -0.6, 0.02, 0.07]
			]);
			return {
				parts: [
					// The thick wing that joins it all.
					...dressed(
						{
							front: [
								[0.08, 0.2, -0.01],
								[0.22, 0.04, -0.01],
								[x, -0.02, -0.01]
							],
							back: [
								[0.08, -0.52, -0.01],
								[0.22, -0.52, -0.01],
								[x, -0.58, -0.01]
							],
							thick: [0.085, 0.055]
						},
						{ marked: 0, seed: 6, flap: [0.3, 0.75] }
					),
					hose(
						'nozzles',
						[
							[0.12, -0.12, 0.1],
							[0.2, -0.14, 0.13],
							[x - r, -0.16, 0.08]
						],
						0.014
					),
					hose(
						'trim',
						[
							[0.12, -0.19, 0.1],
							[0.2, -0.22, 0.13],
							[x - r, -0.24, 0.08]
						],
						0.011
					),
					...hull.body('hull'),
					...hull.plates(19, [-0.46, 0.06], [12, 70], [4, 2], MIRROR),
					hull.patch('plating', [0.2, 0.75], [205, 335], 0.004),
					hull.hoop('plating', [0.64, 0.765], 0.004),
					hull.hoop('accent', [0.32, 0.37], 0.007),
					hull.patch('trim', [0.42, 0.62], [4, 20], 0.004, MIRROR),
					hull.seam(0.54, [0, 180]),
					...cab(
						hull,
						[
							[0.44, 52, 0.03, 0.088],
							[0.26, 42, 0.044, 0.18],
							[0.07, 38, 0.052, 0.214],
							[-0.1, 42, 0.06, 0.216]
						],
						{ edge: 0.01 }
					),
					...form([
						[-0.08, 0.078, 0.222, 0.09, 0, 0.8],
						[-0.18, 0.084, 0.228, 0.09, 0, 0.68],
						[-0.36, 0.076, 0.214, 0.09, 0, 0.68],
						[-0.52, 0.045, 0.17, 0.09, 0, 0.8]
					]).body('plating'),
					...hull.louvre(4, [-0.48, -0.32], [30, 56], MIRROR),
					...nacelle.body('plating'),
					...nacelle.plates(27, [-0.62, 0.1], [60, 260], [4, 4]),
					nacelle.hoop('trim', [-0.67, -0.61], 0.014),
					nacelle.hoop('nozzles', [0.04, 0.065], 0.012),
					nacelle.hoop('nozzles', [0.09, 0.115], 0.012),
					nacelle.hoop('faction', [-0.24, -0.06], 0.011),
					// Cooling slots around the nose of each nacelle.
					...steps(7)
						.slice(1)
						.map((turn) =>
							nacelle.patch('nozzles', [0.2, 0.31], [turn * 360 - 9, turn * 360 + 9], 0.003, near)
						),
					...nacelle.works(31, 12, [-0.56, 0], [100, 150], 0.042),
					...cowl.body('hull'),
					...cowl.plates(39, [-0.5, 0.12], [-60, 80], [4, 3]),
					cowl.patch('faction', [-0.3, -0.2], [-40, 66], 0.012),
					...cowl.louvre(4, [-0.46, -0.34], [30, 66]),
					...barrel([x, 0.3, 0], 0.66 * barrels, 0.11 * nacelles),
					...tailFin(0.3 * fins, {
						x: x + 0.01,
						z: r * 0.9,
						rear: -0.66,
						front: -0.28,
						lean: 0.4,
						seed: 23
					}),
					...main.nozzles,
					...lamps(x + r * 1.29, -0.12, 0, 0.95)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.24, 0.08, -0.08), ...pair(0.09, 0.46, -0.1)],
					turrets: [[0, -0.27, 0.218]]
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
			const n = 0.06 * thick;
			const neck = drum(
				[0, 0],
				[
					[0.6, n],
					[0.4, n * 0.94],
					[0.2, n * 0.94],
					[-0.02, n * 1.15]
				]
			);
			const head = form([
				[0.995, 0.004, -0.02, -0.025, -0.03],
				[0.94, 0.026, 0.004, -0.02, -0.044],
				[0.84, 0.056, 0.038, -0.01, -0.062, 0.95],
				[0.72, 0.078, 0.066, -0.002, -0.074, 0.9],
				[0.6, 0.082, 0.074, 0, -0.076, 0.9],
				[0.53, 0.07, 0.066, 0, -0.066, 0.95],
				[0.49, n, n, 0, -n]
			]);
			const body = form([
				[0.04, n * 1.1, n * 1.1, 0, -n * 1.1],
				[-0.06, 0.092, 0.09, 0, -0.088, 0.95],
				[-0.2, 0.128, 0.124, 0, -0.12, 0.88],
				[-0.38, 0.146, 0.142, 0, -0.138, 0.85],
				[-0.6, 0.146, 0.142, 0, -0.138, 0.87],
				[-0.74, 0.128, 0.124, 0, -0.122, 0.94],
				[-0.84, 0.102, 0.1, 0, -0.1]
			]);
			const tip = 0.58 * wings;
			const out = (share: number) => 0.14 + (tip - 0.14) * share;
			const housing = drum(
				[0.2, -0.01],
				[
					[-0.26, 0.042],
					[-0.3, 0.056],
					[-0.45, 0.066],
					[-0.65, 0.064],
					[-0.76, 0.052]
				],
				1,
				0.88
			);
			const main = capitalDrive(engine, [
				[0, -0.83, 0, 0.095],
				[0.2, -0.76, -0.01, 0.045]
			]);
			return {
				parts: [
					// The neck: a bare spar in rings, with pipes along it.
					...neck.body('plating'),
					...steps(8).map((share) => {
						const y = 0.03 + share * 0.43;
						return neck.hoop('trim', [y - 0.012, y + 0.012], 0.011);
					}),
					...[52, 128, 0, 180].map((angle) =>
						hose(
							'nozzles',
							[-0.06, 0.05, 0.25, 0.45, 0.52].map((y, i) =>
								neck.on(Math.max(-0.02, y), angle, i % 4 ? 0.013 : 0.004)
							),
							0.006,
							near
						)
					),
					...head.body('hull'),
					head.hoop('plating', [0.9, 0.992], 0.003),
					head.hoop('accent', [0.535, 0.575], 0.006),
					head.seam(0.66, [180, 360]),
					head.patch('accent', [0.68, 0.88], [-4, 6], 0.003, MIRROR),
					head.patch('plating', [0.62, 0.88], [215, 325], 0.003),
					...head.plates(3, [0.58, 0.8], [-34, 28], [3, 2], MIRROR),
					...bubble(
						[
							[0.9, 0.008, 0.02, 0, -0.02],
							[0.85, 0.032, 0.05, 0.01, -0.02, 0.95],
							[0.77, 0.05, 0.09, 0.02, -0.02, 0.9],
							[0.68, 0.054, 0.106, 0.03, -0.02, 0.88],
							[0.61, 0.045, 0.1, 0.035, -0.02, 0.9],
							[0.56, 0.026, 0.082, 0.04, -0.02]
						],
						[0.655, 0.78],
						{ collar: [0.008, 0.36], width: 0.005 }
					),
					...body.body('hull'),
					...body.plates(45, [-0.72, -0.14], [-50, 62], [5, 4], MIRROR),
					body.hoop('accent', [-0.17, -0.13], 0.007),
					body.hoop('trim', [-0.78, -0.75], 0.01),
					body.hoop('trim', [-0.44, -0.42], 0.007),
					...body.louvre(5, [-0.7, -0.5], [68, 112]),
					...body.works(16, 9, [-0.42, -0.2], [64, 80], 0.024, MIRROR),
					...form([
						[-0.14, 0.012, 0.115, 0.08, 0],
						[-0.24, 0.04, 0.152, 0.08, 0, 0.85],
						[-0.4, 0.042, 0.172, 0.08, 0, 0.8],
						[-0.52, 0.02, 0.15, 0.08, 0]
					]).body('plating'),
					// Housings where the wings meet the body, with a small engine in each.
					...housing.body('plating', { front: 0.8, depth: 0.12 }),
					housing.hoop('hull', [-0.31, -0.27], 0.005),
					housing.hoop('trim', [-0.75, -0.72], 0.006),
					...housing.plates(9, [-0.7, -0.36], [-30, 200], [2, 4]),
					...dressed(
						{
							front: [
								[0.14, -0.22, -0.012],
								[out(0.3), -0.46, -0.02],
								[out(0.65), -0.68, -0.042],
								[tip, -0.82, -0.075]
							],
							back: [
								[0.14, -0.74, -0.012],
								[out(0.3), -0.78, -0.02],
								[out(0.65), -0.86, -0.042],
								[tip, -0.98, -0.075]
							],
							thick: [0.036, 0.01]
						},
						{ marked: 0.2, seed: 12 }
					),
					...drum(
						[tip, -0.075],
						[
							[-0.62, 0.002],
							[-0.7, 0.01],
							[-0.84, 0.016],
							[-0.98, 0.014],
							[-1.02, 0.004]
						]
					).body('nozzles'),
					// Vanes ahead of the wings.
					...dressed(
						{
							front: [
								[0.07, 0.0, -0.005],
								[0.24, -0.15, -0.012]
							],
							back: [
								[0.07, -0.18, -0.005],
								[0.24, -0.23, -0.012]
							],
							thick: [0.014, 0.006]
						},
						{ marked: 0.3, flap: null, seed: 2 }
					),
					...tailFin(0.46 * fins, {
						z: 0.12,
						rear: -0.78,
						front: -0.3,
						sweep: 0.24,
						thick: 0.018,
						seed: 11
					}),
					...tailFin(-0.16, { z: -0.12, rear: -0.76, front: -0.46, thick: 0.015 }),
					...main.nozzles,
					...lamps(tip + 0.014, -0.86, -0.075, 0.6)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.2, -0.34, 0.045), ...pair(0.36 * wings, -0.56, 0.005)],
					turrets: [[0, -0.32, 0.165]]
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
			const hull = form([
				[0.79, 0.07, -0.055, -0.075, -0.1, 0.9],
				[0.72, 0.125, 0, -0.06, -0.13, 0.78],
				[0.56, 0.175, 0.066, -0.03, -0.155, 0.7],
				[0.34, 0.208, 0.125, -0.01, -0.165, 0.64],
				[0.05, 0.22, 0.158, 0, -0.168, 0.6],
				[-0.35, 0.215, 0.162, 0, -0.165, 0.6],
				[-0.56, 0.195, 0.145, 0, -0.15, 0.66],
				[-0.65, 0.165, 0.12, 0, -0.125, 0.76]
			]);
			// The armored prongs that hold the guns.
			const prongs = [
				[0.46, 0.036, 0.004, -0.04, -0.084, 0.85],
				[0.36, 0.066, 0.038, -0.04, -0.112, 0.7],
				[0.12, 0.104, 0.082, -0.035, -0.138, 0.6],
				[-0.2, 0.126, 0.106, -0.03, -0.146, 0.56],
				[-0.5, 0.118, 0.1, -0.03, -0.14, 0.58],
				[-0.68, 0.092, 0.074, -0.03, -0.118, 0.68],
				[-0.76, 0.062, 0.04, -0.03, -0.09, 0.8]
			];
			const prong = form(prongs, x);
			const main = capitalDrive(engine, [
				[0.12, -0.62, 0, 0.1],
				[0.42, -0.68, -0.03, 0.065]
			]);
			const mid = (0.2 + x) / 2;
			return {
				parts: [
					// A thick wing that arches from the hull out to the prongs.
					...dressed(
						{
							front: [
								[0.16, 0.32, 0],
								[mid - 0.08, 0.04, 0.02],
								[mid + 0.08, -0.06, 0.01],
								[x, -0.04, -0.03]
							],
							back: [
								[0.16, -0.68, 0],
								[mid - 0.08, -0.7, 0.02],
								[mid + 0.08, -0.72, 0.01],
								[x, -0.7, -0.03]
							],
							thick: [0.105, 0.07]
						},
						{ marked: 0, seed: 44, flap: null }
					),
					blade({
						front: [
							[0.2, -0.6, 0.004],
							[mid, -0.62, 0.02],
							[x, -0.62, -0.02]
						],
						back: [
							[0.2, -0.76, 0.004],
							[mid, -0.77, 0.02],
							[x, -0.76, -0.02]
						],
						thick: [0.05, 0.045]
					}).body('accent', [0.05, 0.8]),
					...hull.body('hull'),
					...hull.plates(48, [-0.54, 0.2], [8, 62], [5, 2], MIRROR),
					hull.patch('plating', [0.2, 0.78], [205, 335], 0.004),
					hull.hoop('plating', [0.7, 0.775], 0.005),
					hull.hoop('accent', [0.34, 0.4], 0.008),
					hull.patch('accent', [0.44, 0.68], [5, 15], 0.004, MIRROR),
					hull.seam(0.24, [-20, 200]),
					hull.seam(-0.2, [-20, 200]),
					...cab(
						hull,
						[
							[0.62, 50, 0.055, 0.062],
							[0.46, 42, 0.072, 0.17],
							[0.28, 38, 0.084, 0.208],
							[0.09, 42, 0.096, 0.212]
						],
						{ edge: 0.011 }
					),
					// The raised back, with the turret's ring on it.
					...form([
						[0.12, 0.112, 0.216, 0.1, 0, 0.78],
						[0, 0.134, 0.222, 0.1, 0, 0.62],
						[-0.36, 0.128, 0.218, 0.1, 0, 0.6],
						[-0.56, 0.082, 0.182, 0.1, 0, 0.7]
					]).body('plating'),
					{
						color: 'trim',
						plan: steps(20)
							.slice(1)
							.map((turn) => [
								Math.cos(turn * Math.PI * 2) * 0.078,
								-0.2 + Math.sin(turn * Math.PI * 2) * 0.078
							]),
						z: [0.2, 0.232]
					},
					...hull.louvre(5, [-0.54, -0.34], [40, 60], MIRROR),
					...hull.works(52, 12, [-0.3, 0.1], [50, 64], 0.034, MIRROR),
					hose(
						'trim',
						[
							[0.17, -0.02, 0.115],
							[0.26, -0.1, 0.13],
							[mid, -0.18, 0.12],
							[x - 0.08, -0.22, 0.06]
						],
						0.012
					),
					hose(
						'nozzles',
						[
							[0.17, -0.09, 0.115],
							[0.26, -0.17, 0.13],
							[mid, -0.25, 0.12],
							[x - 0.08, -0.29, 0.06]
						],
						0.012
					),
					...prong.body('plating'),
					// Armor over the top of each prong.
					...form(
						reshape(prongs.slice(1), ([y, wide, top, waist, under, round]) => [
							y - 0.03,
							wide * 0.84,
							top + 0.02,
							waist,
							under * 0.9,
							round
						]),
						x
					).body('hull'),
					prong.hoop('plating', [0.02, 0.05], 0.026),
					prong.hoop('trim', [-0.62, -0.58], 0.026),
					...prong.plates(62, [-0.54, 0], [-70, 60], [4, 4]),
					prong.patch('faction', [-0.5, -0.36], [52, 128], 0.028),
					prong.patch('faction', [-0.3, -0.25], [52, 128], 0.028),
					...prong.louvre(4, [-0.2, -0.04], [60, 120]).map((part) => ({
						...part,
						skin: part.skin.map((row) => row.map(([a, b, c]): Point => [a, b, c + 0.02]))
					})),
					prong.patch('glass', [0.3, 0.38], [16, 50], 0.004, GLASS),
					...barrel([x, 0.36, -0.04], 0.36, 0.07),
					...tailFin(0.28 * fins, {
						x: 0.44,
						z: 0.07,
						rear: -0.74,
						front: -0.3,
						lean: 0.35,
						seed: 71,
						thick: 0.024
					}),
					block('plating', [0.42, -0.66, -0.03], [0.24, 0.06, 0.14], { ...MIRROR, bevel: 0.03 }),
					...main.nozzles,
					...lamps(x + 0.128, -0.3, -0.03)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(x - 0.16, -0.02, -0.06), ...pair(0.26, 0.16, -0.08)],
					turrets: [[0, -0.2, 0.232]]
				}
			};
		}
	}
};
