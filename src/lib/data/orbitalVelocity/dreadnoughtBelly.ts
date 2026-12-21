import type { ModelPart } from '$lib/types/orbitalVelocity';
import { clutter, portholes, ribs, type Span } from './kitParts';
import { bothSides, MIRROR, plate } from './shipParts';
import type { Point } from './solidParts';
import { disc, slabs, underBay } from './structures';
import { yard } from './sund';

/** The underside of the main hull, of the prongs and of the gun decks. */
const HULL = -0.085;
const PRONG = -0.06;
const DECK = -0.055;

/**
 * Everything below the Dreadnought: a stepped keel with a reactor in it, four launch bays, a trench of
 * machinery under each prong and the brackets that hold up the gun decks. `tip` is how far the prongs
 * reach and `side` how far out the gun decks do.
 */
export function dreadnoughtBelly(tip: number, side: number): ModelPart[] {
	const k = yard();
	const { parts, box, link, panel } = k;
	/** A step of the keel, narrower at the bottom. */
	const step = (color: ModelPart['color'], right: Span[], [low, high]: Span) =>
		parts.push(plate(color, bothSides(right), [low, high], { top: 1.1 }));
	step(
		'plating',
		[
			[0.04, 0.0],
			[0.15, -0.09],
			[0.17, -0.2],
			[0.17, -0.58],
			[0.13, -0.7]
		],
		[-0.112, HULL + 0.004]
	);
	step(
		'hull',
		[
			[0.02, -0.04],
			[0.075, -0.13],
			[0.085, -0.43]
		],
		[-0.142, -0.11]
	);
	step(
		'hull',
		[
			[0.085, -0.42],
			[0.115, -0.46],
			[0.115, -0.58],
			[0.07, -0.67]
		],
		[-0.142, -0.11]
	);
	step(
		'plating',
		[
			[0.012, -0.08],
			[0.036, -0.16],
			[0.036, -0.38],
			[0.02, -0.42]
		],
		[-0.162, -0.14]
	);
	// Armor in rows along both edges of the keel, with lit galleries between them.
	slabs(k, 'hull', 0.158, [-0.57, -0.13], -0.116, [0.02, 0.012], 9);
	slabs(k, 'plating', 0.066, [-0.39, -0.14], -0.145, [0.014, 0.012], 8);
	portholes(k, 0.175, [-0.57, -0.2], -0.098, 44, 0.005);
	portholes(k, 0.086, [-0.39, -0.14], -0.128, 32, 0.0045);
	portholes(k, 0.086, [-0.39, -0.14], -0.12, 32, 0.0045);
	portholes(k, 0.038, [-0.37, -0.17], -0.152, 26, 0.004);
	ribs(k, 'trim', 0, [-0.38, -0.15], -0.163, 0.06, 0.006, 12, 0.004);
	box('accent', 0, -0.265, -0.166, 0.012, 0.2, 0.004);

	// Launch bays between the keel and its edge.
	for (const y of [-0.2, -0.34]) underBay(k, 0.117, [y - 0.052, y + 0.052], -0.111, 0.046, 0.014);
	for (const y of [-0.27, -0.41]) {
		box('plating', 0.114, y, -0.119, 0.05, 0.022, 0.018, 0.004);
		box('faction', 0.114, y, -0.129, 0.03, 0.006, 0.003);
	}

	// The reactor: rings that step down to a lit core, with coolant lines out to the engines.
	const core: Span = [0, -0.52];
	for (const [r, z, color] of [
		[0.09, -0.15, 'plating'],
		[0.074, -0.16, 'hull'],
		[0.056, -0.17, 'nozzles']
	] as const)
		parts.push(...disc(color, core, r, [z, z + 0.014], { sides: 20 }));
	parts.push(
		...disc('windows', core, 0.048, [-0.173, -0.166], { sides: 20, inner: 0.84, light: 'steady' }),
		...disc('trim', core, 0.036, [-0.18, -0.166], { sides: 12 }),
		...disc('windows', core, 0.014, [-0.183, -0.178], { sides: 8, light: 'steady' })
	);
	for (let i = 0; i < 12; i++) {
		const a = (i / 12) * Math.PI * 2;
		const at = (r: number, z: number): Point => [Math.cos(a) * r, core[1] + Math.sin(a) * r, z];
		parts.push(
			...disc('trim', [at(0.082, 0)[0], at(0.082, 0)[1]], 0.005, [-0.157, -0.148], {
				sides: 6,
				mirror: false,
				closeUp: true
			})
		);
	}
	for (const [x, r] of [
		[0.03, 0.006],
		[0.046, 0.005],
		[0.06, 0.004]
	]) {
		link([x, -0.6, -0.146], [x + 0.06, -0.74, -0.108], r, 'trim');
		link([x + 0.06, -0.74, -0.108], [x + 0.07, -0.88, -0.1], r, 'trim');
	}

	// Under the engine block: heat exchangers, a skid and the thrust frames.
	box('plating', 0, -0.79, -0.1, 0.36, 0.17, 0.02, 0.006);
	for (const x of [0.052, 0.235]) {
		box('nozzles', x, -0.79, -0.112, 0.07, 0.14, 0.008);
		ribs(k, 'plating', x, [-0.855, -0.725], -0.116, 0.066, 0.006, 16, 0.004);
		box('hull', x - 0.038, -0.79, -0.114, 0.006, 0.15, 0.014);
		box('hull', x + 0.038, -0.79, -0.114, 0.006, 0.15, 0.014);
	}
	box('accent', 0.15, -0.79, -0.112, 0.02, 0.14, 0.004);

	// Flanks of the main hull, outside the keel.
	for (let i = 0; i < 6; i++) {
		const y = -0.14 - i * 0.082;
		box(i % 2 ? 'hull' : 'plating', 0.232, y, HULL - 0.005, 0.09, 0.066, 0.014, 0.004);
		box('nozzles', 0.232, y, HULL - 0.013, 0.05, 0.036, 0.005);
		ribs(k, 'trim', 0.232, [y - 0.016, y + 0.016], HULL - 0.016, 0.046, 0.004, 4, 0.003, true);
		link([0.19, y - 0.04, HULL - 0.008], [0.282, y - 0.04, HULL - 0.008], 0.004, 'trim');
	}
	link([0.186, -0.1, HULL - 0.01], [0.186, -0.6, HULL - 0.01], 0.006, 'trim');

	// Brackets that carry the gun decks, with a walkway of windows along them.
	for (let i = 0; i < 6; i++) {
		const y = 0.12 - i * 0.11;
		link([0.27, y - 0.03, HULL], [side - 0.03, y, DECK - 0.004], 0.009, 'hull');
		box('plating', side - 0.035, y, DECK - 0.008, 0.05, 0.05, 0.018, 0.005);
		box('windows', side - 0.035, y, DECK - 0.018, 0.026, 0.004, 0.003);
	}
	box('plating', side - 0.055, -0.17, DECK - 0.003, 0.014, 0.62, 0.01);
	portholes(k, side - 0.046, [-0.46, 0.12], DECK - 0.004, 40, 0.005);

	// The catapult machinery under the launch deck.
	box('plating', 0, 0.17, -0.056, 0.11, 0.34, 0.016, 0.004);
	box('nozzles', 0, 0.17, -0.066, 0.03, 0.32, 0.006);
	ribs(k, 'trim', 0, [0.02, 0.32], -0.068, 0.1, 0.008, 13, 0.006);
	link([0.036, 0.01, -0.068], [0.036, 0.33, -0.068], 0.005, 'trim');

	// A trench under each prong, armored along both sides and lit inside.
	const middle = (y: number) => 0.145 - ((y - 0.05) / (tip - 0.05)) * 0.043;
	const outer = (y: number) => (y > tip * 0.45 ? 0.21 - ((y / tip - 0.45) / 0.55) * 0.09 : 0.23);
	const from = 0.04;
	const to = tip * 0.94;
	panel(
		'nozzles',
		[
			[middle(from) - 0.022, from],
			[middle(to) - 0.012, to],
			[middle(to) + 0.012, to],
			[middle(from) + 0.022, from]
		],
		PRONG - 0.004,
		PRONG + 0.002
	);
	const count = 13;
	const pitch = (to - from) / count;
	for (let i = 0; i < count; i++) {
		const [a, b] = [from + pitch * i, from + pitch * (i + 0.86)];
		const share = 1 - i / count;
		const half = 0.012 + 0.012 * share;
		const rail = (color: ModelPart['color'], s: number, low: number, inset: number) => {
			const edge = (y: number) => (s < 0 ? 0.07 : outer(y) - 0.008);
			parts.push(
				plate(
					color,
					[
						[middle(a) + s * half, a + inset],
						[middle(b) + s * half, b - inset],
						[edge(b) - s * inset, b - inset],
						[edge(a) - s * inset, a + inset]
					],
					[low, PRONG + 0.002],
					MIRROR
				)
			);
		};
		rail(i % 3 === 1 ? 'plating' : 'hull', -1, PRONG - 0.014, 0);
		rail(i % 3 === 2 ? 'plating' : 'hull', 1, PRONG - 0.014, 0);
		if (i % 2 === 0) rail('plating', 1, PRONG - 0.021, 0.01);
		const y = (a + b) / 2;
		box(
			i % 4 === 2 ? 'faction' : 'plating',
			middle(y),
			y,
			PRONG - 0.007,
			half * 1.7,
			pitch * 0.4,
			0.012,
			0.003
		);
		box('trim', middle(y), b, PRONG - 0.01, half * 2.1, 0.006, 0.01);
		for (const s of [-1, 1])
			parts.push({
				color: 'windows',
				at: [middle(y) + s * half * 0.92, y, PRONG - 0.008],
				size: [0.002, pitch * 0.6, 0.005],
				surface: 'ports',
				light: 'steady',
				mirror: true
			});
	}
	clutter(k, 211, [0.02, 0.15], [-0.68, -0.6], -0.114, 0.011, 14, -1);
	clutter(k, 223, [0.19, 0.28], [-0.62, 0], HULL, 0.01, 26, -1);
	return parts;
}
