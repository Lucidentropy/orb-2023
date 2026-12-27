import {
	bar,
	block,
	corners,
	cut,
	facing,
	joined,
	line,
	moved,
	on,
	outline,
	plate,
	seated,
	trimOn,
	turned,
	whole,
	type Form,
	type Grid,
	type Point,
	type Shape,
	type Spot
} from './helmetForms';
import { ball, blade, box, curve, DISC, ears, HUB, lens, mouth, visor } from './helmetParts';

/* The helmets that come with achievements. */

const TAU = Math.PI * 2;

/** A cockroach, still here. */
export function roach(shape: Shape): void {
	const shell = cut(
		joined(block(0.9, 0.98, 0.98, 2.1), (way) => block(0.6, 0.7, 1.08, 2.4)(way), 0.14),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell));
	const hood = block(1.12, 1.16, 1.14, 2.2);
	const front = (across: number) => 0.52 - 0.2 * Math.cos(across) ** 3;
	const cover = (lift: number): Grid =>
		curve(14, (go) => [go, 0, 0]).map(([go]) =>
			curve(65, (turn) => {
				const across = (turn * 2 - 1) * Math.PI;
				return on(hood, [across, front(across) + go * (Math.PI / 2 - front(across))], lift);
			})
		);
	shape.add('trim', [cover(0)], { lies: true }).add(
		'trim',
		bar(
			curve(64, (go) => {
				const across = (go * 2 - 1) * Math.PI;
				return on(hood, [across, front(across)]);
			}),
			0.05,
			{ closed: true }
		)
	);
	for (const side of [0.45, 0.62])
		shape.add(
			'rubber',
			trimOn(hood, line([side, 0.75], [side * 1.9, 1.32], 18), 0.05, 0.016, { closed: false }),
			{ both: true }
		);
	const eye = outline([0.62, 0.08], 0.28, 0.25, { square: 2.1, lean: 0.2 });
	shape
		.add('visor', plate(shell, eye, 0.03, 0.12), { lies: true, both: true })
		.add('rubber', trimOn(shell, eye, 0.03, 0.045), { both: true });
	const feeler = curve(44, (go) => [
		0.24 + Math.sin(go * 2.1) * 0.95,
		0.36 + Math.sin(go * 2.5) * 0.98,
		0.98 + Math.sin(go * 3) * 0.42 - go * 1.0
	]);
	shape.add(
		'rubber',
		bar(feeler, (go) => [0.042 - go * 0.026, 0.042 - go * 0.026]),
		{ both: true }
	);
	shape.add('metal', moved(feeler[0], ball(0.075)), { both: true });
	for (const [from, long] of [
		[0.24, 0.34],
		[0.1, 0.26]
	])
		shape.add(
			'trim',
			blade(
				curve(12, (go) => [
					from + Math.sin(go * 2.6) * 0.12,
					-0.4 - go * long,
					1.02 + Math.sin(go * 2) * 0.12
				]),
				0.075,
				0.05,
				[0, 0, 1]
			),
			{ both: true }
		);
	for (const [index, z] of [0.42, 0.02, -0.38].entries()) {
		const leg = curve(20, (go) => [
			0.82 + Math.sin(go * 2.2) * (0.5 + index * 0.04),
			-0.34 - go * 0.2 - go * go * 0.42,
			z + go * (0.3 - index * 0.28)
		]);
		shape.add(
			'trim',
			bar(leg, (go) => [0.055 - go * 0.035, 0.055 - go * 0.035]),
			{ both: true }
		);
	}
	for (const up of [-0.12, -0.42])
		shape.add(
			'rubber',
			trimOn(shell, line([1.9, up], [4.38, up], 40), 0.03, 0.016, { closed: false })
		);
}

