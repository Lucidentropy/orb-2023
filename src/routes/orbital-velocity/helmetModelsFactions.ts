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
	filter,
	HUB,
	lens,
	mouth,
	RIVET,
	rivets,
	visor
} from './helmetParts';

/* The helmets for standing as high as it goes with a faction, one each. */

/** Bastion Fleet Services: a riot helmet with a face shield, and a lamp to clear the way. */
export function riot(shape: Shape): void {
	const shell = cut(block(0.98, 1.02, 1.04, 2.2), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell));
	const shield = (radius: number): Grid =>
		curve(17, (down) => [0, 0.42 - down * 1.12, 0]).map(([, y], row) =>
			curve(41, (along) => {
				const angle = (along * 2 - 1) * (1.12 - 0.22 * (row / 16) ** 2);
				const out = radius + 0.1 * Math.sin((row / 16) * Math.PI);
				return [Math.sin(angle) * out, y, Math.cos(angle) * out];
			})
		);
	const [front, back] = [shield(1.2), shield(1.15)];
	const edge: Point[] = [
		...front[0],
		...front.slice(1, -1).map((row) => row[40]),
		...[...front[16]].reverse(),
		...front
			.slice(1, -1)
			.reverse()
			.map((row) => row[0])
	];
	shape
		.add('visor', [front, [...back].reverse()], { lies: true })
		.add('rubber', bar(edge, 0.045, { closed: true }))
		.add(
			'trim',
			trimOn(shell, line([-1.75, 0.52], [1.75, 0.52], 60), 0.13, 0.05, { closed: false, square: 6 })
		)
		.add('trim', facing([0.98, 0.32, 0.28], [1, 0, 0.2], DISC, 0.85), { both: true })
		.add('metal', facing([1.04, 0.32, 0.29], [1, 0, 0.2], HUB, 0.9), { both: true });
	// The lamps on top.
	shape
		.add('rubber', moved([0, 1.03, 0], box(0.62, 0.07, 0.2)))
		.add('metal', moved([0, 1.16, 0], box(0.1, 0.12, 0.17)))
		.add('light', moved([0.35, 1.17, 0], box(0.24, 0.12, 0.16, 4)), { both: true });
	for (const lift of [0.0, 0.14])
		shape.add(
			'trim',
			trimOn(shell, line([1.7, -0.3 - lift], [2.7, -0.3 - lift], 22), 0.045, 0.02, {
				closed: false
			}),
			{ both: true }
		);
}

