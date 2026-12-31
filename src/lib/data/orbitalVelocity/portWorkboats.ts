import type {
	LinearColor,
	ModelPart,
	ShipClassId,
	ShipColors,
	ShipDetail,
	ShipShape
} from '$lib/types/orbitalVelocity';
import { near } from './hullForms';
import { CARGO, manifest, onSide, stow, type Kind } from './loads';
import { heap } from './miningParts';
import type { Station } from './prismHull';
import { robotArm } from './robotArm';
import { block, engineType, MIRROR, sideLights, type ShipDesign } from './shipParts';
import {
	add,
	beam,
	blend,
	cross,
	fineBoth,
	sheet,
	solid,
	type Paint,
	type Point
} from './solidParts';
import {
	bays,
	bottle,
	cab,
	choice,
	cover,
	decking,
	FITTINGS,
	grate,
	hullOf,
	loose,
	nacelle,
	painted,
	plating,
	prow,
	railing,
	rod,
	rolls,
	roofGear,
	scattered,
	torus,
	transom,
	tyre,
	workDrive,
	type Hull,
	type Mounts
} from './workboatParts';

type Equipment = Pick<ShipShape, 'turning' | 'spinning'>;
type Yard = NonNullable<ShipDesign['maker']>;
type Values = Record<string, number>;
type Drive = Parameters<typeof engineType>[0];

const TURN = Math.PI * 2;
const SIDES = [-1, 1] as const;

function rotor(
	[x, y, z]: Point,
	radius: number,
	speed: number
): NonNullable<Equipment['turning']>[number] {
	return {
		at: [x, y],
		speed,
		parts: [
			block('hull', [x, y, z], [radius * 2, radius * 0.3, radius * 0.42], { bevel: radius * 0.06 }),
			block(
				'nozzles',
				[x, y + radius * 0.15, z],
				[radius * 1.8, radius * 0.05, radius * 0.28],
				near
			),
			block('trim', [x, y - radius * 0.24, z], [radius * 0.5, radius * 0.24, radius * 0.24]),
			block(
				'windows',
				[x + radius * 0.8, y, z + radius * 0.24],
				[radius * 0.2, radius * 0.2, radius * 0.1],
				{
					light: 'steady'
				}
			)
		]
	};
}

function vessel(
	id: ShipClassId,
	name: string,
	maker: Yard,
	crew: number,
	description: string,
	hull: LinearColor,
	accents: Pick<ShipColors, 'crates' | 'otherCrates'>,
	drive: Drive,
	details: Record<string, ShipDetail>,
	build: (values: Values) => ShipShape,
	{ windows = [1, 0.47, 0.095], carries = false }: { windows?: LinearColor; carries?: boolean } = {}
): ShipDesign {
	return {
		id,
		name,
		maker,
		tier: 1,
		crew,
		npcOnly: true,
		portWorkboat: true,
		description,
		model: {
			colors: { hull, windows, plating: [0.09, 0.105, 0.12], trim: [0.42, 0.45, 0.47], ...accents },
			details: {
				...details,
				...(carries && { load: CARGO.details.load }),
				...FITTINGS,
				engine: engineType(drive)
			},
			...(carries && { capacity: CARGO.capacity }),
			build
		}
	};
}

function workingHull(
	parts: ModelPart[],
	driveType: number,
	mounts: Mounts,
	nav: Point,
	equipment: Equipment = {}
): ShipShape {
	const main = workDrive(driveType, mounts);
	return {
		parts: [...parts, ...main.nozzles, ...sideLights(...nav, 0.6)],
		engines: main.engines,
		hardpoints: { guns: [], turrets: [] },
		panels: 0.7,
		bellyShade: true,
		...equipment
	};
}

function finished(
	rows: Station[],
	{ scheme, bow, seed }: Values,
	m: number,
	{
		paint = 'hull',
		seams = 7,
		sides,
		fitted = [0.58, 0.95]
	}: { paint?: Paint; seams?: number; sides: [number, number, number]; fitted?: [number, number] }
): { hull: Hull; parts: ModelPart[] } {
	const hull = hullOf(rows);
	const [from, to, count] = sides;
	return {
		hull,
		parts: [
			...hull.body(paint),
			...plating(hull, seams, { rail: 0.5 }),
			...painted(hull, scheme, [hull.stern + 0.03, hull.bow - 0.05], seed),
			...decking(hull, seed, m, [hull.stern + 0.03, hull.bow - 0.06]),
			...prow(hull, bow, m),
			...transom(hull, seed),
			...bays(hull, rolls(seed, 1), [from, to], count, 2, fitted, m),
			...bays(hull, rolls(seed, 2), [from, to], count, 6, [1 - fitted[1], 1 - fitted[0]], m)
		]
	};
}

function cabin(
	meters: number,
	[x, y, deck]: Point,
	width: number,
	crew: 1 | 2,
	style: Parameters<typeof cab>[4],
	roof: number
): ModelPart[] {
	const m = 2 / meters;
	return [
		...cab(meters, [x, y, deck], width, crew, style),
		...roofGear(roof, [x, y - 0.1 * m, deck + 2.38 * m], width, m)
	];
}

const deckBox = (
	color: Paint,
	[x, y, z]: Point,
	[w, l, h]: Point,
	more: Parameters<typeof block>[3] = {}
): ModelPart => block(color, [x, y, z + h / 2], [w, l, h], more);

function house(
	[x, y, z]: Point,
	[w, l, h]: Point,
	m: number,
	seed: number,
	color: Paint = 'hull'
): ModelPart[] {
	const cut = Math.min(w, h) * 0.14;
	const hull = hullOf(
		[
			[l / 2, w / 2 - cut * 0.5, h * 0.93, 0, 0.16],
			[l / 2 - cut * 0.7, w / 2, h, 0, 0.16],
			[-l / 2 + cut * 0.7, w / 2, h, 0, 0.16],
			[-l / 2, w / 2 - cut * 0.5, h * 0.93, 0, 0.16]
		],
		0
	);
	const count = Math.max(1, Math.round(l / (2.6 * m)));
	const span: [number, number] = [-l / 2 + cut, l / 2 - cut];
	const parts = [
		...hull.body(color),
		...bays(hull, rolls(seed, 11), span, count, 2, [0.14, 0.82], m),
		...bays(hull, rolls(seed, 12), span, count, 6, [0.18, 0.86], m),
		...[2, 6].flatMap((face) =>
			hull.run('trim', span, face, face === 2 ? [0.9, 1] : [0, 0.1], m * 0.08)
		),
		...hull.run('nozzles', [-0.004, 0.004], 0, [0, 1], 0.002, near)
	];
	return parts.map((part) => moved(part, [x, y, z]));
}

function moved(part: ModelPart, by: Point): ModelPart {
	if (!('low' in part)) return part;
	const shift = (points: Point[]) => points.map((point) => add(point, by));
	return { ...part, low: shift(part.low), high: shift(part.high) };
}

function pallet(values: Values, [x, y, z]: Point, [w, l, h]: Point): ModelPart[] {
	const { load, seed } = values;
	const kinds: Kind[] = ['crates', 'drums', 'tarp', 'machine', 'pipes', 'tank', 'hopper', 'reefer'];
	const slots = manifest({ load, seed: seed + 1 }, 5, { own: 0.15, kinds }).slice(0, load);
	const way = Math.floor(rolls(seed, 21)() * 3);
	return slots.flatMap((slot, i): ModelPart[] => {
		if (way === 0) {
			const long = l / 5;
			return stow(slot, [x, y - l / 2 + long * (i + 0.5), z + h / 2], [w, long * 0.95, h]);
		}
		if (way === 1) {
			if (i === 4) return stow(slot, [x, y, z + h * 0.79], [w * 0.8, l * 0.72, h * 0.42]);
			const [u, v] = [i % 2 ? 0.25 : -0.25, i < 2 ? -0.25 : 0.25];
			return stow(slot, [x + u * w, y + v * l, z + h * 0.28], [w * 0.47, l * 0.47, h * 0.56]);
		}
		const tall = h / 5;
		const at = z + tall * i;
		const [a, b] = [w * (0.97 - (i % 2) * 0.05), l * (0.97 - ((i + 1) % 2) * 0.04)];
		return [
			deckBox(i % 2 ? 'otherCrates' : slot.paint, [x, y, at + tall * 0.12], [a, b, tall * 0.8], {
				bevel: tall * 0.08
			}),
			...[-0.32, 0, 0.32].flatMap((v) => [
				deckBox('plating', [x, y + v * l, at], [a * 0.96, l * 0.08, tall * 0.14], near),
				deckBox('trim', [x, y + v * l, at + tall * 0.12], [a * 1.01, l * 0.025, tall * 0.82], near)
			])
		];
	});
}

