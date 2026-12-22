import { special } from './campaignParts';
import { MIRROR, mast } from './shipParts';
import { island } from './sund';
import { dressed } from './hullForms';
import { belly } from './kitParts';
import { beam } from './solidParts';

export const cleft = special(
	'cleft',
	'Cleft',
	818,
	'corran',
	6,
	'A carrier built around a paired accelerator. A delay of a millisecond between the two rails can ruin an entire patrol.',
	[0.74, 0.77, 0.793],
	[0.71, 0.024, 0.009],
	[0.12, 0.57, 0.854],
	(k, e) => {
		const { parts, hull, box, station, battery, finish, pod, grille } = k;
		hull(
			[
				[0.189, 0.108, 0.077],
				[-0.038, 0.198, 0.129],
				[-0.306, 0.272, 0.161],
				[-0.537, 0.249, 0.161],
				[-0.818, 0.154, 0.114]
			],
			0,
			'plating',
			31
		);
		hull(
			[
				[0.994, 0.026, 0.021],
				[0.861, 0.055, 0.047],
				[0.344, 0.091, 0.078],
				[-0.104, 0.117, 0.112],
				[-0.515, 0.093, 0.103]
			],
			0.199,
			'hull',
			22
		);
		box('crates', 0.199, 0.922, 0.005, 0.098, 0.129, 0.072, 0.016);
		box('nozzles', 0, 0.171, 0, 0.188, 0.058, 0.148, 0.018);
		for (let i = -4; i <= 4; i++) box('trim', 0, 0.204, i * 0.014, 0.151, 0.013, 0.005, 0, true);
		box('otherCrates', 0, 0.211, 0, 0.112, 0.009, 0.014);
		parts.push(...island(-0.364, 0.152, [0.114, 0.238, 0.091]), mast([0, -0.404, 0.233], 0.158));
		for (const z of [-0.056, 0.078]) {
			parts.push(beam('trim', [0.136, -0.421, z], [0.475, -0.652, z], 0.063, 0.039, MIRROR));
			pod(0.42, -0.855, z, 0.068, 0.412);
			box('crates', 0.419, -0.76, z, 0.143, 0.034, 0.144, 0.014);
		}
		parts.push(
			...dressed(
				{
					front: [
						[0.167, -0.064, 0.012],
						[0.468, -0.39, 0.021],
						[0.584, -0.639, 0.111]
					],
					back: [
						[0.166, -0.622, 0.019],
						[0.457, -0.739, 0.048],
						[0.584, -0.766, 0.116]
					],
					thick: [0.029, 0.012]
				},
				{ marked: 0.086, seed: 874 }
			)
		);
		// Run the rail covers and the directors along the slope of each blade.
		const roof = (y: number) =>
			y > 0.344 ? 0.078 - ((y - 0.344) * 0.031) / 0.517 : 0.078 + ((0.344 - y) * 0.034) / 0.448;
		for (let i = 0; i < 24; i++) {
			const y = 0.813 - i * 0.036,
				z = roof(y);
			box('plating', 0.199, y, z + 0.003, 0.044, 0.033, 0.008, 0, true);
			box('nozzles', 0.199, y, z + 0.008, 0.025, 0.026, 0.005, 0, true);
			for (let j = -2; j <= 2; j++)
				box(
					i % 5 ? 'trim' : 'otherCrates',
					0.199,
					y + j * 0.005,
					z + 0.011,
					0.022,
					0.002,
					0.003,
					0,
					true
				);
			box('trim', 0.169, y, z + 0.003, 0.004, 0.024, 0.005, 0, true);
		}
		belly(k, [-0.709, -0.106], 0.154, -0.142, 0.093, 199);
		grille(0.092, -0.543, 0.157, 0.056, 0.118);
		for (let i = 0; i < 6; i++) {
			const y = 0.641 - i * 0.14;
			station(0.197, y, roof(y) + 0.022, 0.015);
		}
		station(0.419, -0.604, 0.16, 0.018);
		station(0.124, -0.421, 0.177, 0.019);
		battery(0.199, 1, 0, 0.009);
		return finish(
			e,
			[
				[0, -0.816, 0, 0.104],
				[0.42, -0.851, 0.078, 0.058],
				[0.42, -0.851, -0.056, 0.057]
			],
			[
				[0.221, 0.851, -0.022, 0.011],
				[0.267, 0.618, 0, 0.009, true],
				[0.288, 0.336, 0, 0.009, true],
				[0.486, -0.574, 0.071, 0.011, true],
				[0.486, -0.703, 0.071, 0.011, true]
			],
			[0.581, -0.689, 0.114]
		);
	}
);
