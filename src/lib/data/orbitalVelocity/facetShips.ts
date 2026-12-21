import { yard } from './sund';
import { MIRROR, block } from './shipParts';
import { type Point, type Paint, solid, between, fineBoth } from './solidParts';
export { double_lift } from './doubleLift';
export { crossjack } from './crossjack';
export { turnstone } from './turnstone';
export { brass_tacks } from './brassTacks';
export { snowline } from './snowline';
export { lockbox } from './lockbox';
export { offcut } from './offcut';
export { quill } from './quill';

type Section = [y: number, halfWidth: number, height: number, center?: number];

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
