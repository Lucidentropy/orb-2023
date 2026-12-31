import type { ModelPart } from '$lib/types/orbitalVelocity';
import { design as catalogDesign } from './catalogKit';
import { form, hose, LIT, near, steps, type Form } from './hullForms';
import { belly, clutter, ribs, type Span } from './kitParts';
import { block, mast, MIRROR, slab, type ShipDesign } from './shipParts';
import { beam, blend, fineBoth, solid, type Paint, type Point } from './solidParts';
import { house, prism, sectionAt, truss, type Section } from './structures';

/** One jaw: tall and arched, cut back above a chin that reaches ahead of the rest. */
const JAW: Section[] = [
	[0.968, 0.116, 0.154, -0.15, -0.116],
	[0.95, 0.105, 0.165, -0.165, -0.105],
	[0.87, 0.09, 0.205, -0.185, -0.035],
	[0.74, 0.08, 0.235, -0.185, 0.045],
	[0.54, 0.075, 0.245, -0.165, 0.105],
	[0.3, 0.075, 0.225, -0.135, 0.135],
	[0.08, 0.065, 0.185, -0.105, 0.135],
	[-0.14, 0.05, 0.155, -0.09, 0.115]
];

/** The painted shell over the top of a jaw, from the brow back. */
const SHELL: Section[] = [
	[0.905, 0.106, 0.186, -0.075, -0.048],
	[0.88, 0.1, 0.205, -0.07, -0.025],
	[0.74, 0.088, 0.245, -0.03, 0.057],
	[0.54, 0.083, 0.256, 0.0, 0.118],
	[0.3, 0.083, 0.236, 0.025, 0.148],
	[0.14, 0.078, 0.206, 0.04, 0.149],
	[0.1, 0.085, 0.182, 0.05, 0.13]
];

/** The gun gallery on a jaw's outer side. */
const GALLERY: Section[] = [
	[0.86, 0.2, 0.255, -0.12, -0.05],
	[0.8, 0.2, 0.315, -0.135, -0.03],
	[0.46, 0.2, 0.33, -0.13, -0.015],
	[0.36, 0.19, 0.25, -0.115, -0.03]
];

/** The drive block, as y, half width, half height and middle height. */
const STERN = [
	[-0.36, 0.13, 0.085, 0.015],
	[-0.46, 0.2, 0.12, 0.01],
	[-0.8, 0.215, 0.125, 0.01],
	[-0.9, 0.17, 0.1, 0.01]
];

/** The shoulder armor that laps from a jaw onto the drive block. */
const SHOULDER: Section[] = [
	[0.045, 0.108, 0.155, 0.035, 0.122],
	[0.02, 0.1, 0.17, 0.02, 0.135],
	[-0.08, 0.09, 0.2, 0.0, 0.142],
	[-0.26, 0.09, 0.205, -0.01, 0.13],
	[-0.38, 0.1, 0.18, 0.0, 0.11],
	[-0.4, 0.108, 0.165, 0.01, 0.1]
];

/** A smooth body through frames, with rounded corners. Lower `round` is boxier. */
function rounded(rows: Section[], round: number): Form {
	const path = form(rows.map(([y, left, right]) => [y, (left + right) / 2, 0, 0, 0]));
	return form(
		rows.map(([y, left, right, low, high]) => [
			y,
			(right - left) / 2,
			high,
			(low + high) / 2,
			low,
			round
		]),
		(y) => path.at(y)[1],
		2
	);
}

/** The same on the middle line, or around `x`, from y, half width, half height and middle height. */
const boxed = (rows: number[][], round: number, x = 0) =>
	form(
		rows.map(([y, wide, tall, z]) => [y, wide, z + tall, z, z - tall, round]),
		x,
		1.5
	);

/** Points all the way around a hull, `lift` out from it. */
const loopOn = (on: Form, y: number, lift: number) =>
	steps(36).map((share) => on.on(y, share * 360, lift));

