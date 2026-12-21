import { yard } from './sund';
import { type ShipDesign, MIRROR, slab, block, mast, engineType } from './shipParts';
import { type Point, type Paint, solid, between, beam, fineBoth } from './solidParts';

type Section = [y: number, halfWidth: number, height: number, center?: number];
type Color = [number, number, number];

// Each station is an eight-sided pressure frame. Keep the chines straight
// between frames, including the individual plates and the two service ducts.
export function frameKit(length: number) {
	const kit = yard();
	const { parts, box } = kit;
	function hull(rows: Section[], x = 0, paint: Paint = 'hull', density = 19) {
		const rings = rows.map(([y, w, h, z = 0]): Point[] => [
			[x - w * 0.64, y, z + h],
			[x + w * 0.64, y, z + h],
			[x + w, y, z + 0.38 * h],
			[x + w, y, z - 0.49 * h],
			[x + w * 0.71, y, z - h],
			[x - w * 0.71, y, z - h],
			[x - w, y, z - 0.49 * h],
			[x - w, y, z + 0.38 * h]
		]);
		for (let i = 1; i < rings.length; i++) {
			const fore = rings[i - 1],
				aft = rings[i];
			parts.push(solid(paint, aft, fore, { mirror: !!x }));
			const count = Math.ceil((fore[0][1] - aft[0][1]) * density);
			for (let j = 0; j < count; j++) {
				// Local coordinates run aft along a frame and clockwise around it.
				function tile(
					face: number,
					c: Paint,
					a: number,
					b: number,
					l: number,
					r: number,
					lift: number
				) {
					const next = (face + 1) % 8;
					function spot(t: number, u: number, offset: number): Point {
						const v = (j + t) / count;
						const p = between(
							between(fore[face], aft[face], v),
							between(fore[next], aft[next], v),
							u
						);
						const slope = (face * Math.PI) / 4;
						return [p[0] + offset * Math.sin(slope), p[1], p[2] + offset * Math.cos(slope)];
					}
					const corners = (z: number) => [
						spot(a, l, z),
						spot(a, r, z),
						spot(b, r, z),
						spot(b, l, z)
					];
					parts.push(solid(c, corners(-0.001), corners(lift), fineBoth));
				}
				const mark = (i * 11 + j * 7) % 13;
				tile(0, paint, 0.035, 0.969, x ? 0.025 : 0.505, 0.96, 0.002);
				tile(1, mark === 4 ? 'trim' : paint, 0.024, 0.948, 0.045, 0.94, 0.0025);
				tile(2, 'plating', 0.005, 0.998, 0.06, 0.88, 0.002);
				tile(3, paint, 0.03, 0.965, 0.05, 0.89, 0.003);
				tile(4, 'plating', 0.045, 0.955, 0.052, x ? 0.96 : 0.497, 0.002);
				if (density < 10) continue;
				// A segmented cable tray on the inboard wall of each long spar.
				if (x) {
					tile(6, 'nozzles', 0.02, 0.98, 0.14, 0.86, 0.002);
					for (let k = 0; k < 4; k++)
						tile(
							6,
							k === 1 ? 'crates' : 'trim',
							0.02,
							0.98,
							0.21 + k * 0.15,
							0.25 + k * 0.15,
							0.003
						);
					tile(6, paint, 0.11, 0.19, 0.13, 0.87, 0.004);
					tile(0, 'plating', 0.084, 0.95, 0.42, 0.52, 0.003);
					continue;
				}
				if (density >= 19) {
					// Offset fasteners and inspection lids on the keel plates.
					for (const a of [0.12, 0.83]) {
						tile(4, 'trim', a, a + 0.063, 0.123, 0.163, 0.003);
						tile(4, 'trim', a, a + 0.063, 0.403, 0.443, 0.003);
					}
					tile(4, paint, 0.22, 0.779, 0.176, 0.392, 0.003);
					tile(4, 'nozzles', 0.31, 0.682, 0.203, 0.237, 0.004);
				}
				tile(2, 'nozzles', 0.03, 0.965, 0.17, 0.78, 0.0035);
				for (const u of [0.26, 0.59])
					tile(2, mark === 2 ? 'crates' : 'trim', 0.01, 0.99, u, u + 0.074, 0.005);
				tile(2, paint, 0.23, 0.33, 0.1, 0.85, 0.007);
				tile(0, 'plating', 0.08, 0.945, 0.926, 0.953, 0.003);
				tile(3, 'nozzles', 0.17, 0.845, 0.33, 0.45, 0.004);
				if (mark < 5) {
					tile(1, 'plating', 0.13, 0.81, 0.19, 0.78, 0.004);
					for (let k = 0; k < 5; k++)
						tile(1, 'nozzles', 0.17 + 0.124 * k, 0.22 + 0.124 * k, 0.24, 0.72, 0.005);
				} else {
					tile(0, 'trim', 0.18, 0.31, 0.65, 0.79, 0.003);
					tile(1, 'plating', 0.74, 0.84, 0.12, 0.29, 0.004);
				}
			}
		}
	}
	// Five units across the flight deck. The glass is a narrow slit
	// under an overhanging brow with an opaque pressure roof.
	function bridge(y: number, z: number) {
		const u = 2 / length;
		box('plating', 0, y, z + 0.65 * u, 5 * u, 6 * u, 2.2 * u, 0.35 * u);
		box('nozzles', 0, y + 0.32 * u, z + 1.88 * u, 4.45 * u, 5.64 * u, 0.52 * u);
		box('trim', 0, y + 0.21 * u, z + 2.32 * u, 4.86 * u, 6.1 * u, 0.41 * u, 0.09 * u);
		for (const x of [0.48, 1.49])
			parts.push(
				block('glass', [x * u, y + 3.16 * u, z + 1.91 * u], [0.89 * u, 0.1 * u, 0.35 * u], {
					...MIRROR,
					gloss: 1
				})
			);
		for (let i = 0; i < 4; i++)
			box('glass', 2.24 * u, y + (2.4 - i) * u, z + 1.9 * u, 0.07 * u, 0.83 * u, 0.34 * u, 0, true);
	}
	// A straight tapered wing with a laminated leading edge, scribed access
	// covers, flap hinge and tip stripe. All details follow its dihedral.
	function foil(root: Point, tip: Point, chord: number, end: number, h: number, c: Paint = 'hull') {
		const at = (t: number, v: number, z: number): Point => {
			const [x, y, b] = between(root, tip, t);
			return [x, y - v * (chord + (end - chord) * t), b + z * (1 - 0.55 * t)];
		};
		function sheet(
			color: Paint,
			a: number,
			b: number,
			l: number,
			r: number,
			low: number,
			high: number,
			closeUp = false
		) {
			const loop = (z: number) => [at(a, l, z), at(b, l, z), at(b, r, z), at(a, r, z)];
			parts.push(solid(color, loop(low), loop(high), { ...MIRROR, closeUp }));
		}
		sheet(c, 0, 1, 0, 1, -h, h);
		sheet('plating', 0, 1, 0.002, 0.085, -h * 1.07, h * 1.07);
		sheet('crates', 0.866, 0.926, 0.089, 0.99, h, h + 0.003);
		sheet('plating', 0.09, 0.834, 0.799, 0.98, h, h + 0.002);
		for (let i = 0; i < 12; i++) {
			const t = 0.04 + i * 0.067;
			sheet(c, t, t + 0.065, 0.098, 0.783, h, h + 0.002, true);
			sheet('trim', t + 0.009, t + 0.02, 0.18, 0.29, h + 0.002, h + 0.003, true);
			sheet('nozzles', t + 0.013, t + 0.057, 0.845, 0.89, h + 0.002, h + 0.004, true);
		}
	}
	function pod(x: number, y: number, z: number, w: number, l: number, color: Paint = 'hull') {
		hull(
			[
				[y + l, w * 0.64, w * 0.67, z],
				[y + l * 0.82, w, w, z],
				[y + l * 0.19, w, w, z],
				[y, w * 0.88, w * 0.89, z]
			],
			x,
			color,
			6
		);
		parts.push(
			block('nozzles', [x, y + l, z], [w * 1.09, 0.014, w * 0.75], {
				mirror: !!x,
				bevel: 0.005,
				surface: 'radiator'
			})
		);
		kit.grille(x, y + l * 0.45, z + w, w * 0.84, l * 0.35);
	}
	return { ...kit, hull, bridge, foil, pod };
}
type Frame = ReturnType<typeof frameKit>;
function homage(
	id: ShipDesign['id'],
	name: string,
	length: number,
	maker: ShipDesign['maker'],
	tier: number,
	description: string,
	hull: Color,
	crates: Color,
	build: (k: Frame, e: number) => ReturnType<Frame['finish']>
): ShipDesign {
	return {
		id,
		name,
		maker,
		tier,
		description,
		special: true,
		model: {
			colors: {
				hull,
				crates,
				otherCrates: [0.021, 0.112, 0.39],
				plating: [0.102, 0.116, 0.139],
				trim: [0.74, 0.749, 0.71],
				glass: [0.012, 0.037, 0.056],
				nozzles: [0.023, 0.027, 0.032],
				windows: [0.57, 0.81, 1]
			},
			details: { engine: engineType('Bells') },
			build: ({ engine }) => build(frameKit(length), engine)
		}
	};
}

