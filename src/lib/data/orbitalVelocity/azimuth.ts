import type { ModelPart, SkinPart } from '$lib/types/orbitalVelocity';
import { design } from './catalogKit';
import { blade, drum, form, hose, LIT, near, nearBoth, steps, type Form } from './hullForms';
import type { Span } from './kitParts';
import { block, MIRROR, type ShipDesign } from './shipParts';
import { add, beam, blend, cross, minus, unit, type Paint, type Point } from './solidParts';

type More = Partial<Omit<SkinPart, 'skin' | 'color'>>;

/** A polished drop with the pilot near its nose, narrowing to the drive it's wrapped around. */
const CABIN = [
	[0.66, 0.004, -0.03, -0.034, -0.038],
	[0.656, 0.038, -0.008, -0.034, -0.058],
	[0.64, 0.076, 0.019, -0.032, -0.076],
	[0.605, 0.116, 0.049, -0.029, -0.093],
	[0.55, 0.152, 0.081, -0.025, -0.108],
	[0.47, 0.186, 0.114, -0.021, -0.122],
	[0.34, 0.222, 0.15, -0.02, -0.138],
	[0.16, 0.234, 0.168, -0.02, -0.148],
	[-0.02, 0.216, 0.16, -0.019, -0.146],
	[-0.18, 0.176, 0.138, -0.016, -0.134],
	[-0.3, 0.146, 0.12, -0.012, -0.122],
	[-0.44, 0.122, 0.108, -0.006, -0.112],
	[-0.6, 0.122, 0.116, 0, -0.116],
	[-0.72, 0.134, 0.132, 0, -0.132]
];
/** The front half of a nacelle: an intake, then the machinery behind it. */
const INTAKE = [
	[0.6, 0.078, 0.028, -0.05, -0.128],
	[0.585, 0.084, 0.034, -0.05, -0.134],
	[0.5, 0.091, 0.041, -0.05, -0.141],
	[0.36, 0.094, 0.044, -0.05, -0.144],
	[0.2, 0.09, 0.04, -0.05, -0.14],
	[0.08, 0.079, 0.029, -0.05, -0.129],
	[0.02, 0.066, 0.016, -0.05, -0.116]
];
/** The back half, which feeds its engine. */
const TAIL = [
	[-0.25, 0.066, 0.016, -0.05, -0.116],
	[-0.31, 0.08, 0.03, -0.05, -0.13],
	[-0.42, 0.087, 0.037, -0.05, -0.137],
	[-0.55, 0.085, 0.035, -0.05, -0.135],
	[-0.68, 0.075, 0.025, -0.05, -0.125],
	[-0.76, 0.069, 0.019, -0.05, -0.119]
];
const NACELLE_X = 0.45;
const NACELLE_Z = -0.05;
const POLISH = { gloss: 0.35 };
const GOLD = { gloss: 0.7 };
const SUNK = -0.003;

const smooth = (from: number, to: number, value: number) => {
	const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
	return t * t * (3 - 2 * t);
};

/** A layer of the hull between two distances along it, whose edges are at an angle of their own at each. */
function shell(
	on: Form['on'],
	color: Paint,
	[aft, fore]: Span,
	edges: (y: number) => Span,
	lift: number,
	more: More = {},
	step = 0.055
): SkinPart {
	const long = Math.ceil((fore - aft) / step);
	const [right, left] = edges((aft + fore) / 2);
	const wide = Math.ceil((left - right) / (more.closeUp ? 20 : 12));
	const bevel = Math.min(0.2, 0.003 / (fore - aft));
	const inset = Math.min(0.06, 1.2 / (left - right));
	// A second line behind each edge keeps its shine off the panel, and is what's left of a narrow one from afar.
	const spread = (count: number, edge: number, wideEnough: boolean) => [
		0,
		edge,
		...(wideEnough ? [edge * 2] : more.closeUp ? [] : [edge]),
		...steps(count).slice(1, -1),
		...(wideEnough ? [1 - edge * 2] : more.closeUp ? [] : [1 - edge]),
		1 - edge,
		1
	];
	const rows = spread(long, bevel, fore - aft > 0.05);
	const columns = spread(wide, inset, left - right > 20);
	return {
		color,
		skin: rows.map((row, i) => {
			const y = blend(fore, aft, row);
			const [a, b] = edges(y);
			return columns.map((column, n) => {
				const edge = i % (rows.length - 1) === 0 || n % (columns.length - 1) === 0;
				return on(y, blend(a, b, column), edge ? SUNK : lift);
			});
		}),
		...more
	};
}

