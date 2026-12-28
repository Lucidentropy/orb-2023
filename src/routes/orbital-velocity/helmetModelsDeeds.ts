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
import {
	ball,
	blade,
	box,
	curve,
	DISC,
	ears,
	hoop,
	HUB,
	lens,
	mouth,
	RIVET,
	rivets,
	visor
} from './helmetParts';

/* The helmets for having done something often enough. */

/** A crash test dummy, with its marks in quarters. */
export function dummy(shape: Shape): void {
	const shell = cut(
		joined(block(0.92, 1.06, 1.02, 2.1), (way) => block(0.6, 0.9, 1.08, 2.4)(way), 0.16),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell));
	const mark = ([across, up]: Spot, size: number, both: boolean) => {
		const wide = size / Math.cos(up);
		shape.add('trim', plate(shell, outline([across, up], wide, size, { square: 2 }), 0.014), {
			lies: true,
			both
		});
		for (const from of [0, Math.PI]) {
			const arc = Array.from({ length: 14 }, (_, step): Spot => {
				const angle = from + (step / 13) * (Math.PI / 2);
				return [across + Math.cos(angle) * wide * 0.94, up + Math.sin(angle) * size * 0.94];
			});
			shape.add('rubber', plate(shell, [[across, up], ...arc], 0.024), { lies: true, both });
		}
	};
	mark([0, 0.72], 0.24, false);
	mark([1.42, -0.02], 0.3, true);
	mark([0.52, -0.42], 0.13, true);
	const eye = outline([0.34, 0.16], 0.17, 0.17, { square: 2 });
	shape
		.add('visor', plate(shell, eye, 0.02, 0.07), { lies: true, both: true })
		.add('rubber', trimOn(shell, eye, 0.028, 0.04), { both: true })
		.add(
			'rubber',
			trimOn(shell, line([Math.PI / 2, -0.5], [Math.PI / 2, 1.45], 40), 0.014, 0.008, {
				closed: false
			}),
			{ both: true }
		)
		.add(
			'rubber',
			trimOn(shell, line([-0.2, -0.6], [0.2, -0.6], 14), 0.03, 0.014, { closed: false })
		)
		.add('shell', seated(shell, [0, -0.1], whole(block(0.1, 0.09, 0.16, 2.4), 24, 16)));
	// A plaster, from last time.
	const plaster = (from: Spot, to: Spot) =>
		shape.add(
			'trim',
			trimOn(shell, line(from, to, 14), 0.065, 0.024, { closed: false, square: 6 })
		);
	plaster([-0.62, 0.42], [-0.3, 0.6]);
	plaster([-0.54, 0.62], [-0.38, 0.4]);
}

/** A rock, with something shiny still in it. */
export function boulder(shape: Shape): void {
	let shell: Form = block(1.08, 1.1, 1.08, 2.2);
	for (let plane = 0; plane < 34; plane++) {
		const y = 1 - ((plane + 0.5) / 34) * 2;
		const angle = plane * 2.39996;
		const wide = Math.sqrt(1 - y * y);
		const deep = 0.9 + 0.13 * Math.abs(Math.sin(plane * 7.3));
		shell = cut(shell, [Math.cos(angle) * wide, y, Math.sin(angle) * wide], deep, 0.012);
	}
	shell = cut(shell, [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 132, 92));
	const crack = corners(
		[
			[-0.78, 0.22],
			[-0.4, 0.3],
			[-0.16, 0.18],
			[0.2, 0.32],
			[0.72, 0.2],
			[0.6, 0.04],
			[0.24, 0.08],
			[-0.1, -0.06],
			[-0.5, 0.06]
		],
		7
	);
	shape
		.add('rubber', trimOn(shell, crack, 0.05, 0.04))
		.add('visor', plate(shell, crack, 0.016), { lies: true });
	const crystal = (spot: Spot, lean: Point, long: number, wide: number) => {
		const at = on(shell, spot, -0.08);
		shape.add(
			'light',
			facing(
				at,
				lean,
				turned(
					[
						[wide, 0],
						[wide * 1.1, long * 0.7],
						[0, long]
					],
					6
				)
			)
		);
	};
	crystal([-0.5, 0.95], [-0.3, 1, 0.35], 0.72, 0.13);
	crystal([-0.85, 0.8], [-0.75, 0.9, 0.3], 0.52, 0.1);
	crystal([-0.2, 0.8], [0.1, 0.9, 0.7], 0.42, 0.09);
	crystal([-1.3, 1.0], [-0.6, 1, -0.4], 0.44, 0.1);
	crystal([1.05, -0.4], [0.9, -0.1, 0.5], 0.32, 0.08);
	crystal([1.25, -0.28], [1, 0.25, 0.3], 0.24, 0.06);
	const vein: Spot[] = [
		[0.5, 1.2],
		[0.62, 0.86],
		[0.95, 0.66],
		[0.9, 0.36],
		[1.3, 0.1],
		[1.5, -0.3]
	];
	for (let step = 1; step < vein.length; step++)
		shape.add(
			'trim',
			trimOn(shell, line(vein[step - 1], vein[step], 10), 0.045, 0.012, { closed: false })
		);
	mouth(shape, shell, [-0.5, -0.62], 0.2);
}