/** Shoals Cooperative: a miner's hat, with the canary out of its cage. */
export function canary(shape: Shape): void {
	const shell = cut(
		joined(block(0.92, 0.98, 1.0, 2.1), (way) => block(0.62, 0.86, 1.06, 2.6)(way), 0.14),
		[0, -1, 0],
		0.88
	);
	shape.add('suit', whole(shell));
	const goggle = outline([0.36, 0.08], 0.3, 0.23, { square: 2.4 });
	shape
		.add('visor', plate(shell, goggle, 0.07, 0.05), { lies: true, both: true })
		.add('rubber', trimOn(shell, goggle, 0.05, 0.1), { both: true })
		.add(
			'rubber',
			trimOn(shell, line([0.62, 0.08], [2.6, 0.12], 34), 0.07, 0.03, { closed: false, square: 6 }),
			{ both: true }
		);
	filter(shape, shell, [0.5, -0.58], [0.5, -0.4, 0.8]);
	shape
		.add(
			'shell',
			turned(
				[
					[0.9, 0.3],
					[1.24, 0.3],
					[1.27, 0.34],
					[1.24, 0.38],
					[1.05, 0.42],
					[1.02, 0.62],
					[0.9, 0.86],
					[0.66, 1.03],
					[0.34, 1.12],
					[0, 1.14]
				],
				64
			)
		)
		.add(
			'trim',
			turned(
				[
					[1.03, 0.42],
					[1.07, 0.43],
					[1.065, 0.54],
					[1.02, 0.55]
				],
				64
			)
		);
	const dome = block(1.06, 1.15, 1.06, 2.2);
	for (const side of [0.55, -0.55])
		shape.add(
			'shell',
			trimOn(dome, line([side, 0.62], [side * 2.2, 1.25], 18), 0.06, 0.03, { closed: false })
		);
	shape
		.add('metal', facing([0, 0.66, 0.92], [0, 0.12, 1], DISC, 0.85))
		.add(
			'trim',
			facing(
				[0, 0.66, 0.95],
				[0, 0.12, 1],
				turned(
					[
						[0.2, 0],
						[0.25, 0.14],
						[0.21, 0.15],
						[0.18, 0.08]
					],
					32
				)
			)
		)
		.add('light', facing([0, 0.665, 1.02], [0, 0.12, 1], lens(0.19, 0.5)));
	// The canary.
	const at: Point = [0.12, 1.33, 0.02];
	shape
		.add('light', moved(at, whole(block(0.17, 0.18, 0.23), 28, 18)))
		.add('light', moved([at[0], at[1] + 0.22, at[2] + 0.12], ball(0.125)))
		.add(
			'trim',
			facing(
				[at[0], at[1] + 0.21, at[2] + 0.22],
				[0, -0.1, 1],
				turned(
					[
						[0.05, 0],
						[0, 0.11]
					],
					12
				)
			)
		)
		.add(
			'light',
			blade(
				curve(10, (go) => [at[0], at[1] + 0.02 + go * 0.12, at[2] - 0.14 - go * 0.36]),
				0.09,
				0.03,
				[0, 1, 0.3]
			)
		)
		.add(
			'trim',
			blade(
				curve(10, (go) => [at[0] + 0.165, at[1] + 0.06 - go * 0.05, at[2] + 0.1 - go * 0.32]),
				0.09,
				0.03,
				[1, 0, 0]
			)
		)
		.add(
			'trim',
			blade(
				curve(10, (go) => [at[0] - 0.165, at[1] + 0.06 - go * 0.05, at[2] + 0.1 - go * 0.32]),
				0.09,
				0.03,
				[1, 0, 0]
			)
		);
	for (const side of [-1, 1])
		shape.add('rubber', moved([at[0] + side * 0.095, at[1] + 0.25, at[2] + 0.18], ball(0.026))).add(
			'metal',
			bar(
				[
					[at[0] + side * 0.06, 1.1, 0.04],
					[at[0] + side * 0.06, 1.2, 0.04]
				],
				0.015
			)
		);
}

/** Tally Mercantile: a safe. */
export function safe(shape: Shape): void {
	const shell = cut(block(0.98, 1.0, 0.94, 11), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 120, 84));
	const face = 0.94;
	shape
		.add('trim', moved([0, 0.04, face], box(0.82, 0.8, 0.05, 12)))
		.add('shell', moved([0, 0.04, face + 0.05], box(0.74, 0.72, 0.05, 12)))
		.add('rubber', moved([0, 0.46, face + 0.1], box(0.56, 0.13, 0.03, 8)))
		.add('visor', moved([0, 0.46, face + 0.115], box(0.5, 0.085, 0.03, 8)));
	const front = (at: [number, number], out: number, grids: Grid[], size = 1) =>
		facing([at[0], at[1], face + 0.09 + out], [0, 0, 1], grids, size);
	const dial: [number, number] = [-0.3, -0.16];
	shape
		.add(
			'trim',
			front(
				dial,
				0,
				turned(
					[
						[0.3, 0],
						[0.3, 0.04],
						[0.27, 0.06],
						[0.24, 0.05]
					],
					48
				)
			)
		)
		.add(
			'rubber',
			front(
				dial,
				0,
				turned(
					[
						[0.24, 0.02],
						[0.23, 0.1],
						[0.2, 0.12],
						[0, 0.12]
					],
					48
				)
			)
		)
		.add('metal', front(dial, 0.1, HUB, 0.75));
	for (let mark = 0; mark < 12; mark++) {
		const angle = (mark / 12) * Math.PI * 2;
		const [x, y] = [Math.sin(angle), Math.cos(angle)];
		const put = (out: number): Point => [dial[0] + x * out, dial[1] + y * out, face + 0.215];
		shape.add('shell', bar([put(0.13), put(mark % 3 ? 0.165 : 0.19)], 0.012));
	}
	// A wheel with four handles on it.
	const wheel: [number, number] = [0.36, -0.16];
	for (let spoke = 0; spoke < 4; spoke++) {
		const angle = (spoke / 4) * Math.PI * 2 + 0.5;
		const [x, y] = [Math.sin(angle), Math.cos(angle)];
		const end: Point = [wheel[0] + x * 0.25, wheel[1] + y * 0.25, face + 0.24];
		shape
			.add('trim', bar([[wheel[0], wheel[1], face + 0.2], end], 0.032))
			.add('trim', moved(end, ball(0.055)));
	}
	shape.add('trim', front(wheel, 0, HUB, 1.1));
	for (const y of [0.42, -0.42])
		shape.add(
			'trim',
			moved(
				[0.9, y, face - 0.02],
				turned(
					[
						[0, -0.13],
						[0.07, -0.13],
						[0.07, 0.13],
						[0, 0.13]
					],
					20
				)
			)
		);
	for (const [x, y] of [
		[-0.66, 0.68],
		[0.66, 0.68],
		[-0.66, -0.6],
		[0.66, -0.6]
	])
		shape.add('trim', facing([x, y, face + 0.1], [0, 0, 1], RIVET, 1.5));
	ears(shape, 0.98, 0, 1);
	shape.add('trim', moved([0, 1.0, 0], box(0.3, 0.05, 0.12))).add(
		'metal',
		bar(
			curve(20, (go) => [Math.cos(go * Math.PI) * 0.24, 1.02 + Math.sin(go * Math.PI) * 0.2, 0]),
			0.04
		)
	);
}

