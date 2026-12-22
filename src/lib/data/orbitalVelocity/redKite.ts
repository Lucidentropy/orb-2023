import { special } from './campaignParts';
import { slab, MIRROR } from './shipParts';

export const redKite = special(
	'red-kite',
	'Red Kite',
	64,
	'vey',
	2,
	'A short-range interceptor. Ground crews can exchange a whole wing magazine in the time it takes to change pilots.',
	[0.752, 0.754, 0.731],
	[0.77, 0.029, 0.024],
	[0.09, 0.31, 0.55],
	(k, e) => {
		const { parts, hull, bridge, foil, drum, box, battery, finish } = k;
		hull(
			[
				[1, 0.028, 0.013],
				[0.61, 0.131, 0.074],
				[0.311, 0.158, 0.093],
				[-0.226, 0.221, 0.111],
				[-0.711, 0.226, 0.107],
				[-0.835, 0.154, 0.088]
			],
			0,
			'hull',
			31
		);
		bridge(0.536, 0.081);
		foil([0.066, 0.694, -0.007], [0.743, -0.432, -0.03], 1.462, 0.244, 0.042);
		for (const x of [0.418, 0.578]) {
			const y = x < 0.5 ? 0.192 : -0.047;
			drum(
				[
					[y, 0.009],
					[y - 0.13, 0.063],
					[-0.464, 0.063],
					[-0.581, 0.048]
				],
				x,
				0.052,
				'crates',
				0.108,
				16
			);
			box('plating', x, -0.391, 0.019, 0.113, 0.245, 0.099, 0.013);
			parts.push({
				ring: 0.065,
				at: [x, -0.441, 0.052],
				color: 'trim',
				tube: [0.007, 0.027],
				...MIRROR
			});
		}
		parts.push(
			slab(
				'plating',
				[
					[-0.116, 0.074],
					[-0.599, 0.248],
					[-0.776, 0.251],
					[-0.698, 0.066]
				],
				0.135,
				0.023,
				{ ...MIRROR, lean: 0.39, foot: 0.068 }
			)
		);
		k.grille(0.086, -0.488, 0.111, 0.097, 0.226);
		battery(0.154, 0.347, -0.012, 0.014);
		battery(0.701, -0.381, -0.024, 0.016);
		return finish(
			e,
			[[0.083, -0.825, 0, 0.08]],
			[[0.102, 0.531, -0.051, 0.016]],
			[0.734, -0.584, -0.022]
		);
	}
);
