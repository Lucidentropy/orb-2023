import { special } from './campaignParts';
import { MIRROR } from './shipParts';
import { dressed } from './hullForms';
import { beam, type Point } from './solidParts';

export const roseArc = special(
	'rose-arc',
	'Rose Arc',
	112,
	'vey',
	3,
	'A fast charter with a deep luggage gondola. The paint was chosen so rescue crews could spot it against an ice field.',
	[0.729, 0.129, 0.263],
	[0.429, 0.032, 0.089],
	[0.014, 0.29, 0.681],
	(k, e) => {
		const { parts, drum, box, bridge, battery, station, finish } = k;
		drum(
			[
				[0.243, 0.081],
				[0.198, 0.244],
				[0.091, 0.419],
				[0.023, 0.467],
				[-0.045, 0.449],
				[-0.123, 0.306],
				[-0.175, 0.129]
			],
			0,
			0.269,
			'hull',
			0.024,
			40,
			1.42,
			true
		);
		bridge(0.488, 0.222);
		for (const s of [0, 1]) {
			const z = s ? -0.189 : 0.021;
			drum(
				[
					[0.24, 0.017],
					[0.018, 0.103],
					[-0.589, 0.116],
					[-0.777, 0.093]
				],
				s ? 0 : 0.269,
				z,
				s ? 'plating' : 'hull',
				0.11,
				16
			);
		}
		parts.push(
			...dressed(
				{
					front: [
						[0.226, 0.387, 0.058],
						[0.481, 0.146, 0.035],
						[0.726, -0.211, -0.183]
					],
					back: [
						[0.227, -0.587, 0.011],
						[0.481, -0.503, -0.008],
						[0.726, -0.464, -0.185]
					],
					thick: [0.044, 0.019]
				},
				{ seed: 631, marked: 0 }
			)
		);
		for (let i = 0; i < 3; i++) {
			const p: Point = [0.726 - i * 0.012, -0.319, -0.182 + i * 0.011];
			parts.push(
				beam('otherCrates', [p[0], -0.21, p[2]], [p[0], -0.465, p[2]], 0.024, 0.024, MIRROR)
			);
		}
		box('plating', 0, -0.178, -0.107, 0.154, 0.526, 0.155, 0.016);
		for (const y of [-0.398, -0.571])
			parts.push({ ring: 0.119, tube: [0.014, 0.041], at: [0, y, -0.189], color: 'crates' });
		battery(0.161, 0.825, 0.014, 0.014);
		station(0, 0.083, 0.249, 0.031);
		return finish(
			e,
			[
				[0.269, -0.772, 0.021, 0.079],
				[0, -0.769, -0.189, 0.099]
			],
			[[0.203, 0.752, -0.013, 0.019]],
			[0.732, -0.344, -0.176]
		);
	}
);