/** Crown Registry: a filing cabinet, one drawer still open. */
export function cabinet(shape: Shape): void {
	const shell = cut(block(0.88, 1.12, 0.86, 12), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 120, 90));
	const drawer = (y: number, out: number, looks: boolean) => {
		const face = 0.86 + out;
		shape
			.add('rubber', moved([0, y, 0.85], box(0.79, 0.275, 0.03, 12)))
			.add('shell', moved([0, y, face], box(0.76, 0.25, 0.05, 12)))
			.add('trim', moved([0, y + 0.08, face + 0.045], box(looks ? 0.58 : 0.24, 0.1, 0.03, 8)))
			.add(
				looks ? 'visor' : 'metal',
				moved([0, y + 0.08, face + 0.065], box(looks ? 0.52 : 0.19, 0.065, 0.03, 8))
			)
			.add(
				'metal',
				bar(
					[
						[-0.16, y - 0.09, face + 0.03],
						[-0.16, y - 0.1, face + 0.13],
						[0.16, y - 0.1, face + 0.13],
						[0.16, y - 0.09, face + 0.03]
					],
					0.024
				)
			);
	};
	drawer(0.78, 0.42, false);
	drawer(0.2, 0, true);
	drawer(-0.38, 0, false);
	shape.add('trim', moved([0, 0.72, 1.06], box(0.68, 0.17, 0.24, 12)));
	// Whatever was being looked for.
	for (const [index, z] of [0.95, 1.03, 1.1, 1.18].entries()) {
		const lean = (index % 2 ? -1 : 1) * 0.06;
		shape.add(
			index === 1 ? 'light' : 'trim',
			moved([lean, 1.0 + (index % 3) * 0.05, z], box(0.56, 0.24, 0.012, 14))
		);
		shape.add(
			'shell',
			moved([-0.36 + index * 0.23, 1.24 + (index % 3) * 0.05, z], box(0.1, 0.05, 0.014, 8))
		);
	}
	shape.add('metal', moved([0.6, 0.94, 1.33], ball(0.035)));
	ears(shape, 0.88, 0.02, 0.9);
	// A stamp left on top.
	shape
		.add(
			'trim',
			moved(
				[-0.42, 1.12, 0.1],
				turned(
					[
						[0, 0],
						[0.2, 0],
						[0.2, 0.09],
						[0.08, 0.13],
						[0.06, 0.26],
						[0, 0.26]
					],
					28
				)
			)
		)
		.add('trim', moved([-0.42, 1.43, 0.1], ball(0.105)));
}

