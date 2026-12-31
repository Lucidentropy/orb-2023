import type { ModelPart } from '$lib/types/orbitalVelocity';
import { special } from './campaignParts';
import { form, near } from './hullForms';
import { block, MIRROR } from './shipParts';
import { beam } from './solidParts';

// Turn a longitudinal loft into a spanwise spar. The two spars meet only at the
// shoulder and pod, leaving daylight through the wing from both flight cameras.
function wing(): ModelPart[] {
	const leading = form(
		[
			[-0.025, 0.23, 0.285, 0.226, 0.129, 0.72],
			[-0.155, 0.247, 0.306, 0.206, 0.015, 0.82],
			[-0.272, 0.192, 0.36, 0.262, 0.078, 0.96],
			[-0.415, 0.101, 0.425, 0.363, 0.254, 0.9],
			[-0.56, 0.06, 0.46, 0.418, 0.366, 0.8],
			[-0.735, 0.058, 0.46, 0.422, 0.374, 0.8],
			[-0.896, 0.108, 0.453, 0.406, 0.34, 0.78]
		],
		0,
		2
	);
	const trailing = form(
		[
			[-0.119, 0.081, 0.173, 0.098, 0.003, 0.9],
			[-0.266, 0.068, 0.215, 0.156, 0.088, 0.85],
			[-0.427, 0.042, 0.303, 0.263, 0.224, 0.83],
			[-0.627, 0.032, 0.366, 0.336, 0.306, 0.75],
			[-0.779, 0.041, 0.396, 0.364, 0.332, 0.8],
			[-0.911, 0.082, 0.423, 0.385, 0.332, 0.8]
		],
		0,
		2
	);
	const across = (pieces: ModelPart[], root: number, sweep: number): ModelPart[] =>
		pieces.map((part) => {
			if (!('skin' in part)) return part;
			return {
				...part,
				mirror: true,
				skin: part.skin.map((row) =>
					row.map(([chord, span, height]) => [
						-span,
						chord + root + sweep * Math.sin((-span * Math.PI) / 2),
						height
					])
				)
			};
		});
	return [
		...across(
			[
				...leading.body('hull'),
				leading.patch('crates', [-0.83, -0.36], [-128, -33], 0.003),
				leading.patch('otherCrates', [-0.85, -0.29], [18, 29], 0.003, near),
				leading.plate('hull', [-0.39, -0.19], [48, 116], 0.004, near),
				leading.hoop('crates', [-0.72, -0.707], 0.003, near)
			],
			0.445,
			0.113
		),
		...across(
			[
				...trailing.body('hull'),
				trailing.patch('crates', [-0.84, -0.32], [-146, -28], 0.004),
				trailing.hoop('trim', [-0.77, -0.76], 0.003, near)
			],
			0.026,
			0.18
		)
	];
}