/** A round stone broken open at the front, with rings of color and crystals around the face. */
export function geode(shape: Shape): void {
	let shell: Form = block(1.12, 1.08, 1.1, 2);
	for (let plane = 0; plane < 60; plane++) {
		const y = 1 - ((plane + 0.5) / 60) * 2;
		const angle = plane * 2.39996;
		const wide = Math.sqrt(1 - y * y);
		const deep = 1 + 0.06 * Math.abs(Math.sin(plane * 5.1));
		shell = cut(shell, [Math.cos(angle) * wide, y, Math.sin(angle) * wide], deep, 0.02);
	}
	shell = cut(shell, [0, 0.12, 1], 0.86, 0.02);
	shell = cut(shell, [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 132, 92));
	const ring = (size: number): Spot[] =>
		outline([0, 0.1], 0.66 * size, 0.5 * size, { square: 2.2 });
	shape
		.add('trim', trimOn(shell, ring(1), 0.05, 0.03))
		.add('metal', trimOn(shell, ring(0.88), 0.03, 0.022))
		.add('trim', trimOn(shell, ring(0.78), 0.03, 0.03))
		.add('visor', plate(shell, ring(0.7), 0.016, 0.03), { lies: true });
	const spots = ring(0.72);
	for (let step = 0; step < spots.length; step += 4) {
		const long = 0.16 + 0.12 * Math.abs(Math.sin(step * 3.7));
		const wide = 0.05 + 0.02 * Math.abs(Math.cos(step * 2.3));
		const [across, up] = spots[step];
		shape.add(
			'light',
			facing(
				on(shell, spots[step], -0.03),
				[-across * 0.7, (0.1 - up) * 0.7, 1],
				turned(
					[
						[wide, 0],
						[wide * 1.1, long * 0.65],
						[0, long]
					],
					6
				)
			)
		);
	}
	mouth(shape, shell, [-0.62, -0.74], 0.18);
}

/** A mailbox with the flag up. */
export function mailbox(shape: Shape): void {
	const [wide, deep, low] = [0.88, 1.12, 0.8];
	/** Round on top, square below, and flat at both ends. */
	const tunnel =
		(size: number, long: number): Form =>
		([x, y, z]) => {
			const across =
				y > 0 ? Math.hypot(x, y) / size : Math.max(Math.abs(x) / size, -y / (low * (size / wide)));
			return 1 / Math.max(across, Math.abs(z) / long, 1e-4);
		};
	const lifted = (grids: Grid[]) => moved([0, 0.1, 0], grids);
	shape.add('shell', lifted(whole(tunnel(wide, deep), 180, 120)));
	const loop = (size: number): Point[] => [
		...curve(36, (go): Point => [Math.cos(go * Math.PI) * size, Math.sin(go * Math.PI) * size, 0]),
		...curve(8, (go): Point => [-size, -go * low * (size / wide), 0]).slice(1),
		...curve(12, (go): Point => [-size + go * size * 2, -low * (size / wide), 0]).slice(1),
		...curve(8, (go): Point => [size, (go - 1) * low * (size / wide), 0]).slice(1, -1)
	];
	for (const [size, z] of [
		[wide + 0.01, deep - 0.03],
		[wide + 0.01, -deep + 0.05]
	])
		shape.add('trim', lifted(moved([0, 0, z], bar(loop(size), 0.05, { closed: true, square: 4 }))));
	shape
		.add('rubber', moved([0, 0.36, deep], box(0.58, 0.15, 0.04, 8)))
		.add('visor', moved([0, 0.36, deep + 0.02], box(0.52, 0.1, 0.045, 8)))
		.add('trim', facing([0, 0.78, deep], [0, 0, 1], HUB, 0.7))
		.add('rubber', moved([0, -0.16, deep], box(0.5, 0.06, 0.03, 8)));
	// A letter on its way in, or out.
	const letter = (x: number, y: number, z: number): Point => [x, y - (z - deep) * 0.35, z];
	const sheet: Grid = [0, 1].map((row) =>
		[-0.38, 0.38].map((x) => letter(x, -0.16, deep + row * 0.5))
	);
	const under: Grid = sheet.map((row) => row.map(([x, y, z]): Point => [x, y - 0.03, z]));
	shape
		.add('shell', [sheet, [...under].reverse(), [sheet[1], under[1]]], { lies: true })
		.add(
			'trim',
			bar(
				[
					letter(-0.38, -0.14, deep + 0.5),
					letter(0, -0.14, deep + 0.22),
					letter(0.38, -0.14, deep + 0.5)
				],
				0.012
			)
		)
		.add('light', moved(letter(0, -0.135, deep + 0.24), whole(block(0.06, 0.025, 0.06), 16, 10)));
	// The flag.
	shape
		.add('metal', facing([0.9, 0.12, 0.35], [1, 0, 0], HUB, 0.9))
		.add(
			'trim',
			bar(
				[
					[1.02, 0.12, 0.35],
					[1.02, 1.42, 0.35]
				],
				() => [0.055, 0.03],
				{ square: 6 }
			)
		)
		.add('trim', moved([1.02, 1.22, 0.1], box(0.03, 0.2, 0.29, 10)))
		.add('metal', facing([-0.9, 0.05, 0], [-1, 0, 0], DISC, 0.85));
	for (const z of [-0.6, 0, 0.6])
		shape.add('metal', facing([0.88, -0.45, z], [1, 0, 0], RIVET, 1.2), { both: true });
	shape.add(
		'trim',
		turned(
			[
				[0.66, -1.0],
				[0.82, -1.0],
				[0.84, -0.9],
				[0.78, -0.72],
				[0.66, -0.7]
			],
			56
		)
	);
}

