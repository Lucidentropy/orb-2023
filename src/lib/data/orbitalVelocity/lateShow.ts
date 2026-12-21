import { yard } from './sund';
import { block, engineType, mast, MIRROR, type ShipDesign } from './shipParts';
import {
	add,
	beam,
	between,
	cross,
	fineBoth,
	minus,
	solid,
	unit,
	type Point,
	type Paint
} from './solidParts';
import { steps } from './hullForms';

type Kit = ReturnType<typeof yard>;
const tau = 2 * Math.PI;
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Cut each edge of an icosahedron at its thirds. Each vertex leaves a
// pentagon and each triangular face leaves a hexagon. Keep the facets flat.
function pressureHull() {
	const phi = (1 + Math.sqrt(5)) / 2;
	const vertices: Point[] = [];
	for (const a of [-1, 1])
		for (const b of [-phi, phi]) vertices.push([0, a, b], [a, b, 0], [b, 0, a]);
	const adjacent = (a: Point, b: Point) => Math.abs(Math.hypot(...minus(a, b)) - 2) < 1e-6;
	const faces: Point[][] = [];
	for (const [i, a] of vertices.entries()) {
		const neighbors = vertices.filter((b) => adjacent(a, b));
		const axis = unit(a),
			right = unit(cross(axis, [1, 0, 0])),
			up = cross(axis, right);
		const angle = (p: Point) => Math.atan2(dot(p, up), dot(p, right));
		neighbors.sort((b, c) => angle(b) - angle(c));
		faces.push(neighbors.map((b) => between(a, b, 1 / 3)));
		for (const [j, b] of neighbors.entries()) {
			const c = neighbors[(j + 1) % 5];
			if (i < vertices.indexOf(b) && i < vertices.indexOf(c)) {
				faces.push([
					between(a, b, 1 / 3),
					between(b, a, 1 / 3),
					between(b, c, 1 / 3),
					between(c, b, 1 / 3),
					between(c, a, 1 / 3),
					between(a, c, 1 / 3)
				]);
			}
		}
	}
	return faces.map((face) => face.map(unit));
}
const faces = pressureHull();

function lobes({ parts }: Kit, y: number) {
	const origin: Point = [0.174, y, 0];
	for (const [i, face] of faces.entries()) {
		const corners = face.map((p) => add(origin, p, 0.235));
		const center = corners.reduce((sum, p) => add(sum, p, 1 / corners.length), [0, 0, 0] as Point);
		const normal = unit(minus(center, origin)),
			u = unit(minus(corners[0], corners[1])),
			v = cross(normal, u);
		const outline = (scale: number, z: number) =>
			corners.map((p) => add(between(center, p, scale), normal, z));
		// The graphite backing closes the joints when viewed edge-on.
		parts.push(
			solid(
				'plating',
				corners.map((p) => between(origin, p, 0.88)),
				corners,
				MIRROR
			)
		);
		if (center[0] < 0) continue;
		parts.push(
			solid(
				face.length === 5 ? 'trim' : 'hull',
				outline(0.977, -0.001),
				outline(0.937, 0.006),
				MIRROR
			)
		);
		if (center[0] < 0.052 || (normal[1] < -0.91 && y < 0)) continue;
		function fitting(
			color: Paint,
			x: number,
			t: number,
			w: number,
			h: number,
			z: number,
			depth: number
		) {
			const base = add(add(center, u, x), v, t);
			const rect = (d: number) =>
				[
					[1, 1],
					[-1, 1],
					[-1, -1],
					[1, -1]
				].map(([a, b]) => add(add(add(base, u, (a * w) / 2), v, (b * h) / 2), normal, d));
			parts.push(solid(color, rect(z), rect(z + depth), fineBoth));
		}
		const pattern = (i + (y > 0 ? 2 : 0)) % 5;
		if (pattern === 0) {
			parts.push(
				solid('plating', outline(0.62, 0.005), outline(0.58, 0.013), fineBoth),
				solid('hull', outline(0.5, 0.012), outline(0.46, 0.021), fineBoth)
			);
			fitting('nozzles', 0, 0, 0.046, 0.007, 0.021, 0.002);
			for (let j = -2; j <= 2; j++) fitting('windows', j * 0.008, 0, 0.005, 0.003, 0.023, 0.001);
		} else if (pattern === 1) {
			fitting('plating', 0, 0, 0.079, 0.056, 0.006, 0.004);
			for (let j = -4; j <= 4; j++) fitting('trim', j * 0.008, 0, 0.004, 0.049, 0.01, 0.006);
		} else {
			fitting('hull', -0.012, 0, 0.068, 0.067, 0.005, 0.006);
			fitting(pattern === 2 ? 'plating' : 'trim', -0.019, 0.006, 0.039, 0.043, 0.011, 0.003);
			for (let j = -1; j <= 1; j++)
				fitting('trim', -0.019, j * 0.011 + 0.006, 0.033, 0.004, 0.014, 0.003);
			for (const x of [0.029, 0.039]) fitting('plating', x, 0, 0.004, 0.078, 0.006, 0.005);
		}
		for (let j = 0; j < corners.length; j++) {
			const p = minus(corners[j], center);
			fitting('plating', dot(p, u) * 0.79, dot(p, v) * 0.79, 0.004, 0.004, 0.006, 0.002);
		}
	}
}

