import type { HelmetId } from '$lib/types/orbitalVelocity';
import {
	bar,
	block,
	corners,
	cut,
	facing,
	fin,
	joined,
	line,
	moved,
	normalOn,
	on,
	outline,
	plate,
	seated,
	Shape,
	trimOn,
	turned,
	whole,
	type Form,
	type Grid,
	type Point,
	type Spot
} from './helmetForms';

/*
 * A helmet is about 1 from its middle to its sides. x is to the right of the picture, y is up and z
 * comes out toward whoever is looking.
 */

const RIVET = turned(
	[
		[0.034, -0.02],
		[0.034, 0.008],
		[0.022, 0.024],
		[0, 0.028]
	],
	10
);

const DISC = turned([
	[0.3, -0.12],
	[0.3, 0.05],
	[0.26, 0.1],
	[0.17, 0.1],
	[0.15, 0.06],
	[0, 0.06]
]);

const HUB = turned(
	[
		[0.13, 0],
		[0.13, 0.1],
		[0.1, 0.13],
		[0, 0.13]
	],
	24
);

/** A short can with a grille, for breathing through. */
const FILTER = {
	can: turned([
		[0.2, -0.15],
		[0.2, 0.16],
		[0.17, 0.2],
		[0.14, 0.2],
		[0.14, 0.16]
	]),
	mesh: turned([
		[0.15, 0.16],
		[0, 0.17]
	]),
	band: turned([
		[0.2, 0.0],
		[0.215, 0.01],
		[0.215, 0.07],
		[0.2, 0.08]
	])
};

const lens = (radius: number, bulge = 0.4) =>
	turned(
		Array.from({ length: 13 }, (_, step): [number, number] => {
			const angle = (step / 12) * (Math.PI / 2);
			return [Math.cos(angle) * radius, Math.sin(angle) * radius * bulge];
		})
	);

const hoop = (radius: number, thick: number, high = thick) =>
	turned([
		[radius - thick, -0.08],
		[radius - thick, high],
		[radius - thick * 0.6, high + thick * 0.5],
		[radius + thick * 0.5, high + thick * 0.5],
		[radius + thick, high],
		[radius + thick, -0.08]
	]);

/** Spots evenly around a circle on a form. */
const around = ([across, up]: Spot, radius: number, count: number): Spot[] =>
	Array.from({ length: count }, (_, index) => {
		const angle = ((index + 0.5) / count) * Math.PI * 2;
		return [across + Math.cos(angle) * radius, up + Math.sin(angle) * radius];
	});

function rivets(shape: Shape, form: Form, spots: Spot[], size = 1): void {
	for (const spot of spots) shape.add('metal', seated(form, spot, RIVET, size));
}

function filter(shape: Shape, form: Form, spot: Spot, way?: Point, size = 1): void {
	const at = on(form, spot);
	const out = way ?? normalOn(form, spot);
	const put = (grids: Grid[]) => facing(at, out, grids, size);
	shape
		.add('rubber', put(FILTER.can), { both: true })
		.add('metal', put(FILTER.mesh), { both: true, lies: true })
		.add('trim', put(FILTER.band), { both: true });
}

function visor(shape: Shape, form: Form, edge: Spot[], bulge: number, rim = 0.05): void {
	shape
		.add('visor', plate(form, edge, 0.02, bulge), { lies: true })
		.add('rubber', trimOn(form, edge, rim * 0.55, rim * 1.1));
}

function standard(shape: Shape): void {
	const shell = cut(
		joined(block(0.98, 1.04, 1.08), (way) => block(0.72, 0.62, 1.12, 3)(way) * 0.93, 0.12),
		[0, -1, 0],
		0.9
	);
	shape.add('shell', whole(shell));
	const edge = outline([0, 0.06], 0.98, 0.42, { square: 3, lean: 0.08, droop: 0.08 });
	visor(shape, shell, edge, 0.07, 0.06);
	shape.add(
		'trim',
		trimOn(
			shell,
			outline([0, 0.055], 1.07, 0.5, { square: 3, lean: 0.08, droop: 0.08 }),
			0.035,
			0.035
		)
	);
	for (const side of [-0.13, 0.13])
		shape.add(
			'trim',
			trimOn(shell, line([side, 0.66], [side * 1.2, 1.2], 20), 0.045, 0.022, { closed: false })
		);
	shape
		.add('trim', facing([0.93, -0.02, -0.05], [1, 0, 0], DISC), { both: true })
		.add('metal', facing([0.98, -0.02, -0.05], [1, 0, 0], HUB), { both: true })
		.add('light', seated(shell, [0.98, 0.72], lens(0.075, 0.6)), { both: true })
		.add('metal', seated(shell, [0.98, 0.72], hoop(0.085, 0.02, 0.015)), { both: true })
		.add('rubber', plate(shell, outline([0, -0.68], 0.3, 0.09, { square: 5 }), 0.03), {
			lies: true
		});
	for (const across of [-0.18, -0.06, 0.06, 0.18])
		shape.add(
			'metal',
			trimOn(shell, line([across, -0.74], [across, -0.62], 6), 0.02, 0.05, { closed: false })
		);
	shape.add(
		'metal',
		bar(
			[
				[-0.98, 0.2, -0.15],
				[-1.02, 0.7, -0.2],
				[-1.05, 1.32, -0.26]
			],
			(at) => [0.024 - at * 0.012, 0.024 - at * 0.012]
		)
	);
	shape.add('light', moved([-1.05, 1.34, -0.26], whole(block(0.035, 0.035, 0.035), 16, 10)));
}

