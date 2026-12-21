import { dice } from './hullForms';
import { block } from './shipParts';
import { beam, between, solid, type Paint, type Point } from './solidParts';
import type { yard } from './sund';

/** What `yard` and `frameKit` give a design to build with. */
export type Kit = ReturnType<typeof yard>;
export type Span = [number, number];

export const lit = (x: number, y: number, z: number, w: number, l: number, h: number) =>
	block('windows', [x, y, z], [w, l, h], { mirror: !!x, light: 'steady', closeUp: true });

/** A row of lit cabin windows along a flat side or deck edge. */
export function portholes(
	k: Kit,
	x: number,
	[aft, fore]: Span,
	z: number,
	count: number,
	size: number
) {
	for (let i = 0; i < count; i++) {
		const y = aft + ((fore - aft) * (i + 0.5)) / count;
		k.parts.push(lit(x, y, z, size * 0.5, size, size * 0.7));
	}
}

/** Bars across a stretch, for frames, radiator fins and deck ribs. */
export function ribs(
	k: Kit,
	color: Paint,
	x: number,
	[aft, fore]: Span,
	z: number,
	w: number,
	h: number,
	count: number,
	thick = 0.012,
	near = false
) {
	for (let i = 0; i < count; i++)
		k.box(color, x, aft + ((fore - aft) * (i + 0.5)) / count, z, w, thick, h, 0, near);
}

/** Machinery scattered over a flat patch: `way` is 1 on a deck and -1 on an underside. */
export function clutter(
	k: Kit,
	seed: number,
	xs: Span,
	ys: Span,
	z: number,
	size: number,
	count: number,
	way = 1
) {
	const random = dice(seed);
	const paints: Paint[] = ['plating', 'nozzles', 'trim', 'hull', 'plating', 'nozzles'];
	for (let i = 0; i < count; i++) {
		const w = size * (0.5 + random() * 1.2);
		const l = size * (0.6 + random() * 1.8);
		const h = size * (0.25 + random() * 0.6);
		const x = Math.max(w / 2 + 0.004, xs[0] + (xs[1] - xs[0]) * random());
		const y = ys[0] + (ys[1] - ys[0]) * random();
		const color = paints[Math.floor(random() * paints.length)];
		k.box(color, x, y, z + (way * h) / 2, w, l, h, Math.min(w, l, h) * 0.2, i % 3 !== 0);
		if (i % 4 === 0)
			k.box('trim', x, y, z + way * (h + size * 0.07), w * 0.5, l * 0.5, size * 0.14, 0, true);
	}
}

/**
 * Everything below a hull: a bed, a keel, frames, tanks, pipe runs and a lit bay. `z` is the hull's
 * underside, `w` about half its width there and `depth` how far it all hangs down.
 */
export function belly(
	k: Kit,
	[aft, fore]: Span,
	w: number,
	z: number,
	depth: number,
	seed: number
) {
	const length = fore - aft;
	const middle = (fore + aft) / 2;
	const at = (share: number) => aft + length * share;
	k.box('plating', 0, middle, z - depth * 0.3, w * 1.5, length, depth * 0.6, depth * 0.2);
	k.box('hull', 0, middle, z - depth * 0.75, w * 0.7, length * 0.88, depth * 0.5, depth * 0.15);
	k.box('plating', 0, at(0.42), z - depth * 1.05, w * 0.3, length * 0.5, depth * 0.3, depth * 0.1);
	ribs(
		k,
		'nozzles',
		0,
		[at(0.04), at(0.96)],
		z - depth * 0.62,
		w * 1.56,
		depth * 0.16,
		Math.max(4, Math.round(length / 0.085)),
		Math.min(0.014, length * 0.02)
	);
	for (const share of [0.2, 0.5, 0.8]) {
		const spot: Point = [w * 0.56, at(share), z - depth * 0.74];
		const size = depth * 0.5;
		k.parts.push(
			block('trim', spot, [size, length * 0.22, size], { round: true, mirror: true }),
			...[-0.07, 0.07].map((off) =>
				block(
					'crates',
					[spot[0], spot[1] + length * off, spot[2]],
					[size * 1.08, length * 0.018, size * 1.08],
					{ round: true, mirror: true, closeUp: true }
				)
			)
		);
	}
	k.link(
		[w * 0.56, at(0.06), z - depth * 0.74],
		[w * 0.56, at(0.94), z - depth * 0.74],
		depth * 0.07,
		'nozzles'
	);
	k.link(
		[w * 0.28, at(0.02), z - depth * 1.02],
		[w * 0.2, at(0.98), z - depth * 0.92],
		depth * 0.05,
		'trim'
	);
	k.link(
		[w * 0.7, at(0.1), z - depth * 0.45],
		[w * 0.7, at(0.9), z - depth * 0.45],
		depth * 0.045,
		'trim'
	);
	// A lit bay, open toward the bow.
	k.box('nozzles', 0, at(0.82), z - depth * 1.01, w * 0.56, length * 0.2, depth * 0.05);
	for (let i = 0; i < 5; i++)
		k.parts.push(
			lit(w * 0.2, at(0.75 + i * 0.035), z - depth * 1.04, w * 0.07, length * 0.02, depth * 0.03)
		);
	clutter(k, seed, [w * 0.04, w * 0.32], [at(0.05), at(0.68)], z - depth, depth * 0.22, 14, -1);
	clutter(
		k,
		seed + 5,
		[w * 0.4, w * 0.72],
		[at(0.04), at(0.96)],
		z - depth * 0.6,
		depth * 0.16,
		12,
		-1
	);
}