/** A thin rounded strip along a path over the hull, given as a distance along it and an angle. */
function piping(
	on: Form['on'],
	color: Paint,
	path: (t: number) => Span,
	wide: number,
	lift: number,
	more: More = MIRROR,
	count = 28
): SkinPart {
	return {
		color,
		skin: steps(count).map((t) => {
			const spot = on(...path(t), 0);
			const out = unit(minus(on(...path(t), 0.01), spot));
			const ahead = minus(on(...path(Math.min(1, t + 0.01))), on(...path(Math.max(0, t - 0.01))));
			const side = unit(cross(ahead, out));
			return [-1, -0.6, 0.6, 1].map((s) =>
				add(add(spot, side, s * wide), out, Math.abs(s) < 1 ? lift : -0.002)
			);
		}),
		...more
	};
}

/** Something round lying on the hull, from circles given as a radius and how far each stands out. */
function dial(
	on: Form['on'],
	color: Paint,
	[y, angle]: Span,
	circles: Span[],
	more: More = {},
	around = 24
): SkinPart {
	const turn = 2 / Math.hypot(...minus(on(y, angle + 1), on(y, angle - 1)));
	return {
		color,
		skin: circles.map(([r, lift]) =>
			steps(around).map((t) => {
				const at = -t * Math.PI * 2;
				return on(y + r * Math.sin(at), angle - r * Math.cos(at) * turn, lift);
			})
		),
		...more
	};
}

/** Where the pale upper shell of the cabin ends on the right: under the chin, then up over the waist. */
const shellEdge = (y: number) => -34 + 30 * smooth(0.6, 0.2, y) + 72 * smooth(0.1, -0.52, y);