function fishbowl(shape: Shape): void {
	const globe = cut(block(1.12, 1.12, 1.12), [0, -1, 0], 0.86);
	shape.add('visor', whole(globe, 96, 64));
	shape
		.add(
			'shell',
			turned(
				[
					[0.7, -1.0],
					[0.96, -1.0],
					[1.0, -0.94],
					[1.0, -0.72],
					[0.95, -0.66],
					[0.84, -0.64]
				],
				64
			)
		)
		.add(
			'trim',
			turned(
				[
					[1.0, -0.9],
					[1.035, -0.88],
					[1.035, -0.79],
					[1.0, -0.77]
				],
				64
			)
		);
	for (let step = 0; step < 12; step++) {
		const angle = ((step + 0.5) / 12) * Math.PI * 2;
		const out: Point = [Math.sin(angle), 0, Math.cos(angle)];
		shape.add('metal', facing([out[0] * 1.03, -0.835, out[2] * 1.03], out, RIVET));
	}
	// A band over the top, with a lamp on each side of it.
	shape
		.add(
			'shell',
			trimOn(
				globe,
				[
					...line([Math.PI / 2, -0.6], [Math.PI / 2, Math.PI / 2 - 0.02], 30),
					...line([-Math.PI / 2, Math.PI / 2 - 0.02], [-Math.PI / 2, -0.6], 30)
				],
				0.1,
				0.045,
				{ closed: false, square: 5 }
			)
		)
		.add('shell', facing([1.1, 0.12, 0], [1, 0, 0], DISC, 0.8), { both: true })
		.add('trim', facing([1.13, 0.12, 0], [1, 0, 0], HUB), { both: true })
		.add(
			'shell',
			facing(
				[0.86, 0.86, 0.02],
				[0, 0, 1],
				turned(
					[
						[0, -0.2],
						[0.1, -0.18],
						[0.14, -0.05],
						[0.15, 0.16],
						[0.12, 0.16]
					],
					28
				)
			),
			{ both: true }
		)
		.add('light', facing([0.86, 0.86, 0.14], [0, 0, 1], lens(0.125, 0.45)), { both: true });
}

function welder(shape: Shape): void {
	let shell: Form = block(1.02, 1.08, 1.1, 2.6);
	const planes: [Point, number][] = [
		[[0, 0.12, 1], 0.96],
		[[0, 0.95, 0.75], 0.98],
		[[0.85, 0.05, 0.75], 0.9],
		[[-0.85, 0.05, 0.75], 0.9],
		[[0.7, 0.85, 0.35], 0.95],
		[[-0.7, 0.85, 0.35], 0.95],
		[[0.5, -0.65, 0.85], 0.88],
		[[-0.5, -0.65, 0.85], 0.88],
		[[1, 0, -0.1], 0.94],
		[[-1, 0, -0.1], 0.94],
		[[0, 1, -0.1], 1.0],
		[[0, 0.5, -1], 1.0],
		[[0, -1, 0], 0.9]
	];
	for (const [way, distance] of planes) shell = cut(shell, way, distance, 0.025);
	shape.add('shell', whole(shell, 144, 96));
	const slit = corners(
		[
			[-0.7, 0.2],
			[0.7, 0.2],
			[0.62, 0.02],
			[0.14, -0.02],
			[-0.14, -0.02],
			[-0.62, 0.02]
		],
		14
	);
	visor(shape, shell, slit, 0, 0.07);
	shape.add(
		'trim',
		trimOn(
			shell,
			corners(
				[
					[-0.84, 0.31],
					[0.84, 0.31],
					[0.74, -0.07],
					[0.18, -0.12],
					[-0.18, -0.12],
					[-0.74, -0.07]
				],
				14
			),
			0.03,
			0.04,
			{ square: 4 }
		)
	);
	for (const up of [-0.32, -0.43, -0.54])
		shape.add(
			'rubber',
			trimOn(shell, line([0.12, up], [0.36, up + 0.02], 8), 0.022, 0.018, { closed: false }),
			{ both: true }
		);
	shape.add(
		'trim',
		trimOn(shell, line([0, 0.42], [0, 1.4], 30), 0.07, 0.035, { closed: false, square: 6 })
	);
	rivets(
		shape,
		shell,
		[
			[-0.3, 0.5],
			[0.3, 0.5],
			[-0.62, -0.32],
			[0.62, -0.32],
			[-1.15, 0.36],
			[1.15, 0.36],
			[-1.15, -0.3],
			[1.15, -0.3]
		],
		1.2
	);
	filter(shape, shell, [0.8, -0.62], [0.75, -0.35, 0.7]);
	shape
		.add('metal', facing([0.92, 0.1, -0.12], [1, 0, 0], DISC, 0.9), { both: true })
		.add('trim', facing([0.96, 0.1, -0.12], [1, 0, 0], HUB), { both: true });
}