export const double_lift = homage(
	'double-lift',
	'Double Lift',
	464,
	'vey',
	5,
	'The two wing crews keep separate logs. On a good crossing they agree to within a minute.',
	[0.094, 0.23, 0.42],
	[0.71, 0.078, 0.027],
	({ hull, bridge, foil, pod, parts, box, battery, station, finish }, e) => {
		hull(
			[
				[0.992, 0.046, 0.038],
				[0.878, 0.1, 0.07],
				[0.689, 0.1, 0.07],
				[0.604, 0.082, 0.05]
			],
			0,
			'trim'
		);
		hull([
			[0.615, 0.083, 0.05],
			[0.568, 0.102, 0.063],
			[-0.526, 0.102, 0.063],
			[-0.856, 0.128, 0.075]
		]);
		bridge(0.8, 0.07);
		box('crates', 0, 0.633, 0, 0.172, 0.027, 0.112, 0.012);
		for (const [y, w, z] of [
			[0.522, 0.589, -0.036],
			[-0.379, 0.756, 0.035]
		]) {
			foil([0.059, y, z], [w, y - 0.128, z + 0.019], 0.258, 0.107, 0.019, 'trim');
			for (const x of [0.215, 0.339]) pod(x, y - 0.288, z - 0.039, 0.049, 0.298);
			parts.push(
				slab(
					'hull',
					[
						[y - 0.128, z],
						[y - 0.19, z + 0.082],
						[y - 0.239, z + 0.082],
						[y - 0.223, z]
					],
					w - 0.012,
					0.014,
					MIRROR
				)
			);
			station(0.141, y - 0.107, z + 0.044, 0.021);
		}
		parts.push(
			slab(
				'hull',
				[
					[-0.456, 0.05],
					[-0.778, 0.225],
					[-0.874, 0.225],
					[-0.82, 0.049]
				],
				0,
				0.029
			),
			slab(
				'crates',
				[
					[-0.74, 0.206],
					[-0.781, 0.227],
					[-0.875, 0.227],
					[-0.87, 0.206]
				],
				0,
				0.031
			)
		);
		battery(0.035, 0.999, 0, 0.009);
		battery(0.084, 0.856, -0.006, 0.009);
		station(0, 0.72, 0.08, 0.018);
		station(0, -0.195, 0.079, 0.018);
		return finish(
			e,
			[
				[0.066, -0.849, 0, 0.06],
				[0.215, -0.664, -0.004, 0.031],
				[0.339, -0.664, -0.004, 0.031],
				[0.215, 0.237, -0.075, 0.031],
				[0.339, 0.237, -0.075, 0.031]
			],
			[
				[0.081, 0.858, -0.033, 0.012],
				[0.102, 0.221, 0, 0.009, true],
				[0.122, -0.81, 0, 0.012, true]
			],
			[0.751, -0.553, 0.059]
		);
	}
);