/** A horseshoe magnet over the top, with what it picked up along the way. */
export function magnet(shape: Shape): void {
	const shell = cut(block(0.86, 0.96, 0.98, 2.1), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell));
	visor(shape, shell, outline([0, 0.08], 0.74, 0.27, { square: 2.6 }), 0.07, 0.06);
	mouth(shape, shell, [-0.5, -0.62], 0.22);
	const arch = [
		...curve(8, (go): Point => [-1.14, -0.12 + go * 0.42, 0]),
		...curve(
			44,
			(go): Point => [-Math.cos(go * Math.PI) * 1.14, 0.32 + Math.sin(go * Math.PI) * 1.12, 0]
		),
		...curve(8, (go): Point => [1.14, 0.3 - go * 0.42, 0])
	];
	shape
		.add(
			'trim',
			bar(arch, () => [0.27, 0.17], {
				square: 7,
				out: arch.map(([x, y]): Point => [x, Math.max(0, y - 0.3), 0])
			})
		)
		.add('shell', moved([1.14, -0.3, 0], box(0.18, 0.2, 0.28, 9)), { both: true })
		.add('metal', facing([0.9, 0.1, 0], [1, 0, 0], DISC, 0.9), { both: true });
	const stuck: [Point, Point, number][] = [
		[[1.36, -0.3, 0.12], [1, 0.4, 0.2], 1.3],
		[[1.2, -0.42, 0.3], [0.2, 0.1, 1], 1.1],
		[[-1.34, -0.24, 0.1], [-1, -0.3, 0.3], 1.2],
		[[-1.08, -0.3, 0.3], [0.1, 0.5, 1], 1.4],
		[[1.1, -0.18, 0.31], [-0.4, 0.4, 1], 0.9]
	];
	const nut = turned(
		[
			[0.05, -0.04],
			[0.1, -0.04],
			[0.1, 0.05],
			[0.05, 0.05]
		],
		6
	);
	const bolt = turned(
		[
			[0, -0.03],
			[0.09, -0.03],
			[0.09, 0.04],
			[0.04, 0.05],
			[0.04, 0.24],
			[0, 0.25]
		],
		6
	);
	for (const [index, [at, way, size]] of stuck.entries())
		shape.add('metal', facing(at, way, index % 2 ? nut : bolt, size));
	// A spoon.
	shape
		.add(
			'metal',
			bar(
				[
					[-1.3, -0.44, 0.24],
					[-1.52, -0.02, 0.3],
					[-1.6, 0.26, 0.32]
				],
				0.024
			)
		)
		.add('metal', moved([-1.65, 0.4, 0.33], whole(block(0.09, 0.15, 0.04), 20, 14)));
	for (const angle of [0.9, 1.35, 1.8, 2.25])
		shape.add(
			'metal',
			facing(
				[-Math.cos(angle) * 1.31, 0.32 + Math.sin(angle) * 1.29, 0],
				[-Math.cos(angle), Math.sin(angle), 0],
				RIVET,
				1.6
			)
		);
}