/** Thin dark joints all the way around a hull. */
const joints = (on: Form, ys: number[], half = 0.0015, lift = 0.0011) =>
	ys.map(
		(y): ModelPart => ({
			color: 'nozzles',
			skin: [loopOn(on, y + half, lift), loopOn(on, y - half, lift)],
			mirror: on.on(y, 0)[0] + on.on(y, 180)[0] > 0.001,
			...near
		})
	);

/** Raised frames all the way around a hull. */
const frames = (on: Form, ys: number[], color: Paint = 'trim') =>
	ys.map((y) => on.hoop(color, [y - 0.0035, y + 0.0035], 0.0026));

/** Thin dark joints along a hull. */
const seams = (on: Form, angles: number[], ys: Span) =>
	angles.map((angle) => on.patch('nozzles', ys, [angle - 0.7, angle + 0.7], 0.0011, near));

/** A sunken bay of machinery in a raised frame, with bars across it. */
function bay(on: Form, seed: number, count: number, [aft, fore]: Span, [right, left]: Span) {
	const rim = (left - right) * 0.09;
	const bars = Math.max(1, Math.round((fore - aft) / 0.05) - 1);
	return [
		on.plate('trim', [aft, fore], [right, left], 0.0026),
		on.patch('nozzles', [aft + 0.004, fore - 0.004], [right + rim, left - rim], 0.0034),
		...on.works(
			seed,
			count,
			[aft + 0.011, fore - 0.011],
			[right + rim * 2, left - rim * 2],
			0.0075
		),
		...steps(bars + 1)
			.slice(1, -1)
			.map((share) => {
				const y = blend(aft, fore, share);
				return on.plate('trim', [y - 0.0018, y + 0.0018], [right + rim, left - rim], 0.0065, near);
			})
	];
}

/** Slats over a dark opening. */
const vents = (on: Form, count: number, [aft, fore]: Span, [right, left]: Span): ModelPart[] => {
	const pitch = (fore - aft) / count;
	const rim = (left - right) * 0.08;
	return [
		on.plate('trim', [aft - 0.004, fore + 0.004], [right - rim, left + rim], 0.0018, near),
		on.patch('nozzles', [aft, fore], [right, left], 0.0026),
		...steps(count - 1).map((share) => {
			const y = blend(aft, fore - pitch, share) + pitch * 0.2;
			return on.plate('plating', [y, y + pitch * 0.5], [right, left], 0.0046, near);
		})
	];
};

/** A square-edged collar around a hull. */
function collar(on: Form, color: Paint, [aft, fore]: Span, lift: number): ModelPart[] {
	// Its faces are separate sheets, so its edges stay sharp.
	return [
		[loopOn(on, fore, lift), loopOn(on, aft, lift)],
		[loopOn(on, fore, -0.003), loopOn(on, fore, lift)],
		[loopOn(on, aft, lift), loopOn(on, aft, -0.003)]
	].map((skin) => ({ color, skin, ...MIRROR }));
}

/** Rows of small lit windows on a hull's side, at shares of its height above or below its waist. */
const lights = (
	on: Form,
	count: number,
	[aft, fore]: Span,
	rows: number[],
	inner = false
): ModelPart[] =>
	rows.flatMap((row) =>
		steps(count - 1).map((share) => {
			const y = blend(aft, fore, share);
			const [, , top, waist, , round] = on.at(y);
			const angle = (high: number) =>
				(Math.sign(high) * Math.asin(Math.abs(high) ** (1 / round)) * 180) / Math.PI;
			const half = 0.0018 / (top - waist);
			const [low, high] = [angle(row - half), angle(row + half)];
			return on.patch(
				'windows',
				[y - 0.0023, y + 0.0023],
				inner ? [180 - high, 180 - low] : [low, high],
				0.001,
				{ ...LIT, ...near, ...MIRROR }
			);
		})
	);

