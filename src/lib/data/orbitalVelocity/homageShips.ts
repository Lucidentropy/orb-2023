import type { ModelPart, RingPart } from '$lib/types/orbitalVelocity';
import {
	block,
	bothSides,
	canopy,
	cannon,
	drive,
	GLASS,
	lathe,
	mast,
	MIRROR,
	pair,
	plate,
	ribs,
	ROUND,
	sideLights,
	slab,
	vents,
	windows,
	wing,
	type ShipDesign
} from './shipParts';
import {
	add,
	beam,
	cross,
	minus,
	sheet,
	solid,
	spike,
	unit,
	type More,
	type Paint,
	type Point
} from './solidParts';

const FINE = { closeUp: true } as const;

/** A repeatable scatter of numbers from 0 to 1. */
function scatter(seed: number): () => number {
	let step = 0;
	return () => {
		const value = Math.sin((seed * 91.7 + ++step) * 78.233) * 43758.5453;
		return value - Math.floor(value);
	};
}

/** A ball along y, as a lathe profile. */
const ball = (y: number, r: number, steps = 16): [number, number][] =>
	Array.from({ length: steps + 1 }, (_, i) => {
		const angle = Math.PI * (1 - i / steps);
		return [y + Math.cos(angle) * r, Math.sin(angle) * r];
	});

