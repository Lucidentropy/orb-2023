import { yard, flightDeck } from './sund';
import { type ShipDesign, engineType, MIRROR, block, mast } from './shipParts';
import { type Form, nearBoth, near, hose, dressed, tailFin, steps } from './hullForms';
import { type Point, type Paint, beam } from './solidParts';
import { tower } from './escorts';

type Kit = ReturnType<typeof yard>;
const tau = 2 * Math.PI;

// Plating stops at the service channel. The two pipes follow the actual curvature
// so they can follow a taper without cutting through the hull.
function service({ parts }: Kit, h: Form, start: number, end: number, n: number) {
	const span: [number, number] = [start, end];
	const at = (s: number) => start + s * (end - start);
	parts.push(
		...h.plates(492, span, [-74, -19], [n, 3], nearBoth),
		...h.plates(325, span, [71, 89], [n, 2], nearBoth),
		...h.works(731, n * 3, span, [-15, -3], 0.013, nearBoth),
		h.patch('nozzles', span, [7, 20], 0.009, nearBoth)
	);
	for (const angle of [10, 16])
		parts.push(
			hose(
				angle === 10 ? 'trim' : 'otherCrates',
				steps(n * 2).map((t) => h.on(at(t), angle, 0.014)),
				0.0035,
				nearBoth
			)
		);
	for (let i = 1; i < n; i++) {
		const y = at(i / n);
		parts.push(
			h.seam(y, [-82, 82], nearBoth),
			h.plate('plating', [y - 0.006, y + 0.006], [6, 21], 0.019, nearBoth)
		);
	}
}

// A ribbed cupola with a continuous sill, individual panes and a lantern cap.
// Keep the shell at distance, omit the raised glazing bars and window frames.
function dome(
	{ parts }: Kit,
	x: number,
	y: number,
	z: number,
	r: number,
	height: number,
	glass: Paint,
	small = false
) {
	const mirror = x !== 0,
		count = small ? 12 : 32;
	const point = (t: number, s: number, lift = 0): Point => [
		x + (r + lift) * Math.cos(t) * Math.cos(s),
		y + (r + lift) * Math.cos(t) * Math.sin(s),
		z + (height + lift) * Math.sin(t)
	];
	const loop = (t: number, lift = 0) => steps(count).map((s) => point(t, s * tau, lift));
	parts.push({
		color: glass,
		mirror,
		gloss: 1,
		skin: steps(small ? 5 : 12).map((t) => loop(t * 1.57))
	});
	for (const [t, color] of [
		[0, 'plating'],
		[0.54, 'trim'],
		[1.09, 'hull']
	] as const) {
		const lip = r * (t ? 0.018 : 0.055);
		parts.push({
			color,
			mirror,
			closeUp: small || t !== 0,
			skin: [loop(t - 0.065), loop(t - 0.036, lip), loop(t + 0.022, lip), loop(t + 0.033)]
		});
	}
	for (let i = 0; i < (small ? 6 : 16); i++) {
		const a = (tau * i) / (small ? 6 : 16);
		parts.push({
			color: 'trim',
			mirror,
			closeUp: true,
			skin: steps(small ? 4 : 10).map((t) => [
				point(t * 1.49, a - 0.021),
				point(t * 1.49, a, 0.025 * r),
				point(t * 1.49, a + 0.021)
			])
		});
	}
	if (!small)
		parts.push({
			color: 'plating',
			mirror,
			skin: [loop(1.39), loop(1.43, 0.008), loop(1.57, 0.008)]
		});
}

function vintage(
	id: ShipDesign['id'],
	name: string,
	maker: ShipDesign['maker'],
	tier: number,
	description: string,
	build: (kit: Kit, e: number) => ReturnType<Kit['finish']>,
	hull: [number, number, number] = [0.64, 0.635, 0.57]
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
				trim: [0.79, 0.79, 0.73],
				plating: [0.116, 0.133, 0.146],
				nozzles: [0.023, 0.027, 0.036],
				glass: [0.017, 0.069, 0.102],
				crates: [0.58, 0.061, 0.023],
				otherCrates: [0.046, 0.32, 0.15],
				windows: [1, 0.75, 0.32]
			},
			details: { engine: engineType('Drums') },
			build: ({ engine }) => build(yard(), engine)
		}
	};
}