/** Horns and fur, for someone ports pay to stay away. */
export function warlord(shape: Shape): void {
	const shell = cut(
		joined(block(0.94, 0.98, 1.0, 2.1), (way) => block(0.62, 0.9, 1.05, 2.6)(way), 0.12),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell));
	const cap = block(1.02, 1.14, 1.08, 2.1);
	const dome: Grid[] = [
		curve(16, (go) => [0, 0.32 + go * 1.25, 0]).map(([, up]) =>
			curve(65, (go) => on(cap, [go * Math.PI * 2, up]))
		)
	];
	shape
		.add('trim', dome, { lies: true })
		.add(
			'metal',
			trimOn(cap, line([-Math.PI, 0.34], [Math.PI, 0.34], 80).slice(0, -1), 0.11, 0.05, {
				square: 5
			})
		)
		.add(
			'metal',
			trimOn(cap, line([0, 0.36], [0, 1.5], 26), 0.075, 0.04, { closed: false, square: 5 })
		)
		.add(
			'metal',
			trimOn(cap, line([Math.PI / 2, 0.36], [Math.PI / 2, 1.5], 26), 0.075, 0.04, {
				closed: false,
				square: 5
			}),
			{ both: true }
		);
	rivets(
		shape,
		() => 1.13,
		Array.from({ length: 14 }, (_, step): Spot => [((step + 0.5) / 14) * Math.PI * 2, 0.33]),
		1.4
	);
	const eye = outline([0.36, 0.06], 0.27, 0.15, { square: 2.3, droop: -0.2 });
	shape
		.add('visor', plate(shell, eye, 0.03, 0.05), { lies: true, both: true })
		.add('rubber', trimOn(shell, eye, 0.035, 0.05), { both: true })
		.add(
			'metal',
			bar(
				curve(12, (go) => [0, 0.36 - go * 0.62, 1.12 - go * 0.02]),
				(go) => [0.07 + 0.045 * go, 0.05],
				{ square: 5, out: curve(12, () => [0, 0, 1]) }
			)
		);
	const horn = curve(34, (go) => [
		0.88 + Math.sin(go * 2.2) * 0.72,
		0.52 + go * go * 1.16,
		0.02 + go * 0.2
	]);
	shape.add(
		'shell',
		bar(horn, (go) => [0.235 * (1 - go) ** 0.8 + 0.012, 0.235 * (1 - go) ** 0.8 + 0.012]),
		{ both: true }
	);
	for (const at of [2, 5, 8])
		shape.add('metal', bar(horn.slice(at, at + 2), 0.25 * (1 - at / 33) ** 0.8 + 0.018), {
			both: true
		});
	// Two plaits, braided.
	for (let knot = 0; knot < 6; knot++)
		shape.add(
			'trim',
			moved(
				[0.46 + knot * 0.012, -0.5 - knot * 0.135, 0.92 + knot * 0.045],
				whole(block(0.115 - knot * 0.006, 0.095, 0.1), 18, 12)
			),
			{ both: true }
		);
	shape.add('metal', moved([0.53, -1.3, 1.18], ball(0.065)), { both: true });
	for (let tuft = 0; tuft < 26; tuft++) {
		const angle = (tuft / 26) * Math.PI * 2;
		const out: Point = [Math.sin(angle), 0, Math.cos(angle)];
		shape.add(
			'suit',
			blade(
				curve(8, (go) => [
					out[0] * (0.8 + go * 0.36),
					-0.78 - go * (0.2 + 0.07 * (tuft % 3)),
					out[2] * (0.8 + go * 0.36)
				]),
				0.16,
				0.09,
				out
			)
		);
	}
}

