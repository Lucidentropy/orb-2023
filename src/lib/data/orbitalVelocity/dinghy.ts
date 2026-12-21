import type { ModelPart } from '$lib/types/orbitalVelocity';
import type { frameKit } from './facetShips';
import { form, hose } from './hullForms';
import { clutter, ribs, type Span } from './kitParts';
import { block, mast, MIRROR } from './shipParts';
import { add, beam, cross, minus, sheet, solid, unit, type Paint, type Point } from './solidParts';
import { disc } from './structures';

const CLOTH = { surface: 'rough' } as const;
/** How many cells each float is sewn into. */
const CELLS = 14;

/** A spot along the middle of a float, which goes around the boat like a rounded box. */
function around(share: number, z: number, wide: number, long: number): Point {
	const angle = share * Math.PI * 2 - Math.PI / 2;
	const bent = (value: number) => Math.sign(value) * Math.abs(value) ** 0.68;
	return [bent(Math.cos(angle)) * wide, 0.06 + bent(Math.sin(angle)) * long, z];
}

/** An inflated float, pinched in at each seam, with a strap around every one. */
function float(color: Paint, z: number, wide: number, long: number, r: number): ModelPart[] {
	const count = CELLS * 6;
	const ring = (share: number, size: number, sides: number): Point[] => {
		const middle = around(share, z, wide, long);
		const along = unit(
			minus(around(share + 0.004, z, wide, long), around(share - 0.004, z, wide, long))
		);
		const side = unit(cross([0, 0, 1], along));
		const up = cross(along, side);
		return Array.from({ length: sides + 1 }, (_, i) => {
			const a = ((i % sides) / sides) * Math.PI * 2;
			return add(add(middle, side, Math.cos(a) * size), up, Math.sin(a) * size);
		});
	};
	const pinch = (share: number) => 0.9 + 0.1 * Math.abs(Math.sin(share * CELLS * Math.PI)) ** 0.45;
	return [
		{
			color,
			skin: Array.from({ length: count + 1 }, (_, i) =>
				ring((i % count) / count, r * pinch(i / count), 16)
			),
			...CLOTH
		},
		...Array.from({ length: CELLS }, (_, i): ModelPart => {
			const at = i / CELLS;
			return {
				color: i % 2 ? 'crates' : 'plating',
				skin: [-0.005, -0.004, 0.004, 0.005].map((off, n) =>
					ring(at + off, r * (n % 3 ? 0.95 : 0.88), 16)
				)
			};
		})
	];
}

