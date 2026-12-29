import {
	bar,
	block,
	corners,
	cut,
	facing,
	joined,
	line,
	moved,
	normalOn,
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
import { blade, curve, DISC, filter, hoop, HUB, lens, rivets, visor } from './helmetParts';

/* The helmets that have to be earned, and the ones made for somebody in particular. */

export function ace(shape: Shape): void {
	const shell = cut(
		joined(block(0.98, 1.06, 1.06, 2.1), (way) => block(1.0, 0.7, 0.9, 3)(way) * 0.94, 0.12),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell));
	visor(
		shape,
		shell,
		outline([0, 0.1], 1.0, 0.36, { square: 2.8, lean: 0.1, droop: 0.04 }),
		0.1,
		0.06
	);
	// The cover that the visor slides up under, with its track and knob.
	const cover = outline([0, 0.76], 0.98, 0.3, { square: 3.4, lean: -0.3, droop: 0.1 });
	shape
		.add('trim', plate(shell, cover, 0.07, 0.05), { lies: true })
		.add(
			'rubber',
			trimOn(shell, line([0, 0.5], [0, 1.5], 30), 0.05, 0.14, { closed: false, square: 5 })
		)
		.add('metal', seated(shell, [0, 0.66], moved([0, 0.12, 0], HUB), 0.75));
	for (const lift of [0, 0.16])
		shape.add(
			'trim',
			trimOn(shell, line([1.35, 0.5 + lift], [2.5, 0.2 + lift], 24), 0.05, 0.02, {
				closed: false
			}),
			{ both: true }
		);
	shape
		.add('shell', facing([0.92, -0.08, -0.08], [1, 0, 0], DISC, 1.15), { both: true })
		.add('metal', facing([0.98, -0.08, -0.08], [1, 0, 0], HUB, 0.9), { both: true });
	// The oxygen mask, its straps, and the hose down to the suit.
	const mask = cut(
		joined(block(0.4, 0.44, 0.36, 2.6), (way) => block(0.24, 0.3, 0.46, 3)(way), 0.08),
		[0, 1, 0.35],
		0.4
	);
	const seat: Point = [0, -0.56, 0.9];
	shape
		.add('rubber', moved(seat, whole(mask, 56, 36)))
		.add('trim', facing([0, -0.6, 1.3], [0, -0.15, 1], DISC, 0.62))
		.add('metal', facing([0, -0.605, 1.34], [0, -0.15, 1], HUB, 0.8))
		.add('metal', facing([0.33, -0.62, 1.02], [1, -0.1, 0.5], HUB, 0.7), { both: true });
	for (const up of [-0.3, -0.52])
		shape.add(
			'rubber',
			trimOn(shell, line([0.38, up], [1.36, up * 0.5], 22), 0.05, 0.028, {
				closed: false,
				square: 6
			}),
			{ both: true }
		);
	shape.add(
		'rubber',
		bar(
			curve(40, (at) => [
				-at * at * 0.42,
				-0.86 - at * 0.6,
				1.06 + Math.sin(at * Math.PI) * 0.16 - at * 0.1
			]),
			(at) => {
				const rib = 0.1 + 0.014 * Math.sin(at * 110);
				return [rib, rib];
			}
		)
	);
}

