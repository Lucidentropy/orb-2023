import type { ModelPart, ShipClassId } from '$lib/types/orbitalVelocity';
import {
	block,
	plate,
	slab,
	mast,
	engineType,
	retroDrive,
	MIRROR,
	pair,
	type ShipDesign
} from './shipParts';
import { form, cab, lamps, tailFin, dressed, type Form } from './hullForms';
import { tower } from './escorts';
import { capitalDrive } from './capitalParts';
import { beam, type Point, type Paint } from './solidParts';

type Span = [number, number];
type Drives = Parameters<typeof capitalDrive>[1];
type Jets = Parameters<typeof retroDrive>[0];

// All measurements in half lengths. A zero offset denotes a single centerline fitting.
export function yard() {
	const parts: ModelPart[] = [],
		guns: Point[] = [],
		turrets: Point[] = [];
	function box(
		color: Paint,
		x: number,
		y: number,
		z: number,
		w: number,
		l: number,
		h: number,
		bevel = 0,
		closeUp = false
	) {
		parts.push(block(color, [x, y, z], [w, l, h], { mirror: !!x, bevel, closeUp }));
	}
	function panel(color: Paint, plan: Span[], bottom: number, top: number, taper = 1) {
		parts.push(plate(color, plan, [bottom, top], { ...MIRROR, top: taper }));
	}
	function link(a: Point, b: Point, r = 0.012, color: Paint = 'plating') {
		parts.push(beam(color, a, b, r, r, MIRROR));
	}
	// Stations give distance forward, half beam, height above and below the center.
	function shell(rows: number[][], x = 0, z = 0, round = 0.66, color: Paint = 'hull', mouth = 0) {
		const f = form(
			rows.map(([y, w, t, b = t]) => [y, w, z + t, z, z - b, round]),
			x
		);
		const a = rows.at(-1)![0],
			b = rows[0][0],
			y = (t: number) => a + (b - a) * t;
		parts.push(
			...f.body(color, { front: mouth }),
			...f.plates(321, [y(0.09), y(0.86)], [21, 70], [5, 2], MIRROR),
			f.hoop('plating', [y(0.113), y(0.14)], 0.011),
			f.hoop('accent', [y(0.15), y(0.168)], 0.012),
			f.patch('plating', [y(0.24), y(0.74)], [-12, 6], 0.006, MIRROR),
			...f.louvre(6, [y(0.19), y(0.32)], [76, 104]),
			...f.works(71, 12, [y(0.35), y(0.7)], [1, 17], 0.015, MIRROR)
		);
		return f;
	}
	function station(x: number, y: number, z: number, r = 0.033) {
		turrets.push(...(x ? pair(x, y, z) : [[0, y, z] as Point]));
		for (const [k, c] of (['nozzles', 'trim', 'plating'] as const).entries()) {
			const d = r * (1 - k * 0.16);
			parts.push(
				plate(
					c,
					Array.from(
						{ length: 12 },
						(_, i): Span => [
							x + d * Math.cos((i * Math.PI) / 6),
							y + d * Math.sin((i * Math.PI) / 6)
						]
					),
					[z - 0.027 + k * 0.009, z - 0.018 + k * 0.009],
					{ mirror: !!x, closeUp: r <= 0.022 && k > 0 }
				)
			);
		}
	}
	function battery(x: number, y: number, z: number, r = 0.017) {
		guns.push(...(x ? pair(x, y, z) : [[0, y, z] as Point]));
		parts.push(
			block('nozzles', [x, y - 0.046, z], [2 * r, 0.092, 2 * r], {
				round: true,
				mirror: !!x,
				hollow: 0.62
			}),
			block('trim', [x, y - 0.023, z], [2.2 * r, 0.009, 2.2 * r], { round: true, mirror: !!x })
		);
	}
	function grille(x: number, y: number, z: number, w: number, l: number) {
		box('nozzles', x, y, z, w, l, 0.012);
		for (let i = -3; i <= 3; i++)
			box('plating', x, y + (i * l) / 8, z + 0.009, w * 0.92, l / 19, 0.009, 0, true);
	}
	function finish(engine: number, spots: Drives, jets: Jets, light: Point) {
		const main = capitalDrive(engine, spots),
			retro = retroDrive(jets);
		return {
			parts: [...parts, ...main.nozzles, ...retro.nozzles, ...lamps(...light, 0.55)],
			engines: main.engines,
			retros: retro.retros,
			hardpoints: { guns, turrets }
		};
	}
	return { parts, box, panel, link, shell, station, battery, grille, finish };
}

/** A command tower with lit windows across its front. */
export const island = (y: number, z: number, [wide, long, high]: [number, number, number]) => [
	...tower(y, z, [wide, long, high]),
	...Array.from({ length: 9 }, (_, i) =>
		block(
			'windows',
			[((i - 4) / 4) * wide * 0.19, y + long * 0.36, z + high * 0.6],
			[wide * 0.034, 0.004, high * 0.1],
			{ light: 'steady' }
		)
	)
];

/**
 * A flight deck for a crew of two, five units long on a ship of any size. `y` is the foot of its
 * windscreen, and `length` the ship's.
 */
export function flightDeck(hull: Form, y: number, length: number): ModelPart[] {
	const size = 10 / length;
	const stations = [
		[0, 0.26, 0.15, 0.05],
		[0.24, 0.36, 0.22, 0.3],
		[0.6, 0.38, 0.25, 0.38],
		[1, 0.38, 0.25, 0.37],
		[2, 0.24, 0.1, 0.06]
	].map(([back, sill, roof, rise]) => {
		const at = y - back * size;
		let angle = 88;
		while (angle > 20 && hull.on(at, angle)[0] < sill * size) angle--;
		return [at, angle, roof * size, hull.on(at, 90)[2] + rise * size];
	});
	return cab(hull, stations, { edge: size * 0.045, frame: 'plating' });
}

function design(
	id: ShipClassId,
	name: string,
	tier: number,
	description: string,
	style: Parameters<typeof engineType>[0],
	build: (
		kit: ReturnType<typeof yard>,
		engine: number
	) => ReturnType<ReturnType<typeof yard>['finish']>,
	dark = false
): ShipDesign {
	return {
		id,
		name,
		maker: 'sund',
		tier,
		description,
		model: {
			colors: {
				hull: dark ? [0.22, 0.27, 0.33] : [0.67, 0.68, 0.65],
				trim: dark ? [0.42, 0.49, 0.54] : [0.85, 0.84, 0.77],
				plating: [0.104, 0.127, 0.155],
				nozzles: [0.029, 0.041, 0.054],
				windows: [0.41, 0.86, 1],
				glass: [0.012, 0.052, 0.073],
				crates: [0.52, 0.125, 0.042],
				otherCrates: [0.11, 0.26, 0.24]
			},
			details: { engine: engineType(style) },
			build: ({ engine }) => build(yard(), engine)
		}
	};
}

