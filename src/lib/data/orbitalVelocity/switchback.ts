import { special } from './campaignParts';
import { MIRROR } from './shipParts';
import { type Point } from './solidParts';

export const switchback = special(
	'switchback',
	'Switchback',
	122,
	'hallam',
	3,
	'A lunar courier with an oversized booster. Its four feet spread the load on powdery landing sites.',
	[0.73, 0.71, 0.66],
	[0.727, 0.064, 0.022],
	[0.069, 0.24, 0.4],
	(k, e) => {
		const { parts, drum, box, conduit, bridge, station, battery, finish } = k;
		drum(
			[
				[0.99, 0.069],
				[0.922, 0.136],
				[0.788, 0.195],
				[0.591, 0.195],
				[0.458, 0.126],
				[0.317, 0.107],
				[-0.298, 0.107],
				[-0.45, 0.169],
				[-0.649, 0.164],
				[-0.749, 0.13]
			],
			0,
			0,
			'hull',
			0.041,
			24,
			0.86
		);
		bridge(0.761, 0.169);
		box('plating', 0, 0.573, 0.163, 0.156, 0.155, 0.026, 0.009);
		drum(
			[
				[0.631, 0.041],
				[0.597, 0.051],
				[0.477, 0.05]
			],
			0,
			0.21,
			'crates',
			0.053,
			12
		);
		for (let i = 0; i < 12; i++)
			parts.push({
				ring: 0.114,
				tube: [0.017, 0.021],
				at: [0, 0.31 - i * 0.054, 0],
				squash: 0.87,
				color: i % 4 ? 'trim' : 'plating'
			});
		drum(
			[
				[0.283, 0.031],
				[0.216, 0.068],
				[-0.391, 0.068],
				[-0.461, 0.037]
			],
			0.079,
			0.138,
			'hull',
			0.089,
			16
		);
		for (const y of [0.174, -0.117, -0.323]) {
			box('plating', 0.074, y, 0.095, 0.074, 0.04, 0.105, 0.008);
			parts.push({
				ring: 0.069,
				tube: [0.006, 0.029],
				at: [0.079, y, 0.138],
				color: 'crates',
				...MIRROR
			});
		}
		for (const y of [0.319, -0.425]) {
			const tip: Point = [0.307, y + 0.031, -0.244];
			k.link([0.073, y, 0], tip, 0.035, 'trim');
			k.link([0.061, y - 0.133, -0.046], tip, 0.018);
			box('plating', ...tip, 0.109, 0.142, 0.032, 0.012);
			box('hull', 0.309, y + 0.031, -0.22, 0.056, 0.083, 0.023, 0.009);
		}
		for (const a of [-0.435, Math.PI + 0.435]) conduit(0, 0, a, -0.274, 0.309, 0.108);
		battery(0.103, 0.953, -0.014, 0.019);
		station(0, -0.538, 0.165);
		return finish(
			e,
			[[0, -0.748, 0, 0.143]],
			[[0.159, 0.825, -0.039, 0.023]],
			[0.189, 0.713, 0.021]
		);
	}
);
