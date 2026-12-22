import { tailFin } from './hullForms';
import { prismHull, type Station } from './prismHull';
import { block, engineType, FINS, MIRROR, type ShipDesign } from './shipParts';
import { beam, fineBoth } from './solidParts';
import { yard } from './sund';

/** The cab: a chamfered box whose nose drops to a blunt bumper under the windscreen. */
const BODY: Station[] = [
	[0.97, 0.22, -0.04, -0.17, 0.3],
	[0.93, 0.3, 0.04, -0.215, 0.22],
	[0.88, 0.34, 0.1, -0.235, 0.18],
	[0.72, 0.36, 0.235, -0.245, 0.16],
	[0.62, 0.36, 0.255, -0.245, 0.16],
	[-0.62, 0.36, 0.26, -0.245, 0.16],
	[-0.72, 0.34, 0.245, -0.235, 0.18],
	[-0.76, 0.3, 0.21, -0.2, 0.2]
];

/** The box of radiators and air plant along the roof. */
const HUMP: Station[] = [
	[0.3, 0.12, 0.29, 0.24, 0.3],
	[0.24, 0.19, 0.325, 0.24, 0.2],
	[-0.5, 0.19, 0.325, 0.24, 0.2],
	[-0.58, 0.15, 0.3, 0.24, 0.3]
];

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
			const k = yard();
			const { parts, box, link, battery, finish } = k;
			const body = prismHull(BODY);
			const hump = prismHull(HUMP);
			parts.push(...body.body('hull'), ...hump.body('plating'));

			// Two seats behind a small split windscreen, with a pane down each cheek and a brow above.
			parts.push(
				body.panel('plating', [0.755, 0.905], 0, [0.25, 0.75], 0.002),
				body.panel('glass', [0.765, 0.895], 0, [0.27, 0.495], 0.004, { gloss: 0.9 }),
				body.panel('glass', [0.765, 0.895], 0, [0.505, 0.73], 0.004, { gloss: 0.9 }),
				body.panel('plating', [0.74, 0.88], 1, [0.1, 0.9], 0.002, MIRROR),
				body.panel('glass', [0.75, 0.86], 1, [0.18, 0.82], 0.004, { ...MIRROR, gloss: 0.9 }),
				body.panel('hull', [0.69, 0.75], 0, [0.22, 0.78], 0.008),
				body.panel('accent', [0.905, 0.925], 0, [0.15, 0.85], 0.004),
				body.panel('plating', [0.9, 0.97], 3, [0.1, 0.9], 0.003, MIRROR),
				body.panel('plating', [0.92, 0.97], 4, [0.1, 0.9], 0.003)
			);
			// Headlamps in the bumper.
			for (const x of [0.07, 0.15]) {
				box('plating', x, 0.966, -0.12, 0.05, 0.01, 0.035, 0.004);
				parts.push(
					block('windows', [x, 0.972, -0.12], [0.036, 0.006, 0.022], {
						...MIRROR,
						light: 'steady'
					})
				);
			}

			// The passenger cabin: a row of small windows, a door on each side and the colors.
			parts.push(
				...body.windows(7, [-0.44, 0.3], 2, [0.16, 0.36], MIRROR),
				body.panel('plating', [0.38, 0.56], 2, [0.08, 0.94], 0.002, MIRROR),
				body.panel('hull', [0.39, 0.55], 2, [0.12, 0.9], 0.004, MIRROR),
				body.panel('glass', [0.43, 0.51], 2, [0.18, 0.4], 0.006, { ...MIRROR, gloss: 0.8 }),
				body.panel('trim', [0.52, 0.54], 2, [0.5, 0.62], 0.007, MIRROR),
				body.band('accent', [0.6, 0.64], 0.004),
				body.band('plating', [-0.62, -0.6], 0.004),
				body.panel('faction', [-0.58, -0.42], 2, [0.12, 0.5], 0.004, MIRROR),
				body.panel('accent', [-0.58, 0.6], 2, [0.56, 0.62], 0.004, MIRROR),
				body.panel('plating', [-0.6, 0.6], 2, [0.86, 1], 0.003, MIRROR),
				...body.ribs('plating', 6, [-0.55, 0.55], 2, [0.62, 0.86], 0.006, 0.003, MIRROR)
			);
			// The roof: a hatch at the front, and radiators and air plant behind it.
			parts.push(
				body.panel('plating', [0.38, 0.56], 0, [0.3, 0.7], 0.003),
				body.panel('hull', [0.395, 0.545], 0, [0.34, 0.66], 0.006),
				body.panel('trim', [0.45, 0.49], 0, [0.62, 0.66], 0.009),
				...hump.ribs('trim', 12, [-0.44, 0.18], 0, [0.12, 0.88], 0.012, 0.006),
				hump.panel('nozzles', [-0.46, 0.2], 2, [0.2, 0.8], 0.003, MIRROR),
				...hump.ribs('plating', 8, [-0.42, 0.16], 2, [0.2, 0.8], 0.012, 0.006, MIRROR),
				body.panel('plating', [-0.7, -0.62], 0, [0.15, 0.85], 0.003),
				body.panel('plating', [-0.6, 0.6], 4, [0.15, 0.85], 0.003),
				...body.ribs('hull', 5, [-0.5, 0.5], 4, [0.2, 0.8], 0.01, 0.006)
			);
			parts.push(
				beam('plating', [0.1, -0.56, 0.32], [0.1, -0.56, 0.42], 0.006, 0.004),
				beam('plating', [-0.08, -0.3, 0.32], [-0.08, -0.3, 0.37], 0.01, 0.01, fineBoth)
			);

			// The rear: a loading ramp and a pair of lamps over it.
			box('plating', 0, -0.765, -0.03, 0.36, 0.012, 0.32, 0.004);
			box('hull', 0, -0.772, -0.03, 0.32, 0.01, 0.28, 0.004);
			for (let i = 0; i < 4; i++) box('plating', 0, -0.778, -0.14 + i * 0.07, 0.3, 0.006, 0.012);

			// Side engines: boxes on short pylons, each with an intake, cooling ribs and a fin.
			const x = 0.42 + 0.17 * pods;
			const z = -0.06;
			const s = pods;
			const pod = prismHull(
				[
					[0.14, 0.085 * s, z + 0.06 * s, z - 0.08 * s, 0.4],
					[0.09, 0.115 * s, z + 0.1 * s, z - 0.12 * s, 0.3],
					[-0.72, 0.115 * s, z + 0.1 * s, z - 0.12 * s, 0.3],
					[-0.8, 0.1 * s, z + 0.085 * s, z - 0.105 * s, 0.35]
				],
				x
			);
			parts.push(
				...pod.body('plating'),
				pod.band('hull', [0.03, 0.08], 0.006),
				pod.band('accent', [-0.06, -0.02], 0.006),
				pod.band('trim', [-0.72, -0.68], 0.008),
				...pod.ribs('trim', 7, [-0.62, -0.18], 0, [0.15, 0.85], 0.014, 0.008, MIRROR),
				...pod.ribs('hull', 5, [-0.6, -0.2], 2, [0.2, 0.8], 0.014, 0.006, MIRROR),
				pod.panel('hull', [-0.66, -0.12], 6, [0.15, 0.85], 0.003, MIRROR)
			);
			box('nozzles', x, 0.145, z - 0.01 * s, 0.13 * s, 0.012, 0.12 * s);
			for (let i = -2; i <= 2; i++)
				box('trim', x, 0.15, z - 0.01 * s + i * 0.022 * s, 0.13 * s, 0.008, 0.006, 0, true);
			box(
				'plating',
				(0.36 + x - 0.1 * s) / 2,
				-0.34,
				z + 0.01,
				x - 0.1 * s - 0.33,
				0.5,
				0.07,
				0.01
			);
			box('hull', (0.36 + x - 0.1 * s) / 2, -0.34, z + 0.05, x - 0.1 * s - 0.33, 0.42, 0.012);
			parts.push(
				...tailFin(0.3 * fins, {
					x,
					z: z + 0.1 * s,
					rear: -0.78,
					front: -0.42,
					lean: 0.2,
					sweep: 0.14,
					thick: 0.026,
					seed: 29
				})
			);

			// Skids under the belly.
			for (const [a, b] of [
				[
					[0.24, 0.5, -0.245],
					[0.26, 0.42, -0.31]
				],
				[
					[0.24, -0.5, -0.245],
					[0.26, -0.42, -0.31]
				]
			] as [number, number, number][][])
				link(a, b, 0.014);
			link([0.26, 0.5, -0.31], [0.26, -0.52, -0.31], 0.018);

			battery(0, 0.985, -0.17, 0.016);
			return finish(engine, [[x, -0.86, z, 0.11 * s]], [], [x + 0.115 * s, -0.3, z]);
		}
	}
};
