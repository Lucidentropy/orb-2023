import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import { barrel, blade, dressed, drum, form, hose, lamps, LIT, steps } from './hullForms';
import { block, engineType, GLASS, mast, MIRROR, pair, type ShipDesign } from './shipParts';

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
			// Ambrosia Tech turns its hulls on a lathe, so this is all smooth curves.
			const slice = ([y, r]: number[]) => [y, r * thick, r * 0.9, 0, -r * 0.9, 0.96];
			const hull = form(
				[
					[0.985, 0.006],
					[0.95, 0.034],
					[0.89, 0.062],
					[0.8, 0.09],
					[0.7, 0.114],
					[0.56, 0.136],
					[0.3, 0.152],
					[-0.1, 0.158],
					[-0.45, 0.153],
					[-0.65, 0.138],
					[-0.76, 0.11],
					[-0.81, 0.074]
				].map(slice)
			);
			const top = (y: number) => hull.on(y, 90)[2];
			const pod = ([x, z]: [number, number], back: number, seed: number): ModelPart[] => {
				const body = drum(
					[x, z],
					[
						[back + 0.33, 0.012],
						[back + 0.315, 0.034],
						[back + 0.27, 0.06],
						[back + 0.2, 0.079],
						[back + 0.06, 0.083],
						[back, 0.072]
					]
				);
				return [
					...body.body('plating'),
					body.patch('nozzles', [back + 0.275, back + 0.322], [0, 360], 0.002),
					body.hoop('trim', [back + 0.012, back + 0.035], 0.006),
					body.hoop('trim', [back + 0.105, back + 0.118], 0.004),
					body.hoop('faction', [back + 0.15, back + 0.18], 0.003),
					...body.plates(seed, [back + 0.04, back + 0.1], [-90, 270], [1, 7]),
					body.plate('hull', [back + 0.04, back + 0.14], [64, 116], 0.008),
					...body.louvre(3, [back + 0.19, back + 0.25], [70, 110])
				];
			};
			const main = capitalDrive(engine, [
				[0.2, -0.66, 0.15, 0.072],
				[tip, -0.62, -0.015, 0.072]
			]);
			const out = (share: number) => 0.1 + (tip - 0.1) * share;
			return {
				parts: [
					...hull.body('hull'),
					...hull.plates(101, [-0.7, 0.62], [-32, 66], [11, 4], MIRROR),
					hull.patch('nozzles', [0.9, 0.984], [0, 360], 0.002),
					hull.hoop('trim', [0.876, 0.89], 0.004),
					...[-0.62, -0.42, -0.08, 0.26, 0.5].map((y) =>
						hull.hoop('trim', [y - 0.006, y + 0.006], 0.008)
					),
					hull.hoop('faction', [0.53, 0.55], 0.008),
					// The crescent of glass over the nose, lit from inside.
					hull.plate('trim', [0.74, 0.83], [14, 166], 0.006),
					...steps(4).map((share) => {
						const middle = 26 + share * 128;
						return hull.patch('windows', [0.764, 0.803], [middle - 13, middle + 13], 0.009, LIT);
					}),
					// The brow over it.
					...form([
						[0.79, 0.03, top(0.79) + 0.008, 0.03, 0],
						[0.72, 0.062, top(0.72) + 0.018, 0.03, 0, 0.8],
						[0.6, 0.07, top(0.6) + 0.016, 0.03, 0, 0.75],
						[0.42, 0.04, top(0.42) + 0.004, 0.03, 0]
					]).body('plating'),
					// Sensors under the chin.
					hull.plate('plating', [0.6, 0.78], [246, 294], 0.012),
					hull.patch('glass', [0.7, 0.76], [256, 284], 0.016, GLASS),
					// A raised spine with radiators, a dorsal hatch and plumbing.
					...form([
						[0.1, 0.014, top(0.1) + 0.002, 0.05, 0],
						[0.02, 0.044, top(0.02) + 0.02, 0.05, 0, 0.75],
						[-0.4, 0.046, top(-0.4) + 0.022, 0.05, 0, 0.72],
						[-0.56, 0.016, top(-0.56) + 0.004, 0.05, 0]
					]).body('trim'),
					...hull.louvre(5, [-0.4, -0.12], [48, 70], MIRROR),
					hull.plate('plating', [0.29, 0.44], [66, 114], 0.012),
					hull.plate('trim', [0.33, 0.4], [80, 100], 0.02),
					...hull.works(103, 18, [-0.58, 0.24], [36, 47], 0.024, MIRROR),
					hose(
						'trim',
						[-0.56, -0.4, -0.1, 0.2, 0.3].map((y, i) => hull.on(y, 28, i % 4 ? 0.012 : 0.002)),
						0.007
					),
					hose(
						'plating',
						[-0.52, -0.36, -0.1, 0.12, 0.22].map((y, i) => hull.on(y, 23, i % 4 ? 0.012 : 0.002)),
						0.007
					),
					// Doors to the hold, flush enough to miss if you aren't looking.
					hull.plate('hull', [-0.02, 0.2], [-24, 14], 0.01, MIRROR),
					hull.plate('hull', [-0.34, -0.12], [-24, 14], 0.01, MIRROR),
					...hull.windows(5, [0.3, 0.46], [10, 16], MIRROR),
					// Low, swept-back wings with an engine on each tip.
					...dressed(
						{
							front: [
								[0.1, 0.3, -0.03],
								[out(0.25), 0, -0.028],
								[out(0.65), -0.24, -0.022],
								[tip, -0.34, -0.018]
							],
							back: [
								[0.1, -0.52, -0.03],
								[out(0.25), -0.52, -0.028],
								[out(0.65), -0.55, -0.022],
								[tip, -0.58, -0.018]
							],
							thick: [0.03, 0.017]
						},
						{ marked: 0.2, seed: 105, color: 'plating' }
					),
					// Arched struts up to the pair of engines over the back.
					blade({
						front: [
							[0.09, -0.3, 0.09],
							[0.15, -0.38, 0.125],
							[0.2, -0.42, 0.14]
						],
						back: [
							[0.09, -0.62, 0.09],
							[0.15, -0.6, 0.125],
							[0.2, -0.6, 0.14]
						],
						thick: [0.024, 0.022]
					}).body('plating'),
					...pod([0.2, 0.15], -0.66, 107),
					...pod([tip, -0.015], -0.62, 109),
					...main.nozzles,
					// Long guns slung along both sides of the nose.
					...drum(
						[0.15, -0.07],
						[
							[0.42, 0.012],
							[0.38, 0.024],
							[0.2, 0.031],
							[0, 0.028],
							[-0.06, 0.01]
						]
					).body('plating'),
					block('plating', [0.12, 0.2, -0.05], [0.05, 0.3, 0.02], MIRROR),
					...barrel([0.15, 0.36, -0.07], 0.5 * barrels, 0.034),
					// A cluster of whip aerials on the spine, for hearing patrols before they hear it.
					...[
						[0, -0.5, 0.2],
						[0.025, -0.46, 0.14],
						[0.02, -0.54, 0.11]
					].map(([x, y, height]) => mast([x, y, top(y) + 0.02], height, x ? MIRROR : {})),
					block('nozzles', [0, -0.5, top(-0.5) + 0.02], [0.07, 0.1, 0.012]),
					...lamps(tip + 0.08, -0.46, -0.015, 0.6)
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.15, 0.36 + 0.5 * barrels, -0.07),
					turrets: [
						[0, 0.18, top(0.18)],
						[0, -0.3, top(-0.3) + 0.02],
						[0, -0.64, top(-0.64)]
					]
				}
			};
		}
	}
};