/**
 * A cockpit of flat panes for a faceted hull: a coaming, a raked windscreen and side glass under a
 * small solid roof, with a fairing behind. `y` is the foot of the windscreen and `z` the deck.
 */
export function canopy(k: Kit, y: number, z: number, w: number, l: number, h: number) {
	const loop = (half: number, front: number, back: number, height: number): Point[] => [
		[-half, front, height],
		[half, front, height],
		[half, back, height],
		[-half, back, height]
	];
	const sill = loop(w / 2, y, y - l, z + h * 0.18);
	const roof = loop(w * 0.3, y - l * 0.42, y - l * 0.92, z + h);
	k.box('plating', 0, y - l / 2, z + h * 0.1, w * 1.12, l * 1.1, h * 0.2, h * 0.06);
	k.parts.push(
		solid('glass', sill, roof, { gloss: 1 }),
		solid('plating', roof, loop(w * 0.27, y - l * 0.46, y - l * 0.9, z + h * 1.09)),
		solid(
			'hull',
			loop(w * 0.46, y - l * 0.96, y - l * 2, z),
			loop(w * 0.27, y - l * 0.92, y - l * 1.5, z + h * 0.96)
		),
		...sill.map((corner, i) => beam('plating', corner, roof[i], h * 0.06)),
		...[0, 1, 3].map((i) =>
			beam(
				'plating',
				between(sill[i], sill[(i + 1) % 4], 0.5),
				between(roof[i], roof[(i + 1) % 4], 0.5),
				h * 0.045
			)
		)
	);
}

/** A long gun in a sleeve with a collar and a muzzle brake, braced to the hull. `y` is its muzzle. */
export function longGun(
	k: Kit,
	x: number,
	y: number,
	z: number,
	length: number,
	r: number,
	inboard: number
) {
	k.box('plating', x, y - length * 0.62, z, r * 3.4, length * 0.76, r * 3.6, r * 0.6);
	k.box('hull', x, y - length * 0.66, z + r * 1.9, r * 2.4, length * 0.5, r * 0.6, r * 0.2);
	k.box('crates', x, y - length * 0.27, z, r * 3.7, r * 1.2, r * 3.9);
	k.box('nozzles', x, y - length * 0.2, z, r * 2.6, length * 0.2, r * 2.6, r * 0.5);
	k.box('trim', x, y - r * 1.6, z, r * 3, r * 1.6, r * 3, r * 0.4);
	ribs(
		k,
		'nozzles',
		x,
		[y - length * 0.96, y - length * 0.45],
		z,
		r * 3.7,
		r * 3.9,
		6,
		r * 0.5,
		true
	);
	for (const share of [0.45, 0.85])
		k.link([inboard, y - length * share - r * 2, z], [x, y - length * share, z], r * 0.9, 'hull');
	k.battery(x, y, z, r);
}

/** A funnel with a dark mouth and a band, for ships that vent their reactors upward. */
export function funnel(k: Kit, x: number, y: number, z: number, w: number, l: number, h: number) {
	k.box('plating', x, y, z + h / 2, w, l, h, w * 0.18);
	k.box('nozzles', x, y, z + h, w * 0.8, l * 0.8, h * 0.08);
	k.box('crates', x, y, z + h * 0.72, w * 1.04, l * 1.04, h * 0.1);
	ribs(k, 'trim', x, [y - l * 0.4, y + l * 0.4], z + h * 0.3, w * 1.06, h * 0.3, 4, l * 0.05, true);
}