export const tender = design(
	'lighter',
	'Lighter',
	3,
	'A pressure cabin and two high drives straddle a detachable freight cradle. Dock crews can swap a load without opening the cabin.',
	'Slots',
	({ parts, shell, box, link, battery, station, finish }, e) => {
		const h = shell(
			[
				[0.97, 0.085, 0.075],
				[0.91, 0.14, 0.115],
				[0.8, 0.178, 0.145],
				[0.6, 0.195, 0.16],
				[0.36, 0.195, 0.16],
				[0.18, 0.18, 0.145],
				[0, 0.155, 0.128],
				[-0.68, 0.132, 0.116]
			],
			0,
			0,
			0.46,
			'hull',
			0.68
		);
		parts.push(
			...flightDeck(h, 0.86, 93),
			...h.windows(9, [0.24, 0.58], [22, 27], MIRROR),
			...h.windows(7, [0.64, 0.84], [22, 27], MIRROR)
		);
		// Intake vanes sit inside the two recessed mouths.
		for (let i = -6; i <= 6; i++) {
			box('windows', 0.214 + i * 0.013, 0.013, 0.167, 0.008, 0.009, 0.068, 0, true);
		}
		parts.push(
			h.hoop('trim', [0.601, 0.618], 0.01),
			...h.louvre(7, [0.21, 0.39], [35, 57], MIRROR)
		);
		shell(
			[
				[0.03, 0.115, 0.07],
				[-0.05, 0.172, 0.098],
				[-0.32, 0.18, 0.106],
				[-0.62, 0.176, 0.106],
				[-0.81, 0.165, 0.098]
			],
			0.214,
			0.167,
			0.3,
			'hull',
			0.77
		);
		box('plating', 0.193, -0.385, -0.124, 0.374, 0.98, 0.343, 0.042);
		for (let i = 0; i < 7; i++) {
			const y = 0.022 - i * 0.137;
			box('nozzles', 0.194, y, -0.124, 0.39, 0.119, 0.35, 0.018);
			box('plating', 0.391, y, -0.124, 0.016, 0.084, 0.235, 0.005);
			link([0.234, y, -0.299], [0.234, y + 0.137, -0.168]);
		}
		link([0.234, -0.8, -0.3], [0.234, 0.57, -0.193], 0.023);
		battery(0, 1, -0.031, 0.042);
		station(0.197, -0.436, 0.283, 0.046);
		return finish(
			e,
			[[0.214, -0.81, 0.167, 0.11]],
			[[0.207, 0.64, -0.067, 0.036]],
			[0.394, -0.68, -0.08]
		);
	}
);

export const sound = design(
	'sounding',
	'Sounding',
	5,
	'A survey cruiser with a deep axial scanner. Two outriggers carry the drives clear of the instrument bay.',
	'Drums',
	({ parts, shell, box, link, battery, station, finish }, e) => {
		const h = shell(
			[
				[0.99, 0.103, 0.096],
				[0.91, 0.129, 0.113],
				[0.62, 0.15, 0.121],
				[0.22, 0.164, 0.112],
				[-0.22, 0.145, 0.092],
				[-0.55, 0.189, 0.133],
				[-0.86, 0.144, 0.11]
			],
			0,
			0,
			0.78,
			'hull',
			0.83
		);
		parts.push(
			...h.windows(26, [-0.28, 0.78], [8, 13], MIRROR),
			...h.windows(44, [-0.3, 0.86], [24, 27], MIRROR),
			...island(-0.45, 0.1, [0.15, 0.27, 0.13]),
			mast([0, -0.52, 0.22], 0.157)
		);
		box('plating', 0, 0.257, 0.12, 0.033, 1.26, 0.021);
		box('trim', 0, 0.265, 0.132, 0.012, 1.24, 0.009);
		box('hull', 0.195, -0.57, 0, 0.224, 0.46, 0.132, 0.037);
		shell(
			[
				[-0.21, 0.084, 0.083],
				[-0.31, 0.112, 0.106],
				[-0.61, 0.115, 0.113],
				[-0.81, 0.084, 0.088]
			],
			0.291,
			0,
			0.99,
			'hull',
			0.79
		);
		link([0.114, -0.46, -0.084], [0.39, -0.76, -0.081], 0.032);
		parts.push(
			{ ring: 0.068, tube: [0.014, 0.045], at: [0, 0.962, 0], color: 'plating' },
			{ ring: 0.039, tube: [0.006, 0.017], at: [0, 0.958, 0], color: 'trim' },
			...h.works(13, 39, [-0.35, 0.71], [72, 108], 0.012),
			...h.louvre(12, [0.27, 0.51], [-19, 1], MIRROR)
		);
		for (let i = 0; i < 12; i++)
			box('trim', 0.148, 0.14 + i * 0.038, -0.02, 0.026, 0.012, 0.045, 0.003, true);
		battery(0.071, 0.967, 0.065);
		battery(0.119, 0.789, -0.026);
		station(0, 0.61, 0.145);
		station(0, -0.09, 0.145);
		station(0.277, -0.464, 0.122);
		station(0.168, -0.68, 0.081);
		return finish(
			e,
			[
				[0.291, -0.81, 0, 0.081],
				[0, -0.86, 0, 0.071]
			],
			[
				[0.113, 0.86, -0.042, 0.017],
				[0.154, 0.34, 0, 0.015, true],
				[0.397, -0.48, 0, 0.015, true]
			],
			[0.398, -0.56, 0]
		);
	}
);

export const train = design(
	'waybill',
	'Waybill',
	5,
	'Four tractor pods pull a train of sealed cassettes. Each rank unloads sideways so a stop need only take a few minutes.',
	'Slots',
	({ parts, shell, box, link, battery, station, finish }, e) => {
		const h = shell([
			[0.996, 0.047, 0.045],
			[0.924, 0.092, 0.078],
			[0.78, 0.124, 0.11],
			[0.63, 0.081, 0.076],
			[0.43, 0.038, 0.039]
		]);
		parts.push(
			...flightDeck(h, 0.915, 448),
			...[14, 28].flatMap((angle) => h.windows(12, [0.7, 0.936], [angle, angle + 6], MIRROR))
		);
		for (const s of [-1, 1]) {
			link([0.063, 0.754, 0], [0.264, 0.692, s * 0.118], 0.026, 'hull');
			shell(
				[
					[0.875, 0.039, 0.035],
					[0.818, 0.073, 0.065],
					[0.595, 0.075, 0.066],
					[0.525, 0.064, 0.055]
				],
				0.266,
				s * 0.118,
				0.36,
				'hull',
				0.72
			);
		}
		box('plating', 0, -0.25, 0, 0.142, 1.41, 0.153, 0.02);
		for (const y of [0.39, 0.46])
			parts.push({ ring: 0.137, at: [0, y, 0], tube: [0.013, 0.024], color: 'trim' });
		for (let i = 0; i < 10; i++) {
			const y = 0.287 - i * 0.134;
			for (const [j, [x, z]] of [
				[0.084, 0.137],
				[0.084, -0.137],
				[0.189, 0]
			].entries()) {
				const c: Paint = (
					['hull', 'otherCrates', 'trim', 'plating', 'crates', 'hull', 'plating'] as const
				)[(i * 3 + j * 2) % 7];
				box(c, x, y, z, j === 2 ? 0.225 : 0.166, 0.13, 0.13, 0.012);
				box(
					'nozzles',
					j === 2 ? 0.303 : x,
					y,
					j === 2 ? 0 : z * 1.49,
					j === 2 ? 0.005 : 0.118,
					0.093,
					j === 2 ? 0.098 : 0.005,
					0,
					true
				);
				box(
					c,
					j === 2 ? 0.307 : x,
					y,
					j === 2 ? 0 : z * 1.53,
					j === 2 ? 0.005 : 0.103,
					0.078,
					j === 2 ? 0.078 : 0.006,
					0,
					true
				);
			}
		}
		battery(0, 1, -0.022);
		station(0, 0.728, 0.121);
		station(0.084, 0.287, 0.222);
		station(0.084, -0.919, 0.222);
		return finish(
			e,
			[
				[0.266, 0.525, 0.118, 0.043],
				[0.266, 0.525, -0.118, 0.043]
			],
			[
				[0.093, 0.84, -0.032, 0.016],
				[0.334, 0.68, 0.118, 0.013, true],
				[0.302, -0.92, 0, 0.016, true]
			],
			[0.334, 0.6, 0.118]
		);
	}
);

