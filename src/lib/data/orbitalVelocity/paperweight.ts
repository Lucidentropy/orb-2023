import type { ModelPart } from '$lib/types/orbitalVelocity';
import { drum, near, steps } from './hullForms';
import { block, engineType, mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, type Point } from './solidParts';
import { yard } from './sund';

/** The ball's middle and radius. */
const BALL = { y: 0.58, r: 0.3 };
/** How far out the three engines ride from the spine, and where along it their arms are. */
const REACH = 0.26;
const ARMS = -0.5;

export const paperweight: ShipDesign = {
	id: 'paperweight',
	name: 'Paperweight',
	maker: 'tessaly',
	tier: 3,
	special: true,
	description:
		'The spherical pressure cabin hangs between three spars. It stays sealed when the rest goes in for an overhaul.',
	model: {
		colors: {
			hull: [0.86, 0.86, 0.84],
			trim: [0.66, 0.68, 0.7],
			plating: [0.3, 0.31, 0.33],
			nozzles: [0.025, 0.028, 0.034],
			glass: [0.02, 0.03, 0.04],
			crates: [0.72, 0.07, 0.05],
			otherCrates: [1, 0.78, 0.16],
			windows: [0.5, 0.9, 1]
		},
		details: { engine: engineType('Drums') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, station, battery, finish } = k;

			// The ball: plated in rings, with a red panel curving round each side.
			const ball = drum(
				[0, 0],
				steps(18).map((t): [number, number] => {
					const a = 0.02 + t * (Math.PI - 0.04);
					return [BALL.y + BALL.r * Math.cos(a), BALL.r * Math.sin(a)];
				})
			);
			parts.push(...ball.body('hull'));
			for (const share of [0.2, 0.36, 0.5, 0.64, 0.8])
				parts.push(ball.seam(BALL.y + BALL.r * Math.cos(share * Math.PI), [-180, 180]));
			for (let i = 0; i < 12; i++)
				parts.push(ball.line(i * 30 + 15, [BALL.y - 0.24, BALL.y + 0.2]));
			parts.push(
				ball.plate('crates', [BALL.y - 0.27, BALL.y + 0.04], [-38, 38], 0.012, MIRROR),
				ball.plate('hull', [BALL.y - 0.25, BALL.y + 0.02], [-28, 28], 0.018, MIRROR),
				ball.plate('crates', [BALL.y - 0.25, BALL.y - 0.12], [-26, 26], 0.022, MIRROR),
				ball.hoop('plating', [BALL.y - 0.02, BALL.y + 0.02], 0.006),
				...ball.windows(16, [BALL.y - 0.016, BALL.y + 0.016], [40, 140]),
				...ball.plates(98, [BALL.y - 0.2, BALL.y + 0.18], [44, 136], [4, 4], near),
				...ball.louvre(5, [BALL.y - 0.24, BALL.y - 0.14], [-120, -60])
			);

			// The eye: a big round window on the nose, gold glass in black and gray rings.
			const front = BALL.y + BALL.r;
			const disc = (color: ModelPart['color'], r: number, y: number, more = {}) =>
				parts.push(
					block(color, [0, y, 0], [r * 2, 0.03, r * 2], { round: true, segments: 36, ...more })
				);
			disc('trim', 0.16, front - 0.035);
			disc('plating', 0.135, front - 0.022);
			disc('nozzles', 0.112, front - 0.012);
			disc('otherCrates', 0.09, front - 0.006, { light: 'steady', gloss: 1 });
			disc('glass', 0.034, front - 0.0, { gloss: 1 });
			parts.push({ ring: 0.1, tube: [0.006, 0.01], at: [0, front, 0], color: 'trim' });
			for (let i = 0; i < 8; i++) {
				const a = (i / 8) * Math.PI * 2;
				parts.push(
					block(
						'trim',
						[Math.cos(a) * 0.148, front - 0.018, Math.sin(a) * 0.148],
						[0.014, 0.016, 0.014],
						near
					)
				);
			}

			// A mast and dish on top of the ball, and the hatch underneath.
			parts.push(
				mast([0, BALL.y - 0.05, BALL.r], 0.09),
				block('trim', [0.05, BALL.y - 0.14, BALL.r * 0.93], [0.04, 0.012, 0.04], { round: true }),
				block('plating', [0, BALL.y - 0.08, -BALL.r + 0.004], [0.1, 0.1, 0.012], { round: true })
			);

			// The spine: a square rail, with collars, boxes and pipes along it.
			const tail = -0.92;
			const rail = (x: number, z: number, r: number, color: ModelPart['color'] = 'trim') =>
				beam(color, [x, BALL.y - BALL.r + 0.02, z], [x, tail, z], r, r, { mirror: !!x });
			parts.push(
				rail(0, 0, 0.032),
				rail(0.03, 0.03, 0.007, 'plating'),
				rail(0.03, -0.03, 0.007, 'plating')
			);
			for (let i = 0; i < 10; i++) {
				const y = 0.22 - i * 0.12;
				parts.push({
					ring: 0.044,
					tube: [0.008, 0.014],
					at: [0, y, 0],
					color: i % 3 ? 'plating' : 'hull'
				});
			}
			for (const [y, w, color] of [
				[0.18, 0.07, 'hull'],
				[-0.2, 0.06, 'plating'],
				[-0.32, 0.05, 'hull']
			] as const)
				box(color, 0, y, 0, w, 0.06, w, 0.01);

			// The crossbar, with a tank and a light at each end.
			const bar = 0.04;
			parts.push(beam('hull', [-0.24, bar, 0], [0.24, bar, 0], 0.018, 0.018));
			for (const x of [0.25]) {
				const tank = drum(
					[x, 0],
					[
						[bar + 0.1, 0.006],
						[bar + 0.08, 0.026],
						[bar - 0.08, 0.026],
						[bar - 0.1, 0.01]
					]
				);
				parts.push(
					...tank.body('hull'),
					tank.hoop('plating', [bar - 0.02, bar + 0.02], 0.004),
					block('windows', [x, bar + 0.1, 0], [0.016, 0.01, 0.016], {
						...MIRROR,
						round: true,
						light: 'steady'
					})
				);
			}

			// Three engines on arms around the tail: one above, two below.
			const spots: Point[] = [90, 210, 330].map(
				(angle): Point => [
					Math.round(Math.cos((angle * Math.PI) / 180) * REACH * 1e4) / 1e4,
					0,
					Math.sin((angle * Math.PI) / 180) * REACH
				]
			);
			for (const [x, , z] of spots) {
				if (x < 0) continue;
				const more = { mirror: !!x };
				const pod = drum(
					[x, z],
					[
						[-0.3, 0.008],
						[-0.36, 0.04],
						[-0.42, 0.054],
						[-0.86, 0.056],
						[-0.92, 0.05]
					]
				);
				parts.push(
					...pod.body('hull', {}, more),
					pod.hoop('crates', [-0.46, -0.43], 0.005, more),
					pod.hoop('plating', [-0.8, -0.76], 0.005, more),
					...pod.louvre(4, [-0.72, -0.56], [80, 100], more),
					pod.patch('trim', [-0.36, -0.3], [-180, 180], 0.003, more),
					beam('hull', [0, ARMS + 0.06, 0], [x, ARMS + 0.02, z], 0.026, 0.02, more),
					beam('plating', [0, ARMS - 0.16, 0], [x, ARMS - 0.24, z], 0.012, 0.01, {
						...more,
						...near
					}),
					beam('plating', [0, ARMS + 0.2, 0], [x, ARMS + 0.04, z], 0.008, 0.008, more)
				);
			}

			battery(0.11, front - 0.08, -0.17, 0.012);
			battery(0.25, bar - 0.04, -0.03, 0.01);
			station(0, BALL.y + 0.05, BALL.r - 0.004, 0.034);
			const [top, side] = spots;
			return finish(
				engine,
				[
					[top[0], -0.9, top[2], 0.046],
					[side[0], -0.9, side[2], 0.046]
				],
				[[0.14, BALL.y + 0.16, -0.2, 0.012]],
				[0.25, bar, 0.03]
			);
		}
	}
};
