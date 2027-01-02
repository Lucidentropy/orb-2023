import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between, type Random } from '$lib/orbitalVelocity/random';
import { sensorBall } from '../explorerParts';
import { LIT } from '../hullForms';
import { MIRROR, block } from '../shipParts';
import { beam, blend, solid, type Point } from '../solidParts';
import { truss } from '../structures';
import { yard } from '../sund';
import { bays, bottle, rod, torus } from '../workboatParts';
import { fittingSize, twins } from './dress';
import { freight } from './gear';
import { sideRows, type Hull } from './hull';
import { nose } from './noses';
import { OPEN_BAY, skinFor, type Span } from './sections';
import { shipRandom, type ShipPlan } from './settings';

/** What an open frame carries: a length on both sides of the keel, from `aft` to `fore`. */
type Module = (bay: { aft: number; fore: number; w: number; z: number; h: number }) => ModelPart[];

function modules(plan: ShipPlan, random: Random): Module[] {
	const size = fittingSize(plan);
	const cans: Module = ({ aft, fore, w, z, h }) => {
		const long = fore - aft;
		const r = Math.min(h * 0.5, w * 0.4);
		const k = yard();
		k.parts.push(
			...bottle([w * 0.6, z], [aft + long * 0.05, fore - long * 0.05], r, 'hull', MIRROR)
		);
		for (const share of [0.22, 0.78])
			k.parts.push(
				torus('trim', [w * 0.6, aft + long * share, z], [0, 1, 0], r * 1.03, r * 0.06, MIRROR)
			);
		k.link([0, (aft + fore) / 2, z + h * 0.1], [w * 0.5, (aft + fore) / 2, z], r * 0.16, 'plating');
		k.link([w * 0.2, aft, z + h * 0.42], [w * 0.2, fore, z + h * 0.42], r * 0.07, 'crates');
		return k.parts;
	};
	const balls: Module = ({ aft, fore, w, z, h }) => {
		const y = (aft + fore) / 2;
		const r = Math.min(h * 0.52, (fore - aft) * 0.45, w * 0.44);
		return [
			...twins(sensorBall([w * 0.56, y, z], r, 90, z - r * 1.1, 1)),
			rod('plating', [0, y, z], [w * 0.5, y, z], r * 0.3, MIRROR),
			torus('trim', [w * 0.56, y, z], [1, 0, 0], r * 1.04, r * 0.06, MIRROR)
		];
	};
	const boxes: Module = ({ aft, fore, w, z, h }) => {
		const count = Math.max(1, Math.round((fore - aft) / 0.15));
		const long = (fore - aft) / count;
		return Array.from({ length: count * 2 }, (_, i) =>
			twins(
				freight(
					plan,
					random,
					[w * 0.57, aft + long * (Math.floor(i / 2) + 0.5), z + (i % 2 ? 0.25 : -0.25) * h],
					[w * 0.78, long * 0.94, h * 0.48]
				)
			)
		).flat();
	};
	const cabin: Module = ({ aft, fore, w, z, h }) => {
		const lip = (fore - aft) * 0.09;
		const skin = skinFor(
			{ ...plan, rounding: 0 },
			[
				[fore, w * 0.34, z + h * 0.42, z - h * 0.42, 0.4],
				[fore - lip, w * 0.42, z + h * 0.52, z - h * 0.52, 0.4],
				[aft + lip, w * 0.42, z + h * 0.52, z - h * 0.52, 0.4],
				[aft, w * 0.34, z + h * 0.42, z - h * 0.42, 0.4]
			],
			w * 0.56
		);
		const range: Span = [aft + lip * 1.4, fore - lip * 1.4];
		const kinds =
			plan.role === 'transport'
				? (['windows', 'locker'] as const)
				: (['vent', 'locker', 'pipes', 'door'] as const);
		const count = Math.max(1, Math.round((range[1] - range[0]) / 0.1));
		return [
			...skin.body('hull'),
			skin.band('faction', [fore - lip * 1.9, fore - lip * 1.3], 0.004),
			...bays(skin, random, range, count, 2, [0.12, 0.88], size, kinds).map((part) => ({
				...part,
				mirror: true
			})),
			...skin.ribs('trim', 6, range, 0, [0.15, 0.85], 0.008, 0.01)
		];
	};
	return {
		transport: [cabin, cabin, cans],
		freight: [boxes, boxes, cans],
		survey: [balls, cabin, cans, balls],
		combat: [cabin, cans],
		mining: [boxes, cabin, boxes]
	}[plan.role];
}