export const razor = design(
	'lancet',
	'Lancet',
	4,
	'The pilot sits out at the tip of the armored rails. Fans in the shoulders turn the whole ship around that seat.',
	'Slots',
	({ parts, shell, panel, box, link, battery, station, grille, finish }, e) => {
		const h = shell(
			[
				[0.994, 0.032, 0.032],
				[0.78, 0.067, 0.044],
				[0.13, 0.095, 0.066],
				[-0.33, 0.166, 0.105],
				[-0.71, 0.183, 0.122],
				[-0.873, 0.13, 0.083]
			],
			0,
			0,
			0.27,
			'plating'
		);
		parts.push(...flightDeck(h, 0.94, 163));
		panel(
			'plating',
			[
				[0.025, 0.953],
				[0.083, 0.91],
				[0.33, 0.065],
				[0.302, -0.214],
				[0.062, -0.47]
			],
			-0.062,
			0.019
		);
		panel(
			'hull',
			[
				[0.039, 0.933],
				[0.09, 0.87],
				[0.314, 0.05],
				[0.285, -0.158],
				[0.166, 0.04]
			],
			0.015,
			0.066,
			0.94
		);
		panel(
			'crates',
			[
				[0.103, 0.643],
				[0.173, 0.561],
				[0.283, 0.13],
				[0.209, 0.178]
			],
			0.065,
			0.071
		);
		for (let i = 0; i < 6; i++)
			link(
				[0.046, 0.71 - i * 0.12, 0.036],
				[0.11 + i * 0.022, 0.66 - i * 0.12, 0.04],
				0.012,
				'trim'
			);
		panel(
			'hull',
			[
				[0.104, -0.07],
				[0.497, -0.494],
				[0.512, -0.82],
				[0.135, -0.68]
			],
			-0.057,
			0.047,
			0.89
		);
		panel(
			'plating',
			[
				[0.15, -0.26],
				[0.481, -0.51],
				[0.476, -0.77],
				[0.159, -0.661]
			],
			0.047,
			0.057
		);
		grille(0.245, -0.467, 0.062, 0.095, 0.144);
		box('hull', 0.46, -0.659, 0.016, 0.255, 0.388, 0.136, 0.05);
		parts.push(
			slab(
				'hull',
				[
					[-0.513, 0.04],
					[-0.803, 0.178],
					[-0.876, 0.178],
					[-0.83, 0.018]
				],
				0.559,
				0.024,
				{ ...MIRROR, lean: 0.18 }
			),
			...h.works(47, 28, [-0.18, 0.74], [54, 82], 0.012, MIRROR)
		);
		for (let i = 0; i < 9; i++) {
			const y = 0.68 - i * 0.081;
			link([0.089 + i * 0.022, y, 0.067], [0.101 + i * 0.022, y - 0.017, 0.067], 0.005, 'trim');
		}
		for (const [r, z, c] of [
			[0.124, 0.088, 'plating'],
			[0.107, 0.09, 'trim'],
			[0.092, 0.091, 'nozzles'],
			[0.035, 0.101, 'trim']
		] as const) {
			panel(
				c,
				Array.from(
					{ length: 28 },
					(_, i): Span => [
						0.46 + r * Math.cos((i * Math.PI) / 14),
						-0.652 + r * Math.sin((i * Math.PI) / 14)
					]
				),
				z - 0.016,
				z
			);
		}
		for (let i = 0; i < 14; i++) {
			const a = (i * Math.PI) / 7;
			link(
				[0.46, -0.652, 0.098],
				[0.46 + 0.097 * Math.cos(a), -0.652 + 0.097 * Math.sin(a), 0.094],
				0.009
			);
		}
		box('crates', 0, -0.582, 0.12, 0.063, 0.374, 0.014);
		battery(0.071, 0.953, 0);
		battery(0.291, 0.096, -0.034);
		station(0, -0.31, 0.122);
		station(0.225, -0.58, 0.073);
		return finish(
			e,
			[
				[0.46, -0.838, 0, 0.061],
				[0, -0.87, 0, 0.075]
			],
			[
				[0.133, 0.613, 0, 0.018],
				[0.587, -0.69, 0, 0.017, true]
			],
			[0.568, -0.812, 0.072]
		);
	}
);