export function stargazer(shape: Shape): void {
	const shell = cut(block(0.98, 1.04, 0.98, 2.1), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell));
	// One big telescope in the middle, in three draws.
	const ahead = (grids: Grid[]) => facing([-0.08, 0.06, 0], [-0.04, 0.05, 1], grids);
	shape
		.add(
			'shell',
			ahead(
				turned(
					[
						[0.64, 0.6],
						[0.64, 1.02],
						[0.6, 1.06],
						[0.5, 1.06]
					],
					56
				)
			)
		)
		.add(
			'trim',
			ahead(
				turned(
					[
						[0.5, 0.9],
						[0.5, 1.34],
						[0.56, 1.36],
						[0.56, 1.46],
						[0.46, 1.48],
						[0.44, 1.4]
					],
					56
				)
			)
		)
		.add('visor', ahead(moved([0, 1.38, 0], lens(0.46, 0.35))));
	for (const [radius, at] of [
		[0.64, 0.86],
		[0.5, 1.14],
		[0.5, 1.24]
	])
		shape.add(
			'metal',
			ahead(
				turned(
					[
						[radius, at],
						[radius + 0.03, at + 0.012],
						[radius + 0.03, at + 0.048],
						[radius, at + 0.06]
					],
					56
				)
			)
		);
	// The finder beside it, for pointing the big one.
	const finder = (grids: Grid[]) => facing([0.62, 0.62, 0.3], [0.05, 0.05, 1], grids);
	shape
		.add(
			'trim',
			finder(
				turned(
					[
						[0, -0.36],
						[0.12, -0.36],
						[0.12, 0.42],
						[0.17, 0.5],
						[0.17, 0.66],
						[0.14, 0.66],
						[0.13, 0.6]
					],
					32
				)
			)
		)
		.add('light', finder(moved([0, 0.6, 0], lens(0.135, 0.4))))
		.add('metal', facing([0.62, 0.62, 0.62], [0.55, 0.6, 0], HUB, 0.6));
	const ring = line([-Math.PI, 0.5], [Math.PI, 0.5], 72).slice(0, -1);
	shape
		.add('trim', trimOn(shell, ring, 0.05, 0.025))
		.add('metal', facing([0.9, -0.05, -0.1], [1, 0, 0], DISC, 0.9), { both: true })
		.add('trim', facing([0.95, -0.05, -0.1], [1, 0, 0], HUB, 1.1), { both: true });
	rivets(
		shape,
		shell,
		Array.from({ length: 14 }, (_, step): Spot => [(step / 14) * Math.PI * 2, 0.72])
	);
	for (const up of [-0.62, -0.74, -0.86])
		shape.add(
			'rubber',
			trimOn(shell, line([-0.3, up], [0.3, up], 12), 0.024, 0.02, { closed: false })
		);
}

export function corsair(shape: Shape): void {
	const cranium = block(1.0, 0.98, 1.06, 2.1);
	const jaw: Form = (way) => (way[2] > -0.2 ? block(0.62, 1.05, 1.02, 3)(way) : 0);
	const shell = cut(joined(cranium, jaw, 0.16), [0, -1, 0], 0.94);
	shape.add('shell', whole(shell, 96, 64));
	const socket = (side: number) =>
		outline([side * 0.44, 0.1], 0.31, 0.27, { square: 2.3, lean: side * 0.14 });
	shape
		.add('rubber', plate(shell, socket(1), 0.012), { lies: true })
		.add(
			'visor',
			plate(shell, outline([0.44, 0.1], 0.25, 0.21, { square: 2.3, lean: 0.14 }), 0.03, 0.08),
			{ lies: true }
		)
		.add('shell', trimOn(shell, socket(1), 0.05, 0.05))
		// The patch over the other one, and its strap.
		.add('trim', plate(shell, socket(-1), 0.05, 0.05), { lies: true })
		.add('metal', seated(shell, [-0.44, 0.1], moved([0, 0.09, 0], HUB), 0.6))
		.add(
			'trim',
			trimOn(shell, line([-0.6, 0.28], [-2.5, 0.75], 30), 0.055, 0.03, {
				closed: false,
				square: 6
			})
		)
		.add(
			'trim',
			trimOn(shell, line([-0.24, 0.26], [1.9, 0.95], 34), 0.055, 0.03, {
				closed: false,
				square: 6
			})
		)
		.add(
			'rubber',
			plate(
				shell,
				corners(
					[
						[0, -0.1],
						[0.13, -0.34],
						[0.02, -0.3],
						[-0.02, -0.3],
						[-0.13, -0.34]
					],
					8
				),
				0.014
			),
			{ lies: true }
		)
		.add('rubber', plate(shell, outline([0, -0.6], 0.5, 0.13, { square: 4 }), 0.012), {
			lies: true
		});
	for (let tooth = 0; tooth < 7; tooth++) {
		const across = (tooth - 3) * 0.135;
		const gold = tooth === 4;
		for (const [from, to] of [
			[-0.485, -0.585],
			[-0.62, -0.72]
		])
			shape.add(
				gold && to > -0.6 ? 'trim' : 'shell',
				trimOn(shell, line([across, from], [across, to], 6), 0.05, 0.05, {
					closed: false,
					square: 5
				})
			);
	}
	// Cracks from old arguments.
	const crack: Spot[] = [
		[0.62, 0.52],
		[0.72, 0.7],
		[0.62, 0.8],
		[0.78, 1.02]
	];
	for (let step = 1; step < crack.length; step++)
		shape.add(
			'rubber',
			trimOn(shell, line(crack[step - 1], crack[step], 8), 0.016, 0.006, { closed: false })
		);
	shape
		.add('metal', facing([0.92, -0.12, -0.1], [1, 0, 0], DISC, 0.85), { both: true })
		.add('light', facing([0.98, -0.12, -0.1], [1, 0, 0], lens(0.1, 0.5)), { both: true });
	filter(shape, shell, [1.0, -0.62], [0.9, -0.4, 0.4], 0.8);
}

