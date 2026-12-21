import type { ModelPart } from '$lib/types/orbitalVelocity';
import { near, steps } from './hullForms';
import { clutter, type Kit } from './kitParts';
import { engineType, mast, type ShipDesign } from './shipParts';
import { add, beam, cross, solid, type Paint, type Point } from './solidParts';
import { panes } from './structures';
import { yard } from './sund';

/** Where the ring of domes sits along the spine, how far out, and how big each dome is. */
const GARDENS = { y: 0.5, out: 0.25, r: 0.112 };
/** Half the spine's width. */
const SPAN = 0.042;

/** An open red girder running the whole length, with white joints. */
function girder(k: Kit, [aft, fore]: [number, number], bays: number) {
	const corners: [number, number][] = [
		[-SPAN, -SPAN],
		[SPAN, -SPAN],
		[SPAN, SPAN],
		[-SPAN, SPAN]
	];
	const step = (fore - aft) / bays;
	corners.forEach(([x, z], n) => {
		const [nx, nz] = corners[(n + 1) % 4];
		k.parts.push(beam('crates', [x, aft, z], [x, fore, z], 0.009));
		for (let i = 0; i < bays; i++) {
			const y = aft + step * i;
			const [a, b] = i % 2 ? [y + step, y] : [y, y + step];
			k.parts.push(beam('crates', [x, a, z], [nx, b, nz], 0.005, 0.005, near));
		}
	});
	for (let i = 0; i <= bays; i++)
		k.box(i % 4 ? 'trim' : 'hull', 0, aft + step * i, 0, SPAN * 2.3, 0.012, SPAN * 2.3, 0.003);
}

/** A glass dome over a forest, on a six-sided deck, facing `out` from the spine. */
function garden(parts: ModelPart[], base: Point, out: Point, r: number) {
	const along: Point = [0, 1, 0];
	const side = cross(out, along);
	const ring = (lift: number, size: number, count = 24): Point[] =>
		Array.from({ length: count }, (_, i) => {
			const turn = (i / count) * Math.PI * 2;
			return add(
				add(add(base, out, lift), along, Math.cos(turn) * size),
				side,
				Math.sin(turn) * size
			);
		});
	const hex = (lift: number, size: number) => ring(lift, size, 6);
	parts.push(
		solid('hull', hex(-0.03, r * 1.22), hex(0, r * 1.22)),
		solid('plating', hex(0, r * 1.16), hex(0.006, r * 1.12)),
		solid('trim', ring(-0.034, r * 0.5, 12), ring(-0.03, r * 1.05, 12))
	);
	// The forest: lumpy green crowns under the glass.
	const crowns = (lift: number, size: number): Point[] =>
		Array.from({ length: 24 }, (_, i) => {
			const turn = (i / 24) * Math.PI * 2;
			const bump = 1 + 0.08 * Math.sin(i * 2.7) + 0.05 * Math.cos(i * 5.3);
			return add(
				add(add(base, out, lift), along, Math.cos(turn) * size * bump),
				side,
				Math.sin(turn) * size * bump
			);
		});
	parts.push(
		solid('otherCrates', crowns(0.004, r * 0.96), crowns(r * 0.3, r * 0.62)),
		solid('otherCrates', crowns(r * 0.3, r * 0.62), crowns(r * 0.48, r * 0.16))
	);
	// The glass, see-through, on a frame of triangles.
	const shells = steps(5).map((t) => {
		const a = t * 1.45;
		return ring(Math.sin(a) * r * 0.84, Math.cos(a) * r, 24);
	});
	parts.push({
		color: 'glass',
		skin: [...shells.map((loop) => [...loop, loop[0]])],
		clear: true,
		gloss: 1
	});
	for (let level = 0; level < shells.length - 1; level++) {
		const [low, high] = [shells[level], shells[level + 1]];
		for (let i = 0; i < 24; i += 2) {
			const j = (i + 1 + level) % 24;
			parts.push(beam('trim', low[i], high[j], 0.0022, 0.0022, near));
			parts.push(beam('trim', low[(i + 2) % 24], high[j], 0.0022, 0.0022, near));
		}
		for (let i = 0; i < 24; i += level < 3 ? 1 : 2)
			parts.push(
				beam(
					'trim',
					high[i],
					high[(i + (level < 3 ? 1 : 2)) % 24],
					0.0025,
					0.0025,
					level ? near : {}
				)
			);
	}
	parts.push(solid('trim', ring(r * 0.82, r * 0.12, 8), ring(r * 0.86, r * 0.05, 8)));
}