export const PATCHBAY = vessel(
	'patchbay',
	'Service barge',
	'sund',
	2,
	'A mobile repair bay. The operator flies from the port-side cabin while a technician works the articulated service boom from inside.',
	[0.64, 0.65, 0.53],
	{ crates: [0.62, 0.17, 0.03], otherCrates: [0.14, 0.33, 0.19] },
	'Drums',
	{
		shop: choice('Workshop', ['Closed shop', 'Open bay', 'Parts racks', 'Tank and welder']),
		arm: choice('Boom', ['Resting', 'Reaching out', 'Raised'])
	},
	(values) => {
		const { shop, arm, seed, roof, engine } = values;
		const m = 2 / 22;
		const { parts } = finished(
			[
				[0.95, 0.25, -0.05, -0.15, 0.3],
				[0.9, 0.32, -0.01, -0.18, 0.28],
				[0.72, 0.39, 0.07, -0.21, 0.28],
				[0.5, 0.41, 0.07, -0.22, 0.28],
				[0.44, 0.47, 0.08, -0.23, 0.26],
				[-0.31, 0.47, 0.08, -0.23, 0.26],
				[-0.37, 0.24, 0.08, -0.21, 0.26],
				[-0.82, 0.22, 0.06, -0.17, 0.3],
				[-0.86, 0.17, 0.02, -0.13, 0.3]
			],
			values,
			m,
			{ sides: [-0.29, 0.42, 3] }
		);
		const [elbow, wrist, tip]: Point[] = [
			[
				[0.45, 0.14, 0.375],
				[0.34, 0.57, 0.287],
				[0.3, 0.82, 0.205]
			],
			[
				[0.5, 0.06, 0.42],
				[0.52, 0.5, 0.42],
				[0.5, 0.79, 0.22]
			],
			[
				[0.33, 0.0, 0.48],
				[0.3, 0.32, 0.58],
				[0.24, 0.56, 0.46]
			]
		][arm] as Point[];
		const racks = [-0.25, -0.02, 0.2];
		const inside: ModelPart[] =
			shop === 0
				? [
						...house([-0.18, -0.13, 0.08], [0.46, 0.68, 0.25], m, seed),
						...grate([-0.18, -0.3, 0.335], 0.26, 0.2),
						...cover(-0.18, 0.02, 0.335, 0.24, 0.17)
					]
				: shop === 1
					? [
							deckBox('nozzles', [-0.18, -0.13, 0.08], [0.44, 0.66, 0.012]),
							deckBox('hull', [-0.4, -0.13, 0.08], [0.03, 0.68, 0.25]),
							deckBox('hull', [-0.18, -0.46, 0.08], [0.46, 0.03, 0.25]),
							deckBox('hull', [-0.24, -0.13, 0.31], [0.35, 0.68, 0.025]),
							...grate([-0.24, -0.2, 0.34], 0.2, 0.3),
							...[-0.45, 0.19].map((y) => rod('trim', [0.02, y, 0.08], [-0.08, y, 0.32], 0.014)),
							...[-0.32, -0.12, 0.08].map((y) =>
								block('windows', [-0.2, y, 0.305], [0.22, 0.02, 0.012], { light: 'steady' })
							),
							...loose(rolls(seed, 31), [-0.27, -0.3, 0.092], m),
							...loose(rolls(seed, 32), [-0.27, -0.06, 0.092], m),
							...loose(rolls(seed, 33), [-0.2, 0.12, 0.092], m)
						]
					: shop === 2
						? racks.flatMap((y, i) => [
								...SIDES.map((s) =>
									block('trim', [-0.19 + s * 0.2, y - 0.14, 0.22], [0.016, 0.016, 0.28])
								),
								...[0.09, 0.2, 0.31].map((z) =>
									deckBox('plating', [-0.19, y - 0.11, z], [0.42, 0.13, 0.014])
								),
								...[0.1, 0.21, 0.32].flatMap((z, n) => {
									const random = rolls(seed, 60 + i * 3 + n);
									return [-0.13, 0, 0.13].flatMap((x) =>
										random() < 0.8
											? [
													deckBox(
														(['crates', 'otherCrates', 'hull', 'trim'] as const)[
															Math.floor(random() * 4)
														],
														[-0.19 + x, y - 0.11, z],
														[
															0.07 + random() * 0.045,
															0.08 + random() * 0.03,
															0.035 + random() * 0.05
														]
													)
												]
											: []
									);
								})
							])
						: [
								...house([-0.18, 0.09, 0.08], [0.44, 0.24, 0.23], m, seed, 'otherCrates'),
								deckBox('plating', [-0.18, -0.25, 0.08], [0.44, 0.38, 0.03]),
								...bottle([-0.28, 0.2], [-0.45, -0.06], 0.085),
								...bottle([-0.08, 0.2], [-0.45, -0.06], 0.085, 'crates')
							];
		return workingHull(
			[
				...parts,
				...inside,
				...cabin(22, [-0.18, 0.55, 0.075], 2.8, 2, 'wraparound', roof),
				...nacelle(0.37, -0.57, -0.05, 0.24, 0.42, seed),
				...[-0.44, -0.72].map((y) =>
					block('trim', [0, y, -0.05], [0.72, 0.05, 0.07], { bevel: 0.012 })
				),
				...robotArm([0.3, -0.2, 0.08], elbow, wrist, tip, 0.045, {
					paint: 'crates',
					torch: true
				}).parts.flat(),
				light([tip[0], tip[1] - 0.05, tip[2] + 0.045], 'arc'),
				...grate([0, -0.6, 0.075], 0.24, 0.26),
				...cover(0.24, 0.36, 0.075, 0.2, 0.16),
				...scattered(
					seed,
					[
						[0.18, 0.1, 0.08],
						[0.36, 0.06, 0.08],
						[0.2, 0.6, 0.075],
						[0.12, -0.12, 0.08]
					],
					m
				),
				...railing(
					[
						[0.44, 0.42, 0.075],
						[0.44, 0.2, 0.075],
						[0.44, -0.02, 0.075]
					],
					0.08,
					0.006
				)
			],
			engine,
			[[0.37, -0.8, -0.05, 0.079]],
			[0.482, 0.3, 0.02]
		);
	}
);

function light(at: Point, mode: 'arc' | 'blink' | 'blips' | 'steady', size = 0.03): ModelPart {
	return block('windows', at, [size, size, size], { light: mode, bevel: size * 0.15 });
}

const LETTERS: Record<string, string[]> = {
	A: ['.##.', '#..#', '####', '#..#', '#..#'],
	C: ['.###', '#...', '#...', '#...', '.###'],
	E: ['####', '#...', '###.', '#...', '####'],
	F: ['####', '#...', '###.', '#...', '#...'],
	G: ['.###', '#...', '#.##', '#..#', '.###'],
	H: ['#..#', '#..#', '####', '#..#', '#..#'],
	I: ['#', '#', '#', '#', '#'],
	L: ['#...', '#...', '#...', '#...', '####'],
	M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
	N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
	O: ['.##.', '#..#', '#..#', '#..#', '.##.'],
	P: ['###.', '#..#', '###.', '#...', '#...'],
	R: ['###.', '#..#', '###.', '#.#.', '#..#'],
	S: ['.###', '#...', '.##.', '...#', '###.'],
	T: ['###', '.#.', '.#.', '.#.', '.#.'],
	U: ['#..#', '#..#', '#..#', '#..#', '.##.'],
	X: ['#..#', '#..#', '.##.', '#..#', '#..#'],
	Z: ['####', '..#.', '.#..', '#...', '####']
};
const NOTICES = [
	'EAT',
	'OPEN',
	'SALE',
	'FUEL',
	'HOTEL',
	'RAMEN',
	'LOANS',
	'TOOLS',
	'PIZZA',
	'CARGO',
	'TAXI',
	'SHIPS'
];
const PATTERNS = 4;

