import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import {
	block,
	engineType,
	lathe,
	MIRROR,
	pair,
	plate,
	retroDrive,
	sideLights,
	type ShipDesign
} from './shipParts';
import {
	beam,
	blend,
	both,
	chain,
	fine,
	fineBoth,
	solid,
	spike,
	type More,
	type Paint,
	type Point
} from './solidParts';

type Span = [number, number];

/** Middle of the rose window. */
const CROSSING = -0.27;
/** Where the prow springs from the hull, and its point. */
const SPRING = 0.4;
const TIP = 0.93;
const BAY = 0.056;
const BASTIONS = [0.33, 0.218, 0.106, -0.006];
/** How far the main turrets turn to either side before their barrels reach the one behind. */
const BATTERY_ARC = 2;
/** The main turrets, each high enough to fire over the one ahead: their middle and the foot of the house. */
const BATTERIES: Span[] = [
	[0.27, 0.07],
	[0.09, 0.145],
	[-0.09, 0.22]
];
const LIT = { light: 'steady' } as const;

const octagon = (x: number, y: number, r: number): Span[] =>
	Array.from({ length: 8 }, (_, i): Span => {
		const angle = ((i + 0.5) * Math.PI) / 4;
		return [x + r * Math.cos(angle), y + r * Math.sin(angle)];
	});

/** A pointed panel standing on the wall from `a` to `b`, sticking out by `out`. */
function lancet(
	color: Paint,
	a: Span,
	b: Span,
	z: number,
	height: number,
	out: number,
	more: More = {}
) {
	const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
	const long = Math.hypot(dx, dy);
	const outline = (off: number) =>
		[
			[0, 0],
			[1, 0],
			[1, 0.62],
			[0.8, 0.84],
			[0.5, 1],
			[0.2, 0.84],
			[0, 0.62]
		].map(
			([share, up]): Point => [
				blend(a[0], b[0], share) + (dy / long) * off,
				blend(a[1], b[1], share) - (dx / long) * off,
				z + height * up
			]
		);
	return solid(color, outline(-0.004), outline(out), { ...both, ...more });
}

/** A lit pointed window in a stone surround, on a wall that faces outward. */
const archWindow = (x: number, y: number, z: number, wide: number, height: number) => [
	lancet('hull', [x, y - wide / 2], [x, y + wide / 2], z, height, 0.005),
	lancet(
		'windows',
		[x, y - wide * 0.3],
		[x, y + wide * 0.3],
		z + height * 0.08,
		height * 0.8,
		0.008,
		LIT
	)
];

/** A shaft with tall windows, a gallery ringed with pinnacles, and a spire. */
function steeple(x: number, y: number, z: number, r: number, height: number): ModelPart[] {
	const more = { mirror: x !== 0 };
	const shaft = z + height * 0.42;
	return [
		plate('hull', octagon(x, y, r), [z, shaft], { top: 0.9, ...more }),
		...[0, 1, 2, 3].map((i) => {
			const angle = (i * Math.PI) / 2;
			return block(
				'windows',
				[x + Math.cos(angle) * r * 0.82, y + Math.sin(angle) * r * 0.82, z + height * 0.27],
				[r * 0.28, r * 0.28, height * 0.2],
				{ ...LIT, ...more, closeUp: true }
			);
		}),
		plate('trim', octagon(x, y, r * 1.1), [shaft, shaft + height * 0.025], more),
		plate('windows', octagon(x, y, r * 0.72), [shaft + height * 0.025, shaft + height * 0.08], {
			...LIT,
			...more
		}),
		plate('plating', octagon(x, y, r * 0.86), [shaft + height * 0.08, z + height * 0.94], {
			top: 0.07,
			...more
		}),
		...octagon(x, y, r * 0.98)
			.filter((_, i) => i % 2 === 0)
			.map(([px, py]) =>
				spike('hull', [px, py, shaft], [px, py, shaft + height * 0.2], r * 0.17, r * 0.17, {
					...more,
					closeUp: true
				})
			),
		spike('trim', [x, y, z + height * 0.9], [x, y, z + height * 1.06], r * 0.09, r * 0.09, more)
	];
}

