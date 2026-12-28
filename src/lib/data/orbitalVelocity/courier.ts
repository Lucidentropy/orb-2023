import { barrel, form } from './hullForms';
import { prismHull, type Station } from './prismHull';
import { block, engineType, MIRROR, pair, ROUND, type ShipDesign } from './shipParts';
import { beam } from './solidParts';
import { yard } from './sund';

/** A blunt cab that runs straight back into the hold, with no taper to pay for. */
const BODY = [
	[0.93, 0.07, -0.05, -0.08, -0.11, 0.8],
	[0.915, 0.15, -0.01, -0.07, -0.15, 0.7],
	[0.83, 0.2, 0.045, -0.06, -0.175, 0.62],
	[0.7, 0.215, 0.125, -0.05, -0.185, 0.58],
	[0.56, 0.22, 0.18, -0.04, -0.19, 0.55],
	[0.44, 0.22, 0.19, -0.03, -0.19, 0.55],
	[-0.62, 0.22, 0.19, -0.03, -0.19, 0.55],
	[-0.74, 0.18, 0.155, -0.02, -0.155, 0.62]
];
/** The long locker down each side, with an engine at the back of it. */
const LOCKER: Station[] = [
	[0.44, 0.05, 0.03, -0.1, 0.4],
	[0.36, 0.085, 0.085, -0.135, 0.3],
	[-0.6, 0.085, 0.085, -0.135, 0.3],
	[-0.72, 0.07, 0.065, -0.115, 0.4]
];
const LOCKER_X = 0.29;
const DOORS = 5;

export const COURIER: ShipDesign = {
	id: 'courier',
	name: 'Courier',
	maker: 'meridian',
	tier: 2,
	description:
		'A plain, quick delivery ship: a cab, a hold and a row of parcel lockers down each side. Nobody has ever looked twice at one, and that’s half of what people pay for.',
	model: {
		colors: { hull: [0.5, 0.485, 0.44], crates: [0.42, 0.2, 0.07] },
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, station, finish } = k;
			const body = form(BODY);
			const locker = prismHull(LOCKER, LOCKER_X);
			const fine = { closeUp: true };

			parts.push(
				...body.body('hull'),
				body.plate('plating', [0.61, 0.8], [38, 142], 0.005),
				...[
					[44, 67],
					[75, 105],
					[113, 136]
				].map((pane) =>
					body.patch('glass', [0.63, 0.78], pane as [number, number], 0.008, { gloss: 1 })
				),
				body.patch('glass', [0.6, 0.7], [14, 32], 0.006, { ...MIRROR, gloss: 1 }),
				body.plate('hull', [0.46, 0.58], [-30, 34], 0.006, MIRROR),
				body.patch('nozzles', [0.475, 0.5], [2, 7], 0.009, { ...MIRROR, ...fine }),
				body.hoop('faction', [0.36, 0.42], 0.005),
				body.seam(0.595, [12, 168])
			);
			box('plating', 0, 0.9, -0.135, 0.34, 0.07, 0.055, 0.014);
			for (const x of [0.125, -0.125]) {
				const lamp = { ...ROUND, segments: 16 };
				parts.push(
					block('plating', [x, 0.912, -0.075], [0.07, 0.05, 0.06], lamp),
					block('windows', [x, 0.941, -0.075], [0.054, 0.012, 0.046], { ...lamp, light: 'steady' })
				);
			}

			parts.push(
				body.plate('plating', [-0.42, 0.3], [62, 118], 0.007),
				...Array.from({ length: 11 }, (_, i) =>
					body.patch('hull', [-0.39 + i * 0.062, -0.342 + i * 0.062], [65, 115], 0.012)
				),
				body.patch('accent', [-0.6, 0.34], [44, 50], 0.004, MIRROR),
				body.patch('plating', [-0.6, 0.72], [215, 325], 0.004),
				body.hoop('plating', [-0.72, -0.64], 0.008),
				...body.louvre(5, [-0.61, -0.47], [68, 112])
			);

			parts.push(
				...locker.body('plating'),
				locker.panel('hull', [-0.58, 0.34], 0, [0.1, 0.9], 0.004),
				locker.panel('faction', [0.3, 0.35], 0, [0, 1], 0.006),
				locker.band('trim', [0.352, 0.366], 0.005),
				locker.band('trim', [-0.612, -0.598], 0.005),
				...locker.ribs('nozzles', 6, [-0.7, -0.63], 2, [0.2, 0.8], 0.006, 0.004)
			);
			const pitch = 0.9 / DOORS;
			for (let i = 0; i < DOORS; i++) {
				const back = -0.575 + i * pitch;
				const span: [number, number] = [back + 0.008, back + pitch - 0.008];
				for (const side of [1, -1]) {
					const odd = i === 1 && side === 1;
					const one = { mirror: false };
					const wall = side === 1 ? locker : prismHull(LOCKER, -LOCKER_X);
					const face = side === 1 ? 2 : 6;
					parts.push(
						wall.panel(odd ? 'crates' : 'hull', span, face, [0.04, 0.96], 0.006, one),
						wall.panel('nozzles', [back + 0.05, back + pitch - 0.05], face, [0.44, 0.56], 0.008, {
							...one,
							...fine
						}),
						wall.panel('trim', [back + 0.06, back + pitch - 0.06], face, [0.47, 0.53], 0.012, {
							...one,
							...fine
						})
					);
				}
				parts.push(
					locker.panel('nozzles', [back - 0.004, back + 0.004], 0, [0.1, 0.9], 0.006, {
						...MIRROR,
						...fine
					})
				);
			}

			parts.push(
				beam('trim', [0.13, 0.4, 0.17], [0.15, 0.33, 0.36], 0.007, 0.003),
				beam('trim', [0.1, 0.4, 0.18], [0.11, 0.35, 0.28], 0.007, 0.003),
				...barrel([0.12, 0.6, -0.195], 0.28, 0.026)
			);
			station(0, 0.45, 0.216, 0.045);

			const out = finish(
				engine,
				[
					[0, -0.74, 0, 0.1],
					[LOCKER_X, -0.72, -0.025, 0.062]
				],
				[],
				[LOCKER_X + 0.088, -0.66, -0.02]
			);
			return {
				...out,
				lamps: [-1, 1].map((side) => ({
					at: [side * 0.125, 1, -0.09] as [number, number, number],
					radius: 0.14,
					color: [1, 0.8, 0.55] as [number, number, number],
					strength: 0.6
				})),
				hardpoints: { guns: pair(0.12, 0.88, -0.195), turrets: out.hardpoints.turrets }
			};
		}
	}
};