function spine(plan: ShipPlan, body: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.hull, 'spine');
	const [aft, fore] = OPEN_BAY;
	const [, half, top, bottom] = body.at((aft + fore) / 2);
	const [w, z, h] = [half, (top + bottom) / 2, top - bottom];
	const k = yard();
	const girth = Math.min(w * 0.3, h * 0.28);
	truss(k, 0, [aft - 0.03, fore + 0.05], z, [girth, girth], 9, 0.013);
	k.box('plating', 0, (aft + fore) / 2, z, girth * 1.1, fore - aft + 0.06, girth * 0.8, 0.006);
	const count = plan.meters < 150 ? 3 : 4 + Math.floor(random() * 2);
	const pitch = (fore - aft) / count;
	const kinds = modules(plan, random);
	const main = kinds[Math.floor(random() * kinds.length)];
	for (let i = 0; i < count; i++) {
		const [from, to] = [aft + pitch * (i + 0.07), aft + pitch * (i + 0.93)];
		const kind = random() < 0.62 ? main : kinds[Math.floor(random() * kinds.length)];
		k.parts.push(...kind({ aft: from, fore: to, w, z, h }));
		const y = aft + pitch * i;
		if (i)
			k.parts.push(
				...skinFor({ ...plan, rounding: 0 }, [
					[y + 0.007, girth * 1.5, z + h * 0.34, z - h * 0.34, 0.5],
					[y - 0.007, girth * 1.5, z + h * 0.34, z - h * 0.34, 0.5]
				]).body('trim')
			);
	}
	for (const up of [-1, 1])
		k.link(
			[w * 0.12, aft, z + up * (girth + 0.018)],
			[w * 0.12, fore, z + up * (girth + 0.018)],
			0.008,
			'crates'
		);
	return k.parts;
}

function flatbed(plan: ShipPlan, body: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.hull, 'flatbed');
	const [aft, fore] = OPEN_BAY;
	const [, w, top, bottom] = body.at((aft + fore) / 2);
	const h = top - bottom;
	const floor = bottom + h * 0.34;
	const slab = skinFor({ ...plan, rounding: 0 }, [
		[fore + 0.02, w, floor, bottom, 0.3],
		[aft - 0.02, w, floor, bottom, 0.3]
	]);
	const range: Span = [aft + 0.02, fore - 0.02];
	const k = yard();
	k.parts.push(
		...slab.body('plating'),
		...twins(
			bays(slab, random, range, 8, 2, [0.1, 0.9], fittingSize(plan), ['pipes', 'vent', 'locker'])
		),
		...slab.ribs('trim', 12, range, 4, [0.06, 0.94], 0.012, 0.016)
	);
	const rows = plan.meters < 90 ? 4 : plan.meters < 300 ? 6 : 8;
	const lanes = plan.meters < 90 ? 1 : plan.meters < 300 ? 2 : 3;
	const layers = plan.meters < 90 ? 1 : 2;
	const long = (fore - aft - 0.03) / rows;
	const wide = (w * 0.97) / lanes;
	const roof = top + h * 0.22 * (layers - 1);
	const tall = (roof - floor) / layers;
	const empty = random() * 0.3;
	for (let row = 0; row < rows; row++) {
		const y = aft + 0.015 + long * (row + 0.5);
		for (let lane = 0; lane < lanes * 2; lane++) {
			const x = (lane - lanes + 0.5) * wide;
			const stack = random() < empty ? layers - 1 : layers;
			for (let layer = 0; layer < stack; layer++)
				k.parts.push(
					...freight(
						plan,
						random,
						[x, y, floor + tall * (layer + 0.5) + 0.002],
						[wide * 0.93, long * 0.93, tall * 0.95]
					)
				);
		}
	}
	for (let i = 0; i <= rows; i += 2) {
		const y = aft + 0.015 + long * i;
		k.box('trim', w * 1.01, y, (floor + roof) / 2, 0.016, 0.02, roof - floor + 0.02);
	}
	return k.parts;
}