/** The pirates: something with a lot of arms. */
export function kraken(shape: Shape): void {
	const head = block(0.95, 0.94, 1.0, 2.1);
	const mantle: Form = ([x, y, z]) =>
		y > -0.1 ? block(0.9, 1.52, 1.02, 2.2)([x, y, z + y * 0.12]) : 0;
	const shell = cut(joined(head, mantle, 0.24), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 96, 72));
	const eye = outline([0.62, 0.06], 0.3, 0.26, { square: 2 });
	const pupil = on(shell, [0.62, 0.06], 0.2);
	shape
		.add('trim', trimOn(shell, eye, 0.075, 0.1), { both: true })
		.add('visor', plate(shell, eye, 0.05, 0.14), { lies: true, both: true })
		.add(
			'rubber',
			bar(
				[
					[pupil[0] - 0.13, pupil[1], pupil[2] + 0.075],
					pupil,
					[pupil[0] + 0.1, pupil[1], pupil[2] - 0.11]
				],
				0.035
			),
			{ both: true }
		);
	const spots: [Spot, number][] = [
		[[0.2, 0.95], 0.13],
		[[-0.3, 0.8], 0.09],
		[[0.7, 0.72], 0.1],
		[[-0.8, 0.95], 0.12],
		[[0.05, 0.62], 0.07],
		[[1.5, 0.5], 0.13],
		[[-1.6, 0.6], 0.1],
		[[2.2, 0.8], 0.15]
	];
	for (const [spot, size] of spots)
		shape.add(
			'trim',
			plate(shell, outline(spot, size / Math.cos(spot[1]), size, { square: 2 }), 0.014),
			{ lies: true }
		);
	// Arms, thick where they start and curled where they end.
	for (const [index, start] of [-1.25, -0.75, -0.26, 0.26, 0.75, 1.25].entries()) {
		const side = Math.sign(start);
		const turn = index % 2 ? 1 : -1;
		const long = 1 - Math.abs(start) * 0.16;
		const arm = curve(44, (go) => {
			const out = 0.86 + 0.42 * Math.sin(go * 2.1);
			const angle = start + side * go * 0.16 + 0.1 * turn * Math.sin(go * 5);
			const curl = Math.max(0, go - 0.62) / 0.38;
			return [
				Math.sin(angle) * out + turn * 0.17 * Math.sin(curl * 4.2),
				-0.42 - go * 0.86 * long + 0.3 * curl * curl,
				Math.cos(angle) * out + 0.12 * curl
			];
		});
		shape.add(
			'shell',
			bar(arm, (go) => [0.19 * (1 - go) ** 0.7 + 0.03, 0.17 * (1 - go) ** 0.7 + 0.03])
		);
		for (let cup = 3; cup < 32; cup += 4) {
			const [x, y, z] = arm[cup];
			const thick = 0.17 * (1 - cup / 43) ** 0.7 + 0.03;
			const way: Point = [Math.sin(start), -0.1, Math.cos(start)];
			shape.add(
				'trim',
				facing(
					[x + way[0] * thick * 0.92, y, z + way[2] * thick * 0.92],
					way,
					lens(thick * 0.42, 0.5)
				)
			);
		}
	}
	shape.add(
		'metal',
		facing(
			[0.92, 0.42, -0.2],
			[1, 0.2, -0.1],
			turned(
				[
					[0.1, -0.05],
					[0.13, 0.02],
					[0.1, 0.06],
					[0.06, 0.02]
				],
				24
			)
		),
		{ both: true }
	);
}