/** A skull, with the bones crossed behind it. */
export function skull(shape: Shape): void {
	const shell = cut(
		joined(
			([x, y, z]) => block(0.98, 0.98, 1.06, 2.1)([x, y - 0.12, z]),
			(way) => block(0.6, 1.0, 0.98, 2.8)(way),
			0.16
		),
		[0, -1, 0],
		0.92
	);
	shape.add('shell', whole(shell, 96, 64));
	const socket = outline([0.4, 0.1], 0.27, 0.25, { square: 2.4, lean: 0.12, droop: 0.06 });
	const glow = outline([0.38, 0.1], 0.1, 0.1, { square: 2 });
	const nose = corners(
		[
			[0, -0.12],
			[0.12, -0.34],
			[0.05, -0.36],
			[0, -0.3],
			[-0.05, -0.36],
			[-0.12, -0.34]
		],
		6
	);
	shape
		.add('rubber', plate(shell, socket, 0.012), { lies: true, both: true })
		.add('shell', trimOn(shell, socket, 0.055, 0.06), { both: true })
		.add('light', plate(shell, glow, 0.03, 0.05), { lies: true, both: true })
		.add('rubber', plate(shell, nose, 0.02), { lies: true });
	const jaw = outline([0, -0.6], 0.46, 0.13, { square: 4 });
	shape.add('rubber', plate(shell, jaw, 0.014), { lies: true });
	for (let one = 0; one < 7; one++)
		for (const up of [-0.545, -0.665])
			shape.add(
				'shell',
				plate(shell, outline([(one - 3) * 0.125, up], 0.054, 0.053, { square: 4 }), 0.05, 0.012),
				{ lies: true }
			);
	const crack: Spot[] = [
		[-0.32, 1.12],
		[-0.42, 0.92],
		[-0.3, 0.8],
		[-0.44, 0.62],
		[-0.36, 0.5]
	];
	for (let step = 1; step < crack.length; step++)
		shape.add(
			'rubber',
			trimOn(shell, line(crack[step - 1], crack[step], 7), 0.018, 0.01, { closed: false })
		);
	const temple = outline([1.35, 0.02], 0.24, 0.26, { square: 2 });
	shape.add('trim', plate(shell, temple, 0.02), { lies: true, both: true });
	for (const side of [-1, 1]) {
		const [low, high]: Point[] = [
			[-side * 1.32, -0.62, -0.72],
			[side * 1.32, 1.12, -0.72]
		];
		shape.add('trim', bar([low, high], 0.115));
		for (const [end, way] of [
			[low, -1],
			[high, 1]
		] as [Point, number][])
			for (const [x, y] of [
				[side * way * 0.12, 0],
				[0, way * 0.14]
			])
				shape.add('trim', moved([end[0] + x, end[1] + y, end[2]], ball(0.17)));
	}
}

/** A lighthouse, with its lamp lit. */
export function lighthouse(shape: Shape): void {
	const out = (y: number) => 0.98 - (y + 0.9) * 0.14;
	const ring = (from: number, to: number, lift: number): Grid[] =>
		turned(
			[
				[out(from), from],
				[out(from) + lift, from + 0.01],
				[out(to) + lift, to - 0.01],
				[out(to), to]
			],
			72
		);
	shape
		.add(
			'shell',
			turned(
				[
					[out(-0.92), -0.92],
					[out(0.62), 0.62],
					[0, 0.62]
				],
				72
			)
		)
		.add('trim', ring(-0.66, -0.3, 0.014))
		.add('trim', ring(0.34, 0.6, 0.014));
	const strip = (y: number, reach: number, wide: number, high: number): Grid[] => {
		const path = curve(40, (go): Point => {
			const angle = (go * 2 - 1) * reach;
			return [Math.sin(angle) * out(y), y, Math.cos(angle) * out(y)];
		});
		return bar(path, () => [wide, high], {
			square: 5,
			out: path.map(([x, , z]): Point => [x, 0.14, z])
		});
	};
	shape.add('rubber', strip(0.02, 0.86, 0.24, 0.05)).add('visor', strip(0.02, 0.79, 0.185, 0.08));
	shape.add(
		'metal',
		turned(
			[
				[0.7, 0.6],
				[1.0, 0.64],
				[1.02, 0.7],
				[0, 0.7]
			],
			64
		)
	);
	const rail = (y: number) =>
		bar(
			curve(48, (go) => [Math.sin(go * TAU) * 0.96, y, Math.cos(go * TAU) * 0.96]).slice(0, -1),
			0.02,
			{ closed: true }
		);
	shape.add('trim', rail(0.94)).add('trim', rail(0.82));
	for (let post = 0; post < 14; post++) {
		const angle = (post / 14) * TAU;
		const [x, z] = [Math.sin(angle) * 0.96, Math.cos(angle) * 0.96];
		shape.add(
			'trim',
			bar(
				[
					[x, 0.68, z],
					[x, 0.95, z]
				],
				0.02
			)
		);
	}
	shape.add(
		'light',
		turned(
			[
				[0.5, 0.7],
				[0.54, 0.95],
				[0.5, 1.2],
				[0, 1.2]
			],
			48
		)
	);
	for (let pane = 0; pane < 8; pane++) {
		const angle = ((pane + 0.5) / 8) * TAU;
		const [x, z] = [Math.sin(angle), Math.cos(angle)];
		shape.add(
			'rubber',
			bar(
				[
					[x * 0.56, 0.7, z * 0.56],
					[x * 0.57, 0.95, z * 0.57],
					[x * 0.56, 1.2, z * 0.56]
				],
				0.026
			)
		);
	}
	shape
		.add(
			'trim',
			turned(
				[
					[0.5, 1.17],
					[0.7, 1.19],
					[0.68, 1.25],
					[0.36, 1.46],
					[0.1, 1.54],
					[0, 1.55]
				],
				48
			)
		)
		.add('metal', moved([0, 1.62, 0], ball(0.09)));
	const door: Point = [0, -0.62, out(-0.62)];
	shape
		.add('rubber', moved(door, box(0.17, 0.24, 0.04, 5)))
		.add('metal', moved([0.09, -0.62, out(-0.62) + 0.05], ball(0.028)));
	ears(shape, out(0.02), 0.02, 0.8);
}