export const cinnabar = special(
	'cinnabar',
	'Cinnabar',
	108,
	'vey',
	3,
	'An early Vey long-range escort with cast wing spars and three drives. Its flight computer still files maintenance requests in the voice of the yard foreman.',
	[0.59, 0.17, 0.054],
	[0.245, 0.061, 0.026],
	[0.74, 0.283, 0.107],
	({ parts, finish, battery, station }, engine) => {
		const spine = form(
			[
				[0.687, 0.063, 0.198, 0.084, -0.137, 0.75],
				[0.574, 0.163, 0.265, 0.032, -0.235, 0.79],
				[0.393, 0.223, 0.276, 0.002, -0.262, 0.84],
				[0.152, 0.21, 0.236, -0.01, -0.242, 0.82],
				[-0.149, 0.148, 0.173, -0.028, -0.193, 0.83],
				[-0.39, 0.156, 0.204, -0.022, -0.179, 0.8],
				[-0.635, 0.232, 0.245, -0.007, -0.223, 0.76],
				[-0.779, 0.23, 0.23, -0.008, -0.19, 0.81],
				[-0.948, 0.034, 0.008, -0.008, -0.052, 0.68]
			],
			0,
			2
		);
		const cheeks = form(
			[
				[0.643, 0.022, -0.042, -0.119, -0.155, 0.83],
				[0.549, 0.105, 0.045, -0.106, -0.25, 0.95],
				[0.365, 0.147, 0.084, -0.111, -0.298, 0.94],
				[0.128, 0.137, 0.065, -0.107, -0.283, 0.86],
				[-0.107, 0.096, 0.017, -0.095, -0.225, 0.85],
				[-0.327, 0.041, -0.027, -0.081, -0.134, 0.83]
			],
			0.132,
			2
		);
		const pod = form(
			[
				[0.845, 0.037, 0.472, 0.424, 0.37, 0.61],
				[0.764, 0.081, 0.487, 0.424, 0.317, 0.65],
				[0.572, 0.124, 0.489, 0.413, 0.285, 0.73],
				[0.402, 0.106, 0.481, 0.405, 0.305, 0.67],
				[0.246, 0.079, 0.462, 0.409, 0.349, 0.61],
				[0.15, 0.019, 0.453, 0.423, 0.404, 0.64]
			],
			0.909,
			2
		);
		const lowerDrive = form(
			[
				[-0.332, 0.021, -0.056, -0.106, -0.141, 0.82],
				[-0.504, 0.077, 0.018, -0.12, -0.219, 0.79],
				[-0.656, 0.145, 0.025, -0.125, -0.266, 0.93],
				[-0.807, 0.14, 0.009, -0.126, -0.264, 0.89],
				[-0.867, 0.126, -0.004, -0.126, -0.243, 0.93]
			],
			0.135,
			2
		);
		const upperDrive = form(
			[
				[-0.274, 0.036, 0.21, 0.152, 0.101, 0.8],
				[-0.448, 0.098, 0.279, 0.165, 0.044, 0.78],
				[-0.582, 0.113, 0.282, 0.164, 0.047, 0.88],
				[-0.762, 0.102, 0.267, 0.163, 0.058, 0.92],
				[-0.893, 0.096, 0.254, 0.163, 0.069, 0.96]
			],
			0,
			2
		);
		parts.push(
			...spine.body('hull'),
			...cheeks.body('hull'),
			...wing(),
			...pod.body('hull', { front: 0.85, depth: 0.075 }),
			...lowerDrive.body('hull', { back: 0.93, depth: 0.065 }),
			...upperDrive.body('hull', { back: 0.93, depth: 0.065 }),
			spine.plate('crates', [0.514, 0.677], [67, 113], 0.009),
			spine.patch('glass', [0.622, 0.668], [70, 110], 0.011, { gloss: 1 }),
			spine.patch('glass', [0.605, 0.65], [56, 65], 0.006, { gloss: 1 }),
			spine.patch('glass', [0.605, 0.65], [115, 124], 0.006, { gloss: 1 }),
			...spine.louvre(6, [-0.435, -0.196], [78, 102], near),
			...spine.louvre(5, [-0.204, 0.002], [249, 286], near),
			...cheeks.louvre(5, [0.079, 0.25], [-21, 13]),
			cheeks.plate('crates', [0.292, 0.48], [-24, 19], 0.007),
			cheeks.plate('hull', [0.308, 0.465], [-19, 14], 0.011),
			cheeks.plate('otherCrates', [0.326, 0.465], [-9, -5], 0.013, near),
			...pod.louvre(4, [0.613, 0.75], [-96, -52]),
			...pod.louvre(5, [0.266, 0.395], [1, 32], near),
			pod.plate('crates', [0.359, 0.631], [68, 109], 0.005),
			pod.plate('hull', [0.369, 0.616], [73, 102], 0.009),
			pod.hoop('crates', [0.455, 0.479], 0.004),
			...spine.works(41, 14, [-0.61, 0.45], [40, 146], 0.018)
		);
		for (const drive of [lowerDrive, upperDrive]) {
			parts.push(
				drive.hoop('crates', [-0.805, -0.773], 0.007),
				drive.hoop('otherCrates', [-0.74, -0.727], 0.004, near),
				...drive.louvre(6, [-0.761, -0.611], [8, 29], near)
			);
		}
		for (const angle of [-17, 4, 24]) {
			parts.push(
				beam('otherCrates', cheeks.on(0.062, angle), cheeks.on(-0.156, angle), 0.009, 0.008, {
					...MIRROR,
					...near
				})
			);
		}
		for (const x of [0.876, 0.948]) {
			parts.push(
				block('trim', [x, 0.809, 0.421], [0.029, 0.124, 0.027], {
					...MIRROR,
					bevel: 0.006
				})
			);
		}
		battery(0.912, 0.831, 0.391, 0.019);
		station(0, -0.09, 0.207, 0.027);
		return finish(
			engine,
			[
				[0.135, -0.835, -0.126, 0.093],
				[0, -0.866, 0.163, 0.07]
			],
			[],
			[1.013, 0.513, 0.43]
		);
	},
	[0.44, 0.265, 0.118]
);
