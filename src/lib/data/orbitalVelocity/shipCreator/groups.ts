import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between, type Random } from '$lib/orbitalVelocity/random';
import { director, squadron } from '../capitalParts';
import { LIT, near } from '../hullForms';
import { clutter, funnel, ribs } from '../kitParts';
import { stow } from '../loads';
import { conveyor, hazard, heap } from '../miningParts';
import { block, GLASS, lathe } from '../shipParts';
import { solid, type Paint, type Point } from '../solidParts';
import { disc, house, truss } from '../structures';
import { yard } from '../sund';
import { bottle, railing, rod, roofGear, torus } from '../workboatParts';
import type { Site } from './gear';
import type { ShipPlan } from './settings';
import type { Span } from './sections';

type Group = (site: Site) => ModelPart[];
type Kit = ReturnType<typeof yard>;

const SOLO = { mirror: false } as const;

/** A container on both sides of the middle line. */
function container(k: Kit, paint: Paint, at: Point, size: Point, random: Random) {
	const slot = { aboard: true, kind: 'container' as const, paint, paints: [paint], random };
	k.parts.push(...stow(slot, at, size).map((part) => ({ ...part, mirror: true })));
}

/** A tank standing on its end with a domed top, hoops and a ladder. */
function silo(k: Kit, [x, y, z]: Point, r: number, high: number, color: Paint) {
	const more = x ? { mirror: true } : SOLO;
	const at = (share: number): Point => [x, y, z + high * share];
	k.parts.push(
		rod('plating', at(-0.05), at(0.06), r * 1.12, more, 14),
		rod(color, at(0), at(0.84), r, more, 14),
		rod(color, at(0.84), at(0.95), r, more, 14, r * 0.68),
		rod('trim', at(0.95), at(1.01), r * 0.36, more, 10),
		torus('trim', at(0.3), [0, 0, 1], r * 1.02, r * 0.07, { ...near, ...more }),
		torus('crates', at(0.68), [0, 0, 1], r * 1.02, r * 0.09, { ...near, ...more })
	);
	for (const side of [-0.16, 0.16])
		k.parts.push(
			rod(
				'trim',
				[x + r * side, y + r * 1.08, z],
				[x + r * side, y + r * 1.08, z + high * 0.9],
				r * 0.05,
				{ ...near, ...more },
				4
			)
		);
}

/** A pipe through corners, with a flange at each one. */
function run(k: Kit, color: Paint, points: Point[], r: number) {
	points.slice(1).forEach((point, i) => {
		k.parts.push(rod(color, points[i], point, r, { mirror: true }, 7));
		k.parts.push(
			block('trim', point, [r * 2.7, r * 2.7, r * 2.7], { mirror: true, bevel: r * 0.6, ...near })
		);
	});
}

/** A lattice mast with a foot and a lamp on top. */
function lattice(k: Kit, [x, y, z]: Point, w: number, high: number, floors: number) {
	const corner = (i: number, t: number): Point => {
		const size = w * (1 - 0.45 * t);
		const [u, v] = [
			[-1, -1],
			[1, -1],
			[1, 1],
			[-1, 1]
		][i % 4];
		return [x + (u * size) / 2, y + (v * size) / 2, z + high * t];
	};
	for (let i = 0; i < 4; i++) {
		k.parts.push(rod('trim', corner(i, 0), corner(i, 1), w * 0.055, SOLO, 5));
		for (let n = 0; n < floors; n++)
			k.parts.push(
				rod('plating', corner(i, n / floors), corner(i + 1, (n + 1) / floors), w * 0.035, SOLO, 4)
			);
	}
	k.parts.push(
		block('plating', [x, y, z + 0.004], [w * 1.5, w * 1.5, 0.014], { ...SOLO, bevel: 0.003 }),
		block('hull', [x, y, z + high], [w * 0.8, w * 0.8, w * 0.22], SOLO),
		block('leftLight', [x, y, z + high + w * 0.2], [w * 0.16, w * 0.16, w * 0.16], {
			...SOLO,
			...LIT
		})
	);
}

function fence(k: Kit, x: number, [aft, fore]: Span, z: number, high: number) {
	const posts = Math.max(3, Math.round((fore - aft) / 0.045));
	k.parts.push(
		...railing(
			Array.from({ length: posts + 1 }, (_, i): Point => [x, aft + ((fore - aft) * i) / posts, z]),
			high,
			high * 0.06,
			{ mirror: true }
		)
	);
}