/** A slim square post with a pointed cap. */
function pinnacle(x: number, y: number, z: number, r: number, height: number, closeUp = false) {
	const more = { mirror: x !== 0, closeUp };
	return [
		block('hull', [x, y, z + height * 0.2], [r * 2, r * 2, height * 0.4], more),
		block('trim', [x, y, z + height * 0.42], [r * 2.5, r * 2.5, height * 0.05], {
			...more,
			closeUp: true
		}),
		spike('plating', [x, y, z + height * 0.42], [x, y, z + height], r * 1.4, r * 1.4, more)
	];
}

/** The great round window over the crossing: two rings of colored petals in brass tracery. */
function roseWindow(y: number, z: number, r: number): ModelPart[] {
	const petals = (count: number, from: number, to: number, turn: number): ModelPart[] =>
		Array.from({ length: count }, (_, i) => {
			const angle = ((i + turn) / count) * Math.PI * 2;
			const at = (radius: number, off: number): Span => [
				Math.cos(angle + off) * radius,
				y + Math.sin(angle + off) * radius
			];
			const wide = (Math.PI / count) * 0.78;
			return plate(
				i % 2 ? 'crates' : 'otherCrates',
				[
					at(from, -wide * 0.5),
					at(from + (to - from) * 0.7, -wide),
					at(to, 0),
					at(from + (to - from) * 0.7, wide),
					at(from, wide * 0.5)
				],
				[z, z + 0.004],
				LIT
			);
		});
	return [
		plate('trim', octagon(0, y, r * 1.12), [z - 0.014, z - 0.004]),
		plate('nozzles', octagon(0, y, r * 1.02), [z - 0.004, z]),
		...petals(8, r * 0.2, r * 0.52, 0),
		...petals(16, r * 0.58, r * 0.94, 0.5),
		plate('windows', octagon(0, y, r * 0.14), [z, z + 0.008], LIT)
	];
}

/** One bay of the armored side: a casemate gun under a pointed hood, between two ribs. */
function bay(y: number, i: number): ModelPart[] {
	const middle = y + BAY / 2;
	return [
		beam('hull', [0.1, y, 0.056], [0.2, y, 0.03], 0.007, 0.009, both),
		beam('hull', [0.206, y, 0.034], [0.238, y, -0.07], 0.009, 0.009, both),
		lancet('hull', [0.212, middle - 0.021], [0.212, middle + 0.021], -0.055, 0.08, 0.016),
		lancet('nozzles', [0.212, middle - 0.014], [0.212, middle + 0.014], -0.05, 0.062, 0.018),
		beam('plating', [0.215, middle, -0.028], [0.25, middle, -0.028], 0.013, 0.011, both),
		beam('nozzles', [0.25, middle, -0.028], [0.285, middle, -0.028], 0.007, 0.006, both),
		block('windows', [0.236, middle, -0.088], [0.006, 0.022, 0.006], { ...LIT, ...fineBoth }),
		...(i % 2 ? [] : [spike('hull', [0.19, y, -0.13], [0.19, y, -0.18], 0.012, 0.012, both)])
	];
}

/** The armored ring that a main turret turns on. */
const barbette = ([y, z]: Span): ModelPart[] => [
	plate('hull', octagon(0, y, 0.084), [0.03, z - 0.006]),
	plate('trim', octagon(0, y, 0.09), [z - 0.012, z - 0.004]),
	plate('nozzles', octagon(0, y, 0.074), [z - 0.006, z - 0.002])
];

/** A point on a pointed arch `half` wide at its foot, from 0 there to 1 at its tip. */
function archAt(half: number, tip: number, share: number): Span {
	const tall = tip - SPRING;
	const center = (tall * tall - half * half) / (2 * half);
	const angle = Math.atan2(tall, center) * share;
	const radius = center + half;
	return [Math.max(0, radius * Math.cos(angle) - center), SPRING + radius * Math.sin(angle)];
}

