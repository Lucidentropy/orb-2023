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
import { ball, blade, box, curve, ears, hoop, HUB, lens, mouth, visor } from './helmetParts';

/* Three that anybody can pick, and five more for milestones. */

const TAU = Math.PI * 2;

/** A jack-o'-lantern. */
export function pumpkin(shape: Shape): void {
	const round = block(1.14, 0.98, 1.12, 2.1);
	const ribbed: Form = (way) => {
		const flat = Math.hypot(way[0], way[2]);
		const rib = Math.abs(Math.sin(Math.atan2(way[0], way[2]) * 5.5 + Math.PI / 2)) ** 0.7;
		return round(way) * (1 - 0.1 * (1 - rib) * flat) * (1 - 0.13 * Math.max(0, way[1]) ** 10);
	};
	const shell = cut(ribbed, [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 176, 56));
	const carve = (edge: Spot[], both = false) =>
		shape
			.add('light', plate(shell, edge, 0.012), { lies: true, both })
			.add('rubber', trimOn(shell, edge, 0.026, 0.04), { both });
	carve(
		corners(
			[
				[0.18, 0.1],
				[0.62, 0.14],
				[0.46, 0.48]
			],
			9
		),
		true
	);
	carve(
		corners(
			[
				[-0.09, -0.12],
				[0.09, -0.12],
				[0, 0.04]
			],
			6
		)
	);
	carve(
		corners(
			[
				[-0.76, -0.16],
				[-0.46, -0.3],
				[-0.4, -0.2],
				[-0.26, -0.22],
				[-0.24, -0.35],
				[0.24, -0.35],
				[0.26, -0.22],
				[0.4, -0.2],
				[0.46, -0.3],
				[0.76, -0.16],
				[0.52, -0.5],
				[0.16, -0.62],
				[0.12, -0.5],
				[-0.08, -0.5],
				[-0.12, -0.62],
				[-0.52, -0.5]
			],
			5
		)
	);
	const stem = curve(18, (go) => [go * go * 0.3, 0.78 + go * 0.62, -go * go * 0.12]);
	shape.add(
		'trim',
		bar(stem, (go) => [0.2 - Math.sin(go * 2.4) * 0.09, 0.2 - Math.sin(go * 2.4) * 0.09], {
			square: 3
		})
	);
	const leaf = curve(14, (go) => [
		-0.1 - go * 0.62,
		0.9 + Math.sin(go * 2.6) * 0.16,
		0.1 + go * 0.36
	]);
	shape.add('trim', blade(leaf, 0.2, 0.025, [0, 1, 0.2])).add(
		'trim',
		bar(
			curve(40, (go) => [
				0.16 + go * 0.56 + Math.cos(go * 17) * 0.09,
				0.93 + Math.sin(go * 17) * 0.09 - go * 0.05,
				0.16 + go * 0.4
			]),
			0.02
		)
	);
}

/** A bullfrog. */
export function frog(shape: Shape): void {
	const shell = cut(
		joined(block(1.06, 0.84, 1.02, 2.2), (way) => block(0.98, 0.5, 1.14, 2.4)(way), 0.14),
		[0, -1, 0],
		0.86
	);
	shape.add('shell', whole(shell, 88, 60));
	const smile = (side: number): Spot[] =>
		Array.from({ length: 30 }, (_, step): Spot => {
			const go = step / 29;
			return [side * go * 1.32, -0.2 - 0.05 * Math.cos(go * 4) + go ** 5 * 0.2];
		});
	const lip = [...smile(-1).reverse(), ...smile(1).slice(1)];
	const chin: Grid = [0, 0.25, 0.5, 0.75, 1].map((part) =>
		lip.map(([across, up]) => on(shell, [across, up + (-0.72 - up) * part], 0.012))
	);
	shape
		.add('trim', [chin], { lies: true })
		.add('rubber', trimOn(shell, smile(1), 0.034, 0.026, { closed: false }), { both: true });
	const at: Point = [0.56, 0.72, 0.3];
	const way: Point = [0.3, 0.16, 1];
	shape
		.add('shell', moved(at, whole(block(0.4, 0.42, 0.4), 40, 28)), { both: true })
		.add('rubber', facing([0.62, 0.755, 0.52], way, hoop(0.31, 0.04, 0.05)), { both: true })
		.add('visor', facing([0.62, 0.755, 0.52], way, moved([0, 0.02, 0], lens(0.3, 0.72))), {
			both: true
		})
		.add('rubber', facing([0.675, 0.785, 0.715], way, whole(block(0.055, 0.05, 0.16), 24, 12)), {
			both: true
		})
		.add('rubber', moved(on(shell, [0.13, 0.12], 0), ball(0.035)), { both: true });
	for (const [across, up, size] of [
		[1.5, 0.3, 0.13],
		[1.86, 0.08, 0.09],
		[2.3, 0.42, 0.16],
		[1.32, 0.04, 0.07],
		[0.14, 0.86, 0.1],
		[-0.16, 0.6, 0.07],
		[-1.42, 0.24, 0.1],
		[-1.76, 0.42, 0.14]
	])
		shape.add(
			'trim',
			plate(shell, outline([across, up], size / Math.cos(up), size, { square: 2 }), 0.02, 0.03),
			{
				lies: true
			}
		);
}