export function die(shape: Shape): void {
	const size = 0.95;
	const shell = cut(block(size, size, size, 9), [0, -1, 0], 0.86);
	shape.add('shell', whole(shell, 128, 88));
	const pip = (at: Point, way: Point, front: boolean) => {
		shape
			.add('rubber', facing(at, way, hoop(0.15, 0.03, 0.012)))
			.add(front ? 'visor' : 'trim', facing(at, way, lens(0.145, 0.3)));
	};
	const near = 0.46;
	/** Opposite sides of a die add up to seven: six in front, one behind, and so on. */
	for (const x of [-0.42, 0.42])
		for (const y of [-0.5, 0.04, 0.58]) pip([x, y, size], [0, 0, 1], true);
	pip([0, 0.04, -size], [0, 0, -1], false);
	for (const [y, z] of [
		[-0.5, -near],
		[-0.5, near],
		[0.04, 0],
		[0.58, -near],
		[0.58, near]
	])
		pip([size, y, z], [1, 0, 0], false);
	for (const [y, z] of [
		[-0.46, near],
		[0.54, -near]
	])
		pip([-size, y, z], [-1, 0, 0], false);
	for (const at of [-near, 0, near]) pip([at, size, at], [0, 1, 0], false);
	shape.add(
		'trim',
		turned(
			[
				[0.7, -1.02],
				[0.9, -1.02],
				[0.94, -0.97],
				[0.94, -0.88],
				[0.88, -0.84],
				[0.7, -0.84]
			],
			56
		)
	);
}

export function winged(shape: Shape): void {
	const shell = cut(
		joined(block(0.93, 1.04, 1.1, 2.1), (way) => block(0.5, 0.8, 1.16, 2.4)(way), 0.16),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell));
	visor(
		shape,
		shell,
		outline([0, 0.1], 0.95, 0.24, { square: 2.6, lean: 0.12, droop: -0.14 }),
		0.05,
		0.055
	);
	shape
		.add(
			'trim',
			trimOn(shell, line([0, 0.42], [0, 2.2], 44), 0.09, 0.045, { closed: false, square: 4 })
		)
		.add(
			'trim',
			trimOn(shell, line([0.12, -0.3], [1.25, -0.42], 26), 0.05, 0.025, { closed: false }),
			{ both: true }
		);
	for (const up of [-0.54, -0.66])
		shape.add(
			'rubber',
			trimOn(shell, line([-0.22, up], [0.22, up], 10), 0.026, 0.02, { closed: false })
		);
	// Four feathers to a wing, the top one longest, fanned up and back from the ear.
	for (let feather = 0; feather < 4; feather++) {
		const low = feather / 3;
		const long = 1.25 - low * 0.42;
		const rise = 0.98 - low * 0.62;
		shape.add(
			feather % 2 ? 'shell' : 'metal',
			blade(
				curve(22, (at) => [
					0.96 + low * 0.03 + at * long * 0.52 + at * at * 0.08,
					0.18 - low * 0.26 + Math.sin(at * 1.35) * rise * long,
					0.24 - low * 0.12 - at * long * (0.38 + low * 0.3)
				]),
				0.17 - low * 0.025,
				0.04,
				[0.75, -0.35, 0.55]
			),
			{ both: true }
		);
	}
	shape
		.add('trim', facing([0.95, 0.02, 0.14], [1, 0, 0.15], DISC, 0.95), { both: true })
		.add('light', facing([1.01, 0.02, 0.15], [1, 0, 0.15], lens(0.13, 0.5)), { both: true });
}