function bucket(shape: Shape): void {
	shape
		.add(
			'shell',
			turned(
				[
					[0.8, -1.0],
					[0.92, -0.98],
					[0.94, -0.5],
					[0.92, 0.1],
					[0.88, 0.72],
					[0.84, 0.86],
					[0.78, 0.92],
					[0, 0.98]
				],
				72
			)
		)
		.add(
			'trim',
			turned(
				[
					[0.88, 0.62],
					[0.925, 0.64],
					[0.915, 0.76],
					[0.87, 0.78]
				],
				72
			)
		)
		.add(
			'trim',
			turned(
				[
					[0.92, -1.0],
					[0.985, -0.98],
					[0.985, -0.84],
					[0.93, -0.82]
				],
				72
			)
		);
	const side = (angle: number, y: number, out = 0): Point => {
		const radius = 0.94 - Math.max(0, y + 0.5) * 0.048 + out;
		return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
	};
	const outFrom = (angle: number): Point => [Math.sin(angle), 0, Math.cos(angle)];
	const strip = (from: Spot, to: Spot, wide: number, high: number): Grid[] => {
		const spots = line(from, to, 28);
		return bar(
			spots.map(([angle, y]) => side(angle, y)),
			() => [wide, high],
			{ square: 7, out: spots.map(([angle]) => outFrom(angle)) }
		);
	};
	shape
		.add('trim', strip([-1.12, 0.2], [1.12, 0.2], 0.17, 0.035))
		.add('trim', strip([0, 0.62], [0, -0.86], 0.09, 0.042))
		.add('visor', strip([-0.98, 0.21], [-0.1, 0.21], 0.07, 0.052))
		.add('visor', strip([0.1, 0.21], [0.98, 0.21], 0.07, 0.052));
	for (const y of [-0.2, -0.36, -0.52, -0.68])
		for (const angle of [0.28, 0.46, 0.64])
			shape.add(
				'rubber',
				facing(
					side(angle, y - (angle - 0.28) * 0.1),
					outFrom(angle),
					turned(
						[
							[0.045, -0.02],
							[0.045, 0.008],
							[0, 0.01]
						],
						14
					)
				),
				{ both: true }
			);
	for (let step = 0; step < 16; step++) {
		const angle = (step / 16) * Math.PI * 2 + 0.1;
		for (const [y, out] of [
			[0.7, 0.035],
			[-0.91, 0.03]
		])
			shape.add('metal', facing(side(angle, y, out), outFrom(angle), RIVET));
	}
	for (const y of [0.44, -0.08, -0.4, -0.72])
		shape.add('metal', facing(side(0, y, 0.035), [0, 0, 1], RIVET));
	shape.add('metal', facing([0.94, -0.12, -0.1], [1, 0, 0], HUB, 1.4), { both: true }).add(
		'metal',
		bar(
			[
				[0, 0.96, 0.2],
				[0, 1.14, 0.17],
				[0, 1.2, 0],
				[0, 1.14, -0.17],
				[0, 0.96, -0.2]
			],
			0.045
		)
	);
}