export const carrier = design(
	'breakwater',
	'Breakwater',
	6,
	'Six armored launch bays throw interceptors clear of the hull. Each watch has its own gallery overlooking the lifts, with fleet control above them.',
	'Slots',
	({ parts, box, panel, link, battery, station, grille, finish }, e) => {
		// Four hard chines from the armored keel to the underside of the flight deck.
		const footprint: Span[] = [
			[0.214, 0.981],
			[0.351, 0.532],
			[0.355, -0.575],
			[0.261, -0.892]
		];
		const section = (w: number, l: number, z: number): Point[] =>
			[
				...footprint,
				...footprint
					.slice()
					.reverse()
					.map(([x, y]): Span => [-x, y])
			].map(([x, y]) => [x * w, y * l, z]);
		for (const [w, l, z, W, L, Z, c] of [
			[0.24, 0.71, -0.231, 0.46, 0.81, -0.17, 'hull'],
			[0.46, 0.81, -0.17, 0.54, 0.85, -0.149, 'nozzles'],
			[0.54, 0.85, -0.149, 0.98, 0.988, -0.012, 'plating'],
			[0.98, 0.988, -0.012, 1, 1, 0.063, 'hull']
		] as const)
			parts.push({ color: c, low: section(w, l, z), high: section(W, L, Z) });
		for (let i = 0; i < 7; i++) {
			const y = 0.53 - i * 0.17;
			parts.push(
				slab(
					'hull',
					[
						[y, -0.009],
						[y - 0.085, -0.009],
						[y - 0.153, -0.148],
						[y - 0.052, -0.148]
					],
					0.191,
					0.02,
					{ ...MIRROR, lean: 1.16, foot: -0.15 }
				)
			);
			box('nozzles', 0, y, -0.234, 0.124, 0.141, 0.012);
			for (let j = -4; j <= 4; j++) {
				box('plating', 0, y + j * 0.014, -0.242, 0.109, 0.006, 0.006, 0, true);
				box('windows', 0.15, y + j * 0.014, -0.179, 0.008, 0.007, 0.004, 0, true);
			}
			box('trim', 0.071, y, -0.238, 0.005, 0.118, 0.006, 0, true);
		}
		const rim: Span[] = [
			[0, 0.99],
			[0.259, 0.99],
			[0.448, 0.535],
			[0.448, -0.56],
			[0.312, -0.91],
			[0, -0.91]
		];
		panel('nozzles', rim, 0.046, 0.081);
		panel('hull', rim, 0.08, 0.104, 0.994);
		for (let i = 0; i < 5; i++) {
			const y = 0.619 - i * 0.272;
			link([0.419, y, 0.061], [0.271, y - 0.136, -0.093], 0.026, 'trim');
			link([0.271, y - 0.136, -0.093], [0.419, y - 0.272, 0.061], 0.024, 'hull');
			parts.push(
				block('windows', [0.351, y - 0.136, 0.016], [0.014, 0.215, 0.031], {
					...MIRROR,
					surface: 'ports',
					light: 'steady'
				})
			);
		}
		// Coordinates are measured along and across the launch vector. Mirror the
		// entire installation, including the track markings and guide lights.
		for (const [y, angle] of [
			[0.354, 0.52],
			[0.005, 0.08],
			[-0.337, -0.42]
		]) {
			const p = (u: number, v: number): Span => [
				0.157 + u * Math.cos(angle) - v * Math.sin(angle),
				y + v * Math.cos(angle) + u * Math.sin(angle)
			];
			function deck(
				c: Paint,
				u: number,
				v: number,
				l: number,
				w: number,
				z: number,
				h: number,
				cut = 0.006,
				closeUp = false
			) {
				const a = u - l / 2,
					b = u + l / 2,
					d = v - w / 2,
					f = v + w / 2;
				parts.push(
					plate(
						c,
						[
							p(a, d + cut),
							p(a + cut, d),
							p(b - cut, d),
							p(b, d + cut),
							p(b, f - cut),
							p(b - cut, f),
							p(a + cut, f),
							p(a, f - cut)
						],
						[z, z + h],
						{ ...MIRROR, closeUp }
					)
				);
			}
			deck('plating', 0.137, 0, 0.431, 0.229, 0.072, 0.042, 0.04);
			deck('nozzles', 0.126, 0, 0.406, 0.161, 0.114, 0.004, 0.021);
			deck('plating', 0.008, 0, 0.142, 0.181, 0.115, 0.094, 0.025);
			deck('hull', 0.004, 0, 0.168, 0.195, 0.208, 0.017, 0.032);
			// A 0.027-long launch cradle is about 15 units on this hull.
			// Four independent tracks sit inside each armored opening.
			const pitch = 0.031;
			function strip(color: Paint, u: number, v: number, length: number, width: number, z: number) {
				const end = u + length;
				const at = (s: number, t: number): Point => [...p(s, t), z];
				parts.push({
					color,
					...MIRROR,
					closeUp: true,
					light: color === 'windows' ? 'steady' : undefined,
					skin: [
						[at(u, v - width / 2), at(end, v - width / 2)],
						[at(u, v + width / 2), at(end, v + width / 2)]
					]
				});
			}
			deck('nozzles', 0.079, 0, 0.012, 0.126, 0.118, 0.068, 0.003);
			deck('plating', 0.086, 0, 0.005, 0.127, 0.146, 0.039, 0.002, true);
			for (let i = 0; i < 4; i++) {
				const v = (i - 1.5) * pitch;
				// Recessed shutter above each track, with a strip of control room windows.
				deck('glass', 0.089, v, 0.004, 0.027, 0.151, 0.019, 0.001, true);
				for (let k = 0; k < 4; k++) {
					const [x, Y] = p(0.092, v + (k - 1.5) * 0.006);
					parts.push(
						block('windows', [x, Y, 0.177], [0.003, 0.003, 0.002], {
							...MIRROR,
							light: 'steady',
							closeUp: true
						})
					);
				}
				strip('plating', 0.086, v, 0.239, 0.026, 0.119);
				strip('nozzles', 0.087, v, 0.238, 0.006, 0.12);
				for (const side of [-1, 1]) {
					strip('trim', 0.09, v + side * 0.008, 0.234, 0.0016, 0.1205);
					for (let j = 0; j < 9; j++)
						strip(
							j % 3 === 0 ? 'windows' : 'hull',
							0.099 + j * 0.026,
							v + side * 0.011,
							0.005,
							0.0015,
							0.121
						);
				}
				for (let j = 0; j < 3; j++) {
					const u = 0.109 + j * 0.027;
					strip('hull', u, v, 0.002, 0.022, 0.122);
					strip('accent', u + 0.003, v, 0.002, 0.022, 0.122);
				}
			}
			for (let j = -2; j <= 2; j++)
				deck('hull', 0.089, j * pitch, 0.012, 0.003, 0.118, 0.051, 0.001, true);
			for (const side of [-1, 1]) {
				deck('hull', 0.156, side * 0.09, 0.363, 0.047, 0.114, 0.044, 0.021);
				deck('nozzles', 0.132, side * 0.09, 0.214, 0.026, 0.158, 0.005, 0.006);
				for (let i = 0; i < 16; i++) {
					strip('plating', 0.031 + i * 0.0124, side * 0.09, 0.006, 0.024, 0.164);
					strip('windows', 0.109 + i * 0.013, side * 0.081, 0.003, 0.002, 0.165);
				}
				// Maintenance hatches and expansion joints break up the roof.
				for (let i = 0; i < 6; i++) {
					const u = -0.056 + i * 0.02;
					strip('plating', u, side * 0.043, 0.0015, 0.078, 0.226);
					strip('plating', u + 0.005, side * 0.062, 0.011, 0.016, 0.226);
					strip('trim', u + 0.006, side * 0.062, 0.002, 0.014, 0.227);
				}
				strip('accent', -0.061, side * 0.032, 0.123, 0.006, 0.227);
			}
		}
		// Four octagonal lift wells with a segmented safety collar.
		for (const y of [0.76, -0.731]) {
			const arc = (r: number, a: number): Span => [0.184 + r * Math.cos(a), y + r * Math.sin(a)];
			for (const [r, z, c] of [
				[0.132, 0.114, 'plating'],
				[0.113, 0.119, 'nozzles'],
				[0.087, 0.122, 'hull'],
				[0.069, 0.125, 'plating']
			] as const)
				panel(
					c,
					Array.from({ length: 8 }, (_, i) => arc(r, ((i + 0.5) * Math.PI) / 4)),
					z - 0.011,
					z
				);
			for (let j = 0; j < 8; j++) {
				const a = (j * Math.PI) / 4;
				parts.push(
					plate(
						j % 2 ? 'accent' : 'trim',
						[
							arc(0.093, a - 0.31),
							arc(0.104, a - 0.31),
							arc(0.104, a + 0.31),
							arc(0.093, a + 0.31)
						],
						[0.119, 0.124],
						{ ...MIRROR, closeUp: true }
					)
				);
				for (let i = -1; i <= 1; i++) {
					const [x, Y] = arc(0.118, a + i * 0.094);
					parts.push(
						block('windows', [x, Y, 0.115], [0.002, 0.002, 0.002], {
							...MIRROR,
							light: 'steady',
							closeUp: true
						})
					);
				}
			}
			// The elevator carries four rows at once. Leave the split doors empty.
			box('nozzles', 0.184, y, 0.126, 0.002, 0.123, 0.003);
			for (const side of [-1, 1]) {
				for (const offset of [0.0155, 0.0465]) {
					const x = 0.184 + side * offset;
					const span = offset > 0.03 ? 0.074 : 0.114;
					box('nozzles', x, y, 0.126, 0.004, span, 0.002, 0, true);
					for (let j = -1; j <= 1; j++) {
						box('trim', x, y + j * 0.027, 0.127, 0.016, 0.0015, 0.0015, 0, true);
						box('accent', x + side * 0.009, y + j * 0.027, 0.127, 0.002, 0.008, 0.002, 0, true);
					}
				}
			}
		}
		grille(0, 0.681, 0.11, 0.076, 0.394);
		grille(0, -0.709, 0.11, 0.077, 0.277);
		// Armored service trunks run from the forward elevators to flight control.
		for (let i = 0; i < 6; i++) {
			const y = 0.149 + i * 0.067;
			box('plating', 0, y, 0.115, 0.083, 0.061, 0.022, 0.006, true);
			box('trim', 0.029, y, 0.128, 0.005, 0.056, 0.005, 0, true);
			box('accent', 0, y, 0.127, 0.031, 0.012, 0.003, 0, true);
		}
		// Cantilevered flight galleries below the fleet bridge. The paired radar
		// faces and the mast sit above both galleries' lines of sight.
		parts.push(
			...island(-0.149, 0.104, [0.201, 0.491, 0.132]),
			...island(-0.203, 0.214, [0.136, 0.274, 0.108])
		);
		for (const [y, z, w] of [
			[-0.116, 0.207, 0.158],
			[-0.217, 0.269, 0.118]
		]) {
			link([0.026, y - 0.036, z - 0.041], [w, y, z], 0.019);
			box('plating', w * 0.59, y, z, w, 0.076, 0.028, 0.008);
			box('glass', w * 0.59, y, z + 0.016, w, 0.071, 0.012, 0.004);
			box('hull', w * 0.59, y, z + 0.027, w + 0.007, 0.082, 0.009, 0.004);
			// Two watch floors with a mullion between each group of four panes.
			for (const floor of [0.013, 0.019]) {
				for (let i = 0; i < Math.floor(w / 0.005); i++) {
					if (i % 5 === 4) continue;
					parts.push(
						block(
							'windows',
							[w * 0.11 + i * 0.005, y + 0.036, z + floor],
							[0.0028, 0.002, 0.0018],
							{ ...MIRROR, closeUp: true, light: 'steady' }
						)
					);
				}
				for (let i = -5; i <= 5; i++)
					box('windows', w * 1.09, y + i * 0.005, z + floor, 0.002, 0.003, 0.0018, 0, true);
			}
			for (let i = 0; i < 5; i++) {
				const x = w * (0.47 + 0.12 * i);
				box('plating', x, y, z + 0.032, 0.011, 0.052, 0.003, 0, true);
				box('trim', x, y + 0.015, z + 0.034, 0.007, 0.009, 0.002, 0, true);
			}
		}
		box('plating', 0, -0.248, 0.335, 0.069, 0.083, 0.092, 0.012);
		for (const [z, w] of [
			[0.369, 0.216],
			[0.423, 0.146]
		]) {
			box('trim', 0, -0.248, z, w, 0.022, 0.01);
			box('plating', w * 0.31, -0.247, z + 0.013, w * 0.34, 0.014, 0.033, 0.004);
			box('glass', w * 0.31, -0.238, z + 0.013, w * 0.31, 0.006, 0.028);
			parts.push(mast([w * 0.456, -0.248, z], 0.064, MIRROR));
			for (let i = 0; i < 7; i++) {
				box('plating', w * (0.18 + 0.043 * i), -0.234, z + 0.013, 0.0015, 0.003, 0.026, 0, true);
			}
			for (const offset of [0.006, 0.018])
				box('trim', w * 0.31, -0.233, z + offset, w * 0.303, 0.002, 0.001, 0, true);
		}
		parts.push(mast([0, -0.248, 0.372], 0.154), mast([0.036, -0.298, 0.292], 0.137, MIRROR));
		link([0.029, -0.244, 0.352], [0.003, -0.248, 0.457], 0.006, 'hull');
		for (const x of [0.063, 0.16]) {
			battery(x, 0.999, 0.067, 0.012);
			battery(x, 0.984, 0.005, 0.012);
		}
		// Keep the point defense mounts in the spaces between launch vectors.
		for (const [x, y] of [
			[0.288, 0.58],
			[0.388, 0.316],
			[0.303, 0.216],
			[0.399, 0.169],
			[0.306, -0.168],
			[0.399, -0.164],
			[0.39, -0.304],
			[0.32, -0.56],
			[0.315, 0.679],
			[0.295, 0.83],
			[0.302, -0.719],
			[0.279, -0.833]
		]) {
			box('plating', x, y, 0.124, 0.065, 0.066, 0.059);
			station(x, y, 0.166, 0.022);
		}
		return finish(
			e,
			[
				[0.13, -0.89, 0, 0.069],
				[0.325, -0.866, 0.016, 0.057]
			],
			[
				[0.212, 0.935, -0.013, 0.022],
				...[0.36, 0.29, -0.263, -0.324].map((y): Jets[number] => [0.445, y, 0.077, 0.012, true])
			],
			[0.444, 0.525, 0.098]
		);
	},
	true
);