/** A bent sheet over the eyes, `out` from the front of a cap. */
function peak(wide: number, up: number, from: number, out: number, drop: number): Grid[] {
	const sheet = (lift: number): Grid =>
		Array.from({ length: 13 }, (_, row) => {
			const along = row / 12;
			return Array.from({ length: 29 }, (_, column): Point => {
				const angle = ((column / 28) * 2 - 1) * 1.05;
				const reach = from + along * out * Math.cos(angle) ** 0.7;
				return [
					Math.sin(angle) * wide * (reach / from),
					up - along * drop - (1 - Math.cos(angle)) * 0.12 + lift,
					Math.cos(angle) * reach
				];
			});
		});
	const [top, under] = [sheet(0.025), sheet(-0.025)];
	const side = (at: (grid: Grid) => Point[]): Grid => [at(top), at(under)];
	return [
		top,
		[...under].reverse(),
		side((grid) => grid[12]).reverse(),
		side((grid) => grid[0]),
		side((grid) => grid.map((row) => row[0])).reverse(),
		side((grid) => grid.map((row) => row[28]))
	];
}

/** Which way the badge on the cap faces. */
const BADGE: Point = [0, -0.6, 0.8];

export function admiral(shape: Shape): void {
	const shell = cut(
		joined(block(0.94, 0.98, 1.0, 2.2), (way) => block(0.6, 0.86, 1.04, 2.8)(way), 0.12),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell));
	visor(shape, shell, outline([0, 0.12], 0.86, 0.26, { square: 3.2, droop: 0.04 }), 0.06, 0.06);
	// The cap, worn over the helmet and tipped back a little.
	const tipped = (grids: Grid[]) => facing([0, 0.5, -0.02], [0, 1, 0.1], grids);
	shape
		.add(
			'trim',
			tipped(
				turned(
					[
						[0.9, -0.04],
						[0.99, -0.02],
						[1.0, 0.22],
						[0.94, 0.24]
					],
					72
				)
			)
		)
		.add(
			'shell',
			tipped(
				turned(
					[
						[0.95, 0.2],
						[1.0, 0.26],
						[1.24, 0.5],
						[1.28, 0.57],
						[1.24, 0.63],
						[1.05, 0.68],
						[0.55, 0.72],
						[0, 0.73]
					],
					72
				)
			)
		)
		.add(
			'trim',
			tipped(
				turned(
					[
						[1.255, 0.53],
						[1.3, 0.55],
						[1.3, 0.59],
						[1.255, 0.61]
					],
					72
				)
			)
		)
		.add('rubber', peak(0.96, 0.58, 0.95, 0.42, 0.16));
	const braid = curve(40, (at) => {
		const angle = (at * 2 - 1) * 1.12;
		return [Math.sin(angle) * 1.02, 0.63 - (1 - Math.cos(angle)) * 0.1, Math.cos(angle) * 1.04];
	});
	for (const lift of [0, 0.06])
		shape.add(
			'metal',
			bar(
				braid.map(([x, y, z]): Point => [x, y + lift, z]),
				0.026
			)
		);
	shape
		.add('metal', facing([1.0, 0.6, 0.42], [1, 0, 0.4], HUB, 0.55), { both: true })
		.add('trim', facing([0, 0.9, 1.2], BADGE, DISC, 0.5))
		.add('light', facing([0, 0.885, 1.235], BADGE, lens(0.085, 0.6)));
	for (let ray = 0; ray < 8; ray++) {
		const angle = (ray / 8) * Math.PI * 2;
		const [x, y] = [Math.sin(angle), Math.cos(angle)];
		const at = (out: number): Point => [x * out, 0.885 + y * out * 0.8, 1.235 + y * out * 0.6];
		shape.add('trim', blade([at(0.1), at(0.18), at(0.27)], 0.06, 0.03, BADGE));
	}
	// The moustache is brass, and comes with the rank.
	shape.add(
		'trim',
		bar(
			curve(26, (at) => [
				0.02 + at * 0.74,
				-0.36 - Math.sin(at * 2.6) * 0.17 + at ** 4 * 0.3,
				1.06 - at * at * 0.34
			]),
			(at) => {
				const full = 0.03 + 0.1 * Math.sin(Math.min(1, at * 1.05 + 0.12) * Math.PI) ** 0.8;
				return [full, full * 0.8];
			}
		),
		{ both: true }
	);
	shape
		.add('metal', facing([0.88, -0.1, -0.05], [1, 0, 0], DISC, 0.85), { both: true })
		.add('trim', facing([0.93, -0.1, -0.05], [1, 0, 0], HUB), { both: true });
	for (const up of [-0.66, -0.78])
		shape.add(
			'rubber',
			trimOn(shell, line([-0.24, up], [0.24, up], 10), 0.024, 0.02, { closed: false })
		);
}