/** A burger with everything. */
export function burger(shape: Shape): void {
	const layer = (profile: [number, number][]) => turned(profile, 72);
	shape
		.add(
			'shell',
			layer([
				[0.74, -0.92],
				[0.98, -0.9],
				[1.08, -0.78],
				[1.08, -0.62],
				[1.02, -0.54],
				[0, -0.54]
			])
		)
		.add(
			'rubber',
			layer([
				[0.9, -0.56],
				[1.08, -0.54],
				[1.14, -0.44],
				[1.12, -0.32],
				[1.02, -0.26],
				[0, -0.26]
			])
		)
		.add(
			'visor',
			layer([
				[0.99, -0.28],
				[1.02, -0.1],
				[1.02, 0.08],
				[0.99, 0.22]
			])
		)
		.add(
			'metal',
			layer([
				[0.96, -0.29],
				[1.06, -0.28],
				[1.06, -0.22],
				[1.0, -0.21]
			])
		);
	const leaf = (lift: number): Grid =>
		[0, 0.5, 1].map((part) =>
			curve(145, (go) => {
				const angle = go * TAU;
				const wave = Math.sin(angle * 15) * 0.055 + Math.sin(angle * 7) * 0.03;
				const out = 0.86 + part * 0.36;
				return [
					Math.sin(angle) * out,
					0.25 + lift + part * wave * 1.5 - part * part * 0.05,
					Math.cos(angle) * out
				];
			})
		);
	const [top, under] = [leaf(0.02), leaf(-0.02)];
	shape.add('trim', [top, [...under].reverse(), [top[2], under[2]]]);
	shape.add(
		'shell',
		layer([
			[1.0, 0.27],
			[1.1, 0.32],
			[1.12, 0.44],
			[1.05, 0.66],
			[0.86, 0.89],
			[0.56, 1.06],
			[0.24, 1.13],
			[0, 1.14]
		])
	);
	for (let seed = 0; seed < 46; seed++) {
		const out = Math.sqrt((seed + 0.5) / 46) * 1.02;
		const angle = seed * 2.39996;
		const rise = Math.sqrt(1 - (out / 1.13) ** 2.4);
		const [x, z] = [Math.sin(angle), Math.cos(angle)];
		shape.add(
			'trim',
			facing(
				[x * out, 0.44 + rise * 0.7, z * out],
				[x * out * 0.8, rise, z * out * 0.8],
				whole(block(0.036, 0.024, 0.062), 12, 8)
			)
		);
	}
	for (const across of [-0.5, 0.42, 2.2, 3.9]) {
		const put = (turn: number, y: number, out: number): Point => [
			Math.sin(across + turn) * out,
			y,
			Math.cos(across + turn) * out
		];
		const row = (y: number, out: number, wide: number): Point[] =>
			curve(9, (go) => put((go * 2 - 1) * wide, y, out));
		const face: Grid = [
			row(-0.25, 1.05, 0.34),
			row(-0.28, 1.15, 0.31),
			row(-0.42, 1.175, 0.16),
			row(-0.56, 1.16, 0.01)
		];
		const back: Grid = face.map((points) =>
			points.map(([x, y, z]): Point => [x * 0.97, y - 0.01, z * 0.97])
		);
		shape.add('light', [face, [...back].reverse()], { lies: true });
	}
	shape
		.add(
			'trim',
			bar(
				[
					[0.1, 1.08, 0],
					[0.12, 1.62, 0]
				],
				0.022
			)
		)
		.add('light', moved([0.12, 1.6, 0], ball(0.1)));
}