/** Half the prow's width, before its slider. */
const PROW = 0.23;

/** On the deck gear of the prow's outer arch. */
function onProw(width: number, share: number): Point {
	const [x, y] = archAt(PROW * width * 0.905, TIP - 0.025, share);
	return [x, y, 0.096];
}

/** A pointed arch lying flat, between two outlines. */
function archRing(
	color: Paint,
	outer: Span,
	inner: Span,
	[low, high]: Span,
	more: More = {}
): ModelPart[] {
	const steps = 10;
	return Array.from({ length: steps }, (_, i) => {
		const [a, b] = [i / steps, (i + 1) / steps];
		const outline = [
			archAt(...inner, a),
			archAt(...outer, a),
			archAt(...outer, b),
			archAt(...inner, b)
		];
		const level = (z: number) => outline.map(([x, y]): Point => [x, y, z]);
		return solid(color, level(low), level(high), { ...both, ...more });
	});
}

/** A church doorway laid on its back, with its arches stepping up outward and the bell in the opening. */
function prow(width: number, bell: number, tower: number): ModelPart[] {
	const half = PROW * width;
	const outer: Span = [half, TIP];
	const second: Span = [half * 0.8, TIP - 0.055];
	const third: Span = [half * 0.62, TIP - 0.11];
	const inner: Span = [half * 0.47, TIP - 0.155];
	const ring = Math.min(0.068 * bell, half * 0.37);
	const mouth = 0.505;
	const yoke = mouth + ring * 2.3;
	const steps = 13;
	const outside = (share: number) => archAt(...outer, share / steps);
	const each = Array.from({ length: steps }, (_, i) => i);
	return [
		...archRing('hull', outer, second, [-0.15, 0.06]),
		...archRing('plating', [half * 0.95, TIP - 0.012], [half * 0.86, TIP - 0.038], [0.055, 0.074]),
		...archRing('hull', second, third, [-0.13, 0.035]),
		...archRing('trim', [half * 0.74, TIP - 0.072], [half * 0.69, TIP - 0.087], [0.03, 0.044]),
		...archRing('hull', third, inner, [-0.11, 0.008]),
		...archRing(
			'windows',
			[half * 0.535, TIP - 0.134],
			[half * 0.505, TIP - 0.143],
			[0.004, 0.011],
			LIT
		),
		...each.flatMap((i) => [
			lancet('hull', outside(i + 0.14), outside(i + 0.86), -0.11, 0.14, 0.006),
			lancet('nozzles', outside(i + 0.24), outside(i + 0.76), -0.1, 0.118, 0.008),
			...(i % 3 === 1
				? [lancet('windows', outside(i + 0.36), outside(i + 0.64), -0.088, 0.09, 0.01, LIT)]
				: [-0.075, -0.045, -0.015].map((z) => {
						const [a, b] = [outside(i + 0.3), outside(i + 0.7)];
						return beam('plating', [a[0], a[1], z], [b[0], b[1], z], 0.009, 0.009, both);
					}))
		]),
		...each.flatMap((i) => {
			const [x, y] = outside(i);
			return [
				beam('hull', [x, y, -0.16], [x, y, 0.055], 0.013, 0.011, both),
				...(i % 3 ? [] : pinnacle(x, y, 0.04, 0.011, 0.08))
			];
		}),
		// Deck gear on top of the arch.
		...[0.2, 0.42, 0.66, 0.88].flatMap((share) => {
			const [x, y] = archAt(half * 0.905, TIP - 0.025, share);
			return [
				plate('hull', octagon(x, y, 0.017), [0.07, 0.086], { ...MIRROR, top: 0.85 }),
				plate('nozzles', octagon(x, y, 0.01), [0.086, 0.091], fineBoth)
			];
		}),
		// A ram of stacked armor at the point.
		solid(
			'hull',
			[
				[-0.06, TIP - 0.07, -0.17],
				[0.06, TIP - 0.07, -0.17],
				[0, 0.985, -0.12]
			],
			[
				[-0.05, TIP - 0.06, 0.03],
				[0.05, TIP - 0.06, 0.03],
				[0, 1, -0.02]
			]
		),
		plate(
			'trim',
			[
				[-0.05, TIP - 0.055],
				[0.05, TIP - 0.055],
				[0, 0.996]
			],
			[0.02, 0.034],
			{ top: 0.9 }
		),
		...steeple(0, TIP - 0.04, 0.03, 0.022, 0.16 * tower),
		// The bell on its beam.
		beam('trim', [-half * 0.5, yoke, -0.055], [half * 0.5, yoke, -0.055], 0.011),
		lathe(
			'trim',
			[0, -0.055],
			[
				[mouth, 0],
				[mouth, ring * 0.9],
				[mouth + ring * 0.1, ring],
				[mouth + ring * 0.4, ring * 0.82],
				[mouth + ring * 1.1, ring * 0.62],
				[mouth + ring * 1.8, ring * 0.52],
				[mouth + ring * 2.1, ring * 0.3],
				[yoke, 0]
			]
		),
		{
			color: 'accent',
			ring: ring * 0.72,
			at: [0, mouth + ring * 0.75, -0.055],
			tube: [0.008, 0.01]
		},
		...chain(
			[half * 0.42, mouth + 0.05, -0.02],
			[ring * 0.75, mouth + ring * 0.7, -0.045],
			0.01,
			0.004
		)
	];
}

