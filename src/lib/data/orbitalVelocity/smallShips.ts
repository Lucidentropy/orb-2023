import { capitalDrive } from './capitalParts';
import { blade, cab, dressed, drum, form, hose, lamps, near, nearBoth, tailFin } from './hullForms';
import { block, engineType, FINS, GLASS, MIRROR, pair, type ShipDesign } from './shipParts';
import type { Point } from './solidParts';

export { FIGHTER, GUNBOAT, HEAVY_FIGHTER, KESTREL } from './strikeShips';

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
			const z = -0.06;
			const r = 0.165 * pods;
			const hull = form([
				[0.95, 0.17, -0.07, -0.12, -0.18, 0.75],
				[0.89, 0.27, 0, -0.11, -0.22, 0.68],
				[0.74, 0.355, 0.1, -0.08, -0.25, 0.6],
				[0.52, 0.405, 0.2, -0.04, -0.265, 0.55],
				[0.25, 0.42, 0.255, -0.01, -0.27, 0.5],
				[-0.3, 0.42, 0.265, 0, -0.27, 0.5],
				[-0.6, 0.4, 0.25, 0, -0.255, 0.54],
				[-0.75, 0.33, 0.21, 0, -0.21, 0.62]
			]);
			const pod = drum(
				[x, z],
				[
					[0.1, r * 0.82],
					[0.04, r * 0.96],
					[-0.15, r * 1.06],
					[-0.55, r * 1.04],
					[-0.8, r * 0.9],
					[-0.9, r * 0.78]
				],
				1.02,
				0.82
			);
			const main = capitalDrive(engine, [[x, -0.9, z, 0.13 * pods]]);
			return {
				parts: [
					...hull.body('hull'),
					...hull.plates(11, [-0.6, 0.16], [6, 60], [4, 2], MIRROR),
					hull.seam(0.2, [-30, 210]),
					hull.seam(-0.34, [-30, 210]),
					hull.patch('plating', [0.55, 0.94], [200, 340], 0.005),
					hull.plate('plating', [0.82, 0.92], [6, 34], 0.006, MIRROR),
					hull.patch('windows', [0.84, 0.9], [12, 28], 0.008, { ...MIRROR, light: 'steady' }),
					hull.hoop('accent', [0.22, 0.3], 0.01),
					hull.hoop('trim', [-0.68, -0.63], 0.012),
					hull.patch('faction', [-0.58, 0.18], [62, 70], 0.012, MIRROR),
					// The windscreen wraps around the whole front of the cab.
					...cab(
						hull,
						[
							[0.86, 46, 0.13, 0.055],
							[0.77, 43, 0.16, 0.15],
							[0.66, 41, 0.18, 0.234],
							[0.44, 38, 0.2, 0.285],
							[0.2, 44, 0.2, 0.28]
						],
						{ edge: 0.016 }
					),
					// A door with a porthole on each side.
					hull.plate('plating', [-0.02, 0.17], [-32, 24], 0.008, MIRROR),
					hull.plate('hull', [0, 0.15], [-28, 20], 0.013, MIRROR),
					hull.patch('glass', [0.045, 0.105], [2, 14], 0.017, { ...MIRROR, ...GLASS }),
					hull.plate('trim', [0.012, 0.024], [-12, 0], 0.02, nearBoth),
					// Radiators and a hatch along the roof.
					...hull.louvre(6, [-0.6, -0.34], [70, 110]),
					hull.plate('plating', [-0.28, -0.02], [72, 108], 0.02),
					hull.plate('hull', [-0.24, -0.06], [77, 103], 0.032),
					...hull.works(4, 9, [-0.3, 0.12], [108, 124], 0.045),
					...hull.works(9, 7, [-0.6, -0.36], [54, 62], 0.04, MIRROR),
					hose(
						'trim',
						[hull.on(-0.6, 118, 0.012), hull.on(-0.3, 121, 0.02), hull.on(0.1, 118, 0.012)],
						0.012,
						near
					),
					// Stub wings carry the engines.
					blade({
						front: [
							[0.36, 0.02, z],
							[x, -0.08, z]
						],
						back: [
							[0.36, -0.66, z],
							[x, -0.66, z]
						],
						thick: [0.08, 0.06]
					}).body('plating'),
					...pod.body('plating', { front: 0.8, depth: 0.2 }),
					pod.hoop('hull', [0.02, 0.09], 0.01),
					pod.hoop('accent', [-0.18, -0.08], 0.01),
					pod.hoop('trim', [-0.84, -0.78], 0.014),
					...pod.plates(5, [-0.76, -0.2], [-60, 240], [2, 5]),
					pod.plate('trim', [-0.7, -0.26], [74, 106], 0.02),
					...pod.louvre(4, [-0.62, -0.4], [24, 58]),
					...drum(
						[x, z],
						[
							[0.12, 0.002],
							[0.06, r * 0.3],
							[-0.05, r * 0.42]
						]
					).body('trim'),
					...tailFin(0.36 * fins, {
						x: 0.31,
						z: 0.22,
						rear: -0.76,
						front: -0.34,
						lean: 0.25,
						thick: 0.028
					}),
					// Landing skids.
					hose(
						'plating',
						[
							[0.24, 0.5, -0.25],
							[0.26, 0.36, -0.33],
							[0.26, -0.4, -0.33],
							[0.24, -0.54, -0.25]
						],
						0.022,
						MIRROR
					),
					...main.nozzles,
					...lamps(x + r * 1.08, -0.1, z, 1.1)
				],
				engines: main.engines,
				hardpoints: {
					guns: [[0, 0.88, 0], ...pair(0.5, 0.1, z)],
					turrets: [[0, -0.15, hull.on(-0.15, 90, 0.03)[2]]]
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
			const hull = form([
				[0.99, 0.006, -0.058, -0.064, -0.07],
				[0.9, 0.032, -0.022, -0.055, -0.082, 0.95],
				[0.7, 0.078, 0.042, -0.035, -0.1, 0.88],
				[0.45, 0.122, 0.1, -0.012, -0.118, 0.8],
				[0.18, 0.152, 0.146, 0, -0.124, 0.74],
				[-0.12, 0.17, 0.172, 0.012, -0.12, 0.7],
				[-0.45, 0.17, 0.178, 0.02, -0.112, 0.7],
				[-0.72, 0.15, 0.156, 0.02, -0.096, 0.76],
				[-0.8, 0.12, 0.126, 0.02, -0.08, 0.85]
			]);
			const pod = drum(
				[0.3, 0],
				[
					[-0.2, 0.088],
					[-0.25, 0.108],
					[-0.42, 0.124],
					[-0.68, 0.12],
					[-0.84, 0.1],
					[-0.88, 0.09]
				],
				0.98,
				0.86
			);
			const tip = 0.78 * wings;
			const out = (share: number) => 0.1 + (tip - 0.1) * share;
			const front: Point[] = [
				[0.1, 0.34, -0.035],
				[out(0.3), -0.02, -0.038],
				[out(0.66), -0.36, -0.042],
				[tip, -0.62, -0.05]
			];
			const back: Point[] = [
				[0.1, -0.76, -0.035],
				[out(0.3), -0.76, -0.038],
				[out(0.66), -0.83, -0.042],
				[tip, -0.93, -0.05]
			];
			const main = capitalDrive(engine, [
				[0, -0.8, 0.02, 0.13],
				[0.3, -0.87, 0, 0.085]
			]);
			return {
				parts: [
					...dressed({ front, back, thick: [0.052, 0.014] }, { seed: 21, marked: 0.16 }),
					...hull.body('hull'),
					...hull.plates(7, [-0.72, 0.1], [14, 74], [5, 2], MIRROR),
					hull.patch('plating', [0.35, 0.95], [205, 335], 0.004),
					hull.seam(0.66, [0, 360]),
					hull.seam(0.02, [0, 180]),
					hull.hoop('plating', [0.86, 0.985], 0.004),
					hull.hoop('accent', [0.22, 0.28], 0.007),
					hull.patch('accent', [0.32, 0.8], [8, 15], 0.004, MIRROR),
					// Sensor windows behind the nose cone.
					hull.patch('glass', [0.72, 0.8], [18, 44], 0.004, { ...MIRROR, ...GLASS }),
					...cab(
						hull,
						[
							[0.6, 52, 0.026, 0.08],
							[0.41, 42, 0.036, 0.166],
							[0.22, 38, 0.042, 0.2],
							[0.05, 42, 0.05, 0.206]
						],
						{ open: 1 }
					),
					// The spine behind the canopy, with radiators beside it.
					...form([
						[0.09, 0.066, 0.21, 0.1, 0, 0.88],
						[-0.05, 0.072, 0.222, 0.1, 0, 0.8],
						[-0.3, 0.066, 0.218, 0.1, 0, 0.8],
						[-0.55, 0.05, 0.204, 0.1, 0, 0.85],
						[-0.72, 0.022, 0.17, 0.1, 0]
					]).body('plating'),
					...hull.louvre(6, [-0.6, -0.3], [34, 58], MIRROR),
					...hull.works(3, 12, [-0.62, 0], [62, 74], 0.03, MIRROR),
					hose(
						'trim',
						[
							hull.on(0.02, 28, 0.004),
							hull.on(-0.12, 30, 0.012),
							hull.on(-0.24, 26, 0.012),
							[0.24, -0.32, 0.07]
						],
						0.01
					),
					...pod.body('plating', { front: 0.82, depth: 0.16 }),
					pod.hoop('hull', [-0.25, -0.2], 0.008),
					pod.hoop('accent', [-0.36, -0.3], 0.007),
					pod.hoop('trim', [-0.83, -0.8], 0.01),
					...pod.plates(15, [-0.78, -0.4], [-70, 250], [2, 6]),
					...drum(
						[0.3, 0],
						[
							[-0.18, 0.001],
							[-0.24, 0.03],
							[-0.34, 0.05]
						]
					).body('trim'),
					// Canards beside the nose.
					...dressed(
						{
							front: [
								[0.07, 0.72, -0.02],
								[0.17, 0.62, -0.018],
								[0.3, 0.5, -0.012]
							],
							back: [
								[0.07, 0.5, -0.02],
								[0.17, 0.47, -0.018],
								[0.3, 0.43, -0.012]
							],
							thick: [0.016, 0.006]
						},
						{ flap: null, marked: 0.22, seed: 5 }
					),
					// Fences standing on the wing tips, above and below.
					blade({
						front: [
							[tip, -0.68, -0.13],
							[tip + 0.012, -0.55, -0.05],
							[tip, -0.72, 0.1]
						],
						back: [
							[tip, -0.9, -0.13],
							[tip + 0.012, -1, -0.05],
							[tip, -0.97, 0.1]
						],
						thick: [0.012, 0.01]
					}).body('plating'),
					...tailFin(0.34 * fins, {
						x: 0.29,
						z: 0.1,
						rear: -0.86,
						front: -0.42,
						lean: 0.35,
						seed: 17
					}),
					...main.nozzles,
					...lamps(tip + 0.024, -0.62, -0.05, 0.9)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.26, -0.04, 0.02), ...pair(0.6 * wings, -0.46, -0.08)],
					turrets: [[0, -0.2, 0.215]]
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
			const hull = form([
				[0.97, 0.03, -0.075, -0.085, -0.1],
				[0.9, 0.095, -0.012, -0.075, -0.135, 0.85],
				[0.74, 0.158, 0.07, -0.045, -0.165, 0.75],
				[0.52, 0.2, 0.14, -0.02, -0.18, 0.68],
				[0.25, 0.215, 0.178, 0, -0.185, 0.62],
				[-0.3, 0.215, 0.184, 0, -0.185, 0.6],
				[-0.58, 0.205, 0.172, 0, -0.175, 0.64],
				[-0.75, 0.185, 0.145, 0, -0.15, 0.72]
			]);
			const [front, back] = [0.43 * pods - 0.15, -0.43 * pods - 0.15];
			const along = (share: number) => back + (front - back) * share;
			const [px, pz] = [0.46, -0.04];
			const tank = drum(
				[px, pz],
				[
					[front + 0.17, 0.02],
					[front + 0.145, 0.075],
					[front + 0.08, 0.128],
					[front, 0.158],
					[along(0.8), 0.163],
					[along(0.2), 0.163],
					[back, 0.145],
					[back - 0.05, 0.11]
				],
				0.96
			);
			const main = capitalDrive(engine, [
				[0.12, -0.76, 0, 0.1],
				[px, back - 0.05, pz, 0.07]
			]);
			return {
				parts: [
					...hull.body('hull'),
					...hull.plates(33, [-0.64, 0.28], [4, 58], [6, 2], MIRROR),
					hull.patch('plating', [0.2, 0.95], [208, 332], 0.004),
					hull.hoop('plating', [0.9, 0.965], 0.004),
					hull.hoop('accent', [0.3, 0.36], 0.008),
					hull.hoop('trim', [-0.7, -0.66], 0.01),
					hull.patch('accent', [0.4, 0.84], [6, 13], 0.004, MIRROR),
					hull.seam(-0.18, [-20, 200]),
					...cab(
						hull,
						[
							[0.8, 50, 0.055, 0.062],
							[0.63, 42, 0.07, 0.176],
							[0.44, 38, 0.082, 0.214],
							[0.25, 42, 0.09, 0.218]
						],
						{ edge: 0.01 }
					),
					// The spine behind it, with pipes along both sides.
					...form([
						[0.28, 0.112, 0.224, 0.08, 0, 0.8],
						[0.15, 0.112, 0.238, 0.08, 0, 0.7],
						[-0.2, 0.1, 0.236, 0.08, 0, 0.66],
						[-0.5, 0.082, 0.224, 0.08, 0, 0.7],
						[-0.7, 0.04, 0.185, 0.08, 0, 0.8]
					]).body('plating'),
					...hull.louvre(7, [-0.58, -0.3], [38, 60], MIRROR),
					...hull.works(8, 14, [-0.6, 0.2], [60, 70], 0.03, MIRROR),
					...[0, 1].map((n) =>
						hose(
							'trim',
							[
								hull.on(0.22, 52 - n * 7, 0.004),
								hull.on(0.12, 52 - n * 7, 0.014),
								hull.on(-0.2, 52 - n * 7, 0.014),
								hull.on(-0.3, 40 - n * 7, 0.006)
							],
							0.011
						)
					),
					// Arms that hold the pods, with a hose beside each.
					...[along(0.2), along(0.72)].flatMap((y) => [
						blade({
							front: [
								[0.17, y + 0.12, -0.02],
								[0.36, y + 0.08, -0.03]
							],
							back: [
								[0.17, y - 0.12, -0.02],
								[0.36, y - 0.08, -0.03]
							],
							thick: [0.05, 0.036]
						}).body('plating'),
						hose(
							'nozzles',
							[
								[0.17, y + 0.02, 0.06],
								[0.26, y + 0.03, 0.09],
								[0.36, y, 0.06]
							],
							0.012
						)
					]),
					...tank.body('hull'),
					tank.patch('plating', [front + 0.06, front + 0.165], [0, 360], 0.003),
					...[0.1, 0.5, 0.9].map((share) =>
						tank.hoop('trim', [along(share) - 0.018, along(share) + 0.018], 0.012)
					),
					tank.hoop('faction', [along(0.62), along(0.78)], 0.004),
					...tank.plates(41, [along(0.14), along(0.46)], [-90, 270], [2, 8]),
					// A cargo door over the top of each pod.
					tank.plate('plating', [along(0.16), along(0.45)], [62, 118], 0.012),
					tank.plate('trim', [along(0.2), along(0.41)], [86, 94], 0.02),
					...tank.works(12, 6, [along(0.55), along(0.86)], [70, 110], 0.03),
					...tailFin(0.36 * fins, { z: 0.19, rear: -0.78, front: -0.3, thick: 0.024, seed: 29 }),
					block('plating', [0, -0.75, 0], [0.4, 0.07, 0.26], { bevel: 0.07 }),
					...main.nozzles,
					...lamps(px + 0.17, -0.1, pz)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.17, 0.68, -0.12), ...pair(0.27, 0.1, -0.08)],
					turrets: [
						[0, 0.09, 0.235],
						[0, -0.3, 0.23]
					]
				}
			};
		}
	}
};