/** A globe on its stand. */
export function globe(shape: Shape): void {
	const shell = cut(block(1.0, 1.0, 1.0), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 80, 56));
	const land = (middle: Spot, size: number, seed: number) => {
		const edge = Array.from({ length: 30 }, (_, step): Spot => {
			const angle = (step / 30) * TAU;
			const reach =
				size *
				(1 +
					0.28 * Math.sin(angle * 2 + seed) +
					0.2 * Math.sin(angle * 3 + seed * 2.3) +
					0.1 * Math.sin(angle * 7 + seed * 5));
			const up = middle[1] + Math.sin(angle) * reach;
			return [middle[0] + (Math.cos(angle) * reach) / Math.max(0.35, Math.cos(up)), up];
		});
		shape.add('trim', plate(shell, edge, 0.028), { lies: true });
	};
	land([-0.55, 0.72], 0.27, 1);
	land([0.5, 0.68], 0.23, 4);
	land([-1.35, 0.1], 0.33, 2);
	land([1.4, 0.2], 0.34, 5.5);
	land([0.62, -0.5], 0.15, 3);
	land([-0.42, -0.52], 0.13, 7);
	land([2.5, 0.45], 0.36, 6);
	land([-2.4, -0.2], 0.33, 8);
	for (const up of [0.4, 0.95])
		shape.add(
			'rubber',
			trimOn(shell, line([-Math.PI, up], [Math.PI, up], 90).slice(0, -1), 0.007, 0.007)
		);
	for (let across = 0; across < 12; across++)
		shape.add(
			'rubber',
			trimOn(
				shell,
				line([(across / 12) * TAU, -0.7], [(across / 12) * TAU, 1.4], 40),
				0.007,
				0.007,
				{
					closed: false
				}
			)
		);
	visor(shape, shell, outline([0, 0.06], 0.68, 0.2, { square: 2.6 }), 0.06, 0.055);
	mouth(shape, shell, [-0.62], 0.16);
	const lean = 0.3;
	const arm = curve(54, (go): Point => {
		const angle = -lean + 0.02 + go * (Math.PI + 0.1);
		return [Math.sin(angle) * 1.17, Math.cos(angle) * 1.17, 0];
	});
	shape
		.add(
			'metal',
			bar(arm, () => [0.075, 0.03], { square: 5, out: arm })
		)
		.add(
			'metal',
			facing(
				[-Math.sin(lean) * 0.96, Math.cos(lean) * 0.96, 0],
				[-Math.sin(lean), Math.cos(lean), 0],
				HUB,
				1.1
			)
		)
		.add('trim', moved([-Math.sin(lean) * 1.3, Math.cos(lean) * 1.3, 0], ball(0.095)))
		.add(
			'metal',
			turned(
				[
					[0.6, -1.04],
					[0.92, -1.02],
					[0.94, -0.94],
					[0.76, -0.8],
					[0.6, -0.78]
				],
				56
			)
		);
}

