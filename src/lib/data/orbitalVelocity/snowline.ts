import { dressed, tailFin } from './hullForms';
import { prismHull, type Station } from './prismHull';
import { engineType, MIRROR, type ShipDesign } from './shipParts';
import { fineBoth } from './solidParts';
import { yard } from './sund';

/** The blue prow, drooping to a beak. */
const PROW: Station[] = [
	[1, 0.008, -0.034, -0.044, 0.5],
	[0.93, 0.04, -0.006, -0.054, 0.46],
	[0.8, 0.074, 0.03, -0.06, 0.46],
	[0.74, 0.084, 0.044, -0.062, 0.46]
];
/** The white fuselage behind it. */
const BODY: Station[] = [
	[0.74, 0.084, 0.044, -0.062, 0.46],
	[0.56, 0.1, 0.07, -0.066, 0.46],
	[0.1, 0.114, 0.08, -0.068, 0.46],
	[-0.6, 0.118, 0.08, -0.068, 0.46],
	[-0.84, 0.098, 0.068, -0.058, 0.46]
];
/** A drive nacelle riding each shoulder. */
const NACELLE: Station[] = [
	[-0.14, 0.04, 0.14, 0.07, 0.46],
	[-0.2, 0.064, 0.176, 0.048, 0.46],
	[-0.82, 0.064, 0.176, 0.048, 0.46],
	[-0.88, 0.056, 0.168, 0.056, 0.46]
];

export const snowline: ShipDesign = {
	id: 'snowline',
	name: 'Snowline',
	maker: 'vey',
	tier: 4,
	special: true,
	description: 'A fast packet with a cold hold for seed stock. The wing roots double as radiators.',
	model: {
		colors: {
			hull: [0.8, 0.81, 0.8],
			trim: [0.62, 0.64, 0.66],
			plating: [0.3, 0.32, 0.35],
			nozzles: [0.025, 0.027, 0.03],
			glass: [0.02, 0.04, 0.06],
			crates: [0.74, 0.1, 0.07],
			otherCrates: [0.06, 0.28, 0.62],
			windows: [1, 0.86, 0.56]
		},
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, station, battery, finish } = k;
			const prow = prismHull(PROW);
			const body = prismHull(BODY);
			parts.push(
				...prow.body('otherCrates'),
				...body.body('hull'),
				prow.panel('plating', [0.82, 0.96], 4, [0.2, 0.8], 0.002)
			);

			// A small canopy behind the prow.
			parts.push(
				body.panel('glass', [0.6, 0.68], 0, [0.15, 0.85], 0.004, { gloss: 1 }),
				body.panel('glass', [0.6, 0.67], 1, [0.2, 0.9], 0.004, { gloss: 1, ...MIRROR }),
				body.panel('trim', [0.636, 0.642], 0, [0, 1], 0.006),
				body.panel('trim', [0.594, 0.6], 0, [0, 1], 0.006)
			);

			// Panel seams, a red band astern and a line of ports.
			parts.push(
				body.band('crates', [-0.62, -0.59]),
				body.band('plating', [0.3, 0.31], 0.002),
				body.band('plating', [-0.2, -0.19], 0.002),
				...body.windows(10, [0.0, 0.5], 2, [0.1, 0.3], MIRROR),
				...body.ribs('trim', 10, [-0.55, 0.5], 1, [0.2, 0.8], 0.006, 0.003, fineBoth),
				body.panel('trim', [-0.5, 0.45], 0, [0.35, 0.65], 0.003),
				body.panel('plating', [-0.8, 0.5], 4, [0.2, 0.8], 0.003),
				body.panel('otherCrates', [0.42, 0.5], 2, [0.4, 0.9], 0.003, MIRROR)
			);

			// Cranked delta wings, blue at the tips, and two fins canted outward.
			const front = [
				[0.1, 0.34, -0.03],
				[0.24, -0.04, -0.038],
				[0.56, -0.48, -0.058]
			] as [number, number, number][];
			const back = [
				[0.1, -0.7, -0.03],
				[0.24, -0.72, -0.038],
				[0.56, -0.68, -0.058]
			] as [number, number, number][];
			parts.push(
				...dressed(
					{ front, back, thick: [0.024, 0.008] },
					{ marked: 0, seed: 41, flap: [0.3, 0.85], color: 'hull' }
				),
				...dressed(
					{
						front: [
							[0.44, -0.32, -0.05],
							[0.562, -0.47, -0.058]
						],
						back: [
							[0.44, -0.69, -0.05],
							[0.562, -0.68, -0.058]
						],
						thick: [0.011, 0.009]
					},
					{ marked: 0, flap: null, color: 'otherCrates' }
				),
				...dressed(
					{
						front: [
							[0.12, 0.2, -0.029],
							[0.26, -0.12, -0.037]
						],
						back: [
							[0.12, 0.0, -0.029],
							[0.26, -0.2, -0.037]
						],
						thick: [0.026, 0.01]
					},
					{ marked: 0, flap: null, color: 'trim' }
				),
				...tailFin(0.22, {
					x: 0.15,
					z: 0.1,
					rear: -0.84,
					front: -0.52,
					sweep: 0.14,
					lean: 0.45,
					thick: 0.014
				})
			);

			// The nacelles: white drums with dark intakes and a red band.
			const nacelle = prismHull(NACELLE, 0.11);
			parts.push(
				...nacelle.body('hull'),
				nacelle.band('crates', [-0.62, -0.59]),
				nacelle.band('plating', [-0.3, -0.28], 0.002),
				...nacelle.ribs('trim', 8, [-0.78, -0.36], 0, [0.2, 0.8], 0.006, 0.004, fineBoth)
			);
			box('nozzles', 0.11, -0.142, 0.112, 0.07, 0.008, 0.07, 0.004);
			box('plating', 0, -0.86, 0, 0.16, 0.03, 0.1, 0.01);

			battery(0.11, 0.36, -0.04, 0.01);
			station(0, 0.36, 0.104, 0.018);
			station(0, -0.1, 0.106, 0.018);
			station(0.34, -0.42, 0.0, 0.016);
			return finish(
				engine,
				[
					[0, -0.87, 0, 0.05],
					[0.11, -0.89, 0.112, 0.048]
				],
				[[0.06, 0.8, -0.05, 0.01]],
				[0.57, -0.6, -0.04]
			);
		}
	}
};