/** Corners in a circle around `at`, facing along `normal`. */
function circle(at: Point, normal: Point, r: number, sides = 10): Point[] {
	const n = unit(normal);
	const side = unit(cross(n, Math.abs(n[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]));
	const up = cross(n, side);
	return Array.from({ length: sides }, (_, i) => {
		const angle = (i / sides) * Math.PI * 2;
		return add(add(at, side, Math.cos(angle) * r), up, Math.sin(angle) * r);
	});
}

/** A round piece from `a` to `b` at any angle. A `to` of 0 makes it a cone. */
const drum = (
	color: Paint,
	a: Point,
	b: Point,
	from: number,
	to = from,
	more: More = {},
	sides = 10
) => solid(color, circle(a, minus(b, a), from, sides), circle(b, minus(b, a), to, sides), more);

/** A thin hoop at any angle. */
function hoop(
	color: Paint,
	at: Point,
	normal: Point,
	r: number,
	thick: number,
	more: More = {},
	sides = 24
): ModelPart[] {
	const corners = circle(at, normal, r, sides);
	return corners.map((corner, i) =>
		beam(color, corner, corners[(i + 1) % sides], thick, thick, more)
	);
}

const ring = (
	color: Paint,
	at: Point,
	r: number,
	tube: [number, number],
	more: Partial<RingPart> = {}
): RingPart => ({ color, ring: r, at, tube, ...more });

const RADIANS = Math.PI / 180;

/** Places on a ball around the middle of the ship: `turn` clockwise from the nose, `rise` above level. */
function globe(radius: number) {
	const out = (turn: number, rise: number): Point => [
		Math.sin(turn * RADIANS) * Math.cos(rise * RADIANS),
		Math.cos(turn * RADIANS) * Math.cos(rise * RADIANS),
		Math.sin(rise * RADIANS)
	];
	const on = (turn: number, rise: number, lift = 0): Point =>
		add([0, 0, 0], out(turn, rise), radius + lift);
	return {
		out,
		on,
		/** A box sunk a little into the surface. */
		box: (color: Paint, turn: number, rise: number, size: Point, more = {}) =>
			block(color, on(turn, rise, size[2] * 0.2), size, more),
		/** A panel that follows the surface between two turns and two rises. */
		panel: (
			color: Paint,
			[left, right]: [number, number],
			[low, high]: [number, number],
			more: More = {}
		) =>
			sheet(
				color,
				[
					on(left, low, 0.014),
					on(right, low, 0.014),
					on(right, high, 0.014),
					on(left, high, 0.014)
				],
				0.014,
				more
			),
		/** A stub that stands straight out of the surface and narrows to `tip`. */
		spire: (color: Paint, turn: number, rise: number, tall: number, r: number, tip = 0) =>
			drum(color, on(turn, rise, -0.02), on(turn, rise, tall), r, tip),
		/** A round emitter with a rim, a dark face and a light in the middle. */
		dish: (turn: number, rise: number, r: number): ModelPart[] => {
			const facing = out(turn, rise);
			const sag = radius - Math.sqrt(radius * radius - r * r);
			return [
				drum('nozzles', on(turn, rise, -sag - 0.01), on(turn, rise, 0.004), r, r, {}, 20),
				...hoop('trim', on(turn, rise, 0.008), facing, r, 0.014, {}, 20),
				...hoop('plating', on(turn, rise, 0.008), facing, r * 0.55, 0.008, FINE, 16),
				drum('windows', on(turn, rise, 0), on(turn, rise, 0.03), r * 0.16, r * 0.05, {
					light: 'steady'
				})
			];
		}
	};
}

const CUBE = 0.9;

/** A box lying on one face of the cube: `axis` and `side` pick the face, `u` and `v` the place on it. */
function onFace(
	color: Paint,
	axis: 0 | 1 | 2,
	side: 1 | -1,
	[u, v]: [number, number],
	[wide, long, tall]: Point,
	more = {}
): ModelPart {
	const at: Point = [0, 0, 0];
	const size: Point = [0, 0, 0];
	const [a, b] = axis === 0 ? [1, 2] : axis === 1 ? [0, 2] : [0, 1];
	at[axis] = side * (CUBE + tall / 2);
	size[axis] = tall;
	[at[a], at[b]] = [u, v];
	[size[a], size[b]] = [wide, long];
	return block(color, at, size, more);
}

/** Layers of plates, conduits and lights all over one face. */
function cubeFace(axis: 0 | 1 | 2, side: 1 | -1, seed: number): ModelPart[] {
	const random = scatter(seed);
	const paints: Paint[] = ['plating', 'plating', 'hull', 'trim', 'nozzles', 'plating'];
	const within = (size: number) => (random() - 0.5) * (CUBE * 2 - size);
	const parts: ModelPart[] = [];
	for (let i = 0; i < 34; i++) {
		const [wide, long] = [0.14 + random() * 0.5, 0.14 + random() * 0.5];
		const tall = 0.02 + random() * 0.075;
		parts.push(
			onFace(
				paints[Math.floor(random() * paints.length)],
				axis,
				side,
				[within(wide), within(long)],
				[wide, long, tall]
			)
		);
	}
	for (let i = 0; i < 26; i++) {
		const along = random() > 0.5;
		const length = 0.3 + random() * 0.9;
		const size: Point = along ? [0.022, length, 0.1] : [length, 0.022, 0.1];
		parts.push(
			onFace(
				random() > 0.4 ? 'trim' : 'nozzles',
				axis,
				side,
				[within(size[0]), within(size[1])],
				size,
				FINE
			)
		);
	}
	for (let i = 0; i < 16; i++) {
		const along = random() > 0.5;
		const length = 0.05 + random() * 0.16;
		const size: Point = along ? [0.016, length, 0.104] : [length, 0.016, 0.104];
		parts.push(
			onFace('windows', axis, side, [within(size[0]), within(size[1])], size, {
				light: i % 5 ? 'steady' : 'blink',
				closeUp: i > 7
			})
		);
	}
	return parts;
}

const CUBE_TURRETS: [number, number][] = [
	[0, 0],
	[-0.6, 0.6],
	[0.6, 0.6],
	[-0.6, -0.6],
	[0.6, -0.6],
	[-0.6, 0],
	[0.6, 0],
	[0, 0.6],
	[0, -0.6]
];
const CUBE_GUNS = [-0.7, 0.7, -0.3, 0.3];

export const BLARGH_CUBE: ShipDesign = {
	id: 'blargh-cube',
	name: 'Blargh Cube',
	maker: 'harrow',
	tier: 6,
	special: true,
	description:
		'A cube, as long as it is wide as it is tall, covered in pipes that nobody on board can explain. The crew all agree on everything and would like you to agree too.',
	model: {
		colors: {
			hull: [0.04, 0.05, 0.045],
			plating: [0.022, 0.028, 0.024],
			trim: [0.09, 0.11, 0.095],
			nozzles: [0.01, 0.014, 0.012],
			windows: [0.2, 1, 0.3]
		},
		details: {},
		build: () => {
			const main = drive(1, [
				[0.42, -0.93, 0.42, 0.09],
				[0.42, -0.93, -0.42, 0.09]
			]);
			return {
				parts: [
					block('hull', [0, 0, 0], [CUBE * 2, CUBE * 2, CUBE * 2]),
					...cubeFace(2, 1, 3),
					...cubeFace(1, 1, 5),
					...cubeFace(1, -1, 7),
					...cubeFace(0, 1, 11),
					...cubeFace(0, -1, 13),
					...cubeFace(2, -1, 17),
					...CUBE_TURRETS.map(([x, y]) =>
						block('plating', [x, y, CUBE + 0.05], [0.2, 0.2, 0.1], { bevel: 0.03 })
					),
					...CUBE_GUNS.map((x) => block('plating', [x, 0.9, CUBE + 0.05], [0.12, 0.2, 0.1])),
					block('nozzles', [0, -0.92, 0], [1.3, 0.05, 1.3]),
					...main.nozzles
				],
				engines: main.engines,
				hardpoints: {
					guns: CUBE_GUNS.map((x): Point => [x, 0.98, CUBE + 0.1]),
					turrets: CUBE_TURRETS.map(([x, y]): Point => [x, y, CUBE + 0.1])
				}
			};
		}
	}
};

const ORB = 0.86;

export const THE_ORB: ShipDesign = {
	id: 'the-orb',
	name: 'The Orb',
	maker: 'corran',
	tier: 6,
	special: true,
	description:
		'A battle station the size of a small moon, with one very large dish that everyone has been told not to ask about. It is not a moon. It did have a small exhaust problem, which is fixed now.',
	model: {
		colors: {
			hull: [0.17, 0.18, 0.19],
			plating: [0.1, 0.105, 0.115],
			trim: [0.27, 0.28, 0.29],
			windows: [0.75, 0.9, 1]
		},
		details: {},
		build: () => {
			const g = globe(ORB);
			const random = scatter(23);
			const main = drive(1, [
				[0.1, -0.86, 0.08, 0.035],
				[0.1, -0.86, -0.08, 0.035]
			]);
			const panels = Array.from({ length: 70 }, (_, i) => {
				const [turn, rise] = [random() * 360, -15 + random() * 95];
				const [wide, tall] = [6 + random() * 14, 5 + random() * 9];
				const span = wide / Math.max(0.3, Math.cos(rise * RADIANS));
				return g.panel(
					i % 3 ? 'plating' : 'trim',
					[turn, turn + span],
					[rise, Math.min(88, rise + tall)],
					i > 30 ? FINE : {}
				);
			});
			const lights = Array.from({ length: 150 }, (_, i) => {
				const [turn, rise] = [random() * 360, -10 + random() * 85];
				return block('windows', g.on(turn, rise, 0.012), [0.012, 0.012, 0.012], {
					light: 'steady',
					closeUp: i > 50
				});
			});
			return {
				parts: [
					lathe('hull', [0, 0], ball(0, ORB, 28)),
					...panels,
					...lights,
					// The trench around the middle, and the towers along it.
					ring('nozzles', [0, 0, 0], ORB + 0.002, [0.012, 0.05]),
					ring('trim', [0, 0.033, 0], ORB + 0.004, [0.014, 0.012]),
					ring('trim', [0, -0.033, 0], ORB + 0.004, [0.014, 0.012]),
					...[20, 50, 75, 105, 130, 160].map((share) =>
						block(
							'plating',
							[Math.cos(share * RADIANS) * ORB, 0, Math.sin(share * RADIANS) * ORB],
							[0.05, 0.07, 0.05]
						)
					),
					...g.dish(28, 48, 0.27),
					...main.nozzles
				],
				engines: main.engines,
				hardpoints: {
					guns: [g.on(-10, 14), g.on(10, 14)],
					turrets: [
						g.on(-60, 55),
						g.on(100, 50),
						g.on(-130, 55),
						g.on(170, 50),
						g.on(-20, 78),
						g.on(-95, 25),
						g.on(60, 20),
						g.on(-25, 35)
					]
				}
			};
		}
	}
};

const SATELLITE = 0.8;
/** Where its cones stand: turn, rise, height and width. */
const CONES: [number, number, number, number][] = [
	[48, 30, 0.19, 0.1],
	[-58, 22, 0.19, 0.1],
	[125, 34, 0.18, 0.095],
	[-128, 40, 0.18, 0.095],
	[92, 4, 0.2, 0.1],
	[-90, 6, 0.2, 0.1],
	[18, 6, 0.17, 0.09],
	[-158, 8, 0.17, 0.09]
];

export const CHAPERONE: ShipDesign = {
	id: 'chaperone',
	name: 'Chaperone',
	maker: 'tessaly',
	tier: 6,
	special: true,
	description:
		'Two old satellites that bumped into each other and decided to stay together: one that blew things up and one that blocked rude broadcasts. It now goes looking for anything indecent, and is easily shocked.',
	model: {
		colors: {
			hull: [0.3, 0.5, 0.5],
			plating: [0.12, 0.26, 0.27],
			trim: [0.55, 0.7, 0.68],
			nozzles: [0.05, 0.1, 0.11],
			windows: [0.7, 1, 0.9],
			crates: [0.42, 0.33, 0.5]
		},
		details: {},
		build: () => {
			const g = globe(SATELLITE);
			const random = scatter(41);
			const main = drive(0, [[0, -0.8, 0, 0.075]]);
			const paints: Paint[] = ['plating', 'trim', 'plating', 'hull', 'nozzles'];
			const gear = Array.from({ length: 90 }, (_, i) => {
				const [turn, rise] = [random() * 360, -8 + random() * 88];
				const size = 0.04 + random() * 0.1;
				return g.box(
					paints[Math.floor(random() * paints.length)],
					turn,
					rise,
					[size * (0.6 + random()), size * (0.6 + random()), size * (0.5 + random() * 0.6)],
					i > 36 ? FINE : {}
				);
			});
			const domes = Array.from({ length: 12 }, () => {
				const [x, y, z] = g.on(random() * 360, 15 + random() * 60, -0.01);
				return lathe('trim', [x, z], ball(y, 0.03 + random() * 0.03, 8));
			});
			return {
				parts: [
					lathe('hull', [0, 0], ball(0, SATELLITE, 28)),
					...gear,
					...domes,
					// The seam where the two halves meet, and a hoop around each.
					...hoop('plating', [0, 0, 0], [1, 0, 0], SATELLITE + 0.004, 0.022),
					...hoop('nozzles', [0, 0, 0], [1, 0, 0], SATELLITE + 0.012, 0.008, FINE),
					...hoop(
						'trim',
						[0.42, 0, 0],
						[1, 0, 0],
						Math.sqrt(SATELLITE ** 2 - 0.42 ** 2) + 0.004,
						0.012
					),
					...hoop(
						'trim',
						[-0.5, 0, 0],
						[1, 0, 0],
						Math.sqrt(SATELLITE ** 2 - 0.5 ** 2) + 0.004,
						0.012
					),
					// A blank plate across the front where a name would go.
					g.panel('trim', [-24, 24], [44, 62]),
					g.panel('plating', [-27, 27], [41, 44]),
					g.panel('plating', [-27, 27], [62, 65]),
					...CONES.flatMap(([turn, rise, tall, wide]) => [
						g.spire('plating', turn, rise, 0.04, wide * 1.25, wide * 1.15),
						g.spire('trim', turn, rise, tall, wide, wide * 0.22),
						drum(
							'crates',
							g.on(turn, rise, tall * 0.45),
							g.on(turn, rise, tall * 0.55),
							wide * 0.68,
							wide * 0.6
						)
					]),
					// The tower on top, with its dish.
					g.spire('plating', -30, 80, 0.05, 0.13, 0.12),
					g.spire('trim', -30, 80, 0.16, 0.08, 0.05),
					...hoop('trim', g.on(-30, 80, 0.17), g.out(-30, 80), 0.09, 0.012, {}, 14),
					drum('nozzles', g.on(-30, 80, 0.155), g.on(-30, 80, 0.165), 0.085, 0.085, {}, 14),
					mast(g.on(-30, 80, 0.15), 0.12),
					// Pipes that loop from one patch of machinery to the next.
					...[
						[70, 50, 150, 62],
						[-70, 52, -150, 30],
						[30, 20, 80, 30],
						[-20, 28, -75, 40],
						[165, 30, -170, 60]
					].flatMap(([a, b, c, d]) =>
						Array.from({ length: 6 }, (_, i) =>
							beam(
								'crates',
								g.on(a + ((c - a) * i) / 6, b + ((d - b) * i) / 6, 0.02),
								g.on(a + ((c - a) * (i + 1)) / 6, b + ((d - b) * (i + 1)) / 6, 0.02),
								0.014,
								0.014,
								FINE
							)
						)
					),
					...Array.from({ length: 40 }, (_, i) =>
						block('windows', g.on(i * 9 + 3, 12 + (i % 3) * 14, 0.01), [0.014, 0.014, 0.014], {
							light: i % 7 ? 'steady' : 'blink',
							closeUp: i % 2 === 0
						})
					),
					...main.nozzles
				],
				engines: main.engines,
				hardpoints: {
					guns: [g.on(-9, 20), g.on(9, 20)],
					turrets: [
						g.on(80, 55),
						g.on(-95, 60),
						g.on(165, 55),
						g.on(35, 70),
						g.on(-150, 20),
						g.on(140, 12)
					]
				}
			};
		}
	}
};

/** One wing, its long gun at the tip and where that gun's muzzle is. */
function gunWing(root: [number, number], tip: [number, number], x: number, z: [number, number]) {
	const gun: Point = [x, tip[0] - 0.12, (z[0] + z[1]) / 2];
	return {
		parts: [
			...wing({
				root: { x: 0.09, y: root, z },
				tip: { x, y: tip, z: [z[0] + 0.006, z[1] - 0.006] },
				marked: 0.12
			}),
			block('plating', [x, (tip[0] + tip[1]) / 2, gun[2]], [0.05, tip[1] - tip[0] + 0.08, 0.05], {
				...ROUND,
				...MIRROR
			}),
			...cannon(gun, 0.62, 0.024)
		],
		muzzle: pair(x, gun[1] + 0.63, gun[2])
	};
}

export const EXTRA_WING: ShipDesign = {
	id: 'extra-wing',
	name: 'Extra Wing',
	maker: 'meridian',
	tier: 3,
	special: true,
	description:
		'A long-nosed fighter whose builders heard that four wings were good and worked out the rest for themselves. Six wings, six guns, and a hangar crew who would like a word.',
	model: {
		colors: {
			hull: [0.46, 0.44, 0.39],
			plating: [0.16, 0.16, 0.17],
			trim: [0.3, 0.3, 0.29],
			crates: [0.4, 0.035, 0.025]
		},
		details: {},
		build: () => {
			const main = drive(1, [
				[0.13, -0.7, 0.085, 0.045],
				[0.13, -0.7, -0.07, 0.045]
			]);
			const upper = gunWing([-0.56, -0.3], [-0.5, -0.36], 0.95, [0.05, 0.085]);
			const lower = gunWing([-0.66, -0.4], [-0.72, -0.58], 0.86, [-0.07, -0.035]);
			const extra = gunWing([-0.42, -0.2], [-0.22, -0.1], 0.7, [0, 0.03]);
			return {
				parts: [
					lathe(
						'hull',
						[0, 0],
						[
							[-0.74, 0.07],
							[-0.66, 0.125],
							[-0.2, 0.13],
							[0.15, 0.105],
							[0.6, 0.06],
							[0.9, 0.035],
							[0.98, 0.022],
							[1, 0]
						],
						{ squash: 0.85 }
					),
					block('plating', [0, -0.45, 0.05], [0.2, 0.5, 0.1], { bevel: 0.02 }),
					...canopy(
						block('glass', [0, -0.02, 0.1], [0.13, 0.3, 0.07], { front: [0.6, 0.4], drop: 0.03 }),
						2,
						'plating'
					),
					// The little dome behind the cockpit that does the navigating.
					lathe('trim', [0, 0.115], ball(-0.26, 0.04, 8)),
					block('faction', [0, -0.26, 0.15], [0.03, 0.03, 0.012]),
					block('crates', [0, 0.5, 0.052], [0.035, 0.42, 0.012]),
					block('crates', [0.05, 0.3, 0.07], [0.012, 0.2, 0.012], MIRROR),
					...upper.parts,
					...lower.parts,
					...extra.parts,
					...[0.085, -0.07].map((z) =>
						block('hull', [0.13, -0.5, z], [0.115, 0.36, 0.115], { ...ROUND, ...MIRROR })
					),
					...[0.085, -0.07].map((z) =>
						ring('crates', [0.13, -0.36, z], 0.06, [0.008, 0.03], MIRROR)
					),
					...main.nozzles,
					...sideLights(0.95, -0.43, 0.09, 0.5)
				],
				engines: main.engines,
				hardpoints: {
					guns: [...upper.muzzle, ...lower.muzzle, ...extra.muzzle],
					turrets: [],
					size: 0.05
				}
			};
		}
	}
};

/** A six-sided panel on each side, `tall` above and below the middle. With a `bend`, both halves lean in toward the hull. */
function sidePanel(x: number, tall: number, bend = 0): ModelPart[] {
	const half = (up: 1 | -1): ModelPart[] => {
		const lean = -bend * up;
		const more = { ...MIRROR, lean, foot: 0 };
		const z = (share: number) => tall * share * up;
		return [
			slab(
				'nozzles',
				[
					[-1, 0],
					[1, 0],
					[0.5, z(1)],
					[-0.5, z(1)]
				],
				x,
				0.03,
				{ ...more, surface: 'radiator' }
			),
			slab(
				'trim',
				[
					[-0.5, z(0.95)],
					[0.5, z(0.95)],
					[0.5, z(1.03)],
					[-0.5, z(1.03)]
				],
				x,
				0.05,
				more
			),
			...[-0.5, 0, 0.5].map((y) =>
				slab(
					'trim',
					[
						[y * 1.7 - 0.025, 0],
						[y * 1.7 + 0.025, 0],
						[y + 0.025, z(1)],
						[y - 0.025, z(1)]
					],
					x,
					0.045,
					more
				)
			)
		];
	};
	return [
		...half(1),
		...half(-1),
		block('trim', [x, 0, 0], [0.06, 2, 0.06], MIRROR),
		// The caps on the corners that meet the door frame first.
		...[0.95, -0.95].map((y) =>
			block('plating', [x, y, 0], [0.09, 0.1, 0.12], { ...MIRROR, bevel: 0.02 })
		)
	];
}

export const TOE_STUBBER: ShipDesign = {
	id: 'toe-stubber',
	name: 'Toe Stubber',
	maker: 'corran',
	tier: 3,
	special: true,
	description:
		'Two pods side by side between a pair of bent panels: the pilot in one and the bombs in the other. Cheap, loud and built in the thousands. The panels stick out just far enough to catch on every hangar door.',
	model: {
		colors: {
			hull: [0.17, 0.19, 0.22],
			plating: [0.09, 0.1, 0.12],
			trim: [0.24, 0.26, 0.29],
			nozzles: [0.02, 0.022, 0.028],
			windows: [1, 0.25, 0.15]
		},
		details: {},
		build: () => {
			const main = drive(0, [[0.21, -0.6, 0, 0.05]]);
			const pod = (x: number) =>
				lathe(
					'hull',
					[x, 0],
					[
						[-0.62, 0.1],
						[-0.52, 0.19],
						[0.3, 0.19],
						[0.44, 0.15],
						[0.52, 0.08],
						[0.54, 0]
					]
				);
			return {
				parts: [
					pod(0.21),
					pod(-0.21),
					block('plating', [0, -0.05, 0], [0.24, 0.62, 0.2], { bevel: 0.03 }),
					...ribs(block('plating', [0, -0.05, 0], [0.24, 0.62, 0.2]), 5, 'trim', 0.014),
					// The pilot's round window in the right pod, and the bomb chute in the left.
					lathe(
						'glass',
						[0.21, 0],
						[
							[0.4, 0.168],
							[0.48, 0.13],
							[0.535, 0.07],
							[0.55, 0]
						],
						GLASS
					),
					ring('trim', [0.21, 0.4, 0], 0.168, [0.016, 0.03]),
					ring('trim', [0.21, 0.5, 0], 0.1, [0.012, 0.02]),
					block('trim', [0.21, 0.47, 0.11], [0.02, 0.14, 0.02], { drop: 0.07 }),
					ring('trim', [-0.21, 0.42, 0], 0.16, [0.02, 0.05]),
					block('nozzles', [-0.21, 0.5, 0], [0.2, 0.1, 0.2], {
						...ROUND,
						hollow: 0.7,
						open: 'front'
					}),
					...[0.21, -0.21].flatMap((x) => [
						block('plating', [x, -0.1, 0.18], [0.16, 0.2, 0.03], { bevel: 0.01 }),
						ring('plating', [x, -0.4, 0], 0.195, [0.012, 0.05])
					]),
					...vents(4, [0.21, 0.1], [-0.36, -0.2], 0.19),
					// The arms out to the panels.
					block('plating', [0.5, -0.05, 0], [0.34, 0.3, 0.13], { ...MIRROR, bevel: 0.03 }),
					block('trim', [0.5, -0.05, 0.07], [0.3, 0.1, 0.02], MIRROR),
					...sidePanel(0.7, 0.6, 0.34),
					...main.nozzles
				],
				engines: main.engines,
				hardpoints: {
					guns: [
						[0.13, 0.5, 0.09],
						[0.29, 0.5, 0.09]
					],
					turrets: []
				}
			};
		}
	}
};

/** The ball both small Toe ships are built around: a spoked window, a hatch and a band of machinery. */
function toeCockpit(): ModelPart[] {
	return [
		lathe('hull', [0, 0], ball(0, 0.33, 14)),
		// The round window, with its spokes.
		lathe(
			'glass',
			[0, 0],
			[
				[0.22, 0.252],
				[0.29, 0.17],
				[0.335, 0.07],
				[0.345, 0]
			],
			GLASS
		),
		ring('trim', [0, 0.22, 0], 0.252, [0.016, 0.03]),
		ring('trim', [0, 0.32, 0], 0.09, [0.012, 0.02]),
		...[1, -1].flatMap((side) => [
			beam('trim', [side * 0.07, 0.335, 0], [side * 0.24, 0.235, 0], 0.012),
			beam('trim', [0, 0.335, side * 0.07], [0, 0.235, side * 0.24], 0.012)
		]),
		// The hatch on top, and the band of machinery around the back.
		drum('plating', [0, -0.02, 0.3], [0, -0.02, 0.345], 0.12, 0.11),
		drum('trim', [0, -0.02, 0.345], [0, -0.02, 0.355], 0.07),
		ring('plating', [0, -0.16, 0], 0.295, [0.02, 0.07]),
		block('plating', [0, -0.3, 0], [0.26, 0.08, 0.16], { bevel: 0.03 })
	];
}

export const TOE_FIGHTER: ShipDesign = {
	id: 'toe-fighter',
	name: 'Toe Fighter',
	maker: 'corran',
	tier: 2,
	special: true,
	description:
		'A ball with a window, two engines and a tall flat panel on each side, and nothing else: no shield, no jump drive and no cup holder. It came first, and the Toe Stubber is what happened when someone asked for room to carry things.',
	model: {
		colors: {
			hull: [0.17, 0.19, 0.22],
			plating: [0.09, 0.1, 0.12],
			trim: [0.24, 0.26, 0.29],
			nozzles: [0.02, 0.022, 0.028],
			windows: [1, 0.25, 0.15]
		},
		details: {},
		build: () => {
			const main = drive(0, [[0.09, -0.3, 0, 0.035]]);
			return {
				parts: [
					...toeCockpit(),
					// The arms out to the panels.
					block('plating', [0.46, 0, 0], [0.4, 0.2, 0.14], {
						...MIRROR,
						bevel: 0.03,
						front: [1, 0.8]
					}),
					block('trim', [0.36, 0, 0], [0.06, 0.26, 0.2], { ...MIRROR, bevel: 0.02 }),
					block('trim', [0.62, 0, 0], [0.06, 0.4, 0.3], { ...MIRROR, bevel: 0.02 }),
					...sidePanel(0.68, 0.8),
					...main.nozzles
				],
				engines: main.engines,
				hardpoints: {
					guns: pair(0.08, 0.32, -0.02),
					turrets: []
				}
			};
		}
	}
};

/** A panel on each side that splits into two blades pointing ahead, both leaning in toward the hull. */
function fangPanel(x: number): ModelPart[] {
	const bend = 0.3;
	const blade = (up: 1 | -1): ModelPart[] => {
		const more = { ...MIRROR, lean: -bend * up, foot: 0 };
		const at = (y: number, z: number): [number, number] => [y, z * up];
		const edge = (from: [number, number], to: [number, number], wide = 0.045) =>
			slab(
				'trim',
				[at(...from), at(...to), at(to[0], to[1] - wide), at(from[0], from[1] - wide)],
				x,
				0.05,
				more
			);
		return [
			slab('nozzles', [at(-0.8, 0.04), at(0.15, 0.04), at(1, 0.5), at(-0.5, 0.64)], x, 0.03, {
				...more,
				surface: 'radiator'
			}),
			edge([-0.5, 0.66], [1, 0.52]),
			edge([0.15, 0.085], [1, 0.52]),
			slab(
				'trim',
				[at(-0.82, 0.04), at(-0.76, 0.04), at(-0.47, 0.66), at(-0.53, 0.66)],
				x,
				0.05,
				more
			),
			slab(
				'trim',
				[at(-0.2, 0.04), at(-0.14, 0.04), at(0.03, 0.62), at(-0.03, 0.62)],
				x,
				0.045,
				more
			),
			// The tip, where its gun is.
			block('plating', [x - bend * 0.5, 0.9, 0.5 * up], [0.05, 0.2, 0.05], { ...ROUND, ...MIRROR }),
			block('windows', [x - bend * 0.5, 0.995, 0.5 * up], [0.03, 0.02, 0.03], {
				...MIRROR,
				light: 'steady'
			})
		];
	};
	return [...blade(1), ...blade(-1), block('trim', [x, -0.33, 0], [0.06, 1, 0.1], MIRROR)];
}

export const TOE_BITER: ShipDesign = {
	id: 'toe-biter',
	name: 'Toe Biter',
	maker: 'corran',
	tier: 3,
	special: true,
	description:
		'The quick one of the family. Its panels are cut into four blades that point ahead like a pair of open jaws, with a gun at the tip of each, and it has been known to nip.',
	model: {
		colors: {
			hull: [0.17, 0.19, 0.22],
			plating: [0.09, 0.1, 0.12],
			trim: [0.24, 0.26, 0.29],
			nozzles: [0.02, 0.022, 0.028],
			windows: [1, 0.25, 0.15]
		},
		details: {},
		build: () => {
			const main = drive(0, [[0.09, -0.3, 0, 0.035]]);
			return {
				parts: [
					...toeCockpit(),
					block('plating', [0.46, -0.1, 0], [0.4, 0.22, 0.14], { ...MIRROR, bevel: 0.03 }),
					block('trim', [0.36, -0.1, 0], [0.06, 0.28, 0.2], { ...MIRROR, bevel: 0.02 }),
					block('trim', [0.62, -0.15, 0], [0.06, 0.5, 0.26], { ...MIRROR, bevel: 0.02 }),
					...fangPanel(0.68),
					...main.nozzles
				],
				engines: main.engines,
				hardpoints: {
					guns: [...pair(0.53, 1, 0.5), ...pair(0.53, 1, -0.5)],
					turrets: [],
					size: 0.05
				}
			};
		}
	}
};

/** A hose that sags along its way, as short ribbed lengths. */
function hose(points: Point[], r: number): ModelPart[] {
	return points
		.slice(1)
		.flatMap((to, i) => [
			drum('plating', points[i], to, r, r, {}, 8),
			drum(
				'trim',
				add(points[i], minus(to, points[i]), 0.4),
				add(points[i], minus(to, points[i]), 0.6),
				r * 1.25,
				r * 1.25,
				FINE,
				8
			)
		]);
}

export const SPRING_CLEAN: ShipDesign = {
	id: 'spring-clean',
	name: 'Spring Clean',
	maker: 'hallam',
	tier: 6,
	special: true,
	description:
		'A warship rebuilt as a very large housemaid holding a very large vacuum cleaner, to take the air off planets that weren’t using it properly. The switch on the canister has two settings, and it matters a great deal which one it’s on.',
	model: {
		colors: {
			hull: [0.2, 0.21, 0.23],
			plating: [0.07, 0.075, 0.09],
			trim: [0.62, 0.62, 0.6],
			crates: [0.3, 0.2, 0.15],
			otherCrates: [0.05, 0.06, 0.08],
			windows: [1, 0.85, 0.5]
		},
		details: {},
		build: () => {
			const feet = drive(2, [[0.13, -0.93, 0, 0.045]]);
			const blower = drive(0, [[-0.5, -0.36, 0, 0.06]]);
			const armored = { bevel: 0.03 };
			/** An arm from the shoulder to the hands on the wand. */
			const arm = (side: 1 | -1): ModelPart[] => {
				const shoulder: Point = [side * 0.27, 0.2, 0.02];
				const elbow: Point = [side * 0.3, 0.42, 0.02];
				const hand: Point = [side * 0.06, 0.6, 0.02];
				return [
					drum('trim', add(shoulder, [0, -0.07, 0]), add(shoulder, [0, 0.06, 0]), 0.085, 0.07),
					drum('hull', shoulder, elbow, 0.05, 0.045),
					drum('plating', add(elbow, [0, -0.03, 0]), add(elbow, [0, 0.03, 0]), 0.055),
					drum('hull', elbow, hand, 0.045, 0.04),
					drum('trim', add(hand, [0, -0.04, 0]), add(hand, [0, 0.03, 0]), 0.052)
				];
			};
			return {
				parts: [
					// The head, in its cap.
					lathe('hull', [0, 0.02], ball(0.34, 0.1, 10)),
					block('crates', [0, 0.3, 0.05], [0.22, 0.14, 0.14], { bevel: 0.04 }),
					block('trim', [0, 0.36, 0.1], [0.24, 0.035, 0.07], { bevel: 0.01 }),
					...[-0.09, -0.03, 0.03, 0.09].map((x) =>
						block('trim', [x, 0.385, 0.1], [0.05, 0.03, 0.08], ROUND)
					),
					block('windows', [0, 0.438, 0.02], [0.09, 0.012, 0.02], { light: 'steady' }),
					block('trim', [0, 0.24, 0.02], [0.08, 0.06, 0.08], ROUND),
					// Shoulders and bodice, with the apron's straps crossing the back.
					block('otherCrates', [0, 0.14, 0.01], [0.5, 0.22, 0.2], {
						...armored,
						front: [0.85, 0.9]
					}),
					block('otherCrates', [0, -0.03, 0.01], [0.3, 0.16, 0.18], armored),
					...[1, -1].map((side) =>
						beam(
							'trim',
							[side * 0.2, 0.22, 0.115],
							[-side * 0.1, -0.08, 0.105],
							0.02,
							0.02,
							{},
							0.3
						)
					),
					block('trim', [0, -0.11, 0.02], [0.32, 0.04, 0.2], { bevel: 0.02 }),
					// The bow of the apron, tied at the back.
					...[1, -1].map((side) =>
						spike('trim', [side * 0.02, -0.12, 0.12], [side * 0.17, -0.2, 0.13], 0.045, 0.02)
					),
					block('trim', [0, -0.12, 0.125], [0.05, 0.05, 0.03]),
					// The skirt, in pleats down to the hem.
					plate(
						'otherCrates',
						bothSides([
							[0.15, -0.1],
							[0.42, -0.68],
							[0.36, -0.74]
						]),
						[-0.1, 0.1],
						{ top: 0.86 }
					),
					...[-0.24, -0.12, 0, 0.12, 0.24].map((x) =>
						beam('hull', [x * 0.45, -0.16, 0.1], [x * 1.3, -0.72, 0.085], 0.012, 0.016, {}, 0.5)
					),
					plate(
						'trim',
						bothSides([
							[0.4, -0.66],
							[0.43, -0.7],
							[0.37, -0.76]
						]),
						[-0.11, 0.092]
					),
					...Array.from({ length: 9 }, (_, i) =>
						block('windows', [-0.3 + i * 0.075, -0.6, 0.095], [0.02, 0.02, 0.012], {
							light: 'steady',
							closeUp: true
						})
					),
					// Legs and shoes.
					block('hull', [0.13, -0.78, 0], [0.09, 0.14, 0.09], { ...ROUND, ...MIRROR }),
					block('plating', [0.13, -0.88, 0], [0.13, 0.12, 0.14], { ...MIRROR, bevel: 0.03 }),
					...feet.nozzles,
					...arm(1),
					...arm(-1),
					// The wand, and the head of the vacuum at the bow.
					block('trim', [0, 0.68, 0.02], [0.045, 0.4, 0.045], ROUND),
					block('plating', [0, 0.58, 0.02], [0.065, 0.12, 0.065], ROUND),
					block('plating', [0, 0.87, 0.02], [0.08, 0.06, 0.08], ROUND),
					plate(
						'hull',
						bothSides([
							[0.16, 1],
							[0.34, 0.97],
							[0.36, 0.9],
							[0.12, 0.86]
						]),
						[-0.05, 0.06],
						{ top: 0.86 }
					),
					block('nozzles', [0, 0.985, 0], [0.5, 0.035, 0.06]),
					block('windows', [0, 0.97, 0], [0.4, 0.03, 0.03], { light: 'steady' }),
					block('trim', [0, 0.93, 0.065], [0.5, 0.02, 0.012]),
					// The canister she tows on her left, its hose, and the switch.
					lathe(
						'hull',
						[-0.5, 0],
						[
							[-0.36, 0.09],
							[-0.3, 0.14],
							[0.08, 0.14],
							[0.17, 0.1],
							[0.2, 0.05]
						]
					),
					...[-0.24, -0.08, 0.06].map((y) => ring('trim', [-0.5, y, 0], 0.142, [0.012, 0.025])),
					ring('plating', [-0.5, -0.1, 0], 0.17, [0.02, 0.04], { arc: [0.1, 0.4] }),
					block('plating', [-0.5, -0.02, 0.14], [0.1, 0.14, 0.03], { bevel: 0.01 }),
					block('windows', [-0.5, 0.02, 0.16], [0.04, 0.04, 0.02], { light: 'blink' }),
					...hose(
						[
							[-0.5, 0.2, 0],
							[-0.48, 0.36, 0.03],
							[-0.36, 0.5, 0.05],
							[-0.2, 0.58, 0.05],
							[-0.03, 0.6, 0.03]
						],
						0.03
					),
					...hose(
						[
							[-0.38, -0.1, 0],
							[-0.3, -0.06, 0.02],
							[-0.2, -0.04, 0.03]
						],
						0.02
					),
					...blower.nozzles
				],
				engines: [...feet.engines, ...blower.engines.filter(({ at }) => at[0] < 0)],
				hardpoints: {
					guns: pair(0.25, 0.97, 0.06),
					turrets: [
						[0.2, 0.14, 0.11],
						[-0.2, 0.14, 0.11],
						[0.24, -0.5, 0.09],
						[-0.24, -0.5, 0.09]
					]
				}
			};
		}
	}
};

export const SPACE_ROBOT: ShipDesign = {
	id: 'space-robot',
	name: 'Giant Space Robot',
	maker: 'corran',
	tier: 5,
	special: true,
	description:
		'A giant humanoid space robot warrior, with a rifle, a shield and a pilot who shouts the name of every move. It flies head first, as that turned out to be quicker than walking.',
	model: {
		colors: {
			hull: [0.52, 0.53, 0.55],
			plating: [0.03, 0.06, 0.22],
			trim: [0.2, 0.21, 0.23],
			crates: [0.42, 0.03, 0.025],
			otherCrates: [0.6, 0.4, 0.03],
			windows: [0.4, 1, 0.55]
		},
		finish: 1,
		details: {},
		build: () => {
			const pack = drive(0, [[0.09, 0.37, 0.17, 0.035]]);
			const feet = drive(2, [[0.13, -0.95, 0, 0.04]]);
			const armored = (bevel: number) => ({ ...MIRROR, bevel });
			return {
				parts: [
					// Head, with a crest and a pair of horns.
					block('hull', [0, 0.8, 0], [0.13, 0.15, 0.14], { bevel: 0.03 }),
					block('crates', [0, 0.8, 0.08], [0.035, 0.15, 0.05], { front: [1, 0.3] }),
					spike('otherCrates', [0.03, 0.85, 0.05], [0.21, 0.96, 0.11], 0.022, 0.012, MIRROR),
					block('crates', [0, 0.86, 0.05], [0.05, 0.03, 0.035]),
					block('windows', [0, 0.877, 0.005], [0.1, 0.012, 0.03], { light: 'steady' }),
					block('trim', [0, 0.7, 0], [0.08, 0.08, 0.08], ROUND),
					// Chest, waist and hips.
					block('plating', [0, 0.52, 0], [0.44, 0.3, 0.24], { bevel: 0.04, front: [0.85, 0.9] }),
					block('crates', [0, 0.645, 0], [0.3, 0.06, 0.2], { bevel: 0.02 }),
					block('otherCrates', [0.13, 0.6, 0.123], [0.08, 0.05, 0.012], MIRROR),
					block('trim', [0, 0.32, 0], [0.22, 0.14, 0.16], { bevel: 0.02 }),
					block('crates', [0, 0.32, 0.082], [0.1, 0.1, 0.012]),
					block('hull', [0, 0.17, 0], [0.4, 0.2, 0.2], { bevel: 0.04, front: [0.72, 1] }),
					block('otherCrates', [0, 0.19, 0.103], [0.09, 0.1, 0.012]),
					block('plating', [0.15, 0.1, 0.02], [0.13, 0.2, 0.2], armored(0.03)),
					// The pack on its back, with wings and two sword hilts.
					block('hull', [0, 0.52, 0.15], [0.3, 0.28, 0.1], { bevel: 0.025 }),
					block('trim', [0, 0.52, 0.205], [0.12, 0.2, 0.012]),
					...vents(3, [0.1, 0.06], [0.46, 0.6], 0.2),
					plate(
						'hull',
						[
							[0.14, 0.62],
							[0.6, 0.34],
							[0.66, 0.12],
							[0.58, 0.1],
							[0.14, 0.42]
						],
						[0.15, 0.19],
						{ ...MIRROR, outer: [0.2, 0.225] }
					),
					plate(
						'faction',
						[
							[0.5, 0.4],
							[0.6, 0.34],
							[0.66, 0.12],
							[0.58, 0.1],
							[0.5, 0.17]
						],
						[0.2, 0.232],
						MIRROR
					),
					block('trim', [0.1, 0.66, 0.2], [0.03, 0.16, 0.03], { ...ROUND, ...MIRROR }),
					// Shoulders and arms.
					block('hull', [0.34, 0.56, 0.02], [0.2, 0.26, 0.26], armored(0.04)),
					block('crates', [0.34, 0.56, 0.153], [0.12, 0.16, 0.012], MIRROR),
					block('plating', [0.45, 0.56, 0.02], [0.03, 0.2, 0.2], MIRROR),
					block('trim', [0.36, 0.36, 0], [0.11, 0.2, 0.11], MIRROR),
					block('hull', [0.38, 0.14, 0], [0.15, 0.28, 0.15], armored(0.03)),
					block('plating', [0.38, 0.26, 0], [0.165, 0.05, 0.165], armored(0.03)),
					block('plating', [0.38, -0.04, 0], [0.11, 0.1, 0.11], armored(0.02)),
					// The rifle in its right hand.
					block('plating', [0.53, 0.26, 0], [0.07, 0.68, 0.1], { bevel: 0.015 }),
					block('trim', [0.53, 0.2, 0.055], [0.05, 0.3, 0.02]),
					block('nozzles', [0.53, 0.78, 0.01], [0.04, 0.4, 0.04], ROUND),
					block('trim', [0.53, 0.94, 0.01], [0.055, 0.06, 0.055], {
						...ROUND,
						hollow: 0.6,
						open: 'front'
					}),
					block('trim', [0.53, 0.4, 0.075], [0.03, 0.18, 0.03], ROUND),
					block('otherCrates', [0.53, 0.5, 0.075], [0.034, 0.02, 0.034], ROUND),
					block('plating', [0.46, -0.03, 0], [0.1, 0.05, 0.05]),
					// The shield on its left arm.
					plate(
						'crates',
						[
							[-0.28, 0.42],
							[-0.56, 0.42],
							[-0.62, 0.3],
							[-0.62, -0.06],
							[-0.45, -0.26],
							[-0.28, -0.06]
						],
						[0.085, 0.115],
						{ top: 0.92 }
					),
					plate(
						'hull',
						[
							[-0.32, 0.37],
							[-0.54, 0.37],
							[-0.58, 0.28],
							[-0.58, -0.04],
							[-0.45, -0.2],
							[-0.32, -0.04]
						],
						[0.115, 0.125],
						{ top: 0.9 }
					),
					block('otherCrates', [-0.45, 0.12, 0.13], [0.04, 0.36, 0.01]),
					block('otherCrates', [-0.45, 0.2, 0.13], [0.18, 0.04, 0.01]),
					// Legs, with vents down the calves and thrusters in the soles.
					block('trim', [0.12, -0.08, 0], [0.14, 0.3, 0.15], armored(0.02)),
					block('hull', [0.12, -0.27, 0.01], [0.16, 0.12, 0.17], armored(0.03)),
					block('otherCrates', [0.12, -0.27, 0.1], [0.07, 0.06, 0.012], MIRROR),
					block('hull', [0.13, -0.52, 0], [0.2, 0.42, 0.2], {
						...armored(0.04),
						front: [0.8, 0.85]
					}),
					block('nozzles', [0.13, -0.52, 0.103], [0.1, 0.22, 0.01], MIRROR),
					block('plating', [0.24, -0.56, 0], [0.03, 0.26, 0.14], MIRROR),
					block('trim', [0.13, -0.76, 0], [0.1, 0.08, 0.1], MIRROR),
					block('crates', [0.13, -0.87, 0], [0.18, 0.16, 0.2], armored(0.03)),
					...pack.nozzles,
					...feet.nozzles
				],
				engines: [...pack.engines, ...feet.engines],
				hardpoints: {
					guns: [
						[0.53, 0.98, 0.01],
						[-0.045, 0.87, 0.07],
						[0.045, 0.87, 0.07]
					],
					turrets: [
						[-0.34, 0.56, 0.16],
						[0.34, 0.56, 0.16],
						[0, 0.5, 0.21]
					]
				}
			};
		}
	}
};

/**
 * A long rounded outline from above, right side, front first: `wide` to each side, drawn in to a
 * point over `bow` and rounded off over `stern`. A `bow` of 0 rounds the front off like the back.
 */
function longPlan(
	wide: number,
	[back, front]: [number, number],
	bow: number,
	stern: number
): [number, number][] {
	const steps = 48;
	const round = (share: number) => Math.sqrt(1 - share * share);
	const fore = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
		const share = 1 - i / steps;
		const length = bow || stern;
		return [wide * (bow ? (1 - share) ** 0.62 : round(share)), front - length + length * share];
	});
	const aft = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
		const share = i / steps;
		return [wide * round(share), back + stern - stern * share];
	});
	return bothSides([...fore, ...aft]);
}