/** A top hat and a monocle. */
export function tophat(shape: Shape): void {
	const shell = cut(
		joined(block(0.9, 1.0, 0.98, 2.1), (way) => block(0.6, 0.86, 1.06, 2.6)(way), 0.14),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell));
	const tilted = (grids: Grid[]) => facing([0.02, 0.42, -0.02], [0.13, 1, -0.05], grids);
	shape
		.add(
			'rubber',
			tilted(
				turned(
					[
						[0.8, 0.04],
						[1.22, 0.07],
						[1.32, 0.13],
						[1.3, 0.17],
						[1.2, 0.13],
						[0.84, 0.1],
						[0.79, 0.16],
						[0.76, 0.46],
						[0.8, 0.8],
						[0.84, 0.98],
						[0.8, 1.02],
						[0, 1.02]
					],
					72
				)
			)
		)
		.add(
			'trim',
			tilted(
				turned(
					[
						[0.78, 0.13],
						[0.815, 0.14],
						[0.79, 0.4],
						[0.75, 0.41]
					],
					72
				)
			)
		)
		.add('light', tilted(moved([0.62, 0.28, 0.52], ball(0.085))));
	const eye: Spot = [0.4, 0.04];
	const glass = seated(shell, eye, moved([0, 0.05, 0], lens(0.27, 0.3)));
	shape.add('visor', glass).add('metal', seated(shell, eye, hoop(0.29, 0.035, 0.09)));
	const other = outline([-0.4, 0.04], 0.24, 0.13, { square: 2.4 });
	shape
		.add('visor', plate(shell, other, 0.02, 0.04), { lies: true })
		.add('rubber', trimOn(shell, other, 0.03, 0.045));
	const [from] = [on(shell, [0.68, -0.04], 0.08)];
	for (let link = 0; link < 15; link++) {
		const go = link / 14;
		shape.add(
			'metal',
			moved(
				[
					from[0] + go * 0.14 + Math.sin(go * Math.PI) * 0.12,
					from[1] - go * 0.82,
					from[2] + Math.sin(go * Math.PI) * 0.08 - go * 0.1
				],
				ball(0.028)
			)
		);
	}
	mouth(shape, shell, [-0.46, -0.57], 0.18);
	shape
		.add(
			'trim',
			bar(
				[
					[0.03, -0.86, 1.0],
					[0.2, -0.85, 1.04],
					[0.46, -0.84, 1.0]
				],
				(go) => [0.07 + go * 0.12, 0.05],
				{ square: 4, out: [0, 1, 2].map((): Point => [0, 0, 1]) }
			),
			{ both: true }
		)
		.add('trim', moved([0, -0.86, 1.04], box(0.075, 0.09, 0.075, 4)));
}

/** An anglerfish. Most of it is mouth. */
export function angler(shape: Shape): void {
	const shell = cut(
		joined(
			block(1.02, 1.0, 1.0, 2.05),
			([x, y, z]) => (y < 0.1 ? block(0.96, 0.74, 1.22, 2.3)([x, y, z]) : 0),
			0.22
		),
		[0, -1, 0],
		0.88
	);
	shape.add('shell', whole(shell, 104, 72));
	const gape = corners(
		[
			[-0.86, 0.12],
			[-0.4, 0.0],
			[0.4, 0.0],
			[0.86, 0.12],
			[0.72, -0.34],
			[0.32, -0.52],
			[-0.32, -0.52],
			[-0.72, -0.34]
		],
		9
	);
	shape
		.add('rubber', plate(shell, gape, 0.012), { lies: true })
		.add('trim', trimOn(shell, gape, 0.06, 0.07));
	const needle = turned(
		[
			[0.045, -0.04],
			[0.034, 0.12],
			[0, 0.36]
		],
		10
	);
	for (let one = 0; one < 9; one++) {
		const across = (one - 4) * 0.175;
		const long = 0.62 + 0.38 * Math.abs(Math.sin(one * 2.1));
		const bend = across * across * 0.16;
		shape
			.add(
				'light',
				facing(
					on(shell, [across, -0.48 + bend * 1.7], 0.04),
					[across * 0.2, 1, 0.12],
					needle,
					long * 1.05
				)
			)
			.add(
				'light',
				facing(
					on(shell, [across + 0.07, -0.02 + bend], 0.04),
					[across * 0.2, -1, 0.1],
					needle,
					long * 0.75
				)
			);
	}
	const eye = outline([0.62, 0.44], 0.17, 0.15, { square: 2 });
	shape
		.add('visor', plate(shell, eye, 0.03, 0.1), { lies: true, both: true })
		.add('rubber', trimOn(shell, eye, 0.032, 0.05), { both: true });
	const rod = curve(34, (go) => [
		Math.sin(go * 3) * 0.06,
		0.9 + Math.sin(go * 2.75) * 0.72 - go * 0.16,
		0.2 + go * 1.32
	]);
	const lure = rod[33];
	shape
		.add(
			'trim',
			bar(rod, (go) => [0.075 - go * 0.045, 0.075 - go * 0.045])
		)
		.add('light', moved([lure[0], lure[1] - 0.1, lure[2]], ball(0.17)))
		.add('trim', moved([lure[0], lure[1] + 0.05, lure[2]], ball(0.08)));
	for (const [index, tilt] of [0.5, 0.1, -0.3].entries())
		shape.add(
			'trim',
			blade(
				curve(12, (go) => [
					0.92 + go * 0.56,
					-0.12 + tilt * go * 0.9 - index * 0.06,
					-0.12 - go * 0.36
				]),
				0.13,
				0.03,
				[0, 0.2, 1]
			),
			{ both: true }
		);
	for (let spine = 0; spine < 4; spine++)
		shape.add(
			'trim',
			blade(
				curve(8, (go) => [
					0,
					0.92 - spine * 0.13 + go * (0.42 - spine * 0.05),
					-0.2 - spine * 0.24 - go * 0.24
				]),
				0.1,
				0.03,
				[1, 0, 0]
			)
		);
}