/** Ostrander Life Sciences: a flowerpot, and what came up in it. */
export function flowerpot(shape: Shape): void {
	shape
		.add(
			'shell',
			turned(
				[
					[0.66, -0.98],
					[0.74, -0.98],
					[0.93, 0.42],
					[0.88, 0.42]
				],
				72
			)
		)
		.add(
			'shell',
			turned(
				[
					[0.9, 0.36],
					[1.04, 0.38],
					[1.07, 0.42],
					[1.08, 0.7],
					[1.04, 0.74],
					[0.94, 0.74],
					[0.92, 0.62]
				],
				72
			)
		)
		.add(
			'rubber',
			turned(
				[
					[0.95, 0.6],
					[0.6, 0.68],
					[0.3, 0.7],
					[0, 0.72]
				],
				48
			)
		);
	const side = (angle: number, y: number, lift = 0): Point => {
		const out = 0.87 + (y / 1.4) * 0.19 + lift;
		return [Math.sin(angle) * out, y, Math.cos(angle) * out];
	};
	const strip = (y: number, reach: number, wide: number, high: number, lift = 0): Grid[] => {
		const path = curve(40, (go) => side((go * 2 - 1) * reach, y, lift));
		return bar(path, () => [wide, high], {
			square: 5,
			out: path.map(([x, , z]): Point => [x, 0, z])
		});
	};
	shape
		.add('rubber', strip(0.06, 0.92, 0.23, 0.05))
		.add('visor', strip(0.06, 0.84, 0.17, 0.075))
		.add('trim', strip(-0.72, Math.PI, 0.06, 0.03));
	for (const y of [-0.34, -0.46]) shape.add('rubber', strip(y, 0.24, 0.024, 0.03));
	ears(shape, 0.86, 0.04, 0.9);
	const stem = curve(26, (go) => [0.1 * Math.sin(go * 4), 0.66 + go * 0.72, 0.06 + go * 0.1]);
	const top = stem[25];
	shape.add(
		'trim',
		bar(stem, (go) => [0.05 - go * 0.014, 0.05 - go * 0.014])
	);
	const leaf = (from: Point, to: Point, wide: number) => {
		const path = curve(18, (go) => [
			from[0] + (to[0] - from[0]) * go,
			from[1] + (to[1] - from[1]) * Math.sin(go * 2.1) * 1.05,
			from[2] + (to[2] - from[2]) * go
		]);
		return bar(
			path,
			(go) => {
				const full = Math.sin(Math.min(1, go * 0.96 + 0.04) * Math.PI) ** 0.8;
				return [wide * full + 0.004, 0.03 * full + 0.004];
			},
			{ out: path.map(() => [0, 1, 0.35]) }
		);
	};
	shape
		.add('trim', leaf([0.05, 0.86, 0.08], [0.92, 1.2, 0.36], 0.19))
		.add('trim', leaf([0.02, 0.78, 0.06], [-0.86, 1.06, 0.3], 0.17))
		.add('trim', leaf([0, 0.7, 0.1], [0.3, 0.92, 0.78], 0.13))
		.add('trim', leaf([0, 0.7, 0], [-0.4, 0.98, -0.6], 0.14));
	const way: Point = [-0.1, 0.28, 1];
	for (let petal = 0; petal < 8; petal++) {
		const angle = (petal / 8) * Math.PI * 2;
		const [x, y] = [Math.sin(angle), Math.cos(angle)];
		shape.add(
			'visor',
			bar(
				curve(12, (go) => [
					top[0] + x * (0.06 + go * 0.27),
					top[1] + y * (0.06 + go * 0.27),
					top[2] + 0.06 - y * go * 0.07 + 0.04 * go
				]),
				(go) => [0.095 * Math.sin(Math.min(1, go * 0.9 + 0.1) * Math.PI) ** 0.6 + 0.004, 0.028],
				{ out: Array.from({ length: 12 }, () => way) }
			)
		);
	}
	shape.add('light', facing([top[0], top[1], top[2] + 0.07], way, lens(0.115, 0.6)));
}

/** Farcall Relay: a dish, pointed at whoever is talking. */
export function dish(shape: Shape): void {
	const shell = cut(block(0.86, 0.94, 0.86, 2.2), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell));
	const ahead = (grids: Grid[]) => facing([0, 0.12, 0.28], [0, 0.12, 1], grids);
	const bowl = (lift: number): [number, number][] =>
		Array.from({ length: 13 }, (_, step) => {
			const out = 1.22 * (1 - step / 12);
			return [out, 0.36 + (out / 1.22) ** 2 * 0.36 + lift];
		});
	shape
		.add('shell', ahead(turned(bowl(0), 72)), { lies: true })
		.add('trim', ahead(turned([...bowl(-0.05)].reverse(), 72)), { lies: true })
		.add(
			'trim',
			ahead(
				turned(
					[
						[1.19, 0.66],
						[1.27, 0.68],
						[1.27, 0.76],
						[1.19, 0.77],
						[1.17, 0.72]
					],
					72
				)
			)
		);
	for (const radius of [0.42, 0.82]) {
		const y = 0.365 + (radius / 1.22) ** 2 * 0.36;
		shape.add(
			'trim',
			ahead(
				turned(
					[
						[radius - 0.02, y - 0.02],
						[radius - 0.012, y + 0.018],
						[radius + 0.012, y + 0.02],
						[radius + 0.02, y]
					],
					64
				)
			)
		);
	}
	for (let rib = 0; rib < 8; rib++) {
		const angle = (rib / 8) * Math.PI * 2;
		shape.add(
			'trim',
			ahead(
				bar(
					curve(10, (go) => {
						const out = 0.42 + go * 0.76;
						return [Math.sin(angle) * out, 0.375 + (out / 1.22) ** 2 * 0.36, Math.cos(angle) * out];
					}),
					0.016
				)
			)
		);
	}
	for (let leg = 0; leg < 3; leg++) {
		const angle = (leg / 3) * Math.PI * 2 + Math.PI;
		shape.add(
			'metal',
			ahead(
				bar(
					[
						[Math.sin(angle) * 0.86, 0.54, Math.cos(angle) * 0.86],
						[0, 1.24, 0]
					],
					0.028
				)
			)
		);
	}
	shape
		.add(
			'trim',
			ahead(
				turned(
					[
						[0, 1.1],
						[0.13, 1.1],
						[0.17, 1.22],
						[0.14, 1.3],
						[0, 1.34]
					],
					28
				)
			)
		)
		.add('light', ahead(moved([0, 1.31, 0], lens(0.115, 0.7))))
		.add('visor', ahead(moved([0, 0.36, 0], lens(0.3, 0.45))))
		.add(
			'metal',
			bar(
				[
					[-0.45, 0.8, -0.3],
					[-0.52, 1.7, -0.4]
				],
				(go) => [0.028 - go * 0.014, 0.028 - go * 0.014]
			)
		)
		.add('light', moved([-0.52, 1.7, -0.4], ball(0.05)));
	ears(shape, 0.86, -0.02, 0.9);
}

