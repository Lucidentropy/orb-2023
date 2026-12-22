import { special } from './campaignParts';
import { block, slab, MIRROR } from './shipParts';
import { belly } from './kitParts';

export const ironSquall = special(
	'iron-squall',
	'Iron Squall',
	101,
	'corran',
	3,
	'A boarding escort with armored doors over the launch cells. Pilots call the open position full sail.',
	[0.065, 0.247, 0.239],
	[0.61, 0.048, 0.018],
	[0.089, 0.181, 0.127],
	(k, e) => {
		const { parts, hull, box, bridge, pod, station, battery, finish } = k;
		hull(
			[
				[0.971, 0.153, 0.042],
				[0.758, 0.259, 0.152],
				[0.386, 0.277, 0.169],
				[-0.19, 0.286, 0.202],
				[-0.617, 0.257, 0.186],
				[-0.816, 0.198, 0.123]
			],
			0,
			'plating',
			43
		);
		bridge(0.662, 0.159);
		for (const [y, z] of [
			[0.573, 0.155],
			[0.12, 0.202],
			[-0.329, 0.21]
		]) {
			box('hull', 0.189, y, z - 0.084, 0.19, 0.416, 0.181, 0.029);
			k.grille(0.188, y, z + 0.01, 0.11, 0.212);
			box('trim', 0.267, y, z + 0.005, 0.014, 0.316, 0.011, 0, true);
		}
		pod(0.296, -0.819, -0.076, 0.133, 0.966, 'hull');
		k.panel(
			'hull',
			[
				[0.245, 0.361],
				[0.513, 0.207],
				[0.576, -0.211],
				[0.509, -0.46],
				[0.247, -0.529]
			],
			-0.104,
			0.011,
			0.86
		);
		box('nozzles', 0.405, -0.039, 0.012, 0.191, 0.413, 0.026, 0.008);
		for (let j = 0; j < 3; j++) {
			const x = 0.342 + j * 0.062;
			box('plating', x, -0.043, 0.039, 0.053, 0.395, 0.03);
			parts.push(
				block('crates', [x, 0.039, 0.091], [0.046, 0.343, 0.046], {
					round: true,
					front: [0.22, 0.22],
					...MIRROR
				})
			);
			for (let i = 0; i < 4; i++)
				box('trim', x, -0.116 + i * 0.087, 0.059, 0.051, 0.016, 0.039, 0, true);
		}
		parts.push(
			slab(
				'hull',
				[
					[0.143, 0.003],
					[0.094, 0.181],
					[-0.281, 0.181],
					[-0.307, 0.006]
				],
				0.509,
				0.035,
				{ ...MIRROR, lean: 0.52 }
			)
		);
		belly(k, [-0.558, 0.633], 0.187, -0.159, 0.089, 555);
		battery(0.177, 0.921, 0, 0.026);
		battery(0.241, 0.742, -0.041, 0.022);
		station(0, -0.337, 0.219, 0.062);
		return finish(
			e,
			[
				[0.296, -0.814, -0.076, 0.103],
				[0, -0.811, 0, 0.099]
			],
			[[0.212, 0.817, -0.026, 0.021]],
			[0.558, -0.195, -0.043]
		);
	}
);
