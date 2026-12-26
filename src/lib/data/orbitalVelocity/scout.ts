import { barrel, dressed, tailFin } from './hullForms';
import { prismHull, stationAt, type Station } from './prismHull';
import { block, engineType, FINS, mast, MIRROR, pair, type ShipDesign } from './shipParts';
import { canopy } from './strikeShips';
import { yard } from './sund';

/** A narrow lozenge of a hull, with room for one seat and the sensors. */
const BODY: Station[] = [
	[1, 0.004, -0.018, -0.03, 0.4],
	[0.86, 0.03, 0.002, -0.05, 0.4],
	[0.6, 0.058, 0.03, -0.058, 0.36],
	[0.3, 0.072, 0.046, -0.06, 0.34],
	[-0.3, 0.072, 0.05, -0.058, 0.34],
	[-0.7, 0.062, 0.046, -0.05, 0.34],
	[-0.82, 0.048, 0.036, -0.04, 0.34]
];
/** One of the engine pods slung under the wings. */
const POD: Station[] = [
	[-0.16, 0.012, 0.012, -0.012, 0.45],
	[-0.24, 0.034, 0.034, -0.034, 0.45],
	[-0.72, 0.036, 0.036, -0.036, 0.45],
	[-0.84, 0.03, 0.03, -0.03, 0.45]
];
const POD_X = 0.15;
const POD_Z = -0.05;

export const SCOUT: ShipDesign = {
	id: 'scout',
	name: 'Scout',
	maker: 'meridian',
	tier: 2,
	description:
		'A light, narrow ship that’s quicker in every direction. Most of what it carries is fuel, so it can go a long way to look at something and be gone before it looks back.',
	model: {
		details: {
			engine: engineType('Spikes'),
			wings: { label: 'Wingspan', min: 0.65, max: 1.5, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ engine, wings, fins }) => {
			const k = yard();
			const { parts, box, link, finish } = k;
			const body = prismHull(BODY);
			const pod = prismHull(
				POD.map(([y, w, t, b, c]): Station => [y, w, t + POD_Z, b + POD_Z, c]),
				POD_X
			);
			const seat = 10 / 46;
			const deck = stationAt(BODY, 0.5)[2];
			const tip = 0.52 * wings;

			// Thin wings swept well back, carrying the engine pods underneath.
			parts.push(
				...dressed(
					{
						front: [
							[0.06, 0.06, -0.012],
							[tip * 0.55, -0.34, -0.02],
							[tip, -0.56, -0.024]
						],
						back: [
							[0.06, -0.66, -0.012],
							[tip * 0.55, -0.68, -0.02],
							[tip, -0.72, -0.024]
						],
						thick: [0.024, 0.008]
					},
					{ marked: 0.24, seed: 5, flap: [0.2, 0.8] }
				),
				...pod.body('plating'),
				pod.band('accent', [-0.34, -0.3], 0.003),
				pod.band('trim', [-0.8, -0.78], 0.003),
				...pod.ribs('nozzles', 5, [-0.7, -0.5], 0, [0.2, 0.8], 0.008, 0.004),
				block('plating', [POD_X, -0.4, -0.022], [0.012, 0.26, 0.03], MIRROR)
			);

			// The hull: a long sensor chin, one seat, and the aerials behind it.
			parts.push(
				...body.body('hull'),
				body.panel('nozzles', [0.7, 0.94], 4, [0.2, 0.8], 0.003),
				body.panel('glass', [0.74, 0.86], 3, [0.25, 0.75], 0.004, { ...MIRROR, gloss: 1 }),
				body.panel('accent', [0.28, 0.34], 0, [0, 1], 0.003),
				body.panel('accent', [0.28, 0.34], 1, [0, 1], 0.003, MIRROR),
				body.panel('plating', [-0.76, 0.24], 0, [0.15, 0.85]),
				body.panel('plating', [-0.6, 0.5], 2, [0.2, 0.8], 0.003, MIRROR),
				body.panel('faction', [-0.4, -0.1], 2, [0.25, 0.75], 0.005, MIRROR),
				...body.ribs('nozzles', 6, [-0.64, -0.36], 0, [0.3, 0.7], 0.008, 0.007),
				body.panel('plating', [-0.6, 0.5], 4, [0.2, 0.8]),
				body.band('plating', [0.9, 0.91], 0.002),
				...canopy(0.6, seat * 1.2, seat * 0.22, deck, seat * 0.22),
				block('plating', [0, -0.06, 0.06], [0.05, 0.08, 0.014], { bevel: 0.004 }),
				block('trim', [0, -0.06, 0.074], [0.07, 0.07, 0.006], { round: true }),
				block('plating', [0, -0.06, 0.078], [0.02, 0.02, 0.008], { round: true }),
				mast([0.03, -0.2, 0.05], 0.09),
				mast([0.012, -0.28, 0.05], 0.14),
				block('windows', [0.012, -0.28, 0.192], [0.008, 0.008, 0.008], {
					...MIRROR,
					round: true,
					light: 'blink'
				})
			);

			// Thruster quads at the nose and the tail, so it can move any way at once.
			for (const y of [0.42, -0.62]) {
				const side = stationAt(BODY, y)[1];
				box('plating', side, y, 0, 0.03, 0.05, 0.05, 0.008);
				for (const [dz, dx] of [
					[0.014, 0.016],
					[-0.014, 0.016]
				])
					box('nozzles', side + dx, y, dz, 0.008, 0.018, 0.016, 0.002);
				box('nozzles', side, y, 0.028, 0.016, 0.018, 0.008, 0.002);
				box('nozzles', side, y, -0.028, 0.016, 0.018, 0.008, 0.002);
			}

			// Short guns in the cheeks, and a fin on each pod.
			parts.push(...barrel([0.05, 0.46, -0.04], 0.3, 0.022));
			link([0.03, 0.5, -0.03], [0.05, 0.5, -0.04], 0.01);
			parts.push(
				...tailFin(0.16 * fins, {
					x: POD_X,
					z: POD_Z + 0.032,
					rear: -0.84,
					front: -0.56,
					lean: 0.2,
					seed: 9,
					thick: 0.012
				}),
				...tailFin(0.14 * fins, {
					z: 0.046,
					rear: -0.82,
					front: -0.52,
					sweep: 0.1,
					seed: 4,
					thick: 0.014
				})
			);

			const out = finish(
				engine,
				[
					[0, -0.82, -0.004, 0.04],
					[POD_X, -0.84, POD_Z, 0.032]
				],
				[],
				[tip + 0.004, -0.62, -0.024]
			);
			return { ...out, hardpoints: { guns: pair(0.05, 0.76, -0.04), turrets: [] } };
		}
	}
};