/** Access panels that stand out a little, from where each starts, its length, angle and width. */
const hatches = (on: Form, places: [number, number, number, number][]) =>
	places.flatMap(([y, long, angle, turn]) => [
		on.plate('plating', [y, y + long], [angle, angle + turn], 0.0016, near),
		on.plate(
			'hull',
			[y + 0.004, y + long - 0.004],
			[angle + turn * 0.12, angle + turn * 0.88],
			0.003,
			near
		)
	]);

const base = catalogDesign(
	'nutcracker',
	'Blackjaw',
	'corran',
	6,
	'Drums',
	'Eight guns in two jaws, and a crew that would like you to stop asking whether they close. They don’t. They have never needed to.',
	(k, e, length) => {
		const { parts, box, link, battery, station, finish } = k;
		const pane = 1.6 / length;

		// The jaws, with a dark frame inside and a smooth shell over the top.
		const jaw = rounded(JAW, 0.5);
		const shell = rounded(SHELL, 0.55);
		parts.push(
			...jaw.body('plating'),
			...joints(jaw, [-0.05, 0.04, 0.13, 0.24, 0.35, 0.46, 0.57, 0.68, 0.79]),
			...seams(jaw, [-22, -50], [-0.1, 0.84]),
			...vents(jaw, 9, [0.02, 0.1], [-14, 14]),
			...lights(jaw, 15, [0.2, 0.34], [-0.3, -0.36, -0.42]),
			...shell.body('hull'),
			...frames(shell, [0.29, 0.43, 0.58, 0.72]),
			...joints(shell, [0.17, 0.23, 0.36, 0.505, 0.65, 0.785, 0.845]),
			...seams(shell, [18, 50, 130], [0.16, 0.85]),
			...bay(shell, 311, 110, [0.445, 0.565], [58, 122]),
			...bay(shell, 313, 80, [0.62, 0.705], [62, 118]),
			...vents(shell, 8, [0.735, 0.775], [66, 114]),
			...vents(shell, 11, [0.305, 0.352], [58, 122]),
			...vents(shell, 7, [0.375, 0.415], [22, 44]),
			...vents(shell, 7, [0.665, 0.705], [22, 44]),
			...hatches(shell, [
				[0.3, 0.05, 22, 22],
				[0.445, 0.05, 22, 22],
				[0.52, 0.05, 22, 22],
				[0.6, 0.04, 22, 22],
				[0.24, 0.04, 60, 24],
				[0.8, 0.035, 72, 36]
			]),
			// Conduits along each shoulder.
			hose(
				'trim',
				steps(10).map((share) => shell.on(0.17 + share * 0.66, 50, share % 1 ? 0.004 : -0.002)),
				0.0024
			),
			hose(
				'plating',
				steps(10).map((share) => shell.on(0.19 + share * 0.6, 56, share % 1 ? 0.003 : -0.002)),
				0.0018
			)
		);
		// The open mouth of each jaw: a dark recess under the brow, with lit works inside.
		for (const [i, y] of [0.9, 0.84, 0.78].entries()) {
			const [, left, right, low, high] = sectionAt(JAW, y);
			box(
				'nozzles',
				(left + right) / 2,
				y + 0.02,
				(low + high) / 2,
				right - left + 0.004,
				0.018,
				0.05
			);
			box('trim', (left + right) / 2, y, high + 0.004, (right - left) * 0.6, 0.012, 0.012, 0.003);
			parts.push(
				block('windows', [left - 0.002, y - 0.02, low + 0.05 + i * 0.012], [0.003, 0.03, 0.008], {
					...MIRROR,
					...LIT
				})
			);
		}
		// The chins, each a wedge with a blade along its lower edge.
		parts.push(
			slab(
				'trim',
				[
					[0.985, -0.158],
					[0.93, -0.125],
					[0.72, -0.175],
					[0.74, -0.198],
					[0.93, -0.182]
				],
				0.135,
				0.03,
				MIRROR
			)
		);
		// The inner walls face each other across the gap, so they carry rails, ducts and lights.
		for (const [z, r] of [
			[-0.09, 0.008],
			[-0.045, 0.006],
			[0.0, 0.008]
		])
			parts.push(beam('trim', [0.072, 0.76, z - 0.02], [0.062, 0.1, z], r, r, MIRROR));
		ribs(k, 'nozzles', 0.076, [0.1, 0.72], -0.05, 0.014, 0.13, 15, 0.012);
		ribs(k, 'trim', 0.076, [0.08, 0.74], -0.05, 0.01, 0.12, 46, 0.003, true);
		parts.push(...lights(jaw, 58, [0.12, 0.7], [0.11, 0.05], true));
		for (const z of [-0.105, -0.075, -0.06, -0.025, -0.012])
			parts.push(beam('plating', [0.07, 0.74, z - 0.02], [0.06, 0.1, z], 0.0025, 0.0025, fineBoth));

		// Gun galleries: a long housing outside each jaw inside a row of cooling collars.
		const gallery = rounded(GALLERY, 0.6);
		parts.push(
			...gallery.body('hull'),
			...joints(gallery, [0.4, 0.44, 0.83]),
			...vents(gallery, 6, [0.805, 0.825], [-30, 30]),
			...joints(
				gallery,
				steps(23).map((share) => 0.468 + share * 0.325),
				0.004,
				0.004
			),
			...steps(6).flatMap((share, i) => {
				const y = 0.487 + share * 0.29;
				return [
					...collar(gallery, i % 3 === 1 ? 'trim' : 'plating', [y - 0.014, y + 0.014], 0.012),
					...joints(gallery, [y], 0.0015, 0.0128)
				];
			})
		);

		// Smaller tanks behind the galleries, where the ship narrows.
		const tank = boxed(
			[
				[0.125, 0.014, 0.016, -0.05],
				[0.105, 0.027, 0.03, -0.05],
				[0.07, 0.036, 0.04, -0.05],
				[-0.13, 0.036, 0.04, -0.05],
				[-0.165, 0.028, 0.032, -0.05],
				[-0.185, 0.016, 0.018, -0.05]
			],
			0.8,
			0.222
		);
		parts.push(
			...tank.body('hull'),
			...frames(tank, [0.04, -0.03, -0.1]),
			...joints(tank, [0.075, 0.005, -0.065, -0.135]),
			...vents(tank, 6, [-0.022, -0.002], [20, 70]),
			...hatches(tank, [
				[0.012, 0.022, 20, 50],
				[-0.092, 0.022, 20, 50]
			])
		);
		for (const y of [0.05, -0.1]) link([0.15, y, -0.02], [0.215, y, -0.045], 0.014, 'plating');

		// The neck runs forward between the jaws and stops well short of their tips.
		const keel = boxed(
			[
				[0.215, 0.016, 0.02, 0],
				[0.13, 0.055, 0.06, 0.005],
				[-0.1, 0.075, 0.09, 0.015],
				[-0.4, 0.12, 0.095, 0.015]
			],
			0.6
		);
		const neck = boxed(
			[
				[0.11, 0.022, 0.014, 0.066],
				[0.04, 0.05, 0.03, 0.09],
				[-0.36, 0.075, 0.035, 0.1],
				[-0.44, 0.06, 0.025, 0.1]
			],
			0.5
		);
		parts.push(
			...keel.body('plating'),
			...joints(keel, [0.13, 0.05, -0.04]),
			...neck.body('hull'),
			...frames(neck, [0.045, -0.125, -0.345]),
			...joints(neck, [0, -0.06, -0.33]),
			...seams(neck, [38, 142], [-0.34, 0.04]),
			...bay(neck, 347, 60, [-0.05, 0.035], [58, 122])
		);
		// Shoulder plates overlap from the jaws onto the drive block.
		const shoulder = rounded(SHOULDER, 0.6);
		parts.push(
			...shoulder.body('hull'),
			...frames(shoulder, [0, -0.335]),
			...joints(shoulder, [-0.06, -0.13, -0.2, -0.27]),
			...seams(shoulder, [12, 48], [-0.36, 0.015]),
			...vents(shoulder, 10, [-0.125, -0.066], [18, 42]),
			...hatches(shoulder, [
				[-0.195, 0.055, 18, 24],
				[-0.265, 0.055, 18, 24],
				[-0.052, 0.04, 18, 24]
			]),
			...lights(shoulder, 18, [-0.25, -0.09], [-0.12, -0.24])
		);
		// Armor along their crests, in short lengths.
		for (let i = 0; i < 11; i++) {
			const y = -0.32 + i * 0.0275;
			parts.push(
				shoulder.plate('trim', [y, y + 0.024], [64, 116], 0.006),
				shoulder.patch('nozzles', [y + 0.007, y + 0.017], [78, 102], 0.0068, near)
			);
		}
		truss(k, 0.17, [-0.42, -0.14], -0.045, [0.022, 0.03], 5, 0.007);

		// The drive block, in belts with radiators let into its back.
		const stern = boxed(STERN, 0.5);
		const belt = boxed(
			[
				[-0.43, 0.184, 0.05, 0.08],
				[-0.45, 0.2, 0.062, 0.083],
				[-0.52, 0.212, 0.064, 0.086],
				[-0.68, 0.216, 0.064, 0.086],
				[-0.715, 0.208, 0.06, 0.084],
				[-0.73, 0.194, 0.05, 0.08]
			],
			0.5
		);
		const apron = boxed(
			[
				[-0.75, 0.202, 0.088, 0.052],
				[-0.77, 0.213, 0.096, 0.052],
				[-0.84, 0.208, 0.094, 0.05],
				[-0.885, 0.186, 0.08, 0.046]
			],
			0.5
		);
		parts.push(
			...stern.body('plating'),
			...joints(stern, [-0.42, -0.5, -0.58, -0.66, -0.74]),
			...seams(stern, [-25, 205], [-0.74, -0.42]),
			...belt.body('hull'),
			...frames(belt, [-0.462, -0.578, -0.698]),
			...joints(belt, [-0.5, -0.54, -0.62, -0.66]),
			...seams(belt, [25, 155], [-0.71, -0.45]),
			...vents(belt, 14, [-0.655, -0.545], [52, 76]),
			...vents(belt, 14, [-0.655, -0.545], [104, 128]),
			...belt.works(383, 90, [-0.69, -0.47], [50, 130], 0.006),
			...lights(belt, 22, [-0.675, -0.525], [0.3, 0.12, -0.06]),
			...apron.body('hull'),
			...frames(apron, [-0.778]),
			...joints(apron, [-0.81, -0.845]),
			...seams(apron, [30, 150], [-0.875, -0.765]),
			...apron.works(389, 34, [-0.87, -0.79], [45, 135], 0.0065)
		);
		// Outrigger drives on short pylons, low on each side.
		const pod = boxed(
			[
				[-0.385, 0.011, 0.014, -0.035],
				[-0.4, 0.021, 0.027, -0.035],
				[-0.46, 0.036, 0.046, -0.035],
				[-0.74, 0.038, 0.05, -0.035],
				[-0.79, 0.032, 0.042, -0.035]
			],
			0.7,
			0.295
		);
		parts.push(
			...pod.body('hull'),
			pod.hoop('plating', [-0.69, -0.495], 0.004),
			...joints(pod, [-0.43, -0.465, -0.745]),
			...frames(pod, [-0.48, -0.71]),
			...hatches(pod, [[-0.74, 0.024, 20, 50]])
		);
		ribs(k, 'nozzles', 0.295, [-0.67, -0.51], -0.035, 0.086, 0.11, 16, 0.003, true);
		ribs(k, 'trim', 0.295, [-0.66, -0.52], -0.035, 0.088, 0.112, 5, 0.008, true);
		for (const y of [-0.52, -0.68]) box('plating', 0.24, y, -0.025, 0.09, 0.05, 0.045, 0.01);

		// The bridge stands on the shoulders, and a sensor tower on the stern.
		house(k, -0.16, 0.13, [0.13, 0.17, 0.06], 3, pane, { seed: 23, color: 'plating' });
		const foot: Point[] = [
			[-0.022, -0.84, 0.13],
			[0.022, -0.84, 0.13],
			[0.022, -0.74, 0.13],
			[-0.022, -0.74, 0.13]
		];
		const head: Point[] = [
			[-0.014, -0.86, 0.235],
			[0.014, -0.86, 0.235],
			[0.014, -0.8, 0.235],
			[-0.014, -0.8, 0.235]
		];
		parts.push(
			solid('plating', foot, head),
			...prism(
				'hull',
				[
					[-0.77, 0.018, 0.014, 0.24],
					[-0.81, 0.034, 0.022, 0.244],
					[-0.89, 0.03, 0.02, 0.246]
				],
				{ cut: 0.5 }
			),
			// Two swept receivers, like a pair of ears.
			solid(
				'plating',
				[
					[0.03, -0.88, 0.236],
					[0.03, -0.8, 0.236],
					[0.115, -0.75, 0.262],
					[0.115, -0.79, 0.262]
				],
				[
					[0.03, -0.88, 0.248],
					[0.03, -0.8, 0.248],
					[0.115, -0.75, 0.268],
					[0.115, -0.79, 0.268]
				],
				MIRROR
			),
			beam('trim', [0.115, -0.72, 0.265], [0.115, -0.82, 0.265], 0.007, 0.005, MIRROR),
			mast([0, -0.84, 0.262], 0.06),
			mast([0.05, -0.27, 0.185], 0.07, MIRROR)
		);

		// Aerials reach out of the jaws, past the chins.
		parts.push(beam('trim', [0.1, 0.86, -0.07], [0.1, 0.995, -0.085], 0.004, 0.002, fineBoth));

		clutter(k, 211, [0.01, 0.045], [-0.02, 0.08], 0.115, 0.012, 8);
		clutter(k, 223, [0.02, 0.17], [-0.86, -0.78], 0.135, 0.012, 14);
		parts.push(...jaw.works(227, 40, [0.12, 0.72], [245, 295], 0.011));
		// Smaller machinery and pipe runs, to the same scale as the bridge.
		clutter(k, 397, [0.005, 0.045], [-0.42, -0.34], 0.136, 0.006, 14);
		belly(k, [-0.82, 0.04], 0.12, -0.075, 0.05, 229);

		// Two guns in each chin and two in the front of each gallery.
		battery(0.118, 0.985, -0.14, 0.008);
		battery(0.152, 0.985, -0.14, 0.008);
		battery(0.236, 0.895, -0.07, 0.009);
		battery(0.236, 0.895, -0.1, 0.009);
		station(0.165, 0.42, 0.155, 0.024);
		station(0.155, 0.2, 0.176, 0.022);
		station(0, -0.5, 0.176, 0.024);
		station(0, -0.68, 0.176, 0.024);
		const shape = finish(
			e,
			[
				[0.1, -0.9, 0.035, 0.058],
				[0.1, -0.9, -0.062, 0.03],
				[0, -0.9, -0.02, 0.034],
				[0.295, -0.79, -0.035, 0.032]
			],
			[
				[0.18, 0.9, -0.16, 0.009],
				[0.335, 0.62, -0.07, 0.009, true],
				[0.335, -0.6, -0.035, 0.009, true]
			],
			[0.335, -0.45, -0.035]
		);
		return { ...shape, panels: 1.5 };
	}
);

export const NUTCRACKER: ShipDesign = {
	...base,
	model: {
		...base.model,
		colors: {
			...base.model.colors,
			hull: [0.07, 0.075, 0.083],
			plating: [0.047, 0.05, 0.057],
			trim: [0.13, 0.137, 0.147],
			nozzles: [0.018, 0.019, 0.022],
			crates: [0.155, 0.163, 0.178],
			windows: [1, 0.84, 0.55]
		}
	}
};