function wasp(shape: Shape): void {
	const shell = cut(
		joined(block(0.92, 1.05, 1.08, 2.2), (way) => block(0.42, 1.1, 1.1, 2)(way) * 1.02, 0.1),
		[0, -1, 0],
		0.92
	);
	shape.add('shell', whole(shell));
	const eye = outline([0.62, 0.2], 0.44, 0.52, { square: 2.1, lean: 0.2, droop: -0.12 });
	shape
		.add('visor', plate(shell, eye, 0.04, 0.24), { lies: true, both: true })
		.add('trim', trimOn(shell, eye, 0.04, 0.06), { both: true })
		.add('trim', trimOn(shell, line([0, 0.3], [0, 1.45], 34), 0.075, 0.03, { closed: false }))
		.add(
			'rubber',
			plate(
				shell,
				corners(
					[
						[-0.24, -0.3],
						[0.24, -0.3],
						[0.32, -0.74],
						[-0.32, -0.74]
					],
					10
				),
				0.05
			),
			{ lies: true }
		);
	for (const up of [-0.4, -0.52, -0.64])
		shape.add(
			'metal',
			trimOn(shell, line([-0.2, up], [0.2, up], 10), 0.022, 0.075, { closed: false })
		);
	filter(shape, shell, [0.62, -0.66], [0.55, -0.45, 0.75]);
	const feeler: Point[] = Array.from({ length: 20 }, (_, step) => {
		const at = step / 19;
		return [0.3 + at * 0.42 + at * at * 0.16, 0.92 + Math.sin(at * 2.1) * 0.55, 0.42 + at * 0.42];
	});
	shape
		.add(
			'rubber',
			seated(
				shell,
				[0.4, 1.0],
				turned(
					[
						[0.09, -0.05],
						[0.09, 0.05],
						[0.05, 0.1],
						[0, 0.1]
					],
					20
				)
			),
			{ both: true }
		)
		.add(
			'metal',
			bar(feeler, (at) => [0.032 - at * 0.014, 0.032 - at * 0.014]),
			{ both: true }
		)
		.add('light', moved(feeler[19], whole(block(0.062, 0.062, 0.062), 20, 12)), { both: true });
	for (const up of [-0.1, 0.14, 0.38])
		shape.add(
			'trim',
			trimOn(shell, line([1.45, up], [2.6, up + 0.1], 20), 0.05, 0.024, { closed: false }),
			{ both: true }
		);
}

function diver(shape: Shape): void {
	const shell = cut(block(1.04, 1.06, 1.04, 2.1), [0, -1, 0], 0.84);
	shape.add('shell', whole(shell));
	const port = (spot: Spot, size: number, bars: boolean, both = false) => {
		const put = (grids: Grid[]) => seated(shell, spot, grids, size);
		const options = { both };
		shape
			.add(
				'trim',
				put(
					turned(
						[
							[0.5, -0.2],
							[0.5, 0.06],
							[0.46, 0.1],
							[0.38, 0.1],
							[0.36, 0.04]
						],
						48
					)
				),
				options
			)
			.add('visor', put(moved([0, 0.03, 0], lens(0.38, 0.3))), options);
		for (let step = 0; step < 8; step++) {
			const angle = ((step + 0.5) / 8) * Math.PI * 2;
			const at: Point = [Math.sin(angle) * 0.43, 0.09, Math.cos(angle) * 0.43];
			shape.add(
				'metal',
				put(
					moved(
						at,
						turned(
							[
								[0.05, -0.02],
								[0.05, 0.03],
								[0.03, 0.05],
								[0, 0.05]
							],
							6
						)
					)
				),
				options
			);
		}
		if (!bars) return;
		for (const across of [-0.13, 0.13]) {
			const reach = Math.sqrt(0.38 ** 2 - across ** 2);
			const path: Point[] = Array.from({ length: 9 }, (_, step) => {
				const along = (step / 8) * 2 - 1;
				return [across, 0.09 + 0.09 * (1 - along * along), along * reach];
			});
			shape.add('trim', put(bar(path, 0.024)), options).add(
				'trim',
				put(
					bar(
						path.map(([x, y, z]): Point => [z, y, x]),
						0.024
					)
				),
				options
			);
		}
	};
	port([0, 0.02], 1.1, false);
	port([1.22, 0.06], 0.74, true, true);
	port([0, 0.98], 0.52, true);
	shape
		.add(
			'trim',
			turned(
				[
					[0.8, -1.0],
					[1.0, -1.0],
					[1.04, -0.95],
					[1.04, -0.84],
					[0.98, -0.78],
					[0.8, -0.74]
				],
				64
			)
		)
		.add(
			'metal',
			turned(
				[
					[1.03, -0.93],
					[1.06, -0.92],
					[1.06, -0.87],
					[1.03, -0.86]
				],
				64
			)
		);
	for (let step = 0; step < 14; step++) {
		const angle = ((step + 0.5) / 14) * Math.PI * 2;
		shape.add(
			'metal',
			moved(
				[Math.sin(angle) * 0.93, -0.79, Math.cos(angle) * 0.93],
				turned(
					[
						[0.045, -0.04],
						[0.045, 0.05],
						[0.025, 0.075],
						[0, 0.075]
					],
					6
				)
			)
		);
	}
	const hose: Point[] = Array.from({ length: 48 }, (_, step) => {
		const at = step / 47;
		const angle = 0.3 + at * 2.5;
		return [
			0.72 + Math.sin(angle) * 0.62,
			0.42 - at * 1.75 + Math.sin(at * 3.1) * 0.2,
			-0.72 + at * 0.45
		];
	});
	shape.add('metal', facing([0.68, 0.45, -0.68], [1, 0.4, -0.5], HUB, 1.3), { both: true }).add(
		'rubber',
		bar(hose, (at) => {
			const rib = 0.085 + 0.012 * Math.sin(at * 150);
			return [rib, rib];
		}),
		{ both: true }
	);
}