export const crossjack = homage(
	'crossjack',
	'Crossjack',
	268,
	'corran',
	4,
	'Two pairs of folding vanes let this patrol ship squeeze into a tender berth.',
	[0.635, 0.572, 0.451],
	[0.69, 0.057, 0.018],
	({ hull, bridge, foil, parts, box, pod, station, battery, finish }, e) => {
		hull([
			[0.99, 0.065, 0.04],
			[0.835, 0.121, 0.089],
			[0.665, 0.113, 0.089],
			[0.526, 0.063, 0.063],
			[0.023, 0.069, 0.064],
			[-0.166, 0.188, 0.145],
			[-0.711, 0.19, 0.145],
			[-0.84, 0.171, 0.113]
		]);
		bridge(0.777, 0.089);
		box('crates', 0, 0.574, 0, 0.169, 0.048, 0.148, 0.014);
		for (const z of [-1, 1]) {
			foil([0.12, -0.141, z * 0.056], [0.536, -0.46, z * 0.307], 0.475, 0.139, 0.024);
			pod(0.451, -0.718, 0.254 * z, 0.057, 0.351, 'plating');
			box('crates', 0.189, -0.302, z * 0.071, 0.064, 0.215, 0.076, 0.011);
		}
		for (let i = 0; i < 3; i++)
			box(i === 1 ? 'crates' : 'trim', 0.187, -0.26 - i * 0.171, 0, 0.095, 0.151, 0.124, 0.014);
		parts.push(
			mast([0, -0.507, 0.145], 0.114),
			slab(
				'plating',
				[
					[-0.426, 0.119],
					[-0.653, 0.249],
					[-0.728, 0.244],
					[-0.699, 0.113]
				],
				0.099,
				0.023,
				{ ...MIRROR, lean: 0.36, foot: 0.117 }
			)
		);
		battery(0.048, 0.998, 0);
		battery(0.102, 0.821, 0);
		station(0.098, -0.237, 0.162);
		station(0.079, -0.416, 0.162);
		station(0, 0.11, 0.077);
		station(0, 0.698, 0.103, 0.021);
		return finish(
			e,
			[
				[0.089, -0.833, 0, 0.075],
				[0.451, -0.71, 0.254, 0.042],
				[0.451, -0.71, -0.254, 0.042]
			],
			[
				[0.103, 0.831, -0.041, 0.015],
				[0.226, -0.255, 0, 0.011, true]
			],
			[0.532, -0.519, 0.302]
		);
	}
);