export function dingo(shape: Shape): void {
	const head = block(0.95, 0.96, 1.0, 2.1);
	/** A slim snout that points a little down. */
	const snout: Form = ([x, y, z]) => {
		const [c, s] = [Math.cos(0.2), Math.sin(0.2)];
		const ahead = z * c - y * s;
		return ahead > 0.05 ? block(0.36, 0.33, 1.66, 2.1)([x, y * c + z * s, ahead]) : 0;
	};
	const shell = cut(joined(head, snout, 0.42), [0, -1, 0], 0.88);
	shape.add('flame', whole(shell, 144, 96));
	/** A slanted almond, with its point toward the snout. */
	const eye = Array.from({ length: 48 }, (_, step): Spot => {
		const angle = (step / 48) * Math.PI * 2;
		const [along, over] = [Math.cos(angle) * 0.31, Math.sin(angle) ** 3 * 0.09];
		return [0.54 + along - over * 0.45, 0.25 + along * 0.58 + over];
	});
	shape
		.add('visor', plate(shell, eye, 0.03, 0.05), { lies: true, both: true })
		.add('rubber', trimOn(shell, eye, 0.032, 0.05), { both: true })
		.add('rubber', moved([0, -0.24, 1.6], whole(block(0.14, 0.11, 0.12, 2.2), 28, 18)));
	// The teeth hang from the line of the mouth, so both follow the jaw.
	const mouth = (at: number): Spot => [
		0.74 - at * 0.64,
		-0.35 + at * 0.05 - Math.sin(at * Math.PI) * 0.07
	];
	const lip = Array.from({ length: 29 }, (_, step) => mouth(step / 28));
	const gums = lip.map(([around, up], step): Spot => [
		around,
		up - 0.13 * Math.sin((step / 28) * Math.PI) ** 0.6
	]);
	shape
		.add('rubber', plate(shell, [...lip, ...gums.reverse()], 0.035), { lies: true, both: true })
		.add(
			'rubber',
			bar(
				lip.map((spot) => on(shell, spot)),
				(at) => {
					const full = Math.sin(at * Math.PI) ** 0.4;
					return [0.028 * full + 0.003, 0.055 * full + 0.003];
				},
				{ square: 3, out: lip.map((spot) => normalOn(shell, spot)) }
			),
			{ both: true }
		);
	for (const [at, long] of [
		[0.2, 0.08],
		[0.34, 0.09],
		[0.48, 0.1],
		[0.62, 0.11],
		[0.8, 0.21]
	])
		shape.add(
			'trim',
			facing(
				on(shell, mouth(at), 0.045),
				[0, -1, 0],
				turned(
					[
						[0.042, 0],
						[0.034, long * 0.5],
						[0, long]
					],
					14
				)
			),
			{ both: true }
		);
	// Locks of fur sweep back over the head like flames.
	for (const [from, to, wide] of [
		[[0.98, -0.28], [2.0, -0.04], 0.15],
		[[1.0, -0.06], [2.2, 0.3], 0.19],
		[[1.12, 0.26], [2.4, 0.66], 0.16]
	] as [Spot, Spot, number][]) {
		const path = line(from, to, 24).map(([around, up], step): Spot => [
			around,
			up - Math.sin((step / 24) * Math.PI) * 0.14
		]);
		shape.add(
			'flame',
			bar(
				path.map((spot, step) => on(shell, spot, (step / 24) ** 2 * 0.16)),
				(at) => {
					const full = Math.sin(Math.PI * at ** 0.8) ** 1.2;
					return [wide * full + 0.004, 0.06 * full + 0.004];
				},
				{ square: 2.4, out: path.map((spot) => normalOn(shell, spot)) }
			),
			{ both: true }
		);
	}
	const ear = curve(28, (at) => [
		0.43 + at * 0.24 + at * at * 0.08,
		0.52 + at * 1.14,
		-0.02 - at * 0.1
	]);
	const wide = (at: number) => 0.36 * (1 - at) ** 0.8 * Math.min(1, 0.6 + at * 3) + 0.008;
	const out = (points: Point[]): Point[] => points.map(() => [0.12, 0, 1]);
	const deep = (at: number) => 0.13 * (1 - at) + 0.01;
	const inside = ear
		.slice(4, 23)
		.map(([x, y, z], step): Point => [x, y, z + deep((step + 4) / 27) * 0.75]);
	shape
		.add(
			'flame',
			bar(ear, (at) => [wide(at), deep(at)], { square: 2.4, out: out(ear) }),
			{ both: true }
		)
		.add(
			'rubber',
			bar(inside, (at) => [wide(0.15 + at * 0.67) * 0.6 * (1 - at ** 3), 0.05 * (1 - at * 0.8)], {
				square: 2.4,
				out: out(inside)
			}),
			{ both: true }
		);
}