function ring(plan: ShipPlan, body: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.hull, 'ring');
	const y = between(random, [-0.02, 0.1]);
	const [, half, top, bottom] = body.at(y);
	const z = (top + bottom) / 2;
	const r = half + between(random, [0.27, 0.36]) * Math.min(1.1, body.breadth);
	const thick = between(random, [0.045, 0.06]);
	const long = between(random, [0.09, 0.15]);
	const sides = plan.rounding > 0 ? 32 : 16;
	const at = (i: number, size: number, along: number): Point => {
		const angle = ((i + 0.5) / sides) * Math.PI * 2;
		return [Math.cos(angle) * size, along, z + Math.sin(angle) * size];
	};
	const k = yard();
	const wall = (
		color: 'hull' | 'nozzles' | 'plating' | 'trim' | 'faction' | 'windows',
		i: number,
		size: Span,
		along: Span,
		more = {}
	) =>
		k.parts.push({
			color,
			low: [
				at(i, size[0], along[0]),
				at(i + 1, size[0], along[0]),
				at(i + 1, size[0], along[1]),
				at(i, size[0], along[1])
			],
			high: [
				at(i, size[1], along[0]),
				at(i + 1, size[1], along[0]),
				at(i + 1, size[1], along[1]),
				at(i, size[1], along[1])
			],
			...more
		} as ModelPart);
	const [aft, fore] = [y - long / 2, y + long / 2];
	for (let i = 0; i < sides; i++) {
		wall('hull', i, [r - thick / 2, r + thick / 2], [aft, fore]);
		wall(
			'plating',
			i,
			[r - thick * 0.62, r + thick * 0.62],
			[aft + long * 0.36, aft + long * 0.64]
		);
		if (i % 2)
			wall(
				'plating',
				i,
				[r + thick * 0.5, r + thick * 0.6],
				[fore - long * 0.28, fore - long * 0.06]
			);
		if (i % 4 === 1)
			wall(
				'faction',
				i,
				[r + thick * 0.5, r + thick * 0.56],
				[aft + long * 0.06, aft + long * 0.28]
			);
		for (const end of [aft - 0.003, fore - 0.001]) {
			const ridge: Span = [end, end + 0.004];
			wall('nozzles', i, [r - thick * 0.26, r + thick * 0.26], ridge);
			for (const share of [0.14, 0.44, 0.74]) {
				const [a, b] = [i + share, i + share + 0.16];
				const face = (along: number): Point[] => [
					at(a, r - thick * 0.15, along),
					at(b, r - thick * 0.15, along),
					at(b, r + thick * 0.15, along),
					at(a, r + thick * 0.15, along)
				];
				k.parts.push(solid('windows', face(ridge[0] - 0.002), face(ridge[1] + 0.002), LIT));
			}
		}
	}
	const spokes = random() < 0.5 ? 4 : 6;
	for (let i = 0; i < spokes; i++) {
		const angle = ((i + 0.5) / spokes) * Math.PI * 2;
		const to = (size: number, along = y): Point => [
			Math.cos(angle) * size,
			along,
			z + Math.sin(angle) * size
		];
		k.link(to(half * 0.6), to(r), thick * 0.28, 'hull');
		for (const end of [-1, 1])
			k.link(to(half * 0.7, y + end * 0.13), to(r * 0.96, y), thick * 0.13, 'trim');
		k.parts.push(
			...[0.35, 0.7].map((share) => {
				const mid = blend(half, r, share);
				return rod(
					'plating',
					to(mid - 0.012),
					to(mid + 0.012),
					thick * 0.42,
					{ mirror: false },
					10
				);
			})
		);
	}
	return k.parts;
}