function rally(shape: Shape): void {
	/** Goes from 0 to 1 between two values. */
	const ease = (from: number, to: number, value: number) => {
		const part = Math.max(0, Math.min(1, (value - from) / (to - from)));
		return part * part * (3 - 2 * part);
	};
	const chin: Form = (way) =>
		block(0.66, 0.8, 1.44, 2.5)(way) * ease(0.02, -0.34, way[1]) * ease(-0.1, 0.5, way[2]);
	const shell = cut(joined(block(0.96, 1.06, 1.1, 2.1), chin, 0.22), [0, -1, 0], 0.86);
	shape.add('shell', whole(shell, 110, 72));
	const eyes = outline([0, 0.16], 0.92, 0.33, { square: 3.2, lean: 0.1, droop: 0.06 });
	shape.add(
		'rubber',
		plate(shell, outline([0, 0.16], 1.04, 0.43, { square: 3.4, lean: 0.1, droop: 0.06 }), 0.02),
		{ lies: true }
	);
	visor(shape, shell, eyes, 0.08, 0.075);
	// The peak: a bent sheet held up by three pins.
	const sheet = (lift: number): Grid =>
		Array.from({ length: 15 }, (_, row) => {
			const out = row / 14;
			return Array.from({ length: 25 }, (_, column): Point => {
				const across = (column / 24) * 2 - 1;
				const wide = 0.86 - out * 0.2 - out ** 6 * 0.1;
				return [
					across * wide,
					0.94 -
						across * across * (0.42 - out * 0.16) +
						out * 0.2 +
						lift +
						(Math.abs(across) < 0.24 ? 0.035 : 0),
					0.42 + out * 1.12 - across * across * 0.25
				];
			});
		});
	const [top, under] = [sheet(0.03), sheet(-0.02)];
	const side = (at: (grid: Grid) => Point[]): Grid => [at(top), at(under)];
	shape.add('trim', [
		top,
		[...under].reverse(),
		side((grid) => grid[14]).reverse(),
		side((grid) => grid[0]),
		side((grid) => grid.map((row) => row[0])).reverse(),
		side((grid) => grid.map((row) => row[24]))
	]);
	for (const across of [-0.95, 0, 0.95]) rivets(shape, shell, [[across, across ? 0.62 : 0.9]], 2);
	for (const [across, up] of [
		[0.14, -0.46],
		[0.3, -0.44]
	] as Spot[])
		shape.add(
			'rubber',
			plate(
				shell,
				corners(
					[
						[across - 0.055, up + 0.09],
						[across + 0.055, up + 0.1],
						[across + 0.03, up - 0.1],
						[across - 0.04, up - 0.1]
					],
					8
				),
				0.012
			),
			{ lies: true, both: true }
		);
	shape
		.add(
			'trim',
			plate(
				shell,
				corners(
					[
						[0.62, -0.26],
						[1.5, -0.08],
						[1.75, -0.34],
						[0.7, -0.48]
					],
					14
				),
				0.02
			),
			{ lies: true, both: true }
		)
		.add(
			'trim',
			trimOn(shell, line([1.25, 0.25], [2.5, 0.45], 24), 0.07, 0.02, { closed: false }),
			{ both: true }
		)
		.add(
			'rubber',
			trimOn(shell, line([1.0, 0.14], [3.2, 0.14], 40), 0.11, 0.028, { closed: false, square: 6 }),
			{ both: true }
		)
		.add('metal', facing([0.9, 0.42, 0.3], [1, 0.35, 0.3], HUB, 0.8), { both: true });
}