export function coronet(shape: Shape): void {
	const shell = cut(block(0.96, 1.08, 1.0, 2), [0, -1, 0], 0.9);
	shape.add('shell', whole(shell));
	// The glass is set like a portrait in a locket.
	const oval = outline([0, -0.06], 0.66, 0.5, { square: 2 });
	shape
		.add('visor', plate(shell, oval, 0.03, 0.12), { lies: true })
		.add('trim', trimOn(shell, oval, 0.07, 0.08));
	const pearls = outline([0, -0.06], 0.79, 0.61, { square: 2 });
	pearls.forEach((spot, index) => {
		if (index % 2) return;
		shape.add('shell', moved(on(shell, spot, 0.02), whole(block(0.042, 0.042, 0.042), 14, 8)));
	});
	const ring = (radius: number, from: number, to: number) =>
		turned(
			[
				[radius - 0.05, from],
				[radius, from + 0.01],
				[radius + 0.02, to],
				[radius - 0.04, to]
			],
			64
		);
	shape.add('trim', ring(0.86, 0.6, 0.8));
	const points = 9;
	for (let point = 0; point < points; point++) {
		const angle = (point / points) * Math.PI * 2;
		const out: Point = [Math.sin(angle), 0, Math.cos(angle)];
		const high = point === 0 ? 0.62 : 0.42;
		const at = (radius: number, y: number): Point => [out[0] * radius, y, out[2] * radius];
		shape
			.add(
				'trim',
				blade(
					curve(14, (along) => at(0.86 + along * 0.12, 0.74 + along * high)),
					0.2,
					0.035,
					out
				)
			)
			.add('metal', moved(at(0.98, 0.78 + high), whole(block(0.06, 0.06, 0.06), 16, 10)))
			.add('light', facing(at(0.875, 0.71), out, lens(point ? 0.055 : 0.09, 0.6)));
	}
	for (let bead = 0; bead < 26; bead++) {
		const angle = (bead / 26) * Math.PI * 2;
		shape.add(
			'shell',
			moved(
				[Math.sin(angle) * 0.8, -0.88, Math.cos(angle) * 0.82],
				whole(block(0.07, 0.07, 0.07), 14, 8)
			)
		);
	}
	// Earrings, since there are no ears to tell from.
	shape
		.add('trim', facing([0.93, -0.1, 0.02], [1, 0, 0], HUB), { both: true })
		.add('light', moved([1.06, -0.42, 0.02], whole(block(0.085, 0.13, 0.085), 20, 14)), {
			both: true
		})
		.add(
			'metal',
			bar(
				[
					[1.05, -0.12, 0.02],
					[1.06, -0.3, 0.02]
				],
				0.018
			),
			{ both: true }
		);
}