function cabinParts(): { parts: ModelPart[]; centerHull: ModelPart[] } {
	const cabin = form(CABIN);
	const { on } = cabin;
	const centerHull = form(
		CABIN.filter(([y]) => y >= -0.3),
		0,
		0.75
	).body('plating', { back: 0.8, depth: 0.02 }, { gloss: 0.5 });
	const parts: ModelPart[] = [...centerHull];
	const over = (y: number): Span => [shellEdge(y), 180 - shellEdge(y)];
	const joints = [0.632, 0.385, 0.1, -0.16, -0.598];

	// Pale shells over a dark hull, in four lengths with a hairline between them.
	for (let i = 1; i < joints.length; i++)
		parts.push(
			shell(
				on,
				'hull',
				[joints[i] + 0.0012, joints[i - 1] - 0.0012],
				over,
				0.008,
				POLISH,
				i > 1 ? 0.055 : 0.024
			)
		);
	const nose = [0.66, 0.6588, 0.656, 0.651, 0.645, 0.6345].map((y, i) => {
		const [, wide, top, waist, under] = cabin.at(y);
		return [y + 0.007 - i * 0.0014, wide + 0.008, top + 0.008, waist, under - 0.008];
	});
	parts.push(
		...form(nose, 0, 2).body('hull', {}, POLISH),
		piping(
			on,
			'crates',
			(t) => [blend(0.6, -0.595, t), shellEdge(blend(0.6, -0.595, t)) - 1.6],
			0.0028,
			0.009,
			{
				...MIRROR,
				...GOLD
			},
			32
		),
		shell(
			on,
			'hull',
			[-0.2, 0.44],
			(y) => {
				const half = 32 * smooth(-0.22, 0.02, y) * smooth(0.5, 0.2, y) + 8;
				return [270 - half, 270 + half];
			},
			0.007,
			POLISH
		)
	);

	// The owner's color: a long blade down each flank that thins out at both ends.
	parts.push(
		shell(
			on,
			'faction',
			[-0.42, 0.36],
			(y) => {
				const low = shellEdge(y) + 5;
				return [low, low + 15 * smooth(0.36, -0.1, y) * smooth(-0.44, -0.2, y) + 0.8];
			},
			0.0112,
			{ ...MIRROR, gloss: 0.4 },
			0.03
		),
		piping(
			on,
			'crates',
			(t) => {
				const y = blend(0.3, -0.36, t);
				return [y, shellEdge(y) + 8.2 + 15 * smooth(0.36, -0.1, y) * smooth(-0.44, -0.2, y)];
			},
			0.0014,
			0.0102,
			{ ...nearBoth, ...GOLD },
			32
		)
	);

	// One small window over the nose, deep in its frame.
	const pane = (y: number, grow = 0): Span => {
		const half = 27 + grow + (0.49 - y) * 60;
		return [90 - half, 90 + half];
	};
	parts.push(
		shell(on, 'plating', [0.427, 0.514], (y) => pane(y, 9), 0.0095, { gloss: 0.5 }),
		shell(on, 'crates', [0.434, 0.507], (y) => pane(y, 4.5), 0.0112, GOLD),
		shell(on, 'nozzles', [0.437, 0.504], (y) => pane(y, 2.8), 0.0118),
		shell(on, 'glass', [0.44, 0.501], pane, 0.0126, { gloss: 1 }),
		...[-1, 1].map((side) =>
			shell(
				on,
				'plating',
				[0.439, 0.502],
				(y) => {
					const at = 90 + side * (pane(y)[1] - 90) * 0.42;
					return [at - 0.7, at + 0.7];
				},
				0.0135,
				near
			)
		),
		shell(on, 'hull', [0.418, 0.432], (y) => pane(y, 11), 0.014, POLISH),
		shell(on, 'windows', [0.4215, 0.4245], (y) => pane(y, 2), 0.0148, { ...near, ...LIT })
	);
	// Sensors in the chin and a gold tip on the nose.
	parts.push(
		dial(
			on,
			'nozzles',
			[0.612, 90],
			[
				[0, 0.0102],
				[0.011, 0.0102],
				[0.012, 0.004]
			],
			near
		),
		dial(
			on,
			'crates',
			[0.612, 90],
			[
				[0.0105, 0.006],
				[0.0115, 0.0112],
				[0.0135, 0.0112],
				[0.0145, 0.006]
			],
			{ ...near, ...GOLD }
		),
		dial(
			on,
			'glass',
			[0.612, 90],
			[
				[0, 0.0125],
				[0.006, 0.0115],
				[0.0075, 0.009]
			],
			{ ...near, gloss: 1 }
		),
		...[28, 38, 48].map((angle) =>
			dial(
				on,
				'glass',
				[0.592, angle],
				[
					[0, 0.0112],
					[0.004, 0.0106],
					[0.005, 0.007]
				],
				{ ...nearBoth, gloss: 1 },
				14
			)
		),
		shell(on, 'nozzles', [0.55, 0.585], () => [-24, 8], 0.0088, MIRROR),
		...steps(5).map((t) =>
			shell(
				on,
				'trim',
				[blend(0.553, 0.579, t), blend(0.553, 0.579, t) + 0.0026],
				() => [-22, 6],
				0.0108,
				nearBoth
			)
		)
	);

	// Hairlines, fine enough to go unnoticed until the ship is close.
	const line = (path: (t: number) => Span, more: More = nearBoth) =>
		parts.push(piping(on, 'nozzles', path, 0.0011, 0.0088, more, 10));
	line((t) => [blend(0.4, 0.62, t), 62 + 12 * t]);
	line((t) => [blend(0.375, 0.11, t), 58 - 4 * t]);
	line((t) => [blend(0.09, -0.15, t), 54 + 8 * t]);
	line((t) => [0.24, blend(58, 14, t)]);
	line((t) => [0.31 - 0.02 * t, blend(57, 16, t)]);

	// The spine: a sunken channel with a light down the middle and vents on either side.
	const ridge =
		(half: number, taper = 0): ((y: number) => Span) =>
		(y) => {
			const size = half * (1 - taper * smooth(0.0, 0.34, y));
			return [90 - size, 90 + size];
		};
	parts.push(
		shell(on, 'plating', [-0.58, 0.33], ridge(13, 0.75), 0.0098, { gloss: 0.5 }),
		shell(on, 'nozzles', [-0.57, 0.27], ridge(5, 0.6), 0.0106),
		shell(on, 'windows', [-0.56, 0.25], ridge(1.7, 0.5), 0.0116, LIT),
		...[-1, 1].map((side) =>
			piping(
				on,
				'crates',
				(t) => {
					const y = blend(0.33, -0.58, t);
					return [y, 90 + side * (ridge(13, 0.75)(y)[1] - 89.4)];
				},
				0.0016,
				0.0112,
				{ ...near, ...GOLD },
				24
			)
		),
		...steps(20).map((t) => {
			const y = blend(-0.54, 0.02, t);
			return shell(on, 'trim', [y, y + 0.007], () => [95.5, 101], 0.012, nearBoth);
		}),
		...steps(8).map((t) => {
			const y = blend(-0.53, 0.2, t);
			return shell(on, 'plating', [y - 0.004, y + 0.004], ridge(6), 0.0128, near);
		})
	);

	// The parcel's door, round and thick as a safe's, on the right side only.
	const door: Span = [0.17, 36];
	const bolt = (i: number, count: number, r: number): Span => {
		const turn = (i / count) * Math.PI * 2;
		return [door[0] + r * Math.sin(turn), door[1] + (r * Math.cos(turn) * 180) / Math.PI / 0.225];
	};
	parts.push(
		dial(on, 'nozzles', door, [
			[0, 0.0088],
			[0.058, 0.0088],
			[0.059, 0.004]
		]),
		dial(
			on,
			'plating',
			door,
			[
				[0.0465, 0.006],
				[0.048, 0.012],
				[0.055, 0.012],
				[0.057, 0.006]
			],
			{ gloss: 0.5 },
			36
		),
		dial(
			on,
			'hull',
			door,
			[
				[0, 0.0135],
				[0.043, 0.013],
				[0.0455, 0.009]
			],
			POLISH,
			36
		),
		dial(
			on,
			'crates',
			door,
			[
				[0.031, 0.012],
				[0.0318, 0.0148],
				[0.034, 0.0148],
				[0.0348, 0.012]
			],
			GOLD,
			32
		),
		dial(
			on,
			'plating',
			door,
			[
				[0, 0.0165],
				[0.012, 0.0165],
				[0.0135, 0.013]
			],
			near,
			20
		),
		dial(
			on,
			'crates',
			door,
			[
				[0, 0.019],
				[0.005, 0.0185],
				[0.0062, 0.016]
			],
			{ ...near, ...GOLD },
			16
		),
		...Array.from({ length: 12 }, (_, i) =>
			dial(
				on,
				'crates',
				bolt(i + 0.5, 12, 0.0515),
				[
					[0, 0.0142],
					[0.0022, 0.014],
					[0.003, 0.011]
				],
				{ ...near, ...GOLD },
				8
			)
		),
		...Array.from({ length: 3 }, (_, i) =>
			piping(on, 'trim', (t) => bolt(i + 0.25, 3, blend(0.012, 0.029, t)), 0.0022, 0.0165, near, 6)
		),
		shell(on, 'windows', [0.224, 0.237], () => [33, 39], 0.0102, { ...near, light: 'pulse' })
	);
	// The same spot on the left has the pilot's hatch.
	parts.push(
		shell(on, 'nozzles', [0.12, 0.235], () => [122, 154], 0.0088, near),
		shell(on, 'hull', [0.1225, 0.2325], () => [122.7, 153.3], 0.0096, { ...near, ...POLISH }),
		shell(on, 'nozzles', [0.15, 0.158], () => [127, 133], 0.0104, near),
		shell(on, 'crates', [0.1525, 0.1555], () => [128, 132], 0.0118, { ...near, ...GOLD }),
		shell(on, 'windows', [0.238, 0.2415], () => [130, 146], 0.0102, { ...near, ...LIT })
	);

	// Jets in clusters of four, sunk into the shell.
	for (const [y, angle] of [
		[0.335, 34],
		[-0.215, 62]
	]) {
		parts.push(
			shell(
				on,
				'nozzles',
				[y - 0.017, y + 0.017],
				() => [angle - 5.5, angle + 5.5],
				0.0098,
				MIRROR
			),
			...[-1, 1].flatMap((a) =>
				[-1, 1].map((b) =>
					dial(
						on,
						'trim',
						[y + a * 0.0078, angle + b * 2.5],
						[
							[0.0024, 0.007],
							[0.0032, 0.0135],
							[0.0048, 0.0135],
							[0.0055, 0.008]
						],
						nearBoth,
						8
					)
				)
			)
		);
	}

	// Below the shell the dark hull is bare: vents, a lit keel line, doors for the skids.
	const under = (y: number) => shellEdge(y) - 9;
	for (let i = 0; i < 16; i++) {
		const y = 0.02 - i * 0.0165;
		parts.push(
			shell(
				on,
				'trim',
				[y - 0.0045, y + 0.0045],
				(at) => [under(at) - 17, under(at)],
				0.0055,
				nearBoth
			)
		);
	}
	parts.push(
		shell(on, 'nozzles', [-0.24, 0.034], (y) => [under(y) - 20, under(y) + 2], 0.0015, MIRROR),
		shell(on, 'windows', [0.12, 0.4], (y) => [under(y) - 3.4, under(y) - 1.6], 0.004, {
			...MIRROR,
			...LIT
		}),
		shell(on, 'nozzles', [-0.1, 0.1], () => [252, 288], 0.0082),
		shell(on, 'plating', [-0.097, 0.097], () => [270.6, 287], 0.0095, { ...MIRROR, gloss: 0.5 }),
		shell(on, 'crates', [-0.12, -0.112], () => [252, 288], 0.0096, { ...near, ...GOLD }),
		shell(on, 'crates', [0.112, 0.12], () => [252, 288], 0.0096, { ...near, ...GOLD }),
		shell(on, 'nozzles', [0.2, 0.3], () => [264, 276], 0.0082, near),
		shell(on, 'hull', [0.202, 0.298], () => [264.6, 275.4], 0.0092, { ...near, ...POLISH })
	);
	return { parts, centerHull };
}