export const hall_pass = vintage(
	'hall-pass',
	'Hall Pass',
	'sund',
	3,
	'School crews practice docking in these. The red stripe marks the section the instructor can take home separately.',
	(kit, e) => {
		const { parts, shell, box, station, battery, finish } = kit;
		const h = shell(
			[
				[0.987, 0.14, 0.112],
				[0.918, 0.209, 0.171],
				[0.768, 0.243, 0.201],
				[0.461, 0.242, 0.206],
				[0.18, 0.215, 0.199],
				[-0.419, 0.226, 0.207],
				[-0.735, 0.196, 0.174],
				[-0.812, 0.159, 0.132]
			],
			0,
			0,
			0.6
		);
		service(kit, h, -0.67, 0.86, 12);
		parts.push(
			...flightDeck(h, 0.9, 102),
			h.hoop('crates', [0.107, 0.215], 0.014),
			...h.windows(7, [0.326, 0.687], [25, 36], MIRROR),
			...tailFin(0.182, {
				rear: -0.829,
				front: -0.427,
				z: 0.156,
				sweep: 0.102,
				thick: 0.026,
				seed: 12
			})
		);
		for (let i = 0; i < 10; i++)
			parts.push(
				h.hoop(i === 4 ? 'accent' : 'trim', [-0.401 + i * 0.046, -0.388 + i * 0.046], 0.012, near)
			);
		box('plating', 0.227, -0.402, -0.057, 0.138, 0.61, 0.099, 0.024);
		shell(
			[
				[-0.094, 0.048, 0.044],
				[-0.24, 0.093, 0.082],
				[-0.622, 0.096, 0.089],
				[-0.805, 0.077, 0.072]
			],
			0.291,
			-0.063,
			0.86
		);
		for (const z of [-0.055, 0.055])
			parts.push(
				block('plating', [0.091, 0.989, z], [0.057, 0.044, 0.057], {
					round: true,
					hollow: 0.63,
					...MIRROR
				})
			);
		battery(0, 1, -0.033);
		station(0.291, -0.504, 0.036);
		return finish(
			e,
			[
				[0.291, -0.804, -0.063, 0.067],
				[0, -0.812, 0, 0.11]
			],
			[[0.174, 0.91, -0.029, 0.022]],
			[0.381, -0.425, -0.053]
		);
	}
);

export const long_weekend = vintage(
	'long-weekend',
	'Long Weekend',
	'vey',
	3,
	'A fast cartography tender. The observation blister has a better view than the flight deck.',
	(kit, e) => {
		const { parts, shell, station, battery, grille, finish } = kit;
		const h = shell(
			[
				[0.997, 0.019, 0.018],
				[0.81, 0.076, 0.038],
				[0.29, 0.171, 0.069],
				[-0.421, 0.258, 0.106],
				[-0.793, 0.251, 0.088],
				[-0.897, 0.199, 0.066]
			],
			0,
			0,
			0.25
		);
		service(kit, h, -0.723, 0.708, 10);
		parts.push(
			...flightDeck(h, 0.416, 126),
			...dressed(
				{
					front: [
						[0.04, 0.861],
						[0.229, 0.243],
						[0.558, -0.693],
						[0.561, -0.801]
					].map(([x, y]): Point => [x, y, 0]),
					back: [
						[0.04, -0.858, 0],
						[0.229, -0.871, 0],
						[0.558, -0.882, 0],
						[0.561, -0.869, 0]
					],
					thick: [0.058, 0.016]
				},
				{ marked: 0.108, seed: 94 }
			)
		);
		dome(kit, 0, -0.458, 0.091, 0.132, 0.094, 'glass');
		for (let i = 0; i < 3; i++) {
			const x = 0.245 + i * 0.088;
			grille(x, -0.613, 0.055 - i * 0.009, 0.064, 0.222 - i * 0.052);
			parts.push(
				beam('plating', [x, -0.795, 0.038 - i * 0.008], [x, -0.87, 0.012], 0.014, 0.01, MIRROR)
			);
		}
		parts.push(...h.windows(11, [-0.28, 0.21], [21, 31], MIRROR));
		battery(0.054, 0.882, 0, 0.011);
		station(0.184, -0.606, 0.097);
		return finish(
			e,
			[[0.133, -0.891, 0, 0.062]],
			[[0.112, 0.49, -0.018, 0.014]],
			[0.558, -0.781, 0]
		);
	},
	[0.48, 0.49, 0.46]
);

