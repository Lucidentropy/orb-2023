import { special } from './campaignParts';
import { MIRROR } from './shipParts';
import { ribs } from './kitParts';

export const afterlight = special(
	'afterlight',
	'Afterlight',
	294,
	'hallam',
	4,
	'A deep survey ship whose instrument crews plan their shifts around the next patch of sunlight.',
	[0.707, 0.696, 0.655],
	[0.797, 0.232, 0.036],
	[0.031, 0.173, 0.43],
	(k, e) => {
		const { parts, drum, box, bridge, station, battery, finish } = k;
		drum(
			[
				[0.998, 0.031],
				[0.839, 0.107],
				[0.663, 0.107],
				[0.579, 0.069],
				[0.267, 0.069],
				[0.223, 0.127],
				[-0.258, 0.127],
				[-0.329, 0.078],
				[-0.862, 0.078]
			],
			0,
			0,
			'hull',
			0.058,
			24
		);
		bridge(0.803, 0.109);
		drum(
			[
				[0.244, 0.031],
				[0.168, 0.082],
				[-0.259, 0.082],
				[-0.328, 0.039]
			],
			0.155,
			0,
			'otherCrates',
			0.097,
			16
		);
		for (const y of [0.137, -0.078, -0.217])
			parts.push({
				ring: 0.083,
				at: [0.155, y, 0],
				color: 'trim',
				tube: [0.009, 0.021],
				...MIRROR
			});
		for (const y of [0.38, 0.507, -0.416, -0.49]) box('trim', 0.276, y, 0, 0.486, 0.019, 0.018);
		for (const y of [0.448, -0.451]) {
			for (let i = 0; i < 5; i++) {
				const x = 0.135 + i * 0.1;
				box('plating', x, y, 0.009, 0.098, 0.277, 0.016);
				box('otherCrates', x, y, 0.019, 0.093, 0.268, 0.008);
				ribs(k, 'trim', x, [y - 0.131, y + 0.131], 0.024, 0.092, 0.002, 14, 0.002, true);
			}
		}
		k.link([0.034, -0.518, 0], [0.366, -0.748, 0], 0.044, 'hull');
		k.link([0.044, -0.8, 0], [0.347, -0.713, 0], 0.025);
		drum(
			[
				[-0.594, 0.046],
				[-0.68, 0.082],
				[-0.864, 0.082]
			],
			0.348,
			0,
			'hull',
			0.069,
			16
		);
		box('crates', 0, 0.602, 0, 0.163, 0.032, 0.16, 0.018);
		battery(0.056, 0.931, 0, 0.011);
		station(0.153, -0.129, 0.096, 0.019);
		station(0.343, -0.742, 0.097, 0.019);
		return finish(
			e,
			[
				[0.348, -0.859, 0, 0.073],
				[0, -0.858, 0, 0.065]
			],
			[
				[0.084, 0.818, -0.053, 0.016],
				[0.23, -0.033, 0, 0.013, true]
			],
			[0.578, 0.458, 0.024]
		);
	}
);