/** A row of pointed windows along both sides of the ship. */
function arcade(x: number, [back, front]: Span, z: number, height: number, count: number) {
	const step = (front - back) / count;
	return Array.from({ length: count }, (_, i) =>
		archWindow(x, back + step * (i + 0.5), z, step * 0.62, height)
	).flat();
}

/** The outline of the citadel's lowest tier, grown a little for the ledge on top. */
const tier = (grow: number): Span[] => [
	[-0.3 - grow, -0.84],
	[-0.3 - grow, -0.4],
	[-0.21 - grow, -0.29 + grow],
	[0.21 + grow, -0.29 + grow],
	[0.3 + grow, -0.4],
	[0.3 + grow, -0.84]
];

/** A deck of the command tower, with lit slits all around and a ledge above them. */
function towerDeck(y: number, [wide, long]: Span, z: number, height: number): ModelPart[] {
	return [
		block('hull', [0, y, z + height / 2], [wide, long, height], { bevel: 0.014 }),
		block('windows', [0, y, z + height * 0.66], [wide + 0.004, long + 0.004, 0.011], {
			...LIT,
			bevel: 0.014
		}),
		...[-0.3, -0.1, 0.1, 0.3].map((share) =>
			block('hull', [wide * share, y, z + height * 0.66], [0.01, long + 0.012, 0.016])
		),
		block('trim', [0, y, z + height], [wide + 0.024, long + 0.024, 0.006], { bevel: 0.002 }),
		block('nozzles', [0, y, z + height + 0.003], [wide + 0.012, long + 0.012, 0.006])
	];
}

