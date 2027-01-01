import type { ModelPart } from '$lib/types/orbitalVelocity';
import { drum, lamps } from './hullForms';
import { clutter, ribs, type Span } from './kitParts';
import { block, mast, MIRROR, pair, slab, type ShipDesign } from './shipParts';
import { add, beam, between, solid, type Paint, type Point } from './solidParts';
import { panes } from './structures';
import { yard } from './sund';

/** Half the van's width, and its outline from the side, back bumper to roof to front bumper. */
const WIDE = 0.2;
const SIDE: Span[] = [
	[-0.9, -0.15],
	[-0.93, -0.1],
	[-0.93, 0.19],
	[-0.9, 0.22],
	[0.82, 0.22],
	[0.86, 0.2],
	[0.955, 0.005],
	[0.965, -0.15]
];
/** The foot and the head of the windscreen. */
const SILL: Span = [0.952, 0.012];
const BROW: Span = [0.868, 0.184];

/** A flat many-sided wheel or cap facing sideways, between two distances from the middle line. */
function wheel(
	color: Paint,
	y: number,
	z: number,
	r: number,
	[from, to]: Span,
	sides = 20
): ModelPart {
	const loop = (x: number): Point[] =>
		Array.from({ length: sides }, (_, i) => {
			const a = (i / sides) * Math.PI * 2;
			return [x, y + Math.cos(a) * r, z + Math.sin(a) * r];
		});
	return solid(color, loop(from), loop(to), { ...MIRROR, surface: undefined });
}

/** A stretch of the front above the bumper: `across` runs -1 to 1, `up` from the windscreen's foot to its head. */
function glazing(
	color: Paint,
	[l, r]: Span,
	[low, high]: Span,
	lift: number,
	more = {}
): ModelPart {
	const at = (across: number, up: number): Point => {
		const [, y, z] = between([0, ...SILL], [0, ...BROW], up);
		return add([across * WIDE, y, z], [0, 0.9, 0.44], lift);
	};
	return {
		color,
		skin: [
			[at(r, low), at(l, low)],
			[at(r, high), at(l, high)]
		],
		...more
	};
}

/** The engine pods' middle line, and the slab wings' two ends: x, y from front to back, z and half the thickness. */
const POD = { x: 0.485, z: 0.14 };
const ROOT = { x: 0.56, ys: [-0.335, -0.73], z: 0.146, thick: 0.017 };
const TIP = { x: 1.02, ys: [-0.665, -0.85], z: 0.192, thick: 0.006 };

/** A loop around a pod: flat above and below, with half circles for sides. */
function oval(y: number, wide: number, tall: number, x = POD.x, z = POD.z): Point[] {
	const flat = Math.max(0, wide - tall);
	const points = Array.from({ length: 28 }, (_, i): Point => {
		const a = ((i + 0.5) / 28) * Math.PI * 2;
		return [x + Math.sign(Math.cos(a)) * flat + Math.cos(a) * tall, y, z + Math.sin(a) * tall];
	});
	return [...points, points[0]];
}

/** A pod's skin through slices of y, half width and half height, front first. A slice given twice makes a sharp edge. */
const podSkin = (color: Paint, slices: number[][], more = {}): ModelPart => ({
	color,
	skin: slices.map(([y, wide, tall]) => oval(y, wide, tall)),
	mirror: true,
	...more
});

/** A stretch of a slab wing between two shares of its span and two of its chord, `lift` out of it on each side. */
function wingPart(
	color: Paint,
	[from, to]: Span,
	[fore, aft]: Span = [0, 1],
	lift = 0,
	more = {}
): ModelPart {
	const at = (span: number) => {
		const mix = (a: number, b: number) => a + (b - a) * span;
		const half = mix(ROOT.thick, TIP.thick);
		const top = (chord: number) => half * Math.min(1, 0.25 + chord * 7, 0.15 + (1 - chord) * 2.4);
		const spot = (chord: number, side: number): Point => [
			mix(ROOT.x, TIP.x),
			mix(
				ROOT.ys[0] + (ROOT.ys[1] - ROOT.ys[0]) * chord,
				TIP.ys[0] + (TIP.ys[1] - TIP.ys[0]) * chord
			),
			mix(ROOT.z, TIP.z) + side * (top(chord) + lift)
		];
		const chords = [fore, ...[0.11, 0.64].filter((c) => c > fore && c < aft), aft];
		return [...chords.map((c) => spot(c, 1)), ...chords.reverse().map((c) => spot(c, -1))];
	};
	return solid(color, at(from), at(to), { ...MIRROR, surface: undefined, ...more });
}

