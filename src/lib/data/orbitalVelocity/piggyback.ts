import { special } from './campaignParts';
import { slab, MIRROR } from './shipParts';
import { beam, type Point } from './solidParts';

export const piggyback = special(
	'piggyback',
	'Piggyback',
	139,
	'vey',
	4,
	'A passenger rocket with a detachable lifting body. The cabin goes down to the field while the booster waits in orbit.',
	[0.713, 0.704, 0.656],
	[0.77, 0.047, 0.02],
	[0.039, 0.163, 0.371],
	(k, e) => {
		const { parts, drum, bridge, foil, box, station, finish } = k;
		drum(
			[
				[0.997, 0.005],
				[0.841, 0.048],
				[0.693, 0.076],
				[-0.693, 0.076],
				[-0.859, 0.096]
			],
			0,
			0,
			'hull',
			0.043,
			24
		);
		bridge(0.608, 0.076);
		for (const a of [0.08, Math.PI - 0.08]) {
			const p = (y: number): Point => [0.076 * Math.cos(a), y, 0.076 * Math.sin(a)];
			parts.push(beam('crates', p(0.71), p(-0.681), 0.007, 0.007));
		}
		foil([0.051, -0.096, 0], [0.488, -0.637, 0], 0.759, 0.218, 0.019);
		parts.push(
			slab(
				'crates',
				[
					[-0.533, 0.003],
					[-0.747, 0.175],
					[-0.867, 0.175],
					[-0.842, 0]
				],
				0.44,
				0.012,
				MIRROR
			)
		);
		for (const x of [0.216, 0.315]) {
			drum(
				[
					[-0.493, 0.018],
					[-0.551, 0.048],
					[-0.897, 0.048]
				],
				x,
				-0.037,
				'hull',
				0.084,
				12
			);
			box('crates', x, -0.749, -0.079, 0.065, 0.029, 0.012);
		}
		// The dorsal lifting body is a permanent part of this flight model.
		box('plating', 0, -0.287, 0.087, 0.079, 0.372, 0.04, 0.007);
		drum(
			[
				[0.112, 0.007],
				[0.006, 0.047],
				[-0.428, 0.047],
				[-0.553, 0.026]
			],
			0,
			0.136,
			'trim',
			0.067,
			16
		);
		foil([0.019, -0.057, 0.126], [0.237, -0.382, 0.125], 0.42, 0.091, 0.011);
		parts.push(
			slab(
				'crates',
				[
					[-0.239, 0.174],
					[-0.426, 0.286],
					[-0.498, 0.283],
					[-0.481, 0.151]
				],
				0,
				0.014
			)
		);
		box('glass', 0, -0.015, 0.182, 0.046, 0.041, 0.007);
		station(0.19, -0.673, 0.033, 0.026);
		return finish(
			e,
			[
				[0.216, -0.891, -0.037, 0.033],
				[0.315, -0.891, -0.037, 0.033],
				[0, -0.854, 0, 0.085]
			],
			[[0.055, 0.743, -0.033, 0.011]],
			[0.484, -0.729, 0.005]
		);
	}
);