export const turnstone = homage(
	'turnstone',
	'Turnstone',
	234,
	'hallam',
	4,
	'The drives pivot on bearings salvaged from an ore mill. Every port stocks the seals.',
	[0.234, 0.298, 0.243],
	[0.628, 0.224, 0.045],
	({ hull, bridge, parts, box, pod, link, station, battery, finish }, e) => {
		hull([
			[0.994, 0.044, 0.046, -0.056],
			[0.769, 0.092, 0.074, -0.021],
			[0.409, 0.11, 0.092],
			[0.081, 0.155, 0.102],
			[-0.234, 0.209, 0.169],
			[-0.539, 0.196, 0.169],
			[-0.804, 0.116, 0.087]
		]);
		bridge(0.655, 0.069);
		for (const y of [-0.15, -0.357]) {
			link([0.146, y, 0], [0.419, y - 0.137, 0.048], 0.038, 'hull');
			link([0.16, y, -0.045], [0.406, y - 0.15, 0.016], 0.019, 'trim');
		}
		box('plating', 0.286, -0.317, 0, 0.181, 0.113, 0.097, 0.02);
		for (const [r, z, c] of [
			[0.084, 0.061, 'nozzles'],
			[0.069, 0.069, 'trim'],
			[0.049, 0.077, 'plating'],
			[0.017, 0.087, 'crates']
		] as const) {
			parts.push({
				color: c,
				mirror: true,
				low: Array.from(
					{ length: 16 },
					(_, i): Point => [
						0.286 + r * Math.cos((i * Math.PI) / 8),
						-0.317 + r * Math.sin((i * Math.PI) / 8),
						z - 0.015
					]
				),
				high: Array.from(
					{ length: 16 },
					(_, i): Point => [
						0.286 + r * Math.cos((i * Math.PI) / 8),
						-0.317 + r * Math.sin((i * Math.PI) / 8),
						z
					]
				)
			});
		}
		pod(0.418, -0.794, 0.043, 0.117, 0.647);
		box('crates', 0.419, -0.671, 0.043, 0.238, 0.035, 0.241, 0.021);
		for (let i = 0; i < 12; i++) {
			const y = -0.285 - i * 0.029;
			box('plating', 0.535, y, 0.038, 0.006, 0.023, 0.075, 0, true);
			box('trim', 0.539, y, 0.044, 0.004, 0.006, 0.048, 0, true);
		}
		for (let i = 0; i < 6; i++)
			box('plating', 0.151, 0.016 - i * 0.095, -0.11, 0.089, 0.081, 0.124, 0.014);
		battery(0.029, 1, -0.052, 0.012);
		station(0.41, -0.391, 0.179);
		station(0.116, -0.304, 0.182);
		return finish(
			e,
			[
				[0.418, -0.792, 0.093, 0.053],
				[0.464, -0.792, -0.001, 0.044],
				[0.371, -0.792, -0.001, 0.044],
				[0, -0.799, 0, 0.083]
			],
			[
				[0.081, 0.735, -0.041, 0.018],
				[0.533, -0.397, 0.041, 0.015, true]
			],
			[0.532, -0.55, 0.056]
		);
	}
);