/** The open waist, where the main drive runs through a cage of polished spars. */
function waistParts(): ModelPart[] {
	const cage = form(CABIN);
	const core = drum(
		[0, -0.004],
		[
			[-0.27, 0.074],
			[-0.33, 0.074],
			[-0.36, 0.06],
			[-0.56, 0.06],
			[-0.59, 0.082],
			[-0.63, 0.09]
		]
	);
	const collar = form([
		[-0.588, 0.126, 0.124, 0, -0.12],
		[-0.602, 0.133, 0.13, 0, -0.128],
		[-0.66, 0.136, 0.134, 0, -0.134],
		[-0.72, 0.138, 0.136, 0, -0.136],
		[-0.735, 0.13, 0.13, 0, -0.13]
	]);
	const parts: ModelPart[] = [...core.body('nozzles')];
	for (let i = 0; i < 11; i++) {
		const y = -0.352 - i * 0.0205;
		parts.push(
			core.hoop('crates', [y - 0.0052, y + 0.0052], 0.014, i % 2 ? { ...near, ...GOLD } : GOLD)
		);
	}
	for (const angle of [24, -4, -32, -60])
		parts.push(
			hose(
				'trim',
				steps(2).map((t) => cage.on(blend(-0.285, -0.6, t), angle + 6 * t, -0.004)),
				0.0068,
				angle % 24 ? nearBoth : MIRROR
			),
			...[-0.31, -0.585].map((y) =>
				cage.plate('crates', [y - 0.006, y + 0.006], [angle - 3, angle + 9], 0.006, {
					...nearBoth,
					...GOLD
				})
			)
		);
	parts.push(
		hose(
			'trim',
			steps(3).map((t) => cage.on(blend(-0.285, -0.6, t), 270, -0.004)),
			0.0068,
			{}
		),
		cage.hoop('plating', [-0.312, -0.294], 0.004, { gloss: 0.5 }),
		cage.hoop('crates', [-0.3165, -0.3125], 0.0035, { ...near, ...GOLD })
	);
	for (const y of [-0.4, -0.495])
		parts.push(cage.hoop('trim', [y - 0.004, y + 0.004], 0.0005, near));
	for (const [angle, color] of [
		[10, 'faction'],
		[-46, 'crates']
	] as [number, Paint][])
		parts.push(
			hose(
				color,
				[
					cage.on(-0.29, angle, -0.03),
					cage.on(-0.36, angle + 6, -0.026),
					cage.on(-0.45, angle - 4, -0.03),
					cage.on(-0.53, angle + 5, -0.024),
					cage.on(-0.6, angle, -0.02)
				],
				0.0034
			)
		);

	// The collar around the main drive, with overlapping petals.
	parts.push(
		...collar.body('plating', { back: 0.9, depth: 0.03 }, { gloss: 0.5 }),
		collar.hoop('crates', [-0.612, -0.604], 0.004, { ...near, ...GOLD }),
		collar.hoop('hull', [-0.652, -0.618], 0.005, POLISH),
		collar.hoop('faction', [-0.67, -0.659], 0.004),
		collar.hoop('crates', [-0.727, -0.719], 0.005, { ...near, ...GOLD })
	);
	for (let i = 0; i < 24; i++)
		parts.push(collar.plate('trim', [-0.714, -0.676], [i * 15 + 3, i * 15 + 12], 0.005, near));
	return parts;
}