/** A dog nobody bet on. */
export function underdog(shape: Shape): void {
	const head = block(0.96, 0.98, 0.98, 2.1);
	const snout: Form = ([x, y, z]) => {
		const [c, s] = [Math.cos(-0.24), Math.sin(-0.24)];
		const ahead = z * c - y * s;
		return ahead > 0 ? block(0.46, 0.34, 1.46, 2.3)([x, y * c + z * s, ahead]) : 0;
	};
	const shell = cut(joined(head, snout, 0.3), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 112, 80));
	const patch = outline([0.52, 0.3], 0.34, 0.36, { square: 2, lean: 0.15 });
	const eye = ([across, up]: Spot) => outline([across, up], 0.16, 0.16, { square: 2 });
	shape
		.add('trim', plate(shell, patch, 0.014), { lies: true })
		.add('visor', plate(shell, eye([0.5, 0.26]), 0.035, 0.08), { lies: true, both: true })
		.add('rubber', trimOn(shell, eye([0.5, 0.26]), 0.028, 0.05), { both: true });
	for (const side of [-1, 1])
		shape.add(
			'trim',
			trimOn(
				shell,
				line([side * 0.34, 0.56], [side * 0.62, side > 0 ? 0.62 : 0.5], 10),
				0.04,
				0.03,
				{
					closed: false
				}
			)
		);
	const nose = on(shell, [0, -0.13], 0.02);
	shape
		.add('rubber', moved(nose, whole(block(0.17, 0.12, 0.11, 2.3), 24, 16)))
		.add('rubber', trimOn(shell, line([0, -0.2], [0, -0.36], 10), 0.018, 0.014, { closed: false }))
		.add(
			'rubber',
			trimOn(
				shell,
				[...line([0, -0.36], [0.34, -0.42], 10), ...line([0.36, -0.42], [0.62, -0.34], 8)],
				0.02,
				0.014,
				{
					closed: false
				}
			),
			{ both: true }
		);
	const lick = on(shell, [0.16, -0.42]);
	shape.add(
		'trim',
		bar(
			curve(14, (go) => [lick[0], lick[1] - go * 0.34, lick[2] - 0.04 + Math.sin(go * 1.8) * 0.12]),
			(go) => [0.12 * Math.sqrt(1 - Math.max(0, (go - 0.6) / 0.42) ** 2), 0.03],
			{ square: 2.4, out: curve(14, () => [0, 0.25, 1]) }
		)
	);
	const ear = curve(26, (go) => [
		0.6 + Math.sin(go * 2.1) * 0.66,
		0.9 + Math.sin(go * 3.1) * 0.16 - go * go * 1.36,
		0.12 + go * 0.22
	]);
	shape.add(
		'trim',
		bar(
			ear,
			(go) => [
				(0.2 + 0.2 * Math.sin(go * 2.4)) * Math.sqrt(1 - Math.max(0, (go - 0.72) / 0.29) ** 2) +
					0.01,
				0.07
			],
			{ square: 2.4, out: ear.map(([x, y]): Point => [x, Math.max(0.05, y), 0]) }
		),
		{ both: true }
	);
	shape
		.add(
			'trim',
			turned(
				[
					[0.7, -0.98],
					[0.88, -0.96],
					[0.9, -0.86],
					[0.86, -0.78],
					[0.7, -0.78]
				],
				56
			)
		)
		.add('metal', facing([0, -0.98, 0.93], [0, 0, 1], HUB, 1.3));
}