// A single off-axis parabolic receiver, with the feed suspended over the bowl.
function receiver({ parts }: Kit) {
	const hub: Point = [0.109, 0.197, 0.215],
		n = unit([0.54, 0.35, 0.82]),
		u = unit(cross([0, 0, 1], n)),
		v = cross(n, u);
	const ring = (r: number, d: number) =>
		steps(40).map((t) =>
			add(add(add(hub, n, d), u, r * Math.cos(t * tau)), v, r * Math.sin(t * tau))
		);
	const foot: Point = [0.069, 0.18, 0.092];
	parts.push(
		beam('plating', foot, hub, 0.042, 0.018),
		beam('trim', [-0.024, 0.261, 0.096], hub, 0.013, 0.006)
	);
	const bowl = steps(8).map((t) => ring(0.001 + 0.134 * t, 0.049 * t * t));
	parts.push(
		{ color: 'trim', skin: bowl.reverse() },
		{ color: 'plating', skin: steps(8).map((t) => ring(0.001 + 0.134 * t, 0.049 * t * t - 0.009)) },
		{
			color: 'hull',
			skin: [ring(0.135, 0.04), ring(0.138, 0.046), ring(0.135, 0.053), ring(0.132, 0.047)]
		}
	);
	const focus = add(hub, n, 0.109);
	for (let j = 0; j < 20; j++) {
		const rim = ring(0.134, 0.04)[j * 2];
		if (j % 5 === 0) parts.push(beam('trim', rim, focus, 0.003, 0.002));
		parts.push(
			beam('hull', add(hub, n, -0.014), ring(0.073, 0.001)[j * 2], 0.005, 0.003, { closeUp: true }),
			beam('hull', ring(0.073, 0.001)[j * 2], rim, 0.003, 0.003, { closeUp: true })
		);
	}
	parts.push(beam('nozzles', add(focus, n, -0.02), add(focus, n, 0.014), 0.016, 0.008));
}