export const far_shore = vintage(
	'far-shore',
	'Far Shore',
	'corran',
	4,
	'An expedition ship with a ventral boat shed and an unusually long walk from the bridge to the engines.',
	(kit, e) => {
		const { parts, shell, box, link, battery, station, finish } = kit;
		const h = shell(
			[
				[0.994, 0.044, 0.053],
				[0.915, 0.11, 0.091],
				[0.736, 0.136, 0.097],
				[0.475, 0.087, 0.064],
				[0.077, 0.066, 0.064],
				[-0.16, 0.111, 0.094],
				[-0.381, 0.156, 0.116],
				[-0.818, 0.121, 0.099]
			],
			0,
			0,
			0.84
		);
		service(kit, h, -0.727, 0.897, 14);
		parts.push(
			...tower(0.746, 0.086, [0.121, 0.169, 0.057]),
			...h.windows(13, [0.564, 0.91], [4, 12], MIRROR),
			...dressed(
				{
					front: [
						[0.071, -0.126, 0.016],
						[0.249, -0.343, 0.044],
						[0.459, -0.698, 0.088]
					],
					back: [
						[0.068, -0.788, 0.014],
						[0.249, -0.794, 0.04],
						[0.459, -0.828, 0.087]
					],
					thick: [0.045, 0.017]
				},
				{ marked: 0.15, seed: 28 }
			),
			...tailFin(0.226, {
				z: 0.092,
				rear: -0.857,
				front: -0.384,
				sweep: 0.131,
				thick: 0.029,
				seed: 91
			})
		);
		shell(
			[
				[-0.313, 0.031, 0.034],
				[-0.456, 0.061, 0.066],
				[-0.783, 0.064, 0.06],
				[-0.866, 0.05, 0.054]
			],
			0.378,
			0.086,
			0.92
		);
		box('nozzles', 0, -0.206, -0.124, 0.182, 0.66, 0.048, 0.012);
		for (let i = 0; i < 8; i++)
			box('trim', 0.081, 0.082 - i * 0.085, -0.154, 0.006, 0.043, 0.005, 0, true);
		shell(
			[
				[0.211, 0.013, 0.029],
				[0.038, 0.041, 0.086],
				[-0.362, 0.045, 0.098],
				[-0.626, 0.021, 0.048]
			],
			0.117,
			-0.119,
			0.39
		);
		link([0.092, 0.132, -0.086], [0.056, 0.431, -0.025], 0.018, 'trim');
		battery(0.077, 0.933, 0);
		station(0.175, -0.49, 0.077);
		station(0.378, -0.651, 0.159);
		return finish(
			e,
			[
				[0, -0.816, 0, 0.095],
				[0.378, -0.859, 0.085, 0.05]
			],
			[
				[0.094, 0.89, -0.044, 0.015],
				[0.441, -0.632, 0.083, 0.011, true]
			],
			[0.456, -0.746, 0.087]
		);
	}
);

