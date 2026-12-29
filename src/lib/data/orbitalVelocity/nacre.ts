import { emitters, EXPLORER_PAINT, radiator, sensorBall } from './explorerParts';
import { form, hose, LIT, near, nearBoth } from './hullForms';
import { mast, MIRROR, type ShipDesign } from './shipParts';
import { beam } from './solidParts';
import { armored, husk, type Section } from './structures';
import { design, flightDeck } from './sund';

type Span = [number, number];

/** The two halves of the shell that hold the large pearl. */
const SHELL: Section[] = [
	[0.99, 0.075, 0.125, -0.05, 0.03],
	[0.92, 0.13, 0.205, -0.085, 0.062],
	[0.8, 0.178, 0.27, -0.105, 0.085],
	[0.64, 0.19, 0.3, -0.115, 0.095],
	[0.48, 0.14, 0.3, -0.115, 0.095],
	[0.36, 0.1, 0.24, -0.1, 0.08]
];
const PEARL = 0.13;
/** The smaller ones along its back: how far along, how large and which way each looks. */
const ROW: [number, number, number][] = [
	[0.15, 0.07, 30],
	[-0.03, 0.064, 150],
	[-0.2, 0.058, 75],
	[-0.355, 0.052, 200]
];

const nacreDesign = design(
	'nacre',
	'Nacre',
	4,
	'Five sensor balls, each looking wherever it likes, and the biggest one sits out front in an open shell. The Crown Registry orders them as lookouts. Everyone else takes them a long way out and finds things.',
	'Drums',
	(k, e) => {
		const { parts, link, station, battery, finish } = k;
		const hull = form([
			[0.53, 0.1, 0.055, 0, -0.09, 0.5],
			[0.47, 0.145, 0.09, 0, -0.115, 0.44],
			[0.2, 0.165, 0.1, 0, -0.125, 0.42],
			[-0.2, 0.175, 0.105, 0, -0.13, 0.42],
			[-0.58, 0.165, 0.105, 0, -0.125, 0.42],
			[-0.8, 0.135, 0.09, 0, -0.105, 0.44],
			[-0.86, 0.1, 0.07, 0, -0.08, 0.5]
		]);
		const top = (y: number) => hull.on(y, 90)[2];

		parts.push(
			...husk('plating', SHELL),
			...armored(['hull', 'hull', 'trim', 'hull'], SHELL, 11, 0.008, { gap: 0.07 }),
			...[0.045, -0.062].map((z) =>
				beam('windows', [0.186, 0.78, z], [0.196, 0.56, z], 0.006, 0.006, { ...MIRROR, ...LIT })
			),
			beam('trim', [0.1, 0.96, -0.01], [0.092, 1.09, -0.012], 0.008, 0.003, MIRROR),
			beam('trim', [0.115, 0.95, -0.03], [0.112, 1.05, -0.032], 0.006, 0.003, nearBoth),
			// The large pearl hangs from the shell at both sides and the hull behind it.
			...sensorBall([0, 0.71, 0], PEARL, 72, -0.17, 2),
			beam('plating', [0.15, 0.71, 0], [0.21, 0.71, 0], 0.022, 0.03, MIRROR),
			beam('plating', [0, 0.52, -0.02], [0, 0.6, -0.01], 0.05, 0.03)
		);

		parts.push(
			...hull.body('hull'),
			...hull.plates(431, [-0.76, 0.28], [-58, 58], [9, 5], MIRROR),
			...hull.windows(16, [-0.52, 0.3], [6, 16], MIRROR),
			...flightDeck(hull, 0.44, 150),
			hull.hoop('faction', [-0.5, -0.47], 0.008),
			hull.hoop('crates', [-0.62, -0.555], 0.007, { surface: 'rough' }),
			hull.hoop('trim', [-0.64, -0.625], 0.01),
			...hull.louvre(6, [-0.78, -0.67], [64, 116]),
			...hull.works(433, 22, [-0.42, 0.24], [52, 62], 0.02, MIRROR)
		);

		// The trench the row sits in, lit along both edges.
		const trench: Span = [-0.44, 0.255];
		parts.push(
			hull.plate('plating', trench, [68, 112], 0.01),
			...[67, 113].map((angle) =>
				hull.plate('trim', trench, [angle - 1.6, angle + 1.6], 0.024, near)
			),
			...[71.5, 108.5].map((angle) =>
				hull.patch(
					'windows',
					[trench[0] + 0.02, trench[1] - 0.02],
					[angle - 0.7, angle + 0.7],
					0.0125,
					LIT
				)
			)
		);
		for (const [y, r, look] of ROW)
			parts.push(...sensorBall([0, y, top(y) + 0.045 + r], r, look, top(y) + 0.005, 2));

		// Drives on short pylons, wrapped in foil where they get hot.
		const pod = form(
			[
				[-0.1, 0.034, 0.03, 0, -0.034, 0.6],
				[-0.17, 0.07, 0.066, 0, -0.07, 0.46],
				[-0.28, 0.082, 0.078, 0, -0.082, 0.42],
				[-0.68, 0.082, 0.078, 0, -0.082, 0.42],
				[-0.84, 0.07, 0.068, 0, -0.07, 0.5]
			],
			0.3
		);
		parts.push(
			...pod.body('hull', { front: 0.7, depth: 0.08 }),
			...pod.plates(437, [-0.6, -0.26], [-50, 60], [4, 3]),
			pod.hoop('faction', [-0.24, -0.215], 0.005),
			pod.hoop('crates', [-0.74, -0.65], 0.006, { surface: 'rough' }),
			pod.hoop('trim', [-0.8, -0.78], 0.009),
			...pod.louvre(5, [-0.62, -0.5], [62, 118]),
			hose(
				'crates',
				[
					[0.15, -0.3, 0.06],
					[0.2, -0.33, 0.075],
					[0.25, -0.38, 0.07]
				],
				0.009,
				nearBoth
			),
			...radiator(
				[
					[0.36, -0.3, 0.02],
					[0.36, -0.64, 0.02],
					[0.66, -0.76, 0.14],
					[0.66, -0.56, 0.14]
				],
				0.012,
				11
			),
			...emitters([0.66, 0.14], [-0.6, -0.66, -0.72], () => 0.022, [0.01, 0.018], MIRROR)
		);
		link([0.13, -0.28, 0], [0.25, -0.34, 0], 0.036, 'plating');
		link([0.13, -0.62, 0], [0.25, -0.64, 0], 0.032, 'plating');
		parts.push(mast([0.07, -0.56, top(-0.56)], 0.15, MIRROR));

		battery(0.24, 0.93, -0.02);
		station(0, -0.52, top(-0.52) + 0.03, 0.04);
		station(0.3, -0.38, 0.108, 0.034);
		return finish(
			e,
			[
				[0.3, -0.84, 0, 0.066],
				[0, -0.86, 0, 0.072]
			],
			[
				[0.23, 0.9, -0.05, 0.016],
				[0.3, 0.62, 0, 0.014, true]
			],
			[0.67, -0.52, 0.14]
		);
	}
);

export const NACRE: ShipDesign = {
	...nacreDesign,
	model: {
		...nacreDesign.model,
		colors: { ...nacreDesign.model.colors, ...EXPLORER_PAINT }
	}
};