const FUNNELS = [0.3, 0.08, -0.14, -0.36];
const SMOOTH = 40;

/** Deck fittings on the open bow and stern: hatches, a winch and a pool. */
function deckGear(): ModelPart[] {
	return [
		block('plating', [0, 0.72, 0.064], [0.06, 0.08, 0.01]),
		block('plating', [0, 0.84, 0.066], [0.03, 0.04, 0.014], { ...ROUND, segments: 24 }),
		block('otherCrates', [0.04, 0.66, 0.066], [0.016, 0.03, 0.014], MIRROR),
		plate('trim', longPlan(0.03, [0.6, 0.68], 0, 0.026), [0.058, 0.064]),
		plate('windows', longPlan(0.025, [0.606, 0.674], 0, 0.022), [0.06, 0.0655], GLASS)
	];
}

/** A glass dome over the decks, in panes between thin ribs. */
function lifeDome([back, front]: [number, number], wide: number, floor: number, tall: number) {
	const rows = 32;
	const across = 20;
	const grid = Array.from({ length: rows + 1 }, (_, i) => {
		const along = Math.cos((i / rows) * Math.PI);
		const size = Math.sqrt(Math.max(1 - along * along, 0.0004));
		return Array.from({ length: across + 1 }, (_, j): Point => {
			const angle = (j / across) * Math.PI;
			return [
				-Math.cos(angle) * wide * size,
				(back + front) / 2 - (along * (front - back)) / 2,
				floor + Math.sin(angle) * tall * size
			];
		});
	});
	const ribs = [6, 11, 16, 21, 26].flatMap((i) =>
		grid[i].slice(1).map((corner, j) => beam('trim', grid[i][j], corner, 0.0018, 0.0018, FINE))
	);
	const dome: ModelPart = { color: 'glass', skin: grid, clear: true };
	return [dome, ...ribs];
}

