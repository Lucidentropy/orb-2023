import type { ModelPart, SolidPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import {
	block,
	bothSides,
	engineType,
	MIRROR,
	pair,
	plate,
	retroDrive,
	ribs,
	sideLights,
	windows,
	type ShipDesign
} from './shipParts';

type Paint = ModelPart['color'];
type Point = [number, number, number];
type Span = [number, number];
type More = Partial<Omit<SolidPart, 'low' | 'high' | 'color'>>;

const both = { ...MIRROR };
const fine = { closeUp: true };
const fineBoth = { ...MIRROR, closeUp: true };

const add = (a: Point, b: Point, share = 1): Point => [
	a[0] + b[0] * share,
	a[1] + b[1] * share,
	a[2] + b[2] * share
];
const minus = (a: Point, b: Point) => add(a, b, -1);
const between = (a: Point, b: Point, share: number) => add(a, minus(b, a), share);
const blend = (a: number, b: number, share: number) => a + (b - a) * share;
const cross = (a: Point, b: Point): Point => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
const unit = (a: Point): Point => add([0, 0, 0], a, 1 / (Math.hypot(...a) || 1));

/** Bone and hide have no panels, unlike the metal. */
const solid = (color: Paint, low: Point[], high: Point[], more: More = {}): SolidPart => ({
	color,
	low,
	high,
	surface: color === 'crates' || color === 'otherCrates' ? 'rough' : undefined,
	...more
});

/** Four corners around a point, across the way from `a` to `b`: `w` to the sides, `h` up and down. */
function diamond(at: Point, a: Point, b: Point, w: number, h: number): Point[] {
	const along = unit(minus(b, a));
	const side = unit(cross(along, Math.abs(along[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1]));
	const up = cross(side, along);
	return [add(at, side, w), add(at, up, h), add(at, side, -w), add(at, up, -h)];
}

/** A sharp four-sided spike from `a` to a point at `b`. */
const spike = (color: Paint, a: Point, b: Point, w: number, h = w, more: More = {}) =>
	solid(color, diamond(a, a, b, w, h), [b, b, b, b], more);

const beam = (
	color: Paint,
	a: Point,
	b: Point,
	from: number,
	to = from,
	more: More = {},
	flat = 1
) => solid(color, diamond(a, a, b, from, from * flat), diamond(b, a, b, to, to * flat), more);

/** A flat piece through some corners, `thick` along the way it faces. */
function sheet(color: Paint, corners: Point[], thick: number, more: More = {}): SolidPart {
	const facing = unit(cross(minus(corners[1], corners[0]), minus(corners[2], corners[0])));
	return solid(
		color,
		corners.map((corner) => add(corner, facing, -thick / 2)),
		corners.map((corner) => add(corner, facing, thick / 2)),
		more
	);
}

/** Links that lie flat and stand up by turns, hanging `sag` below a straight line. */
function chain(a: Point, b: Point, sag: number, size: number, more: More = fineBoth): SolidPart[] {
	const count = Math.max(3, Math.round(Math.hypot(...minus(b, a)) / (size * 2.3)));
	const at = (i: number): Point => {
		const share = i / count;
		return add(between(a, b, share), [0, 0, -sag * 4 * share * (1 - share)]);
	};
	return Array.from({ length: count }, (_, i) =>
		beam('trim', at(i), at(i + 1), size * (i % 2 ? 0.75 : 0.3), undefined, more, i % 2 ? 0.4 : 2.5)
	);
}

/** A torn sheet of hide on spars that fan out from `root`, laced to them and scalloped between. */
function batWing(root: Point, tips: Point[], billow: number, size: number): ModelPart[] {
	const steps = 5;
	const parts: ModelPart[] = tips.flatMap((tip, i): ModelPart[] => {
		const joint = add(between(root, tip, 0.52), [0, 0, 0.012]);
		const out = unit(minus(tip, joint));
		return [
			beam('plating', root, joint, size, size * 0.8, both),
			beam('plating', joint, tip, size * 0.8, size * 0.45, both),
			spike('crates', tip, add(tip, out, size * 7), size * 0.8, undefined, both),
			spike('trim', joint, add(joint, [0.01, 0.012, size * 5]), size, undefined, both),
			beam(
				'faction',
				between(joint, tip, 0.78),
				between(joint, tip, 0.86),
				size * 1.15,
				undefined,
				both
			),
			...(i % 2 ? [] : chain(tip, add(tip, [0.012, -0.05, -0.035]), 0, 0.0045))
		];
	});
	for (let i = 0; i < tips.length - 1; i++) {
		const [a, b] = [tips[i], tips[i + 1]];
		const at = (share: number, out: number): Point => {
			const bow = 4 * share * (1 - share);
			const edge = between(between(a, b, share), root, bow * 0.24);
			const spot = between(root, edge, out);
			return add(spot, [0, 0, billow * bow * out]);
		};
		for (let step = 0; step < steps; step++) {
			const [from, to] = [step / steps, (step + 1) / steps];
			parts.push(
				sheet('otherCrates', [root, at(from, 0.55), at(to, 0.55)], 0.003, both),
				sheet(
					'otherCrates',
					[at(from, 0.55), at(from, 0.97), at(to, 0.97), at(to, 0.55)],
					0.003,
					both
				)
			);
		}
		for (const share of [0.28, 0.44, 0.6, 0.76, 0.9])
			for (const [near, far] of [
				[0, 0.09],
				[1, 0.91]
			])
				parts.push(
					beam(
						'crates',
						add(at(near, share), [0, 0, 0.006]),
						add(at(far, share), [0, 0, 0.004]),
						0.0028,
						0.0018,
						fineBoth
					)
				);
		// A mended tear down the middle.
		for (const share of [0.62, 0.7, 0.78])
			parts.push(
				beam(
					'crates',
					add(at(0.44, share), [0, 0, 0.004]),
					add(at(0.56, share + 0.02), [0, 0, 0.004]),
					0.0022,
					undefined,
					fineBoth
				)
			);
	}
	return parts;
}

/** Armor that leans out along the side, tallest at its ends, with horns, studs and a pair of eye holes. */
function rampart(
	[back, front]: Span,
	x: (y: number) => number,
	z: number,
	heights: number[],
	lean: number,
	rows: number
): ModelPart[] {
	const step = (front - back) / (heights.length - 1);
	const at = (y: number, up: number, out = 0): Point => [
		x(y) + up * lean + out,
		y,
		z + up - out * lean
	];
	const heightAt = (y: number) => {
		const i = Math.min(heights.length - 2, Math.max(0, Math.floor((y - back) / step)));
		return blend(heights[i], heights[i + 1], (y - back) / step - i);
	};
	const parts: ModelPart[] = [];
	for (let i = 0; i < heights.length - 1; i++) {
		const [y0, y1] = [back + i * step, back + (i + 1) * step];
		const face = (out: number, trim = 0) => [
			at(y0, -0.05, out),
			at(y1, -0.05, out),
			at(y1, heights[i + 1] - trim, out),
			at(y0, heights[i] - trim, out)
		];
		parts.push(
			solid(i % 2 ? 'hull' : 'plating', face(-0.012), face(0), both),
			beam('trim', at(y0, heights[i]), at(y1, heights[i + 1]), 0.0055, undefined, both),
			beam('plating', at(y0, -0.048, 0.004), at(y1, -0.048, 0.004), 0.009, undefined, both)
		);
		for (let row = 0; row < rows; row++) {
			const y = y0 + step * (row % 2 ? 0.72 : 0.38);
			const up = heightAt(y) * ((row + 0.4) / rows) - 0.012;
			parts.push(
				spike('trim', at(y, up), add(at(y, up, 0.026), [0, 0, 0.004]), 0.011, undefined, both)
			);
		}
	}
	const [low, high] = [heights[0], heights.at(-1)!];
	parts.push(
		spike(
			'hull',
			at(front - 0.012, high - 0.012),
			at(front + 0.05, high + 0.09),
			0.016,
			0.01,
			both
		),
		spike('hull', at(back + 0.012, low - 0.012), at(back - 0.055, low + 0.075), 0.016, 0.01, both),
		spike(
			'trim',
			at(front, -0.02),
			add(at(front, -0.02), [0.03, 0.08, 0.01]),
			0.012,
			undefined,
			both
		)
	);
	// The holes sit just off the armor on both sides, so they look cut through.
	const middle = blend(back, front, 0.74);
	for (const y of [middle, middle + 0.045]) {
		const hole = (out: number): Point[] =>
			[
				[0, 0.028],
				[0.014, 0.01],
				[0.011, -0.016],
				[-0.011, -0.016],
				[-0.014, 0.01]
			].map(([dy, up]) => at(y + dy, heightAt(y) * 0.62 + up, out));
		const rim = hole(0);
		parts.push(
			solid('nozzles', hole(-0.0135), hole(0.0015), both),
			...rim.map((corner, i) =>
				beam('trim', corner, rim[(i + 1) % rim.length], 0.0028, undefined, fineBoth)
			)
		);
	}
	return parts;
}

/** The great skull on the bow. Its face is on a slope, so it stares ahead and can be seen from above. */
function skull(): ModelPart[] {
	const size = 1.2;
	const [slopeY, slopeZ] = [Math.cos(0.62), Math.sin(0.62)];
	/** `u` across the face, `v` down it and `h` out of it. */
	const at = (u: number, v: number, h: number): Point => [
		u * size,
		0.615 + (v * slopeY + h * slopeZ) * size,
		0.16 + (h * slopeY - v * slopeZ) * size
	];
	const layers = (color: Paint, outline: Span[], levels: Span[], more: More = {}) => {
		const v0 = outline.reduce((sum, [, v]) => sum + v, 0) / outline.length;
		const u0 = more.mirror ? outline.reduce((sum, [u]) => sum + u, 0) / outline.length : 0;
		const ring = ([h, share]: Span) =>
			outline.map(([u, v]) => at(u0 + (u - u0) * share, v0 + (v - v0) * share, h));
		return levels.slice(1).map((level, i) => solid(color, ring(levels[i]), ring(level), more));
	};
	const cranium = bothSides([
		[0.036, -0.122],
		[0.078, -0.092],
		[0.104, -0.036],
		[0.1, 0.03],
		[0.076, 0.078]
	]);
	const forehead = bothSides([
		[0.03, -0.1],
		[0.066, -0.07],
		[0.084, -0.02],
		[0.03, 0.02]
	]);
	const muzzle = bothSides([
		[0.062, 0.066],
		[0.056, 0.118],
		[0.044, 0.156]
	]);
	const socket: Span[] = [
		[0.016, 0.03],
		[0.05, 0.006],
		[0.082, 0.004],
		[0.08, 0.04],
		[0.054, 0.062],
		[0.026, 0.056]
	];
	return [
		...layers('crates', cranium, [
			[-0.17, 0.3],
			[-0.135, 0.72],
			[-0.07, 1],
			[-0.015, 0.99],
			[0, 0.9]
		]),
		...layers('crates', forehead, [
			[-0.01, 1],
			[0.016, 0.82],
			[0.026, 0.5]
		]),
		...layers('crates', muzzle, [
			[-0.1, 0.86],
			[-0.02, 1],
			[0.006, 0.86]
		]),
		...layers(
			'nozzles',
			socket,
			[
				[-0.01, 1],
				[0.003, 1]
			],
			both
		),
		// Embers deep in the sockets, under brows that scowl.
		...layers(
			'windows',
			[
				[0.04, 0.034],
				[0.053, 0.022],
				[0.068, 0.027],
				[0.056, 0.043]
			],
			[
				[0, 1],
				[0.006, 0.6]
			],
			{ ...both, light: 'steady' }
		),
		beam('crates', at(0.008, 0.036, 0.012), at(0.096, -0.01, 0.006), 0.013, 0.008, both),
		spike('crates', at(0.088, -0.006, 0.004), at(0.126, -0.03, 0.004), 0.011, undefined, both),
		beam('crates', at(0.09, 0.034, -0.002), at(0.056, 0.084, 0.01), 0.013, 0.01, both),
		beam('crates', at(0.012, 0.04, 0.008), at(0.02, 0.092, 0.006), 0.008, 0.006, both),
		solid(
			'nozzles',
			[at(0.002, 0.064, 0), at(0.019, 0.102, 0), at(0.003, 0.096, 0)],
			[at(0.002, 0.064, 0.013), at(0.019, 0.102, 0.011), at(0.003, 0.096, 0.013)],
			both
		),
		// Iron straps over the crown, and a row of spikes down the middle of it.
		...[-0.5, 0.5].flatMap((side) => {
			const strap: Point[] = [
				at(side * 0.13, -0.07, 0.014),
				at(side * 0.11, -0.112, -0.035),
				at(side * 0.09, -0.112, -0.085),
				at(side * 0.06, -0.075, -0.15)
			];
			return strap
				.slice(1)
				.map((end, i) => beam('plating', strap[i], end, 0.012, undefined, {}, 0.6));
		}),
		beam('plating', at(0, -0.124, -0.062), at(0.084, -0.094, -0.066), 0.013, undefined, both, 0.7),
		beam('plating', at(0.084, -0.094, -0.066), at(0.108, -0.034, -0.068), 0.013, 0.01, both, 0.7),
		...(
			[
				[-0.075, 0.012],
				[-0.112, -0.025],
				[-0.12, -0.062],
				[-0.112, -0.1],
				[-0.085, -0.135]
			] as const
		).map(([v, h], i) =>
			spike('trim', at(0, v, h), at(0, v - 0.052, h + 0.045 - i * 0.012), 0.0085, 0.013)
		),
		...[-0.03, -0.1].map((h) =>
			spike('trim', at(0.076, -0.088, h), at(0.106, -0.13, h + 0.01), 0.007, undefined, both)
		),
		// Cracks across the crown, held shut with staples.
		...(
			[
				[-0.03, -0.09, -0.012, -0.06],
				[-0.012, -0.06, -0.032, -0.036],
				[-0.032, -0.036, -0.014, -0.012]
			] as const
		).map(([u0, v0, u1, v1]) =>
			beam('nozzles', at(u0, v0, 0.022), at(u1, v1, 0.026), 0.0035, undefined, fine)
		),
		...[-0.074, -0.046, -0.022].map((v) =>
			beam('trim', at(-0.036, v, 0.027), at(-0.008, v + 0.004, 0.028), 0.0028, undefined, fine)
		),
		block('nozzles', [0, 0.72, 0.02], [0.095, 0.05, 0.05]),
		...[0.007, 0.021, 0.035].map((u, i) =>
			spike(
				'crates',
				at(u, 0.146, -0.004),
				at(u * 1.12, 0.192 + (i % 2) * 0.012, -0.016),
				0.0068,
				0.008,
				both
			)
		),
		spike('trim', at(0.05, 0.134, -0.008), at(0.06, 0.216, -0.02), 0.009, undefined, both),
		// The lower jaw hangs open around the ram.
		beam('crates', at(0.084, 0.064, -0.05), [0.098, 0.7, -0.045], 0.014, 0.015, both),
		beam('crates', [0.098, 0.695, -0.045], [0.07, 0.8, -0.075], 0.015, 0.012, both),
		beam('crates', [0.07, 0.795, -0.074], [0.034, 0.83, -0.076], 0.012, 0.01, both),
		...[0.03, 0.045, 0.06].map((x, i) =>
			spike(
				'crates',
				[x + 0.012, 0.826 - i * 0.015, -0.066],
				[x + 0.012, 0.834 - i * 0.013, -0.028],
				0.006,
				undefined,
				both
			)
		),
		...chain(at(0.09, 0.05, -0.02), [0.082, 0.775, -0.055], 0.02, 0.005),
		// Horns, and iron bands that hold the skull to the hull.
		beam('hull', at(0.09, -0.06, -0.05), [0.18, 0.55, 0.2], 0.02, 0.014, both),
		spike('trim', [0.18, 0.55, 0.2], [0.215, 0.68, 0.27], 0.014, undefined, both),
		beam('trim', [0.176, 0.546, 0.197], [0.184, 0.556, 0.205], 0.019, undefined, both)
	];
}

/** A bent blade under the skull, with what's left of someone chained to it. */
function ram(): ModelPart[] {
	const keel: [y: number, w: number, z: number][] = [
		[0.6, 0.062, -0.11],
		[0.76, 0.05, -0.1],
		[0.88, 0.034, -0.07],
		[0.965, 0.014, -0.025],
		[1, 0.001, 0.01]
	];
	const ring = ([y, w, z]: (typeof keel)[number]): Point[] => [
		[w, y, z],
		[w * 0.55, y, z + w * 0.4],
		[-w * 0.55, y, z + w * 0.4],
		[-w, y, z],
		[0, y, z - w * 0.9]
	];
	return [
		...keel
			.slice(1)
			.map((section, i) => solid(i % 2 ? 'hull' : 'plating', ring(keel[i]), ring(section))),
		...keel.slice(1).map(([y, w, z], i) => {
			const [y0, w0, z0] = keel[i];
			return beam('trim', [w0, y0, z0], [w, y, z], 0.005, 0.004, both);
		}),
		...[0.79, 0.83, 0.87, 0.91].map((y, i) =>
			spike(
				'trim',
				[0.044 - i * 0.007, y, -0.09 + i * 0.012],
				[0.078 - i * 0.008, y - 0.022, -0.092 + i * 0.012],
				0.009,
				undefined,
				both
			)
		),
		beam('crates', [0, 0.85, -0.052], [0, 0.93, -0.022], 0.004, undefined, fine),
		...[0.872, 0.885, 0.898, 0.911].map((y, i) =>
			beam(
				'crates',
				[0, y, -0.043 + i * 0.005],
				[0.02 - i * 0.002, y - 0.008, -0.046 + i * 0.005],
				0.0032,
				0.002,
				fineBoth
			)
		),
		beam('crates', [0.004, 0.853, -0.05], [0.02, 0.826, -0.058], 0.0036, undefined, fineBoth),
		beam('crates', [0.004, 0.922, -0.024], [0.028, 0.892, -0.044], 0.003, undefined, fineBoth),
		solid(
			'crates',
			diamond([0, 0.93, -0.018], [0, 0, 0], [0, 1, 0], 0.012, 0.01),
			diamond([0, 0.952, -0.006], [0, 0, 0], [0, 1, 0], 0.008, 0.007),
			fine
		),
		...chain([-0.04, 0.868, -0.055], [0.04, 0.868, -0.055], -0.014, 0.004, fine)
	];
}

/** The mast, its yards and a patched square sail, raked back so it's seen from above. */
function rigging(height: number): ModelPart[] {
	const top = 0.16 + 0.24 * height;
	const [foot, head] = [0.045, -0.31];
	/** `u` from -1 to 1 across the sail, `v` from 0 at the top to 1 at the bottom. */
	const at = (u: number, v: number, off = 0): Point => {
		const belly = (1 - u * u) * Math.sin(Math.PI * v);
		const scallop = v < 0.01 ? 0.03 * Math.abs(Math.sin(u * Math.PI * 2)) : 0;
		const torn = v > 0.99 ? 0.028 * Math.abs(Math.sin(u * 7.3 + 0.6)) : 0;
		const down = v + scallop * 2 - torn * 2;
		const wide = 0.31 - 0.075 * Math.sin(Math.PI * v) - 0.035 * v;
		return [
			u * wide,
			blend(head, foot, down) + belly * 0.055 + off * 0.6,
			blend(top, 0.17, down) + belly * 0.03 + off * 0.8
		];
	};
	const [across, down] = [10, 5];
	const parts: ModelPart[] = [];
	for (let i = 0; i < across; i++)
		for (let j = 0; j < down; j++) {
			const [u0, u1] = [-1 + (2 * i) / across, -1 + (2 * (i + 1)) / across];
			const [v0, v1] = [j / down, (j + 1) / down];
			parts.push(sheet('otherCrates', [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], 0.004));
		}
	const patch = (color: Paint, corners: Span[], off: number, more: More = {}) =>
		sheet(
			color,
			corners.map(([u, v]) => at(u, v, off)),
			0.003,
			more
		);
	const stitches = (from: Span, to: Span, count: number) =>
		Array.from({ length: count }, (_, i) => {
			const share = (i + 0.5) / count;
			const [u, v] = [blend(from[0], to[0], share), blend(from[1], to[1], share)];
			const [du, dv] = [(to[0] - from[0]) * 0.24, to[1] - from[1]];
			const long = Math.hypot(du, dv) || 1;
			const [su, sv] = [(dv / long) * 0.05, (-du / long) * 0.045];
			return beam(
				'crates',
				at(u - su, v - sv, 0.008),
				at(u + su, v + sv, 0.008),
				0.0024,
				undefined,
				fine
			);
		});
	parts.push(
		...stitches([-0.62, 0.06], [-0.58, 0.95], 13),
		...stitches([0.6, 0.06], [0.66, 0.95], 13),
		...stitches([-0.95, 0.42], [-0.6, 0.36], 5),
		...stitches([0.62, 0.62], [0.94, 0.7], 5),
		patch(
			'plating',
			[
				[-0.92, 0.6],
				[-0.66, 0.56],
				[-0.64, 0.82],
				[-0.88, 0.86]
			],
			0.006,
			fine
		),
		patch(
			'plating',
			[
				[0.66, 0.2],
				[0.88, 0.16],
				[0.9, 0.4],
				[0.68, 0.44]
			],
			0.006,
			fine
		),
		// Its colors: a jaw under a pair of crossed cutlasses.
		...[-1, 1].flatMap((side) => [
			beam(
				'crates',
				at(side * 0.46, 0.2, 0.012),
				at(side * -0.4, 0.86, 0.014),
				0.008,
				0.006,
				{},
				0.3
			),
			spike('crates', at(side * 0.45, 0.21, 0.012), at(side * 0.53, 0.09, 0.01), 0.008, 0.003),
			beam(
				'trim',
				at(side * -0.41, 0.72, 0.014),
				at(side * -0.28, 0.86, 0.014),
				0.006,
				undefined,
				{},
				0.4
			)
		]),
		patch(
			'crates',
			[
				[-0.17, 0.24],
				[0.17, 0.24],
				[0.23, 0.42],
				[-0.23, 0.42]
			],
			0.02
		),
		patch(
			'crates',
			[
				[-0.23, 0.42],
				[0.23, 0.42],
				[0.13, 0.58],
				[-0.13, 0.58]
			],
			0.021
		),
		patch(
			'crates',
			[
				[-0.12, 0.58],
				[0.12, 0.58],
				[0.1, 0.68],
				[-0.1, 0.68]
			],
			0.021
		),
		...[-1, 1].map((side) =>
			patch(
				'nozzles',
				[
					[side * 0.04, 0.44],
					[side * 0.17, 0.38],
					[side * 0.16, 0.5],
					[side * 0.08, 0.53]
				],
				0.026
			)
		),
		patch(
			'nozzles',
			[
				[0, 0.52],
				[0.03, 0.575],
				[-0.03, 0.575]
			],
			0.026
		),
		...[-0.05, 0, 0.05].map((u) =>
			beam('nozzles', at(u, 0.6, 0.026), at(u, 0.675, 0.026), 0.003, undefined, fine)
		)
	);

	const [yard, boom] = [at(0, 0)[1] - 0.008, at(0, 1)[1] + 0.004];
	const peak: Point = [0, head - 0.045, top + 0.06];
	parts.push(
		beam('hull', [0, -0.16, 0.05], peak, 0.017, 0.011),
		spike('trim', peak, add(peak, [0, -0.03, 0.12]), 0.013),
		beam('trim', add(peak, [0, 0.004, -0.014]), add(peak, [0, -0.002, 0.004]), 0.021),
		beam('plating', [0, yard, top + 0.012], [0.33, yard, top + 0.012], 0.011, 0.008, both),
		spike(
			'crates',
			[0.33, yard, top + 0.012],
			[0.41, yard - 0.012, top + 0.022],
			0.0085,
			undefined,
			both
		),
		beam('plating', [0, boom, 0.158], [0.29, boom, 0.158], 0.009, 0.007, both),
		spike('crates', [0.29, boom, 0.158], [0.37, boom + 0.02, 0.168], 0.0075, undefined, both),
		...[0.06, 0.12, 0.18, 0.24, 0.3].map((x) =>
			spike(
				'trim',
				[x, yard, top + 0.018],
				[x + 0.012, yard - 0.016, top + 0.06],
				0.006,
				undefined,
				both
			)
		),
		...[0.02, 0.155, 0.3].map((x) =>
			beam(
				'faction',
				[x, yard, top + 0.012],
				[x + 0.014, yard, top + 0.012],
				0.0135,
				undefined,
				both
			)
		),
		// Stays and loose chain.
		beam('nozzles', [0.31, yard, top], [0.17, -0.5, 0.12], 0.0022, undefined, fineBoth),
		beam('nozzles', add(peak, [0, 0, -0.01]), [0.1, 0.18, 0.1], 0.0022, undefined, fineBoth),
		...chain([0.24, yard, top + 0.01], at(0.72, 0.36, 0.012), 0, 0.0055),
		...chain([0.09, yard, top + 0.01], at(0.28, 0.2, 0.012), 0, 0.0055),
		...chain([0.27, boom, 0.155], [0.15, 0.06, 0.08], 0.02, 0.0055)
	);
	return parts;
}

/** Long iron hull, seen between everything bolted to it. */
function ironwork(): ModelPart[] {
	const bow = block('hull', [0, 0.38, 0], [0.24, 0.5, 0.19], { front: [0.66, 0.8], bevel: 0.05 });
	const waist = block('plating', [0, -0.06, -0.005], [0.2, 0.42, 0.17], { bevel: 0.045 });
	const quarter = block('hull', [0, -0.54, -0.01], [0.3, 0.62, 0.19], {
		front: [0.7, 0.88],
		bevel: 0.05
	});
	const parts: ModelPart[] = [
		bow,
		waist,
		...ribs(waist, 6, 'hull', 0.012),
		quarter,
		// A planked deck down the middle, with raised gun pits.
		plate(
			'plating',
			bothSides([
				[0.05, 0.52],
				[0.075, 0.4],
				[0.08, 0.02],
				[0.06, -0.08]
			]),
			[0.07, 0.108],
			{ top: 0.94 }
		),
		...Array.from({ length: 13 }, (_, i) =>
			block('nozzles', [0, -0.05 + i * 0.043, 0.108], [0.128, 0.005, 0.004], fine)
		),
		...[0.335, 0.215, 0.095].flatMap((y): ModelPart[] => [
			plate(
				'hull',
				Array.from(
					{ length: 6 },
					(_, i): Span => [
						Math.cos((i * Math.PI) / 3) * 0.062,
						y + Math.sin((i * Math.PI) / 3) * 0.062
					]
				),
				[0.1, 0.122],
				{ top: 0.86 }
			),
			...[30, 90, 150, 210, 270, 330].map((angle) => {
				const [c, s] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
				return spike(
					'trim',
					[c * 0.052, y + s * 0.052, 0.114],
					[c * 0.082, y + s * 0.082, 0.13],
					0.007,
					undefined,
					fine
				);
			}),
			block('windows', [0.052, y - 0.072, 0.108], [0.012, 0.012, 0.012], {
				...both,
				light: 'steady'
			})
		]),
		...[0.275, 0.155].flatMap((y) => [
			block('hull', [0, y, 0.114], [0.05, 0.028, 0.012], { closeUp: true, bevel: 0.004 }),
			block('windows', [0, y, 0.121], [0.036, 0.016, 0.003], { closeUp: true, surface: 'ports' })
		])
	];
	// Overlapping blades swept back along the waist.
	for (let i = 0; i < 8; i++) {
		const y = 0.2 - i * 0.055;
		const out = 0.185 + (i % 2) * 0.022;
		for (const [z, reach, color] of [
			[0.045, 0, 'hull'],
			[-0.045, 0.018, 'plating']
		] as const)
			parts.push(
				solid(
					i % 3 === 1 && z > 0 ? 'faction' : color,
					[
						[0.075, y - 0.012, z - 0.01],
						[0.092, y + 0.048, z - 0.01],
						[out + reach, y - 0.062, z - 0.022]
					],
					[
						[0.075, y - 0.012, z + 0.018],
						[0.09, y + 0.04, z + 0.018],
						[out + reach, y - 0.062, z - 0.016]
					],
					both
				)
			);
	}
	// The broadside, run out between the blades.
	for (const y of [0.06, -0.02, -0.1])
		parts.push(
			beam('trim', [0.09, y, 0.006], [0.215, y + 0.012, 0.006], 0.014, 0.011, both),
			beam('nozzles', [0.205, y + 0.011, 0.006], [0.226, y + 0.013, 0.006], 0.0155, 0.0165, both),
			beam(
				'crates',
				[0.15, y + 0.006, 0.006],
				[0.158, y + 0.007, 0.006],
				0.0165,
				undefined,
				fineBoth
			)
		);
	// Long spikes under the keel that stick out past the sides.
	for (let i = 0; i < 9; i++) {
		const y = 0.56 - i * 0.075;
		parts.push(
			spike(
				i % 3 ? 'trim' : 'crates',
				[0.07, y, -0.07],
				[0.225 + (i % 2) * 0.04, y - 0.05, -0.15 - (i % 3) * 0.02],
				0.013,
				undefined,
				both
			)
		);
	}
	return parts;
}

/** Things that hang off one side only: a boarding plank with teeth, and an anchor. */
function overboard(): ModelPart[] {
	const parts: ModelPart[] = Array.from({ length: 7 }, (_, i) =>
		block(i % 2 ? 'plating' : 'hull', [-0.21 - i * 0.027, 0.165, -0.012], [0.024, 0.062, 0.01])
	);
	parts.push(
		...[-1, 1].map((side) =>
			beam(
				'trim',
				[-0.12, 0.165 + side * 0.034, -0.01],
				[-0.39, 0.165 + side * 0.034, -0.01],
				0.007
			)
		),
		...[-0.026, 0, 0.026].map((dy) =>
			spike('crates', [-0.388, 0.165 + dy, -0.012], [-0.45, 0.165 + dy * 1.3, -0.03], 0.0125, 0.008)
		),
		...[-0.22, -0.28, -0.34].map((x) =>
			spike('trim', [x, 0.2, -0.01], [x - 0.008, 0.232, -0.004], 0.008, undefined, fine)
		),
		...chain([-0.17, 0.2, 0.08], [-0.37, 0.196, 0], 0.01, 0.005, fine),
		...chain([0.17, 0.19, 0.03], [0.265, 0.165, -0.02], 0.012, 0.007, fine),
		beam('trim', [0.265, 0.165, -0.02], [0.345, 0.135, -0.04], 0.008),
		beam('trim', [0.27, 0.13, -0.022], [0.288, 0.184, -0.026], 0.0055),
		beam('trim', [0.345, 0.135, -0.04], [0.318, 0.088, -0.034], 0.009, 0.006),
		beam('trim', [0.345, 0.135, -0.04], [0.35, 0.19, -0.04], 0.009, 0.006),
		spike('trim', [0.32, 0.092, -0.034], [0.286, 0.09, -0.028], 0.012),
		spike('trim', [0.35, 0.186, -0.04], [0.318, 0.204, -0.034], 0.012)
	);
	return parts;
}

/** Metal wings and thin outriggers with a blade across the end of each. */
function outriggers(span: number): ModelPart[] {
	const tip = 0.13 + 0.2 * span;
	return [
		plate(
			'hull',
			[
				[0.11, -0.27],
				[0.17, -0.27],
				[tip, -0.46],
				[tip, -0.53],
				[0.11, -0.52]
			],
			[0.055, 0.095],
			{ outer: [0.07, 0.084], mirror: true, top: 0.94 }
		),
		solid(
			'trim',
			[
				[0.168, -0.262, 0.074],
				[0.175, -0.285, 0.058],
				[0.175, -0.285, 0.092]
			],
			[
				[tip + 0.045, -0.5, 0.077],
				[tip, -0.475, 0.07],
				[tip, -0.475, 0.084]
			],
			both
		),
		plate(
			'faction',
			[
				[tip - 0.055, -0.43],
				[tip - 0.03, -0.446],
				[tip - 0.03, -0.526],
				[tip - 0.055, -0.525]
			],
			[0.06, 0.092],
			both
		),
		spike('trim', [tip, -0.52, 0.077], [tip + 0.03, -0.64, 0.077], 0.014, 0.008, both),
		...[0.15, 0.2, 0.25].map((x) =>
			block('nozzles', [x, -0.47 - x * 0.05, 0.096], [0.03, 0.05, 0.005], {
				...fineBoth,
				surface: 'radiator'
			})
		),
		...(
			[
				[0.16, 0.3, 1],
				[-0.03, -0.2, 0.8]
			] as const
		).flatMap(([from, to, size]): ModelPart[] => {
			const end: Point = [0.17 + 0.22 * span * size, -0.83, to];
			return [
				beam('trim', [0.1, -0.56, from], end, 0.009, 0.005, both),
				spike('plating', end, add(end, [0.012, 0.13 * size, 0]), 0.012, 0.022, both),
				spike('plating', end, add(end, [-0.008, -0.15 * size, 0]), 0.012, 0.022, both),
				beam(
					'faction',
					add(end, [0, -0.012, 0]),
					add(end, [0, 0.012, 0]),
					0.0145,
					undefined,
					both,
					1.8
				)
			];
		})
	];
}

/** Decks in steps toward the stern, the helm, a crooked tower and lanterns. */
function sternCastle(tower: number): ModelPart[] {
	const lower = block('plating', [0, -0.71, 0.11], [0.29, 0.34, 0.09], { bevel: 0.012 });
	const upper = block('hull', [0, -0.79, 0.185], [0.25, 0.2, 0.075], { bevel: 0.01 });
	const helm: Point = [0, -0.655, 0.215];
	// The wheel leans back, so it reads as one from above.
	const rim = (angle: number, r: number): Point => [
		helm[0] + Math.cos(angle) * r,
		helm[1] + Math.sin(angle) * r * 0.8,
		helm[2] + Math.sin(angle) * r * 0.6
	];
	const lamp = (at: Point, size: number, mirror: boolean): ModelPart[] => [
		beam('trim', add(at, [0, 0.03, -0.06]), add(at, [0, 0, -size]), 0.004, undefined, { mirror }),
		beam('windows', add(at, [0, 0, -size]), add(at, [0, 0, size]), size * 0.75, size, {
			mirror,
			light: 'steady'
		}),
		spike('hull', add(at, [0, 0, size]), add(at, [0, -0.006, size * 3.4]), size * 1.4, undefined, {
			mirror
		})
	];
	const spire = 0.2 * tower;
	const stage = (from: number, to: number, w0: number, w1: number, color: Paint) => {
		const ring = (up: number, w: number): Point[] => {
			const y = -0.475 - up * 0.32;
			const z = 0.09 + up;
			return [
				[w, y, z],
				[0, y + w * 1.25, z],
				[-w, y, z],
				[0, y - w * 1.25, z]
			];
		};
		return solid(color, ring(spire * from, w0), ring(spire * to, w1));
	};
	return [
		lower,
		...ribs(lower, 6, 'hull', 0.01),
		upper,
		...Array.from({ length: 6 }, (_, i) =>
			block('nozzles', [0, -0.71 + i * 0.026, 0.156], [0.22, 0.004, 0.003], fine)
		),
		...Array.from({ length: 6 }, (_, i) =>
			block('nozzles', [0, -0.87 + i * 0.03, 0.2235], [0.2, 0.004, 0.003], fine)
		),
		...windows(5, 0.127, [-0.87, -0.71], 0.188, 0.018),
		...windows(7, 0.147, [-0.86, -0.56], 0.115, 0.014),
		...[-0.085, -0.028, 0.028, 0.085].map((x) =>
			block('windows', [x, -0.892, 0.188], [0.034, 0.006, 0.04], { light: 'steady' })
		),
		beam('hull', [0, -0.665, 0.15], helm, 0.012, 0.009),
		...Array.from({ length: 10 }, (_, i) =>
			beam('crates', rim((i * Math.PI) / 5, 0.04), rim(((i + 1) * Math.PI) / 5, 0.04), 0.0045)
		),
		...Array.from({ length: 8 }, (_, i) =>
			spike('trim', helm, rim((i * Math.PI) / 4 + 0.2, 0.064), 0.0045)
		),
		// Horned rails around the poop deck, and a jagged crest over the stern.
		...[0.03, 0.075, 0.12].map((x, i) =>
			solid(
				i % 2 ? 'plating' : 'hull',
				[
					[x - 0.028, -0.885, 0.21],
					[x + 0.028, -0.885, 0.21],
					[x + 0.02, -0.945, 0.3 + i * 0.03]
				],
				[
					[x - 0.028, -0.898, 0.21],
					[x + 0.028, -0.898, 0.21],
					[x + 0.02, -0.955, 0.3 + i * 0.03]
				],
				both
			)
		),
		spike('crates', [0, -0.88, 0.22], [0, -0.985, 0.4], 0.022, 0.012),
		// Loot lashed down on the poop deck, and gratings over the hold.
		...(
			[
				[0.07, -0.745, 0.045, 0.03, 0.028],
				[0.084, -0.79, 0.032, 0.04, 0.02],
				[-0.078, -0.755, 0.036, 0.048, 0.024],
				[-0.07, -0.86, 0.05, 0.03, 0.026]
			] as const
		).flatMap(([x, y, w, l, h], i): ModelPart[] => [
			block(i % 2 ? 'plating' : 'hull', [x, y, 0.223 + h / 2], [w, l, h], { bevel: 0.004 }),
			block('trim', [x, y, 0.223 + h], [w + 0.004, 0.005, 0.004], fine),
			block('trim', [x, y, 0.223 + h], [0.005, l + 0.004, 0.004], fine)
		]),
		...[-0.31, -0.375].flatMap((y): ModelPart[] => [
			block('trim', [0, y, 0.088], [0.13, 0.054, 0.01], { bevel: 0.003 }),
			block('windows', [0, y, 0.094], [0.112, 0.038, 0.004], { light: 'steady' }),
			...[-0.045, -0.027, -0.009, 0.009, 0.027, 0.045].map((x) =>
				block('nozzles', [x, y, 0.098], [0.011, 0.042, 0.006])
			),
			block('nozzles', [0, y, 0.1], [0.116, 0.006, 0.006])
		]),
		...[-0.29, -0.345, -0.4].map((y) =>
			spike('trim', [0.095, y, 0.08], [0.135, y - 0.035, 0.125], 0.01, undefined, both)
		),
		...chain([0.08, -0.42, 0.1], [0.075, -0.27, 0.1], -0.004, 0.0055),
		...lamp([0.118, -0.9, 0.29], 0.015, true),
		...lamp([0, -0.915, 0.32], 0.018, false),
		stage(0, 0.42, 0.05, 0.036, 'hull'),
		stage(0.42, 0.5, 0.052, 0.046, 'trim'),
		stage(0.5, 0.78, 0.036, 0.026, 'plating'),
		stage(0.78, 0.84, 0.038, 0.034, 'trim'),
		stage(0.84, 1.35, 0.022, 0.0005, 'hull'),
		...[0.46, 0.81].flatMap((up, i): ModelPart[] => {
			const [y, z] = [-0.475 - spire * up * 0.32, 0.09 + spire * up];
			const w = 0.047 - i * 0.012;
			return [
				spike('trim', [w * 0.8, y, z], [w + 0.045, y - 0.012, z + 0.05], 0.008, undefined, both),
				spike('trim', [0, y + w, z], [0, y + w + 0.045, z + 0.04], 0.008)
			];
		}),
		...[0.2, 0.32, 0.6, 0.7].map((up) =>
			block(
				'windows',
				[up < 0.5 ? 0.026 : 0.018, -0.452 - spire * up * 0.32 + 0.006, 0.09 + spire * up],
				[0.012, 0.012, 0.016],
				{ ...both, light: 'steady' }
			)
		)
	];
}

export const JAWBONE: ShipDesign = {
	id: 'jawbone',
	name: 'Jawbone',
	maker: 'corran',
	tier: 6,
	hidden: true,
	faction: 'pirates',
	description:
		'There’s a stolen navy cruiser somewhere under all that. The skull is real, the sail does nothing, and nobody aboard will hear a word against either.',
	model: {
		finish: 1,
		colors: {
			hull: [0.075, 0.07, 0.072],
			plating: [0.032, 0.03, 0.034],
			trim: [0.24, 0.23, 0.225],
			nozzles: [0.014, 0.013, 0.014],
			windows: [1, 0.12, 0.02],
			crates: [0.56, 0.5, 0.38],
			otherCrates: [0.2, 0.022, 0.018]
		},
		details: {
			engine: engineType('Spikes'),
			mast: { label: 'Mast height', min: 0.6, max: 1.4, step: 0.05, start: 1 },
			wings: { label: 'Wingspan', min: 0.7, max: 1.2, step: 0.05, start: 1 },
			tower: { label: 'Tower height', min: 0.5, max: 1.6, step: 0.05, start: 1 }
		},
		build: ({ engine, mast, wings, tower }) => {
			const main = capitalDrive(engine, [
				[0.085, -0.83, -0.01, 0.068],
				[0.2, -0.82, 0.03, 0.03]
			]);
			const slowing = retroDrive([
				[0.105, 0.635, -0.035, 0.012],
				[0.138, 0.46, -0.035, 0.012, true],
				[0.138, 0.3, -0.035, 0.012, true],
				[0.152, -0.64, -0.03, 0.012, true],
				[0.152, -0.76, -0.03, 0.012, true]
			]);
			const out = (x: number, y: number, z: number): Point => [0.15 + (x - 0.15) * wings, y, z];
			return {
				parts: [
					...ironwork(),
					...skull(),
					...ram(),
					...rampart(
						[0.24, 0.6],
						(y) => 0.155 - Math.max(0, y - 0.42) * 0.22,
						0.01,
						[0.12, 0.075, 0.06, 0.09, 0.15],
						0.42,
						3
					),
					...rampart([-0.88, -0.58], () => 0.16, 0.13, [0.15, 0.09, 0.075, 0.12], 0.3, 2),
					...rigging(mast),
					...outriggers(wings),
					...batWing(
						[0.14, -0.3, 0.02],
						[
							out(0.4, 0.0, 0.1),
							out(0.53, -0.2, 0.05),
							out(0.5, -0.42, 0),
							out(0.37, -0.57, -0.04)
						],
						0.03,
						0.0085
					),
					...batWing(
						[0.16, -0.7, 0.02],
						[out(0.42, -0.66, 0.06), out(0.4, -0.84, 0.03), out(0.27, -0.94, -0.01)],
						0.022,
						0.007
					),
					...overboard(),
					...sternCastle(tower),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.125 + 0.2 * wings, -0.5, 0.077, 0.3)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: [
						...pair(0.115, 0.62, 0.03),
						...pair(0.21, -0.36, 0.098),
						...pair(0.15, 0.24, 0.02)
					],
					turrets: [
						[0, 0.335, 0.125],
						[0, 0.215, 0.125],
						[0, 0.095, 0.125],
						[0, -0.82, 0.226],
						...pair(0.27, -0.47, 0.095),
						...pair(0.1, -0.61, 0.157)
					]
				}
			};
		}
	}
};
