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
	type Point,
	type Shape,
	type Spot
} from './helmetForms';
import {
	ball,
	box,
	curve,
	DISC,
	ears,
	filter,
	HUB,
	lens,
	mouth,
	rivets,
	visor
} from './helmetParts';

/* The helmets made for a line of work, and a cat. */

/** A fighter pilot's: one big visor under its cover, and a mask with a hose. */
export function fighter(shape: Shape): void {
	const shell = cut(block(0.95, 1.06, 1.06, 2.1), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell));
	const glass = corners(
		[
			[-1.12, 0.34],
			[1.12, 0.34],
			[1.0, -0.14],
			[0.46, -0.24],
			[0.2, -0.02],
			[-0.2, -0.02],
			[-0.46, -0.24],
			[-1.0, -0.14]
		],
		10
	);
	visor(shape, shell, glass, 0.06, 0.05);
	const cover = corners(
		[
			[-1.16, 0.44],
			[1.16, 0.44],
			[0.98, 0.92],
			[-0.98, 0.92]
		],
		12
	);
	shape
		.add('trim', plate(shell, cover, 0.07, 0.02), { lies: true })
		.add('shell', trimOn(shell, line([0, 0.46], [0, 1.5], 26), 0.06, 0.1, { closed: false }))
		.add('metal', seated(shell, [0, 0.62], moved([0, 0.09, 0], HUB), 0.55))
		.add(
			'trim',
			trimOn(shell, line([Math.PI, 1.3], [Math.PI, -0.4], 30), 0.16, 0.014, { closed: false })
		);
	const mask = joined(
		block(0.42, 0.36, 0.42, 2.4),
		([x, y, z]) => (z > 0 ? block(0.24, 0.24, 0.56, 3)([x, y, z]) : 0),
		0.08
	);
	shape
		.add('rubber', moved([0, -0.46, 0.76], whole(mask, 56, 40)))
		.add('metal', facing([0, -0.46, 1.28], [0, -0.1, 1], DISC, 0.6))
		.add('light', moved([0, -0.46, 1.33], ball(0.05)));
	const hose = curve(
		34,
		(go): Point => [0.1 + go * 0.5, -0.66 - Math.sin(go * 2.4) * 0.34, 1.12 - go * 0.24]
	);
	shape.add(
		'rubber',
		bar(hose, (go) => {
			const ridge = 0.085 + 0.018 * Math.sin(go * 80);
			return [ridge, ridge];
		})
	);
	shape.add(
		'rubber',
		trimOn(shell, line([0.42, -0.4], [1.45, -0.16], 16), 0.05, 0.03, { closed: false }),
		{ both: true }
	);
	ears(shape, 0.93, -0.06, 1.05);
}