function parade(shape: Shape): void {
	const shell = cut(
		joined(block(0.95, 1.06, 1.06, 2.1), (way) => block(0.6, 0.86, 1.14, 2.6)(way) * 0.97, 0.14),
		[0, -1, 0],
		0.92
	);
	shape.add('shell', whole(shell));
	const slot: Spot[] = [
		[-0.82, 0.3],
		[0, 0.22],
		[0.82, 0.3],
		[0.76, 0.02],
		[0.17, -0.1],
		[0.12, -0.72],
		[-0.12, -0.72],
		[-0.17, -0.1],
		[-0.76, 0.02]
	];
	const edge = corners(slot, 12);
	const across = corners(
		[
			[-0.82, 0.3],
			[0, 0.22],
			[0.82, 0.3],
			[0.76, 0.02],
			[0.17, -0.1],
			[-0.17, -0.1],
			[-0.76, 0.02]
		],
		12
	);
	const down = corners(
		[
			[-0.17, 0],
			[0.17, 0],
			[0.17, -0.1],
			[0.12, -0.72],
			[-0.12, -0.72],
			[-0.17, -0.1]
		],
		12
	);
	shape
		.add('visor', plate(shell, across, 0.02), { lies: true })
		.add('visor', plate(shell, down, 0.0205), { lies: true })
		.add('trim', trimOn(shell, edge, 0.045, 0.065, { square: 4 }))
		.add(
			'trim',
			plate(
				shell,
				corners(
					[
						[0.3, -0.34],
						[0.95, -0.2],
						[1.1, -0.72],
						[0.34, -0.78]
					],
					12
				),
				0.035
			),
			{ lies: true, both: true }
		)
		.add('metal', facing([0.9, 0.12, -0.05], [1, 0, 0], DISC, 0.85), { both: true })
		.add('trim', facing([0.94, 0.12, -0.05], [1, 0, 0], HUB), { both: true });
	rivets(
		shape,
		shell,
		[
			[0.42, -0.42],
			[0.88, -0.32],
			[0.98, -0.66],
			[0.44, -0.7],
			[-0.42, -0.42],
			[-0.88, -0.32],
			[-0.98, -0.66],
			[-0.44, -0.7]
		],
		0.8
	);
	// The brush stands in a rail, as tufts side by side.
	const ridge = (angle: number, out: number): Point => [
		0,
		Math.sin(angle) * (1.05 + out),
		Math.cos(angle) * (1.07 + out)
	];
	const rail = Array.from({ length: 36 }, (_, step) => ridge(0.72 + (step / 35) * 2.2, 0.02));
	shape.add(
		'metal',
		bar(rail, () => [0.1, 0.06], { square: 5, out: rail })
	);
	for (let tuft = 0; tuft < 34; tuft++) {
		const at = tuft / 33;
		const angle = 0.76 + at * 2.12;
		const high = 0.34 + 0.12 * Math.sin(at * Math.PI) + 0.02 * Math.sin(tuft * 2.4);
		const half = 0.034;
		shape.add(
			'trim',
			fin(
				[
					[ridge(angle - half, 0.05)[2], ridge(angle - half, 0.05)[1]],
					[ridge(angle - half * 1.1, high)[2], ridge(angle - half * 1.1, high)[1]],
					[ridge(angle, high + 0.02)[2], ridge(angle, high + 0.02)[1]],
					[ridge(angle + half * 1.1, high)[2], ridge(angle + half * 1.1, high)[1]],
					[ridge(angle + half, 0.05)[2], ridge(angle + half, 0.05)[1]]
				],
				0.085 + 0.012 * (tuft % 2),
				0.07
			)
		);
	}
}

function test(shape: Shape): void {
	const shell = cut(block(1.1, 0.94, 0.92, 7), [0, -1, 0], 0.86);
	shape.add('shell', whole(shell, 120, 80));
	const flat = (wide: number, high: number, square: number, z: number, bulge = 0): Grid =>
		Array.from({ length: 25 }, (_, row) => {
			const y = (row / 24) * 2 - 1;
			return Array.from({ length: 33 }, (_, column): Point => {
				const x = (column / 32) * 2 - 1;
				// Pulls a square grid into a rounded one.
				const pull =
					(Math.abs(x) ** square + Math.abs(y) ** square) ** (-1 / square) *
					Math.max(Math.abs(x), Math.abs(y));
				const part = Number.isFinite(pull) ? pull : 1;
				return [
					-0.16 + x * part * wide,
					0.06 + y * part * high,
					z + bulge * (1 - x * x) * (1 - y * y)
				];
			});
		});
	const loop = Array.from({ length: 72 }, (_, step): Point => {
		const angle = (step / 72) * Math.PI * 2;
		const part = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / 6);
		return [-0.16 + part(Math.cos(angle)) * 0.76, 0.06 + part(Math.sin(angle)) * 0.67, 0.92];
	});
	shape.add('screen', [flat(0.74, 0.65, 6, 0.935, 0.07)], { lies: true }).add(
		'trim',
		bar(loop, () => [0.07, 0.075], { closed: true, square: 4, out: loop.map(() => [0, 0, 1]) })
	);
	const knob = turned(
		[
			[0.1, -0.02],
			[0.1, 0.07],
			[0.08, 0.1],
			[0, 0.1]
		],
		24
	);
	for (const y of [0.5, 0.2]) {
		shape.add('metal', facing([0.85, y, 0.91], [0, 0, 1], knob)).add(
			'trim',
			facing(
				[0.85, y, 0.98],
				[0, 0, 1],
				fin(
					[
						[-0.02, 0],
						[0.02, 0],
						[0.02, 0.06],
						[-0.02, 0.06]
					],
					0.08
				)
			)
		);
	}
	for (const y of [-0.1, -0.2, -0.3, -0.4])
		shape.add(
			'rubber',
			bar(
				[
					[0.75, y, 0.91],
					[0.95, y, 0.91]
				],
				() => [0.02, 0.025]
			)
		);
	shape.add('light', facing([0.85, -0.58, 0.9], [0, 0, 1], lens(0.045, 0.7)));
	shape.add(
		'trim',
		turned(
			[
				[0.26, 0.86],
				[0.26, 0.97],
				[0.2, 1.03],
				[0, 1.05]
			],
			36
		)
	);
	for (const side of [-1, 1]) {
		const tip: Point = [side * 0.66, 1.56, -0.12];
		shape
			.add(
				'metal',
				bar([[side * 0.08, 1.0, 0], [side * 0.37, 1.28, -0.06], tip], (at) => [
					0.03 - at * 0.012,
					0.03 - at * 0.012
				])
			)
			.add('trim', moved(tip, whole(block(0.055, 0.055, 0.055), 20, 12)));
	}
	for (const y of [0.45, 0.25, 0.05, -0.15, -0.35])
		shape.add(
			'rubber',
			bar(
				[
					[1.09, y, -0.42],
					[1.09, y, 0.42]
				],
				() => [0.03, 0.025],
				{ square: 4 }
			),
			{ both: true }
		);
}