/** An alarm clock, bells and all. */
export function clock(shape: Shape): void {
	const front = (grids: Grid[]) => facing([0, 0, 0], [0, 0, 1], grids);
	shape
		.add(
			'shell',
			front(
				turned(
					[
						[0, -0.78],
						[0.72, -0.76],
						[0.92, -0.66],
						[1.0, -0.4],
						[1.0, 0.56],
						[0.95, 0.66]
					],
					80
				)
			)
		)
		.add(
			'trim',
			front(
				turned(
					[
						[0.98, 0.54],
						[1.06, 0.58],
						[1.06, 0.7],
						[0.98, 0.76],
						[0.88, 0.7]
					],
					80
				)
			)
		)
		.add(
			'visor',
			front(
				turned(
					[
						[0.92, 0.66],
						[0.6, 0.72],
						[0, 0.74]
					],
					64
				)
			),
			{ lies: true }
		);
	for (let hour = 0; hour < 12; hour++) {
		const angle = (hour / 12) * TAU;
		const [x, y] = [Math.sin(angle), Math.cos(angle)];
		const long = hour % 3 ? 0.07 : 0.15;
		shape.add(
			'light',
			bar(
				[
					[x * 0.8, y * 0.8, 0.715],
					[x * (0.8 - long), y * (0.8 - long), 0.735]
				],
				hour % 3 ? 0.022 : 0.036
			)
		);
	}
	const hand = (angle: number, long: number, wide: number, z: number) =>
		shape.add(
			'light',
			bar(
				[
					[-Math.sin(angle) * 0.1, -Math.cos(angle) * 0.1, z],
					[Math.sin(angle) * long, Math.cos(angle) * long, z]
				],
				(go) => [wide * (1.1 - go * 0.6), 0.016],
				{ square: 3, out: [0, 1].map((): Point => [0, 0, 1]) }
			)
		);
	hand(Math.PI, 0.4, 0.06, 0.77);
	hand(0, 0.62, 0.045, 0.79);
	shape.add('metal', facing([0, 0, 0.76], [0, 0, 1], HUB, 0.55));
	const bell = turned(
		[
			[0.4, 0],
			[0.42, 0.03],
			[0.4, 0.14],
			[0.3, 0.27],
			[0.14, 0.34],
			[0, 0.35]
		],
		44
	);
	const tilt: Point = [0.62, 1, 0];
	shape
		.add('metal', facing([0.6, 0.97, 0.05], tilt, bell), { both: true })
		.add('trim', facing([0.8, 1.29, 0.05], tilt, HUB, 0.5), { both: true })
		.add(
			'rubber',
			bar(
				[
					[0.5, 0.8, 0.05],
					[0.64, 1.03, 0.05]
				],
				0.06
			),
			{ both: true }
		)
		.add(
			'metal',
			bar(
				[
					[0, 0.9, 0.05],
					[0, 1.3, 0.05]
				],
				0.03
			)
		)
		.add('trim', moved([0, 1.36, 0.05], box(0.17, 0.085, 0.085, 4)))
		.add(
			'metal',
			bar(
				curve(24, (go) => [
					Math.cos(go * Math.PI) * 0.74,
					1.24 + Math.sin(go * Math.PI) * 0.42,
					0.05
				]),
				0.032
			)
		);
	shape
		.add(
			'trim',
			turned(
				[
					[0.62, -1.02],
					[0.84, -1.0],
					[0.86, -0.9],
					[0.74, -0.76],
					[0.6, -0.74]
				],
				56
			)
		)
		.add(
			'trim',
			bar(
				[
					[0.62, -0.74, 0.3],
					[0.86, -1.04, 0.42]
				],
				(go) => [0.1 - go * 0.04, 0.1 - go * 0.04]
			),
			{
				both: true
			}
		);
	ears(shape, 0.98, 0, 0.9);
}

/** A snail, with its house along. */
export function snail(shape: Shape): void {
	const shell = cut(
		joined(block(0.82, 0.86, 0.94, 2.1), (way) => block(0.7, 0.5, 1.08, 2.3)(way), 0.16),
		[0, -1, 0],
		0.88
	);
	shape.add('suit', whole(shell));
	visor(shape, shell, outline([0, 0.04], 0.62, 0.22, { square: 2.6, droop: 0.06 }), 0.06, 0.055);
	mouth(shape, shell, [-0.5], 0.24);
	const turns = 2.6;
	const coil = curve(110, (go) => {
		const size = 0.74 * (1 - go) ** 1.15 + 0.05;
		const angle = 2.75 + go * turns * TAU;
		return [0, 0.5 + Math.cos(angle) * size * 0.98, -0.52 - Math.sin(angle) * size];
	});
	const thick = (go: number) => 0.47 * (1 - go) ** 0.85 + 0.09;
	shape.add(
		'shell',
		bar(coil, (go) => [thick(go) * 0.86, thick(go) * 1.35], {
			out: coil.map(() => [1, 0, 0])
		})
	);
	for (const at of [4, 13, 22, 31])
		shape.add(
			'trim',
			bar(coil.slice(at, at + 3), () => [thick(at / 109) * 0.88, thick(at / 109) * 1.37], {
				out: [0, 1, 2].map((): Point => [1, 0, 0])
			})
		);
	const stalk = curve(22, (go) => [
		0.3 + go * 0.26,
		0.55 + go * 0.74,
		0.66 + Math.sin(go * 2) * 0.3
	]);
	const tip = stalk[21];
	shape
		.add(
			'suit',
			bar(stalk, (go) => [0.12 - go * 0.05, 0.12 - go * 0.05]),
			{ both: true }
		)
		.add('trim', moved(tip, ball(0.17)), { both: true })
		.add('visor', facing([tip[0], tip[1], tip[2] + 0.07], [0.15, 0.05, 1], lens(0.145, 0.85)), {
			both: true
		})
		.add(
			'suit',
			bar(
				curve(12, (go) => [0.32 + go * 0.16, -0.24 - go * 0.05, 0.94 + go * 0.34]),
				(go) => [0.07 - go * 0.025, 0.07 - go * 0.025]
			),
			{ both: true }
		);
}

