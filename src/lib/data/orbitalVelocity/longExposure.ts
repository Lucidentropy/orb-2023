import { special } from './campaignParts';
import { ribs } from './kitParts';

export const longExposure = special(
	'long-exposure',
	'Long Exposure',
	454,
	'hallam',
	5,
	'An observatory on a survey contract. Everything the crew might want to eat has to last eleven years.',
	[0.661, 0.664, 0.643],
	[0.78, 0.168, 0.029],
	[0.019, 0.075, 0.214],
	(k, e) => {
		const { parts, drum, box, arm, bridge, station, finish } = k;
		// Keep the rotation entirely between the two fixed thrust bearings.
		drum(
			[
				[0.39, 0.121],
				[0.342, 0.147],
				[0.072, 0.147],
				[0.033, 0.121]
			],
			0,
			0,
			'trim',
			0.097,
			20
		);
		for (const a of [Math.PI / 2, (7 * Math.PI) / 6, (11 * Math.PI) / 6])
			arm(a, 0.231, 0.621, 0, 0.052);
		for (const [x, z] of [
			[0, 0.618],
			[0.5352, -0.309]
		]) {
			drum(
				[
					[0.381, 0.046],
					[0.33, 0.068],
					[0.098, 0.068],
					[0.05, 0.046]
				],
				x,
				z,
				'hull',
				0.077,
				16
			);
			for (const y of [0.104, 0.292])
				parts.push({
					ring: 0.07,
					at: [x, y, z],
					tube: [0.006, 0.021],
					color: 'crates',
					mirror: !!x
				});
		}
		const rotor = parts.splice(0);
		drum(
			[
				[0.993, 0.036],
				[0.922, 0.078],
				[0.719, 0.086],
				[0.566, 0.116],
				[0.425, 0.116],
				[0.391, 0.103],
				[0.024, 0.103],
				[-0.139, 0.122],
				[-0.418, 0.122],
				[-0.573, 0.071],
				[-0.731, 0.046],
				[-0.817, 0.078]
			],
			0,
			0,
			'hull',
			0.064
		);
		bridge(0.88, 0.082);
		drum(
			[
				[-0.077, 0.027],
				[-0.128, 0.059],
				[-0.492, 0.059],
				[-0.553, 0.024]
			],
			0.156,
			0,
			'trim',
			0.064,
			16
		);
		for (const y of [0.448, 0.007, -0.294, -0.394])
			parts.push({ ring: 0.122, tube: [0.012, 0.028], at: [0, y, 0], color: 'plating' });
		box('plating', 0.313, -0.302, 0.033, 0.533, 0.024, 0.023);
		for (let i = 0; i < 4; i++) {
			const x = 0.26 + i * 0.092;
			box('trim', x, -0.301, 0.044, 0.089, 0.304, 0.011);
			box('otherCrates', x, -0.301, 0.052, 0.083, 0.295, 0.008);
			ribs(k, 'plating', x, [-0.443, -0.157], 0.058, 0.084, 0.003, 14, 0.002, true);
		}
		station(0, 0.481, 0.132, 0.019);
		station(0.156, -0.176, 0.078, 0.018);
		station(0.156, -0.428, 0.078, 0.018);
		return {
			...finish(
				e,
				[[0, -0.816, 0, 0.108]],
				[
					[0.075, 0.821, -0.021, 0.012],
					[0.115, 0.533, 0, 0.009, true],
					[0.215, -0.345, 0, 0.011, true]
				],
				[0.574, -0.301, 0.042]
			),
			spinning: { parts: rotor, speed: 0.13 }
		};
	}
);