export const LATE_SHOW: ShipDesign = {
	id: 'late-show',
	name: 'Late Show',
	maker: 'hallam',
	tier: 4,
	special: true,
	description:
		'A retired relay station with four pressure halls and one working projector. The crew has been trying to change the channel for years.',
	model: {
		colors: {
			hull: [0.53, 0.51, 0.505],
			trim: [0.673, 0.655, 0.633],
			plating: [0.222, 0.213, 0.227],
			nozzles: [0.046, 0.042, 0.06],
			glass: [0.012, 0.021, 0.038],
			windows: [1, 0.69, 0.31]
		},
		details: { engine: engineType('Drums') },
		build: ({ engine }) => {
			const kit = yard();
			const { parts, box, station, battery, finish } = kit;
			for (const y of [0.759, -0.733]) {
				lobes(kit, y);
				box('plating', 0, y, 0, 0.17, 0.339, 0.26, 0.027);
				box('hull', 0, y, 0.129, 0.081, 0.277, 0.027, 0.007);
				for (let i = -6; i <= 6; i++)
					box('trim', 0, y + i * 0.019, 0.146, 0.067, 0.008, 0.009, 0, true);
			}
			parts.push(block('plating', [0, 0, 0], [0.235, 1.355, 0.235], { round: true, segments: 12 }));
			// Twelve equipment bays on the connecting tunnel. Rail joints, louvers
			// and conduit clips disappear at distance, leaving the main longerons.
			for (let j = 0; j < 12; j++) {
				const a = (j * tau) / 12;
				const pt = (x: number, y: number, r: number): Point => [
					r * Math.cos(a) - x * Math.sin(a),
					y,
					r * Math.sin(a) + x * Math.cos(a)
				];
				parts.push(beam('trim', pt(0, -0.644, 0.119), pt(0, 0.644, 0.119), 0.009));
				for (let i = 0; i < 12; i++) {
					const y = -0.55 + i * 0.1;
					function rack(
						c: Paint,
						x: number,
						dy: number,
						w: number,
						l: number,
						r: number,
						h: number,
						closeUp = true
					) {
						const rect = (z: number) =>
							[
								[1, 1],
								[-1, 1],
								[-1, -1],
								[1, -1]
							].map(([s, t]) => pt(x + s * w * 0.5, y + dy + t * l * 0.5, z));
						parts.push(solid(c, rect(r), rect(r + h), { closeUp }));
					}
					rack((i + j) % 5 ? 'hull' : 'trim', 0.029, 0, 0.053, 0.094, 0.108, 0.012, false);
					if ((i + j) % 3 === 0) {
						rack('nozzles', 0.029, 0, 0.039, 0.073, 0.12, 0.004);
						for (let k = -3; k <= 3; k++)
							rack('hull', 0.029, k * 0.009, 0.037, 0.004, 0.124, 0.005);
					} else {
						rack('plating', 0.017, 0, 0.006, 0.093, 0.12, 0.004);
						rack('trim', 0.039, 0.008, 0.023, 0.049, 0.12, 0.008);
						rack('plating', 0.038, 0.014, 0.016, 0.016, 0.128, 0.003);
						rack('trim', 0.014, -0.021, 0.019, 0.008, 0.124, 0.004);
					}
				}
			}
			for (const y of [-0.58, -0.473, -0.146, 0.029, 0.408, 0.565]) {
				parts.push(
					{ ring: 0.128, tube: [0.013, 0.021], at: [0, y, 0], color: 'trim' },
					{ ring: 0.134, tube: [0.006, 0.006], at: [0, y, 0], color: 'plating', closeUp: true }
				);
			}
			receiver(kit);
			box('hull', 0, -0.298, 0.132, 0.163, 0.247, 0.067, 0.009);
			box('plating', 0, -0.307, 0.169, 0.127, 0.188, 0.018);
			kit.grille(0.033, -0.331, 0.18, 0.045, 0.112);
			parts.push(mast([-0.052, -0.221, 0.166], 0.121), mast([0.041, -0.221, 0.166], 0.072));
			box('plating', 0, 0.453, 0.121, 0.063, 0.065, 0.026, 0.006);
			box('glass', 0, 0.474, 0.135, 0.041, 0.023, 0.006);
			box('trim', 0, 0.461, 0.14, 0.052, 0.041, 0.005);
			for (let i = 0; i <= 2; i++)
				box('windows', i * 0.007, 0.486, 0.136, 0.003, 0.002, 0.002, 0, true);
			battery(0, 0.948, 0, 0.013);
			station(0, 0.758, 0.178, 0.025);
			station(0, -0.735, 0.177, 0.025);
			return finish(
				engine,
				[[0.174, -0.945, 0, 0.032]],
				[
					[0.175, 0.984, 0, 0.015],
					[0.395, 0.759, 0, 0.013, true]
				],
				[0.402, -0.733, 0]
			);
		}
	}
};