/** An eight ball. */
export function eightball(shape: Shape): void {
	const shell = cut(block(1.08, 1.08, 1.08), [0, -1, 0], 0.88);
	const middle: Spot = [0, 0.62];
	const round = ([across, up]: Spot, size: number) =>
		outline([across, up], size / Math.cos(up), size, { square: 2 });
	shape
		.add('shell', whole(shell, 88, 60))
		.add('trim', plate(shell, round(middle, 0.4), 0.016), { lies: true })
		.add('rubber', trimOn(shell, round([0, 0.755], 0.1), 0.042, 0.034))
		.add('rubber', trimOn(shell, round([0, 0.5], 0.13), 0.045, 0.034));
	visor(shape, shell, outline([0, -0.1], 0.66, 0.2, { square: 2.6 }), 0.06, 0.055);
	mouth(shape, shell, [-0.52, -0.63], 0.2);
	for (const side of [Math.PI, 1.95, -1.95])
		shape
			.add('trim', plate(shell, round([side, 0.3], 0.34), 0.014), { lies: true })
			.add('rubber', trimOn(shell, round([side, 0.41], 0.08), 0.036, 0.03))
			.add('rubber', trimOn(shell, round([side, 0.2], 0.1), 0.038, 0.03));
	ears(shape, 1.05, -0.1, 0.85);
}

/** A teapot, which has never hurt anyone. */
export function teapot(shape: Shape): void {
	const shell = cut(cut(block(1.08, 0.98, 1.08, 2.15), [0, -1, 0], 0.86), [0, 1, 0], 0.86);
	shape.add('shell', whole(shell, 88, 60));
	visor(shape, shell, outline([0, 0.1], 0.66, 0.22, { square: 2.6 }), 0.06, 0.055);
	shape
		.add(
			'trim',
			turned(
				[
					[0.62, 0.82],
					[0.66, 0.86],
					[0.64, 0.92],
					[0.5, 1.03],
					[0.24, 1.12],
					[0.1, 1.14],
					[0.08, 1.22],
					[0.15, 1.28],
					[0.17, 1.36],
					[0.1, 1.44],
					[0, 1.46]
				],
				56
			)
		)
		.add(
			'trim',
			turned(
				[
					[0.64, -1.0],
					[0.84, -0.98],
					[0.86, -0.88],
					[0.78, -0.8]
				],
				56
			)
		);
	const spout = curve(30, (go) => [
		-0.9 - go * 0.82,
		-0.34 + go * 0.5 + go * go * 0.62,
		0.14 + go * 0.1
	]);
	const thick = (go: number) => 0.3 - Math.sin(go * 1.7) * 0.19 + Math.max(0, go - 0.85) * 0.3;
	const tip = spout[29];
	shape
		.add(
			'shell',
			bar(spout, (go) => [thick(go), thick(go)])
		)
		.add('rubber', facing(tip, [-0.55, 1, 0.1], lens(0.12, 0.1)))
		.add('trim', bar(spout.slice(27, 30), thick(1) + 0.02));
	shape.add(
		'trim',
		bar(
			curve(34, (go) => [
				0.88 + Math.sin(go * Math.PI) * 0.72,
				0.52 - go * 0.92 + Math.sin(go * Math.PI) * 0.16,
				0
			]),
			0.105
		)
	);
	const flower = (across: number, up: number, size: number) => {
		for (let petal = 0; petal < 5; petal++) {
			const angle = (petal / 5) * TAU + across;
			shape.add(
				'trim',
				plate(
					shell,
					outline(
						[across + (Math.cos(angle) * size) / Math.cos(up), up + Math.sin(angle) * size],
						(size * 0.62) / Math.cos(up),
						size * 0.62,
						{ square: 2 }
					).filter((_, at) => at % 4 === 0),
					0.014
				),
				{ lies: true }
			);
		}
		shape.add('light', seated(shell, [across, up], lens(size * 0.55, 0.6)));
	};
	flower(-0.42, -0.42, 0.1);
	flower(0.5, -0.46, 0.12);
	flower(0.1, -0.5, 0.075);
	flower(0.52, 0.56, 0.08);
	flower(-0.62, 0.58, 0.07);
}