/** Petals around a nozzle, each a curved plate with a gold lip. */
function petals([x, y, z]: Point, r: number, long: number, count: number): ModelPart[] {
	const more: More = x ? MIRROR : {};
	const on = (back: number, turn: number, lift: number): Point => {
		const size = r * (1 + 0.05 * Math.sin(back * Math.PI) - 0.05 * back) + lift;
		return [x + Math.cos(turn) * size, y - long * back, z + Math.sin(turn) * size];
	};
	const wide = (Math.PI * 2) / count;
	const sheet = (
		color: Paint,
		i: number,
		[a, b]: Span,
		[low, high]: Span,
		extra: More,
		share = 1
	): SkinPart => ({
		color,
		skin: [
			...steps(3).map((t) => [blend(a, b, t), high] as Span),
			[b, low] as Span,
			[a, low] as Span
		].map(([back, lift]) => {
			const room = (0.46 - 0.05 * back) * share;
			return steps(2).map((t) => on(back, (i + blend(-room, room, t)) * wide, lift * r));
		}),
		...more,
		...extra
	});
	return Array.from({ length: count }, (_, i) => [
		sheet('plating', i, [0, 0.93], [0, 0.04], { gloss: 0.5 }),
		sheet('crates', i, [0.93, 1], [0, 0.045], { ...near, ...GOLD }),
		sheet('trim', i, [0.12, 0.8], [0.03, 0.055], near, 0.42)
	]).flat();
}