export const brass_tacks = homage(
	'brass-tacks',
	'Brass Tacks',
	193,
	'hallam',
	3,
	'An armored dispatch freighter. Its shallow roof conceals a hold wide enough for a locomotive.',
	[0.429, 0.24, 0.078],
	[0.786, 0.358, 0.046],
	({ hull, bridge, parts, panel, box, pod, grille, station, battery, finish }, e) => {
		hull(
			[
				[0.994, 0.151, 0.041],
				[0.722, 0.228, 0.073],
				[0.132, 0.368, 0.149],
				[-0.23, 0.396, 0.149],
				[-0.663, 0.327, 0.093],
				[-0.803, 0.211, 0.062]
			],
			0,
			'hull',
			22
		);
		bridge(0.574, 0.092);
		// Recessed diagonal service runs on the two broad forward facets.
		for (let i = 0; i < 13; i++) {
			const y = 0.519 - i * 0.029;
			const z = 0.073 + ((0.722 - y) * 0.076) / 0.59;
			const x = 0.114 + i * 0.005;
			box('plating', x, y, z + 0.003, 0.048, 0.024, 0.008, 0, true);
			box(i % 4 ? 'hull' : 'crates', x, y, z + 0.008, 0.034, 0.017, 0.004, 0, true);
			for (const dx of [-0.019, 0.019])
				box('trim', x + dx, y, z + 0.008, 0.003, 0.014, 0.003, 0, true);
		}
		panel(
			'plating',
			[
				[0.095, 0.869],
				[0.203, 0.702],
				[0.426, -0.012],
				[0.403, -0.448],
				[0.186, -0.723],
				[0.082, -0.432]
			],
			-0.054,
			0.017
		);
		panel(
			'crates',
			[
				[0.209, 0.584],
				[0.379, 0.036],
				[0.4, -0.36],
				[0.315, -0.417]
			],
			0.017,
			0.042,
			0.928
		);
		pod(0.231, -0.853, -0.019, 0.104, 0.538, 'plating');
		box('plating', 0, -0.084, 0.166, 0.232, 0.32, 0.061, 0.021);
		box('hull', 0, -0.113, 0.202, 0.183, 0.214, 0.041, 0.012);
		grille(0.114, -0.401, 0.132, 0.09, 0.189);
		parts.push(mast([0.058, -0.17, 0.215], 0.083, MIRROR));
		battery(0, 1, -0.013);
		station(0, -0.082, 0.237, 0.057);
		station(0.214, -0.197, 0.162, 0.033);
		return finish(
			e,
			[[0.231, -0.848, -0.019, 0.072]],
			[
				[0.107, 0.98, 0, 0.016],
				[0.419, -0.129, -0.011, 0.014, true]
			],
			[0.412, -0.225, 0]
		);
	}
);

