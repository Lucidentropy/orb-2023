import { special } from './campaignParts';
import { prismHull, type Station } from './prismHull';
import { beam, both, fineBoth, sheet, type Point } from './solidParts';

// The cabin drops below the thrust line, leaving the drive high between the fins.
const frames: Station[] = [
	[1, 0.068, -0.505, -0.605, 0.55],
	[0.73, 0.199, -0.269, -0.562, 0.58],
	[0.29, 0.304, 0.069, -0.437, 0.46],
	[0.04, 0.321, 0.222, -0.322, 0.49],
	[-0.25, 0.316, 0.318, -0.142, 0.54],
	[-0.39, 0.242, 0.303, 0.018, 0.62],
	[-0.505, 0.135, 0.289, 0.111, 0.53],
	[-0.755, 0.103, 0.276, 0.124, 0.48]
];

export const freelancer = special(
	'freelancer',
	'Freelancer',
	26,
	'tessaly',
	2,
	'Three seats behind the pilot, a locker under the floor and a compact drive tucked high between the fins. The last passenger aboard gets the seat over the compressor.',
	[0.48, 0.405, 0.275],
	[0.29, 0.235, 0.133],
	[0.59, 0.48, 0.25],
	({ parts, box, station, battery, finish }, engine) => {
		const { body, panel, spot, band } = prismHull(frames);
		parts.push(
			...body('hull'),
			band('plating', [-0.535, -0.506], 0.009),
			band('trim', [-0.746, -0.73], 0.006)
		);

		// One uninterrupted trapezoidal windshield with a dark seal and raised rim.
		parts.push(
			panel('trim', [0.29, 0.73], 0, [0, 1], 0.009),
			panel('nozzles', [0.302, 0.718], 0, [0.023, 0.977], 0.013),
			panel('glass', [0.315, 0.704], 0, [0.05, 0.95], 0.017)
		);
		for (let i = 1; i < frames.length; i++) {
			const a = frames[i][0],
				b = frames[i - 1][0];
			parts.push(beam('trim', spot(a, 0, 1, 0.003), spot(b, 0, 1, 0.003), 0.011, 0.011, both));
			// Stamped diagonal stiffeners follow each facet of the pressure shell.
			for (const face of [0, 1, 3, 4]) {
				if (face === 0 && i === 2) continue;
				const edge = face === 0 || face === 4 ? 0.51 : 0.04;
				const count = Math.ceil((b - a) / 0.22);
				for (let j = 0; j < count; j++) {
					const lo = a + ((b - a) * (j + 0.04)) / count,
						hi = a + ((b - a) * (j + 0.96)) / count;
					for (const u of [edge, 0.96]) {
						parts.push(
							beam(
								'crates',
								spot(lo, face, u, 0.002),
								spot(hi, face, u === edge ? 0.96 : edge, 0.002),
								0.004,
								0.004,
								fineBoth
							)
						);
					}
					parts.push(
						beam(
							'trim',
							spot(lo, face, edge, 0.002),
							spot(lo, face, 0.96, 0.002),
							0.004,
							0.004,
							fineBoth
						)
					);
				}
			}
		}
		for (const y of [-0.219, 0.368]) {
			parts.push(panel('nozzles', [y, y + 0.154], 2, [0.12, 0.88], 0.008, both));
			for (let j = 1; j < 7; j++) {
				const t = y + j * 0.022;
				parts.push(panel('plating', [t, t + 0.008], 2, [0.16, 0.84], 0.013, fineBoth));
			}
		}
		box('plating', 0.317, 0.118, -0.099, 0.068, 0.182, 0.174, 0.032);
		box('trim', 0.352, 0.118, -0.099, 0.014, 0.153, 0.148, 0.025);
		battery(0.35, 0.274, -0.099, 0.016);
		station(0, -0.246, 0.335, 0.061);
		parts.push(panel('plating', [-0.25, 0.04], 0, [0.459, 0.541], 0.006));

		// Thin swept blades rise out of the short octagonal drive housing.
		const root: Point = [0.119, -0.478, 0.2],
			heel: Point = [0.088, -0.713, 0.2],
			tip: Point = [0.872, -0.94, 0.43];
		parts.push(
			sheet('otherCrates', [root, heel, [0.872, -1, 0.43], tip], 0.029, both),
			beam('trim', root, tip, 0.022, 0.009, both),
			beam('plating', heel, [0.872, -1, 0.43], 0.018, 0.008, both)
		);
		return finish(
			engine,
			[[0, -0.749, 0.2, 0.069]],
			[[0.194, 0.711, -0.406, 0.024]],
			[0.863, -0.963, 0.445]
		);
	},
	[0.74, 0.654, 0.436]
);