/** How wide the liner's hull is at each height, as a share of its deck, from the keel up to the counter. */
const BILGE: [number, number][] = [
	[-0.165, 0.4],
	[-0.158, 0.56],
	[-0.146, 0.68],
	[-0.128, 0.78],
	[-0.105, 0.85],
	[-0.075, 0.9],
	[-0.04, 0.93]
];
/** Where the lower hull ends, flat, for the engines to mount on. */
const TRANSOM = -0.87;
/** Where the deck ends, a little further back. */
const STERN = -0.9;
/** How far the bow has drawn back at `z`, below a deck that reaches furthest forward. */
const rake = (z: number) => ((0.03 - z) / 0.195) * 0.11;

/** The lower hull's outline at one height: a raked bow, and a stern that ends flat at the transom. */
function bilgePlan(scale: number, z: number): Point[] {
	const steps = 48;
	const wide = 0.13 * scale;
	const tip = 1 - rake(z);
	const fore = Array.from({ length: steps + 1 }, (_, i): [number, number] => [
		wide * (i / steps) ** 0.62,
		tip - ((tip - 0.5) * i) / steps
	]);
	const aft = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
		const share = i / steps;
		return [wide * Math.sqrt(1 - (share * 0.66) ** 2), -0.6 + (TRANSOM + 0.6) * share];
	});
	return bothSides([...fore, ...aft]).map(([x, y]): Point => [x, y, z]);
}