export const snowline = homage(
	'snowline',
	'Snowline',
	215,
	'vey',
	4,
	'A fast packet with a cold hold for seed stock. The wing roots double as radiators.',
	[0.771, 0.78, 0.739],
	[0.709, 0.034, 0.016],
	({ hull, bridge, foil, pod, parts, box, grille, battery, station, finish }, e) => {
		hull(
			[
				[0.995, 0.018, 0.016],
				[0.783, 0.094, 0.064],
				[0.663, 0.122, 0.082]
			],
			0,
			'otherCrates'
		);
		hull([
			[0.664, 0.122, 0.082],
			[0.489, 0.142, 0.106],
			[0.192, 0.142, 0.106],
			[-0.277, 0.188, 0.147],
			[-0.59, 0.191, 0.147],
			[-0.838, 0.152, 0.113]
		]);
		bridge(0.452, 0.106);
		foil([0.118, 0.203, -0.03], [0.82, -0.48, 0.036], 0.819, 0.156, 0.032);
		foil([0.093, 0.548, -0.014], [0.297, 0.374, -0.019], 0.145, 0.057, 0.013);
		box('crates', 0, -0.558, 0, 0.392, 0.062, 0.306, 0.037);
		for (const x of [0.237, 0.387]) {
			pod(x, -0.709, 0, 0.061, 0.342);
			parts.push(
				slab(
					'hull',
					[
						[-0.284, 0.024],
						[-0.603, 0.226],
						[-0.691, 0.222],
						[-0.613, 0.019]
					],
					x,
					0.019,
					{ ...MIRROR, lean: 0.46, foot: 0.02 }
				)
			);
		}
		grille(0.074, -0.376, 0.149, 0.066, 0.162);
		battery(0.075, 0.829, 0, 0.012);
		station(0.093, -0.231, 0.157, 0.022);
		station(0.236, -0.241, 0.026, 0.022);
		return finish(
			e,
			[
				[0.084, -0.83, 0, 0.081],
				[0.237, -0.707, 0, 0.044],
				[0.387, -0.707, 0, 0.044]
			],
			[
				[0.115, 0.639, -0.027, 0.014],
				[0.189, -0.318, 0, 0.012, true]
			],
			[0.815, -0.557, 0.041]
		);
	}
);