export const paperweight = vintage(
	'paperweight',
	'Paperweight',
	'tessaly',
	3,
	'The spherical pressure cabin hangs between three spars. It stays sealed when the rest goes in for an overhaul.',
	(kit, e) => {
		const { parts, shell, link, battery, station, finish } = kit;
		const globe = shell(
			steps(16).map((t) => [
				0.476 + 0.388 * Math.cos(0.04 + t * 3.061),
				0.389 * Math.sin(0.04 + t * 3.061),
				0.388 * Math.sin(0.04 + t * 3.061)
			]),
			0,
			0,
			1
		);
		service(kit, globe, 0.153, 0.82, 10);
		parts.push(
			...flightDeck(globe, 0.784, 98),
			globe.hoop('crates', [0.421, 0.483], 0.017),
			...globe.windows(9, [0.496, 0.759], [28, 34], MIRROR)
		);
		const shaft = shell(
			[
				[0.122, 0.098, 0.098],
				[0.041, 0.119, 0.119],
				[-0.262, 0.068, 0.068],
				[-0.644, 0.096, 0.096],
				[-0.804, 0.129, 0.129]
			],
			0,
			0,
			0.97
		);
		for (let i = 0; i < 8; i++)
			parts.push(shaft.hoop('trim', [-0.596 + i * 0.052, -0.58 + i * 0.052], 0.012));
		for (const [x, z] of [
			[0.417, -0.213],
			[0, 0.467]
		]) {
			const arm = (a: Point, b: Point, w: number) =>
				parts.push(beam('hull', a, b, w, w * 0.6, { mirror: x !== 0 }));
			arm([0, -0.077, 0], [x, -0.436, z], 0.077);
			arm([0, -0.623, 0], [x, -0.482, z], 0.032);
			shell(
				[
					[-0.218, 0.023, 0.023],
					[-0.365, 0.079, 0.079],
					[-0.57, 0.084, 0.084],
					[-0.775, 0.056, 0.056]
				],
				x,
				z,
				0.99
			);
		}
		link([0.055, 0.17, 0], [0.057, 0.958, 0], 0.014);
		battery(0.055, 0.977, 0);
		battery(0.417, -0.214, -0.213);
		station(0, -0.651, 0.113);
		return finish(
			e,
			[
				[0.417, -0.77, -0.213, 0.058],
				[0, -0.77, 0.467, 0.058],
				[0, -0.802, 0, 0.102]
			],
			[[0.237, 0.794, -0.047, 0.026]],
			[0.498, -0.528, -0.213]
		);
	},
	[0.46, 0.53, 0.59]
);

export const long_way_home = vintage(
	'long-way-home',
	'Long Way Home',
	'tessaly',
	6,
	'An archive travels inside the green vault. The outer galleries house generations of its custodians.',
	(kit, e) => {
		const { parts, shell, box, link, battery, station, finish } = kit;
		// Sweep the gallery around the flight plane, leaving both sides of the vault open.
		function gallery(
			start: number,
			end: number,
			r: number,
			z: number,
			color: Paint,
			detail = false
		) {
			const rows = steps(Math.ceil((end - start) * 20)).map((a) => {
				const t = start + (end - start) * a;
				return steps(16).map(
					(s): Point => [
						(0.707 + r * Math.cos(s * tau)) * Math.cos(t),
						(0.844 + r * Math.cos(s * tau)) * Math.sin(t),
						z - r * 0.72 * Math.sin(s * tau)
					]
				);
			});
			parts.push({ color, skin: rows, closeUp: detail });
		}
		gallery(0, tau, 0.137, 0, 'plating');
		for (let i = 0; i < 32; i++) {
			const a = (i * tau) / 32;
			gallery(a + 0.005, a + 0.191, 0.151, 0, i % 4 ? 'hull' : 'trim');
			gallery(a + 0.021, a + 0.175, 0.032, 0.093, i % 4 ? 'plating' : 'crates', true);
			for (let j = 0; j < 6; j++) {
				const t = a + 0.018 + j * 0.028;
				parts.push(
					block(
						'windows',
						[0.706 * Math.cos(t), 0.844 * Math.sin(t), 0.127],
						[0.009, 0.009, 0.008],
						{ light: 'steady', ...near }
					)
				);
			}
		}
		const vault = shell(
			steps(15).map((t) => {
				const a = 0.07 + t * 3;
				return [0.304 * Math.cos(a), 0.304 * Math.sin(a), 0.304 * Math.sin(a)];
			}),
			0,
			0,
			1,
			'otherCrates'
		);
		parts.push(vault.hoop('trim', [-0.027, 0.027], 0.009));
		for (const y of [-0.13, 0.13]) {
			link([0.22, y, 0], [0.66, y * 1.62, 0], 0.061, 'hull');
			link([0.22, y, 0.057], [0.653, y * 1.62, 0.038], 0.016, 'trim');
		}
		box('plating', 0, -0.508, 0, 0.059, 0.514, 0.062);
		parts.push(...tower(0.84, 0.094, [0.157, 0.142, 0.064]));
		for (let i = 0; i < 8; i++) {
			const a = 0.271 + i * 0.364;
			station(0.707 * Math.sin(a), 0.844 * Math.cos(a), 0.128, 0.022);
		}
		battery(0.11, 0.99, 0);
		return finish(
			e,
			[
				[0.228, -0.867, 0, 0.067],
				[0, -0.932, 0, 0.045]
			],
			[
				[0.227, 0.938, -0.026, 0.017],
				...[0.39, 0.63, -0.39, -0.63].map((y): [number, number, number, number, boolean] => [
					0.707 * Math.sqrt(1 - (y / 0.844) ** 2) + 0.122,
					y,
					0,
					0.019,
					true
				])
			],
			[0.854, 0, 0]
		);
	},
	[0.41, 0.49, 0.56]
);