function heron(shape: Shape): void {
	const shell = cut(block(0.93, 1.04, 1.02, 2.1), [0, -1, 0], 0.9);
	shape.add('shell', whole(shell));
	const beak: Point[] = Array.from({ length: 30 }, (_, step) => {
		const at = step / 29;
		return [0, -0.16 - at * 0.1 - at ** 2.4 * 0.62, 0.7 + at * 1.5 - at ** 4 * 0.12];
	});
	const taper = (at: number): [number, number] => {
		const part = Math.sqrt(Math.max(0, 1 - at ** 5)) * (1 - at * 0.74);
		return [0.43 * part, 0.4 * part];
	};
	shape.add('trim', bar(beak, taper, { square: 2.3 }));
	for (const [start, end] of [
		[5, 7],
		[12, 13],
		[18, 19]
	]) {
		const ring = beak.slice(start, end + 1);
		shape.add(
			'metal',
			bar(
				ring,
				(at) =>
					taper((start + at * (end - start)) / 29).map((size) => size + 0.02) as [number, number],
				{ square: 2.3 }
			)
		);
	}
	for (let step = 8; step < 12; step += 1.4) {
		const at = beak[Math.round(step)];
		const [wide] = taper(Math.round(step) / 29);
		shape.add(
			'rubber',
			moved([wide * 0.93, at[1] - 0.02, at[2]], whole(block(0.045, 0.045, 0.03), 14, 10)),
			{ both: true }
		);
	}
	const eye: Spot = [0.52, 0.24];
	shape
		.add(
			'metal',
			seated(
				shell,
				eye,
				turned(
					[
						[0.33, -0.15],
						[0.33, 0.1],
						[0.29, 0.15],
						[0.23, 0.15],
						[0.22, 0.09]
					],
					40
				)
			),
			{ both: true }
		)
		.add('visor', seated(shell, eye, moved([0, 0.08, 0], lens(0.235, 0.42))), { both: true })
		.add('trim', trimOn(shell, line([0, 0.32], [0, 1.45], 34), 0.028, 0.03, { closed: false }))
		.add(
			'rubber',
			trimOn(shell, line([0.9, 0.24], [3.2, 0.3], 44), 0.085, 0.03, { closed: false, square: 6 }),
			{ both: true }
		)
		.add('metal', trimOn(shell, outline([1.75, 0.27], 0.09, 0.15, { square: 6 }), 0.018, 0.05), {
			both: true
		});
	rivets(
		shape,
		shell,
		around(eye, 0.47, 10).filter(([across, up]) => up > -0.02 && across > 0.12),
		0.7
	);
	rivets(
		shape,
		shell,
		around([-eye[0], eye[1]], 0.47, 10).filter(([across, up]) => up > -0.02 && across < -0.12),
		0.7
	);
}

const DESIGNS: Record<HelmetId, (shape: Shape) => void> = {
	standard,
	fishbowl,
	welder,
	bucket,
	wasp,
	diver,
	rally,
	parade,
	test,
	heron
};

/** The corners of a helmet's triangles, `STRIDE` floats each. */
export function helmetShape(id: HelmetId): Float32Array {
	const shape = new Shape();
	DESIGNS[id](shape);
	return new Float32Array(shape.corners);
}

/** Half the width and depth of the suit at each height, from the neck down. */
const BODY: [y: number, wide: number, deep: number][] = [
	[-0.86, 0.66, 0.62],
	[-1.02, 0.74, 0.68],
	[-1.14, 0.92, 0.73],
	[-1.26, 1.24, 0.78],
	[-1.42, 1.52, 0.83],
	[-1.65, 1.68, 0.88],
	[-2.0, 1.7, 0.92],
	[-2.5, 1.6, 0.9],
	[-3.0, 1.5, 0.86]
];
const BODY_SQUARE = 2.5;

function bodyAt(y: number): [wide: number, deep: number] {
	const next = Math.max(
		1,
		BODY.findIndex(([at]) => at <= y)
	);
	const [[from, wide, deep], [to, wider, deeper]] = [BODY[next - 1], BODY[next]];
	const part = (y - from) / (to - from);
	const smooth = part * part * (3 - 2 * part);
	return [wide + (wider - wide) * smooth, deep + (deeper - deep) * smooth];
}