/** An owl, awake. */
export function owl(shape: Shape): void {
	const shell = cut(
		joined(block(1.0, 1.04, 0.98, 2.1), (way) => block(0.9, 0.66, 1.0, 2.8)(way), 0.12),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell));
	const at: Point = [0.4, 0.1, 0.82];
	const way: Point = [0.26, 0.02, 1];
	const put = (grids: Grid[], lift = 0) =>
		facing([at[0] + way[0] * lift, at[1], at[2] + lift], way, grids);
	shape
		.add(
			'trim',
			put(
				turned(
					[
						[0.42, -0.1],
						[0.42, 0.1],
						[0.37, 0.16],
						[0.3, 0.12]
					],
					48
				)
			),
			{ both: true }
		)
		.add(
			'rubber',
			put(
				turned(
					[
						[0.31, 0.06],
						[0.31, 0.15],
						[0.27, 0.18],
						[0.25, 0.14]
					],
					48
				)
			),
			{ both: true }
		)
		.add('visor', put(lens(0.27, 0.5), 0.12), { both: true })
		.add('rubber', put(lens(0.105, 0.5), 0.235), { both: true });
	for (let feather = 0; feather < 12; feather++) {
		const angle = (feather / 12) * Math.PI * 2;
		const [x, y] = [Math.cos(angle), Math.sin(angle)];
		const from = (out: number): Point => [
			at[0] + x * out,
			at[1] + y * out,
			at[2] + 0.13 - x * out * 0.26 - (out - 0.3) * 0.3
		];
		shape.add('shell', blade([from(0.38), from(0.45), from(0.53)], 0.09, 0.03, way), {
			both: true
		});
	}
	shape.add(
		'trim',
		facing(
			[0, -0.02, 0.98],
			[0, -0.75, 0.8],
			turned(
				[
					[0.13, -0.05],
					[0.12, 0.08],
					[0.06, 0.24],
					[0, 0.32]
				],
				20
			)
		)
	);
	// Tufts that say it's cross, though it isn't.
	for (const [lift, long] of [
		[0, 1],
		[0.1, 0.72]
	])
		shape.add(
			lift ? 'trim' : 'shell',
			blade(
				curve(18, (go) => [
					0.2 + lift + go * 0.78 * long,
					0.6 + Math.sin(go * 1.5) * 0.86 * long - lift,
					0.78 - lift - go * 0.62
				]),
				0.2,
				0.07,
				[-0.2, 0.3, 1]
			),
			{ both: true }
		);
	for (let row = 0; row < 3; row++)
		for (let one = -2 + (row % 2) * 0.5; one <= 2; one++)
			shape.add(
				'trim',
				plate(
					shell,
					outline([one * 0.23, -0.46 - row * 0.15], 0.085, 0.05, { square: 2, droop: -0.4 }).filter(
						(_, at) => at % 6 === 0
					),
					0.016
				),
				{ lies: true }
			);
	for (let row = 0; row < 4; row++)
		for (let one = 0; one < 6; one++)
			shape.add(
				'trim',
				plate(
					shell,
					outline([1.7 + (one + (row % 2) * 0.5) * 0.52, 0.55 - row * 0.3], 0.16, 0.09, {
						square: 2
					}).filter((_, at) => at % 6 === 0),
					0.014
				),
				{ lies: true }
			);
}

/** A birdcage. Someone has to be in it. */
export function birdcage(shape: Shape): void {
	const shell = cut(block(0.68, 0.76, 0.7, 2.1), [0, -1, 0], 0.7);
	shape.add('shell', moved([0, -0.12, 0], whole(shell, 56, 40)));
	const glass = outline([0, 0.12], 0.86, 0.36, { square: 2.6 });
	shape
		.add('visor', moved([0, -0.12, 0], plate(shell, glass, 0.02, 0.05)), { lies: true })
		.add('rubber', moved([0, -0.12, 0], trimOn(shell, glass, 0.035, 0.05)));
	const [radius, spring] = [1.02, 0.42];
	for (let one = 0; one < 16; one++) {
		const angle = ((one + 0.5) / 16) * Math.PI * 2;
		const path = [
			...curve(
				6,
				(go): Point => [
					Math.sin(angle) * radius,
					-0.86 + go * (spring + 0.86),
					Math.cos(angle) * radius
				]
			),
			...curve(18, (go): Point => {
				const up = (go * Math.PI) / 2;
				return [
					Math.sin(angle) * radius * Math.cos(up),
					spring + Math.sin(up) * 0.94,
					Math.cos(angle) * radius * Math.cos(up)
				];
			}).slice(1)
		];
		shape.add('trim', bar(path, 0.03));
	}
	for (const [y, thick] of [
		[-0.84, 0.075],
		[-0.2, 0.034],
		[spring, 0.05]
	])
		shape.add(
			'trim',
			moved(
				[0, y, 0],
				turned(
					[
						[radius - thick, 0],
						[radius, thick],
						[radius + thick, 0],
						[radius, -thick],
						[radius - thick, 0]
					],
					72
				)
			)
		);
	shape
		.add(
			'trim',
			turned(
				[
					[0.62, -1.0],
					[1.0, -0.98],
					[1.02, -0.86],
					[0.6, -0.82]
				],
				56
			)
		)
		.add('trim', moved([0, 1.36, 0], HUB))
		.add(
			'metal',
			bar(
				Array.from(
					{ length: 24 },
					(_, step): Point => [
						Math.sin((step / 24) * Math.PI * 2) * 0.13,
						1.6 + Math.cos((step / 24) * Math.PI * 2) * 0.13,
						0
					]
				),
				0.028,
				{ closed: true }
			)
		);
	// The lock, and a door that it holds.
	const door = [-0.42, 0.42].map(
		(angle): Point => [Math.sin(angle) * 1.05, 0, Math.cos(angle) * 1.05]
	);
	for (const [x, , z] of door)
		shape.add(
			'metal',
			bar(
				[
					[x, -0.78, z],
					[x, 0.4, z]
				],
				0.034
			)
		);
	shape
		.add('light', moved([0.42, -0.36, 1.1], box(0.15, 0.13, 0.06, 5)))
		.add(
			'metal',
			bar(
				curve(16, (go) => [
					0.42 + Math.cos(go * Math.PI) * 0.09,
					-0.26 + Math.sin(go * Math.PI) * 0.15,
					1.1
				]),
				0.026
			)
		)
		.add(
			'rubber',
			facing(
				[0.42, -0.36, 1.15],
				[0, 0, 1],
				turned(
					[
						[0.035, 0],
						[0.035, 0.02],
						[0, 0.02]
					],
					14
				)
			)
		);
}

