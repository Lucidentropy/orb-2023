import { special } from './campaignParts';
import { slab, MIRROR } from './shipParts';
import { dressed } from './hullForms';
import { ribs, belly } from './kitParts';

export const skylark = special(
	'skylark',
	'Skylark',
	69,
	'vey',
	3,
	'The flight school bought the first hundred. Its graduates bought most of the rest.',
	[0.778, 0.764, 0.724],
	[0.66, 0.031, 0.017],
	[0.014, 0.21, 0.536],
	(k, e) => {
		const { parts, hull, box, pod, bridge, station, battery, finish } = k;
		hull(
			[
				[0.995, 0.08, 0.019],
				[0.797, 0.181, 0.084],
				[0.607, 0.182, 0.084],
				[0.511, 0.076, 0.044],
				[-0.121, 0.076, 0.044],
				[-0.298, 0.232, 0.119],
				[-0.651, 0.257, 0.119],
				[-0.819, 0.166, 0.084]
			],
			0,
			'hull',
			33
		);
		bridge(0.779, 0.086);
		for (const p of parts) if (p.color === 'glass') p.color = 'crates';
		box('plating', 0, 0.183, 0.043, 0.088, 0.596, 0.019, 0.004);
		ribs(k, 'trim', 0, [-0.103, 0.478], 0.057, 0.083, 0.012, 33, 0.006, true);
		for (const [w, y] of [
			[0.557, -0.446],
			[0.329, 0.588]
		]) {
			const main = y < 0;
			parts.push(
				...dressed(
					{
						front: [
							[0.105, main ? -0.084 : 0.766, 0],
							[w, y, 0]
						],
						back: [
							[0.102, main ? -0.723 : 0.533, 0],
							[w, y - (main ? 0.261 : 0.096), 0]
						],
						thick: [0.034, 0.012]
					},
					{ seed: main ? 27 : 28, marked: 0.121 }
				)
			);
		}
		pod(0.421, -0.837, 0, 0.083, 0.501);
		// Sleeved couplers on the outrigger drives, behind the wing trailing edge.
		k.drum(
			[
				[-0.733, 0.082],
				[-0.765, 0.09],
				[-0.836, 0.09],
				[-0.862, 0.076]
			],
			0.421,
			0,
			'plating',
			0.048,
			16
		);
		for (const x of [0.046, 0.058]) {
			box('plating', x, 0.181, 0.046, 0.008, 0.594, 0.009, 0, true);
			ribs(k, 'trim', x, [-0.089, 0.454], 0.052, 0.012, 0.006, 12, 0.006, true);
		}
		for (let j = 0; j < 9; j++) {
			const y = -0.317 - j * 0.035;
			box('plating', 0.129, y, 0.122, 0.047, 0.031, 0.008, 0, true);
			box(j % 4 ? 'hull' : 'otherCrates', 0.129, y, 0.128, 0.038, 0.024, 0.005, 0, true);
			box('trim', 0.118, y, 0.131, 0.006, 0.017, 0.002, 0, true);
		}
		parts.push(
			slab(
				'plating',
				[
					[-0.245, 0.03],
					[-0.631, 0.269],
					[-0.814, 0.269],
					[-0.72, 0.011]
				],
				0.327,
				0.031,
				{ ...MIRROR, lean: 0.32, foot: 0.029 }
			),
			slab(
				'crates',
				[
					[-0.588, 0.239],
					[-0.636, 0.272],
					[-0.814, 0.272],
					[-0.804, 0.239]
				],
				0.327,
				0.033,
				{ ...MIRROR, lean: 0.32, foot: 0.029 }
			)
		);
		box('crates', 0, -0.219, 0.112, 0.091, 0.096, 0.029, 0.012);
		belly(k, [-0.689, -0.259], 0.177, -0.114, 0.091, 145);
		battery(0.136, 0.857, 0, 0.018);
		station(0, -0.478, 0.141, 0.057);
		return finish(
			e,
			[
				[0.421, -0.832, 0, 0.073],
				[0, -0.813, 0, 0.085]
			],
			[[0.163, 0.714, -0.034, 0.019]],
			[0.555, -0.533, 0]
		);
	}
);