export const moth = design(
	'moth',
	'Moth',
	3,
	'Two long pressure bottles ride ahead of a tiny tug. The pilot looks forward through the gap in the truss.',
	'Bells',
	({ parts, shell, box, link, battery, station, grille, finish }, e) => {
		const h = shell(
			[
				[0.04, 0.07, 0.058],
				[-0.119, 0.154, 0.11],
				[-0.336, 0.193, 0.137],
				[-0.62, 0.176, 0.123],
				[-0.796, 0.124, 0.093]
			],
			0,
			0,
			0.53
		);
		parts.push(...flightDeck(h, -0.075, 173), ...h.windows(10, [-0.52, -0.2], [30, 35], MIRROR));
		const bottle = shell(
			[
				[0.981, 0.104, 0.104],
				[0.938, 0.137, 0.137],
				[0.83, 0.141, 0.141],
				[-0.151, 0.14, 0.14],
				[-0.236, 0.126, 0.126],
				[-0.293, 0.076, 0.076]
			],
			0.335,
			0,
			1,
			'otherCrates'
		);
		for (const y of [0.877, 0.815, 0.031, -0.197])
			parts.push(bottle.hoop('trim', [y, y + 0.023], 0.008));
		box('plating', 0, 0.248, 0, 0.067, 0.614, 0.056, 0.009);
		for (const z of [-0.048, 0.048])
			for (let i = 0; i < 4; i++) {
				const y = 0.56 - i * 0.205;
				link([0, y, z * 0.46], [0.229, y - 0.103, z], 0.014);
				link([0.229, y - 0.103, z], [0, y - 0.205, z * 0.46], 0.012, 'trim');
			}
		box('plating', 0.194, -0.481, 0, 0.392, 0.255, 0.128, 0.036);
		shell(
			[
				[-0.285, 0.072, 0.072],
				[-0.397, 0.128, 0.114],
				[-0.681, 0.132, 0.115],
				[-0.811, 0.107, 0.084]
			],
			0.335,
			0,
			0.36
		);
		grille(0.334, -0.654, 0.118, 0.102, 0.138);
		battery(0, 0.566, 0);
		station(0, -0.548, 0.152);
		station(0.334, -0.458, 0.133);
		return finish(
			e,
			[
				[0.335, -0.81, 0, 0.088],
				[0, -0.794, 0, 0.093]
			],
			[
				[0.335, 0.99, 0, 0.031],
				[0.475, 0.69, 0, 0.021, true]
			],
			[0.472, 0.811, 0]
		);
	},
	true
);