/** The command tower: decks stacked up to a rangefinder and a lattice mast with a belfry light on top. */
function commandTower(tower: number): ModelPart[] {
	const y = -0.46;
	const up = (share: number) => 0.15 + 0.5 * tower * share;
	const decks: [Span, number, number][] = [
		[[0.21, 0.18], 0, 0.16],
		[[0.12, 0.13], 0.16, 0.38],
		[[0.165, 0.12], 0.38, 0.5],
		[[0.09, 0.09], 0.5, 0.7]
	];
	return [
		...decks.flatMap(([size, from, to]) => towerDeck(y, size, up(from), up(to) - up(from))),
		// Bridge wings, with a lookout at each end.
		...[
			[0.16, 0.175],
			[0.38, 0.165]
		].flatMap(([share, x]) => [
			block('hull', [x - 0.03, y + 0.03, up(share) - 0.006], [0.1, 0.036, 0.012], MIRROR),
			plate('hull', octagon(x + 0.018, y + 0.03, 0.02), [up(share), up(share) + 0.022], MIRROR),
			plate(
				'windows',
				octagon(x + 0.018, y + 0.03, 0.0205),
				[up(share) + 0.01, up(share) + 0.016],
				{
					...LIT,
					...MIRROR
				}
			),
			beam(
				'hull',
				[x - 0.075, y + 0.03, up(share) - 0.05],
				[x, y + 0.03, up(share) - 0.01],
				0.008,
				0.006,
				both
			)
		]),
		// The main rangefinder.
		plate('plating', octagon(0, y, 0.04), [up(0.7), up(0.78)], { top: 0.9 }),
		block('hull', [0, y, up(0.75)], [0.25, 0.024, 0.024], { bevel: 0.005 }),
		block('nozzles', [0.118, y + 0.002, up(0.75)], [0.026, 0.032, 0.032], {
			...MIRROR,
			bevel: 0.006
		}),
		block('windows', [0.118, y + 0.018, up(0.75)], [0.012, 0.004, 0.012], { ...LIT, ...MIRROR }),
		// The mast, its yards and the light on top.
		...[-0.018, 0.018].map((dy) =>
			beam('trim', [0.018, y + dy, up(0.78)], [0.004, y + dy * 0.2, up(1.12)], 0.004, 0.003, both)
		),
		...[0.88, 0.98].flatMap((share, i) => [
			beam('trim', [-0.09 + i * 0.03, y, up(share)], [0.09 - i * 0.03, y, up(share)], 0.004),
			...[0.045, 0.08].map((x) =>
				beam(
					'trim',
					[x - i * 0.025, y, up(share)],
					[x - i * 0.025, y, up(share) + 0.03],
					0.002,
					0.002,
					fineBoth
				)
			)
		]),
		plate('windows', octagon(0, y, 0.01), [up(1.1), up(1.14)], LIT),
		spike('plating', [0, y, up(1.14)], [0, y, up(1.26)], 0.013)
	];
}

/** A leaning exhaust stack with a hooded top. */
function stack(y: number, height: number): ModelPart[] {
	const [foot, top] = [0.14, 0.14 + height];
	const ring = (r: number, z: number): Point[] =>
		octagon(0, y - ((z - foot) / height) * 0.04, r).map(([x, at]) => [x, at, z]);
	return [
		solid('hull', ring(0.056, foot), ring(0.047, top)),
		solid('trim', ring(0.055, top - 0.05), ring(0.054, top - 0.04)),
		solid('plating', ring(0.053, top - 0.022), ring(0.056, top)),
		solid('nozzles', ring(0.046, top), ring(0.046, top + 0.003)),
		...[-0.024, 0, 0.024].map((dy) =>
			block('trim', [0, y - 0.04 + dy, top + 0.005], [0.084, 0.005, 0.006], fine)
		)
	];
}

/** The armored citadel at the stern, around the command tower and its stacks. */
function citadel(tower: number): ModelPart[] {
	return [
		plate('hull', tier(0), [-0.14, 0.04]),
		plate('trim', tier(0.006), [0.03, 0.04]),
		plate('nozzles', tier(-0.004), [0.038, 0.046]),
		plate(
			'hull',
			[
				[-0.2, -0.82],
				[-0.2, -0.42],
				[-0.14, -0.35],
				[0.14, -0.35],
				[0.2, -0.42],
				[0.2, -0.82]
			],
			[0.04, 0.142],
			{ top: 0.93 }
		),
		block('plating', [0, -0.59, 0.143], [0.3, 0.42, 0.01]),
		...arcade(0.301, [-0.82, -0.42], -0.08, 0.09, 6),
		...arcade(0.193, [-0.8, -0.44], 0.055, 0.06, 7),
		...commandTower(tower),
		...stack(-0.62, 0.24 * tower),
		...stack(-0.745, 0.19 * tower),
		...steeple(0.165, -0.42, 0.05, 0.026, 0.26 * tower),
		...steeple(0.165, -0.8, 0.05, 0.026, 0.26 * tower),
		// Radiators and lifts between the tower and the turrets.
		...[-0.55, -0.64, -0.73].flatMap((y) => [
			block('nozzles', [0.105, y, 0.15], [0.056, 0.07, 0.014], MIRROR),
			block('plating', [0.105, y, 0.159], [0.046, 0.06, 0.006], { ...MIRROR, surface: 'radiator' })
		]),
		...[-0.8, -0.7, -0.6, -0.5].map((y) =>
			beam('hull', [0.186, y, 0.13], [0.29, y, 0.035], 0.01, 0.012, both)
		),
		block('faction', [0.25, -0.445, 0.046], [0.07, 0.01, 0.006], MIRROR),
		block('accent', [0.25, -0.71, 0.046], [0.07, 0.01, 0.006], MIRROR)
	];
}