/** The hull below the counter, rounding in toward the keel. */
function lowerHull(): ModelPart[] {
	return BILGE.slice(1).map(([z, scale], i) =>
		solid('hull', bilgePlan(BILGE[i][1], BILGE[i][0]), bilgePlan(scale, z))
	);
}

/** Each engine's x, z and size, and how far behind the transom its thrust tube carries it. */
const ENGINES: [number, number, number, number][] = [
	[0, -0.09, 0.034, 0.04],
	[0.076, -0.078, 0.022, 0.014]
];

/** One engine behind the transom: a thrust tube, a collar, struts to the bell and a band around it. */
function engineMount(x: number, z: number, r: number, back: number): ModelPart[] {
	const more = { mirror: x !== 0 };
	const y = TRANSOM - back;
	return [
		drum('plating', [x, TRANSOM + 0.02, z], [x, TRANSOM - 0.004, z], r * 1.9, r * 1.75, more, 32),
		drum('trim', [x, TRANSOM - 0.004, z], [x, TRANSOM - 0.008, z], r * 1.78, r * 1.78, more, 32),
		drum('plating', [x, TRANSOM - 0.008, z], [x, y, z], r * 1.6, r * 1.5, more, 32),
		drum('trim', [x, y, z], [x, y - r * 0.18, z], r * 1.56, r * 1.5, more, 32),
		drum('otherCrates', [x, y - r * 0.95, z], [x, y - r * 1.12, z], r * 1.33, r * 1.33, more, 32),
		drum('otherCrates', [x, y - r * 1.5, z], [x, y - r * 1.6, z], r * 1.3, r * 1.3, more, 32),
		...[0, 60, 120, 180, 240, 300].map((turn) => {
			const angle = (turn + 30) * RADIANS;
			const out: Point = [Math.cos(angle), 0, Math.sin(angle)];
			return beam(
				'trim',
				add([x, TRANSOM - 0.006, z], out, r * 1.72),
				add([x, y - r * 1.05, z], out, r * 1.36),
				r * 0.11,
				r * 0.07,
				{ ...more, closeUp: true }
			);
		})
	];
}