/** The front of the suit. */
function chest(x: number, y: number, lift = 0): Point {
	const [wide, deep] = bodyAt(y);
	const part = 1 - Math.min(1, Math.abs(x) / wide) ** BODY_SQUARE;
	return [x, y, deep * part ** (1 / BODY_SQUARE) + lift];
}

/** The shoulders that every helmet sits on. */
export function shouldersShape(): Float32Array {
	const shape = new Shape();
	const rows = Array.from({ length: 41 }, (_, step) => -0.86 - (step / 40) * 2.1);
	shape.add('suit', [
		rows.map((y) => {
			const [wide, deep] = bodyAt(y);
			return Array.from({ length: 73 }, (_, step): Point => {
				const angle = (step / 72) * Math.PI * 2;
				const part = (value: number) => Math.sign(value) * Math.abs(value) ** (2 / BODY_SQUARE);
				return [part(Math.sin(angle)) * wide, y, part(Math.cos(angle)) * deep];
			});
		})
	]);
	shape
		.add(
			'rubber',
			turned(
				[
					[0.7, -0.8],
					[0.8, -0.84],
					[0.83, -0.9],
					[0.79, -0.95],
					[0.86, -1.0],
					[0.83, -1.06],
					[0.9, -1.1],
					[0.8, -1.2]
				],
				60
			)
		)
		.add(
			'trim',
			turned(
				[
					[0.84, -1.0],
					[0.98, -1.02],
					[1.02, -1.08],
					[1.02, -1.17],
					[0.96, -1.22],
					[0.8, -1.24]
				],
				60
			)
		);
	for (const x of [0.32, 0.86])
		shape.add(
			'metal',
			facing(
				[x, -1.12, Math.sqrt(1.02 ** 2 - x ** 2)],
				[x, 0, Math.sqrt(1.02 ** 2 - x ** 2)],
				RIVET,
				1.3
			),
			{ both: true }
		);

	// Pads over the shoulders, arms below them.
	const pad = cut(block(0.62, 0.52, 0.78, 2.3), [-0.35, -1, 0], 0.16, 0.04);
	const place = (grids: Grid[]) => facing([1.6, -1.6, 0], [0.3, 1, 0], grids);
	shape
		.add('suit', moved([1.72, -2.3, 0], whole(block(0.5, 1.1, 0.62), 40, 28)), { both: true })
		.add('shell', place(whole(pad, 64, 44)), { both: true })
		.add(
			'trim',
			place(trimOn(pad, line([-1.7, 0.12], [1.7, 0.12], 40), 0.05, 0.022, { closed: false })),
			{ both: true }
		);

	const strap = (x: number) => {
		const path = Array.from({ length: 30 }, (_, step) =>
			chest(x + 0.1 * (step / 29), -1.27 - (step / 29) * 1.6)
		);
		return bar(path, () => [0.12, 0.03], { square: 6, out: path.map(() => [0, 0.25, 1]) });
	};
	shape.add('rubber', strap(0.62), { both: true });
	for (const y of [-1.72])
		shape.add('metal', moved(chest(0.655, y, 0.03), whole(block(0.16, 0.1, 0.05, 6), 24, 16)), {
			both: true
		});

	const unitAt = chest(0, -1.92, 0.04);
	shape
		.add('shell', moved(unitAt, whole(block(0.38, 0.24, 0.12, 7), 48, 32)))
		.add(
			'rubber',
			moved([-0.13, unitAt[1] + 0.02, unitAt[2] + 0.1], whole(block(0.17, 0.13, 0.03, 8), 24, 16))
		);
	for (const [index, y] of [0.1, 0.02, -0.06].entries())
		shape.add(
			index === 1 ? 'light' : 'metal',
			facing([0.16, unitAt[1] + y, unitAt[2] + 0.115], [0, 0, 1], lens(0.03, 0.6))
		);
	shape.add(
		'trim',
		facing(
			[0.27, unitAt[1] + 0.02, unitAt[2] + 0.11],
			[0, 0, 1],
			turned(
				[
					[0.055, -0.02],
					[0.055, 0.04],
					[0.04, 0.055],
					[0, 0.055]
				],
				20
			)
		)
	);
	for (const side of [-1, 1]) {
		const hose = Array.from({ length: 40 }, (_, step): Point => {
			const at = step / 39;
			const x = side * (0.38 + Math.sin(at * Math.PI) * 0.1 + at * 0.06);
			const y = -1.86 + at * 0.72;
			return chest(x, y, 0.05 + 0.08 * Math.sin(at * Math.PI));
		});
		shape.add(
			'rubber',
			bar(hose, (at) => {
				const rib = 0.055 + 0.008 * Math.sin(at * 130);
				return [rib, rib];
			})
		);
	}
	return new Float32Array(shape.corners);
}