/** A cardboard box with someone in it. */
export function crate(shape: Shape): void {
	const shell = cut(block(0.98, 0.98, 0.98, 14), [0, -1, 0], 0.86);
	shape.add('shell', whole(shell, 132, 88));
	const face = 0.98;
	const hole = (x: number) =>
		shape
			.add('rubber', moved([x, 0.16, face], box(0.3, 0.165, 0.02, 5)))
			.add('visor', moved([x, 0.16, face + 0.008], box(0.26, 0.125, 0.025, 5)));
	hole(-0.38);
	hole(0.38);
	const strip = (at: Point, half: Point) =>
		shape.add('trim', moved(at, box(half[0], half[1], half[2], 14)));
	strip([0, 0.75, face], [0.13, 0.22, 0.012]);
	strip([0, 0.985, 0], [0.13, 0.012, 0.98]);
	strip([0, -0.62, face], [0.13, 0.25, 0.012]);
	const arrow = (put: (x: number, y: number) => Point, out: Point) => {
		const stem = [put(0, -0.16), put(0, 0.1)];
		const flat = (count: number): Point[] => Array.from({ length: count }, () => out);
		shape
			.add(
				'rubber',
				bar(stem, () => [0.045, 0.012], { square: 6, out: flat(2) })
			)
			.add(
				'rubber',
				bar([put(0, 0.03), put(0, 0.22)], (go) => [0.13 * (1 - go) + 0.004, 0.012], {
					square: 6,
					out: flat(2)
				})
			);
	};
	for (const x of [0.5, 0.78]) arrow((dx, dy) => [x + dx, -0.5 + dy, face + 0.004], [0, 0, 1]);
	for (const side of [-1, 1])
		for (const z of [-0.3, 0.12])
			arrow((dz, dy) => [side * (face + 0.004), 0.1 + dy, z + dz], [side, 0, 0]);
	shape
		.add('trim', moved([-0.6, -0.46, face], box(0.24, 0.17, 0.014, 8)))
		.add('rubber', moved([-0.6, -0.4, face + 0.01], box(0.18, 0.018, 0.012, 4)))
		.add('rubber', moved([-0.64, -0.47, face + 0.01], box(0.14, 0.018, 0.012, 4)))
		.add('rubber', moved([-0.6, -0.54, face + 0.01], box(0.18, 0.018, 0.012, 4)));
	const flap = (from: Point, to: Point, wide: Point) => {
		const row = (at: Point, lift: number): Point[] =>
			[-1, 1].map((side) => [at[0] + wide[0] * side, at[1] + lift, at[2] + wide[2] * side]);
		const top: Grid = [row(from, 0.02), row(to, 0.02)];
		const under: Grid = [row(from, -0.02), row(to, -0.02)];
		shape.add('shell', [top, [...under].reverse(), [top[1], under[1]]], { lies: true });
	};
	flap([0.96, 0.97, 0], [1.4, 1.26, 0], [0, 0, 0.92]);
	flap([-0.96, 0.97, 0], [-1.32, 1.4, 0], [0, 0, 0.92]);
	flap([0, 0.97, -0.96], [0, 1.44, -1.2], [0.92, 0, 0]);
}

/** A gramophone, for hearing it again. */
export function gramophone(shape: Shape): void {
	const shell = cut(cut(block(0.96, 0.98, 0.98, 4), [0, -1, 0], 0.88), [0, 1, 0], 0.52);
	shape.add('shell', whole(shell, 96, 64));
	visor(shape, shell, outline([0, -0.04], 0.66, 0.2, { square: 3 }), 0.05, 0.055);
	mouth(shape, shell, [-0.46, -0.58], 0.26);
	const disc: [number, number][] = [[0.9, 0.56]];
	for (let groove = 0; groove < 6; groove++)
		disc.push([0.88 - groove * 0.09, 0.6], [0.84 - groove * 0.09, 0.588]);
	disc.push([0.3, 0.6]);
	shape
		.add('rubber', turned(disc, 72))
		.add(
			'trim',
			turned(
				[
					[0.3, 0.58],
					[0.3, 0.615],
					[0, 0.615]
				],
				40
			)
		)
		.add('metal', moved([0, 0.58, 0], HUB));
	const neck = curve(30, (go) => [
		0.62 - go * 0.34,
		0.6 + Math.sin(go * 1.9) * 0.36,
		-0.62 - Math.sin(go * Math.PI) * 0.34 + go * 0.12
	]);
	const from = neck[29];
	const way: Point = [-0.32, 0.12, 1];
	shape.add(
		'metal',
		bar(neck, (go) => [0.06 + go * 0.05, 0.06 + go * 0.05])
	);
	const flare = Array.from({ length: 22 }, (_, step): [number, number] => {
		const go = step / 21;
		return [0.1 + go * 0.12 + go ** 4 * 0.36, go * 1.12];
	});
	const inside = flare.map(([wide, y]): [number, number] => [wide - 0.025, y]).reverse();
	shape
		.add('trim', facing(from, way, turned(flare, 56)))
		.add('trim', facing(from, way, turned(inside, 56)))
		.add(
			'metal',
			facing(
				from,
				way,
				turned(
					[
						[0.55, 1.1],
						[0.6, 1.12],
						[0.58, 1.15],
						[0.54, 1.13]
					],
					56
				)
			)
		)
		.add('rubber', facing(from, way, moved([0, 0.3, 0], lens(0.13, 0.1))));
	shape
		.add('metal', facing([0.92, -0.2, 0.1], [1, 0, 0], DISC, 0.8), { both: true })
		.add(
			'metal',
			bar(
				[
					[0.98, -0.2, 0.1],
					[1.22, -0.2, 0.1],
					[1.24, -0.2, 0.12],
					[1.26, -0.52, 0.32]
				],
				0.036
			)
		)
		.add(
			'trim',
			bar(
				[
					[1.25, -0.52, 0.32],
					[1.5, -0.52, 0.32]
				],
				0.07
			)
		);
}