const GROUPS = {
	/** Tanks on end between pipe bridges, with stacks and a control hut. */
	refinery({ y, z, wide, long, random }) {
		const k = yard();
		const [aft, fore] = [y - long / 2, y + long / 2];
		const high = between(random, [0.085, 0.125]) * Math.min(1, wide / 0.24);
		k.box('plating', 0, y, z + 0.005, wide, long, 0.018, 0.004);
		const count = Math.max(2, Math.round(long / 0.085));
		const pitch = (long * 0.94) / count;
		const r = Math.min(pitch * 0.42, wide * 0.105);
		const hut = Math.floor(random() * count);
		for (let i = 0; i < count; i++) {
			const at = aft + long * 0.03 + pitch * (i + 0.5);
			const tall = high * between(random, [0.65, 1.1]);
			if (i === hut) {
				k.box('hull', wide * 0.34, at, z + 0.034, wide * 0.26, pitch * 0.86, 0.05, 0.005);
				k.box('plating', wide * 0.34, at, z + 0.062, wide * 0.28, pitch * 0.92, 0.008, 0.002);
				k.parts.push(
					block('windows', [wide * 0.472, at, z + 0.042], [0.004, pitch * 0.6, 0.014], {
						...LIT,
						mirror: true
					})
				);
				funnel(k, wide * 0.34, at, z + 0.06, r * 1.1, pitch * 0.4, high * 0.5);
			} else silo(k, [wide * 0.34, at, z + 0.012], r, tall, random() < 0.6 ? 'trim' : 'hull');
			run(
				k,
				i % 2 ? 'crates' : 'plating',
				[
					[wide * 0.34, at, z + 0.03],
					[wide * 0.16, at, z + 0.03],
					[wide * 0.16, at, z + high * 0.6]
				],
				r * 0.16
			);
		}
		for (const [x, color, up] of [
			[wide * 0.16, 'trim', 0.6],
			[wide * 0.11, 'crates', 0.68],
			[wide * 0.055, 'plating', 0.6]
		] as const)
			k.link(
				[x, aft + long * 0.04, z + high * up],
				[x, fore - long * 0.04, z + high * up],
				r * 0.2,
				color
			);
		for (let i = 0; i <= count; i++) {
			const at = aft + long * 0.03 + pitch * i;
			k.box('trim', wide * 0.16, at, z + high * 0.27, 0.007, 0.007, high * 0.56);
			k.box('trim', 0, at, z + high * 0.55, wide * 0.36, 0.008, 0.008);
		}
		clutter(k, 1 + Math.floor(random() * 900), [0, wide * 0.1], [aft, fore], z + 0.01, 0.018, 14);
		return k.parts;
	},
	/** Containers between rails with a gantry crane standing over them. */
	gantry({ y, z, wide, long, random }) {
		const k = yard();
		const [lanes, rows] = [wide > 0.26 ? 2 : 1, Math.max(2, Math.round(long / 0.11))];
		const [w, l] = [(wide * 0.4) / lanes, (long * 0.95) / rows];
		const tall = Math.min(0.045, w * 0.8);
		k.box('plating', 0, y, z + 0.004, wide, long, 0.014);
		const paints: Paint[] = ['crates', 'otherCrates', 'hull', 'trim', 'crates'];
		for (let row = 0; row < rows; row++)
			for (let lane = 0; lane < lanes; lane++) {
				const stack = Math.floor(random() * 3);
				for (let n = 0; n < stack + (row % 2); n++)
					container(
						k,
						paints[Math.floor(random() * paints.length)],
						[
							w * (lane + 0.53),
							y - long * 0.475 + l * (row + 0.5),
							z + 0.012 + tall * (Math.min(n, 1) + 0.5)
						],
						[w * 0.93, l * 0.94, tall * 0.97],
						random
					);
			}
		const [x, top] = [wide * 0.47, z + tall * 3.1];
		const at = y + long * between(random, [-0.25, 0.25]);
		k.box('trim', x, y, z + 0.014, 0.01, long, 0.012);
		for (const end of [-1, 1]) {
			k.link([x, at + end * 0.035, z + 0.02], [x, at + end * 0.014, top], 0.008, 'crates');
			k.box('crates', 0, at + end * 0.014, top, wide * 1.04, 0.01, 0.016);
		}
		k.box('nozzles', x, at, z + 0.024, 0.016, 0.095, 0.014, 0.003);
		k.link([x, at - 0.03, z + tall], [x, at + 0.03, z + tall], 0.005, 'crates');
		const trolley = wide * between(random, [0.1, 0.3]);
		k.parts.push(
			block('hull', [trolley, at, top - 0.008], [0.05, 0.046, 0.026], { ...SOLO, bevel: 0.004 }),
			block('glass', [trolley, at + 0.025, top - 0.01], [0.034, 0.006, 0.014], {
				...SOLO,
				...GLASS
			}),
			rod('nozzles', [trolley, at, top - 0.02], [trolley, at, z + tall * 2.15], 0.0025, SOLO, 4),
			block('trim', [trolley, at, z + tall * 2.12], [w * 0.7, l * 0.6, 0.008], SOLO)
		);
		return k.parts;
	},
	/** An open reactor well: a lit core inside rings, fed by pumps and pipes on all sides. */
	reactor({ y, z, wide, long, random }) {
		const k = yard();
		const r = Math.min(wide * 0.33, long * 0.4, 0.13);
		const at = (angle: number, size: number, up: number): Point => [
			Math.cos(angle) * size,
			y + Math.sin(angle) * size,
			z + up
		];
		k.box('plating', 0, y, z + 0.005, wide, long, 0.018, 0.005);
		k.parts.push(
			...disc('nozzles', [0, y], r, [z, z + 0.018], { sides: 24 }),
			...disc('hull', [0, y], r * 1.06, [z + 0.01, z + 0.04], { sides: 24, inner: 0.84 }),
			...disc('trim', [0, y], r * 0.8, [z + 0.014, z + 0.026], { sides: 24, inner: 0.84 }),
			...disc('windows', [0, y], r * 0.64, [z + 0.016, z + 0.02], {
				sides: 24,
				inner: 0.72,
				...LIT
			}),
			rod('plating', [0, y, z + 0.01], [0, y, z + 0.06], r * 0.34, SOLO, 16, r * 0.26),
			rod('windows', [0, y, z + 0.06], [0, y, z + 0.068], r * 0.2, { ...SOLO, ...LIT }, 16),
			torus('crates', [0, y, z + 0.05], [0, 0, 1], r * 0.34, r * 0.05, SOLO)
		);
		const arms = 8;
		for (let i = 0; i < arms; i++) {
			const angle = ((i + 0.5) / arms) * Math.PI * 2;
			k.parts.push(
				rod('trim', at(angle, r * 0.28, 0.046), at(angle, r * 0.92, 0.036), r * 0.045, SOLO, 6),
				rod('plating', at(angle, r * 0.94, 0.018), at(angle, r * 0.94, 0.066), r * 0.11, SOLO, 10),
				rod('crates', at(angle, r * 0.94, 0.05), at(angle, r * 0.94, 0.056), r * 0.12, SOLO, 10)
			);
		}
		for (const end of [-1, 1]) {
			const edge = y + end * long * 0.44;
			if (long * 0.44 > r * 1.15)
				k.parts.push(
					...bottle(
						[wide * 0.36, z + 0.034],
						[edge - long * 0.05, edge + long * 0.05],
						Math.min(0.024, wide * 0.08),
						'hull',
						{ mirror: true }
					)
				);
			run(
				k,
				'crates',
				[
					[r * 0.7, y + end * r * 0.7, z + 0.03],
					[wide * 0.4, y + end * r * 0.7, z + 0.03],
					[wide * 0.4, edge, z + 0.03]
				],
				r * 0.065
			);
		}
		fence(k, wide * 0.48, [y - long * 0.46, y + long * 0.46], z + 0.012, 0.02);
		clutter(
			k,
			4 + Math.floor(random() * 900),
			[r * 1.1, wide * 0.44],
			[y - r, y + r],
			z + 0.012,
			0.014,
			16
		);
		return k.parts;
	},
	/** Masts, dishes and boxes wired together. */
	antennas({ y, z, wide, long, random }) {
		const k = yard();
		const tall = between(random, [0.15, 0.24]) * Math.min(1, wide / 0.16);
		const w = Math.min(0.03, wide * 0.18);
		k.box('plating', 0, y, z + 0.005, wide * 0.96, long, 0.018, 0.004);
		const side = random() < 0.5 ? 1 : -1;
		const [a, b]: Point[] = [
			[side * wide * 0.22, y + long * 0.3, z + 0.01],
			[-side * wide * 0.24, y - long * 0.3, z + 0.01]
		];
		lattice(k, a, w, tall, 5);
		lattice(k, b, w * 0.85, tall * 0.66, 4);
		const dish = Math.min(wide * 0.34, long * 0.3, 0.1);
		k.parts.push(
			...roofGear(1, [-side * wide * 0.22, y + long * 0.2, z + 0.014], 1.3, dish),
			...roofGear(6, [side * wide * 0.22, y - long * 0.24, z + 0.014], 1.6, dish * 0.8),
			rod(
				'trim',
				[a[0], a[1], z + tall * 0.9],
				[b[0], b[1], z + tall * 0.6],
				0.0018,
				{ ...SOLO, ...near },
				4
			)
		);
		for (const share of [0.35, 0.58, 0.8])
			k.parts.push(
				block('hull', [a[0], a[1] + w * 0.5, z + tall * share], [w * 1.5, w * 0.3, w * 0.7], {
					...SOLO,
					bevel: w * 0.08
				}),
				block('trim', [a[0], a[1], z + tall * share], [w * 3.4, w * 0.12, w * 0.12], SOLO)
			);
		clutter(
			k,
			7 + Math.floor(random() * 900),
			[0, wide * 0.42],
			[y - long * 0.45, y + long * 0.45],
			z + 0.012,
			0.02,
			18
		);
		return k.parts;
	},
	/** A hangar with its doors open onto a marked deck with craft on it. */
	hangar({ y, z, wide, long, random }) {
		const k = yard();
		const high = Math.min(0.08, wide * 0.32);
		const shed = long * 0.44;
		const back = y - long / 2 + shed / 2;
		const mouth = back + shed / 2;
		const [w, t] = [wide * 0.47, 0.012];
		k.box('plating', 0, y, z + 0.004, wide, long, 0.014);
		k.box('hull', w - t / 2, back, z + high / 2, t, shed, high, 0.002);
		k.box('hull', 0, back - shed / 2 + t / 2, z + high / 2, w * 2, t, high);
		k.box('hull', 0, back, z + high, w * 2, shed, t, 0.003);
		k.box('crates', 0, mouth, z + high, w * 2.06, 0.014, t * 1.7, 0.003);
		k.box('crates', w, mouth, z + high / 2, t * 1.7, 0.014, high);
		k.parts.push(
			block('nozzles', [0, back + shed * 0.1, z + high / 2], [w * 1.86, shed * 0.7, high * 0.86]),
			block('windows', [0, mouth - shed * 0.06, z + high - t], [w * 1.5, 0.012, 0.006], LIT),
			...[-0.7, 0, 0.7].map((share) =>
				block(
					'hull',
					[w * share, mouth - shed * 0.12, z + high * 0.3],
					[w * 0.34, 0.006, high * 0.56],
					{
						...SOLO
					}
				)
			)
		);
		ribs(
			k,
			'plating',
			w * 0.5,
			[back - shed * 0.44, back + shed * 0.4],
			z + high + 0.009,
			w * 0.9,
			0.007,
			6,
			0.01
		);
		k.box('trim', w * 0.5, back, z + high + 0.016, w * 0.3, shed * 0.36, 0.02, 0.004);
		const open: Span = [mouth + long * 0.05, y + long * 0.47];
		const pads = Math.max(1, Math.round((open[1] - open[0]) / 0.07));
		const step = (open[1] - open[0]) / pads;
		k.parts.push(...squadron(w * 0.52, open[0] + step * 0.55, z + 0.016, pads, step * 0.9));
		hazard(k, w * 1.01, [mouth, open[1]], z + 0.014, 0.014, 10);
		k.box('crates', 0, (mouth + open[1]) / 2, z + 0.012, 0.006, open[1] - mouth, 0.004);
		k.parts.push(...director(0, back - shed * 0.2, z + high + 0.016, Math.min(0.022, wide * 0.1)));
		if (random() < 0.5)
			fence(k, w * 0.96, [back - shed * 0.45, back + shed * 0.4], z + high, 0.014);
		return k.parts;
	},
	/** Stacked decks with wings, masts and gear on the roof. */
	deckhouse({ y, z, wide, long, plan, random }) {
		const k = yard();
		const floors = plan.meters < 70 ? 1 : plan.meters < 400 ? 2 : 3;
		const high = floors * Math.min(0.036, wide * 0.2);
		const pane = high / floors / (plan.meters < 70 ? 2.2 : 3.4);
		const roof = house(k, y + long * 0.44, z, [wide * 0.8, long * 0.86, high], floors, pane, {
			seed: 1 + Math.floor(random() * 90)
		});
		const back = y - long * 0.12;
		const gear = Math.min(wide * 0.3, long * 0.28, 0.08);
		k.box('plating', wide * 0.45, y, z + high * 0.22, wide * 0.1, long * 0.5, high * 0.44, 0.004);
		k.box('trim', wide * 0.46, y + long * 0.2, z + high * 0.5, wide * 0.1, long * 0.12, 0.008);
		funnel(k, wide * 0.17, back - long * 0.12, roof, wide * 0.12, long * 0.15, high * 0.6);
		lattice(k, [0, back + long * 0.16, roof], Math.min(0.022, wide * 0.12), high * 1.5, 4);
		k.parts.push(...roofGear(6, [0, back - long * 0.06, roof + 0.003], 1.1, gear * 0.7));
		fence(k, wide * 0.3, [back - long * 0.2, back + long * 0.26], roof + 0.002, 0.014);
		clutter(
			k,
			5 + Math.floor(random() * 900),
			[0, wide * 0.24],
			[back - long * 0.2, back + long * 0.2],
			roof,
			0.013,
			14
		);
		return k.parts;
	},
	/** A garden or a hall under a framed glass roof. */
	conservatory({ y, z, wide, long, random }) {
		const k = yard();
		const [w, high] = [wide * 0.42, Math.min(0.085, wide * 0.36)];
		const [aft, fore] = [y - long * 0.46, y + long * 0.46];
		const arch = Array.from({ length: 9 }, (_, i): Span => {
			const angle = Math.PI * (i / 8);
			return [Math.cos(angle) * w, Math.sin(angle) * high];
		});
		k.box('hull', 0, y, z + 0.006, w * 2.2, long, 0.026, 0.005);
		k.box('otherCrates', 0, y, z + 0.018, w * 1.8, long * 0.88, 0.008);
		k.parts.push(
			...heap(
				3,
				[-w * 0.8, w * 0.8],
				[aft + 0.02, fore - 0.02],
				z + 0.026,
				high * 0.1,
				Math.min(0.016, w * 0.2),
				22
			).map((part): ModelPart => ({ ...part, color: 'otherCrates' }))
		);
		const loop = (at: number): Point[] => arch.map(([x, up]) => [x, at, z + 0.018 + up]);
		k.parts.push(solid('glass', loop(aft), loop(fore), GLASS));
		const frames = Math.max(4, Math.round(long / 0.034));
		for (let i = 0; i <= frames; i++) {
			const ring = loop(aft + ((fore - aft) * i) / frames);
			const thick = i % frames === 0 ? 0.0055 : 0.003;
			ring.slice(1).forEach((point, n) => {
				k.parts.push(rod('hull', ring[n], point, thick, { ...SOLO, ...(i % 2 ? near : {}) }, 4));
			});
		}
		for (const i of [2, 4, 6]) {
			const [x, up] = arch[i];
			k.parts.push(
				rod('trim', [x, aft, z + 0.018 + up], [x, fore, z + 0.018 + up], 0.0035, SOLO, 4)
			);
		}
		k.parts.push(
			block('windows', [w * 1.06, y, z + 0.008], [0.006, long * 0.8, 0.005], {
				...LIT,
				mirror: true
			})
		);
		for (const end of [-1, 1])
			k.box('plating', 0, y + end * long * 0.47, z + high * 0.25, w * 0.9, 0.02, high * 0.5, 0.004);
		if (random() < 0.6) fence(k, w * 1.14, [aft, fore], z + 0.006, 0.014);
		return k.parts;
	},
	/** A nest of ducts that cross over each other between pumps. */
	ducts({ y, z, wide, long, random }) {
		const k = yard();
		const r = Math.min(wide * 0.055, 0.016);
		const [aft, fore] = [y - long * 0.46, y + long * 0.46];
		k.box('nozzles', 0, y, z + 0.003, wide * 0.96, long, 0.012);
		const colors: Paint[] = ['trim', 'plating', 'crates', 'hull', 'trim'];
		for (let i = 0; i < 6; i++) {
			const [from, to] = [
				wide * (0.05 + i * 0.075),
				wide * (0.05 + Math.floor(random() * 6) * 0.075)
			];
			const turn = aft + long * between(random, [0.2, 0.7]);
			const up = z + r * (1.2 + (i % 3) * 1.7);
			run(
				k,
				colors[i % colors.length],
				[
					[from, aft, up],
					[from, turn, up],
					[to, turn, up],
					[to, fore, up]
				],
				r * between(random, [0.5, 0.95])
			);
		}
		for (const end of [-1, 1]) {
			k.box(
				'hull',
				wide * 0.24,
				y + end * long * 0.46,
				z + r * 2.6,
				wide * 0.46,
				long * 0.07,
				r * 5.4,
				r * 0.7
			);
			k.box(
				'crates',
				wide * 0.24,
				y + end * long * 0.46,
				z + r * 5.5,
				wide * 0.3,
				long * 0.05,
				r * 0.8
			);
		}
		k.parts.push(
			rod('plating', [wide * 0.2, y, z], [wide * 0.2, y, z + r * 7], r * 2.6, { mirror: true }, 14),
			torus('crates', [wide * 0.2, y, z + r * 6], [0, 0, 1], r * 2.7, r * 0.3, { mirror: true }),
			rod(
				'trim',
				[wide * 0.2, y, z + r * 7],
				[wide * 0.2, y, z + r * 7.8],
				r * 1.4,
				{ mirror: true },
				10
			)
		);
		return k.parts;
	},
	/** Boats in their cradles, hung along both edges. */
	boats({ y, z, wide, long, m }) {
		const k = yard();
		const count = Math.max(1, Math.round(long / Math.max(0.055, m * 1.3)));
		const pitch = long / count;
		const [l, w] = [pitch * 0.82, Math.min(wide * 0.2, pitch * 0.4)];
		const up = z + w * 1.05;
		k.box('plating', 0, y, z + 0.004, wide, long, 0.014);
		for (let i = 0; i < count; i++) {
			const at = y - long / 2 + pitch * (i + 0.5);
			for (const x of [wide * 0.36]) {
				k.parts.push(
					block('crates', [x, at, up], [w, l, w * 0.8], {
						mirror: true,
						bevel: w * 0.26,
						front: [0.5, 0.6]
					}),
					block('hull', [x, at - l * 0.06, up + w * 0.42], [w * 0.72, l * 0.66, w * 0.3], {
						mirror: true,
						bevel: w * 0.1,
						front: [0.7, 0.5]
					}),
					block('glass', [x, at + l * 0.24, up + w * 0.42], [w * 0.5, l * 0.1, w * 0.18], {
						mirror: true,
						...GLASS
					}),
					block('nozzles', [x, at - l * 0.5, up], [w * 0.5, l * 0.07, w * 0.4], {
						mirror: true,
						...near
					})
				);
				for (const end of [-0.3, 0.3]) {
					k.box('plating', x, at + l * end, z + w * 0.34, w * 1.1, l * 0.07, w * 0.68);
					k.link(
						[x - w * 0.8, at + l * end, z],
						[x - w * 0.5, at + l * end, up + w * 0.9],
						w * 0.06,
						'trim'
					);
					k.link(
						[x - w * 0.5, at + l * end, up + w * 0.9],
						[x + w * 0.2, at + l * end, up + w * 0.95],
						w * 0.06,
						'trim'
					);
				}
			}
		}
		k.box('hull', wide * 0.09, y, z + 0.022, wide * 0.16, long * 0.9, 0.034, 0.005);
		ribs(
			k,
			'trim',
			wide * 0.09,
			[y - long * 0.42, y + long * 0.42],
			z + 0.04,
			wide * 0.13,
			0.008,
			9,
			0.008
		);
		return k.parts;
	},
	/** A truss boom with a tackle at its end, on a slewing ring, counterweighted. */
	derrick({ y, z, wide, long, random }) {
		const k = yard();
		const foot = y - long * 0.24;
		const r = Math.min(wide * 0.2, long * 0.18, 0.05);
		const rise = r * 2.3;
		k.box('plating', 0, y, z + 0.004, wide, long, 0.014);
		k.parts.push(
			...disc('trim', [0, foot], r * 1.15, [z, z + 0.02], { sides: 20 }),
			rod('crates', [0, foot, z + 0.015], [0, foot, z + rise * 0.6], r * 0.66, SOLO, 14, r * 0.5),
			block('hull', [0, foot - r * 0.3, z + rise * 0.82], [r * 1.5, r * 2.5, r * 1.1], {
				bevel: r * 0.14
			}),
			block('nozzles', [0, foot - r * 1.7, z + rise * 0.8], [r * 1.3, r * 0.7, r * 1.2], {
				bevel: r * 0.1
			}),
			block('glass', [r * 0.52, foot + r * 0.98, z + rise * 0.9], [r * 0.4, r * 0.1, r * 0.5], {
				...SOLO,
				...GLASS
			})
		);
		const boom = yard();
		const reach = long * between(random, [0.62, 0.72]);
		truss(boom, 0, [foot + r, foot + reach], z + rise, [r * 0.24, r * 0.24], 7, r * 0.1);
		k.parts.push(...boom.parts);
		k.parts.push(
			rod('trim', [0, foot, z + rise * 1.2], [0, foot, z + rise * 1.75], r * 0.13, SOLO, 6),
			rod(
				'nozzles',
				[0, foot, z + rise * 1.75],
				[0, foot + reach * 0.96, z + rise * 1.1],
				r * 0.04,
				SOLO,
				4
			),
			rod(
				'nozzles',
				[0, foot, z + rise * 1.75],
				[0, foot - r * 1.7, z + rise * 1.05],
				r * 0.04,
				SOLO,
				4
			),
			rod(
				'nozzles',
				[0, foot + reach * 0.95, z + rise],
				[0, foot + reach * 0.95, z + rise * 0.5],
				r * 0.05,
				SOLO,
				4
			),
			block('crates', [0, foot + reach * 0.95, z + rise * 0.45], [r * 0.5, r * 0.4, r * 0.5], {
				bevel: r * 0.1
			})
		);
		for (const row of [0.05, 0.3]) {
			const size = long * 0.22;
			container(
				k,
				row > 0.1 ? 'otherCrates' : 'crates',
				[wide * 0.34, y + long * row, z + 0.03],
				[wide * 0.26, size, 0.038],
				random
			);
		}
		clutter(
			k,
			9 + Math.floor(random() * 900),
			[r * 1.3, wide * 0.44],
			[y - long * 0.45, y - long * 0.1],
			z + 0.01,
			0.016,
			12
		);
		return k.parts;
	},
	/** A belt up the middle between crushers and heaps of ore. */
	crusher({ y, z, wide, long, random }) {
		const k = yard();
		const seed = 1 + Math.floor(random() * 90);
		const [aft, fore] = [y - long * 0.48, y + long * 0.48];
		k.box('plating', 0, y, z + 0.004, wide, long, 0.014);
		conveyor(k, seed, [aft, fore], z + wide * 0.1, wide * 0.09, Math.min(0.013, wide * 0.06));
		for (const [share, tall] of [
			[-0.3, 1],
			[0.16, 0.75]
		]) {
			const at = y + long * share;
			const high = wide * 0.34 * tall;
			k.box('hull', wide * 0.33, at, z + high / 2, wide * 0.27, long * 0.24, high, 0.005);
			k.box('nozzles', wide * 0.33, at, z + high, wide * 0.22, long * 0.18, 0.01);
			k.box('crates', wide * 0.33, at, z + high * 0.7, wide * 0.28, long * 0.25, high * 0.1);
			ribs(
				k,
				'trim',
				wide * 0.47,
				[at - long * 0.1, at + long * 0.1],
				z + high * 0.35,
				0.008,
				high * 0.5,
				5,
				0.007
			);
			k.link(
				[wide * 0.22, at, z + high * 0.85],
				[wide * 0.06, at, z + wide * 0.16],
				wide * 0.035,
				'trim'
			);
			k.parts.push(
				rod(
					'nozzles',
					[wide * 0.47, at, z + high * 0.5],
					[wide * 0.5, at, z + high * 0.5],
					high * 0.26,
					{ mirror: true },
					14
				)
			);
		}
		k.parts.push(
			...heap(
				seed + 2,
				[wide * 0.22, wide * 0.46],
				[y + long * 0.3, fore],
				z + 0.012,
				0.02,
				0.014,
				14
			).map((part) => ({ ...part, mirror: true }))
		);
		funnel(k, wide * 0.34, y - long * 0.05, z, wide * 0.1, long * 0.08, wide * 0.5);
		return k.parts;
	},
	/** Loading arms and magazines around a pair of capacitor banks. */
	magazine({ y, z, wide, long, random }) {
		const k = yard();
		const [aft, fore] = [y - long * 0.46, y + long * 0.46];
		k.box('plating', 0, y, z + 0.006, wide, long, 0.022, 0.005);
		k.box('hull', 0, y, z + 0.026, wide * 0.2, long * 0.96, 0.034, 0.006);
		k.box('windows', wide * 0.103, y, z + 0.03, 0.003, long * 0.7, 0.005);
		const count = Math.max(3, Math.round(long / 0.04));
		const pitch = (fore - aft) / count;
		const r = Math.min(pitch * 0.38, wide * 0.05);
		for (let i = 0; i < count; i++) {
			const at = aft + pitch * (i + 0.5);
			k.parts.push(
				rod(
					'trim',
					[wide * 0.14, at, z + 0.034],
					[wide * 0.42, at, z + 0.034],
					r,
					{ mirror: true },
					10
				),
				rod(
					'crates',
					[wide * 0.19, at, z + 0.034],
					[wide * 0.22, at, z + 0.034],
					r * 1.12,
					{ mirror: true },
					10
				),
				rod(
					'plating',
					[wide * 0.35, at, z + 0.034],
					[wide * 0.39, at, z + 0.034],
					r * 1.16,
					{ mirror: true },
					10
				)
			);
			k.box(
				i % 3 ? 'plating' : 'faction',
				0,
				at,
				z + 0.046,
				wide * 0.15,
				pitch * 0.66,
				0.01,
				0.002
			);
		}
		k.box('hull', wide * 0.46, y, z + 0.03, wide * 0.07, long * 0.94, 0.042, 0.005);
		ribs(k, 'trim', wide * 0.5, [aft, fore], z + 0.03, 0.006, 0.03, count, 0.008);
		k.parts.push(
			...director(
				0,
				y + long * between(random, [-0.3, 0.3]),
				z + 0.058,
				Math.min(0.03, wide * 0.13)
			)
		);
		return k.parts;
	},
	/** Ball tanks on cradles, joined by tunnels to a lab in the middle. */
	laboratory({ y, z, wide, long, random }) {
		const k = yard();
		const r = Math.min(wide * 0.15, long * 0.19, 0.055);
		k.box('plating', 0, y, z + 0.005, wide * 0.96, long, 0.018, 0.005);
		k.box('hull', 0, y, z + r * 0.8, wide * 0.3, long * 0.9, r * 1.4, r * 0.24);
		k.parts.push(
			block('windows', [wide * 0.152, y, z + r], [0.003, long * 0.7, r * 0.24], {
				...LIT,
				mirror: true,
				surface: 'ports'
			}),
			...[-0.25, 0.25].flatMap((share): ModelPart[] => {
				const at: Point = [wide * 0.34, y + long * share, z + r * 1.25];
				const slice = Array.from({ length: 9 }, (_, i): Span => {
					const angle = (Math.PI * i) / 8;
					return [at[1] - Math.cos(angle) * r, Math.max(0.0004, Math.sin(angle) * r)];
				});
				return [
					lathe(share > 0 ? 'hull' : 'trim', [at[0], at[2]], slice, { mirror: true }),
					torus('crates', at, [0, 0, 1], r * 1.01, r * 0.07, { mirror: true }),
					torus('trim', at, [0, 1, 0], r * 1.01, r * 0.05, { mirror: true }),
					rod(
						'plating',
						[at[0], at[1], z],
						[at[0], at[1], z + r * 0.5],
						r * 0.75,
						{ mirror: true },
						12
					),
					rod(
						'trim',
						[wide * 0.1, at[1], z + r],
						[at[0] - r * 0.6, at[1], z + r],
						r * 0.26,
						{ mirror: true },
						10
					)
				];
			}),
			...roofGear(1, [0, y + long * 0.24, z + r * 1.5], 1.1, r * 1.5)
		);
		lattice(k, [0, y - long * 0.28, z + r * 1.5], r * 0.5, r * between(random, [2, 3.2]), 4);
		return k.parts;
	}
} satisfies Record<string, Group>;

