import { special } from './campaignParts';
import { steps, form } from './hullForms';

export const reprieve = special(
	'reprieve',
	'Reprieve',
	518,
	'tessaly',
	5,
	'An escape ship built in a prison dock. Even the yard superintendent slipped aboard before the gates closed.',
	[0.67, 0.65, 0.603],
	[0.65, 0.11, 0.03],
	[0.055, 0.68, 0.135],
	(k, e) => {
		const { parts, drum, bridge, arm, conduit, station, battery, finish } = k;
		drum(
			[
				[0.805, 0.018],
				[0.685, 0.057],
				[0.483, 0.069],
				[0.291, 0.094],
				[-0.344, 0.094],
				[-0.481, 0.158],
				[-0.604, 0.163],
				[-0.674, 0.139]
			],
			0,
			0,
			'hull',
			0.066
		);
		bridge(0.241, 0.095);
		for (const a of [Math.PI / 2, -Math.PI / 6, (7 * Math.PI) / 6])
			arm(a, -0.072, 0.409, -0.217, 0.064);
		for (const [x, z] of [
			[0, 0.409],
			[0.3542, -0.2045]
		]) {
			drum(
				[
					[0.974, 0.005],
					[0.549, 0.019],
					[0.523, 0.043],
					[0.256, 0.049],
					[0.098, 0.091],
					[-0.18, 0.111],
					[-0.428, 0.111],
					[-0.585, 0.096],
					[-0.652, 0.062]
				],
				x,
				z,
				'hull',
				0.121,
				16
			);
			for (const y of [0.091, -0.164, -0.419])
				parts.push({
					ring: 0.11,
					at: [x, y, z],
					tube: [0.008, 0.019],
					color: 'plating',
					mirror: !!x
				});
			conduit(x, z, 0.63, -0.422, -0.182, 0.111);
		}
		const orb = form(
			steps(18).map((t) => {
				const r = 0.194 * Math.sin(0.02 + 3.1016 * t);
				return [-0.789 + 0.194 * Math.cos(0.02 + 3.1016 * t), r, r, 0, -r, 1];
			})
		);
		parts.push(
			...orb.body('otherCrates', {}, { light: 'steady', gloss: 1 }),
			orb.hoop('plating', [-0.754, -0.743], 0.004)
		);
		for (const a of [0.3, 2.84, 3.44, 5.98]) conduit(0, 0, a, -0.342, 0.289, 0.094);
		station(0, 0.007, 0.111, 0.019);
		station(0, -0.533, 0.182, 0.023);
		station(0.354, -0.261, -0.074, 0.021);
		station(0.354, -0.394, -0.074, 0.021);
		battery(0.354, 0.994, -0.2045, 0.006);
		battery(0.031, 0.715, 0, 0.008);
		return finish(
			e,
			[
				[0, -0.648, 0.409, 0.049],
				[0.354, -0.648, -0.2045, 0.049]
			],
			[
				[0.058, 0.506, 0, 0.01],
				[0.445, 0.035, -0.205, 0.009, true],
				[0.463, -0.358, -0.205, 0.009, true]
			],
			[0.464, -0.243, -0.204]
		);
	}
);