/** A mask that smiles on one side only. */
export function twoface(shape: Shape): void {
	const shell = cut(
		joined(block(0.94, 1.04, 1.02, 2.1), (way) => block(0.6, 0.94, 1.08, 2.4)(way), 0.14),
		[0, -1, 0],
		0.88
	);
	const half = (side: number): Grid[] => [
		curve(41, (up) => [0, (up - 0.5) * Math.PI, 0]).map(([, up]) =>
			curve(37, (go) => on(shell, [side * go * Math.PI, up]))
		)
	];
	shape.add('shell', half(1), { lies: true }).add('trim', half(-1), { lies: true });
	const seam = (around: number) =>
		trimOn(shell, line([around, -0.72], [around, 1.5], 44), 0.03, 0.03, { closed: false });
	shape.add('metal', seam(0)).add('metal', seam(Math.PI));
	/** An arch or a bowl, from one end to the other. */
	const bent = (from: number, to: number, up: number, bend: number, wide: number): Spot[] => {
		const edge = (lift: number) =>
			Array.from({ length: 16 }, (_, step): Spot => {
				const go = step / 15;
				const arch = Math.sin(go * Math.PI);
				return [from + (to - from) * go, up + bend * arch + lift * wide * (0.25 + 0.75 * arch)];
			});
		return [...edge(1), ...edge(-1).reverse()];
	};
	const cutOut = (edge: Spot[], material: 'visor' | 'light') =>
		shape
			.add(material, plate(shell, edge, 0.02, 0.02), { lies: true })
			.add('rubber', trimOn(shell, edge, 0.03, 0.045));
	cutOut(bent(0.16, 0.66, 0.1, 0.16, 0.1), 'visor');
	cutOut(bent(-0.16, -0.66, 0.24, -0.14, 0.1), 'visor');
	const lip = (side: number): Spot[] => {
		const edge = (lift: number) =>
			Array.from({ length: 14 }, (_, step): Spot => {
				const go = step / 13;
				return [
					side * (0.05 + go * 0.5),
					-0.46 + side * (go * go * 0.26 - 0.06) + lift * 0.065 * (1 - go * 0.75)
				];
			});
		return [...edge(1), ...edge(-1).reverse()];
	};
	cutOut(lip(1), 'light');
	cutOut(lip(-1), 'light');
	shape
		.add('metal', trimOn(shell, line([0.2, 0.5], [0.7, 0.44], 12), 0.045, 0.03, { closed: false }))
		.add(
			'metal',
			trimOn(shell, line([-0.2, 0.56], [-0.7, 0.36], 12), 0.045, 0.03, { closed: false })
		)
		.add(
			'shell',
			plate(shell, outline([-1.0, -0.12], 0.07, 0.12, { square: 2, lean: -0.6 }), 0.03, 0.03),
			{
				lies: true
			}
		)
		.add('trim', plate(shell, outline([0.86, -0.12], 0.13, 0.13, { square: 2 }), 0.014), {
			lies: true
		});
	ears(shape, 0.92, -0.02, 0.85);
}

/** A piggy bank. */
export function piggy(shape: Shape): void {
	const shell = cut(block(1.06, 1.0, 1.06, 2.05), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 88, 60));
	const nose = (grids: Grid[]) => facing([0, -0.18, 0.96], [0, -0.05, 1], grids);
	shape
		.add(
			'trim',
			nose(
				turned(
					[
						[0.44, -0.12],
						[0.4, 0.14],
						[0.4, 0.26],
						[0.36, 0.31],
						[0, 0.31]
					],
					48
				)
			)
		)
		.add('rubber', moved([0.14, -0.19, 1.27], whole(block(0.06, 0.1, 0.03), 18, 12)), {
			both: true
		});
	const eye = outline([0.5, 0.26], 0.17, 0.17, { square: 2 });
	shape
		.add('visor', plate(shell, eye, 0.03, 0.09), { lies: true, both: true })
		.add('rubber', trimOn(shell, eye, 0.028, 0.045), { both: true })
		.add('trim', plate(shell, outline([0.82, -0.3], 0.15, 0.11, { square: 2 }), 0.014), {
			lies: true,
			both: true
		})
		.add(
			'rubber',
			trimOn(
				shell,
				Array.from({ length: 16 }, (_, step): Spot => {
					const go = (step / 15) * 2 - 1;
					return [go * 0.4, -0.62 + go * go * 0.09];
				}),
				0.024,
				0.016,
				{ closed: false }
			)
		);
	const ear = curve(16, (go) => [0.5 + go * 0.36, 0.74 + go * 0.62, 0.24 + go * 0.12]);
	shape.add('shell', blade(ear, 0.32, 0.075, [0.2, -0.3, 1]), { both: true }).add(
		'trim',
		blade(
			ear.slice(1, 14).map(([x, y, z]): Point => [x, y + 0.02, z + 0.06]),
			0.19,
			0.045,
			[0.2, -0.3, 1]
		),
		{ both: true }
	);
	shape
		.add('rubber', moved([0, 0.985, 0], box(0.075, 0.035, 0.4, 3)))
		.add(
			'metal',
			facing(
				[0, 1.16, 0.02],
				[1, 0, 0],
				turned(
					[
						[0, -0.03],
						[0.3, -0.03],
						[0.33, -0.045],
						[0.35, 0],
						[0.33, 0.045],
						[0.3, 0.03],
						[0, 0.03]
					],
					48
				)
			)
		)
		.add('light', facing([0.03, 1.2, 0.02], [1, 0, 0], HUB, 0.5), { both: true });
}