export const allotment: ShipDesign = {
	id: 'allotment',
	name: 'Allotment',
	maker: 'hallam',
	tier: 5,
	special: true,
	description: 'Six orchards on a freight truss. The fruit goes to port and the trees stay aboard.',
	model: {
		colors: {
			hull: [0.84, 0.83, 0.8],
			trim: [0.9, 0.9, 0.88],
			plating: [0.42, 0.42, 0.42],
			nozzles: [0.03, 0.03, 0.035],
			glass: [0.55, 0.7, 0.7],
			crates: [0.6, 0.1, 0.06],
			otherCrates: [0.12, 0.36, 0.1],
			windows: [1, 0.86, 0.55]
		},
		details: { engine: engineType('Drums') },
		build: ({ engine }) => {
			const k = yard();
			const { parts, box, link, station, battery, finish } = k;
			girder(k, [-0.88, 0.97], 40);

			// The gardens: six domes in a ring around the spine, each on an arm and a pair of struts.
			for (let i = 0; i < 6; i++) {
				const angle = ((30 + i * 60) * Math.PI) / 180;
				const out: Point = [Math.cos(angle), 0, Math.sin(angle)];
				const base = add([0, GARDENS.y, 0], out, GARDENS.out);
				garden(parts, base, out, GARDENS.r);
				const foot = add([0, GARDENS.y, 0], out, SPAN * 1.2);
				parts.push(
					beam('hull', foot, add(base, out, -0.03), 0.022, 0.016),
					beam('crates', add(foot, [0, 0.14, 0]), add(base, [0, 0.08, 0], 1), 0.006),
					beam('crates', add(foot, [0, -0.14, 0]), add(base, [0, -0.08, 0], 1), 0.006)
				);
			}
			box('hull', 0, GARDENS.y, 0, 0.12, 0.2, 0.12, 0.02);
			box('plating', 0, GARDENS.y, 0, 0.13, 0.05, 0.13, 0.01);

			// A small service block on the bow, with lights.
			box('hull', 0, 0.94, 0, 0.09, 0.07, 0.07, 0.01);
			parts.push(mast([0, 0.95, 0.035], 0.05));

			// Cargo pods clipped along the middle of the truss.
			for (let i = 0; i < 5; i++) {
				const y = 0.18 - i * 0.1;
				for (const [x, z] of [
					[0.055, 0],
					[0, 0.055]
				] as const) {
					box(i % 2 ? 'hull' : 'trim', x, y, z, 0.05, 0.085, 0.05, 0.008);
					box('plating', x, y, z, 0.052, 0.01, 0.052, 0.002, true);
				}
			}

			// The command section: white blocks piled up around the truss, with the bridge on top.
			const stack: [number, number, number, number, number, number, Paint][] = [
				[0, -0.46, 0, 0.2, 0.24, 0.12, 'hull'],
				[0.11, -0.5, 0.01, 0.08, 0.18, 0.09, 'trim'],
				[0, -0.42, 0.075, 0.12, 0.12, 0.05, 'hull'],
				[0, -0.4, 0.11, 0.07, 0.06, 0.03, 'trim'],
				[0, -0.6, -0.04, 0.16, 0.1, 0.1, 'hull'],
				[0.085, -0.62, 0.03, 0.06, 0.08, 0.06, 'plating'],
				[0, -0.7, 0, 0.11, 0.12, 0.09, 'trim']
			];
			for (const [x, y, z, w, l, h, color] of stack)
				box(color, x, y, z, w, l, h, Math.min(w, h) * 0.08);
			parts.push(
				...panes([-0.03, -0.37, 0.1], [0.03, -0.37, 0.1], [0, 0, 0.016], [6, 1], {
					seed: 5,
					dark: 0.1
				}),
				...panes([0.15, -0.36, -0.03], [0.15, -0.6, -0.03], [0, 0, 0.05], [14, 3], {
					seed: 9,
					mirror: true
				}),
				mast([0.03, -0.42, 0.125], 0.06),
				mast([-0.04, -0.46, 0.1], 0.04)
			);
			clutter(k, 766, [0.02, 0.09], [-0.56, -0.36], 0.06, 0.014, 18, 1);
			clutter(k, 767, [0.02, 0.09], [-0.56, -0.36], -0.06, 0.014, 14, -1);
			link([0.03, -0.25, 0.03], [0.1, -0.36, 0.04], 0.006, 'trim');

			// The drive block at the stern.
			box('hull', 0, -0.83, 0, 0.18, 0.08, 0.12, 0.02);
			box('plating', 0, -0.87, 0, 0.2, 0.02, 0.14, 0.006);
			for (const x of [0.11]) box('trim', x, -0.8, 0, 0.04, 0.14, 0.05, 0.01);

			battery(0, 0.99, 0, 0.012);
			station(0, 0.32, SPAN + 0.01, 0.022);
			station(0, 0.78, SPAN + 0.01, 0.022);
			station(0.06, -0.12, 0.03, 0.02);
			station(0, -0.66, 0.06, 0.024);
			return finish(
				engine,
				[
					[0, -0.89, 0, 0.05],
					[0.11, -0.88, 0, 0.035]
				],
				[[0.06, 0.94, 0, 0.012]],
				[0.13, -0.56, 0]
			);
		}
	}
};