/** A light bulb with sunglasses, for its own good. */
export function bulb(shape: Shape): void {
	const glass: Form = ([x, y, z]) =>
		joined(
			block(1.02, 1.02, 1.02),
			(way) => (way[1] < 0 ? block(0.62, 1.32, 0.62, 2.6)(way) : 0),
			0.4
		)([x, y, z]);
	const globe = cut(glass, [0, -1, 0], 1.02);
	const lifted = (grids: Grid[]) => moved([0, 0.42, 0], grids);
	shape.add('light', lifted(whole(globe, 80, 56)));
	const thread: [number, number][] = [[0.6, -1.0]];
	for (let turn = 0; turn < 4; turn++)
		thread.push(
			[0.76, -0.98 + turn * 0.12],
			[0.76, -0.93 + turn * 0.12],
			[0.7, -0.89 + turn * 0.12]
		);
	thread.push([0.72, -0.46], [0.6, -0.42]);
	shape.add('trim', turned(thread, 56)).add(
		'shell',
		turned(
			[
				[0.62, -1.06],
				[0.94, -1.06],
				[0.96, -0.98],
				[0.74, -0.96]
			],
			56
		)
	);
	const pane = corners(
		[
			[0.08, 0.14],
			[0.72, 0.16],
			[0.7, -0.08],
			[0.52, -0.24],
			[0.24, -0.22],
			[0.1, -0.06]
		],
		9
	);
	shape
		.add('visor', lifted(plate(globe, pane, 0.05)), { lies: true, both: true })
		.add('rubber', lifted(trimOn(globe, pane, 0.045, 0.075)), { both: true })
		.add(
			'rubber',
			lifted(trimOn(globe, line([-0.12, 0.1], [0.12, 0.1], 8), 0.045, 0.07, { closed: false }))
		)
		.add(
			'rubber',
			lifted(trimOn(globe, line([0.7, 0.13], [1.75, 0.16], 24), 0.045, 0.05, { closed: false })),
			{ both: true }
		);
}

/** A tin, already opened. */
export function can(shape: Shape): void {
	const side: [number, number][] = [
		[0.72, -1.0],
		[0.96, -1.0],
		[0.99, -0.95],
		[0.96, -0.9]
	];
	for (const y of [-0.8, -0.7]) side.push([0.92, y - 0.03], [0.95, y], [0.92, y + 0.03]);
	side.push([0.92, 0.68]);
	for (const y of [0.76, 0.86]) side.push([0.92, y - 0.03], [0.95, y], [0.92, y + 0.03]);
	side.push([0.94, 0.95], [0.98, 0.98], [0.98, 1.03], [0.94, 1.05], [0.9, 1.03], [0.9, 0.8]);
	const around = (y: number, reach: number, wide: number, high: number, lift = 0): Grid[] => {
		const path = curve(48, (go): Point => {
			const angle = (go * 2 - 1) * reach;
			return [Math.sin(angle) * (0.94 + lift), y, Math.cos(angle) * (0.94 + lift)];
		});
		return bar(path, () => [wide, high], {
			square: 6,
			out: path.map(([x, , z]): Point => [x, 0, z])
		});
	};
	shape
		.add('shell', turned(side, 80))
		.add(
			'trim',
			turned(
				[
					[0.92, -0.6],
					[0.945, -0.59],
					[0.945, 0.61],
					[0.92, 0.62]
				],
				80
			)
		)
		.add('shell', around(-0.36, 0.62, 0.12, 0.02, 0.01))
		.add('rubber', around(0.24, 0.86, 0.2, 0.035))
		.add('visor', around(0.24, 0.8, 0.15, 0.055))
		.add(
			'rubber',
			turned(
				[
					[0.9, 0.86],
					[0.4, 0.88],
					[0, 0.88]
				],
				48
			)
		);
	for (const x of [-0.3, 0, 0.3])
		shape.add(
			'trim',
			facing(
				[Math.sin(x) * 0.965, -0.36, Math.cos(x) * 0.965],
				[Math.sin(x), 0, Math.cos(x)],
				turned(
					[
						[0.075, 0],
						[0.075, 0.02],
						[0, 0.025]
					],
					20
				)
			)
		);
	// The lid, bent back, teeth and all.
	const lid = (grids: Grid[]) => facing([0, 1.2, -1.12], [0, 0.75, 1], grids, 0.86);
	shape
		.add(
			'shell',
			lid(
				turned(
					[
						[0, -0.03],
						[0.82, -0.03],
						[0.86, 0],
						[0.82, 0.03],
						[0.74, 0.03],
						[0.7, 0.0],
						[0.6, 0.0],
						[0.56, 0.03],
						[0, 0.03]
					],
					64
				)
			)
		)
		.add(
			'metal',
			bar(
				[
					[0, 1.0, -0.9],
					[0, 1.08, -0.96]
				],
				() => [0.16, 0.03]
			)
		)
		.add(
			'metal',
			lid(
				moved(
					[0, 0.06, 0.1],
					turned(
						[
							[0.12, 0],
							[0.16, 0.02],
							[0.2, 0],
							[0.16, -0.02],
							[0.12, 0]
						],
						32
					)
				)
			)
		);
	for (let tooth = 0; tooth < 22; tooth++) {
		const angle = (tooth / 22) * Math.PI * 2;
		if (Math.cos(angle) < -0.93) continue;
		shape.add(
			'shell',
			facing(
				[Math.sin(angle) * 0.92, 1.02, Math.cos(angle) * 0.92],
				[Math.sin(angle) * 0.3, 1, Math.cos(angle) * 0.3],
				turned(
					[
						[0.07, 0],
						[0, 0.11]
					],
					8
				)
			)
		);
	}
	ears(shape, 0.94, 0.0, 0.9);
}