/** Thick slabs stacked on each other, each shorter than the one under it, with machinery between. */
function layered(plan: ShipPlan, body: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.hull, 'layers');
	const parts: ModelPart[] = [];
	const tiers = plan.meters < 250 ? 2 : 3;
	const thick = 0.052 * body.depth;
	let lift = 0;
	for (let tier = 0; tier < tiers; tier++) {
		const share = 1 - tier * between(random, [0.17, 0.24]);
		const [fore, aft] = [0.72 * share - tier * 0.05, -0.7];
		const stops = [fore, blend(fore, aft, 0.28), blend(fore, aft, 0.62), aft];
		const row = (grow: number, from: number, to: number) => {
			return stops.map((y, i): [number, number, number, number, number] => {
				const [, w, top] = body.at(y);
				return [
					y + (i ? 0 : grow * 0.6),
					(w * share - tier * 0.02) * (i ? 1 : 0.62) + grow,
					top + lift + to,
					top + lift + from,
					0.3
				];
			});
		};
		const gap = skinFor({ ...plan, rounding: 0 }, row(-0.02, -0.02, 0.016));
		const slab = skinFor({ ...plan, rounding: 0 }, row(0.006, 0.014, thick));
		parts.push(...gap.body('nozzles'), ...slab.body('hull'));
		for (let i = 1; i < stops.length; i++) {
			const [from, to]: Span = [stops[i] + 0.012, stops[i - 1] - 0.012];
			const count = Math.max(2, Math.round((to - from) / 0.1));
			for (const face of [1, 7])
				parts.push(...slab.ribs('plating', count, [from, to], face, [0.1, 0.9], 0.02, 0.006));
			parts.push(
				...twins(
					bays(slab, random, [from, to], count, 2, [0.16, 0.84], fittingSize(plan) * 0.8, [
						'vent',
						'shutter',
						'pipes'
					])
				),
				slab.band(i === 1 ? 'faction' : 'trim', [stops[i - 1] - 0.022, stops[i - 1] - 0.008], 0.004)
			);
		}
		lift += thick;
	}
	return parts;
}

export const layersOn = (plan: ShipPlan, body: Hull) =>
	plan.hull === 'layered' ? (plan.meters < 250 ? 2 : 3) * 0.052 * body.depth : 0;

function manta(plan: ShipPlan, body: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.hull, 'manta');
	const parts: ModelPart[] = [];
	const tip = body.at(-0.38)[1];
	const [, , top, bottom] = body.at(-0.3);
	const z = (top + bottom) / 2;
	const reach = between(random, [0.2, 0.42]);
	const pod = skinFor(
		plan,
		[
			[-0.3 + reach, 0.014, z + 0.02, z - 0.02, 0.4],
			[-0.3 + reach * 0.5, 0.04, z + 0.05, z - 0.05, 0.4],
			[-0.56, 0.046, z + 0.055, z - 0.055, 0.4],
			[-0.7, 0.03, z + 0.035, z - 0.035, 0.4]
		],
		tip * 0.985
	);
	parts.push(
		...pod.body('hull'),
		pod.band('faction', [-0.24, -0.2], 0.005),
		pod.band('trim', [-0.55, -0.53], 0.005),
		...pod.ribs('nozzles', 6, [-0.48, -0.3], 0, [0.15, 0.85], 0.012, 0.006)
	);
	for (const share of [0.38, 0.62, 0.82]) {
		const x = tip * share;
		const fore = body.rows.find(([, w], i) => i > 0 && w >= x)?.[0] ?? 0;
		const front = Math.min(0.5, fore - 0.05);
		const back = -0.52;
		const at = (y: number): Point => [x, y, body.at(y)[2] + 0.002];
		const stops = [
			front,
			...body.rows.map(([y]) => y).filter((y) => y < front - 0.02 && y > back + 0.02),
			back
		];
		for (let i = 1; i < stops.length; i++)
			parts.push(beam('trim', at(stops[i]), at(stops[i - 1]), 0.014, 0.012, MIRROR));
	}
	const flap = body.at(-0.6)[1];
	parts.push(
		block('plating', [flap * 0.62, -0.66, z], [flap * 0.5, 0.09, 0.034], {
			...MIRROR,
			bevel: 0.008
		})
	);
	return parts;
}

