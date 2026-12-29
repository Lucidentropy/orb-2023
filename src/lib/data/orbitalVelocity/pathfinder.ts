import type { ModelPart, RingPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import { tower } from './escorts';
import { EXPLORER_PAINT } from './explorerParts';
import { blade, drum, form, hose, lamps, near, steps, tailFin } from './hullForms';
import { engineType, mast, MIRROR, pair, retroDrive, type ShipDesign } from './shipParts';
import { flightDeck } from './sund';
import { beam, solid, type Paint, type Point } from './solidParts';

type Span = [number, number];

export const PATHFINDER: ShipDesign = {
	id: 'pathfinder',
	name: 'Pathfinder',
	maker: 'tessaly',
	tier: 4,
	description:
		'Built to go and look, and to get home from further out than anything else its size. The ring is an antenna as tall as a block of flats, and hums a little.',
	model: {
		colors: EXPLORER_PAINT,
		finish: 2,
		details: {
			engine: engineType('Bells'),
			ring: { label: 'Ring size', min: 0.7, max: 1.2, step: 0.05, start: 1.1 },
			reach: { label: 'How far around it goes', min: 0.5, max: 1, step: 0.05, start: 0.75 },
			depth: { label: 'Ring depth', min: 0.5, max: 1.5, step: 0.05, start: 1.15 }
		},
		build: ({ engine, ring, reach, depth }) => {
			const r = 0.52 * ring;
			const long = 0.28 * depth;
			const half = reach / 4;
			const MID = -0.42;
			const bow = form([
				[0.99, 0.012, -0.03, -0.042, -0.054],
				[0.93, 0.034, -0.008, -0.036, -0.062, 0.92],
				[0.78, 0.072, 0.034, -0.022, -0.082, 0.82],
				[0.58, 0.108, 0.07, -0.01, -0.098, 0.74],
				[0.4, 0.13, 0.094, 0, -0.105, 0.7],
				[0.28, 0.132, 0.1, 0, -0.105, 0.7],
				[0.21, 0.1, 0.082, 0, -0.085, 0.78],
				[0.16, 0.066, 0.06, 0, -0.06, 0.9]
			]);
			const neck = drum(
				[0, 0],
				[
					[0.24, 0.066],
					[0.12, 0.058],
					[0, 0.066]
				],
				0.94
			);
			const body = form([
				[0.08, 0.07, 0.066, 0, -0.066, 0.85],
				[0.02, 0.105, 0.1, 0, -0.1, 0.74],
				[-0.1, 0.126, 0.118, 0, -0.118, 0.66],
				[-0.4, 0.126, 0.118, 0, -0.118, 0.64],
				[-0.62, 0.118, 0.112, 0, -0.11, 0.68],
				[-0.8, 0.094, 0.092, 0, -0.09, 0.85]
			]);
			const shoulder = form(
				[
					[0.14, 0.022, 0.022, -0.01, -0.042, 0.8],
					[0.06, 0.046, 0.05, -0.01, -0.07, 0.66],
					[-0.12, 0.056, 0.062, -0.01, -0.082, 0.6],
					[-0.24, 0.036, 0.04, -0.01, -0.06, 0.7]
				],
				0.168
			);
			const hoop = (
				color: ModelPart['color'],
				y: number,
				radius: number,
				tube: Span,
				more: Partial<RingPart> = {}
			): RingPart => ({ color, at: [0, y, 0], ring: radius, tube, ...more });
			// The engines sit behind the ring, so it can turn without them.
			const nacelle = form(
				[
					[-0.58, 0.012, 0.012, 0, -0.012],
					[-0.62, 0.042, 0.042, 0, -0.042, 0.9],
					[-0.7, 0.06, 0.06, 0, -0.06, 0.8],
					[-0.82, 0.062, 0.062, 0, -0.062, 0.8],
					[-0.88, 0.05, 0.05, 0, -0.05, 0.95]
				],
				0.25
			);
			const main = capitalDrive(engine, [
				[0, -0.84, 0, 0.082],
				[0.25, -0.89, 0, 0.05]
			]);
			const slowing = retroDrive([
				[0.17, 0.15, -0.045, 0.014],
				[0.222, -0.1, -0.01, 0.014, true]
			]);
			/** How many plates cover each half of the ring. */
			const segments = Math.round(10 + reach * 8);
			const around = (share: number) => half * share;
			const spokeAt = around(0.6) * Math.PI * 2;
			/** A box across a spoke, `from` and `to` along it, with its width at each end. */
			const strut = (color: Paint, turn: number, [from, to]: Span, [a, b]: Span, deep: Span) => {
				const [c, s] = [Math.cos(turn), Math.sin(turn)];
				const end = (out: number, wide: number, tall: number) =>
					[
						[-1, -1],
						[1, -1],
						[1, 1],
						[-1, 1]
					].map(
						([i, j]): Point => [c * out - s * i * wide, MID + j * tall, s * out + c * i * wide]
					);
				return solid(color, end(from, a, deep[0]), end(to, b, deep[1]), MIRROR);
			};
			const hub = drum(
				[0, 0],
				[
					[MID + 0.056, 0.15],
					[MID + 0.046, 0.164],
					[MID - 0.046, 0.164],
					[MID - 0.056, 0.15]
				]
			);
			// The antenna: a hub, four spokes and the ring, which all turn together.
			const antenna: ModelPart[] = [
				...hub.body('plating'),
				hub.hoop('faction', [MID - 0.008, MID + 0.008], 0.004),
				...hub.plates(213, [MID - 0.044, MID + 0.044], [0, 360], [1, 12]),
				...[-spokeAt, spokeAt].flatMap((turn) => [
					strut('hull', turn, [0.14, r - 0.012], [0.02, 0.013], [0.044, 0.034]),
					strut('plating', turn, [0.15, 0.2], [0.032, 0.022], [0.052, 0.046]),
					strut('trim', turn, [r - 0.05, r - 0.01], [0.016, 0.03], [0.04, 0.056]),
					strut('nozzles', turn, [0.21, r - 0.06], [0.0215, 0.016], [0.012, 0.01])
				]),
				...[-0.3, 0, 0.3].map((at) => {
					const turn = around(at) * Math.PI * 2;
					const [c, s] = [Math.cos(turn), Math.sin(turn)];
					return beam(
						'trim',
						[c * 0.15, MID, s * 0.15],
						[c * (r - 0.02), MID, s * (r - 0.02)],
						0.004,
						0.004,
						{
							...MIRROR,
							...near
						}
					);
				}),
				// Two halves in plates over a core, joined by thin hoops.
				...[MID, MID + long * 0.3, MID - long * 0.3].map((y) =>
					hoop('trim', y, r - 0.02, [0.014, 0.018], { round: true })
				),
				hoop('plating', MID, r - 0.002, [0.03, long * 0.94], {
					arc: [-half, half],
					mirror: true
				}),
				...Array.from({ length: segments }, (_, i) => {
					const at = (step: number) => around(-1 + (2 * step) / segments);
					const end = i === 0 || i === segments - 1;
					const gap = 0.0016;
					return hoop(
						end ? 'faction' : i % 5 === 2 ? 'plating' : 'hull',
						MID,
						r + 0.013 + (i % 3) * 0.002,
						[0.012, long],
						{ arc: [at(i) + gap, at(i + 1) - gap], mirror: true }
					);
				}),
				// Antenna strips around it, lit, with a rail along each edge.
				...[-0.24, 0.24].map((share) =>
					hoop('nozzles', MID + long * share, r + 0.022, [0.006, long * 0.09], {
						arc: [-half * 0.86, half * 0.86],
						mirror: true
					})
				),
				...[-0.24, 0, 0.24].map((share) =>
					hoop('windows', MID + long * share, r + (share ? 0.026 : 0.021), [0.005, long * 0.03], {
						arc: [-half * 0.84, half * 0.84],
						mirror: true,
						light: 'steady'
					})
				),
				// A crown of aerials along its front edge, and gold blocks where the spokes meet it.
				...Array.from({ length: segments }, (_, i) => {
					const angle = around(-0.96 + (1.92 * i) / (segments - 1)) * Math.PI * 2;
					const [c, s] = [Math.cos(angle), Math.sin(angle)];
					const front = MID + long / 2;
					const tall = i % 3 ? 0.05 : 0.11;
					return beam(
						i % 3 ? 'trim' : 'crates',
						[c * (r + 0.004), front, s * (r + 0.004)],
						[c * (r + 0.012), front + tall, s * (r + 0.012)],
						0.0055,
						0.002,
						MIRROR
					);
				}),
				...[-spokeAt, spokeAt].map((turn) =>
					strut('crates', turn, [r - 0.075, r - 0.03], [0.026, 0.034], [0.05, 0.062])
				),
				...[-0.5, 0.5].map((share) =>
					hoop('trim', MID + long * share, r + 0.004, [0.034, 0.012], {
						arc: [-half, half],
						mirror: true,
						round: true
					})
				),
				// Coils on the inside.
				...Array.from({ length: segments }, (_, i) => {
					const angle = around(-0.92 + (1.84 * (i + 0.5)) / segments) * Math.PI * 2;
					const [c, s] = [Math.cos(angle), Math.sin(angle)];
					return beam(
						i % 2 ? 'trim' : 'crates',
						[c * (r - 0.024), MID - long * 0.36, s * (r - 0.024)],
						[c * (r - 0.024), MID + long * 0.36, s * (r - 0.024)],
						0.009,
						0.009,
						{ ...MIRROR, ...near }
					);
				})
			];
			return {
				spinning: { parts: antenna, speed: 0.18 },
				parts: [
					...bow.body('hull'),
					...bow.plates(201, [0.26, 0.84], [10, 74], [6, 2], MIRROR),
					bow.patch('plating', [0.25, 0.95], [210, 330], 0.003),
					bow.hoop('faction', [0.9, 0.985], 0.003),
					bow.hoop('faction', [0.76, 0.78], 0.005),
					bow.hoop('trim', [0.235, 0.265], 0.006),
					...[-3, 4].flatMap((angle) => bow.windows(24, [0.29, 0.68], [angle, angle + 3], MIRROR)),
					...flightDeck(bow, 0.72, 235),
					// Instrument bays along the top, under a raised spine.
					bow.plate('plating', [0.3, 0.6], [72, 108], 0.008),
					...bow.louvre(5, [0.5, 0.58], [77, 103]),
					...bow.works(215, 14, [0.3, 0.6], [56, 72], 0.012, MIRROR),
					bow.plate('hull', [0.31, 0.39], [74, 106], 0.014),
					// Survey windows under the chin.
					...steps(3).map((at) =>
						bow.patch('glass', [0.62 + at * 0.13, 0.65 + at * 0.13], [-44, -16], 0.006, {
							...MIRROR,
							gloss: 0.45
						})
					),
					// Long probes beside the nose.
					...[0.03, 0.05].map((x, i) =>
						beam(
							'trim',
							[x, 0.8 - i * 0.06, -0.05],
							[x + 0.01, 1.03 - i * 0.09, -0.052],
							0.005,
							0.0018,
							MIRROR
						)
					),
					...neck.body('plating'),
					...steps(4).map((share) => {
						const y = 0.05 + share * 0.14;
						return neck.hoop(share % 0.5 ? 'crates' : 'trim', [y - 0.009, y + 0.009], 0.01);
					}),
					...[35, 60, 120, 145].map((angle) =>
						hose(
							'nozzles',
							[
								body.on(0, angle, 0.002),
								neck.on(0.08, angle, 0.02),
								neck.on(0.16, angle, 0.02),
								bow.on(0.24, angle, 0.002)
							],
							0.006,
							near
						)
					),
					...body.body('hull'),
					...body.plates(203, [-0.68, -0.02], [0, 56], [7, 2], MIRROR),
					body.hoop('faction', [-0.035, -0.005], 0.006),
					body.hoop('trim', [-0.77, -0.735], 0.008),
					body.hoop('crates', [-0.16, -0.12], 0.007, { surface: 'rough' }),
					// The bearing the ring turns on.
					...[MID - 0.075, MID + 0.06].map((y) => body.hoop('trim', [y, y + 0.015], 0.034)),
					...body.louvre(4, [-0.32, -0.22], [70, 110]),
					...body.works(205, 18, [-0.6, -0.04], [58, 70], 0.02, MIRROR),
					...tower(-0.13, 0.105, [0.13, 0.17, 0.09]),
					...shoulder.body('hull'),
					shoulder.hoop('trim', [0, 0.018], 0.005),
					...shoulder.plates(207, [-0.18, 0.06], [-50, 70], [3, 3]),

					// Nacelles on short pylons, with radiator fins between them.
					...nacelle.body('hull'),
					nacelle.hoop('faction', [-0.7, -0.675], 0.004),
					nacelle.hoop('trim', [-0.87, -0.845], 0.007),
					nacelle.hoop('crates', [-0.8, -0.76], 0.005, { surface: 'rough' }),
					...nacelle.louvre(4, [-0.81, -0.73], [60, 120]),
					...nacelle.plates(209, [-0.83, -0.71], [-50, 50], [2, 3]),
					blade({
						front: [
							[0.08, -0.62, 0],
							[0.25, -0.67, 0]
						],
						back: [
							[0.08, -0.79, 0],
							[0.25, -0.8, 0]
						],
						thick: [0.03, 0.022]
					}).body('hull'),
					hose(
						'nozzles',
						[
							[0.1, -0.69, 0.05],
							[0.16, -0.72, 0.045],
							[0.22, -0.74, 0.045]
						],
						0.008
					),
					...tailFin(0.15, {
						z: 0.09,
						rear: -0.82,
						front: -0.68,
						sweep: 0.07,
						thick: 0.014,
						seed: 211
					}),
					mast([0.05, -0.2, 0.11], 0.12, MIRROR),
					...main.nozzles,
					...slowing.nozzles,
					...lamps(0.312, -0.74, 0, 0.55)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.17, 0.16, -0.01),
					turrets: [
						[0, 0.35, bow.on(0.35, 90, 0.014)[2]],
						...pair(0.17, -0.1, 0.053),
						[0, -0.6, body.on(-0.6, 90)[2]]
					]
				}
			};
		}
	}
};