/** A hand of cards, held up over the visor. */
export function cards(shape: Shape): void {
	const shell = cut(block(1, 1, 1.04, 2.3), [0, -1, 0], 0.88);
	shape.add('suit', whole(shell));
	visor(shape, shell, outline([0, 0.02], 0.74, 0.27, { square: 2.8, droop: 0.05 }), 0.06, 0.055);
	mouth(shape, shell, [-0.5, -0.61], 0.22);
	ears(shape, 0.97, -0.02, 0.9);
	const fan = [-2, -1, 0, 1, 2].map((place) => {
		const lean = place * 0.33;
		return (grids: Grid[]): Grid[] =>
			grids.map((grid) =>
				grid.map((row) =>
					row.map(([x, y, z]): Point => {
						const up = y + 1.2;
						return [
							x * Math.cos(lean) + up * Math.sin(lean),
							up * Math.cos(lean) - x * Math.sin(lean),
							z + 0.2 - place * 0.055
						];
					})
				)
			);
	});
	const diamond = (size: number): Grid[] => [
		[
			[0, 1, 2, 3, 4].map(() => [0, 0, 0.034]),
			[
				[0, size * 1.35, 0.034],
				[size, 0, 0.034],
				[0, -size * 1.35, 0.034],
				[-size, 0, 0.034],
				[0, size * 1.35, 0.034]
			]
		]
	];
	for (const put of fan) {
		shape
			.add('shell', put(box(0.32, 0.47, 0.028, 5)))
			.add('trim', put(diamond(0.14)))
			.add('trim', put(moved([-0.2, 0.33, 0], diamond(0.05))))
			.add('trim', put(moved([0.2, -0.33, 0], diamond(0.05))));
	}
	shape.add(
		'rubber',
		trimOn(shell, line([-0.9, 0.86], [0.9, 0.86], 30), 0.07, 0.05, { closed: false })
	);
}

/** A battleship's gun turret. */
export function turret(shape: Shape): void {
	const shell = cut(cut(block(1.06, 1, 1.1, 3), [0, -1, 0], 0.88), [0, 1, 0.12], 0.7);
	shape.add('shell', whole(shell, 88, 60));
	visor(shape, shell, outline([0, -0.04], 0.72, 0.17, { square: 4 }), 0.05, 0.055);
	mouth(shape, shell, [-0.47, -0.58], 0.24);
	ears(shape, 1.03, -0.08, 0.9);
	const house = cut(cut(block(0.84, 0.5, 0.92, 4.5), [0, 0.45, 1], 0.62), [0, 1, 0], 0.4);
	shape
		.add(
			'metal',
			moved(
				[0, 0.72, -0.08],
				turned(
					[
						[0.8, -0.12],
						[0.8, 0.1],
						[0.74, 0.14]
					],
					56
				)
			)
		)
		.add('shell', moved([0, 1.16, -0.12], whole(house, 72, 48)))
		.add(
			'trim',
			moved(
				[0, 1.16, -0.12],
				trimOn(house, line([-2.4, 0.02], [-0.9, 0.02], 24), 0.04, 0.02, { closed: false })
			),
			{ both: true }
		);
	for (const across of [-0.44, 0, 0.44]) {
		const from: Point = [across, 1.18, 0.42];
		const way: Point = [across * 0.12, 0.16, 1];
		shape
			.add('rubber', moved(from, ball(0.19)))
			.add(
				'metal',
				facing(
					from,
					way,
					turned(
						[
							[0.13, 0],
							[0.13, 0.34],
							[0.095, 0.4],
							[0.08, 0.86],
							[0.105, 0.88],
							[0.105, 0.98],
							[0.06, 0.98],
							[0.06, 0.8]
						],
						24
					)
				)
			)
			.add(
				'trim',
				facing(
					from,
					way,
					turned(
						[
							[0.135, 0.2],
							[0.145, 0.21],
							[0.145, 0.29],
							[0.135, 0.3]
						],
						24
					)
				)
			);
	}
}