/** The engines behind the stern, with feed pipes over them and a heat shield under the deck's edge. */
function engineBay(): ModelPart[] {
	return [
		plate(
			'plating',
			[
				[-0.105, TRANSOM + 0.03],
				[0.105, TRANSOM + 0.03],
				[0.085, TRANSOM - 0.05],
				[-0.085, TRANSOM - 0.05]
			],
			[-0.05, -0.04]
		),
		...[0.03, 0.052].map((x) =>
			beam('otherCrates', [x, TRANSOM + 0.01, -0.062], [x, TRANSOM - 0.035, -0.06], 0.004, 0.004, {
				...MIRROR,
				closeUp: true
			})
		),
		slab(
			'plating',
			[
				[TRANSOM + 0.03, -0.13],
				[TRANSOM + 0.03, -0.06],
				[TRANSOM - 0.1, -0.07],
				[TRANSOM - 0.1, -0.12]
			],
			0.108,
			0.006,
			{ ...MIRROR, surface: 'radiator' }
		),
		...ENGINES.flatMap(([x, z, r, back]) => engineMount(x, z, r, back))
	];
}

/** A swept fin, thick at the root and thin at the tip, with a pale leading edge and a light on the tip. */
function tailFin(root: number, z: number): ModelPart[] {
	const tip = root + 0.15;
	return [
		plate(
			'plating',
			[
				[root, -0.7],
				[tip, -0.9],
				[tip, -0.955],
				[root, -0.88]
			],
			[z - 0.012, z + 0.012],
			{ ...MIRROR, outer: [z - 0.003, z + 0.003] }
		),
		beam('trim', [root, -0.698, z], [tip + 0.002, -0.9, z], 0.007, 0.003, MIRROR),
		block('rightLight', [tip, -0.93, z], [0.006, 0.02, 0.006], { ...MIRROR, light: 'blink' })
	];
}