export const pearl = design(
	'nacre',
	'Nacre',
	4,
	'A patrol ship built around a row of independent sensor balls. It can track a contact astern while closing on another.',
	'Drums',
	({ parts, shell, panel, battery, station, finish }, e) => {
		const h = shell(
			[
				[0.99, 0.069, 0.091, 0.112],
				[0.899, 0.103, 0.099, 0.128],
				[0.565, 0.14, 0.105],
				[0.219, 0.164, 0.139],
				[0, 0.211, 0.178],
				[-0.341, 0.289, 0.191],
				[-0.648, 0.272, 0.167],
				[-0.844, 0.196, 0.106]
			],
			0,
			0,
			0.81
		);
		parts.push(...flightDeck(h, 0.23, 139), ...h.windows(12, [0.26, 0.74], [28, 34], MIRROR));
		shell(
			[
				[-0.033, 0.05, 0.069],
				[-0.251, 0.123, 0.127],
				[-0.588, 0.131, 0.116],
				[-0.84, 0.108, 0.09]
			],
			0.249,
			0.018,
			0.92
		);
		panel(
			'hull',
			[
				[0.078, 0.83],
				[0.22, 0.363],
				[0.196, 0.042],
				[0.09, 0.042]
			],
			-0.067,
			-0.021
		);
		panel(
			'plating',
			[
				[0.147, 0.14],
				[0.347, -0.184],
				[0.339, -0.475],
				[0.113, -0.412]
			],
			-0.142,
			-0.077
		);
		for (const [x, y, z, r] of [
			[0, 0.551, 0.121, 0.071],
			[0.25, -0.58, 0.135, 0.054],
			[0.348, -0.31, 0.059, 0.051],
			[0, -0.156, 0.181, 0.049]
		]) {
			const ball = form(
				[1, 0.85, 0.5, 0, -0.5, -0.85, -1].map((t) => {
					const a = r * 0.8 * Math.sqrt(1.01 - t * t);
					return [y + r * 0.8 * t, a, z + a, z, z - a, 1];
				}),
				x
			);
			parts.push(
				...ball.body('trim'),
				ball.hoop('nozzles', [y - r * 0.2, y + r * 0.2], 0.003),
				...[-0.46, 0.34].map((at) =>
					ball.hoop('plating', [y + r * at, y + r * (at + 0.12)], 0.004)
				),
				ball.patch('glass', [y - r * 0.12, y + r * 0.12], [44, 114], 0.006)
			);
		}
		battery(0.064, 0.95, -0.036);
		battery(0.172, 0.485, -0.042);
		station(0, 0.355, 0.146);
		station(0.19, -0.192, 0.168);
		return finish(
			e,
			[
				[0.249, -0.834, 0, 0.081],
				[0, -0.838, 0, 0.084]
			],
			[[0.107, 0.739, -0.033, 0.02]],
			[0.374, -0.462, 0.018]
		);
	}
);

export const albatross = design(
	'petrel',
	'Petrel',
	4,
	'A field transport with a small flight deck, two rows of cabins, twin dorsal intakes and a broad stabilizer. The wings carry stores clear of the loading ramp.',
	'Slots',
	({ parts, shell, box, panel, grille, battery, station, finish }, e) => {
		const h = shell(
			[
				[0.986, 0.047, 0.04, 0.076],
				[0.89, 0.086, 0.086, 0.107],
				[0.66, 0.119, 0.104, 0.126],
				[0.29, 0.121, 0.119],
				[-0.28, 0.107, 0.098],
				[-0.76, 0.084, 0.075],
				[-0.971, 0.056, 0.052]
			],
			0,
			0,
			0.81
		);
		parts.push(
			...flightDeck(h, 0.89, 184),
			h.hoop('trim', [0.925, 0.937], 0.003),
			...h.windows(40, [-0.24, 0.8], [27, 31], MIRROR),
			...h.windows(16, [0.42, 0.8], [12, 16], MIRROR),
			// A door ahead of each wing.
			h.plate('plating', [0.818, 0.842], [6, 34], 0.006, MIRROR)
		);
		for (const [a, b, c, d, w] of [
			[0.736, 0.39, -0.259, -0.046, 0.824],
			[-0.583, -0.829, -0.974, -0.956, 0.664]
		]) {
			parts.push(
				...dressed(
					{
						front: [
							[0.046, a, 0],
							[w, b, 0]
						],
						back: [
							[0.046, c, 0],
							[w, d, 0]
						],
						thick: [0.047, 0.016]
					},
					{ marked: 0.09, seed: 651 }
				)
			);
		}
		// Fairings along the wings, with a store slung under each end.
		panel(
			'plating',
			[
				[0.3, 0.53],
				[0.68, 0.36],
				[0.7, 0.13],
				[0.3, 0.13]
			],
			0.01,
			0.036,
			0.97
		);
		panel(
			'hull',
			[
				[0.33, 0.48],
				[0.62, 0.35],
				[0.64, 0.17],
				[0.33, 0.17]
			],
			0.034,
			0.054,
			0.95
		);
		for (const [x, y] of [
			[0.38, 0.4],
			[0.6, 0.3]
		]) {
			box('plating', x, y - 0.06, -0.035, 0.016, 0.2, 0.05);
			const store = form(
				[
					[y + 0.2, 0.006, -0.063, -0.07, -0.077, 1],
					[y + 0.13, 0.03, -0.04, -0.07, -0.1, 1],
					[y - 0.2, 0.032, -0.038, -0.07, -0.102, 1],
					[y - 0.29, 0.014, -0.056, -0.07, -0.084, 1]
				],
				x
			);
			parts.push(...store.body('trim'), store.hoop('accent', [y + 0.08, y + 0.1], 0.003));
		}
		shell(
			[
				[0.556, 0.071, 0.043],
				[0.405, 0.082, 0.064],
				[-0.22, 0.083, 0.067],
				[-0.36, 0.075, 0.045]
			],
			0.194,
			0.068,
			0.19,
			'hull',
			0.81
		);
		grille(0.194, -0.179, 0.136, 0.113, 0.194);
		battery(0, 1, -0.079);
		battery(0.352, 0.64, 0);
		station(0, 0.432, 0.134);
		station(0.456, 0.265, 0.08);
		return finish(
			e,
			[[0.194, -0.36, 0.068, 0.053]],
			[
				[0.17, 0.601, 0, 0.022],
				[0.811, 0.246, 0, 0.013, true]
			],
			[0.82, 0.313, 0.014]
		);
	}
);