export function moon(shape: Shape): void {
	const trench: Form = (way) => {
		const near = Math.abs(way[1] - 0.02);
		return 1.14 - 0.09 * (near < 0.05 ? 1 : Math.max(0, 1 - (near - 0.05) / 0.012));
	};
	const shell = cut(trench, [0, -1, 0], 0.92, 0.02);
	shape.add('shell', whole(shell, 96, 180));
	shape.add(
		'visor',
		bar(
			curve(50, (at) => {
				const angle = (at * 2 - 1) * 0.95;
				return [Math.sin(angle) * 1.06, 0.023, Math.cos(angle) * 1.06];
			}),
			() => [0.045, 0.03],
			{
				square: 5,
				out: curve(50, (at) => [Math.sin((at * 2 - 1) * 0.95), 0, Math.cos((at * 2 - 1) * 0.95)])
			}
		)
	);
	// The dish, which is not a weak point either.
	const dish = (grids: Grid[]) => seated(() => 1.14, [-0.5, 0.52], grids);
	shape
		.add(
			'trim',
			dish(
				turned(
					[
						[0.42, -0.14],
						[0.42, 0.03],
						[0.38, 0.05],
						[0.35, 0.03]
					],
					48
				)
			)
		)
		.add(
			'rubber',
			dish(
				turned(
					[
						[0.36, 0.035],
						[0.26, -0.005],
						[0.12, -0.03],
						[0, -0.035]
					],
					48
				)
			),
			{ lies: true }
		)
		.add('light', dish(moved([0, -0.03, 0], lens(0.09, 0.7))));
	const panel = (from: Spot, to: Spot, thick: number): Grid[] =>
		plate(() => 1.14, corners([from, [to[0], from[1]], to, [from[0], to[1]]], 8), thick);
	for (const [from, to, trimmed] of [
		[[0.3, 0.2], [0.62, 0.36], true],
		[[0.7, 0.2], [0.86, 0.5], false],
		[[0.12, 0.46], [0.5, 0.56], false],
		[[0.94, 0.16], [1.3, 0.3], false],
		[[0.6, 0.66], [1.1, 0.82], true],
		[[-0.7, -0.2], [-0.4, -0.34], false],
		[[-0.3, -0.18], [0.06, -0.28], true],
		[[0.2, -0.2], [0.44, -0.46], false],
		[[0.54, -0.18], [0.92, -0.3], false],
		[[-0.98, -0.42], [-0.6, -0.54], true],
		[[-1.3, 0.16], [-1.02, 0.4], false],
		[[-0.2, -0.42], [0.1, -0.58], false],
		[[1.5, -0.2], [2.0, -0.4], true],
		[[1.5, 0.2], [2.1, 0.5], false],
		[[-2.1, 0.2], [-1.5, 0.34], true]
	] as [Spot, Spot, boolean][])
		shape.add(trimmed ? 'trim' : 'shell', panel(from, to, trimmed ? 0.018 : 0.03), { lies: true });
	for (const [across, up] of [
		[0.22, 0.12],
		[0.66, 0.56],
		[1.0, 0.44],
		[-0.86, -0.16],
		[0.5, -0.56],
		[-0.36, -0.42],
		[-1.1, 0.6],
		[0.98, -0.44]
	] as Spot[])
		shape.add(
			'light',
			seated(() => 1.14, [across, up], lens(0.022, 0.5))
		);
	shape.add(
		'trim',
		turned(
			[
				[0.66, -1.04],
				[0.84, -1.04],
				[0.88, -0.99],
				[0.88, -0.9],
				[0.7, -0.86]
			],
			56
		)
	);
}