/** What hangs off the stern: a ballast ball on a stalk each side, swept fins and a keel fin. */
function sternGear(): ModelPart[] {
	const at: [number, number] = [0.21, -0.035];
	const y = -0.64;
	return [
		lathe('plating', at, ball(y, 0.046, 28), MIRROR),
		lathe(
			'trim',
			at,
			[
				[y - 0.004, 0.0468],
				[y + 0.004, 0.0468]
			],
			MIRROR
		),
		lathe('plating', at, ball(y - 0.052, 0.012, 14), MIRROR),
		drum('plating', [0.105, y, at[1]], [0.135, y, at[1]], 0.03, 0.017, MIRROR, 28),
		drum('trim', [0.135, y, at[1]], [0.142, y, at[1]], 0.019, 0.019, MIRROR, 28),
		drum('plating', [0.142, y, at[1]], [0.17, y, at[1]], 0.011, 0.011, MIRROR, 20),
		...tailFin(0.1, -0.1),
		slab(
			'plating',
			[
				[-0.56, -0.16],
				[-0.8, -0.275],
				[-0.87, -0.275],
				[-0.84, -0.16]
			],
			0,
			0.014
		),
		slab(
			'trim',
			[
				[-0.56, -0.158],
				[-0.8, -0.273],
				[-0.808, -0.265],
				[-0.575, -0.158]
			],
			0,
			0.017
		),
		// A keel strip, and a sensor blister under the bow.
		block('plating', [0, 0.05, -0.166], [0.03, 1.1, 0.008]),
		lathe('plating', [0, -0.16], ball(0.62, 0.022, 14)),
		...[0.7, 0.3, -0.1, -0.5].map((spot) =>
			block('rightLight', [0, spot, -0.172], [0.006, 0.012, 0.004], {
				light: 'blink',
				closeUp: true
			})
		)
	];
}

/** The open stern deck: a railed oval track around a small blue deckhouse on legs. */
function sternDeck(): ModelPart[] {
	return [
		plate('trim', longPlan(0.07, [-0.87, -0.66], 0, 0.07), [0.06, 0.0635]),
		plate('nozzles', longPlan(0.063, [-0.863, -0.667], 0, 0.063), [0.06, 0.0642]),
		plate('crates', longPlan(0.034, [-0.82, -0.71], 0, 0.02), [0.078, 0.098]),
		plate('trim', longPlan(0.038, [-0.825, -0.705], 0, 0.022), [0.098, 0.102]),
		...[-0.805, -0.765, -0.725].map((y) =>
			block('crates', [0.026, y, 0.07], [0.006, 0.006, 0.02], { ...MIRROR, closeUp: true })
		),
		block('windows', [0.0345, -0.765, 0.088], [0.002, 0.07, 0.008], { ...MIRROR, light: 'steady' }),
		// Rail posts around the stern.
		...Array.from({ length: 13 }, (_, i): ModelPart => {
			const angle = (i / 12) * Math.PI;
			return block(
				'trim',
				[Math.cos(angle) * 0.118, -0.6 - Math.sin(angle) * 0.275, 0.068],
				[0.003, 0.003, 0.016],
				FINE
			);
		})
	];
}