/** A raccoon, already masked. */
export function raccoon(shape: Shape): void {
	const head = block(1.02, 0.96, 0.96, 2.1);
	const snout: Form = ([x, y, z]) => {
		const [c, s] = [Math.cos(-0.26), Math.sin(-0.26)];
		const ahead = z * c - y * s;
		return ahead > 0 ? block(0.4, 0.3, 1.38, 2.1)([x, y * c + z * s, ahead]) : 0;
	};
	const shell = cut(joined(head, snout, 0.34), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 112, 80));
	const mask = corners(
		[
			[0.1, 0.1],
			[0.3, 0.4],
			[0.66, 0.4],
			[1.12, 0.12],
			[1.16, -0.2],
			[0.8, -0.24],
			[0.42, -0.06]
		],
		7
	);
	const eye = outline([0.5, 0.16], 0.16, 0.15, { square: 2 });
	shape
		.add('rubber', plate(shell, mask, 0.02), { lies: true, both: true })
		.add('visor', plate(shell, eye, 0.05, 0.09), { lies: true, both: true })
		.add('metal', trimOn(shell, eye, 0.02, 0.06), { both: true })
		.add(
			'trim',
			trimOn(
				shell,
				corners(
					[
						[0.14, 0.2],
						[0.3, 0.47],
						[0.7, 0.47],
						[1.2, 0.16]
					],
					9
				).slice(0, 28),
				0.055,
				0.022,
				{ closed: false }
			),
			{
				both: true
			}
		)
		.add('rubber', trimOn(shell, line([0, 0.24], [0, 0.98], 22), 0.075, 0.018, { closed: false }))
		.add('rubber', moved(on(shell, [0, -0.16], 0.02), whole(block(0.14, 0.1, 0.1, 2.3), 24, 16)))
		.add(
			'rubber',
			trimOn(shell, line([0, -0.4], [0.42, -0.4], 12), 0.018, 0.014, { closed: false }),
			{ both: true }
		);
	const ear = (size: number, lift: number): Grid[] =>
		facing(
			[0.66, 0.84, 0.02 + lift],
			[0.5, 1, 0],
			whole(block(0.32 * size, 0.38 * size, 0.12, 2.2), 32, 22)
		);
	shape.add('shell', ear(1, 0), { both: true }).add('trim', ear(0.66, 0.09), { both: true });
	for (const [up, long, drop] of [
		[-0.06, 0.52, 0.02],
		[-0.24, 0.58, -0.12],
		[-0.42, 0.5, -0.24]
	])
		shape.add(
			'trim',
			blade(
				curve(10, (go) => [0.86 + go * long, up + go * drop, 0.36 - go * 0.22]),
				0.14,
				0.05,
				[0.2, 0, 1]
			),
			{ both: true }
		);
	for (const up of [-0.2, -0.27, -0.34]) {
		const root = on(shell, [0.24, up - 0.04]);
		shape.add(
			'metal',
			bar(
				curve(8, (go) => [
					root[0] + go * 0.56,
					root[1] - go * (0.02 - up * 0.2) + 0.03,
					root[2] - go * 0.12
				]),
				0.009
			),
			{ both: true }
		);
	}
}