export const mantle = design(
	'mantle',
	'Mantle',
	5,
	'The central armor runs unbroken from the command blister to the ram. The gunners work in open wells along both sides.',
	'Drums',
	({ parts, shell, box, panel, link, grille, station, battery, finish }, e) => {
		const spine = shell(
			[
				[1, 0.01, 0.012],
				[0.975, 0.032, 0.036],
				[0.94, 0.054, 0.062],
				[0.9, 0.072, 0.081],
				[0.846, 0.088, 0.09],
				[0.216, 0.103, 0.103],
				[-0.242, 0.156, 0.137],
				[-0.532, 0.212, 0.159],
				[-0.821, 0.156, 0.099]
			],
			0,
			0,
			0.72
		);
		const deck = shell(
			[
				[0.972, 0.03, 0.016],
				[0.937, 0.078, 0.035],
				[0.718, 0.154, 0.045],
				[0.38, 0.26, 0.048],
				[-0.122, 0.289, 0.062],
				[-0.42, 0.381, 0.065],
				[-0.638, 0.379, 0.064],
				[-0.824, 0.253, 0.05]
			],
			0,
			-0.028,
			0.36
		);
		parts.push(...deck.windows(44, [-0.68, 0.36], [1, 6], MIRROR));
		// The ram: a keel blade with a bright edge under layered cheek armor, and a lookout above.
		parts.push(
			slab(
				'plating',
				[
					[1.0, -0.01],
					[0.9, -0.125],
					[0.64, -0.125],
					[0.58, -0.04]
				],
				0,
				0.034
			),
			slab(
				'trim',
				[
					[1.006, -0.008],
					[0.904, -0.13],
					[0.878, -0.13],
					[0.98, -0.008]
				],
				0,
				0.04
			),
			spine.plate('plating', [0.6, 0.93], [-34, 30], 0.008, MIRROR),
			spine.plate('hull', [0.64, 0.9], [-26, 22], 0.014, MIRROR),
			spine.plate('plating', [0.7, 0.86], [-16, 12], 0.019, MIRROR),
			spine.hoop('trim', [0.938, 0.948], 0.009),
			spine.hoop('plating', [0.56, 0.585], 0.011),
			spine.hoop('accent', [0.535, 0.55], 0.01),
			...spine.windows(16, [0.3, 0.58], [40, 46], MIRROR),
			...spine.windows(10, [0.62, 0.88], [44, 50], MIRROR),
			...deck.windows(18, [0.42, 0.88], [1, 6], MIRROR),
			...island(0.7, 0.088, [0.07, 0.09, 0.04]),
			mast([0, 0.66, 0.128], 0.07)
		);
		for (let i = 0; i < 7; i++) {
			const y = 0.63 + i * 0.045;
			box('nozzles', 0, y, -0.128, 0.05, 0.012, 0.014, 0, true);
			box('plating', 0.092 - i * 0.0035, y, 0, 0.012, 0.01, 0.1, 0.003, true);
		}
		// Bow gun ports in armored collars, and the forecastle's deck gear.
		for (const [x, y, z] of [
			[0.043, 0.983, 0.002],
			[0.126, 0.734, -0.024],
			[0.207, 0.461, -0.023]
		]) {
			box('plating', x, y - 0.075, z, 0.05, 0.11, 0.048, 0.012);
			box('trim', x, y - 0.03, z, 0.056, 0.012, 0.054);
			box('hull', x, y - 0.09, z + 0.027, 0.036, 0.07, 0.008, 0.002, true);
		}
		panel(
			'plating',
			[
				[0.085, 0.9],
				[0.15, 0.7],
				[0.24, 0.42],
				[0.11, 0.44]
			],
			0.012,
			0.024,
			0.92
		);
		panel(
			'hull',
			[
				[0.1, 0.8],
				[0.15, 0.66],
				[0.21, 0.47],
				[0.12, 0.48]
			],
			0.024,
			0.031,
			0.9
		);
		link([0.09, 0.9, 0.034], [0.25, 0.42, 0.034], 0.005, 'trim');
		for (let i = 0; i < 9; i++) {
			const y = 0.86 - i * 0.05;
			box('trim', 0.092 + i * 0.0165, y, 0.029, 0.006, 0.006, 0.012, 0, true);
			if (i % 2) box('nozzles', 0.125, y, 0.035, 0.028, 0.03, 0.01, 0.003, true);
		}
		grille(0.135, 0.56, 0.036, 0.05, 0.07);
		shell(
			[
				[-0.243, 0.076, 0.028],
				[-0.361, 0.133, 0.092],
				[-0.619, 0.142, 0.112],
				[-0.773, 0.111, 0.052]
			],
			0,
			0.112,
			0.76,
			'plating'
		);
		parts.push(...island(-0.473, 0.2, [0.13, 0.2, 0.08]));
		for (const y of [0.358, 0.169, -0.02]) {
			box('nozzles', 0.164, y, 0.031, 0.123, 0.181, 0.022, 0.009);
			grille(0.164, y, 0.047, 0.091, 0.148);
		}
		for (const y of [-0.479, -0.628]) grille(0.257, y, 0.04, 0.099, 0.118);
		battery(0.043, 0.983, 0.002);
		battery(0.126, 0.734, -0.024);
		battery(0.207, 0.461, -0.023);
		for (const [x, y] of [
			[0.146, 0.522],
			[0.222, -0.182],
			[0.324, -0.446],
			[0.224, -0.728]
		])
			station(x, y, 0.062);
		return finish(
			e,
			[
				[0.183, -0.809, -0.016, 0.089],
				[0, -0.822, 0, 0.081]
			],
			[
				[0.092, 0.843, -0.043, 0.015],
				[0.246, 0.392, -0.021, 0.015, true],
				[0.383, -0.55, -0.022, 0.016, true]
			],
			[0.381, -0.508, -0.01]
		);
	}
);