// The large habitat ships use the same hollow box truss. The four longerons
// stay visible from orbit while the coolant lines only appear up close.
function spine({ parts, box, link }: Kit, n: number) {
	box('plating', 0, 0, 0, 0.048, 1.858, 0.048);
	for (const sign of [-1, 1]) {
		box('crates', 0.048, 0, sign * 0.046, 0.014, 1.836, 0.014);
		box('trim', 0.031, 0, sign * 0.047, 0.006, 1.832, 0.006, 0, true);
	}
	for (let i = 0; i < n; i++) {
		const y = 0.91 - (i * 1.82) / n,
			end = y - 1.82 / n,
			z = i % 2 ? 0.046 : -0.046;
		link([0.048, y, z], [0.048, end, -z], 0.008, 'trim');
		parts.push(beam('hull', [0.048, y, 0.046], [-0.048, end, 0.046], 0.006, 0.006, near));
		box(i % 4 ? 'plating' : 'hull', 0, y, 0, 0.111, 0.021, 0.112, 0.004);
	}
}

export const allotment = vintage(
	'allotment',
	'Allotment',
	'hallam',
	5,
	'Six orchards on a freight truss. The fruit goes to port and the trees stay aboard.',
	(kit, e) => {
		const { parts, shell, box, link, station, battery, finish } = kit;
		spine(kit, 18);
		for (let i = 0; i < 3; i++) {
			const y = 0.742 - i * 0.364;
			box('hull', 0.122, y, 0, 0.227, 0.052, 0.053, 0.009);
			link([0.039, y - 0.134, -0.04], [0.228, y, -0.071], 0.019);
			link([0.043, y + 0.132, -0.04], [0.228, y, -0.071], 0.016, 'crates');
			box('plating', 0.264, y, -0.044, 0.234, 0.239, 0.102, 0.041);
			dome(kit, 0.264, y, 0, 0.168, 0.164, 'otherCrates');
			for (let j = 0; j < 8; j++)
				box('trim', 0.246 + j * 0.009, y, -0.098, 0.004, 0.164, 0.016, 0, true);
		}
		const stern = shell(
			[
				[-0.334, 0.043, 0.048],
				[-0.511, 0.119, 0.088],
				[-0.708, 0.137, 0.109],
				[-0.891, 0.106, 0.081]
			],
			0,
			0,
			0.52
		);
		service(kit, stern, -0.826, -0.481, 6);
		parts.push(...tower(-0.602, 0.095, [0.108, 0.166, 0.067]), mast([0, -0.66, 0.14], 0.113));
		box('hull', 0.143, -0.751, 0, 0.258, 0.104, 0.062, 0.013);
		shell(
			[
				[-0.531, 0.031, 0.029],
				[-0.681, 0.068, 0.07],
				[-0.89, 0.06, 0.061]
			],
			0.231,
			0,
			0.86
		);
		battery(0, 0.982, 0);
		station(0.103, 0.737, 0.043, 0.022);
		station(0.103, 0.016, 0.043, 0.022);
		station(0, -0.811, 0.112);
		return finish(
			e,
			[
				[0.231, -0.887, 0, 0.056],
				[0, -0.89, 0, 0.068]
			],
			[
				[0.265, 0.914, 0, 0.012],
				[0.431, 0.742, 0, 0.012, true],
				[0.297, -0.717, 0, 0.013, true]
			],
			[0.427, 0.378, 0.015]
		);
	}
);