/** A traffic cone, lifted from somewhere. */
export function cone(shape: Shape): void {
	const out = (y: number) => 1.02 - (y + 0.7) * 0.36;
	const band = (from: number, to: number, lift: number): Grid[] =>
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
					[out(-0.74), -0.74],
					[out(1.5), 1.5],
					[0.2, 1.58],
					[0.13, 1.58],
					[0.12, 1.4],
					[0, 1.4]
				],
				72
			)
		)
		.add('trim', band(0.52, 0.92, 0.014))
		.add('trim', band(-0.52, -0.22, 0.014))
		.add('shell', moved([0, -0.84, 0], box(1.2, 0.1, 1.2, 9)))
		.add('rubber', moved([0, -0.96, 0], box(1.12, 0.05, 1.12, 9)));
	const strip = (y: number, reach: number, wide: number, high: number): Grid[] => {
		const path = curve(40, (go): Point => {
			const angle = (go * 2 - 1) * reach;
			return [Math.sin(angle) * out(y), y, Math.cos(angle) * out(y)];
		});
		return bar(path, () => [wide, high], {
			square: 4,
			out: path.map(([x, , z]): Point => [x, 0.36, z])
		});
	};
	shape.add('rubber', strip(0.14, 0.92, 0.22, 0.045)).add('visor', strip(0.14, 0.84, 0.165, 0.075));
	// Its lamp, still blinking.
	shape
		.add('trim', facing([0, 1.22, 0.3], [0, 0.3, 1], DISC, 0.7))
		.add('light', facing([0, 1.235, 0.36], [0, 0.3, 1], lens(0.15, 0.7)));
	ears(shape, out(-0.05), -0.05, 0.75);
	// Scuffs, from a wheel or two.
	for (const [angle, y] of [
		[0.7, -0.64],
		[-0.55, 1.12],
		[-1.0, -0.1]
	])
		shape.add(
			'rubber',
			bar(
				curve(6, (go) => {
					const [at, up] = [angle + go * 0.22, y + go * 0.07];
					return [Math.sin(at) * (out(up) + 0.004), up, Math.cos(at) * (out(up) + 0.004)];
				}),
				0.013
			)
		);
}