/** An engine of its own on each side: air in at the front, coils in the open, fire out of the back. */
function nacelleParts(): ModelPart[] {
	const [x, z] = [NACELLE_X, NACELLE_Z];
	const intake = form(INTAKE, x);
	const tail = form(TAIL, x);
	const cone = drum(
		[x, z],
		[
			[0.78, 0.004],
			[0.7, 0.02],
			[0.6, 0.041],
			[0.52, 0.054],
			[0.47, 0.056]
		]
	);
	const core = drum(
		[x, z],
		[
			[0.04, 0.036],
			[-0.27, 0.036]
		]
	);
	const polar = (y: number, angle: number, r: number): Point => {
		const turn = (angle * Math.PI) / 180;
		return [x + r * Math.cos(turn), y, z + r * Math.sin(turn)];
	};
	const parts: ModelPart[] = [
		...intake.body('hull', { front: 0.9, depth: 0.13 }, POLISH),
		...cone.body('plating', {}, { gloss: 0.5 }),
		...drum(
			[x, z],
			[
				[0.8, 0.002],
				[0.775, 0.0065],
				[0.735, 0.0145]
			]
		).body('crates', {}, GOLD),
		cone.hoop('windows', [0.622, 0.63], 0.0025, LIT),
		cone.hoop('trim', [0.66, 0.666], 0.002, near),
		cone.hoop('trim', [0.69, 0.695], 0.002, near),
		intake.hoop('crates', [0.588, 0.6], 0.004, GOLD),
		intake.hoop('faction', [0.515, 0.565], 0.004, { gloss: 0.4 }),
		intake.hoop('crates', [0.503, 0.508], 0.004, { ...near, ...GOLD }),
		...Array.from({ length: 16 }, (_, i) => {
			const angle = (i / 16) * 360;
			return beam(
				'plating',
				polar(0.565, angle, 0.044),
				polar(0.575, angle + 12, 0.074),
				0.0025,
				0.016,
				nearBoth
			);
		})
	];

	// A field grille on each flank, sunk in and lit from behind.
	for (const side of [0, 180]) {
		const half = (y: number, grow = 0) =>
			5 + grow + 17 * smooth(0.47, 0.36, y) * smooth(0.06, 0.18, y);
		parts.push(
			shell(
				intake.on,
				'nozzles',
				[0.07, 0.46],
				(y) => [side - half(y), side + half(y)],
				0.002,
				MIRROR,
				0.06
			),
			...[-11, 0, 11].map((row) =>
				shell(
					intake.on,
					'windows',
					row ? [0.15, 0.385] : [0.095, 0.44],
					() => [side + row - 2.6, side + row + 2.6],
					0.0036,
					{ ...MIRROR, ...LIT },
					0.12
				)
			),
			piping(
				intake.on,
				'crates',
				(t) => {
					const turn = t * Math.PI * 2;
					const y = 0.265 + 0.197 * Math.sin(turn);
					return [y, side + Math.sign(Math.cos(turn)) * half(y, 1)];
				},
				0.0018,
				0.0045,
				{ ...nearBoth, ...GOLD },
				24
			),
			...steps(10).map((t) => {
				const y = blend(0.13, 0.4, t);
				return shell(
					intake.on,
					'plating',
					[y - 0.0035, y + 0.0035],
					() => [side - half(y) + 1, side + half(y) - 1],
					0.0062,
					nearBoth
				);
			})
		);
	}

	// A dark spine on top with the valves of the feed line, and a door below.
	const spine = (y: number, grow = 0): Span => {
		const half = 5 + grow + 12 * smooth(0.45, 0.2, y);
		return [90 - half, 90 + half];
	};
	parts.push(
		shell(
			intake.on,
			'plating',
			[0.05, 0.46],
			(y) => spine(y),
			0.004,
			{ ...MIRROR, gloss: 0.5 },
			0.07
		),
		shell(
			intake.on,
			'windows',
			[0.2, 0.43],
			() => [88.6, 91.4],
			0.0056,
			{ ...MIRROR, ...LIT },
			0.12
		),
		...steps(3).map((t) =>
			dial(
				intake.on,
				'crates',
				[blend(0.08, 0.17, t), 90],
				[
					[0, 0.0105],
					[0.0075, 0.01],
					[0.0095, 0.004]
				],
				{ ...nearBoth, ...GOLD },
				12
			)
		),
		intake.patch('nozzles', [0.14, 0.34], [250, 290], 0.0022, near),
		intake.patch('hull', [0.143, 0.337], [251, 289], 0.0036, { ...near, ...POLISH })
	);

	// The open middle: the same gold coils as the main drive, in a cage of bars.
	parts.push(...core.body('nozzles'));
	for (let i = 0; i < 7; i++) {
		const y = -0.012 - i * 0.0345;
		parts.push(
			core.hoop('crates', [y - 0.0085, y + 0.0085], 0.017, i % 2 ? { ...near, ...GOLD } : GOLD)
		);
	}

	for (const angle of [30, 90, 150, 210, 270, 330])
		parts.push(
			beam('trim', polar(0.03, angle, 0.064), polar(-0.26, angle, 0.064), 0.008, 0.008, MIRROR)
		);
	for (const [angle, color] of [
		[62, 'crates'],
		[-8, 'faction']
	] as [number, Paint][])
		parts.push(
			hose(
				color,
				[
					intake.on(0.07, angle, -0.002),
					polar(0, angle, 0.076),
					polar(-0.24, angle, 0.076),
					tail.on(-0.325, angle, -0.002)
				],
				0.0042
			)
		);

	// The back half: a collar, cooling rings in a dark waistband, then the engine's mount.
	parts.push(
		...tail.body('hull', {}, POLISH),
		intake.hoop('crates', [0.02, 0.028], 0.005, GOLD),
		tail.hoop('crates', [-0.258, -0.25], 0.005, { ...near, ...GOLD }),
		tail.hoop('faction', [-0.352, -0.325], 0.004, { gloss: 0.4 }),
		tail.hoop('nozzles', [-0.63, -0.5], 0.0015),
		tail.hoop('crates', [-0.5, -0.494], 0.005, { ...near, ...GOLD }),
		tail.hoop('crates', [-0.636, -0.63], 0.005, { ...near, ...GOLD }),
		...steps(5).map((t) => {
			const y = blend(-0.616, -0.514, t);
			return tail.hoop('trim', [y - 0.0045, y + 0.0045], 0.0095, near);
		}),
		tail.hoop('plating', [-0.71, -0.665], 0.004, { gloss: 0.5 }),
		tail.hoop('faction', [-0.735, -0.72], 0.0045, { ...near, gloss: 0.4 }),
		tail.hoop('plating', [-0.775, -0.745], 0.016, { gloss: 0.5 }),
		tail.plate('plating', [-0.432, -0.368], [-9, 9], 0.007, near),
		tail.seam(-0.37, [0, 360]),
		shell(tail.on, 'plating', [-0.48, -0.385], () => [66, 114], 0.004, { ...MIRROR, gloss: 0.5 }),
		...steps(6).map((t) => {
			const y = blend(-0.468, -0.397, t);
			return shell(tail.on, 'trim', [y - 0.003, y + 0.003], () => [70, 110], 0.0075, nearBoth);
		})
	);
	for (const angle of [40, 320])
		parts.push(
			dial(
				tail.on,
				'nozzles',
				[-0.44, angle],
				[
					[0, 0.003],
					[0.0095, 0.003],
					[0.0105, -0.001]
				],
				nearBoth,
				12
			),
			dial(
				tail.on,
				'trim',
				[-0.44, angle],
				[
					[0.005, 0.002],
					[0.006, 0.0062],
					[0.008, 0.0062],
					[0.009, 0.001]
				],
				nearBoth,
				12
			)
		);
	return parts;
}