/** The Dinghy: two stacked floats, a tent over inflated arches, and everything a crew needs for a week. */
export function dinghyBoat(k: ReturnType<typeof frameKit>): void {
	const { parts, box, link } = k;
	const [wide, long] = [0.35, 0.72];
	parts.push(
		...float('hull', -0.13, wide, long, 0.15),
		...float('trim', 0.1, wide * 0.97, long * 0.97, 0.128)
	);

	// The tent. Its cloth sags between the arches that hold it up.
	const tent = form([
		[0.68, 0.06, 0.2, 0.1, 0.02, 0.9],
		[0.6, 0.2, 0.32, 0.1, 0.02, 0.84],
		[0.44, 0.31, 0.47, 0.1, 0.02, 0.8],
		[0.26, 0.315, 0.455, 0.1, 0.02, 0.8],
		[0.08, 0.33, 0.51, 0.1, 0.02, 0.8],
		[-0.1, 0.315, 0.46, 0.1, 0.02, 0.8],
		[-0.28, 0.31, 0.48, 0.1, 0.02, 0.8],
		[-0.46, 0.2, 0.34, 0.1, 0.02, 0.84],
		[-0.54, 0.06, 0.2, 0.1, 0.02, 0.9]
	]);
	const over = (y: number, lift: number, from = -4, to = 184) =>
		Array.from({ length: 13 }, (_, i) => tent.on(y, from + ((to - from) * i) / 12, lift));
	parts.push(...tent.body('hull', {}, CLOTH));
	for (const y of [0.44, 0.08, -0.28]) {
		parts.push(hose('crates', over(y, 0.012), 0.034, CLOTH));
		for (const angle of [30, 62, 118, 150])
			parts.push(tent.plate('plating', [y - 0.045, y + 0.045], [angle - 3, angle + 3], 0.05));
	}
	for (const angle of [90, 48, 132])
		parts.push(
			hose(
				angle === 90 ? 'plating' : 'trim',
				[0.6, 0.44, 0.26, 0.08, -0.1, -0.28, -0.46].map((y) => tent.on(y, angle, 0.01)),
				angle === 90 ? 0.02 : 0.009,
				{}
			)
		);
	// Reflective tape, and seams where the panels are welded.
	for (const [a, b] of [
		[0.3, 0.36],
		[-0.06, 0],
		[-0.2, -0.14]
	])
		parts.push(tent.patch('trim', [a, b], [66, 80], 0.005, { ...MIRROR, gloss: 0.8 }));
	for (const y of [0.35, 0.17, -0.01, -0.19]) parts.push(tent.seam(y, [0, 180]));

	// Round vinyl windows, with a flap rolled up above each.
	for (const y of [0.26, -0.1]) {
		const [x, , z] = tent.on(y, 27, 0);
		const out = unit([0.85, 0, 0.52]);
		const up = unit(cross([0, 1, 0], minus([0, 0, 0], out)));
		const pane = (r: number, lift: number): Point[] =>
			Array.from({ length: 16 }, (_, i) => {
				const a = (i / 16) * Math.PI * 2;
				return add(add([x, y + Math.cos(a) * r, z], up, Math.sin(a) * r), out, lift);
			});
		parts.push(
			solid('plating', pane(0.082, -0.03), pane(0.078, 0.02), MIRROR),
			solid('crates', pane(0.066, 0), pane(0.064, 0.024), MIRROR),
			solid('windows', pane(0.054, 0), pane(0.054, 0.027), { ...MIRROR, light: 'steady' })
		);
		for (let i = 0; i < 8; i++) {
			const bolt = pane(0.074, 0.022)[i * 2];
			parts.push(block('trim', bolt, [0.01, 0.01, 0.01], { ...MIRROR, closeUp: true }));
		}
		const roll = tent.on(y, 47, 0.024);
		link([roll[0], y - 0.08, roll[2]], [roll[0], y + 0.08, roll[2]], 0.021, 'crates');
		for (const s of [-0.05, 0.05])
			box('plating', roll[0], y + s, roll[2], 0.05, 0.012, 0.05, 0.008, true);
	}

	// A clear dome to look out of, on a collar in the roof.
	const dome: Span = [0, 0.26];
	const top = tent.on(0.26, 90)[2] - 0.01;
	parts.push(
		...disc('plating', dome, 0.115, [top - 0.02, top + 0.03], { sides: 18 }),
		...disc('trim', dome, 0.104, [top + 0.028, top + 0.04], { sides: 18, inner: 0.86 })
	);
	const level = (r: number, z: number): Point[] =>
		Array.from({ length: 18 }, (_, i) => {
			const a = (i / 18) * Math.PI * 2;
			return [Math.cos(a) * r, dome[1] + Math.sin(a) * r, top + z];
		});
	const bows = [level(0.09, 0.03), level(0.084, 0.062), level(0.06, 0.092), level(0.022, 0.108)];
	for (let i = 1; i < bows.length; i++) {
		parts.push(solid('glass', bows[i - 1], bows[i], { gloss: 1 }));
		for (let n = 0; n < 18; n += 3) parts.push(beam('trim', bows[i - 1][n], bows[i][n], 0.005));
	}
	parts.push(...disc('plating', dome, 0.026, [top + 0.104, top + 0.114], { sides: 10 }));

	// The way in, at the bow: a zipped door with its flap tied back, and a step to climb up on.
	parts.push(
		tent.plate('plating', [0.5, 0.64], [58, 122], 0.012),
		tent.plate('crates', [0.515, 0.625], [63, 117], 0.018),
		tent.patch('nozzles', [0.51, 0.63], [88.4, 91.6], 0.021),
		tent.plate('trim', [0.56, 0.574], [84, 96], 0.03)
	);
	for (const y of [0.53, 0.55, 0.59, 0.61])
		parts.push(tent.patch('trim', [y, y + 0.004], [86, 94], 0.022));
	box('plating', 0, 0.84, -0.09, 0.3, 0.13, 0.04, 0.016);
	ribs(k, 'trim', 0, [0.79, 0.89], -0.067, 0.26, 0.01, 5, 0.01);
	box('crates', 0.14, 0.84, -0.06, 0.026, 0.12, 0.02, 0.006);
	for (const x of [0.09]) {
		link([x, 0.89, -0.09], [x, 0.93, -0.32], 0.007, 'crates');
		for (const z of [-0.15, -0.22, -0.29])
			box('trim', 0, 0.9 + (-0.09 - z) * 0.17, z, 0.2, 0.022, 0.014, 0.004);
	}

	// Grab lines looped around the outside, from patch to patch.
	const grips = CELLS * 2;
	for (const [z, w, r] of [
		[0.1, wide * 0.97, 0.128],
		[-0.13, wide, 0.15]
	])
		for (let i = 0; i < grips; i++) {
			const spot = (share: number, drop: number): Point => {
				const at = around(share, z, w, long * (w / wide));
				const out = unit([at[0], (at[1] - 0.06) * 0.5, 0]);
				return add(add(at, out, r + 0.012), [0, 0, -drop]);
			};
			const [a, b, c] = [
				spot((i + 0.25) / grips, 0),
				spot((i + 0.75) / grips, 0.034),
				spot((i + 1.25) / grips, 0)
			];
			parts.push(
				beam('crates', a, b, 0.0065),
				beam('crates', b, c, 0.0065),
				block('plating', a, [0.03, 0.03, 0.024], { bevel: 0.006 })
			);
		}

	// Kit strapped along both sides: survival packs, a paddle, water and a coiled line.
	for (const [y, color, l] of [
		[0.42, 'crates', 0.15],
		[0.19, 'otherCrates', 0.12],
		[-0.33, 'crates', 0.17]
	] as const) {
		box(color, 0.36, y, 0.245, 0.12, l, 0.075, 0.018);
		box('plating', 0.36, y, 0.285, 0.09, l * 0.7, 0.014, 0.005);
		for (const s of [-0.3, 0.3]) {
			box('nozzles', 0.36, y + s * l, 0.247, 0.126, 0.014, 0.082, 0.018);
			box('trim', 0.405, y + s * l, 0.28, 0.022, 0.02, 0.018, 0.003, true);
		}
		box('trim', 0.422, y, 0.245, 0.004, l * 0.34, 0.03);
	}
	link([0.43, 0.02, 0.215], [0.43, -0.2, 0.215], 0.009, 'trim');
	box('crates', 0.43, 0.06, 0.215, 0.05, 0.11, 0.012, 0.004);
	parts.push(
		{
			ring: 0.045,
			tube: [0.022, 0.03],
			at: [0.36, 0.05, 0.25],
			color: 'crates',
			round: true,
			mirror: true
		},
		{
			ring: 0.028,
			tube: [0.016, 0.026],
			at: [0.36, 0.05, 0.25],
			color: 'trim',
			round: true,
			mirror: true
		}
	);

	// Air: two bottles that fill the floats, with hoses and valves.
	const round = { ...MIRROR, round: true };
	parts.push(
		block('otherCrates', [0.2, -0.76, -0.02], [0.1, 0.24, 0.1], round),
		block('trim', [0.2, -0.625, -0.02], [0.05, 0.05, 0.05], round),
		...[-0.69, -0.83].map((y) => block('plating', [0.2, y, -0.02], [0.112, 0.022, 0.112], round)),
		hose(
			'nozzles',
			[
				[0.2, -0.6, -0.02],
				[0.26, -0.57, 0.08],
				[0.3, -0.52, 0.2],
				[0.34, -0.46, 0.22]
			],
			0.012,
			MIRROR
		)
	);

	// Solar cells on the roof, and a pack for the drogue behind them.
	for (const y of [-0.02, -0.17]) {
		const corners = [
			tent.on(y - 0.055, 70, 0.012),
			tent.on(y - 0.055, 52, 0.012),
			tent.on(y + 0.055, 52, 0.012),
			tent.on(y + 0.055, 70, 0.012)
		];
		parts.push(sheet('plating', corners, 0.012, MIRROR));
		for (let i = 0; i < 3; i++) {
			const [a, b] = [y - 0.048 + i * 0.034, y - 0.02 + i * 0.034];
			parts.push(tent.patch('glass', [a, b], [54, 68], 0.021, { ...MIRROR, gloss: 1 }));
		}
	}
	const back = tent.on(-0.4, 90)[2];
	box('crates', 0, -0.42, back, 0.2, 0.12, 0.08, 0.02);
	for (const x of [0.06]) box('nozzles', x, -0.42, back + 0.002, 0.016, 0.126, 0.086, 0.02);

	// A strobe, a radar reflector and an aerial.
	const crown = tent.on(-0.1, 90)[2];
	parts.push(
		mast([0, -0.1, crown], 0.17),
		block('plating', [0, -0.1, crown + 0.17], [0.036, 0.036, 0.02], { bevel: 0.006 }),
		{ color: 'crates', at: [0, -0.1, crown + 0.192], size: [0.03, 0.03, 0.03], light: 'blink' },
		mast([0.13, -0.28, 0.45], 0.26),
		beam('trim', [-0.13, -0.28, 0.45], [-0.13, -0.28, 0.58], 0.006)
	);
	for (const [w, l, h] of [
		[0.1, 0.1, 0.006],
		[0.006, 0.1, 0.1],
		[0.1, 0.006, 0.1]
	])
		parts.push(block('trim', [-0.13, -0.28, 0.62], [w, l, h], { gloss: 0.8 }));

	// Underneath: a stiff floor, ballast bags and four small thrusters.
	box('plating', 0, 0.06, -0.21, 0.52, 1.12, 0.05, 0.016);
	ribs(k, 'nozzles', 0, [-0.46, 0.58], -0.24, 0.5, 0.018, 9, 0.026);
	box('crates', 0, 0.06, -0.246, 0.07, 1.02, 0.02, 0.006);
	for (const y of [0.42, 0.06, -0.3]) {
		const bag = (r: number, z: number): Point[] =>
			Array.from({ length: 8 }, (_, i) => {
				const a = ((i + 0.5) / 8) * Math.PI * 2;
				return [0.23 + Math.cos(a) * r, y + Math.sin(a) * r * 1.2, z];
			});
		parts.push(
			solid('otherCrates', bag(0.088, -0.36), bag(0.066, -0.23), MIRROR),
			solid('otherCrates', bag(0.055, -0.39), bag(0.088, -0.36), MIRROR),
			solid('trim', bag(0.09, -0.33), bag(0.086, -0.312), MIRROR)
		);
	}
	clutter(k, 419, [0.04, 0.14], [-0.4, 0.5], -0.236, 0.036, 14, -1);
	for (const y of [0.58, -0.48]) {
		box('nozzles', 0.46, y * 0.86, -0.005, 0.07, 0.08, 0.07, 0.014);
		box('trim', 0.5, y * 0.86, -0.005, 0.02, 0.05, 0.04, 0.004);
	}

	// The drive sits in a cage bolted to a board across the stern.
	box('plating', 0, -0.72, 0, 0.36, 0.06, 0.34, 0.03);
	box('crates', 0, -0.752, 0.11, 0.2, 0.012, 0.03);
	for (const z of [-0.14, 0.14]) link([0.1, -0.74, z], [0.15, -0.95, z * 0.7], 0.012, 'trim');
	parts.push({ ring: 0.175, tube: [0.016, 0.022], at: [0, -0.95, 0], color: 'trim' });
}
