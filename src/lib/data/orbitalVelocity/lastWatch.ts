import { special } from './campaignParts';
import { MIRROR } from './shipParts';
import { form } from './hullForms';
import { belly } from './kitParts';
import { beam } from './solidParts';

export const lastWatch = special(
	'last-watch',
	'Last Watch',
	71,
	'corran',
	3,
	'A two-seat perimeter gunboat. The pilot can lose an engine on either side and still keep the sights steady.',
	[0.49, 0.485, 0.421],
	[0.45, 0.104, 0.048],
	[0.063, 0.236, 0.289],
	(k, e) => {
		const { parts, hull, bridge, drum, box, grille, station, battery, finish } = k;
		hull(
			[
				[0.986, 0.063, 0.048],
				[0.722, 0.155, 0.098],
				[0.399, 0.169, 0.121],
				[0.055, 0.246, 0.136],
				[-0.383, 0.234, 0.136],
				[-0.765, 0.149, 0.089]
			],
			0,
			'hull',
			23
		);
		bridge(0.655, 0.111);
		for (const s of [-1, 1]) {
			const z = s * 0.175;
			parts.push(
				beam('plating', [0.113, 0.235, s * 0.043], [0.458, 0.048, z], 0.076, 0.063, MIRROR),
				beam('hull', [0.142, -0.435, s * 0.052], [0.472, -0.532, z], 0.093, 0.066, MIRROR)
			);
			drum(
				[
					[0.393, 0.058],
					[0.296, 0.114],
					[0.177, 0.134],
					[-0.531, 0.134],
					[-0.649, 0.106],
					[-0.792, 0.109]
				],
				0.444,
				z,
				'hull',
				0.099,
				16
			);
			for (const y of [0.143, -0.403, -0.512])
				parts.push({
					ring: 0.135,
					at: [0.444, y, z],
					tube: [0.01, 0.035],
					color: y === 0.143 ? 'crates' : 'plating',
					mirror: true
				});
			box('plating', 0.444, -0.208, z + s * 0.129, 0.097, 0.306, 0.025, 0.009);
			if (s === 1) grille(0.444, -0.213, 0.32, 0.073, 0.244);
			battery(0.444, 0.472, z, 0.028);
		}
		const seat = form([
			[0.244, 0.039, 0.179, 0.134, 0.109],
			[0.188, 0.102, 0.22, 0.135, 0.066],
			[0.099, 0.099, 0.229, 0.134, 0.052],
			[0.046, 0.033, 0.168, 0.134, 0.081]
		]);
		parts.push(
			...seat.body('trim'),
			seat.hoop('plating', [0.126, 0.149], 0.006),
			seat.patch('glass', [0.192, 0.216], [32, 148], 0.006)
		);
		belly(k, [-0.584, 0.305], 0.163, -0.124, 0.083, 35);
		station(0, -0.269, 0.155, 0.049);
		return finish(
			e,
			[
				[0.444, -0.78, 0.175, 0.099],
				[0.444, -0.78, -0.175, 0.099],
				[0, -0.76, 0, 0.089]
			],
			[[0.142, 0.632, -0.034, 0.024]],
			[0.579, -0.51, 0.174]
		);
	}
);