/** An arched strut from the cabin to a nacelle that flares where it meets either one. */
function strut(
	y: number,
	sweep: number,
	inner: number,
	chord: number,
	piston: boolean
): ModelPart[] {
	const spots = steps(5);
	const at = (t: number, edge: number): Point => {
		const flare = 1 + (t < 0.5 ? 0.5 : 1.1) * Math.abs(2 * t - 1) ** 3;
		return [
			blend(inner, NACELLE_X - 0.02, t),
			y - sweep * smooth(0, 1, t) + edge * chord * flare,
			blend(0.012, NACELLE_Z, t) + Math.sin(t * Math.PI) * 0.05
		];
	};
	const arm = blade({
		front: spots.map((t) => at(t, 0.5)),
		back: spots.map((t) => at(t, -0.5)),
		thick: [0.02, 0.016]
	});
	const parts: ModelPart[] = [
		arm.body('plating', [0, 1], 0, { gloss: 0.5 }),
		...[1, -1].map((side) => arm.plate('hull', [0.1, 0.9], [0.1, 0.42], 0.003, side, POLISH)),
		arm.plate('hull', [0.1, 0.9], [0.56, 0.86], 0.003, 1, POLISH),
		arm.patch('windows', [0.06, 0.94], [0.47, 0.51], 0.0025, 1, LIT),
		arm.patch('crates', [0.05, 0.95], [0.015, 0.05], 0.002, 1, GOLD),
		...steps(4).map((t) =>
			arm.patch(
				'nozzles',
				[0.2 + t * 0.6 - 0.005, 0.2 + t * 0.6 + 0.005],
				[0.1, 0.42],
				0.0038,
				1,
				near
			)
		)
	];
	if (piston) {
		const low = (t: number): Point => add(at(t, -0.1), [0, 0, -0.034]);
		parts.push(
			beam('plating', low(0.12), low(0.5), 0.008, 0.008, MIRROR),
			beam('crates', low(0.48), low(0.9), 0.0045, 0.0045, MIRROR),
			...[0.12, 0.5, 0.9].map((t) =>
				block('trim', low(t), [0.016, 0.018, 0.018], { ...nearBoth, bevel: 0.004 })
			)
		);
	}
	return parts;
}