/** A boarding party's: heavy plates, a slit and a lamp. */
export function trooper(shape: Shape): void {
	const shell = cut(
		joined(
			block(0.98, 1.02, 1.02, 3),
			([x, y, z]) => (z > 0 ? block(0.62, 0.7, 1.2, 3.4)([x, y + 0.2 * z, z]) : 0),
			0.08
		),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell, 96, 64));
	const slit = corners(
		[
			[-0.86, 0.24],
			[0.86, 0.24],
			[0.8, 0.0],
			[0.16, 0.02],
			[0.1, -0.34],
			[-0.1, -0.34],
			[-0.16, 0.02],
			[-0.8, 0.0]
		],
		9
	);
	visor(shape, shell, slit, 0.02, 0.06);
	const brow = corners(
		[
			[-1.3, 0.36],
			[1.3, 0.36],
			[1.2, 0.62],
			[0.3, 0.72],
			[-0.3, 0.72],
			[-1.2, 0.62]
		],
		10
	);
	const cheek = corners(
		[
			[0.32, -0.12],
			[1.1, -0.1],
			[1.2, -0.52],
			[0.36, -0.58]
		],
		10
	);
	shape
		.add('trim', plate(shell, brow, 0.1), { lies: true })
		.add('trim', plate(shell, cheek, 0.07), { lies: true, both: true })
		.add(
			'suit',
			trimOn(
				shell,
				line([0, 0.8], [Math.PI, 0.5], 2)
					.slice(0, 1)
					.concat(line([0, 0.82], [0, 1.52], 24)),
				0.17,
				0.09,
				{ closed: false, square: 5 }
			)
		);
	for (const up of [-0.26, -0.36, -0.46])
		shape.add(
			'rubber',
			trimOn(shell, line([0.56, up], [0.92, up], 10), 0.022, 0.085, { closed: false }),
			{ both: true }
		);
	const bolts: Spot[] = [
		[1.14, 0.48],
		[-1.14, 0.48],
		[0.62, 0.58],
		[-0.62, 0.58]
	];
	rivets(shape, (way) => shell(way) + 0.1, bolts, 1.5);
	// A lamp on one side and an aerial on the other.
	shape
		.add('metal', moved([1.05, 0.62, 0.36], box(0.12, 0.13, 0.26, 5)))
		.add('light', facing([1.05, 0.62, 0.62], [0, 0, 1], lens(0.1, 0.6)))
		.add('rubber', moved([-1.03, 0.3, -0.2], box(0.1, 0.24, 0.16, 6)))
		.add(
			'metal',
			bar(
				[
					[-1.05, 0.5, -0.24],
					[-1.12, 1.5, -0.36]
				],
				0.022
			)
		);
	ears(shape, 0.96, -0.08, 1.1);
}

/** For long hauls: marker lights along the roof, a sunshade, a grille and two stacks. */
export function trucker(shape: Shape): void {
	const shell = cut(block(0.98, 1.0, 0.98, 3.2), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 96, 64));
	const split = (side: number) =>
		corners(
			[
				[side * 0.05, 0.4],
				[side * 0.84, 0.4],
				[side * 0.88, 0.02],
				[side * 0.05, -0.02]
			],
			10
		);
	for (const side of [1, -1]) visor(shape, shell, split(side), 0.03, 0.045);
	const shade = curve(41, (go): Point => {
		const angle = (go * 2 - 1) * 0.86;
		return [Math.sin(angle) * 1.24, 0.5 - 0.05 * Math.abs(go * 2 - 1), Math.cos(angle) * 1.2];
	});
	shape.add(
		'trim',
		bar(shade, () => [0.19, 0.035], { square: 5, out: shade.map(() => [0, 1, 0.45]) })
	);
	for (const across of [-0.56, -0.28, 0, 0.28, 0.56])
		shape
			.add('rubber', moved([across, 1.0, 0.42], box(0.095, 0.05, 0.12, 4)))
			.add('light', moved([across, 1.07, 0.44], whole(block(0.075, 0.075, 0.1, 2.6), 18, 12)));
	// The grille.
	const frame = corners(
		[
			[-0.42, -0.18],
			[0.42, -0.18],
			[0.36, -0.64],
			[-0.36, -0.64]
		],
		9
	);
	shape
		.add('rubber', plate(shell, frame, 0.015), { lies: true })
		.add('trim', trimOn(shell, frame, 0.045, 0.07));
	for (const across of [-0.27, -0.16, -0.05, 0.06, 0.17, 0.28])
		shape.add(
			'trim',
			trimOn(shell, line([across, -0.22], [across * 0.92, -0.6], 10), 0.022, 0.045, {
				closed: false
			})
		);
	shape
		.add('metal', facing([0.68, -0.42, 0.88], [0.25, 0, 1], DISC, 0.55), { both: true })
		.add('light', facing([0.695, -0.42, 0.93], [0.25, 0, 1], lens(0.13, 0.6)), { both: true });
	shape
		.add(
			'trim',
			bar(
				[
					[1.08, -0.5, -0.42],
					[1.08, 1.32, -0.42],
					[1.13, 1.5, -0.5]
				],
				0.115
			),
			{ both: true }
		)
		.add(
			'rubber',
			bar(
				[
					[1.08, 0.1, -0.42],
					[1.08, 0.72, -0.42]
				],
				0.145
			),
			{ both: true }
		);
	shape.add(
		'trim',
		trimOn(shell, line([1.05, -0.02], [2.3, -0.02], 26), 0.05, 0.02, { closed: false }),
		{ both: true }
	);
}