function display(
	corner: Point,
	u: Point,
	v: Point,
	[long, tall]: [number, number],
	random: () => number
): ModelPart[] {
	const out = cross(u, v);
	const spot = (a: number, b: number, lift = 0): Point =>
		add(add(add(corner, u, a), v, b), out, lift);
	const pane = (
		color: Paint,
		[a, b]: [number, number],
		[c, d]: [number, number],
		lift: number,
		more: Parameters<typeof sheet>[3] = {}
	) =>
		sheet(color, [spot(a, c, lift), spot(b, c, lift), spot(b, d, lift), spot(a, d, lift)], 0.006, {
			surface: undefined,
			...more
		});
	const parts: ModelPart[] = [
		pane('plating', [-0.025, long + 0.025], [-0.025, tall + 0.025], -0.012),
		pane('nozzles', [0, long], [0, tall], 0),
		...[0, tall].map((b) =>
			rod('trim', spot(-0.03, b, 0.004), spot(long + 0.03, b, 0.004), 0.014, {}, 6)
		),
		...[0, long].map((a) => rod('trim', spot(a, 0, 0.004), spot(a, tall, 0.004), 0.014, {}, 6)),
		...Array.from({ length: 7 }, (_, i) =>
			rod(
				'plating',
				spot((long * (i + 0.5)) / 7, 0.01, -0.03),
				spot((long * (i + 0.5)) / 7, tall - 0.01, -0.03),
				0.01,
				near,
				5
			)
		)
	];
	const word = NOTICES[Math.floor(random() * NOTICES.length)];
	const pattern = Math.floor(random() * PATTERNS);
	const letters = [...word].map((letter) => LETTERS[letter]);
	const columns = letters.reduce((sum, rows) => sum + rows[0].length + 1, -1);
	const dot = Math.min((long * 0.88) / columns, (tall * 0.6) / 5);
	const start = (long - columns * dot) / 2;
	const base = tall * 0.56 - dot * 2.5;
	let column = 0;
	for (const rows of letters) {
		rows.forEach((row, r) => {
			for (const { index, 0: run } of row.matchAll(/#+/g)) {
				const a = start + (column + index) * dot;
				const b = base + (4 - r) * dot;
				parts.push(
					pane(
						'windows',
						[a + dot * 0.06, a + (run.length - 0.06) * dot],
						[b + dot * 0.06, b + dot * 0.94],
						0.006,
						{
							light: 'steady'
						}
					)
				);
			}
		});
		column += rows[0].length + 1;
	}
	const bulb = (a: number, b: number, i: number) =>
		pane('rightLight', [a - 0.011, a + 0.011], [b - 0.011, b + 0.011], 0.006, {
			light: i % 3 ? 'steady' : 'blips'
		});
	const count = Math.round(long / 0.06);
	const rows = [[tall * 0.06], [tall * 0.94], [tall * 0.06, tall * 0.94], []][pattern];
	parts.push(
		...rows.flatMap((b) =>
			Array.from({ length: count }, (_, i) => bulb((long * (i + 0.5)) / count, b, i))
		),
		...(pattern === 3
			? [0.06, 0.12].map((b, i) =>
					pane(
						'rightLight',
						[long * 0.06, long * (i ? 0.7 : 0.94)],
						[tall * b, tall * (b + 0.035)],
						0.006,
						{
							light: 'steady'
						}
					)
				)
			: [])
	);
	return parts;
}

export const MARQUEE = vessel(
	'marquee',
	'Marquee',
	'vey',
	1,
	'A local advertising barge whose folding display banks carry paid notices along the approach lanes.',
	[0.58, 0.54, 0.43],
	{ crates: [0.6, 0.17, 0.025], otherCrates: [0.25, 0.265, 0.27] },
	'Slots',
	{
		boards: choice('Displays', [
			'A-frame',
			'Open wings',
			'Flat bed',
			'Upright pair',
			'Three in a row'
		])
	},
	(values) => {
		const { boards, seed, roof, engine } = values;
		const m = 2 / 38;
		const random = rolls(seed, 5);
		const { parts } = finished(
			[
				[0.97, 0.1, -0.01, -0.09, 0.3],
				[0.93, 0.13, 0.03, -0.11, 0.28],
				[0.8, 0.2, 0.088, -0.14, 0.26],
				[0.56, 0.24, 0.09, -0.16, 0.26],
				[0.51, 0.31, 0.05, -0.17, 0.24],
				[-0.68, 0.31, 0.05, -0.17, 0.24],
				[-0.73, 0.24, 0.04, -0.14, 0.26],
				[-0.8, 0.2, 0.0, -0.11, 0.3]
			],
			values,
			m,
			{ seams: 11, sides: [-0.62, 0.48, 7] }
		);
		const right: Point = [0, 1, 0];
		const left: Point = [0, -1, 0];
		const [aft, fore] = [-0.6, 0.43];
		const long = fore - aft;
		const shown: ModelPart[] = [];
		const strut = (a: Point, b: Point, r = 0.014) => rod('trim', a, b, r, MIRROR, 6);
		const posts = [-0.55, -0.25, 0.08, 0.38];
		if (boards === 0) {
			const v: Point = [-0.8, 0, 0.6];
			shown.push(
				...display([0.45, aft, 0.115], right, v, [long, 0.44], random),
				...display([-0.45, fore, 0.115], left, [0.8, 0, 0.6], [long, 0.44], random),
				...posts.flatMap((y) => [
					strut([0.09, y, 0.35], [0.28, y, 0.04]),
					strut([0.4, y, 0.12], [0.27, y, 0.03]),
					rod('trim', [-0.09, y, 0.35], [0.09, y, 0.35], 0.012, {}, 6)
				])
			);
		} else if (boards === 1) {
			shown.push(
				...display([0.07, fore, 0.17], left, [0.9, 0, 0.436], [long, 0.42], random),
				...display([-0.07, aft, 0.17], right, [-0.9, 0, 0.436], [long, 0.42], random),
				...posts.flatMap((y) => [
					strut([0.38, y, 0.29], [0.24, y, 0.04]),
					strut([0.14, y, 0.17], [0.14, y, 0.03])
				])
			);
		} else if (boards === 2) {
			shown.push(
				...display([0.4, aft, 0.2], right, [-1, 0, 0], [long, 0.8], random),
				...posts.flatMap((y) => [
					strut([0.36, y, 0.18], [0.2, y, 0.04]),
					strut([0.1, y, 0.18], [0.2, y, 0.04])
				])
			);
		} else if (boards === 3) {
			shown.push(
				...display([0.13, aft, 0.13], right, [-0.12, 0, 0.993], [long, 0.38], random),
				...display([-0.13, fore, 0.13], left, [0.12, 0, 0.993], [long, 0.38], random),
				...posts.flatMap((y) => [
					strut([0.13, y, 0.13], [0.13, y, 0.04]),
					strut([0.11, y, 0.22], [0.27, y, 0.05])
				]),
				deckBox('hull', [0, (aft + fore) / 2, 0.5], [0.22, long, 0.03], { bevel: 0.008 }),
				...grate([0, -0.3, 0.535], 0.12, 0.3, 9),
				...[-0.5, -0.05, 0.2, 0.36].map((y) => light([0, y, 0.545], 'blink', 0.022))
			);
		} else {
			for (const [i, y] of [-0.58, -0.22, 0.14].entries()) {
				const tilt: Point = i % 2 ? [0.94, 0, 0.342] : [-0.94, 0, 0.342];
				shown.push(
					...display(
						[i % 2 ? -0.36 : 0.36, i % 2 ? y + 0.3 : y, 0.13],
						i % 2 ? left : right,
						tilt,
						[0.3, 0.74],
						random
					),
					...[0.05, 0.25].map((v) => strut([0.2, y + v, 0.18], [0.24, y + v, 0.04])),
					rod('plating', [0, y + 0.15, 0.04], [0, y + 0.15, 0.24], 0.04)
				);
			}
		}
		return workingHull(
			[
				...parts,
				...shown,
				...cabin(38, [0, 0.72, 0.088], 2.7, 1, 'raked', roof),
				...nacelle(0.41, -0.52, -0.06, 0.22, 0.5, seed),
				...[-0.36, -0.64].map((y) =>
					block('trim', [0, y, -0.06], [0.82, 0.045, 0.06], { bevel: 0.01 })
				),
				...grate([0.12, -0.74, 0.04], 0.12, 0.1, 5, true),
				deckBox('plating', [0, 0.54, 0.08], [0.3, 0.12, 0.09], { bevel: 0.015 }),
				...cover(0, 0.54, 0.172, 0.12, 0.08),
				...scattered(
					seed,
					[
						[0.14, 0.55, 0.085],
						[-0.12, 0.83, 0.075],
						[0.11, 0.84, 0.07],
						[-0.17, 0.58, 0.085]
					],
					m
				)
			],
			engine,
			[[0.41, -0.79, -0.06, 0.077]],
			[0.33, 0.3, 0.02]
		);
	},
	{ windows: [1, 0.36, 0.12] }
);

export const BINRUNNER = vessel(
	'binrunner',
	'Refuse scow',
	'hallam',
	2,
	'Collects a port’s trash, sealed in a compactor or piled in open skips. Hook shoes accept the same bins used on station concourses.',
	[0.16, 0.37, 0.23],
	{ crates: [0.5, 0.33, 0.02], otherCrates: [0.66, 0.62, 0.52] },
	'Slots',
	{
		body: choice('Body', ['Compactor', 'Open skip', 'Wheelie bins', 'Three hoppers', 'Round drum'])
	},
	(values) => {
		const { body, seed, load, roof, engine } = values;
		const m = 2 / 34;
		const { parts } = finished(
			[
				[0.93, 0.31, 0.03, -0.17, 0.26],
				[0.88, 0.38, 0.1, -0.21, 0.24],
				[0.5, 0.4, 0.12, -0.24, 0.24],
				[0.45, 0.45, 0.06, -0.25, 0.22],
				[-0.36, 0.45, 0.06, -0.25, 0.22],
				[-0.42, 0.3, 0.06, -0.23, 0.22],
				[-0.82, 0.29, 0.05, -0.19, 0.24],
				[-0.86, 0.25, 0.0, -0.16, 0.26]
			],
			values,
			m,
			{ seams: 9, sides: [-0.34, 0.42, 5] }
		);
		const [aft, fore] = [-0.76, 0.42];
		const long = fore - aft;
		const middle = (aft + fore) / 2;
		const waste: ModelPart[] = [];
		const skip = (
			[x, y]: [number, number],
			[w, l, h]: Point,
			paint: Paint,
			fill: number,
			use: number
		) => {
			const z = 0.07;
			waste.push(
				deckBox('nozzles', [x, y, z], [w * 0.94, l * 0.96, h * 0.3]),
				...SIDES.flatMap((s) => [
					sheet(
						paint,
						[
							[x + s * w * 0.42, y - l / 2, z],
							[x + s * w * 0.42, y + l / 2, z],
							[x + s * w * 0.5, y + l / 2, z + h],
							[x + s * w * 0.5, y - l / 2, z + h]
						],
						0.022,
						{ surface: undefined }
					),
					rod(
						'trim',
						[x + s * w * 0.5, y - l / 2, z + h],
						[x + s * w * 0.5, y + l / 2, z + h],
						0.018,
						{},
						6
					),
					deckBox(paint, [x, y + s * l * 0.48, z], [w * 0.96, 0.024, h]),
					rod(
						'trim',
						[x - w * 0.5, y + s * l * 0.49, z + h],
						[x + w * 0.5, y + s * l * 0.49, z + h],
						0.018,
						{},
						6
					),
					...Array.from({ length: Math.round(l / 0.14) }, (_, i) => {
						const at = y - l / 2 + (l * (i + 0.5)) / Math.round(l / 0.14);
						return beam(
							'plating',
							[x + s * w * 0.435, at, z + h * 0.04],
							[x + s * w * 0.515, at, z + h * 0.96],
							0.017
						);
					})
				]),
				...(fill
					? heap(
							seed + use,
							[x - w * 0.43, x + w * 0.43],
							[y - l * 0.44, y + l * 0.44],
							z + h * (0.3 + 0.55 * fill),
							h * 0.35 * fill,
							0.055,
							Math.round(l * 46 * (0.5 + fill * 0.5))
						)
					: [])
			);
		};
		if (body === 0) {
			const box = hullOf([
				[fore, 0.33, 0.33, 0.07, 0.3],
				[fore - 0.07, 0.42, 0.42, 0.07, 0.3],
				[-0.42, 0.42, 0.42, 0.07, 0.3],
				[-0.48, 0.44, 0.45, 0.05, 0.26],
				[-0.68, 0.44, 0.45, 0.05, 0.26],
				[aft - 0.04, 0.4, 0.3, 0.05, 0.26]
			]);
			waste.push(
				...box.body('hull'),
				...[0.27, 0.11, -0.05, -0.21, -0.37].map((y) =>
					box.band('plating', [y - 0.017, y + 0.017], 0.02)
				),
				...painted(box, values.scheme, [-0.4, 0.33], seed),
				...bays(box, rolls(seed, 13), [-0.67, -0.5], 1, 2, [0.1, 0.8], m * 1.6),
				...bays(box, rolls(seed, 14), [-0.67, -0.5], 1, 6, [0.2, 0.9], m * 1.6),
				...cover(0.12, 0.19, 0.424, 0.17, 0.09, true),
				...cover(0, 0.03, 0.424, 0.36, 0.09),
				...grate([0, -0.13, 0.424], 0.34, 0.09, 4),
				...cover(0.12, -0.29, 0.424, 0.17, 0.09, true),
				...SIDES.flatMap((s) => [
					rod('trim', [s * 0.3, -0.5, 0.47], [s * 0.3, -0.72, 0.39], 0.024),
					rod('nozzles', [s * 0.3, -0.38, 0.45], [s * 0.3, -0.56, 0.47], 0.034),
					light([s * 0.38, -0.6, 0.465], s > 0 ? 'blink' : 'blips')
				]),
				...Array.from({ length: load }, (_, i) => {
					const random = rolls(seed, 70 + i);
					return solid(
						random() < 0.6 ? 'nozzles' : 'otherCrates',
						ball([-0.26 + i * 0.13, -0.8, 0.09], 0.075, 0),
						ball([-0.26 + i * 0.13, -0.8, 0.2], 0.045, random()),
						{ surface: 'rough' }
					);
				}),
				deckBox('trim', [0, -0.82, 0.04], [0.74, 0.16, 0.03])
			);
		} else if (body === 1) skip([0, middle], [0.88, long, 0.29], 'hull', load / 5, 0);
		else if (body === 3)
			for (const [i, y] of [0.22, -0.17, -0.56].entries()) {
				const fill = Math.max(0, Math.min(1, (load * 3) / 5 - i));
				skip([0, y], [0.84, 0.36, 0.27], (['otherCrates', 'hull', 'crates'] as const)[i], fill, i);
			}
		else if (body === 4) {
			const drumAt: [number, number] = [0, 0.27];
			const shell = (y: number, r: number): Point[] =>
				Array.from({ length: 14 }, (_, i) => {
					const turn = ((i + 0.5) / 14) * TURN;
					return [drumAt[0] + Math.cos(turn) * r, y, drumAt[1] + Math.sin(turn) * r * 0.82];
				});
			const profile = [
				[0.4, 0.22],
				[0.33, 0.33],
				[0.18, 0.38],
				[-0.42, 0.38],
				[-0.6, 0.3],
				[-0.78, 0.23]
			];
			waste.push(
				...profile
					.slice(1)
					.map(([y, r], i) => solid('hull', shell(y, r), shell(profile[i][0], profile[i][1]))),
				...[0.14, -0.04, -0.22, -0.4].map((y) =>
					solid('trim', shell(y - 0.014, 0.392), shell(y + 0.014, 0.392))
				),
				solid('otherCrates', shell(-0.2, 0.384), shell(-0.06, 0.384), { surface: undefined }),
				solid('nozzles', shell(-0.785, 0.19), shell(-0.77, 0.19)),
				...[0.05, -0.5].flatMap((y) => [
					deckBox('plating', [0.24, y, 0.05], [0.16, 0.12, 0.09], MIRROR),
					...tyre([0.27, y, 0.09], [0, 1, 0], 0.05, MIRROR)
				]),
				...heap(seed, [-0.2, 0.2], [-0.88, -0.74], 0.12, 0.03, 0.04, load * 5)
			);
		} else {
			const random = rolls(seed, 15);
			const count = Math.round((load / 5) * 18);
			waste.push(
				deckBox('plating', [0, middle, 0.055], [0.86, long, 0.03]),
				...Array.from({ length: count }, (_, i) => {
					const [column, row] = [i % 3, Math.floor(i / 3)];
					const paint = (['hull', 'otherCrates', 'crates', 'trim'] as const)[
						Math.floor(random() * 4)
					];
					const [x, y] = [(column - 1) * 0.275, fore - 0.1 - row * 0.196];
					return [
						block(paint, [x, y, 0.2], [0.235, 0.15, 0.23], { bevel: 0.015 }),
						block(random() < 0.7 ? paint : 'nozzles', [x, y - 0.005, 0.328], [0.25, 0.17, 0.028], {
							bevel: 0.01
						}),
						block('nozzles', [x, y - 0.088, 0.31], [0.17, 0.014, 0.022], near),
						block('trim', [x, y + 0.077, 0.21], [0.09, 0.008, 0.07], near),
						...SIDES.map((s) =>
							block('nozzles', [x + s * 0.1, y - 0.07, 0.095], [0.03, 0.045, 0.045], near)
						)
					];
				}).flat(),
				...SIDES.flatMap((s) => [
					rod('trim', [s * 0.425, aft, 0.23], [s * 0.425, fore, 0.23], 0.013),
					...[aft, -0.4, -0.02, fore].map((y) =>
						rod('trim', [s * 0.425, y, 0.06], [s * 0.425, y, 0.23], 0.013)
					)
				])
			);
		}
		return workingHull(
			[
				...parts,
				...waste,
				...cabin(34, [0.12, 0.68, 0.105], 2.8, 2, 'upright', roof),
				...nacelle(0.43, -0.62, -0.115, 0.23, 0.38, seed),
				...[-0.5, -0.74].map((y) =>
					block('trim', [0, y, -0.12], [0.84, 0.045, 0.07], { bevel: 0.01 })
				),
				...grate([-0.2, 0.64, 0.115], 0.2, 0.2),
				...scattered(
					seed,
					[
						[-0.2, 0.82, 0.095],
						[-0.34, 0.64, 0.105],
						[0.3, 0.82, 0.095],
						[0.32, 0.6, 0.105]
					],
					m * 1.1
				),
				...SIDES.flatMap((s) => tyre([s * 0.455, 0.6, -0.02], [1, 0, 0], 0.055, near))
			],
			engine,
			[[0.43, -0.81, -0.115, 0.088]],
			[0.465, 0.2, -0.02]
		);
	},
	{ carries: true }
);

function ball([x, y, z]: Point, r: number, turned: number): Point[] {
	return Array.from({ length: 7 }, (_, i) => {
		const turn = ((i + turned) / 7) * TURN;
		return [x + Math.cos(turn) * r, y + Math.sin(turn) * r * 0.8, z];
	});
}

export const CLEATHAND = vessel(
	'cleathand',
	'Push tug',
	'sund',
	2,
	'Squat and strong for its size. Rubber-faced cheeks take the load while the recessed center saddle locks onto a barge’s docking cleat.',
	[0.4, 0.42, 0.42],
	{ crates: [0.6, 0.17, 0.025], otherCrates: [0.25, 0.265, 0.27] },
	'Clusters',
	{
		fenders: choice('Fenders', ['Tyres', 'Rubber bars', 'Rolled mats']),
		stern: choice('After deck', ['Big winch', 'Twin stacks', 'Towing arch', 'Bunks and stores'])
	},
	(values) => {
		const { fenders, stern, seed, roof, engine } = values;
		const m = 2 / 28;
		const { parts } = finished(
			[
				[0.6, 0.2, 0.1, -0.16, 0.26],
				[0.54, 0.27, 0.15, -0.22, 0.24],
				[0.22, 0.3, 0.17, -0.27, 0.24],
				[0.17, 0.52, 0.17, -0.28, 0.24],
				[-0.32, 0.56, 0.17, -0.28, 0.24],
				[-0.4, 0.27, 0.16, -0.24, 0.24],
				[-0.8, 0.25, 0.1, -0.18, 0.26],
				[-0.85, 0.2, 0.05, -0.14, 0.28]
			],
			values,
			m,
			{ sides: [-0.3, 0.14, 3], fitted: [0.06, 0.42] }
		);
		const cheek = hullOf(
			[
				[0.93, 0.115, 0.1, -0.15, 0.22],
				[0.88, 0.14, 0.13, -0.18, 0.22],
				[0.3, 0.15, 0.15, -0.2, 0.22],
				[0.1, 0.15, 0.17, -0.22, 0.22]
			],
			0.41
		);
		const side = (y: number, z: number): ModelPart[] =>
			fenders === 0
				? [
						...tyre([0.585, y, z], [1, 0, 0], 0.085, MIRROR),
						rod('trim', [0.58, y, z + 0.06], [0.545, y, 0.17], 0.007, fineBoth, 5)
					]
				: fenders === 1
					? [
							block('nozzles', [0.585, y, z], [0.05, 0.135, 0.17], { ...MIRROR, bevel: 0.02 }),
							block('trim', [0.605, y, z], [0.018, 0.03, 0.18], fineBoth)
						]
					: [
							rod(
								'otherCrates',
								[0.585, y - 0.065, z],
								[0.585, y + 0.065, z],
								0.045,
								{ ...MIRROR, surface: 'rough' },
								9
							),
							...[-0.04, 0.04].map((v) =>
								rod(
									'trim',
									[0.585, y + v - 0.006, z],
									[0.585, y + v + 0.006, z],
									0.049,
									fineBoth,
									9
								)
							)
						];
		const after: ModelPart[] =
			stern === 0
				? [
						deckBox('plating', [0, -0.55, 0.14], [0.42, 0.26, 0.03]),
						rod('nozzles', [-0.13, -0.55, 0.26], [0.13, -0.55, 0.26], 0.075, {}, 14),
						...[-0.08, -0.03, 0.02, 0.07].map((x) =>
							rod('trim', [x, -0.55, 0.26], [x + 0.022, -0.55, 0.26], 0.08, near, 14)
						),
						...SIDES.flatMap((s) => [
							rod('crates', [s * 0.13, -0.55, 0.26], [s * 0.16, -0.55, 0.26], 0.115, {}, 16),
							deckBox('hull', [s * 0.19, -0.55, 0.15], [0.05, 0.16, 0.16], { front: [1, 0.7] })
						]),
						rod('nozzles', [0, -0.62, 0.23], [0, -0.82, 0.12], 0.012)
					]
				: stern === 1
					? SIDES.flatMap((s) => [
							solid(
								'hull',
								ring8([s * 0.13, -0.52, 0.14], 0.09),
								ring8([s * 0.13, -0.56, 0.4], 0.075)
							),
							solid(
								'otherCrates',
								ring8([s * 0.13, -0.545, 0.29], 0.084),
								ring8([s * 0.13, -0.553, 0.35], 0.08),
								{
									surface: undefined
								}
							),
							solid(
								'nozzles',
								ring8([s * 0.13, -0.56, 0.4], 0.082),
								ring8([s * 0.13, -0.562, 0.42], 0.082)
							),
							...grate([s * 0.13, -0.72, 0.13], 0.16, 0.12, 5)
						])
					: stern === 2
						? [
								...SIDES.flatMap((s) => [
									beam('crates', [s * 0.24, -0.48, 0.13], [s * 0.2, -0.56, 0.42], 0.034),
									beam('trim', [s * 0.24, -0.76, 0.1], [s * 0.2, -0.57, 0.4], 0.022)
								]),
								beam('crates', [-0.22, -0.56, 0.42], [0.22, -0.56, 0.42], 0.036),
								...[-0.12, 0.12].map((x) =>
									block('windows', [x, -0.6, 0.41], [0.07, 0.02, 0.04], { light: 'steady' })
								),
								rod('trim', [0, -0.56, 0.4], [0, -0.56, 0.3], 0.02),
								torus('trim', [0, -0.56, 0.26], [0, 1, 0], 0.035, 0.011),
								...grate([0, -0.65, 0.13], 0.24, 0.18)
							]
						: [
								...house([0, -0.55, 0.14], [0.4, 0.3, 0.15], m, seed, 'otherCrates'),
								...scattered(
									seed + 1,
									[
										[-0.1, -0.56, 0.29],
										[0.1, -0.54, 0.29]
									],
									m,
									1
								)
							];
		return workingHull(
			[
				...parts,
				...cheek.body('hull'),
				...plating(cheek, 5, { rail: 0 }),
				...painted(cheek, values.scheme === 0 ? 0 : 4, [0.16, 0.8], seed),
				...bays(cheek, rolls(seed, 16), [0.3, 0.84], 3, 2, [0.1, 0.8], m),
				...grate([0.41, 0.66, 0.143], 0.17, 0.2, 7, true),
				...cover(0.41, 0.42, 0.15, 0.18, 0.18, true),
				block('plating', [0.41, 0.94, -0.025], [0.27, 0.05, 0.27], { ...MIRROR, bevel: 0.03 }),
				...[-0.09, -0.025, 0.04].map((z) =>
					block('nozzles', [0.41, 0.977, z], [0.26, 0.035, 0.045], { ...MIRROR, bevel: 0.012 })
				),
				...[0.34, 0.5].flatMap((y) => [
					beam('trim', [0.2, y - 0.08, 0.06], [0.33, y, 0.08], 0.036, undefined, MIRROR),
					beam('trim', [0.2, y - 0.08, -0.17], [0.33, y, -0.13], 0.036, undefined, MIRROR)
				]),
				block('trim', [0, 0.6, -0.02], [0.3, 0.12, 0.2], {
					hollow: 0.72,
					open: 'front',
					bevel: 0.03
				}),
				...[0.06, -0.08, -0.22].flatMap((y) => side(y, -0.06)),
				...house([0, -0.03, 0.17], [0.56, 0.44, 0.11], m, seed),
				...cabin(28, [0, 0.03, 0.28], 3.1, 2, 'wraparound', roof),
				...nacelle(0.41, -0.58, -0.105, 0.33, 0.46, seed),
				...[-0.46, -0.72].map((y) =>
					block('trim', [0, y, -0.1], [0.8, 0.055, 0.09], { bevel: 0.014 })
				),
				...after,
				...[0.42, -0.42].flatMap((x) => [
					...railing(
						[
							[x * 1.2, 0.12, 0.17],
							[x * 1.24, -0.08, 0.17],
							[x * 1.26, -0.3, 0.17]
						],
						0.075,
						0.006
					)
				]),
				...scattered(
					seed,
					[
						[0.4, 0.05, 0.17],
						[-0.4, 0.05, 0.17],
						[0.42, -0.2, 0.17],
						[-0.42, -0.2, 0.17],
						[0.1, 0.42, 0.155],
						[-0.1, 0.44, 0.155]
					],
					m
				),
				light([0, 0.53, 0.165], 'blink', 0.035)
			],
			engine,
			[[0.41, -0.81, -0.105, 0.151]],
			[0.565, -0.36, 0.05]
		);
	}
);

function ring8([x, y, z]: Point, r: number): Point[] {
	return Array.from({ length: 10 }, (_, i) => {
		const turn = ((i + 0.5) / 10) * TURN;
		return [x + Math.cos(turn) * r, y + Math.sin(turn) * r * 1.25, z];
	});
}

export const PALLET_MITE = vessel(
	'pallet-mite',
	'Pallet carrier',
	'hallam',
	1,
	'A yard carrier that can put a seated operator in its forward cab. Four capture shoes secure a single pallet behind it.',
	[0.66, 0.62, 0.52],
	{ crates: [0.4, 0.09, 0.03], otherCrates: [0.08, 0.2, 0.12] },
	'Slots',
	{ frame: choice('Deck frame', ['Posts', 'Side gates', 'Roll cage']) },
	(values) => {
		const { frame, seed, roof, engine } = values;
		const m = 2 / 11;
		const { parts } = finished(
			[
				[0.94, 0.27, 0.05, -0.14, 0.26],
				[0.88, 0.35, 0.1, -0.18, 0.24],
				[0.36, 0.37, 0.1, -0.2, 0.22],
				[0.32, 0.34, 0.04, -0.2, 0.22],
				[-0.56, 0.34, 0.04, -0.2, 0.22],
				[-0.62, 0.27, 0.02, -0.16, 0.24],
				[-0.8, 0.24, -0.01, -0.13, 0.26]
			],
			values,
			m * 0.4,
			{ sides: [0.4, 0.84, 2] }
		);
		const sponson = hullOf(
			[
				[0.66, 0.06, 0.02, -0.12, 0.3],
				[0.6, 0.105, 0.075, -0.16, 0.26],
				[-0.24, 0.115, 0.085, -0.17, 0.26],
				[-0.34, 0.08, 0.05, -0.14, 0.3]
			],
			0.455
		);
		const guard: ModelPart[] =
			frame === 0
				? [-0.5, 0.29].flatMap((y) => [
						block('trim', [0.372, y, 0.2], [0.04, 0.05, 0.32], MIRROR),
						block('crates', [0.372, y, 0.37], [0.05, 0.06, 0.03], MIRROR)
					])
				: frame === 1
					? [
							...[0.12, 0.2, 0.28].map((z) =>
								rod('trim', [0.378, -0.5, z], [0.378, 0.29, z], 0.013, MIRROR, 6)
							),
							...[-0.5, -0.24, 0.03, 0.29].map((y) =>
								block('plating', [0.378, y, 0.17], [0.032, 0.036, 0.26], MIRROR)
							)
						]
					: [
							...[-0.5, -0.1, 0.29].flatMap((y) => [
								rod('crates', [0.385, y, 0.05], [0.385, y, 0.4], 0.018, MIRROR, 7),
								rod('crates', [-0.385, y, 0.4], [0.385, y, 0.4], 0.018, {}, 7)
							]),
							rod('crates', [0.385, -0.5, 0.4], [0.385, 0.29, 0.4], 0.018, MIRROR, 7)
						];
		return workingHull(
			[
				...parts,
				...sponson.body('hull'),
				...plating(sponson, 4, { rail: 0 }),
				...painted(sponson, values.scheme, [-0.22, 0.56], seed),
				...bays(sponson, rolls(seed, 17), [-0.2, 0.54], 4, 2, [0.1, 0.72], m * 0.45),
				...grate([0.46, -0.1, 0.086], 0.13, 0.2, 7, true),
				...cover(0.46, 0.14, 0.086, 0.13, 0.15, true),
				...cover(0.46, 0.38, 0.082, 0.13, 0.15, true),
				...cabin(11, [0, 0.6, 0.1], 2.08, 1, 'upright', roof),
				deckBox('plating', [0, -0.1, 0.035], [0.76, 0.86, 0.02]),
				...Array.from({ length: 9 }, (_, i) =>
					deckBox('nozzles', [0, -0.48 + i * 0.095, 0.055], [0.72, 0.03, 0.006], near)
				),
				...[-0.47, 0.26].map((y) =>
					block('trim', [0.36, y, 0.075], [0.1, 0.11, 0.07], { ...MIRROR, bevel: 0.014 })
				),
				...pallet(values, [0, -0.105, 0.062], [0.69, 0.74, 0.29]),
				...guard,
				...nacelle(0.44, -0.6, -0.055, 0.25, 0.4, seed),
				...[-0.5, -0.72].map((y) =>
					block('trim', [0, y, -0.07], [0.86, 0.05, 0.07], { bevel: 0.012 })
				),
				...scattered(
					seed,
					[
						[0.46, 0.27, 0.09],
						[-0.46, 0.27, 0.09],
						[0.46, 0.51, 0.085],
						[-0.46, 0.51, 0.085]
					],
					m * 0.55,
					0.6
				),
				light([0.36, -0.55, 0.06], 'blink', 0.035),
				light([-0.36, -0.55, 0.06], 'blips', 0.035)
			],
			engine,
			[[0.44, -0.82, -0.055, 0.093]],
			[0.575, 0.3, 0.01]
		);
	},
	{ carries: true }
);

export const LIFT_SHOE = vessel(
	'lift-shoe',
	'Dock loader',
	'hallam',
	1,
	'A shipyard forklift with two prongs on a transverse carriage. Its offset cab gives the operator a clear view of the load and the guide rails.',
	[0.72, 0.28, 0.067],
	{ crates: [0.42, 0.27, 0.03], otherCrates: [0.66, 0.62, 0.52] },
	'Drums',
	{
		mast: {
			label: 'Mast height',
			min: 0.8,
			max: 1.7,
			step: 0.1,
			start: 1.1,
			usual: [0.8, 1, 1.1, 1.2, 1.4, 1.6]
		},
		weight: choice('Counterweight', ['Slab', 'Stacked plates', 'Tanks', 'Engine deck'])
	},
	(values) => {
		const { mast, weight, seed, roof, engine } = values;
		const m = 2 / 16;
		const { hull, parts } = finished(
			[
				[0.36, 0.33, 0.04, -0.2, 0.22],
				[0.3, 0.42, 0.1, -0.25, 0.2],
				[-0.2, 0.44, 0.14, -0.29, 0.2],
				[-0.25, 0.49, 0.14, -0.3, 0.2],
				[-0.42, 0.49, 0.14, -0.3, 0.2],
				[-0.48, 0.25, 0.14, -0.28, 0.22],
				[-0.8, 0.24, 0.1, -0.22, 0.24],
				[-0.86, 0.19, 0.03, -0.17, 0.26]
			],
			{ ...values, bow: 1 },
			m * 0.55,
			{ sides: [-0.18, 0.28, 3] }
		);
		const top = 0.12 + 0.24 * mast;
		const low = -0.16;
		const raise = -0.1 + 0.05 * (seed % 4);
		const back: ModelPart[] =
			weight === 0
				? [
						block('hull', [0, -0.62, 0.21], [0.4, 0.34, 0.2], { bevel: 0.03, front: [0.96, 0.9] }),
						...Array.from({ length: 5 }, (_, i) =>
							sheet(
								'crates',
								[
									[-0.17 + i * 0.075, -0.794, 0.14],
									[-0.13 + i * 0.075, -0.794, 0.14],
									[-0.09 + i * 0.075, -0.794, 0.27],
									[-0.13 + i * 0.075, -0.794, 0.27]
								],
								0.006,
								{ surface: undefined }
							)
						),
						...cover(0, -0.6, 0.312, 0.24, 0.16)
					]
				: weight === 1
					? [0, 1, 2, 3].flatMap((i) => [
							deckBox(
								i % 2 ? 'plating' : 'hull',
								[0, -0.63, 0.13 + i * 0.055],
								[0.46 - i * 0.03, 0.34 - i * 0.02, 0.046],
								{
									bevel: 0.008
								}
							),
							...SIDES.map((s) =>
								deckBox(
									'trim',
									[s * (0.17 - i * 0.01), -0.63, 0.13 + i * 0.055],
									[0.04, 0.35 - i * 0.02, 0.05],
									near
								)
							)
						])
					: weight === 2
						? [
								deckBox('plating', [0, -0.62, 0.12], [0.44, 0.36, 0.03]),
								...bottle([-0.11, 0.24], [-0.8, -0.45], 0.095, 'hull'),
								...bottle([0.11, 0.24], [-0.8, -0.45], 0.095, 'crates')
							]
						: [
								deckBox('nozzles', [0, -0.62, 0.12], [0.42, 0.34, 0.06]),
								...[-0.72, -0.62, -0.52].flatMap((y) => [
									deckBox('trim', [0, y, 0.17], [0.26, 0.07, 0.08], { bevel: 0.015 }),
									...SIDES.map((s) => rod('crates', [s * 0.13, y, 0.22], [s * 0.21, y, 0.15], 0.02))
								]),
								...SIDES.map((s) =>
									rod('trim', [s * 0.17, -0.5, 0.18], [s * 0.17, -0.53, 0.4], 0.024, {}, 9)
								),
								...railing(
									[
										[-0.21, -0.79, 0.13],
										[-0.21, -0.45, 0.13]
									],
									0.12,
									0.008
								)
							];
		return workingHull(
			[
				...parts,
				...cabin(16, [-0.2, 0.0, 0.13], 2.45, 1, 'upright', roof),
				...back,
				...nacelle(0.41, -0.66, -0.065, 0.27, 0.36, seed),
				...[-0.58, -0.76].map((y) =>
					block('trim', [0, y, -0.08], [0.8, 0.05, 0.08], { bevel: 0.012 })
				),
				...[0.29].flatMap((x) => [
					block('hull', [x, 0.415, (low + top) / 2], [0.045, 0.085, top - low], MIRROR),
					block(
						'nozzles',
						[x - 0.03, 0.415, (low + top) / 2],
						[0.018, 0.05, top - low - 0.03],
						MIRROR
					),
					block('trim', [x, 0.465, (low + top) / 2], [0.055, 0.016, top - low], MIRROR),
					rod('trim', [x - 0.07, 0.4, low], [x - 0.07, 0.4, blend(low, top, 0.72)], 0.018, MIRROR),
					rod(
						'plating',
						[x - 0.07, 0.4, low],
						[x - 0.07, 0.4, blend(low, top, 0.4)],
						0.027,
						MIRROR
					),
					beam('trim', [0.36, -0.1, 0.13], [x, 0.385, top - 0.05], 0.022, undefined, MIRROR),
					beam('crates', [0.36, 0.3, -0.12], [x, 0.39, low + 0.03], 0.034, undefined, MIRROR)
				]),
				...[low + 0.02, top - 0.02].map((z) =>
					block('hull', [0, 0.415, z], [0.62, 0.07, 0.045], { bevel: 0.008 })
				),
				block('trim', [0, 0.41, blend(low, top, 0.55)], [0.56, 0.035, 0.03]),
				...[raise + 0.02, raise + 0.16].map((z) =>
					block('crates', [0, 0.493, z], [0.7, 0.035, 0.05], { bevel: 0.008 })
				),
				...[-0.22, -0.11, 0, 0.11, 0.22].map((x) =>
					block('trim', [x, 0.497, raise + 0.18], [0.018, 0.02, 0.26])
				),
				block('trim', [0, 0.497, raise + 0.31], [0.47, 0.022, 0.022]),
				...[0.22].flatMap((x) => [
					block('trim', [x, 0.515, raise + 0.07], [0.09, 0.024, 0.2], MIRROR),
					block('trim', [x, 0.75, raise - 0.02], [0.09, 0.47, 0.03], {
						...MIRROR,
						front: [0.55, 0.3]
					})
				]),
				...pallet(values, [0, 0.71, raise], [0.62, 0.38, 0.3]),
				...grate([0.24, -0.02, 0.135], 0.24, 0.26),
				...cover(0.24, -0.32, 0.142, 0.28, 0.14),
				...hull.run('crates', [-0.41, -0.26], 1, [0.1, 0.9], 0.004),
				...scattered(
					seed,
					[
						[0.36, 0.2, 0.11],
						[-0.36, -0.34, 0.14],
						[-0.1, -0.35, 0.14],
						[0.18, 0.2, 0.11]
					],
					m * 0.75,
					0.65
				),
				light([0.29, 0.415, top + 0.02], 'blink', 0.04),
				light([-0.29, 0.415, top + 0.02], 'blips', 0.04)
			],
			engine,
			[[0.41, -0.85, -0.065, 0.092]],
			[0.5, -0.3, 0.02]
		);
	},
	{ carries: true }
);

function grabber([x, y, z]: Point, seed: number): ModelPart[] {
	const reach = (points: [number, number][]): Point[] =>
		points.map(([far, high]) => [x, y + far, z + high]);
	const [elbow, wrist, tip] = reach(
		[
			[
				[0.3, 0.36],
				[0.62, 0.3],
				[0.72, 0.24]
			],
			[
				[0.36, 0.28],
				[0.7, 0.36],
				[0.82, 0.32]
			],
			[
				[0.16, 0.42],
				[0.5, 0.46],
				[0.62, 0.4]
			]
		][seed % 3] as [number, number][]
	);
	const { parts } = robotArm([x, y, z], elbow, wrist, tip, 0.05);
	return parts.slice(0, seed % 2 ? 7 : 8).flat();
}

export const FOAMWATCH = vessel(
	'foamwatch',
	'Hazard tender',
	'harrow',
	2,
	'Called out for port fires and propellant leaks. Its tanks feed a wide foam manifold along the bow, and some carry a grabber arm to pull loose wreckage clear.',
	[0.6, 0.17, 0.025],
	{ crates: [0.72, 0.72, 0.69], otherCrates: [0.5, 0.52, 0.5] },
	'Bells',
	{
		tanks: choice('Foam tanks', ['Two large', 'Four small', 'Tank body', 'Spheres']),
		top: choice('On top', ['Grabber arm', 'Water cannon', 'Hose reels', 'Crane basket'])
	},
	(values) => {
		const { tanks, top, seed, roof, engine } = values;
		const m = 2 / 31;
		const { parts } = finished(
			[
				[0.93, 0.2, 0.04, -0.12, 0.26],
				[0.87, 0.24, 0.1, -0.16, 0.24],
				[0.76, 0.31, 0.12, -0.19, 0.24],
				[0.42, 0.31, 0.13, -0.21, 0.24],
				[0.36, 0.25, 0.08, -0.23, 0.22],
				[-0.6, 0.25, 0.08, -0.23, 0.22],
				[-0.66, 0.2, 0.05, -0.18, 0.24],
				[-0.78, 0.18, 0.01, -0.14, 0.26]
			],
			values,
			m,
			{ seams: 9, sides: [0.42, 0.84, 3] }
		);
		const held: ModelPart[] = [];
		if (tanks === 0) held.push(...bottle([0.36, 0.05], [-0.66, 0.36], 0.19, 'hull', MIRROR));
		else if (tanks === 1)
			for (const z of [0.155, -0.075])
				held.push(
					...bottle([0.35, z], [-0.62, 0.35], 0.108, z > 0 ? 'hull' : 'otherCrates', MIRROR)
				);
		else if (tanks === 2) {
			const box = hullOf(
				[
					[0.34, 0.13, 0.17, -0.12, 0.3],
					[0.29, 0.17, 0.22, -0.17, 0.26],
					[-0.55, 0.17, 0.22, -0.17, 0.26],
					[-0.6, 0.13, 0.17, -0.12, 0.3]
				],
				0.36
			);
			held.push(
				...box.body('hull'),
				...plating(box, 5, { rail: 0, skirt: true }),
				...painted(box, values.scheme, [-0.52, 0.26], seed),
				...bays(box, rolls(seed, 18), [-0.52, 0.26], 5, 2, [0.1, 0.84], m * 1.2, [
					'shutter',
					'locker',
					'shutter',
					'vent',
					'pipes'
				]),
				...cover(0.36, 0.14, 0.22, 0.16, 0.12, true),
				...grate([0.36, -0.32, 0.222], 0.16, 0.2, 6, true)
			);
		} else
			for (const y of [0.18, -0.16, -0.48])
				held.push(
					...bottle(
						[0.36, 0.04],
						[y - 0.17, y + 0.17],
						0.165,
						y === -0.16 ? 'otherCrates' : 'hull',
						MIRROR
					)
				);
		held.push(
			...[0.22, -0.13, -0.48].flatMap((y) => [
				beam('trim', [0.2, y, -0.18], [0.46, y, -0.13], 0.03, undefined, MIRROR),
				beam('plating', [0.2, y, 0.03], [0.24, y, 0.07], 0.04, undefined, MIRROR)
			])
		);
		const z = 0.08;
		const aloft: ModelPart[] =
			top === 0
				? [
						...grabber([0, -0.42, z], seed),
						...cover(0, -0.16, z, 0.2, 0.14),
						...grate([0, 0.06, z], 0.2, 0.18)
					]
				: top === 1
					? [
							rod('plating', [0, -0.14, z], [0, -0.14, z + 0.1], 0.08, {}, 12),
							rod('trim', [0, -0.14, z + 0.1], [0, -0.14, z + 0.14], 0.1, {}, 14),
							...SIDES.map((s) =>
								deckBox('crates', [s * 0.07, -0.14, z + 0.13], [0.025, 0.1, 0.12])
							),
							rod('trim', [0, -0.26, z + 0.17], [0, 0.18, z + 0.28], 0.034, {}, 10, 0.026),
							rod('nozzles', [0, 0.18, z + 0.28], [0, 0.24, z + 0.295], 0.03, {}, 10, 0.045),
							...grate([0, -0.44, z], 0.2, 0.22),
							...cover(0, 0.16, z, 0.18, 0.14)
						]
					: top === 2
						? [0.14, -0.14, -0.42].flatMap((y, i) => [
								...SIDES.map((s) =>
									rod(
										i % 2 ? 'crates' : 'trim',
										[s * 0.1, y, z + 0.11],
										[s * 0.125, y, z + 0.11],
										0.1,
										{},
										16
									)
								),
								...[-0.07, -0.023, 0.023, 0.07].map((x) =>
									torus(i % 2 ? 'nozzles' : 'crates', [x, y, z + 0.11], [1, 0, 0], 0.06, 0.024)
								),
								deckBox('plating', [0, y, z], [0.3, 0.06, 0.03])
							])
						: [
								rod('plating', [0, -0.46, z], [0, -0.46, z + 0.12], 0.075, {}, 12),
								beam('crates', [0, -0.48, z + 0.14], [0, -0.02, z + 0.32], 0.034),
								beam('crates', [0, -0.02, z + 0.32], [0, 0.26, z + 0.17], 0.026),
								rod('trim', [0, -0.4, z + 0.08], [0, -0.2, z + 0.23], 0.017),
								deckBox('trim', [0, 0.32, z + 0.06], [0.14, 0.12, 0.02]),
								...railing(
									[
										[-0.07, 0.26, z + 0.08],
										[-0.07, 0.38, z + 0.08],
										[0.07, 0.38, z + 0.08],
										[0.07, 0.26, z + 0.08],
										[-0.07, 0.26, z + 0.08]
									],
									0.08,
									0.007
								),
								...grate([0, -0.18, z], 0.2, 0.18)
							];
		return workingHull(
			[
				...parts,
				...held,
				...aloft,
				...cabin(31, [0, 0.62, 0.12], 3.4, 2, 'upright', roof),
				...nacelle(0.36, -0.7, 0.05, 0.22, 0.14, seed),
				block('trim', [0, 0.9, -0.17], [0.52, 0.09, 0.05], { bevel: 0.012 }),
				...[-0.21, -0.105, 0, 0.105, 0.21].flatMap((x) => [
					rod('crates', [x, 0.92, -0.17], [x, 0.97, -0.175], 0.022, {}, 10, 0.03),
					rod('nozzles', [x, 0.968, -0.175], [x, 0.972, -0.175], 0.022, near, 10)
				]),
				...[0.24].flatMap((x) => [
					rod('crates', [x, 0.38, 0.02], [x + 0.08, 0.62, -0.12], 0.02, MIRROR),
					rod('crates', [x + 0.08, 0.62, -0.12], [x, 0.88, -0.17], 0.02, MIRROR)
				]),
				light([0.26, 0.45, 0.145], 'blink', 0.036),
				light([-0.26, 0.45, 0.145], 'blips', 0.036),
				...scattered(
					seed,
					[
						[0.23, 0.6, 0.12],
						[-0.23, 0.6, 0.12],
						[0.2, 0.8, 0.11],
						[-0.2, 0.8, 0.11]
					],
					m * 1.1
				)
			],
			engine,
			[[0.36, -0.75, 0.053, 0.135]],
			[0.32, 0.62, 0.0]
		);
	}
);

function buoy(kind: number, [x, y, z]: Point, r: number, paint: Paint, lying = false): ModelPart[] {
	const at = (u: number, t: number): Point =>
		lying ? [x + u * r, y + t * r, z] : [x + u * r, y, z + t * r];
	const stave = (color: Paint, from: number, to: number, a: number, b: number, more = {}) =>
		rod(color, at(0, from), at(0, to), a * r, { surface: undefined, ...more }, 12, b * r);
	const lamp = (t: number) => [
		stave('trim', t, t + 0.12, 0.3, 0.3),
		stave('windows', t + 0.12, t + 0.4, 0.2, 0.2, { light: 'blink' }),
		stave('trim', t + 0.4, t + 0.5, 0.28, 0.12)
	];
	if (kind === 0)
		return [
			stave('nozzles', 0, 0.25, 0.9, 1),
			stave(paint, 0.25, 0.9, 1, 1),
			stave('trim', 0.9, 1.3, 1, 1),
			stave(paint, 1.3, 2, 1, 1),
			stave('plating', 2, 2.12, 0.92, 0.8),
			...lamp(2.12)
		];
	if (kind === 1)
		return [
			stave('nozzles', 0, 0.3, 0.85, 1.05),
			stave(paint, 0.3, 0.8, 1.05, 1.05),
			stave(paint, 0.8, 1.4, 0.95, 0.62),
			stave('trim', 1.4, 1.7, 0.62, 0.46),
			stave(paint, 1.7, 2.2, 0.46, 0.2),
			...lamp(2.2)
		];
	if (kind === 2)
		return [
			stave('nozzles', 0, 0.2, 0.5, 0.8),
			stave(paint, 0.2, 0.7, 0.8, 1.1),
			stave('trim', 0.7, 1, 1.1, 1.1),
			stave(paint, 1, 1.5, 1.1, 0.8),
			stave('plating', 1.5, 1.7, 0.8, 0.45),
			...lamp(1.7)
		];
	return [
		stave('nozzles', 0, 0.2, 1, 1.1),
		stave(paint, 0.2, 0.6, 1.1, 1.1),
		stave('plating', 0.6, 0.7, 0.95, 0.95),
		...[0, 1, 2, 3].map((i) => {
			const turn = ((i + 0.5) / 4) * TURN;
			const [c, s] = [Math.cos(turn), Math.sin(turn)];
			const spot = (far: number, t: number): Point =>
				lying
					? [x + c * far * r, y + t * r, z + s * far * r]
					: [x + c * far * r, y + s * far * r, z + t * r];
			return rod('trim', spot(0.8, 0.7), spot(0.28, 2.1), 0.07 * r, {}, 5);
		}),
		stave(paint, 1.25, 1.5, 0.62, 0.52),
		stave('trim', 2.05, 2.15, 0.42, 0.42),
		...lamp(2.15)
	];
}

export const WAYMARK = vessel(
	'waymark',
	'Waymark',
	'vey',
	1,
	'A beacon service launch with a dorsal cradle for a single replacement buoy. The top-mounted scanner checks the alignment of approach lights.',
	[0.72, 0.72, 0.69],
	{ crates: [0.7, 0.24, 0.035], otherCrates: [0.14, 0.33, 0.19] },
	'Spikes',
	{
		buoy: choice('Buoys', ['Cans', 'Cones', 'Spheres', 'Lattice', 'Assorted']),
		hoist: choice('Hoist', ['Gantry', 'Jib crane', 'None'])
	},
	(values) => {
		const { hoist, seed, load, roof, engine } = values;
		const m = 2 / 24;
		const { parts } = finished(
			[
				[0.97, 0.08, 0.06, -0.05, 0.3],
				[0.92, 0.12, 0.092, -0.09, 0.28],
				[0.7, 0.25, 0.096, -0.15, 0.24],
				[0.34, 0.32, 0.1, -0.19, 0.24],
				[0.29, 0.36, 0.05, -0.2, 0.22],
				[-0.28, 0.36, 0.05, -0.2, 0.22],
				[-0.34, 0.27, 0.05, -0.19, 0.22],
				[-0.74, 0.27, 0.05, -0.17, 0.22],
				[-0.8, 0.22, 0.0, -0.13, 0.26]
			],
			values,
			m,
			{ sides: [-0.26, 0.84, 6] }
		);
		const random = rolls(seed, 19);
		const kindOf = () => (values.buoy === 4 ? Math.floor(random() * 4) : values.buoy);
		const paintOf = (): Paint =>
			(['crates', 'otherCrates', 'hull'] as const)[Math.floor(random() * 3)];
		const small: Point[] = [
			[0.25, 0.18, 0.055],
			[-0.25, 0.18, 0.055],
			[0.25, -0.16, 0.055],
			[-0.25, -0.16, 0.055]
		];
		const buoys = [
			() => [
				...buoy(kindOf(), [0, -0.55, 0.2], 0.125, paintOf(), true),
				...[-0.44, -0.24].map((y) =>
					solid(
						'crates',
						[
							[-0.16, y - 0.012, 0.06],
							[0.16, y - 0.012, 0.06],
							[0.16, y + 0.012, 0.06],
							[-0.16, y + 0.012, 0.06]
						],
						[
							[-0.07, y - 0.012, 0.33],
							[0.07, y - 0.012, 0.33],
							[0.07, y + 0.012, 0.33],
							[-0.07, y + 0.012, 0.33]
						],
						{ surface: undefined }
					)
				)
			],
			...small.map((spot) => () => [
				rod('plating', spot, add(spot, [0, 0, 0.02]), 0.095, {}, 12),
				...buoy(kindOf(), add(spot, [0, 0, 0.015]), 0.075, paintOf())
			])
		];
		const lifted: ModelPart[] =
			hoist === 0
				? [
						...SIDES.flatMap((s) => [
							beam('hull', [s * 0.24, -0.62, 0.05], [s * 0.2, -0.6, 0.43], 0.03),
							beam('trim', [s * 0.24, -0.42, 0.05], [s * 0.2, -0.58, 0.4], 0.018)
						]),
						beam('hull', [-0.22, -0.6, 0.43], [0.22, -0.6, 0.43], 0.034),
						block('crates', [0.05, -0.6, 0.385], [0.09, 0.08, 0.05]),
						rod('nozzles', [0.05, -0.6, 0.37], [0.05, -0.6, 0.33], 0.008)
					]
				: hoist === 1
					? [
							rod('plating', [0.21, 0.02, 0.05], [0.21, 0.02, 0.16], 0.05, {}, 12),
							rod('hull', [0.21, 0.02, 0.16], [0.21, 0.02, 0.36], 0.034, {}, 10),
							beam('hull', [0.21, 0.08, 0.36], [0.03, -0.42, 0.46], 0.03, 0.02),
							rod('trim', [0.21, 0.02, 0.24], [0.13, -0.16, 0.39], 0.014),
							rod('nozzles', [0.03, -0.42, 0.45], [0.03, -0.42, 0.36], 0.007),
							block('crates', [0.03, -0.42, 0.35], [0.03, 0.03, 0.035])
						]
					: [
							...railing(
								[
									[0.26, -0.72, 0.05],
									[0.26, -0.5, 0.05],
									[0.26, -0.33, 0.05]
								],
								0.08,
								0.007,
								MIRROR
							)
						];
		return workingHull(
			[
				...parts,
				...cabin(24, [0, 0.58, 0.095], 2.8, 1, 'raked', roof),
				deckBox('plating', [0, -0.22, 0.045], [0.6, 0.98, 0.015]),
				...Array.from({ length: 11 }, (_, i) =>
					deckBox('nozzles', [0, -0.68 + i * 0.09, 0.06], [0.5, 0.018, 0.004], near)
				),
				...[-0.62, -0.36, -0.12].map((y) =>
					block('trim', [0, y, 0.075], [0.3, 0.04, 0.05], { bevel: 0.008 })
				),
				...buoys.slice(0, load).flatMap((make) => make()),
				...lifted,
				...nacelle(0.47, -0.56, -0.011, 0.26, 0.48, seed),
				...[-0.42, -0.68].map((y) =>
					block('trim', [0, y, -0.04], [0.86, 0.05, 0.06], { bevel: 0.012 })
				),
				deckBox('plating', [0, 0.3, 0.06], [0.12, 0.1, 0.24], { bevel: 0.015 }),
				...bays(
					hullOf([
						[0.4, 0.13, 0.17, 0.08, 0.2],
						[0.36, 0.13, 0.17, 0.08, 0.2]
					]),
					rolls(seed, 20),
					[0.365, 0.395],
					1,
					0,
					[0.2, 0.8],
					m * 0.3
				),
				...scattered(
					seed,
					[
						[0.22, 0.42, 0.095],
						[-0.22, 0.42, 0.095],
						[0.08, 0.06, 0.06],
						[-0.09, 0.1, 0.06]
					],
					m * 0.9,
					0.7
				)
			],
			engine,
			[[0.47, -0.83, -0.011, 0.082]],
			[0.372, 0.0, -0.02],
			{ turning: [rotor([0, 0.3, 0.33], 0.14, 0.73)] }
		);
	},
	{ carries: true }
);

export const DUSTSKIM = vessel(
	'dustskim',
	'Debris sweeper',
	'harrow',
	1,
	'An orbital sweeper with an observation cab, an open sorting bay and a screened intake. Separated debris goes into removable aft canisters.',
	[0.35, 0.34, 0.23],
	{ crates: [0.45, 0.2, 0.03], otherCrates: [0.08, 0.2, 0.12] },
	'Slots',
	{
		intake: choice('Intake', ['Ring', 'Twelve-sided scoop', 'Square mouth', 'Hooded ring']),
		bay: choice('Sorting bay', ['Canisters', 'Open tray', 'Netted scrap'])
	},
	(values) => {
		const { intake, bay, seed, load, roof, engine } = values;
		const m = 2 / 17;
		const { parts } = finished(
			[
				[0.42, 0.2, 0.05, -0.13, 0.3],
				[0.34, 0.31, 0.1, -0.2, 0.26],
				[-0.02, 0.38, 0.12, -0.25, 0.24],
				[-0.08, 0.42, 0.07, -0.26, 0.22],
				[-0.3, 0.42, 0.07, -0.26, 0.22],
				[-0.36, 0.32, 0.07, -0.24, 0.22],
				[-0.74, 0.31, 0.06, -0.2, 0.22],
				[-0.8, 0.25, 0.01, -0.15, 0.26]
			],
			{ ...values, bow: 1 },
			m * 0.55,
			{ sides: [-0.3, 0.3, 4] }
		);
		const sides = [20, 12, 4, 16][intake];
		const turned = 0.5;
		const reach = intake === 2 ? 1.32 : 1;
		const edge = (y: number, r: number, i: number): Point => {
			const turn = ((i + turned) / sides) * TURN;
			return [
				Math.cos(turn) * r * reach,
				y,
				Math.sin(turn) * r * reach * (intake === 2 ? 0.86 : 1)
			];
		};
		const outer = [
			[0.95, 0.325],
			[0.89, 0.335],
			[0.6, 0.29],
			[0.4, 0.21]
		];
		const inner = [
			[0.95, 0.29],
			[0.86, 0.262],
			[0.6, 0.24],
			[0.4, 0.17]
		];
		const shell = Array.from({ length: sides }, (_, i) =>
			outer.slice(1).map(([y, r], row): ModelPart => {
				const [foreY, foreR] = outer[row];
				const [ia, ib] = [inner[row], inner[row + 1]];
				const stripe = values.scheme === 4 && row === 1 && i % 2;
				const worn = values.scheme === 6 && (i * 7 + row * 3 + seed) % 5 === 0;
				return solid(
					row === 0
						? 'trim'
						: stripe
							? 'crates'
							: worn
								? 'otherCrates'
								: row === 2
									? 'plating'
									: 'hull',
					[edge(foreY, foreR, i), edge(foreY, foreR, i + 1), edge(y, r, i + 1), edge(y, r, i)],
					[
						edge(ia[0], ia[1], i),
						edge(ia[0], ia[1], i + 1),
						edge(ib[0], ib[1], i + 1),
						edge(ib[0], ib[1], i)
					],
					{ surface: undefined }
				);
			})
		).flat();
		const staves = Math.min(sides, 12);
		const ribbed = Array.from({ length: staves }, (_, n) => {
			const i = (n * sides) / staves;
			const a = edge(0.87, 0.345, i);
			const b = edge(0.62, 0.302, i);
			return beam('plating', a, b, 0.014, 0.012);
		});
		const lamps = [0.14, 0.36].flatMap((share) => {
			const [c, s] = [Math.cos(share * TURN), Math.sin(share * TURN)];
			const r = 0.34 * reach;
			const spot: Point = [c * r, 0.88, s * r * (intake === 2 ? 0.9 : 1)];
			return [
				rod('trim', add(spot, [0, -0.05, 0.015]), add(spot, [0, 0.03, 0.015]), 0.03, {}, 10, 0.036),
				rod(
					'windows',
					add(spot, [0, 0.03, 0.015]),
					add(spot, [0, 0.036, 0.015]),
					0.028,
					{ light: 'steady' },
					10
				)
			];
		});
		const hood: ModelPart[] =
			intake === 3
				? Array.from({ length: 8 }, (_, i) => {
						const spot = (y: number, r: number, n: number): Point => {
							const turn = (n / 16) * TURN;
							return [Math.cos(turn) * r, y, Math.sin(turn) * r];
						};
						return sheet(
							i % 2 ? 'hull' : 'otherCrates',
							[
								spot(0.9, 0.35, i),
								spot(0.9, 0.35, i + 1),
								spot(0.995, 0.36, i + 1),
								spot(0.995, 0.36, i)
							],
							0.014,
							{ surface: undefined }
						);
					})
				: [];
		const rotorY = 0.76;
		const radius = 0.198;
		const fan: ModelPart[] = [
			{ color: 'nozzles', at: [0, rotorY, 0], ring: radius, tube: [0.016, 0.045] },
			block('trim', [0, rotorY + 0.02, 0], [0.136, 0.1, 0.136], {
				round: true,
				segments: 28,
				front: [0.5, 0.5]
			})
		];
		const blades = 7 + (seed % 3) * 2;
		for (let i = 0; i < blades; i++) {
			const angle = (i * TURN) / blades;
			const at = (r: number, curl: number, depth: number): Point => [
				Math.cos(angle + curl) * r,
				rotorY + depth,
				Math.sin(angle + curl) * r
			];
			fan.push(
				sheet(
					i % 3 ? 'trim' : 'crates',
					[
						at(0.062, 0.01, 0.04),
						at(0.178, 0.18, 0.021),
						at(0.191, 0.48, -0.018),
						at(0.076, 0.64, -0.03)
					],
					0.011,
					{ surface: undefined }
				)
			);
		}
		const random = rolls(seed, 22);
		const sorted: ModelPart[] =
			bay === 0
				? [
						deckBox('plating', [0, -0.55, 0.06], [0.58, 0.42, 0.025]),
						...Array.from({ length: load }, (_, i): ModelPart[] => {
							const x = -0.22 + i * 0.11;
							const paint = (['hull', 'crates', 'otherCrates', 'trim'] as const)[
								Math.floor(random() * 4)
							];
							return [
								rod(paint, [x, -0.73, 0.145], [x, -0.4, 0.145], 0.05, {}, 12),
								...[-0.735, -0.4].map((y) =>
									rod('trim', [x, y - 0.012, 0.145], [x, y + 0.012, 0.145], 0.054, {}, 12)
								),
								rod('nozzles', [x, -0.58, 0.145], [x, -0.55, 0.145], 0.0515, near, 12),
								rod('trim', [x, -0.388, 0.145], [x, -0.365, 0.145], 0.02, near)
							];
						}).flat(),
						...[-0.66, -0.47].map((y) => block('trim', [0, y, 0.1], [0.6, 0.03, 0.05]))
					]
				: [
						deckBox('nozzles', [0, -0.55, 0.06], [0.56, 0.4, 0.02]),
						...SIDES.flatMap((s) => [
							deckBox('hull', [s * 0.285, -0.55, 0.06], [0.022, 0.42, bay === 1 ? 0.13 : 0.07]),
							deckBox('hull', [0, -0.55 + s * 0.205, 0.06], [0.58, 0.022, bay === 1 ? 0.13 : 0.07])
						]),
						...(bay === 1 ? [deckBox('trim', [0, -0.55, 0.06], [0.016, 0.4, 0.12])] : []),
						...heap(
							seed,
							[-0.26, 0.26],
							[-0.74, -0.36],
							bay === 1 ? 0.11 : 0.09,
							0.02 + load * 0.02,
							0.06,
							load * 8
						),
						...(bay === 2 && load
							? [-0.7, -0.6, -0.5, -0.4].flatMap((y) => {
									const high = 0.12 + load * 0.024;
									return [
										rod('trim', [-0.29, y, 0.1], [-0.12, y, high], 0.006, {}, 4),
										rod('trim', [-0.12, y, high], [0.12, y, high], 0.006, {}, 4),
										rod('trim', [0.12, y, high], [0.29, y, 0.1], 0.006, {}, 4)
									];
								})
							: [])
					];
		return workingHull(
			[
				...parts,
				...shell,
				...ribbed,
				...lamps,
				...hood,
				...cabin(17, [-0.16, 0.12, 0.1], 2.6, 1, 'wraparound', roof),
				...nacelle(0.46, -0.55, -0.045, 0.24, 0.48, seed),
				...[-0.42, -0.68].map((y) =>
					block('trim', [0, y, -0.07], [0.88, 0.05, 0.07], { bevel: 0.012 })
				),
				...sorted,
				beam('trim', [0.3, 0.64, -0.13], [0.36, 0.1, -0.14], 0.03, undefined, MIRROR),
				beam('plating', [0.25, 0.6, 0.12], [0.34, 0.08, 0.08], 0.026, undefined, MIRROR),
				rod('nozzles', [0.13, 0.46, 0.2], [0.26, 0.26, 0.17], 0.034, {}, 10),
				rod('nozzles', [0.26, 0.26, 0.17], [0.28, -0.02, 0.15], 0.034, {}, 10),
				rod('nozzles', [0.28, -0.02, 0.15], [0.2, -0.34, 0.12], 0.034, {}, 10),
				...[0.34, 0.1, -0.16].map((y) =>
					rod('trim', [0.27, y - 0.01, 0.16], [0.27, y + 0.014, 0.16], 0.042, {}, 10)
				),
				...grate([0.1, -0.2, 0.075], 0.2, 0.18),
				...scattered(
					seed,
					[
						[-0.33, -0.2, 0.07],
						[-0.12, -0.24, 0.07],
						[0.37, -0.2, 0.07]
					],
					m * 0.7
				)
			],
			engine,
			[[0.46, -0.83, -0.044, 0.084]],
			[0.435, -0.18, -0.03],
			{ spinning: { speed: 1.9, parts: fan } }
		);
	},
	{ carries: true }
);

export const UMBILICAL = vessel(
	'umbilical',
	'Umbilical',
	'sund',
	2,
	'A bottled-gas tender that replaces depleted life-support tanks and tops up docked ships by hose. The tank cages slide out as a unit.',
	[0.58, 0.6, 0.58],
	{ crates: [0.55, 0.12, 0.03], otherCrates: [0.14, 0.33, 0.19] },
	'Drums',
	{
		tanks: choice('Tanks', [
			'Long bottles',
			'Short bottles',
			'Spheres',
			'Racks',
			'Boxed cylinders'
		]),
		reel: choice('Hose', ['Coils on deck', 'Two big reels', 'Folding boom'])
	},
	(values) => {
		const { tanks, reel, seed, load, roof, engine } = values;
		const m = 2 / 42;
		const { hull, parts } = finished(
			[
				[0.96, 0.13, -0.03, -0.12, 0.3],
				[0.91, 0.18, 0.0, -0.15, 0.28],
				[0.84, 0.225, 0.095, -0.17, 0.26],
				[0.5, 0.25, 0.11, -0.19, 0.24],
				[0.46, 0.17, 0.05, -0.2, 0.22],
				[-0.58, 0.17, 0.05, -0.2, 0.22],
				[-0.63, 0.24, 0.1, -0.21, 0.22],
				[-0.8, 0.23, 0.08, -0.18, 0.24],
				[-0.85, 0.18, 0.03, -0.14, 0.28]
			],
			values,
			m,
			{ seams: 11, sides: [0.52, 0.88, 4] }
		);
		const random = rolls(seed, 23);
		const paint = (): Paint =>
			(['hull', 'otherCrates', 'crates', 'trim', 'hull'] as const)[Math.floor(random() * 5)];
		const x = 0.39;
		const kept: ModelPart[] = [];
		const one = (count: number, make: (i: number, paint: Paint) => void) => {
			const full = Math.ceil((count * load) / 5 - 0.001);
			for (let i = 0; i < count; i++) {
				const color = paint();
				if (i < full) make(i, color);
			}
		};
		if (tanks === 0)
			one(5, (i, color) =>
				kept.push(
					...(i < 4
						? bottle([(i % 2 ? 1 : -1) * x, i < 2 ? -0.05 : 0.19], [-0.52, 0.4], 0.115, color)
						: bottle([x, 0.38], [-0.4, 0.26], 0.08, color, MIRROR))
				)
			);
		else if (tanks === 1)
			one(6, (i, color) => {
				const y = 0.23 - Math.floor(i / 2) * 0.32;
				kept.push(...bottle([(i % 2 ? 1 : -1) * x, 0.05], [y - 0.15, y + 0.15], 0.17, color));
			});
		else if (tanks === 2)
			one(6, (i, color) => {
				const [s, y] = [i % 2 ? 1 : -1, 0.23 - Math.floor(i / 2) * 0.32];
				const profile = Array.from({ length: 13 }, (_, n): [number, number] => {
					const turn = (n / 12 - 0.5) * Math.PI;
					return [y + Math.sin(turn) * 0.152, Math.max(0.001, Math.cos(turn) * 0.152)];
				});
				kept.push(
					{ color, at: [s * x, 0.05], profile },
					block('trim', [s * x, y, 0.05], [0.318, 0.022, 0.318], { round: true, segments: 24 }),
					rod('trim', [s * x, y, 0.19], [s * x, y, 0.225], 0.04, {}, 10),
					rod('crates', [s * x, y, 0.225], [s * x, y, 0.24], 0.028, near, 8)
				);
			});
		else if (tanks === 3)
			one(5, (i, color) => {
				const y = 0.31 - i * 0.19;
				for (const s of SIDES)
					for (const u of [-0.1, 0, 0.1])
						kept.push(
							rod(u ? color : 'trim', [s * x + u, y, -0.1], [s * x + u, y, 0.17], 0.045, {}, 10),
							rod(
								u ? color : 'trim',
								[s * x + u, y, 0.17],
								[s * x + u, y, 0.2],
								0.045,
								{},
								10,
								0.02
							),
							rod('trim', [s * x + u, y, 0.2], [s * x + u, y, 0.225], 0.015, near, 6),
							rod(
								u ? color : 'trim',
								[s * x + u, y - 0.09, -0.1],
								[s * x + u, y - 0.09, 0.17],
								0.045,
								near,
								10
							),
							rod(
								u ? color : 'trim',
								[s * x + u, y - 0.09, 0.17],
								[s * x + u, y - 0.09, 0.2],
								0.045,
								near,
								10,
								0.02
							)
						);
			});
		else
			one(6, (i, color) => {
				const [s, y] = [i % 2 ? 1 : -1, 0.23 - Math.floor(i / 2) * 0.32];
				const slot = {
					aboard: true,
					kind: 'tank' as const,
					paint: color,
					paints: ['crates', 'otherCrates'] as Paint[],
					random
				};
				kept.push(...onSide(stow(slot, [x, y, 0.05], [0.32, 0.3, 0.32]), s));
			});
		const cage: ModelPart[] = [
			...[-0.12, 0.22].flatMap((z) =>
				[0.23, 0.56].map((side) => rod('trim', [side, -0.56, z], [side, 0.42, z], 0.012, MIRROR, 6))
			),
			...[-0.56, -0.24, 0.08, 0.42].flatMap((y) => [
				...[0.23, 0.56].map((side) =>
					rod('trim', [side, y, -0.13], [side, y, 0.23], 0.014, MIRROR, 6)
				),
				...[-0.13, 0.23].map((z) => rod('trim', [0.23, y, z], [0.56, y, z], 0.014, MIRROR, 6)),
				beam('plating', [0.13, y, -0.12], [0.28, y, -0.12], 0.034, undefined, MIRROR)
			]),
			block('plating', [x, -0.07, -0.135], [0.34, 0.99, 0.022], MIRROR)
		];
		const hoses: ModelPart[] =
			reel === 0
				? [0.3, 0.04, -0.22, -0.46].flatMap((y, i) => [
						rod('plating', [0, y, 0.05], [0, y, 0.066], 0.125, {}, 14),
						...[0, 1, 2 + (i % 2)].map((n) =>
							torus(
								(['crates', 'nozzles', 'otherCrates'] as const)[(i + seed) % 3],
								[0, y, 0.085 + n * 0.034],
								[0, 0, 1],
								0.095 - n * 0.008,
								0.019
							)
						),
						rod('trim', [0, y, 0.06], [0, y, 0.19], 0.02)
					])
				: reel === 1
					? [0.22, -0.28].flatMap((y) => [
							...SIDES.flatMap((s) => [
								rod('trim', [s * 0.09, y, 0.21], [s * 0.115, y, 0.21], 0.15, {}, 18),
								deckBox('plating', [s * 0.135, y, 0.05], [0.025, 0.12, 0.18], { front: [1, 0.8] })
							]),
							...[-0.066, -0.022, 0.022, 0.066].map((u) =>
								torus('nozzles', [u, y, 0.21], [1, 0, 0], 0.1, 0.024)
							),
							rod('crates', [-0.13, y, 0.21], [0.13, y, 0.21], 0.035, {}, 10)
						])
					: [
							rod('plating', [0, -0.42, 0.05], [0, -0.42, 0.16], 0.075, {}, 12),
							beam('hull', [0, -0.44, 0.17], [0, 0.08, 0.36], 0.034),
							beam('hull', [0, 0.08, 0.36], [0, 0.36, 0.17], 0.027),
							rod('trim', [0, -0.34, 0.12], [0, -0.14, 0.27], 0.018),
							rod('nozzles', [0.035, -0.42, 0.2], [0.035, 0.08, 0.4], 0.016),
							rod('nozzles', [0.035, 0.08, 0.4], [0.03, 0.38, 0.19], 0.016),
							rod('crates', [0, 0.35, 0.17], [0, 0.41, 0.12], 0.035, {}, 10, 0.05),
							...grate([0, -0.1, 0.055], 0.2, 0.3)
						];
		return workingHull(
			[
				...parts,
				...cage,
				...kept,
				...hoses,
				...cabin(42, [0, 0.74, 0.1], 3.4, 2, 'raked', roof),
				deckBox('hull', [0, 0.57, 0.1], [0.3, 0.12, 0.09], { bevel: 0.012 }),
				...hull.windows(5, [0.56, 0.82], 2, [0.14, 0.32]),
				...hull.windows(5, [0.56, 0.82], 6, [0.68, 0.86]),
				...cover(0, 0.57, 0.192, 0.14, 0.08),
				...nacelle(0.55, -0.62, -0.13, 0.22, 0.4, seed),
				...[-0.68, -0.76].map((y) =>
					block('trim', [0, y, -0.12], [1.0, 0.035, 0.06], { bevel: 0.01 })
				),
				...grate([0, -0.72, 0.095], 0.26, 0.12),
				...scattered(
					seed,
					[
						[0.15, 0.74, 0.1],
						[-0.15, 0.72, 0.1],
						[0.15, 0.82, 0.098],
						[-0.15, 0.64, 0.105]
					],
					m * 1.1
				),
				light([0.23, 0.44, 0.24], 'blips', 0.028),
				light([-0.23, 0.44, 0.24], 'blink', 0.028)
			],
			engine,
			[[0.55, -0.83, -0.13, 0.089]],
			[0.262, 0.68, 0.02]
		);
	},
	{ windows: [0.32, 0.87, 1], carries: true }
);
