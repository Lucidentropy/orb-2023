import { special } from './campaignParts';
import { slab } from './shipParts';
import { dressed } from './hullForms';

export const sunStreak = special(
	'sun-streak',
	'Sun Streak',
	127,
	'vey',
	3,
	'A patrol courier with a short-range survey boat for a nose. The rest of the crew waits in orbit.',
	[0.55, 0.58, 0.62],
	[0.73, 0.047, 0.009],
	[0.028, 0.153, 0.54],
	(k, e) => {
		const { parts, drum, bridge, conduit, station, battery, finish } = k;
		drum(
			[
				[1, 0.006],
				[0.904, 0.049],
				[0.741, 0.082],
				[0.58, 0.088],
				[0.549, 0.079],
				[0.522, 0.091],
				[-0.437, 0.091],
				[-0.763, 0.136],
				[-0.856, 0.112]
			],
			0,
			0,
			'hull',
			0.043,
			28
		);
		bridge(0.729, 0.085);
		for (const y of [0.529, 0.421, 0.361, 0.301, -0.418])
			parts.push({
				ring: 0.093,
				tube: [0.006, y === 0.529 ? 0.032 : 0.021],
				at: [0, y, 0],
				color: y === 0.529 ? 'plating' : 'otherCrates'
			});
		for (const a of [0.18, 2.96, 3.44, 5.984]) conduit(0, 0, a, -0.391, 0.29, 0.091);
		for (const [c, x, t, side] of [
			[
				'crates',
				0,
				0.034,
				[
					[-0.279, 0.082],
					[-0.674, 0.318],
					[-0.846, 0.318],
					[-0.864, 0.092]
				]
			],
			[
				'trim',
				0,
				0.036,
				[
					[-0.63, 0.287],
					[-0.682, 0.319],
					[-0.846, 0.319],
					[-0.85, 0.287]
				]
			]
		] as const)
			parts.push(
				slab(
					c,
					side.map(([a, b]) => [a, b]),
					x,
					t
				)
			);
		parts.push(
			...dressed(
				{
					front: [
						[0.059, -0.29, 0],
						[0.196, -0.52, 0],
						[0.334, -0.691, 0.021]
					],
					back: [
						[0.057, -0.823, 0],
						[0.22, -0.872, 0],
						[0.334, -0.866, 0.021]
					],
					thick: [0.031, 0.014]
				},
				{ color: 'crates', seed: 834, marked: 0 }
			)
		);
		{
			const x = 0.249;
			drum(
				[
					[-0.477, 0.008],
					[-0.584, 0.057],
					[-0.807, 0.057],
					[-0.878, 0.039]
				],
				x,
				0.018,
				'crates',
				0.081,
				16
			);
			parts.push({
				ring: 0.058,
				tube: [0.006, 0.051],
				at: [x, -0.626, 0.018],
				color: 'trim',
				mirror: true
			});
		}
		battery(0.051, 0.825, 0, 0.009);
		station(0, 0.033, 0.105, 0.023);
		return finish(
			e,
			[
				[0, -0.85, 0, 0.092],
				[0.249, -0.872, 0.018, 0.036]
			],
			[[0.073, 0.606, -0.025, 0.014]],
			[0.332, -0.798, 0.024]
		);
	},
	[0.966, 0.628, 0.047]
);