/** For digging: a round window behind bars, and a lamp on each side. */
export function prospector(shape: Shape): void {
	const shell = cut(block(1.0, 1.04, 1.0, 2.3), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell));
	const pane = outline([0, 0.02], 0.68, 0.48, { square: 2.5 });
	shape
		.add('visor', plate(shell, pane, 0.02, 0.08), { lies: true })
		.add('trim', trimOn(shell, pane, 0.085, 0.12, { square: 5 }));
	const cage = (from: Spot, to: Spot) =>
		shape.add(
			'trim',
			bar(
				line(from, to, 18).map((spot) => on(shell, spot, 0.17)),
				0.034
			)
		);
	cage([-0.24, 0.5], [-0.24, -0.46]);
	cage([0.24, 0.5], [0.24, -0.46]);
	cage([-0.7, 0.04], [0.7, 0.04]);
	rivets(
		shape,
		(way) => shell(way) + 0.12,
		Array.from({ length: 10 }, (_, step): Spot => {
			const angle = ((step + 0.5) / 10) * Math.PI * 2;
			return [Math.cos(angle) * 0.67, 0.02 + Math.sin(angle) * 0.48];
		}),
		1.2
	);
	shape
		.add(
			'rubber',
			bar(
				[
					[0.78, 0.62, 0.1],
					[0.96, 0.86, 0.2]
				],
				0.07
			),
			{ both: true }
		)
		.add(
			'metal',
			facing(
				[0.98, 0.9, 0.2],
				[0.08, 0, 1],
				turned(
					[
						[0, -0.2],
						[0.14, -0.18],
						[0.24, 0.02],
						[0.26, 0.22],
						[0.22, 0.22],
						[0, 0.12]
					],
					32
				)
			),
			{ both: true }
		)
		.add('light', facing([0.995, 0.9, 0.35], [0.08, 0, 1], lens(0.21, 0.4)), { both: true });
	const ridge = (across: number) =>
		shape.add(
			'trim',
			trimOn(shell, line([across, 0.66], [across * 2.4, 1.35], 20), 0.055, 0.05, { closed: false })
		);
	ridge(0.2);
	ridge(-0.2);
	filter(shape, shell, [0.56, -0.66], [0.5, -0.35, 0.8]);
	ears(shape, 0.98, -0.1, 1);
}

/** For labs: a loose hood with a wide window, and a canister to breathe through. */
export function lab(shape: Shape): void {
	const hood = block(0.98, 1.16, 0.96, 2.5);
	// Looser toward the shoulders.
	const shell = cut(
		(way) => hood(way) * (1 + 0.2 * Math.max(0, 0.1 - way[1]) ** 1.5),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell));
	const pane = outline([0, 0.14], 0.86, 0.42, { square: 5, lean: 0.06 });
	shape
		.add('visor', plate(shell, pane, 0.02, 0.03), { lies: true })
		.add('trim', trimOn(shell, pane, 0.07, 0.05, { square: 5 }))
		.add(
			'rubber',
			trimOn(shell, outline([0, 0.14], 0.79, 0.37, { square: 5, lean: 0.06 }), 0.02, 0.055)
		);
	for (const across of [Math.PI / 2, -Math.PI / 2, Math.PI])
		shape.add(
			'trim',
			trimOn(shell, line([across, -0.6], [across, 1.4], 40), 0.035, 0.014, { closed: false })
		);
	shape
		.add(
			'trim',
			trimOn(shell, line([-Math.PI, -0.6], [Math.PI, -0.6], 80).slice(0, -1), 0.05, 0.03)
		)
		.add(
			'metal',
			facing(
				[0, -0.5, 0.98],
				[0, -0.12, 1],
				turned(
					[
						[0.3, -0.1],
						[0.3, 0.14],
						[0.26, 0.2],
						[0, 0.2]
					],
					40
				)
			)
		)
		.add(
			'trim',
			facing(
				[0, -0.5, 1.03],
				[0, -0.12, 1],
				turned(
					[
						[0.3, 0],
						[0.33, 0.02],
						[0.33, 0.07],
						[0.3, 0.09]
					],
					40
				)
			)
		);
	for (let hole = 0; hole < 7; hole++) {
		const angle = (hole / 6) * Math.PI * 2;
		const out = hole === 6 ? 0 : 0.15;
		shape.add(
			'rubber',
			facing(
				[Math.cos(angle) * out, -0.52 + Math.sin(angle) * out, 1.175],
				[0, -0.12, 1],
				turned(
					[
						[0.045, 0],
						[0.04, 0.02],
						[0, 0.02]
					],
					16
				)
			)
		);
	}
	// A small gauge, and the air that comes in at the back.
	shape
		.add('metal', seated(shell, [0.95, -0.36], HUB, 0.8))
		.add('light', seated(shell, [0.95, -0.36], moved([0, 0.1, 0], lens(0.09, 0.4))))
		.add(
			'rubber',
			bar(
				curve(22, (go) => [
					0.5 + Math.sin(go * 3) * 0.52,
					0.86 - go * 1.7,
					-0.78 - Math.sin(go * 3) * 0.3
				]),
				0.085
			),
			{ both: true }
		);
}