/** A shark, mid sentence. */
export function shark(shape: Shape): void {
	const head = block(0.9, 0.96, 1.0, 2.1);
	const snout: Form = ([x, y, z]) => {
		const [c, s] = [Math.cos(-0.3), Math.sin(-0.3)];
		const ahead = z * c - y * s;
		return ahead > 0 ? block(0.66, 0.42, 1.68, 2.2)([x, y * c + z * s, ahead]) : 0;
	};
	const shell = cut(joined(head, snout, 0.34), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 128, 88));
	const jaws = corners(
		[
			[-0.66, -0.16],
			[-0.3, -0.08],
			[0.3, -0.08],
			[0.66, -0.16],
			[0.6, -0.42],
			[0.28, -0.6],
			[-0.28, -0.6],
			[-0.6, -0.42]
		],
		8
	);
	shape
		.add('rubber', plate(shell, jaws, 0.012), { lies: true })
		.add('trim', trimOn(shell, jaws, 0.045, 0.05));
	const tooth = turned(
		[
			[0.062, -0.03],
			[0.05, 0.05],
			[0, 0.19]
		],
		10
	);
	for (let one = 0; one < 9; one++) {
		const across = (one - 4) * 0.135;
		const bend = across * across;
		const top = on(shell, [across, -0.13 - bend * 0.2], 0.03);
		shape.add('shell', facing(top, [0, -1, 0.12], tooth));
		if (one === 0 || one === 8) continue;
		const low = on(shell, [across, -0.56 + bend * 0.5], 0.03);
		shape.add('shell', facing(low, [0, 1, 0.25], tooth, 0.8));
	}
	const eye = outline([0.82, 0.3], 0.15, 0.13, { square: 2 });
	shape
		.add('visor', plate(shell, eye, 0.02, 0.07), { lies: true, both: true })
		.add('rubber', trimOn(shell, eye, 0.032, 0.05), { both: true });
	for (const across of [1.3, 1.46, 1.62])
		shape.add(
			'rubber',
			trimOn(shell, line([across, -0.34], [across + 0.1, 0.18], 14), 0.028, 0.014, {
				closed: false
			}),
			{ both: true }
		);
	const nostril = on(shell, [0.16, 0.12], 0);
	shape.add('rubber', moved(nostril, ball(0.035)), { both: true });
	const fin = curve(20, (go) => [0, 0.72 + go * 0.98, 0.06 - go * go * 0.62]);
	shape.add(
		'shell',
		bar(fin, (go) => [0.46 * (1 - go) ** 0.62 + 0.01, 0.085 * (1 - go) + 0.016], {
			square: 2.2,
			out: fin.map(() => [1, 0, 0])
		})
	);
	for (const [spot, size] of [
		[[-0.5, 0.62], 0.16],
		[[-0.6, 0.5], 0.13]
	] as [Spot, number][])
		shape.add(
			'trim',
			trimOn(shell, line(spot, [spot[0] + size * 2, spot[1] + size * 0.5], 8), 0.014, 0.01, {
				closed: false
			})
		);
}

/** A rubber duck. */
export function duck(shape: Shape): void {
	const shell = cut(
		joined(
			block(1.0, 1.04, 1.0, 2),
			([x, y, z]) => (z > -0.1 ? block(0.86, 0.6, 1.03, 2.1)([x, y + 0.25 * z, z]) : 0),
			0.24
		),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell));
	const bill = (y: number, long: number, wide: number, thick: number, rise: number): Grid[] => {
		const path = curve(24, (go) => [0, y + rise * go * go, 0.72 + go * long]);
		return bar(
			path,
			(go) => {
				const round = Math.sqrt(Math.max(0, 1 - Math.max(0, (go - 0.6) / 0.4) ** 2));
				return [
					wide * (0.8 + 0.2 * Math.sin(go * 3)) * round + 0.004,
					thick * (1 - go * 0.45) * Math.sqrt(round) + 0.004
				];
			},
			{ square: 2.4, out: path.map(() => [0, 1, 0]) }
		);
	};
	shape
		.add('trim', bill(-0.12, 0.92, 0.46, 0.17, 0.16))
		.add('trim', bill(-0.33, 0.74, 0.38, 0.1, -0.02))
		.add('rubber', bill(-0.235, 0.7, 0.36, 0.05, 0.05));
	const eye: Point = [0.42, 0.34, 0.78];
	const way: Point = [0.4, 0.28, 0.85];
	shape
		.add('rubber', facing(eye, way, hoop(0.2, 0.035, 0.05)), { both: true })
		.add('visor', facing(eye, way, moved([0, 0.05, 0], lens(0.195, 0.6))), { both: true })
		.add('rubber', facing([-0.13, -0.02, 1.38], [-0.2, 1, 0.1], lens(0.03, 0.4)), { both: true });
	for (const [from, reach, high] of [
		[0, -0.3, 0.42],
		[0.07, -0.42, 0.28],
		[-0.07, -0.16, 0.3]
	])
		shape.add(
			'shell',
			blade(
				curve(14, (go) => [
					from + from * go * 2,
					0.96 + Math.sin(go * 1.8) * high,
					0.05 + go * reach
				]),
				0.13,
				0.07,
				[0, 0.4, 1]
			)
		);
	ears(shape, 0.98, -0.02, 0.85);
	// The seam every one of them has.
	shape.add(
		'trim',
		trimOn(shell, line([Math.PI, -0.6], [Math.PI, 1.3], 40), 0.02, 0.012, { closed: false })
	);
}