export const CAMPER: ShipDesign = {
	id: 'camper',
	name: 'Star Camper',
	maker: 'hallam',
	tier: 2,
	special: true,
	description:
		'A camper van somebody bolted wings and a pair of rockets to. It still has the bunk beds, the little kitchen and the bumper stickers.',
	model: {
		colors: {
			hull: [0.74, 0.7, 0.58],
			plating: [0.13, 0.125, 0.12],
			trim: [0.58, 0.58, 0.57],
			nozzles: [0.025, 0.025, 0.028],
			glass: [0.05, 0.085, 0.105],
			crates: [0.68, 0.2, 0.025],
			otherCrates: [0.17, 0.06, 0.02]
		},
		details: {},
		build: () => {
			const k = yard();
			const { parts, box, link } = k;
			const out = (x: number) => WIDE + x;

			// The body, with its edges rolled over into each side.
			const outline = (x: number, inset: number): Point[] =>
				SIDE.map(([y, z]) => [x, y - Math.sign(y) * inset, z > 0.1 ? z - inset : z + inset * 0.4]);
			parts.push(
				slab('hull', SIDE, 0, WIDE * 1.8),
				solid('hull', outline(WIDE * 0.9, 0), outline(WIDE, 0.018), MIRROR)
			);

			// Side stripes: orange over brown, kicking up toward the roof at the back.
			const stripe = (color: Paint, side: Span[], lift = 0.0015) =>
				parts.push(slab(color, side, WIDE, 0.004 + lift, MIRROR));
			stripe('crates', [
				[-0.925, -0.02],
				[-0.925, 0.022],
				[0.915, 0.022],
				[0.93, -0.02]
			]);
			stripe('otherCrates', [
				[-0.925, -0.046],
				[-0.925, -0.028],
				[0.93, -0.028],
				[0.935, -0.046]
			]);

			// The front: two big panes, a visor with marker lights, and wipers.
			parts.push(
				glazing('plating', [-0.95, 0.95], [-0.05, 1.03], 0.004),
				...[-1, 1].flatMap((s) => {
					const across = (a: number, b: number) => (s < 0 ? [-b, -a] : [a, b]) as Span;
					return [
						glazing('trim', across(0.02, 0.92), [-0.01, 0.99], 0.007),
						glazing('nozzles', across(0.035, 0.9), [0.02, 0.96], 0.009),
						glazing('glass', across(0.05, 0.885), [0.04, 0.94], 0.0105, { gloss: 1 }),
						// Seat backs and a pair of fuzzy dice behind the glass.
						glazing('otherCrates', across(0.32, 0.6), [0.05, 0.4], 0.0112),
						glazing('crates', across(0.37, 0.55), [0.42, 0.54], 0.0112)
					];
				}),
				...[0.055, 0.095].map((x, i) =>
					glazing('trim', [x, x + 0.045], [0.68 - i * 0.09, 0.76 - i * 0.09], 0.0115)
				)
			);
			for (const s of [-1, 1]) {
				const foot: Point = [s * 0.06, 0.962, 0.004];
				parts.push(
					beam('nozzles', foot, [s * 0.142, 0.932, 0.082], 0.0028),
					block('plating', foot, [0.018, 0.014, 0.012], { closeUp: true })
				);
			}
			parts.push(
				solid(
					'hull',
					[
						[-0.19, 0.84, 0.2],
						[0.19, 0.84, 0.2],
						[0.19, 0.925, 0.186],
						[-0.19, 0.925, 0.186]
					],
					[
						[-0.19, 0.83, 0.224],
						[0.19, 0.83, 0.224],
						[0.186, 0.918, 0.197],
						[-0.186, 0.918, 0.197]
					]
				)
			);
			for (const x of [0, 0.05, 0.155]) {
				box('plating', x, 0.872, 0.217, 0.026, 0.026, 0.012, 0.003);
				parts.push({
					color: 'windows',
					at: [x, 0.876, 0.225],
					size: [0.018, 0.02, 0.01],
					light: 'steady',
					mirror: !!x
				});
			}

			// Grille, headlights in pairs, indicators and a chrome bumper.
			box('trim', 0, 0.962, -0.062, 0.2, 0.012, 0.086, 0.004);
			box('nozzles', 0, 0.966, -0.062, 0.184, 0.012, 0.072);
			for (let i = 0; i < 6; i++) box('trim', 0, 0.972, -0.09 + i * 0.0112, 0.184, 0.008, 0.0035);
			for (const x of [0.03, 0.062]) box('trim', x, 0.973, -0.062, 0.004, 0.008, 0.07, 0, true);
			const facing = (
				color: Paint,
				x: number,
				y: number,
				z: number,
				d: number,
				l: number,
				more = {}
			) => parts.push(block(color, [x, y, z], [d, l, d], { ...MIRROR, round: true, ...more }));
			box('plating', 0.145, 0.962, -0.052, 0.082, 0.012, 0.05, 0.006);
			for (const x of [0.126, 0.164]) {
				facing('trim', x, 0.968, -0.052, 0.038, 0.014);
				facing('windows', x, 0.974, -0.052, 0.029, 0.01, { light: 'steady' });
			}
			box('crates', 0.146, 0.968, -0.09, 0.05, 0.01, 0.014, 0.003);
			box('trim', 0, 0.978, -0.128, 0.41, 0.03, 0.036, 0.01);
			box('nozzles', 0, 0.993, -0.128, 0.39, 0.006, 0.008);
			for (const x of [0.07]) box('plating', x, 0.99, -0.128, 0.018, 0.018, 0.048, 0.004);
			box('plating', 0, 0.997, -0.116, 0.056, 0.004, 0.024, 0.002);
			box('hull', 0, 0.999, -0.116, 0.049, 0.004, 0.018);
			for (const x of [0.12]) facing('trim', x, 0.985, -0.157, 0.026, 0.022);

			// Mirrors on long arms.
			link([out(0), 0.83, 0.12], [out(0.05), 0.86, 0.13], 0.004, 'trim');
			link([out(0), 0.83, 0.05], [out(0.05), 0.86, 0.06], 0.004, 'trim');
			box('plating', out(0.052), 0.862, 0.095, 0.022, 0.02, 0.088, 0.005);
			box('glass', out(0.052), 0.851, 0.095, 0.017, 0.003, 0.076);

			/** A framed window in the side with a curtain, and two panes that slide. */
			const pane = (y: number, z: number, l: number, h: number, lamp: boolean) => {
				box('trim', out(0.003), y, z, 0.008, l + 0.018, h + 0.018, 0.002);
				box('nozzles', out(0.005), y, z, 0.007, l, h);
				for (const s of [-1, 1])
					parts.push(
						block(
							lamp ? 'windows' : 'glass',
							[out(0.006), y + s * l * 0.245, z],
							[0.007, l * 0.46, h * 0.92],
							{
								...MIRROR,
								...(lamp ? { light: 'steady' } : { gloss: 1 })
							}
						)
					);
				if (lamp)
					for (const s of [-1, 1])
						for (let i = 0; i < 3; i++)
							box(
								'crates',
								out(0.007),
								y + s * l * (0.46 - i * 0.05),
								z,
								0.007,
								l * 0.03,
								h * 0.92,
								0,
								true
							);
				box('trim', out(0.008), y, z + h * 0.62, 0.018, l + 0.03, 0.006, 0.002);
			};
			pane(0.77, 0.1, 0.12, 0.1, false);
			pane(0.33, 0.115, 0.17, 0.085, true);
			pane(0.07, 0.115, 0.15, 0.085, true);
			pane(-0.16, 0.125, 0.09, 0.06, false);

			// The door, with a step, a handle and a porch light.
			box('nozzles', out(0.001), 0.56, 0.02, 0.005, 0.146, 0.33);
			box('hull', out(0.004), 0.56, 0.022, 0.008, 0.134, 0.32, 0.002);
			box('trim', out(0.007), 0.56, 0.115, 0.008, 0.084, 0.1, 0.002);
			box('glass', out(0.009), 0.56, 0.115, 0.007, 0.07, 0.086);
			box('crates', out(0.009), 0.56, 0.001, 0.002, 0.134, 0.042);
			box('trim', out(0.012), 0.508, -0.012, 0.012, 0.012, 0.034, 0.003);
			link([out(0.018), 0.645, -0.05], [out(0.018), 0.645, 0.1], 0.0045, 'trim');
			box('windows', out(0.01), 0.656, 0.155, 0.016, 0.02, 0.018);
			for (const [z, x] of [
				[-0.155, 0.02],
				[-0.19, 0.045]
			]) {
				box('plating', out(x), 0.56, z, 0.06, 0.13, 0.01, 0.002);
				ribs(k, 'trim', out(x), [0.505, 0.615], z + 0.006, 0.054, 0.003, 7, 0.005, true);
			}

			// Lockers along the bottom, a filler cap and the awning rolled up under the roof.
			for (const [y, l] of [
				[0.33, 0.13],
				[0.17, 0.13],
				[0.01, 0.13],
				[-0.16, 0.15]
			]) {
				box('nozzles', out(0.001), y, -0.1, 0.005, l + 0.01, 0.076);
				box('hull', out(0.003), y, -0.1, 0.007, l, 0.066, 0.002);
				box('trim', out(0.007), y, -0.078, 0.006, 0.026, 0.008, 0.001);
			}
			parts.push(wheel('trim', 0.44, 0.045, 0.017, [out(0), out(0.007)], 12));
			box('plating', out(0.012), 0.19, 0.188, 0.034, 0.7, 0.034, 0.008);
			for (let i = 0; i < 10; i++)
				box(
					i % 2 ? 'crates' : 'hull',
					out(0.018),
					0.505 - i * 0.07,
					0.188,
					0.028,
					0.069,
					0.026,
					0.008
				);
			for (const y of [0.54, -0.16]) {
				box('trim', out(0.014), y, 0.188, 0.04, 0.012, 0.04, 0.008);
				link([out(0.024), y, 0.18], [out(0.012), y * 0.82 - 0.02, 0.05], 0.0035, 'trim');
			}

			// Wheels in their arches, doubled up at the back.
			for (const [y, r] of [
				[0.71, 0.094],
				[-0.55, 0.094]
			]) {
				const z = -0.165;
				parts.push(
					wheel('nozzles', y, z, r * 1.24, [out(-0.06), out(0.003)], 24),
					wheel('nozzles', y, z, r, [out(-0.07), out(0.012)], 28),
					wheel('plating', y, z, r * 0.9, [out(0), out(0.017)], 28),
					wheel('trim', y, z, r * 0.6, [out(0.004), out(0.02)]),
					wheel('nozzles', y, z, r * 0.42, [out(0.01), out(0.021)]),
					wheel('trim', y, z, r * 0.24, [out(0.01), out(0.03)], 12)
				);
				for (let i = 0; i < 24; i++) {
					const a = (i / 24) * Math.PI * 2;
					box(
						'plating',
						out(-0.028),
						y + Math.cos(a) * r,
						z + Math.sin(a) * r,
						0.076,
						0.012,
						0.012,
						0,
						true
					);
				}
				for (let i = 0; i < 8; i++) {
					const a = (i / 8) * Math.PI * 2;
					box(
						'trim',
						out(0.021),
						y + Math.cos(a) * r * 0.5,
						z + Math.sin(a) * r * 0.5,
						0.008,
						0.01,
						0.01,
						0,
						true
					);
				}
				link([0, y, z], [out(-0.06), y, z], 0.016, 'plating');
			}
			box('nozzles', 0.1, -0.55, -0.165, 0.05, 0.17, 0.17, 0.04);

			// On the roof: air conditioning, hatches, a dish, and a rack with the luggage nobody unpacked.
			const roof = 0.22;
			box('trim', 0, 0.42, roof + 0.026, 0.17, 0.2, 0.05, 0.014);
			box('plating', 0, 0.312, roof + 0.024, 0.13, 0.012, 0.03);
			ribs(k, 'nozzles', 0, [0.34, 0.48], roof + 0.052, 0.13, 0.004, 8, 0.008);
			for (const [y, x] of [
				[0.66, 0],
				[0, 0.1]
			]) {
				box('plating', x, y, roof + 0.006, 0.09, 0.09, 0.014, 0.003);
				box('glass', x, y, roof + 0.018, 0.076, 0.076, 0.014, 0.005);
			}
			for (const x of [0.145]) {
				link([x, -0.22, roof + 0.05], [x, -0.8, roof + 0.05], 0.0055, 'trim');
				for (let i = 0; i < 6; i++) {
					const y = -0.23 - i * 0.112;
					link([x, y, roof], [x, y, roof + 0.05], 0.005, 'trim');
				}
			}
			for (let i = 0; i < 8; i++)
				box('trim', 0, -0.24 - i * 0.076, roof + 0.012, 0.29, 0.008, 0.006);
			for (const [x, y, w, l, h, color] of [
				[-0.07, -0.33, 0.11, 0.15, 0.06, 'otherCrates'],
				[0.07, -0.31, 0.1, 0.11, 0.075, 'crates'],
				[0.065, -0.45, 0.11, 0.11, 0.05, 'plating'],
				[-0.075, -0.49, 0.1, 0.12, 0.045, 'accent'],
				[-0.07, -0.65, 0.1, 0.15, 0.055, 'hull']
			] as const) {
				const z = roof + 0.015 + h / 2;
				parts.push(
					block(color, [x, y, z], [w, l, h], { bevel: 0.01 }),
					...[-0.28, 0.28].map((s) =>
						block('nozzles', [x, y + s * l, z], [w + 0.004, 0.01, h + 0.004], {
							bevel: 0.01,
							closeUp: true
						})
					),
					block('trim', [x, y, z + h / 2], [w * 0.36, 0.012, 0.012], { closeUp: true })
				);
			}
			// A board tied on across the top, longer than it should be.
			parts.push(
				...drum(
					[0.085, roof + 0.075],
					[
						[-0.52, 0.006],
						[-0.6, 0.038],
						[-0.74, 0.044],
						[-0.92, 0.034],
						[-0.97, 0.01]
					],
					0.16
				)
					.body('crates')
					.map((part) => ({ ...part, mirror: false })),
				beam('trim', [-0.11, 0.17, roof], [-0.11, 0.17, roof + 0.07], 0.007),
				...drum(
					[-0.11, roof + 0.09],
					[
						[0.215, 0.066],
						[0.2, 0.055],
						[0.18, 0.03],
						[0.172, 0.01]
					]
				)
					.body('trim', { front: 0.94, depth: 0.03 })
					.map((part) => ({ ...part, mirror: false })),
				beam('crates', [-0.11, 0.19, roof + 0.09], [-0.11, 0.245, roof + 0.09], 0.004),
				mast([0.13, 0.6, roof], 0.2),
				mast([-0.15, 0.78, roof], 0.12)
			);

			// The back: a window, a ladder, the spare wheel, lights and a bumper.
			box('trim', 0.01, -0.931, 0.13, 0.16, 0.008, 0.09, 0.003);
			parts.push(
				...panes([-0.07, -0.936, 0.092], [0.09, -0.936, 0.092], [0, 0, 0.076], [2, 1], {
					gap: 0.08,
					dark: 0
				}),
				beam('trim', [-0.11, -0.965, -0.12], [-0.11, -0.965, 0.25], 0.006),
				beam('trim', [-0.17, -0.965, -0.12], [-0.17, -0.965, 0.25], 0.006),
				...Array.from({ length: 7 }, (_, i) =>
					block('trim', [-0.14, -0.965, -0.09 + i * 0.05], [0.06, 0.008, 0.008])
				),
				{
					ring: 0.062,
					tube: [0.044, 0.05],
					at: [0.03, -0.96, -0.01],
					color: 'nozzles',
					round: true
				},
				block('crates', [0.03, -0.972, -0.01], [0.088, 0.03, 0.088], { round: true }),
				block('hull', [0.03, -0.99, -0.01], [0.052, 0.008, 0.052], { round: true })
			);
			box('trim', 0, -0.955, -0.135, 0.4, 0.034, 0.03, 0.008);
			for (const [z, color] of [
				[0.05, 'leftLight'],
				[0.016, 'crates'],
				[-0.018, 'windows']
			] as const) {
				box('plating', 0.176, -0.932, z, 0.032, 0.012, 0.034, 0.003);
				parts.push({
					color,
					at: [0.176, -0.938, z],
					size: [0.024, 0.008, 0.026],
					light: 'steady',
					mirror: true
				});
			}
			for (const [x, w, color] of [
				[-0.06, 0.05, 'accent'],
				[0.0, 0.04, 'crates'],
				[0.058, 0.056, 'hull'],
				[0.13, 0.044, 'otherCrates']
			] as const)
				parts.push(block(color, [x, -0.9725, -0.134], [w, 0.003, 0.018]));

			// Two sheets from each side to an engine pod, with mesh across the gap between them.
			const inner = 0.415;
			const sheets: [Point, Point][] = [
				[
					[WIDE - 0.02, 0, 0.2],
					[inner, 0, 0.178]
				],
				[
					[WIDE - 0.02, 0, 0.046],
					[inner, 0, 0.106]
				]
			];
			const [fore, aft] = [-0.235, -0.8];
			for (const [i, [root, end]] of sheets.entries()) {
				const spot = (u: number, y: number, lift: number): Point => {
					const [x, , z] = between(root, end, u);
					return [x, y, z + lift];
				};
				const way = i ? -1 : 1;
				const piece = (color: Paint, [a, b]: Span, [c, d]: Span, lift: number, more = {}) => {
					const at = (z: number): Point[] => [
						spot(a, c, z),
						spot(b, c, z),
						spot(b, d, z),
						spot(a, d, z)
					];
					parts.push(
						solid(color, at(0), at(way * lift), { ...MIRROR, surface: undefined, ...more })
					);
				};
				piece('hull', [0, 1], [aft, fore], 0.011);
				piece('hull', [0, 1], [aft, fore], -0.006);
				parts.push(
					beam(
						'hull',
						spot(0, fore, way * 0.0025),
						spot(1, fore, way * 0.0025),
						0.0095,
						0.0095,
						MIRROR
					),
					beam(
						'hull',
						spot(0, aft, way * 0.0025),
						spot(1, aft, way * 0.0025),
						0.0095,
						0.0095,
						MIRROR
					)
				);
				for (const [n, y] of [-0.33, -0.43, -0.53, -0.63, -0.73].entries()) {
					piece('hull', [0.16, 0.88], [y - 0.045, y + 0.045], 0.0135, { closeUp: true });
					piece(n % 2 ? 'trim' : 'plating', [0.28, 0.42], [y - 0.02, y + 0.02], 0.0165, {
						closeUp: true
					});
					piece('hull', [0.56, 0.62], [y - 0.03, y + 0.01], 0.018, { closeUp: true });
					piece('hull', [0.7, 0.76], [y - 0.03, y + 0.01], 0.018, { closeUp: true });
				}
			}
			const gap = (x: number): Span => {
				const u = (x - sheets[0][0][0]) / (inner - sheets[0][0][0]);
				return [between(...sheets[1], u)[2], between(...sheets[0], u)[2]];
			};
			const [left, right] = [WIDE, inner];
			for (const [y, way] of [
				[fore - 0.014, 1],
				[aft + 0.014, -1]
			]) {
				const corner = (x: number, end: 0 | 1, at: number): Point => [x, at, gap(x)[end]];
				const wall = (at: number) => [
					corner(left, 0, at),
					corner(right, 0, at),
					corner(right, 1, at),
					corner(left, 1, at)
				];
				parts.push(solid('nozzles', wall(y - way * 0.02), wall(y - way * 0.008), MIRROR));
				for (let i = 1; i < 18; i++) {
					const x = left + ((right - left) * i) / 18;
					const near = { ...MIRROR, closeUp: i % 3 !== 0 };
					parts.push(beam('trim', corner(x, 0, y), corner(x, 1, y), 0.0013, 0.0013, near));
				}
				for (let i = 0; i < 13; i++) {
					const z = 0.056 + i * 0.0115;
					const near = { ...MIRROR, closeUp: i % 3 !== 0 };
					const low = z < 0.106 ? left + ((z - 0.046) / 0.06) * (right - left) : right;
					const high = z > 0.178 ? left + ((0.2 - z) / 0.022) * (right - left) : right;
					const end = Math.min(low, high, right);
					if (end > left + 0.01)
						parts.push(beam('trim', [left, y, z], [end, y, z], 0.0013, 0.0013, near));
				}
			}

			// The pods: an intake with a grille, a ribbed collar, and a bell in an oval housing.
			const ridges = Array.from({ length: 11 }, (_, i) => -0.655 - i * 0.0115);
			parts.push(
				podSkin('hull', [
					[-0.16, 0.088, 0.05],
					[-0.16, 0.088, 0.05],
					[-0.3, 0.09, 0.052],
					[-0.3, 0.09, 0.052],
					[-0.303, 0.085, 0.047],
					[-0.311, 0.085, 0.047],
					[-0.314, 0.09, 0.052],
					[-0.314, 0.09, 0.052],
					[-0.64, 0.088, 0.05]
				]),
				podSkin('crates', [
					[-0.14, 0.066, 0.034],
					[-0.116, 0.071, 0.039],
					[-0.116, 0.071, 0.039],
					[-0.112, 0.078, 0.044],
					[-0.116, 0.086, 0.05],
					[-0.124, 0.091, 0.053],
					[-0.16, 0.091, 0.053],
					[-0.16, 0.091, 0.053],
					[-0.16, 0.084, 0.046]
				]),
				podSkin('nozzles', [
					[-0.138, 0.0001, 0.0001],
					[-0.138, 0.07, 0.038]
				]),
				podSkin('nozzles', [
					[-0.64, 0.088, 0.05],
					[-0.64, 0.088, 0.05],
					[-0.79, 0.088, 0.05],
					[-0.79, 0.088, 0.05],
					[-0.79, 0.0001, 0.0001]
				]),
				...ridges.map((y) =>
					podSkin('otherCrates', [
						[y + 0.0042, 0.086, 0.048],
						[y + 0.003, 0.095, 0.057],
						[y + 0.003, 0.095, 0.057],
						[y - 0.003, 0.095, 0.057],
						[y - 0.003, 0.095, 0.057],
						[y - 0.0042, 0.086, 0.048]
					])
				),
				podSkin('hull', [
					[-0.785, 0.0001, 0.0001],
					[-0.785, 0.084, 0.046],
					[-0.785, 0.084, 0.046],
					[-0.815, 0.082, 0.045],
					[-0.845, 0.068, 0.041],
					[-0.872, 0.064, 0.039],
					[-0.872, 0.064, 0.039]
				]),
				podSkin('trim', [
					[-0.868, 0.05, 0.03],
					[-0.872, 0.078, 0.046],
					[-0.872, 0.078, 0.046],
					[-0.985, 0.085, 0.052],
					[-0.99, 0.084, 0.051],
					[-0.99, 0.08, 0.047],
					[-0.985, 0.078, 0.045],
					[-0.985, 0.078, 0.045],
					[-0.93, 0.074, 0.042]
				]),
				podSkin('nozzles', [
					[-0.935, 0.076, 0.044],
					[-0.935, 0.0001, 0.0001]
				]),
				...[
					{
						color: 'trim',
						rows: [
							[-0.935, 0.045],
							[-0.984, 0.045],
							[-0.984, 0.045],
							[-0.986, 0.043],
							[-0.984, 0.041],
							[-0.984, 0.041],
							[-0.967, 0.031],
							[-0.95, 0.023]
						]
					},
					{
						color: 'nozzles',
						rows: [
							[-0.95, 0.0235],
							[-0.944, 0.0001]
						]
					}
				].map(({ color, rows }) =>
					podSkin(
						color as Paint,
						rows.map(([y, r]) => [y, r, r])
					)
				),
				...Array.from({ length: 10 }, (_, i) => {
					const a = (i / 10) * Math.PI * 2;
					const at = (y: number, r: number): Point => [
						POD.x + Math.cos(a) * r,
						y,
						POD.z + Math.sin(a) * r
					];
					return beam('plating', at(-0.982, 0.0395), at(-0.953, 0.0245), 0.0008, 0.0006, {
						...MIRROR,
						closeUp: true
					});
				})
			);
			for (let i = -6; i <= 6; i++) {
				const x = i * 0.0098;
				const h = 0.034 * Math.sqrt(1 - Math.max(0, (Math.abs(x) - 0.032) / 0.034) ** 2);
				box('trim', POD.x + x, -0.126, POD.z, 0.0022, 0.005, h * 2, 0, i % 3 !== 0);
			}
			for (let i = -3; i <= 3; i++) {
				const z = i * 0.0092;
				const w = 0.032 + Math.sqrt(0.034 ** 2 - z ** 2);
				box('trim', POD.x, -0.126, POD.z + z, w * 2, 0.005, 0.0022, 0, i % 3 !== 0);
			}
			for (let i = -8; i <= 8; i++) {
				const x = i * 0.0085;
				if (Math.abs(x) < 0.04) continue;
				const h = 0.042 * Math.sqrt(1 - Math.max(0, (Math.abs(x) - 0.034) / 0.042) ** 2);
				box('plating', POD.x + x, -0.944, POD.z, 0.003, 0.012, h * 2, 0, true);
			}

			// Hatches, a spine and a strap on each pod.
			box('hull', POD.x, -0.47, POD.z + 0.051, 0.05, 0.24, 0.01, 0.004);
			box('plating', POD.x, -0.47, POD.z + 0.057, 0.026, 0.19, 0.004, 0.001);
			ribs(k, 'trim', POD.x, [-0.56, -0.38], POD.z + 0.06, 0.024, 0.003, 9, 0.006, true);
			box('hull', POD.x, -0.235, POD.z + 0.051, 0.07, 0.07, 0.006, 0.002);
			box('trim', POD.x + 0.02, -0.235, POD.z + 0.055, 0.01, 0.03, 0.004, 0, true);
			box('plating', POD.x, -0.45, POD.z - 0.052, 0.06, 0.28, 0.01, 0.004);
			ribs(k, 'nozzles', POD.x, [-0.57, -0.33], POD.z - 0.058, 0.05, 0.004, 9, 0.01, true);

			for (const [y, l] of [
				[-0.235, 0.11],
				[-0.39, 0.13],
				[-0.55, 0.13]
			]) {
				box('nozzles', POD.x - 0.0885, y, POD.z + 0.02, 0.004, l + 0.006, 0.026, 0, true);
				box('hull', POD.x - 0.089, y, POD.z + 0.02, 0.006, l, 0.02, 0.002, true);
			}
			box('nozzles', POD.x + 0.089, -0.245, POD.z, 0.004, 0.09, 0.034);
			ribs(k, 'trim', POD.x + 0.091, [-0.285, -0.205], POD.z, 0.005, 0.032, 7, 0.004, true);
			for (const y of [-0.332, -0.632]) {
				parts.push(
					podSkin('trim', [
						[y + 0.004, 0.088, 0.05],
						[y + 0.003, 0.092, 0.054],
						[y + 0.003, 0.092, 0.054],
						[y - 0.003, 0.092, 0.054],
						[y - 0.003, 0.092, 0.054],
						[y - 0.004, 0.088, 0.05]
					])
				);
			}
			for (let i = 0; i < 10; i++) {
				const a = ((i + 0.5) / 10) * Math.PI * 2;
				const flat = Math.sign(Math.cos(a)) * 0.0315;
				box(
					'plating',
					POD.x + flat + Math.cos(a) * 0.0475,
					-0.878,
					POD.z + Math.sin(a) * 0.0475,
					0.006,
					0.007,
					0.006,
					0.001,
					true
				);
			}
			// Feet where the sheets meet the van, and a fuel line along the lower ones.
			for (const y of [-0.3, -0.52, -0.74]) {
				box('trim', WIDE + 0.012, y, 0.2, 0.034, 0.05, 0.022, 0.004);
				box('plating', WIDE + 0.016, y, 0.212, 0.014, 0.03, 0.006, 0.001, true);
				box('trim', WIDE + 0.01, y, 0.036, 0.026, 0.05, 0.02, 0.004);
			}
			link([WIDE, -0.6, 0.028], [inner - 0.03, -0.6, 0.083], 0.0055, 'plating');
			link([WIDE, -0.62, 0.028], [inner - 0.03, -0.62, 0.083], 0.004, 'crates');

			// Flat wings on out from the pods, with the van's stripes carried across them.
			parts.push(
				wingPart('hull', [0, 0.85]),
				wingPart('faction', [0.85, 1]),
				wingPart('trim', [0, 0.045], [0, 1], 0.004),
				wingPart('crates', [0.09, 0.15], [0, 1], 0.0014),
				...[0.17, 0.195, 0.22, 0.245].map((at) =>
					wingPart('otherCrates', [at, at + 0.011], [0, 1], 0.0014)
				),
				wingPart('nozzles', [0.3, 0.8], [0.735, 0.75], 0.0008),
				wingPart('hull', [0.31, 0.545], [0.765, 0.985], 0.0016),
				wingPart('hull', [0.555, 0.79], [0.765, 0.985], 0.0016),
				wingPart('hull', [0.3, 0.52], [0.14, 0.4], 0.0014, { closeUp: true }),
				wingPart('hull', [0.53, 0.8], [0.14, 0.4], 0.0014, { closeUp: true }),
				wingPart('hull', [0.3, 0.66], [0.43, 0.7], 0.0014, { closeUp: true }),
				wingPart('plating', [0.68, 0.79], [0.45, 0.68], 0.0014, { closeUp: true })
			);
			for (const span of [0.34, 0.4, 0.46, 0.57, 0.63, 0.69])
				parts.push(
					wingPart('plating', [span, span + 0.03], [0.17, 0.2], 0.0019, { closeUp: true }),
					wingPart('plating', [span, span + 0.008], [0.9, 0.95], 0.0024, { closeUp: true })
				);

			// Underneath: chassis rails, a drive shaft, tanks, an exhaust and four lifters.
			const floor = -0.155;
			box('plating', 0, 0.02, floor, 0.36, 1.78, 0.02);
			box('nozzles', 0.075, 0.02, floor - 0.022, 0.026, 1.76, 0.032, 0.003);
			for (let i = 0; i < 9; i++)
				box('nozzles', 0, 0.82 - i * 0.2, floor - 0.02, 0.32, 0.022, 0.022);
			box('plating', 0, 0.6, floor - 0.026, 0.11, 0.24, 0.05, 0.016);
			box('trim', 0, 0.6, floor - 0.054, 0.08, 0.17, 0.012, 0.004);
			parts.push(
				beam('trim', [0, 0.48, floor - 0.024], [0, -0.55, floor - 0.02], 0.011),
				block('plating', [0, -0.55, floor - 0.016], [0.07, 0.08, 0.07], { round: true }),
				block('trim', [-0.13, 0.12, floor - 0.032], [0.05, 0.34, 0.05], { round: true }),
				beam('trim', [-0.13, 0.46, floor - 0.03], [-0.13, -0.92, floor - 0.03], 0.009),
				block('hull', [0.13, 0.1, floor - 0.036], [0.08, 0.36, 0.05], { bevel: 0.012 }),
				block('otherCrates', [0.13, -0.24, floor - 0.036], [0.08, 0.24, 0.05], { bevel: 0.012 })
			);
			for (const y of [0.38, -0.32]) {
				facing('plating', 0.15, y, floor - 0.02, 0.06, 0.06);
				box('windows', 0.15, y, floor - 0.054, 0.03, 0.036, 0.006);
			}
			clutter(k, 433, [0.02, 0.15], [-0.86, 0.84], floor - 0.01, 0.022, 22, -1);
			parts.push(...lamps(TIP.x + 0.006, -0.76, TIP.z, 0.5));
			return {
				parts,
				engines: pair(POD.x, -0.951, POD.z).map((at) => ({ at, radius: 0.023 })),
				hardpoints: {
					guns: pair(0.78, -0.48, 0.168),
					turrets: pair(POD.x, -0.47, POD.z + 0.058).reverse(),
					size: 0.075
				}
			};
		}
	}
};