export const lockbox = homage(
	'lockbox',
	'Lockbox',
	184,
	'sund',
	4,
	'A customs cutter with a double shell. The boarding party rides between the two layers.',
	[0.634, 0.67, 0.679],
	[0.705, 0.055, 0.027],
	({ hull, bridge, panel, box, link, pod, grille, station, battery, finish }, e) => {
		hull(
			[
				[0.971, 0.112, 0.068],
				[0.744, 0.186, 0.109],
				[0.516, 0.186, 0.109],
				[0.298, 0.417, 0.183],
				[-0.294, 0.485, 0.196],
				[-0.588, 0.352, 0.147],
				[-0.807, 0.207, 0.104]
			],
			0,
			'plating',
			22
		);
		bridge(0.683, 0.109);
		for (const [i, y] of [0.555, 0.169, -0.231].entries()) {
			const w = [0.436, 0.538, 0.466][i],
				z = [0.196, 0.211, 0.173][i];
			panel(
				'hull',
				[
					[0.087, y],
					[w - 0.148, y],
					[w, y - 0.186],
					[w - 0.02, y - 0.382],
					[0.094, y - 0.431]
				],
				z - 0.179,
				z,
				0.833
			);
			panel(
				'crates',
				[
					[w - 0.167, y - 0.131],
					[w - 0.131, y - 0.142],
					[w - 0.068, y - 0.265],
					[w - 0.107, y - 0.261]
				],
				z,
				z + 0.004
			);
			grille(w - 0.207, y - 0.238, z + 0.004, 0.079, 0.17);
			for (let j = 0; j < 10; j++) {
				const x = 0.131 + j * 0.014;
				box('plating', x, y - 0.066, z + 0.002, 0.011, 0.036, 0.004, 0, true);
				box('trim', x, y - 0.058, z + 0.005, 0.007, 0.011, 0.003, 0, true);
			}
		}
		box('hull', 0, -0.093, 0.192, 0.204, 0.691, 0.061, 0.019);
		for (let i = 0; i < 7; i++)
			box('plating', 0, 0.139 - i * 0.067, 0.223, 0.141, 0.017, 0.009, 0, true);
		pod(0.278, -0.819, -0.038, 0.127, 0.501);
		link([0.329, 0.147, -0.08], [0.489, 0.469, -0.106], 0.046, 'hull');
		link([0.489, 0.469, -0.106], [0.309, 0.721, -0.073], 0.031);
		battery(0.084, 0.993, 0);
		battery(0.318, 0.743, -0.073);
		station(0.157, 0.369, 0.209);
		station(0.173, -0.042, 0.224);
		station(0.169, -0.511, 0.186);
		return finish(
			e,
			[
				[0.278, -0.81, -0.038, 0.084],
				[0, -0.794, 0, 0.09]
			],
			[
				[0.15, 0.748, -0.04, 0.019],
				[0.502, -0.105, 0.047, 0.015, true]
			],
			[0.508, -0.126, 0.068]
		);
	}
);

export const offcut = homage(
	'offcut',
	'Offcut',
	158,
	'hallam',
	3,
	'A debris tug paid by recovered mass. Its crew keeps a ledger of every bolt they bring home.',
	[0.53, 0.503, 0.423],
	[0.721, 0.234, 0.029],
	({ hull, bridge, parts, box, link, grille, station, battery, finish }, e) => {
		hull(
			[
				[0.735, 0.131, 0.089],
				[0.625, 0.174, 0.13],
				[0.351, 0.172, 0.13],
				[0.193, 0.128, 0.109],
				[-0.192, 0.171, 0.149],
				[-0.688, 0.169, 0.149],
				[-0.827, 0.145, 0.113]
			],
			0,
			'hull',
			23
		);
		bridge(0.578, 0.13);
		box('nozzles', 0.198, -0.202, 0, 0.117, 0.934, 0.193);
		for (let i = 0; i < 5; i++) {
			const y = 0.163 - i * 0.182;
			box(i === 2 ? 'crates' : i % 2 ? 'trim' : 'hull', 0.221, y, 0, 0.147, 0.173, 0.231, 0.017);
			grille(0.222, y, 0.118, 0.094, 0.114);
			link([0.289, y + 0.077, -0.109], [0.297, y - 0.077, 0.109], 0.01);
			for (const z of [-0.071, 0.071]) {
				box('plating', 0.296, y, z, 0.006, 0.121, 0.036, 0, true);
				for (let j = -3; j <= 3; j++)
					box('trim', 0.301, y + j * 0.015, z, 0.005, 0.006, 0.03, 0, true);
			}
		}
		for (const [a, b] of [
			[
				[0.199, 0.17, 0],
				[0.386, 0.466, 0.054]
			],
			[
				[0.386, 0.466, 0.054],
				[0.276, 0.841, 0.019]
			],
			[
				[0.276, 0.841, 0.019],
				[0.188, 0.966, -0.033]
			]
		] as [Point, Point][]) {
			link(a, b, 0.032, 'crates');
			for (let i = 1; i < 7; i++) {
				const [x, y, z] = between(a, b, i / 7);
				box('plating', x, y, z, 0.052, 0.012, 0.056, 0, true);
				box('trim', x, y, z + 0.03, 0.032, 0.009, 0.005, 0, true);
			}
			parts.push(
				beam('trim', [a[0], a[1], a[2] + 0.028], [b[0], b[1], b[2] + 0.028], 0.009, 0.009, MIRROR)
			);
			box('plating', ...a, 0.082, 0.071, 0.087, 0.011);
		}
		box('nozzles', 0.189, 0.947, -0.029, 0.039, 0.092, 0.065, 0.007);
		box('trim', 0.16, 0.982, -0.03, 0.055, 0.018, 0.065);
		parts.push(mast([0.103, -0.566, 0.135], 0.193, MIRROR));
		box('plating', 0.102, -0.566, 0.277, 0.113, 0.032, 0.041);
		battery(0, 0.762, -0.041);
		station(0.082, -0.254, 0.164);
		return finish(
			e,
			[[0.087, -0.821, 0, 0.078]],
			[
				[0.102, 0.729, -0.027, 0.019],
				[0.297, -0.387, 0, 0.016, true]
			],
			[0.294, -0.563, 0.05]
		);
	}
);