/** A raised fuselage down the middle of the wing, and panels that follow its front edges. */
function mantaBack(plan: ShipPlan, body: Hull): ModelPart[] {
	const w = MANTA_BACK * body.breadth;
	const lift = raisedOn(plan, body);
	const row = (y: number, wide: number, up: number): [number, number, number, number, number] => {
		const [, , top] = body.at(y);
		return [y, w * wide, top + lift * up, top - 0.03, 0.6];
	};
	const back = skinFor({ ...plan, rounding: 0 }, [
		row(0.62, 0.5, 0.05),
		row(0.5, 0.94, 1),
		row(-0.06, 1.06, 1),
		row(-0.56, 1.06, 1),
		row(-0.75, 0.8, 0.7)
	]);
	return [
		...back.body('hull'),
		back.band('trim', [0.47, 0.485], 0.004),
		...back.ribs('plating', 9, [-0.5, 0.4], 1, [0.1, 0.9], 0.02, 0.006),
		...back.ribs('plating', 9, [-0.5, 0.4], 7, [0.1, 0.9], 0.02, 0.006)
	];
}

/** Blocks with noses of their own at both ends of the crosspiece, and a bow between them. */
function hammer(plan: ShipPlan, body: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.hull, 'hammerhead');
	const [, half, top, bottom] = body.at(0.8);
	const tall = top - bottom;
	const reach = between(random, [0.02, 0.12]);
	const pod = skinFor(
		{ ...plan, rounding: 0 },
		[
			[0.9 + reach, 0.03, bottom + tall * 0.42, bottom + tall * 0.1, 0.4],
			[0.82 + reach, 0.055, top + 0.006, bottom - 0.02, 0.4],
			[0.66, 0.062, top + 0.022, bottom - 0.026, 0.4],
			[0.56, 0.05, top + 0.01, bottom - 0.012, 0.4],
			[0.48, 0.032, top - 0.02, bottom + 0.02, 0.4]
		],
		half * 0.98
	);
	const z = (top + bottom) / 2;
	return [
		...twins(pod.body('hull')),
		...nose(plan, pod, random),
		pod.band('faction', [0.63, 0.655], 0.004),
		pod.band('trim', [0.79, 0.8], 0.004),
		...twins(
			bays(pod, random, [0.67, 0.78], 1, 2, [0.1, 0.9], fittingSize(plan), ['vent', 'radiator'])
		),
		block(
			'nozzles',
			[half * 0.48, 0.992, z - tall * 0.16],
			[half * 0.52, 0.012, tall * 0.2],
			MIRROR
		),
		...[0.3, 0.42, 0.54, 0.66].map((share) =>
			block('trim', [half * share, 0.998, z - tall * 0.16], [0.006, 0.014, tall * 0.26], MIRROR)
		)
	];
}

/** Girders that tie both hulls to the middle one. */
function catamaran(plan: ShipPlan, body: Hull): ModelPart[] {
	const side = sideRows(plan, body)!;
	const k = yard();
	for (const y of [0.4, 0.5, 0.6]) {
		const [, half, top, bottom] = body.at(y);
		const z = (top + bottom) / 2;
		k.link([half * 0.6, y - 0.03, z + 0.02], [side.x, y + 0.02, z], 0.013, 'plating');
		k.link([half * 0.6, y + 0.03, z - 0.03], [side.x, y - 0.02, z - 0.02], 0.008, 'trim');
	}
	return k.parts;
}

const MANTA_BACK = 0.19;
/** How far decks and machinery are raised above the frame itself. */
export const raisedOn = (plan: ShipPlan, body: Hull) =>
	plan.hull === 'manta' ? 0.055 * body.depth : layersOn(plan, body);
export const raisedHalf = (plan: ShipPlan, body: Hull) =>
	plan.hull === 'manta' ? MANTA_BACK * body.breadth * 0.86 : 1;

const BUILDERS: Partial<Record<ShipPlan['hull'], (plan: ShipPlan, body: Hull) => ModelPart[]>> = {
	spine,
	flatbed,
	ring,
	layered,
	hammer,
	catamaran,
	manta: (plan, body) => [...manta(plan, body), ...mantaBack(plan, body)]
};

/** What only this frame has, beyond its plated lengths of hull. */
export const frameParts = (plan: ShipPlan, body: Hull): ModelPart[] =>
	BUILDERS[plan.hull]?.(plan, body) ?? [];