/** A cat, with a bow by one ear. */
export function cat(shape: Shape): void {
	const shell = cut(block(1.14, 0.94, 1.0, 2.25), [0, -1, 0], 0.86);
	shape.add('shell', whole(shell));
	const ear = (from: Point, to: Point, wide: number, thick: number) =>
		bar(
			curve(18, (go) => [
				from[0] + (to[0] - from[0]) * go,
				from[1] + (to[1] - from[1]) * go,
				from[2] + (to[2] - from[2]) * go
			]),
			(go) => {
				const left = (1 - go) ** 0.8;
				return [wide * left + 0.035 * (1 - go ** 6), thick * left + 0.03 * (1 - go ** 6)];
			},
			{ square: 2.2, out: curve(18, () => [0, 0, 1]) }
		);
	shape
		.add('shell', ear([0.6, 0.58, 0], [0.9, 1.4, 0], 0.4, 0.2), { both: true })
		.add('trim', ear([0.63, 0.66, 0.15], [0.86, 1.22, 0.06], 0.25, 0.09), { both: true });
	const eye = outline([0.47, -0.02], 0.13, 0.19, { square: 2 });
	shape
		.add('visor', plate(shell, eye, 0.02, 0.05), { lies: true, both: true })
		.add('rubber', trimOn(shell, eye, 0.026, 0.035), { both: true })
		.add('light', seated(shell, [0, -0.2], whole(block(0.115, 0.075, 0.085), 24, 16)));
	for (const [up, rise] of [
		[-0.08, 0.1],
		[-0.22, 0],
		[-0.36, -0.1]
	]) {
		const at = on(shell, [0.98, up]);
		shape.add(
			'rubber',
			bar(
				[
					at,
					[at[0] + 0.32, at[1] + rise * 0.6, at[2] + 0.08],
					[at[0] + 0.6, at[1] + rise, at[2] + 0.02]
				],
				0.02
			),
			{ both: true }
		);
	}
	// The bow.
	const knot: Point = [0.6, 0.8, 0.5];
	for (const side of [-1, 1]) {
		const loop = curve(
			16,
			(go): Point => [knot[0] + side * go * 0.43, knot[1] - side * go * 0.17, knot[2] + 0.02]
		);
		shape.add(
			'trim',
			bar(
				loop,
				(go) => {
					const full = Math.sin(0.3 + go * 2.3);
					return [0.25 * full, 0.13 * full];
				},
				{ out: loop.map(() => [0.2, 0.3, 1]) }
			)
		);
	}
	shape.add(
		'trim',
		moved([knot[0], knot[1], knot[2] + 0.08], whole(block(0.125, 0.135, 0.125, 2.4), 24, 16))
	);
	mouth(shape, shell, [-0.62], 0.1);
}