export type GroupKind = keyof typeof GROUPS;

const ROLE_GROUPS: Record<ShipPlan['role'], GroupKind[]> = {
	transport: ['conservatory', 'deckhouse', 'boats', 'antennas', 'hangar', 'ducts'],
	freight: ['gantry', 'derrick', 'refinery', 'deckhouse', 'ducts', 'boats'],
	survey: ['laboratory', 'antennas', 'reactor', 'hangar', 'conservatory', 'ducts'],
	combat: ['magazine', 'reactor', 'deckhouse', 'hangar', 'antennas', 'ducts'],
	mining: ['crusher', 'refinery', 'derrick', 'gantry', 'reactor', 'ducts']
};
const KIT_GROUPS: Partial<Record<ShipPlan['kit'], GroupKind>> = {
	sensor: 'antennas',
	tanks: 'refinery',
	cargo: 'gantry',
	rig: 'derrick',
	hangar: 'hangar'
};

/** How long a ship has to be, in meters, before people and small craft are the right size for these. */
const SMALLEST: Partial<Record<GroupKind, number>> = {
	hangar: 180,
	boats: 90,
	deckhouse: 60,
	conservatory: 40
};

/** The groups for a ship's largest stretches of deck, no two alike: what its kit asks for, then its role's. */
export function groupsFor(plan: ShipPlan, random: Random): GroupKind[] {
	const fits = (kind: GroupKind) => plan.meters >= (SMALLEST[kind] ?? 0);
	const kit = KIT_GROUPS[plan.kit];
	const own = kit && fits(kit) ? kit : undefined;
	const rest = ROLE_GROUPS[plan.role].filter((kind) => kind !== own && fits(kind));
	const shuffled = rest
		.map((kind): [number, GroupKind] => [random(), kind])
		.sort(([a], [b]) => a - b)
		.map(([, kind]) => kind);
	return own ? [own, ...shuffled] : shuffled;
}

export const group = (kind: GroupKind, site: Site): ModelPart[] => GROUPS[kind](site);