/** Armored engine blocks standing off both sides of the citadel. */
function engineBlocks(): ModelPart[] {
	return [
		block('hull', [0.385, -0.7, -0.04], [0.09, 0.32, 0.17], { bevel: 0.02, ...MIRROR }),
		block('plating', [0.385, -0.7, 0.05], [0.066, 0.27, 0.022], { bevel: 0.006, ...MIRROR }),
		...Array.from({ length: 5 }, (_, i) => -0.8 + i * 0.05).flatMap((y) => [
			block('nozzles', [0.385, y, 0.062], [0.05, 0.034, 0.006], MIRROR),
			block('trim', [0.385, y, 0.066], [0.05, 0.005, 0.005], fineBoth)
		]),
		...Array.from({ length: 5 }, (_, i) => -0.83 + i * 0.065).map((y) =>
			block('hull', [0.385, y, -0.04], [0.106, 0.014, 0.186], { bevel: 0.022, ...MIRROR })
		),
		...arcade(0.43, [-0.83, -0.57], -0.07, 0.075, 4),
		// A sloped shield in front, over the slowing jets.
		solid(
			'hull',
			[
				[0.335, -0.54, -0.12],
				[0.435, -0.54, -0.12],
				[0.41, -0.43, -0.09],
				[0.36, -0.43, -0.09]
			],
			[
				[0.335, -0.54, 0.045],
				[0.435, -0.54, 0.045],
				[0.41, -0.45, -0.01],
				[0.36, -0.45, -0.01]
			],
			both
		),
		...[-0.8, -0.7, -0.6].map((y) => beam('hull', [0.295, y, 0], [0.345, y, 0], 0.02, 0.02, both))
	];
}

/** A round gun platform on the outside of the gun decks. */
const bastion = (y: number): ModelPart[] => [
	plate('hull', octagon(0.243, y, 0.034), [-0.1, 0.03], MIRROR),
	plate('trim', octagon(0.243, y, 0.038), [0.03, 0.038], MIRROR),
	plate('nozzles', octagon(0.243, y, 0.029), [0.038, 0.042], MIRROR),
	spike('hull', [0.243, y, -0.1], [0.243, y, -0.17], 0.03, 0.03, both)
];