export const azimuth: ShipDesign = design(
	'azimuth',
	'Azimuth',
	'meridian',
	3,
	'Spikes',
	'A very fast, very expensive way to move one person and a small parcel. There are no guns on it and nowhere to put any. Its Azimuth grade Jump engines were built for it and are on no other ship, which is how it goes three systems in one jump. People ask what’s in the parcel, but they have to catch it first.',
	(k, e) => {
		const { parts, finish } = k;
		const { parts: cabin, centerHull } = cabinParts();
		parts.push(
			...cabin,
			...waistParts(),
			...nacelleParts(),
			...strut(0.25, 0.14, 0.2, 0.085, false),
			...strut(-0.2, 0.21, 0.12, 0.115, true),
			...petals([0, -0.733, 0], 0.154, 0.15, 20),
			...petals([NACELLE_X, -0.756, NACELLE_Z], 0.08, 0.075, 14)
		);
		return {
			...finish(
				e,
				[
					[0, -0.72, 0, 0.115],
					[NACELLE_X, -0.76, NACELLE_Z, 0.06]
				],
				[],
				[NACELLE_X + 0.1, -0.4, NACELLE_Z]
			),
			centerHull
		};
	}
);

azimuth.model.colors = {
	...azimuth.model.colors,
	hull: [0.5, 0.495, 0.475],
	plating: [0.06, 0.068, 0.085],
	trim: [0.4, 0.41, 0.43],
	crates: [0.62, 0.38, 0.15]
};