export const lost_property = vintage(
	'lost-property',
	'Lost Property',
	'tessaly',
	7,
	'A chain of small towns. Some of the outer districts have lost track of which star they left.',
	(kit, e) => {
		const { parts, shell, box, link, station, battery, finish } = kit;
		spine(kit, 22);
		for (let i = 0; i < 9; i++) {
			const y = 0.811 - i * 0.193;
			const outer = i > 0 && i < 8;
			box('trim', 0.158, y, 0, 0.327, 0.026, 0.023);
			for (const x of outer ? [0.146, 0.337] : [0.146]) {
				box('plating', x, y, 0, 0.127, 0.123, 0.054);
				for (let k = -2; k <= 2; k++)
					box('windows', x + k * 0.019, y + 0.062, 0, 0.011, 0.003, 0.005, 0, true);
				dome(kit, x, y, 0.021, 0.087, 0.074, (i + x * 100) % 3 < 1 ? 'otherCrates' : 'glass', true);
				link([x - 0.061, y, -0.017], [x, y, -0.071], 0.014);
				link([x + 0.061, y, -0.017], [x, y, -0.071], 0.014);
				if (i < 8 && (x < 0.2 || i < 7)) box('hull', x, y - 0.097, 0, 0.023, 0.084, 0.026);
			}
			if (i !== 4) station(0.045, y, 0.061, 0.014);
		}
		box('hull', 0, 0.929, 0, 0.163, 0.114, 0.081, 0.019);
		parts.push(...tower(0.925, 0.04, [0.102, 0.082, 0.04]));
		shell(
			[
				[-0.741, 0.048, 0.039],
				[-0.822, 0.118, 0.074],
				[-0.927, 0.124, 0.061]
			],
			0,
			0,
			0.54
		);
		box('plating', 0.117, -0.846, 0, 0.139, 0.081, 0.061, 0.012);
		battery(0.039, 0.998, 0, 0.012);
		return finish(
			e,
			[
				[0.157, -0.872, 0, 0.047],
				[0.061, -0.924, 0, 0.043]
			],
			[
				[0.068, 0.973, -0.015, 0.012],
				...[1, 2, 3, 5, 6, 7].map((i): [number, number, number, number, boolean] => [
					0.42,
					0.811 - i * 0.193,
					0.021,
					0.009,
					true
				])
			],
			[0.417, 0.232, 0.021]
		);
	},
	[0.49, 0.48, 0.43]
);