export const fork = design(
	'caliper',
	'Caliper',
	5,
	'The bow batteries sit on separate spars. Behind them, a pair of recessed service bays shelters the flight crews.',
	'Clusters',
	({ parts, shell, box, panel, grille, station, battery, finish }, e) => {
		const spar = shell(
			[
				[0.995, 0.014, 0.014],
				[0.789, 0.046, 0.029],
				[0.449, 0.093, 0.076],
				[0.113, 0.133, 0.102],
				[-0.19, 0.147, 0.097],
				[-0.488, 0.115, 0.067]
			],
			0.163,
			0,
			0.25
		);
		shell(
			[
				[0.444, 0.082, 0.07],
				[0.278, 0.145, 0.11],
				[-0.206, 0.213, 0.121],
				[-0.631, 0.178, 0.133],
				[-0.847, 0.134, 0.089]
			],
			0,
			0,
			0.32
		);
		parts.push(
			...spar.windows(26, [0.038, 0.54], [6, 11], MIRROR),
			...island(-0.421, 0.115, [0.14, 0.28, 0.11])
		);
		panel(
			'plating',
			[
				[0.139, -0.037],
				[0.38, -0.401],
				[0.323, -0.816],
				[0.094, -0.746]
			],
			-0.073,
			0.044,
			0.91
		);
		shell(
			[
				[-0.331, 0.07, 0.056],
				[-0.439, 0.12, 0.112],
				[-0.621, 0.13, 0.119],
				[-0.827, 0.104, 0.084]
			],
			0.252,
			0.014,
			0.28,
			'hull',
			0.69
		);
		box('plating', 0.282, 0.027, -0.004, 0.113, 0.302, 0.127, 0.023);
		box('nozzles', 0.342, 0.019, 0, 0.018, 0.214, 0.093, 0.008);
		for (let i = -2; i <= 2; i++) {
			box('trim', 0.353, 0.019 + i * 0.043, 0, 0.011, 0.007, 0.092);
			box('windows', 0.353, 0.038 + i * 0.043, 0.034, 0.008, 0.026, 0.006);
		}
		grille(0.249, -0.579, 0.135, 0.11, 0.154);
		for (let i = 0; i < 7; i++)
			box(
				'plating',
				0.168,
				0.4 - i * 0.078,
				spar.on(0.4 - i * 0.078, 90)[2],
				0.04,
				0.036,
				0.021,
				0.005
			);
		battery(0.163, 1, 0, 0.012);
		battery(0.201, 0.752, 0, 0.011);
		station(0.163, 0.782, 0.046, 0.022);
		station(0.279, 0.133, 0.088);
		station(0.273, -0.719, 0.133);
		return finish(
			e,
			[[0.252, -0.807, 0, 0.094]],
			[
				[0.214, 0.676, -0.009, 0.014],
				[0.373, -0.61, 0, 0.015, true]
			],
			[0.379, -0.601, 0]
		);
	},
	true
);

export const pilot = design(
	'puffin',
	'Puffin',
	3,
	'A harbor pilot boat with a glass observation deck and a rack of tools under the belly. It often leaves port with more mechanics than crew.',
	'Drums',
	({ parts, shell, box, link, battery, station, finish }, e) => {
		const h = shell(
			[
				[0.986, 0.071, 0.067, 0.094],
				[0.919, 0.152, 0.123, 0.158],
				[0.775, 0.22, 0.182, 0.206],
				[0.502, 0.249, 0.212, 0.217],
				[0.158, 0.234, 0.207, 0.183],
				[-0.218, 0.192, 0.177, 0.148],
				[-0.532, 0.142, 0.119, 0.098],
				[-0.848, 0.083, 0.079, 0.066]
			],
			0,
			0,
			0.96
		);
		parts.push(
			...flightDeck(h, 0.83, 87),
			// The observation deck, a gallery of framed panes around the bow.
			h.patch('nozzles', [0.5, 0.735], [19, 49], 0.006, MIRROR),
			...[0, 1, 2, 3, 4, 5].flatMap((i) =>
				[21, 35.5].map((angle) =>
					h.plate('glass', [0.507 + i * 0.038, 0.539 + i * 0.038], [angle, angle + 12], 0.009, {
						...MIRROR,
						gloss: 0.45
					})
				)
			),
			h.hoop('crates', [0.241, 0.266], 0.012),
			...[14, 28].flatMap((angle) => h.windows(12, [-0.432, 0.2], [angle, angle + 6], MIRROR)),
			...island(-0.09, 0.16, [0.21, 0.26, 0.12]),
			mast([0, -0.168, 0.261], 0.207),
			mast([0.09, -0.01, 0.259], 0.117),
			...tailFin(0.344, {
				rear: -0.91,
				front: -0.51,
				z: 0.064,
				sweep: 0.084,
				thick: 0.022,
				seed: 331
			}),
			slab(
				'hull',
				[
					[-0.595, -0.039],
					[-0.814, -0.032],
					[-0.991, -0.211],
					[-0.884, -0.201]
				],
				0.048,
				0.027,
				{ lean: -0.85, ...MIRROR }
			)
		);
		shell(
			[
				[-0.356, 0.062, 0.063],
				[-0.478, 0.092, 0.09],
				[-0.776, 0.081, 0.076]
			],
			0.132,
			0,
			0.83,
			'hull',
			0.71
		);
		box('plating', 0, 0.173, -0.187, 0.315, 0.796, 0.14, 0.043);
		for (let i = 0; i < 8; i++) {
			const y = 0.469 - i * 0.09;
			box(i % 3 ? 'nozzles' : 'crates', 0.113, y, -0.243, 0.102, 0.072, 0.082, 0.014);
			link([0.176, y, -0.214], [0.18, y - 0.09, -0.16], 0.012, 'trim');
		}
		link([0.151, 0.62, -0.176], [0.151, -0.329, -0.156], 0.017);
		link([0.163, 0.288, -0.033], [0.382, 0.189, -0.05], 0.047, 'hull');
		battery(0.053, 0.998, -0.038);
		station(0.187, 0.271, 0.161, 0.041);
		return finish(
			e,
			[
				[0.132, -0.776, 0, 0.064],
				[0, -0.842, 0, 0.061]
			],
			[[0.179, 0.772, -0.082, 0.026]],
			[0.377, 0.19, -0.046]
		);
	}
);