export function robot(shape: Shape): void {
	let shell: Form = block(0.92, 1.0, 1.0, 3);
	const planes: [Point, number][] = [
		[[0, 0.1, 1], 0.92],
		[[0.9, 0, 0.6], 0.92],
		[[-0.9, 0, 0.6], 0.92],
		[[0, 0.9, 0.8], 1.02],
		[[0.7, 0.9, 0], 1.02],
		[[-0.7, 0.9, 0], 1.02],
		[[0, 0.8, -1], 1.0],
		[[0.6, -0.8, 0.6], 0.92],
		[[-0.6, -0.8, 0.6], 0.92],
		[[0, -1, 0], 0.88]
	];
	for (const [way, distance] of planes) shell = cut(shell, way, distance, 0.03);
	shape.add('shell', whole(shell, 128, 88));
	const face = corners(
		[
			[-0.62, 0.3],
			[-0.12, 0.1],
			[0.12, 0.1],
			[0.62, 0.3],
			[0.66, -0.2],
			[0.34, -0.62],
			[-0.34, -0.62],
			[-0.66, -0.2]
		],
		10
	);
	shape.add('rubber', plate(shell, face, 0.012), { lies: true });
	const eye = corners(
		[
			[0.13, 0.02],
			[0.56, 0.17],
			[0.55, 0.03],
			[0.17, -0.09]
		],
		8
	);
	shape
		.add('light', plate(shell, eye, 0.04), { lies: true, both: true })
		.add(
			'metal',
			plate(
				shell,
				corners(
					[
						[0, -0.12],
						[0.56, -0.12],
						[0.32, -0.56],
						[0, -0.56]
					],
					10
				),
				0.06
			),
			{ lies: true, both: true }
		)
		.add(
			'trim',
			plate(
				shell,
				corners(
					[
						[-0.24, -0.56],
						[0.24, -0.56],
						[0.18, -0.84],
						[-0.18, -0.84]
					],
					8
				),
				0.12
			),
			{ lies: true }
		);
	for (const up of [-0.28, -0.42])
		shape.add(
			'rubber',
			trimOn(shell, line([0.07, up + 0.03], [0.24, up - 0.03], 8), 0.022, 0.075, {
				closed: false
			}),
			{ both: true }
		);
	// The gem on the brow, with the crest that spreads from it.
	shape
		.add('trim', facing([0, 0.52, 0.86], [0, 0.25, 1], whole(block(0.2, 0.2, 0.17, 5), 32, 20)))
		.add('light', facing([0, 0.565, 1.02], [0, 0.25, 1], lens(0.11, 0.6)))
		.add(
			'light',
			blade(
				curve(20, (at) => [0.1 + at * 0.95, 0.6 + at * 0.84, 0.98 - at * 0.2]),
				0.15,
				0.04,
				[0, 0.2, 1]
			),
			{ both: true }
		)
		.add(
			'metal',
			blade(
				curve(16, (at) => [0.12 + at * 0.78, 0.5 + at * 0.3, 0.98 - at * 0.24]),
				0.085,
				0.035,
				[0, 0.2, 1]
			),
			{ both: true }
		)
		.add(
			'trim',
			trimOn(shell, line([0, 0.75], [0, 2.3], 40), 0.13, 0.13, { closed: false, square: 6 })
		);
	const vent = whole(block(0.13, 0.34, 0.3, 6), 32, 22);
	shape.add('trim', moved([0.92, 0.0, -0.02], vent), { both: true });
	for (const y of [-0.16, -0.04, 0.08, 0.2])
		shape.add('rubber', moved([1.04, y, -0.02], whole(block(0.03, 0.032, 0.22, 6), 16, 10)), {
			both: true
		});
}