export const quill = homage(
	'quill',
	'Quill',
	936,
	'corran',
	6,
	'A fleet relay ship. The long aerials fold back for transit and spread out to listen.',
	[0.463, 0.516, 0.557],
	[0.66, 0.065, 0.019],
	({ hull, bridge, box, parts, link, grille, station, battery, finish }, e) => {
		hull(
			[
				[0.424, 0.036, 0.024],
				[0.188, 0.078, 0.057],
				[-0.309, 0.106, 0.081],
				[-0.621, 0.156, 0.112],
				[-0.848, 0.121, 0.076]
			],
			0,
			'plating',
			21
		);
		hull(
			[
				[0.993, 0.009, 0.007],
				[0.741, 0.044, 0.038],
				[0.273, 0.059, 0.052],
				[-0.224, 0.073, 0.071],
				[-0.601, 0.084, 0.082],
				[-0.841, 0.064, 0.061]
			],
			0.094,
			'hull',
			14
		);
		bridge(-0.531, 0.104);
		for (let i = 0; i < 4; i++) {
			const y = -0.231 - i * 0.112;
			const end: Point = [0.29 + i * 0.062, -0.997, 0.168 - i * 0.105];
			parts.push(
				beam('hull', [0.118, y, 0], end, 0.043, 0.004, MIRROR),
				beam('trim', [0.129, y - 0.097, 0], end, 0.021, 0.003, MIRROR)
			);
			link([0.146, y - 0.032, 0], [0.184, y - 0.146, 0.018], 0.015, 'crates');
			for (let j = 1; j < 12; j++) {
				const t = j / 13;
				const [x, Y, z] = between([0.118, y, 0], end, t);
				box(
					j % 4 ? 'plating' : 'crates',
					x,
					Y,
					z,
					0.041 * (1 - t),
					0.014,
					0.094 * (1 - t),
					0,
					true
				);
			}
		}
		for (let i = 0; i < 16; i++) {
			const y = 0.544 - i * 0.073;
			box('nozzles', 0.092, y, -0.012, 0.101, 0.044, 0.013);
			const w =
				y > 0.273
					? 0.059 - ((y - 0.273) * 0.015) / 0.468
					: y > -0.224
						? 0.059 + ((0.273 - y) * 0.014) / 0.497
						: 0.073 + ((-0.224 - y) * 0.011) / 0.377;
			for (let j = 0; j < 4; j++)
				box('windows', 0.094 + w, y + 0.012 - j * 0.008, 0.009, 0.003, 0.004, 0.002, 0, true);
		}
		grille(0.041, -0.67, 0.107, 0.048, 0.081);
		for (let i = 0; i < 8; i++) station(0.096, 0.218 - i * 0.11, 0.069 + 0.005 * i, 0.017);
		battery(0.094, 1, 0, 0.007);
		return finish(
			e,
			[
				[0.119, -0.841, 0, 0.057],
				[0, -0.84, 0, 0.066]
			],
			[
				[0.105, 0.912, -0.004, 0.007],
				...[0.625, 0.365, -0.439, -0.688].map((y): [number, number, number, number, boolean] => [
					y > 0 ? 0.144 : 0.171,
					y,
					0,
					0.009,
					true
				])
			],
			[0.166, -0.328, 0]
		);
	}
);
