import { design } from './catalogKit';
import { barrel, blade, drum, form, near, nearBoth } from './hullForms';
import { MIRROR, pair } from './shipParts';
import { beam, type Point } from './solidParts';
const CABIN = [
	[1, 0.004, -0.032, -0.036, -0.04],
	[0.985, 0.03, -0.006, -0.036, -0.062],
	[0.94, 0.056, 0.024, -0.03, -0.084],
	[0.86, 0.084, 0.066, -0.022, -0.104],
	[0.76, 0.106, 0.104, -0.012, -0.118],
	[0.64, 0.121, 0.128, -0.004, -0.126],
	[0.52, 0.128, 0.132, 0, -0.13],
	[0.3, 0.13, 0.13, 0, -0.13],
	[-0.08, 0.13, 0.13, 0, -0.13]
];
const DRIVE = [
	[-0.17, 0.126, 0.126, 0, -0.126],
	[-0.5, 0.126, 0.126, 0, -0.126],
	[-0.78, 0.126, 0.126, 0, -0.126],
	[-0.87, 0.104, 0.104, 0, -0.104]
];
const WINDOWS = [0.4, 0.302, 0.204, 0.106, 0.008];
const ENGINES = [
	[0.345, 0],
	[0.482, 0.008]
];

export const transit = design(
	'transit',
	'Transit',
	'meridian',
	4,
	'Drums',
	'The middle of the Burch catalog and its best seller. The front half is a cabin with big windows for people who charge their fuel to someone else. The back half is engines, and there’s a gun on each wingtip for the bad neighborhoods.',
	(k, e) => {
		const { parts, station, finish } = k;
		const cabin = form(CABIN);
		const drive = form(DRIVE);
		const pane = { gloss: 1 };
		parts.push(
			...cabin.body('hull', { back: 0.86, depth: 0.04 }),
			...drive.body('hull', { front: 0.86, back: 0.86, depth: 0.05 })
		);
		for (const [ys, angles] of [
			[
				[0.8, 0.925],
				[38, 84]
			],
			[
				[0.715, 0.79],
				[24, 52]
			],
			[
				[0.655, 0.705],
				[20, 45]
			],
			[
				[0.612, 0.645],
				[18, 40]
			],
			[
				[0.665, 0.7],
				[50, 60]
			]
		] as [[number, number], [number, number]][]) {
			const [grow, turn] = [0.006, 3];
			parts.push(
				cabin.plate(
					'hull',
					[ys[0] - grow, ys[1] + grow],
					[angles[0] - turn, angles[1] + turn],
					0.004,
					MIRROR
				),
				cabin.patch('glass', ys, angles, 0.0055, { ...pane, ...MIRROR })
			);
		}
		parts.push(
			cabin.seam(0.595, [0, 360]),
			cabin.line(8, [0.6, 0.93], MIRROR),
			cabin.seam(0.76, [-60, 8], MIRROR)
		);
		parts.push(
			cabin.plate('hull', [0.5, 0.578], [-22, 34], 0.006, MIRROR),
			cabin.patch('trim', [0.512, 0.524], [6, 16], 0.008, nearBoth),
			cabin.patch('crates', [0.472, 0.486], [20, 26], 0.004, nearBoth),
			cabin.patch('plating', [0.466, 0.49], [-8, 4], 0.005, nearBoth)
		);
		for (const y of WINDOWS)
			parts.push(
				cabin.plate('trim', [y - 0.036, y + 0.036], [15, 43], 0.004, MIRROR),
				cabin.patch('glass', [y - 0.03, y + 0.03], [18, 40], 0.0055, { ...pane, ...MIRROR })
			);
		for (const y of [0.45, 0.353, 0.155, -0.04]) parts.push(cabin.seam(y, [0, 360]));
		parts.push(
			cabin.hoop('faction', [0.44, 0.449], 0.003),
			cabin.hoop('hull', [-0.08, -0.055], 0.006),
			cabin.patch('crates', [0.5, 0.53], [84, 96], 0.004, near),
			...[0.36, 0.33, 0.1].map((y) =>
				cabin.plate('trim', [y - 0.009, y + 0.009], [74, 84], 0.009, { ...near, mirror: false })
			),
			...cabin.works(91, 7, [0.02, 0.28], [70, 110], 0.014),
			cabin.patch('plating', [0, 0.7], [246, 294], 0.004),
			...cabin.louvre(6, [0.2, 0.34], [252, 288])
		);
		const core = drum(
			[0, 0],
			[
				[-0.05, 0.07],
				[-0.2, 0.07]
			]
		);
		parts.push(...core.body('plating'), core.hoop('trim', [-0.135, -0.115], 0.012));
		const joint = (y: number, angle: number): Point => {
			const turn = (angle * Math.PI) / 180;
			return [Math.cos(turn) * 0.118, y, Math.sin(turn) * 0.118];
		};
		for (let i = 0; i < 10; i++) {
			const angle = i * 36;
			parts.push(
				beam('trim', joint(-0.075, angle), joint(-0.18, angle + 18), 0.007),
				beam('trim', joint(-0.075, angle + 36), joint(-0.18, angle + 18), 0.007)
			);
		}
		parts.push(
			drive.hoop('hull', [-0.195, -0.17], 0.006),
			...drive.louvre(7, [-0.29, -0.21], [66, 114]),
			...[-0.32, -0.4, -0.73].map((y) => drive.seam(y, [0, 360])),
			drive.hoop('faction', [-0.76, -0.745], 0.003),
			drive.plate('trim', [-0.375, -0.345], [80, 96], 0.01, near),
			drive.line(58, [-0.72, -0.41], MIRROR),
			drive.plate('trim', [-0.685, -0.535], [56, 124], 0.005),
			drive.patch('nozzles', [-0.677, -0.543], [60, 120], 0.007),
			...drive.works(93, 26, [-0.66, -0.56], [68, 112], 0.02),
			drive.patch('plating', [-0.76, -0.2], [240, 300], 0.004),
			...drive.louvre(8, [-0.6, -0.3], [252, 288])
		);
		const inner = blade({
			front: [
				[0.1, -0.17, 0.02],
				[0.3, -0.35, 0.048],
				[0.565, -0.545, 0.085]
			],
			back: [
				[0.1, -0.8, 0.02],
				[0.3, -0.83, 0.048],
				[0.565, -0.86, 0.085]
			],
			thick: [0.026, 0.016]
		});
		const outer = blade({
			front: [
				[0.558, -0.54, 0.086],
				[0.66, -0.63, -0.06],
				[0.78, -0.72, -0.24]
			],
			back: [
				[0.558, -0.86, 0.086],
				[0.66, -0.88, -0.06],
				[0.78, -0.91, -0.24]
			],
			thick: [0.016, 0.011]
		});
		const curve = (span: number) => Math.max(0, Math.min(1, ((span - 0.3) / 0.45) ** 1.3 || 0));
		parts.push(
			inner.body('hull'),
			outer.body('hull'),
			inner.plate('nozzles', [0.34, 0.375], [0.36, 0.72], 0.002),
			inner.patch('nozzles', [0.05, 0.98], [0.86, 0.868], 0.002, 1, near),
			inner.patch('nozzles', [0.55, 0.556], [0.05, 0.86], 0.002, 1, near),
			inner.patch('nozzles', [0.55, 0.98], [0.44, 0.45], 0.002, 1, near),
			outer.patch('nozzles', [0.02, 0.9], [0.8, 0.81], 0.002, 1, near),
			...outer.swath(
				'crates',
				[0.17, 0.9],
				(span) => curve(span),
				(span) => curve(span + 0.13),
				0.002
			),
			...outer.swath('otherCrates', [0.3, 1], () => 0, curve, 0.0022)
		);
		for (const [x, z] of ENGINES) {
			const pod = drum(
				[x, z - 0.012],
				[
					[-0.46, 0.05],
					[-0.475, 0.057],
					[-0.52, 0.057],
					[-0.525, 0.051],
					[-0.61, 0.051],
					[-0.615, 0.056],
					[-0.82, 0.056],
					[-0.86, 0.05]
				]
			);
			parts.push(
				...pod.body('hull', { front: 0.84, depth: 0.08 }),
				pod.hoop('crates', [-0.605, -0.53], 0.002, { gloss: 0.6 }),
				...[-0.66, -0.74, -0.8].map((y) => pod.hoop('trim', [y - 0.006, y + 0.006], 0.003, near)),
				beam('plating', [x, -0.56, z], [x, -0.62, 0.05], 0.014, 0.014, MIRROR),
				beam('plating', [x, -0.78, z], [x, -0.74, 0.05], 0.014, 0.014, MIRROR)
			);
		}
		const tip = drum(
			[0.785, -0.252],
			[
				[-0.63, 0.01],
				[-0.65, 0.021],
				[-0.8, 0.026],
				[-0.93, 0.024],
				[-0.985, 0.006]
			]
		);
		parts.push(
			...tip.body('hull'),
			tip.hoop('faction', [-0.9, -0.885], 0.003),
			tip.plate('plating', [-0.8, -0.67], [20, 160], 0.005),
			...barrel([0.785, -0.66, -0.252], 0.3, 0.017),
			...barrel([0.752, -0.68, -0.25], 0.08, 0.013)
		);

		station(0, 0.24, 0.145, 0.034);
		station(0, -0.47, 0.145, 0.034);
		const shape = finish(
			e,
			[
				[0, -0.86, 0, 0.072],
				...ENGINES.map(([x, z]): [number, number, number, number] => [x, -0.85, z - 0.012, 0.04])
			],
			[[0.1, 0.7, -0.07, 0.012]],
			[0.81, -0.86, -0.252]
		);
		shape.hardpoints.guns.push(...pair(0.785, -0.36, -0.252));
		return shape;
	}
);