/** A dragon, from the empty part of the map. */
export function dragon(shape: Shape): void {
	const head = block(0.94, 0.96, 1.0, 2.1);
	const snout: Form = ([x, y, z]) => {
		const [c, s] = [Math.cos(-0.22), Math.sin(-0.22)];
		const ahead = z * c - y * s;
		return ahead > 0 ? block(0.56, 0.42, 1.62, 2.8)([x, y * c + z * s, ahead]) : 0;
	};
	const shell = cut(joined(head, snout, 0.26), [0, -1, 0], 0.88);
	shape.add('shell', whole(shell, 128, 88));
	const eye = corners(
		[
			[0.36, 0.2],
			[0.62, 0.42],
			[0.92, 0.42],
			[0.78, 0.22]
		],
		8
	);
	shape
		.add('light', plate(shell, eye, 0.02, 0.05), { lies: true, both: true })
		.add('rubber', trimOn(shell, eye, 0.034, 0.05), { both: true })
		.add(
			'trim',
			trimOn(shell, line([0.2, 0.28], [0.98, 0.56], 18), 0.07, 0.07, { closed: false }),
			{
				both: true
			}
		)
		.add('trim', seated(shell, [0.15, -0.02], hoop(0.075, 0.035, 0.035)), { both: true })
		.add('light', seated(shell, [0.15, -0.02], lens(0.055, 0.4)), { both: true });
	const lips: Spot[] = [
		...line([0, -0.34], [0.3, -0.36], 12),
		...line([0.33, -0.36], [0.98, -0.18], 18)
	];
	shape.add('rubber', trimOn(shell, lips, 0.045, 0.02, { closed: false }), { both: true });
	const fang = turned(
		[
			[0.05, -0.03],
			[0.04, 0.05],
			[0, 0.17]
		],
		10
	);
	for (const [across, size] of [
		[0.1, 1.0],
		[0.24, 1.5],
		[0.42, 0.9],
		[0.6, 0.8],
		[0.76, 0.7]
	]) {
		const up = across < 0.33 ? -0.34 : -0.36 + (across - 0.33) * 0.28;
		shape.add('metal', facing(on(shell, [across, up], 0.02), [0, -1, 0.15], fang, size), {
			both: true
		});
	}
	const horn = curve(34, (go) => [
		0.5 + Math.sin(go * 2) * 0.42,
		0.76 + Math.sin(go * 2.2) * 0.72,
		-0.1 - go * 1.15
	]);
	shape.add(
		'trim',
		bar(horn, (go) => [0.19 * (1 - go) ** 0.8 + 0.012, 0.19 * (1 - go) ** 0.8 + 0.012]),
		{
			both: true
		}
	);
	for (const at of [2, 6, 10])
		shape.add('metal', bar(horn.slice(at, at + 2), 0.2 * (1 - at / 33) ** 0.8 + 0.016), {
			both: true
		});
	for (let spike = 0; spike < 7; spike++) {
		const up = 0.5 + spike * 0.24;
		const from = on(shell, [0, up], -0.04);
		shape.add(
			'trim',
			facing(
				from,
				[0, 1, up > 1.3 ? -0.4 : 0.1],
				turned(
					[
						[0.1, 0],
						[0.07, 0.14],
						[0, 0.34]
					],
					8
				),
				0.75 + Math.sin(spike * 0.5) * 0.35
			)
		);
	}
	for (const [index, tilt] of [0.75, 0.28, -0.22].entries())
		shape.add(
			'trim',
			blade(
				curve(14, (go) => [
					0.84 + go * 0.62,
					0.02 - index * 0.2 + tilt * go * 0.7,
					-0.1 - go * 0.5
				]),
				0.16,
				0.03,
				[0.3, 0.2, 1]
			),
			{ both: true }
		);
	for (let row = 0; row < 3; row++)
		for (let one = 0; one < 4; one++)
			shape.add(
				'trim',
				plate(
					shell,
					outline([1.2 + (one + (row % 2) * 0.5) * 0.3, 0.4 - row * 0.26], 0.12, 0.1, {
						square: 2
					}).filter((_, at) => at % 6 === 0),
					0.02
				),
				{ lies: true, both: true }
			);
	ears(shape, 0.9, -0.1, 0.6);
}