export const EVENSONG: ShipDesign = {
	id: 'evensong',
	name: 'Evensong',
	maker: 'corran',
	tier: 6,
	special: true,
	description:
		'A battleship that was a cathedral first. The guns are newer than the bell in the bow, which is still rung before every jump, mostly out of politeness.',
	model: {
		finish: 1,
		colors: {
			hull: [0.125, 0.128, 0.122],
			plating: [0.026, 0.066, 0.06],
			trim: [0.2, 0.115, 0.045],
			nozzles: [0.035, 0.036, 0.04],
			windows: [1, 0.5, 0.14],
			crates: [0.5, 0.02, 0.09],
			otherCrates: [0.02, 0.2, 0.42]
		},
		details: {
			engine: engineType('Bells'),
			tower: { label: 'Tower height', min: 0.5, max: 1.4, step: 0.05, start: 1 },
			prow: { label: 'Prow width', min: 0.8, max: 1.3, step: 0.05, start: 1 },
			bell: { label: 'Bell size', min: 0.5, max: 1.2, step: 0.05, start: 1 },
			rose: { label: 'Rose window size', min: 0.7, max: 1.1, step: 0.05, start: 1 }
		},
		build: ({ engine, tower, prow: width, bell, rose }) => {
			// Ranked like organ pipes, the longest in the middle.
			const main = capitalDrive(engine, [
				[0, -0.89, -0.03, 0.052],
				[0.115, -0.875, -0.035, 0.04],
				[0.21, -0.865, -0.04, 0.03],
				[0.385, -0.88, -0.035, 0.034]
			]);
			const slowing = retroDrive([
				[0.36, -0.45, -0.05, 0.008],
				[0.41, -0.45, -0.05, 0.008],
				[0.44, -0.83, -0.04, 0.008, true],
				[0.31, -0.45, -0.115, 0.007, true],
				[0.218, 0.06, -0.1, 0.007, true],
				[0.218, 0.34, -0.1, 0.007, true]
			]);
			const bays = Array.from({ length: 11 }, (_, i) => -0.21 + i * BAY);
			return {
				parts: [
					// The armored hull, sloping out to a belt along the waterline.
					block('hull', [0, 0.08, -0.04], [0.4, 0.72, 0.14]),
					solid(
						'plating',
						[
							[0.19, -0.27, -0.15],
							[0.19, 0.42, -0.15],
							[0.19, 0.42, -0.04],
							[0.19, -0.27, -0.04]
						],
						[
							[0.232, -0.26, -0.12],
							[0.232, 0.41, -0.12],
							[0.232, 0.41, -0.066],
							[0.232, -0.26, -0.066]
						],
						both
					),
					block('trim', [0, 0.08, 0.03], [0.412, 0.72, 0.008]),
					block('nozzles', [0, 0.08, 0.033], [0.394, 0.71, 0.008]),
					block('hull', [0, 0.08, 0.045], [0.2, 0.7, 0.02], { bevel: 0.004 }),
					...bays.flatMap(bay),
					...BASTIONS.flatMap(bastion),
					...BATTERIES.flatMap(barbette),
					// Hoists, vents and light guns along the deck.
					...[0.36, 0.18, 0, -0.17].flatMap((y) => [
						block('hull', [0.13, y, 0.056], [0.036, 0.05, 0.036], { ...MIRROR, bevel: 0.006 }),
						block('nozzles', [0.13, y, 0.075], [0.026, 0.038, 0.006], {
							...MIRROR,
							surface: 'radiator'
						}),
						plate('plating', octagon(0.165, y + 0.05, 0.014), [0.036, 0.06], {
							...MIRROR,
							top: 0.8
						}),
						beam(
							'nozzles',
							[0.17, y + 0.054, 0.056],
							[0.194, y + 0.078, 0.07],
							0.003,
							0.003,
							fineBoth
						)
					]),

					block('hull', [0, SPRING + 0.01, -0.03], [0.4, 0.05, 0.16]),
					...prow(width, bell, tower),

					// The rose window, over the plotting room.
					plate('hull', octagon(0, CROSSING, 0.115), [0, 0.16], { top: 0.94 }),
					plate('windows', octagon(0, CROSSING, 0.111), [0.128, 0.138], LIT),
					...roseWindow(CROSSING, 0.176, 0.09 * rose),

					...citadel(tower),
					...engineBlocks(),

					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.436, -0.55, 0.035, 0.24),
					...sideLights(0.26, SPRING, 0.03, 0.2)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(...onProw(width, 0.42)),
					turrets: [
						...BASTIONS.flatMap((y) => pair(0.243, y, 0.043)),
						...[-0.42, -0.51, -0.66, -0.76].flatMap((y) => pair(0.258, y, 0.052))
					],
					heavy: BATTERIES.map(([y, z]) => ({ at: [0, y, z], size: 0.19, arc: BATTERY_ARC }))
				}
			};
		}
	}
};