/** Strata Consolidated: a drill, worn at the front. */
export function drill(shape: Shape): void {
	const shell = cut(
		joined(block(0.98, 1.02, 1.0, 2.2), (way) => block(0.8, 0.8, 1.04, 3)(way), 0.1),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell));
	visor(
		shape,
		shell,
		outline([0, 0.62], 0.78, 0.17, { square: 3, lean: -0.25, droop: 0.06 }),
		0.05,
		0.055
	);
	const ahead = (grids: Grid[]) => facing([0, -0.12, 0.3], [0, 0, 1], grids);
	const out = (along: number) => 0.6 * (1 - along) ** 0.82 + 0.012;
	shape
		.add(
			'trim',
			ahead(
				turned(
					[
						[0.7, 0.4],
						[0.74, 0.44],
						[0.74, 0.68],
						[0.68, 0.74],
						[0.5, 0.74]
					],
					56
				)
			)
		)
		.add(
			'metal',
			ahead(
				turned(
					Array.from({ length: 16 }, (_, step): [number, number] => [
						out(step / 15),
						0.72 + (step / 15) * 1.05
					]),
					48
				)
			)
		);
	for (const from of [0, Math.PI]) {
		const flute = curve(90, (go) => {
			const angle = from + go * Math.PI * 5;
			const wide = out(go) + 0.015;
			return [Math.sin(angle) * wide, 0.72 + go * 1.03, Math.cos(angle) * wide];
		});
		shape.add(
			'trim',
			ahead(
				bar(flute, (go) => [0.055 * (1 - go * 0.7), 0.075 * (1 - go * 0.75)], {
					square: 3,
					out: flute.map(([x, , z]): Point => [x, 0, z])
				})
			)
		);
	}
	for (let bolt = 0; bolt < 10; bolt++) {
		const angle = ((bolt + 0.5) / 10) * Math.PI * 2;
		const way: Point = [Math.sin(angle), Math.cos(angle), 0];
		shape.add('metal', facing([way[0] * 0.735, way[1] * 0.735 - 0.12, 0.86], way, RIVET, 1.3));
	}
	// Exhausts, as it runs on something.
	shape
		.add(
			'metal',
			bar(
				[
					[0.62, 0.55, -0.55],
					[0.72, 1.0, -0.66],
					[0.74, 1.42, -0.7]
				],
				0.11
			),
			{ both: true }
		)
		.add(
			'rubber',
			moved(
				[0.74, 1.42, -0.7],
				turned(
					[
						[0.13, -0.08],
						[0.15, 0.0],
						[0.13, 0.05],
						[0.08, 0.05],
						[0.07, -0.02],
						[0, -0.02]
					],
					24
				)
			),
			{ both: true }
		);
	ears(shape, 0.95, -0.05, 1);
	mouth(shape, shell, [-0.72, -0.8], 0.3);
	rivets(
		shape,
		shell,
		[
			[1.0, 0.36],
			[-1.0, 0.36],
			[1.1, 0.74],
			[-1.1, 0.74]
		],
		1.2
	);
	shape.add('trim', seated(shell, [0, 1.35], box(0.12, 0.05, 0.3)));
	shape.add(
		'trim',
		trimOn(
			shell,
			corners(
				[
					[1.5, -0.1],
					[2.2, -0.1],
					[2.2, -0.36],
					[1.5, -0.36]
				],
				8
			),
			0.03,
			0.02
		),
		{ both: true }
	);
}