export const high_water = vintage(
	'high-water',
	'High Water',
	'sund',
	3,
	'A ribbed ascent ferry with replaceable strap-on drives. Most spend retirement on short orbital crossings.',
	(kit, e) => {
		const { parts, shell, box, station, battery, finish } = kit;
		const h = shell(
			[
				[0.99, 0.064, 0.063],
				[0.919, 0.104, 0.101],
				[0.603, 0.176, 0.176],
				[0.267, 0.234, 0.234],
				[-0.247, 0.263, 0.263],
				[-0.666, 0.26, 0.26],
				[-0.813, 0.225, 0.225]
			],
			0,
			0,
			0.99
		);
		service(kit, h, -0.717, 0.812, 11);
		parts.push(
			...flightDeck(h, 0.821, 148),
			h.hoop('plating', [0.49, 0.535], 0.013),
			...h.windows(8, [-0.044, 0.386], [29, 39], MIRROR)
		);
		for (let i = 0; i < 21; i++) {
			const y = -0.689 + 0.041 * i;
			parts.push(h.hoop(i % 7 ? 'trim' : 'plating', [y, y + 0.013], 0.015, near));
		}
		for (const z of [-0.146, 0.146]) {
			box('plating', 0.217, -0.393, z, 0.135, 0.511, 0.065, 0.011);
			const booster = shell(
				[
					[0.162, 0.018, 0.018],
					[0.047, 0.06, 0.06],
					[-0.179, 0.072, 0.072],
					[-0.781, 0.069, 0.069]
				],
				0.284,
				z,
				0.98
			);
			parts.push(booster.hoop('crates', [-0.101, -0.067], 0.009));
		}
		battery(0, 1, -0.03);
		station(0.284, -0.39, 0.231);
		return finish(
			e,
			[
				[0.284, -0.778, 0.146, 0.058],
				[0.284, -0.778, -0.146, 0.058],
				[0, -0.81, 0, 0.116]
			],
			[[0.119, 0.826, -0.033, 0.016]],
			[0.351, -0.474, 0.147]
		);
	}
);

export const hazard_pay = vintage(
	'hazard-pay',
	'Hazard Pay',
	'hallam',
	5,
	'Bright yard stripes once warned workers away from the pressure cells. Now the colors advertise the towing company.',
	(kit, e) => {
		const { parts, shell, box, link, station, battery, grille, finish } = kit;
		const h = shell(
			[
				[0.99, 0.13, 0.097],
				[0.904, 0.242, 0.173],
				[0.663, 0.32, 0.229],
				[0.252, 0.347, 0.255],
				[-0.18, 0.334, 0.239],
				[-0.48, 0.289, 0.201],
				[-0.792, 0.171, 0.132]
			],
			0,
			0,
			0.54
		);
		service(kit, h, -0.683, 0.799, 14);
		for (const y of [-0.42, -0.168, 0.084, 0.336, 0.588]) {
			parts.push(
				h.hoop('nozzles', [y, y + 0.128], 0.017),
				h.hoop('crates', [y + 0.024, y + 0.044], 0.022)
			);
		}
		parts.push(
			...tower(0.759, 0.19, [0.175, 0.204, 0.087]),
			...h.windows(12, [0.605, 0.88], [-7, 1], MIRROR)
		);
		box('plating', 0.31, -0.372, -0.051, 0.133, 0.757, 0.119, 0.028);
		const pod = shell(
			[
				[-0.022, 0.063, 0.064],
				[-0.121, 0.128, 0.14],
				[-0.433, 0.137, 0.144],
				[-0.818, 0.099, 0.11]
			],
			0.388,
			-0.031,
			0.78
		);
		parts.push(
			pod.hoop('nozzles', [-0.379, -0.243], 0.014),
			pod.hoop('trim', [-0.347, -0.327], 0.018)
		);
		grille(0.389, -0.47, 0.114, 0.108, 0.149);
		for (let i = 0; i < 4; i++)
			link([0.238, 0.076 - i * 0.156, 0.147], [0.369, -0.139 - i * 0.156, 0.095], 0.016, 'plating');
		battery(0.097, 0.994, 0);
		station(0.387, -0.16, 0.12);
		station(0.384, -0.63, 0.114);
		return finish(
			e,
			[
				[0.388, -0.81, -0.031, 0.095],
				[0, -0.788, 0, 0.119]
			],
			[
				[0.201, 0.916, -0.048, 0.023],
				[0.336, 0.424, 0, 0.017, true],
				[0.523, -0.434, -0.024, 0.02, true]
			],
			[0.52, -0.315, 0]
		);
	},
	[0.89, 0.406, 0.042]
);