/** The hull's half width at `y` along the bow, as a share of its widest. */
const bowWide = (y: number, tip = 1) => Math.max((tip - y) / (tip - 0.5), 0) ** 0.62;

/**
 * The big lamp high on each side of the bow, in a housing with four vanes streaming back along the
 * hull, a thruster port below it and the small lights along the rail.
 */
function bowLamps(): ModelPart[] {
	const y = 0.86;
	const z = -0.006;
	const skin = (at: number, height = z) =>
		0.13 * bowWide(at, 1 - rake(height)) * (0.93 + ((height + 0.04) / 0.07) * 0.07);
	const out = unit([1, 0.25, 0]);
	const lamp: Point = [skin(y) - 0.004, y, z];
	const from = (far: number) => add(lamp, out, far);
	return [
		drum('plating', from(0), from(0.012), 0.03, 0.027, MIRROR, 32),
		drum('trim', from(0.012), from(0.0145), 0.0235, 0.022, MIRROR, 32),
		drum('trim', from(0.0145), from(0.019), 0.0195, 0.014, { ...MIRROR, light: 'steady' }, 32),
		drum('trim', from(0.019), from(0.0215), 0.014, 0.007, { ...MIRROR, light: 'steady' }, 32),
		...[0.021, 0.007, -0.007, -0.021].map((lift, i) => {
			const length = [0.15, 0.19, 0.17, 0.12][i];
			const end = y - length;
			return beam(
				'plating',
				[skin(y - 0.012) + 0.004, y - 0.012, z + lift],
				[skin(end, z + lift * 1.7) + 0.001, end, z + lift * 1.7],
				0.0085,
				0.0012,
				MIRROR
			);
		}),
		// A thruster port low on the bow.
		drum(
			'plating',
			[skin(0.78, -0.04) - 0.012, 0.78, -0.085],
			[skin(0.78, -0.04) - 0.006, 0.782, -0.085],
			0.016,
			0.014,
			MIRROR,
			24
		),
		...Array.from({ length: 11 }, (_, i) => {
			const at = 0.97 - i * 0.04;
			return block('windows', [0.126 * bowWide(at) * 0.94, at, 0.063], [0.004, 0.004, 0.006], {
				...MIRROR,
				light: 'steady',
				closeUp: i % 2 === 1
			});
		}),
		block('windows', [0, 0.985, 0.064], [0.006, 0.006, 0.008], { light: 'blink' })
	];
}

export const MAIDEN_VOYAGE: ShipDesign = {
	id: 'maiden-voyage',
	name: 'Maiden Voyage',
	maker: 'sund',
	tier: 6,
	special: true,
	description:
		'The largest space liner ever built, in the shape of an ocean liner because the brochure looked better that way: a dark hull with a gold line, white decks and four funnels with hoops over them. It has never finished a cruise.',
	model: {
		colors: {
			hull: [0.03, 0.045, 0.05],
			plating: [0.1, 0.11, 0.13],
			trim: [0.62, 0.62, 0.58],
			crates: [0.28, 0.12, 0.5],
			otherCrates: [0.62, 0.42, 0.05],
			windows: [0.25, 1, 0.8],
			nozzles: [0.42, 0.27, 0.12],
			glass: [0.35, 0.75, 0.7]
		},
		finish: 2,
		details: {},
		build: () => {
			const main = drive(
				1,
				ENGINES.map(([x, z, r, back]): [number, number, number, number] => [
					x,
					TRANSOM - back,
					z,
					r
				])
			);
			const hull = (scale: number, z = 0.03) =>
				longPlan(
					0.13 * scale,
					[STERN + rake(z) * 0.4, 1 - rake(z)],
					0.5 - rake(z),
					0.3 - rake(z) * 0.4
				);
			const fine = (parts: ModelPart[]) => parts.map((part) => ({ ...part, closeUp: true }));
			return {
				parts: [
					...lowerHull(),
					solid(
						'hull',
						hull(0.93, -0.04).map(([x, y]): Point => [x, y, -0.04]),
						hull(1).map(([x, y]): Point => [x, y, 0.03])
					),
					...engineBay(),
					plate('otherCrates', hull(1.006), [0.028, 0.048]),
					plate('trim', hull(0.97), [0.048, 0.058]),
					plate('nozzles', hull(0.93), [0.05, 0.06]),
					// Portholes in three rows down the hull, and a brighter strip at each gangway.
					...windows(84, 0.1262, [-0.58, 0.44], 0.005, 0.006),
					...fine(windows(76, 0.1205, [-0.56, 0.42], -0.04, 0.006)),
					...fine(windows(66, 0.1125, [-0.54, 0.4], -0.085, 0.006)),
					...[0.2, -0.05, -0.3].map((y) =>
						block('windows', [0.1225, y, -0.02], [0.006, 0.14, 0.01], {
							...MIRROR,
							light: 'steady'
						})
					),
					...bowLamps(),
					// Three white decks with rounded ends, each with a row of windows, and the bridge at the front.
					plate('trim', longPlan(0.1, [-0.6, 0.6], 0, 0.1), [0.06, 0.11], { top: 0.985 }),
					plate('trim', longPlan(0.08, [-0.53, 0.5], 0, 0.08), [0.11, 0.1445], { top: 0.985 }),
					plate('trim', longPlan(0.06, [-0.455, 0.395], 0, 0.06), [0.1445, 0.172], { top: 0.985 }),
					...windows(40, 0.1005, [-0.49, 0.48], 0.09, 0.012),
					...windows(34, 0.0805, [-0.44, 0.4], 0.13, 0.01),
					...fine(windows(26, 0.0605, [-0.38, 0.32], 0.16, 0.008)),
					plate('trim', longPlan(0.07, [0.49, 0.575], 0, 0.03), [0.13, 0.17], { top: 0.96 }),
					plate('windows', longPlan(0.068, [0.5, 0.58], 0, 0.03), [0.148, 0.16], {
						light: 'steady'
					}),
					// Lifeboats along the boat deck.
					...Array.from({ length: 9 }, (_, i) =>
						block('trim', [0.088, 0.4 - i * 0.11, 0.152], [0.018, 0.06, 0.018], {
							...ROUND,
							...MIRROR,
							segments: 16,
							closeUp: true
						})
					),
					// Four short raked funnels, with dark tops and two hoops floating over each.
					...FUNNELS.flatMap((y) => {
						const foot: Point = [0, y, 0.165];
						const lean: Point = [0, -0.02, 0.12];
						const up = (share: number) => add(foot, lean, share);
						return [
							drum('trim', up(-0.04), up(0.06), 0.056, 0.053, {}, SMOOTH),
							drum('otherCrates', up(0.06), up(0.76), 0.05, 0.047, {}, SMOOTH),
							drum('plating', up(0.76), up(1), 0.0485, 0.046, {}, SMOOTH),
							drum('plating', up(0.985), up(1.008), 0.037, 0.037, {}, SMOOTH),
							...hoop('crates', up(1.16), lean, 0.062, 0.006, {}, SMOOTH),
							...hoop('crates', up(1.34), lean, 0.05, 0.005, FINE, SMOOTH)
						];
					}),
					// Masts fore and aft, with stays down to the deck.
					mast([0, 0.74, 0.06], 0.2, { ...ROUND, segments: 12 }),
					mast([0, -0.635, 0.06], 0.17, { ...ROUND, segments: 12 }),
					beam('plating', [0, 0.74, 0.25], [0, 0.96, 0.06], 0.003, 0.003, FINE),
					beam('plating', [0, 0.74, 0.25], [0, 0.56, 0.17], 0.003, 0.003, FINE),
					beam('plating', [0, -0.635, 0.22], [0, -0.87, 0.06], 0.003, 0.003, FINE),
					block('leftLight', [0, 0.74, 0.265], [0.012, 0.012, 0.012], { light: 'blink' }),
					...deckGear(),
					...sternDeck(),
					...sternGear(),
					...lifeDome([-0.62, 0.64], 0.118, 0.06, 0.25),
					...main.nozzles,
					...sideLights(0.132, 0.3, 0.04, 0.25)
				],
				engines: main.engines,
				hardpoints: {
					guns: [],
					turrets: [
						[0, 0.44, 0.1445],
						[0, -0.49, 0.1445]
					]
				}
			};
		}
	}
};
