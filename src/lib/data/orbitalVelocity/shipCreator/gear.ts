import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between, type Random } from '$lib/orbitalVelocity/random';
import { collar, director, exchanger, trunk } from '../capitalParts';
import { hexagons, sensorBall } from '../explorerParts';
import { dice, LIT, near } from '../hullForms';
import { clutter, funnel, ribs } from '../kitParts';
import { stow, type Kind } from '../loads';
import { bins, hazard } from '../miningParts';
import { ARM_GROUPS, robotArm } from '../robotArm';
import { block, GLASS, mast } from '../shipParts';
import { solid, type Paint, type Point } from '../solidParts';
import { disc } from '../structures';
import { yard } from '../sund';
import { bottle, cover, grate, roofGear } from '../workboatParts';
import type { ShipPlan } from './settings';
import type { Span } from './sections';

/** A free patch of deck: its middle, its height, and how wide and long it is. */
export interface Patch {
	y: number;
	z: number;
	wide: number;
	long: number;
	/** How far the deck around it goes out to each side, if it's level there. */
	edge?: number;
}

export interface Site extends Patch {
	plan: ShipPlan;
	random: Random;
	/** The size of a fitting of about a meter. */
	m: number;
}

type Fitting = (site: Site) => ModelPart[];

const shade = (random: Random): Paint[] =>
	random() < 0.5 ? ['crates', 'otherCrates', 'hull', 'trim'] : ['otherCrates', 'trim', 'crates'];

const CARGO: Record<ShipPlan['role'], Kind[]> = {
	transport: ['container', 'crates', 'tarp'],
	freight: ['container', 'pair', 'stack', 'reefer', 'tank', 'pipes', 'crates'],
	survey: ['spheres', 'tank', 'crates', 'machine'],
	combat: ['container', 'crates', 'machine'],
	mining: ['hopper', 'pipes', 'drums', 'machine', 'hopper']
};

/** Freight for one place on deck. */
export function freight(plan: ShipPlan, random: Random, at: Point, size: Point): ModelPart[] {
	const kinds = CARGO[plan.role];
	const paints = shade(random);
	return stow(
		{
			aboard: true,
			kind: kinds[Math.floor(random() * kinds.length)],
			paint: paints[Math.floor(random() * paints.length)],
			paints,
			random
		},
		at,
		size
	);
}

const FITTINGS = {
	radiators({ y, z, wide, long, m }) {
		const k = yard();
		const high = Math.min(wide * 0.4, 0.07);
		const count = Math.max(5, Math.round(long / Math.max(0.014, m * 0.3)));
		k.box('plating', 0, y, z + 0.006, wide * 0.94, long, 0.02, 0.004);
		ribs(
			k,
			'trim',
			wide * 0.25,
			[y - long * 0.45, y + long * 0.45],
			z + high / 2,
			wide * 0.38,
			high,
			count,
			long / count / 3.2
		);
		for (const x of [wide * 0.045, wide * 0.46])
			k.box('hull', x, y, z + high * 0.5, wide * 0.035, long * 0.96, high * 1.14, 0.003);
		for (const end of [-1, 1])
			k.box(
				'crates',
				wide * 0.25,
				y + end * long * 0.47,
				z + high * 0.5,
				wide * 0.42,
				0.01,
				high * 1.06
			);
		return k.parts;
	},
	vents({ y, z, wide, long }) {
		return [
			...grate([wide * 0.25, y, z + 0.008], wide * 0.42, long * 0.9, 9, true),
			...trunk(0, y, z + 0.012, wide * 0.1, long * 0.9)
		];
	},
	hatch({ y, z, wide, long }) {
		const k = yard();
		k.box('nozzles', 0, y, z + 0.004, wide, long, 0.014);
		k.box('hull', wide * 0.24, y, z + 0.014, wide * 0.46, long * 0.9, 0.016, 0.004);
		ribs(
			k,
			'trim',
			wide * 0.24,
			[y - long * 0.42, y + long * 0.42],
			z + 0.024,
			wide * 0.4,
			0.01,
			5,
			long * 0.03
		);
		hazard(k, wide * 0.5, [y - long * 0.46, y + long * 0.46], z + 0.018, 0.018, 9);
		for (const end of [-1, 1])
			k.box(
				'plating',
				wide * 0.24,
				y + end * long * 0.47,
				z + 0.018,
				wide * 0.2,
				0.02,
				0.026,
				0.004
			);
		return k.parts;
	},
	tanks({ y, z, wide, long, random }) {
		const k = yard();
		const pairs = wide / long > 0.9 ? 2 : 1;
		const r = Math.min((wide / (pairs * 4)) * 0.94, long * 0.22, 0.065);
		const paint: Paint = random() < 0.6 ? 'trim' : 'hull';
		k.box('plating', 0, y, z + 0.004, wide * 0.96, long * 0.9, 0.018, 0.004);
		for (let i = 0; i < pairs; i++) {
			const x = r * 1.1 + i * r * 2.15;
			k.parts.push(
				...bottle([x, z + r + 0.016], [y - long * 0.47, y + long * 0.47], r, paint, {
					mirror: true
				})
			);
			for (const end of [-0.26, 0.26])
				k.box('nozzles', x, y + long * end, z + r * 0.5, r * 1.9, long * 0.05, r * 1.1);
		}
		k.link(
			[r * 0.1, y - long * 0.3, z + r * 2.2],
			[r * 0.1, y + long * 0.3, z + r * 2.2],
			r * 0.09,
			'crates'
		);
		return k.parts;
	},
	dish({ y, z, wide, long }) {
		const size = Math.min(wide * 0.5, long * 0.56, 0.16);
		return [
			...collar(0, y - size * 0.2, z + 0.004, size * 0.42),
			...roofGear(1, [0, y, z + 0.016], 1.7, size)
		];
	},
	radar({ y, z, wide, long }) {
		const size = Math.min(wide * 0.5, long * 0.55, 0.13);
		return [
			block('plating', [0, y, z + 0.008], [wide * 0.5, long * 0.6, 0.024], { bevel: 0.005 }),
			...roofGear(6, [0, y, z + 0.018], 2.2, size)
		];
	},
	sensor({ y, z, wide, long }) {
		const r = Math.min(wide * 0.3, long * 0.34, 0.085);
		return [
			block('plating', [0, y, z + 0.004], [r * 2.3, r * 2.6, 0.02], { bevel: 0.005 }),
			...sensorBall([0, y, z + r * 1.5], r, 72, z + 0.01, 2)
		];
	},
	hexagons({ y, z, wide, long }) {
		const r = Math.min(wide * 0.13, long * 0.15, 0.036);
		const k = yard();
		k.box('plating', 0, y, z + 0.006, r * 3, r * 4, 0.024, 0.005);
		k.link([r * 1.3, y - r, z + 0.01], [r * 0.4, y, z + r * 2.4], r * 0.16, 'trim');
		k.link([r * 1.3, y + r, z + 0.01], [r * 0.4, y, z + r * 2.4], r * 0.16, 'trim');
		return [
			...k.parts,
			...hexagons([0, y, z + r * 2.5], [0, 0.5, 1], r, 2, { curve: 0.9 / (r * 30), thick: 0.006 })
		];
	},
	funnels({ y, z, wide, long, random }) {
		const k = yard();
		const count = long > 0.17 ? 2 : 1;
		const high = between(random, [0.05, 0.085]);
		const w = Math.min(wide * 0.24, 0.07);
		for (let i = 0; i < count; i++)
			funnel(
				k,
				wide * 0.24,
				y + (i - (count - 1) / 2) * long * 0.46,
				z,
				w,
				(long / count) * 0.66,
				high
			);
		clutter(
			k,
			11 + Math.floor(random() * 80),
			[0, wide * 0.1],
			[y - long * 0.4, y + long * 0.4],
			z,
			0.018,
			9
		);
		return k.parts;
	},
	director({ y, z, wide, long }) {
		const r = Math.min(wide * 0.22, long * 0.22, 0.05);
		return [
			block('plating', [0, y, z + 0.01], [r * 3.2, long * 0.8, 0.03], { bevel: 0.008 }),
			...director(0, y, z + 0.032, r),
			...exchanger(wide * 0.36, y, z + 0.012, wide * 0.2, long * 0.8)
		];
	},
	cells({ y, z, wide, long, m }) {
		const k = yard();
		const size = Math.max(0.026, m * 0.5);
		const [across, along] = [Math.floor((wide * 0.46) / size), Math.floor((long * 0.9) / size)];
		k.box('plating', 0, y, z + 0.006, wide, long, 0.022, 0.004);
		for (let i = 0; i < Math.max(1, across); i++)
			for (let j = 0; j < Math.max(1, along); j++) {
				const [x, at] = [size * (i + 0.62), y + size * (j - (along - 1) / 2)];
				k.box('nozzles', x, at, z + 0.018, size * 0.86, size * 0.86, 0.006);
				k.box(
					(i + j) % 5 ? 'hull' : 'crates',
					x,
					at,
					z + 0.022,
					size * 0.66,
					size * 0.66,
					0.01,
					0.003
				);
			}
		return k.parts;
	},
	cargo({ y, z, wide, long, plan, random }) {
		const k = yard();
		const high = Math.min(0.085, wide * 0.4);
		const rows = Math.max(1, Math.round(long / 0.16));
		k.box('plating', 0, y, z + 0.004, wide, long, 0.014);
		for (const side of [-1, 1])
			for (let i = 0; i < rows; i++)
				k.parts.push(
					...freight(
						plan,
						random,
						[side * wide * 0.25, y + (long * (i + 0.5)) / rows - long / 2, z + 0.012 + high / 2],
						[wide * 0.47, (long / rows) * 0.94, high]
					)
				);
		return k.parts;
	},
	crane({ y, z, wide, long }) {
		const size = Math.min(wide * 0.13, long * 0.095, 0.026);
		const foot: Point = [0, y - long * 0.34, z];
		const at = (along: number, up: number): Point => [0, foot[1] + along * size, z + up * size];
		const arm = robotArm(foot, at(-3.2, 9), at(7.5, 7.5), at(9.5, 4.6), size);
		return arm.parts
			.filter((_, i) => ARM_GROUPS[i] !== 'load')
			.flat()
			.map((part) => ({ ...part, mirror: undefined }));
	},
	ore({ y, z, wide, long, random }) {
		const k = yard();
		const high = Math.min(0.075, wide * 0.34);
		bins(
			k,
			3 + Math.floor(random() * 90),
			[wide * 0.04, wide * 0.5],
			[y - long * 0.47, y + long * 0.47],
			[z - 0.004, z + high],
			0.008,
			0.016,
			[between(random, [0.5, 1]), between(random, [0.3, 1])]
		);
		return k.parts;
	},
	skylight({ y, z, wide, long }) {
		const [w, l, h] = [wide * 0.3, long * 0.47, Math.min(0.055, wide * 0.24)];
		const loop = (x: number, along: number, up: number): Point[] => [
			[-x, y - along, z + up],
			[x, y - along, z + up],
			[x, y + along, z + up],
			[-x, y + along, z + up]
		];
		const k = yard();
		k.box('plating', 0, y, z + 0.004, w * 2.25, l * 2.06, 0.022, 0.004);
		k.parts.push(solid('glass', loop(w, l, 0.01), loop(w * 0.45, l * 0.94, h), GLASS));
		const bars = Math.max(3, Math.round(long / 0.045));
		for (let i = 0; i <= bars; i++) {
			const at = y - l * 0.94 + (l * 1.88 * i) / bars;
			k.link([w, at, z + 0.012], [w * 0.45, at, z + h], 0.0035, 'hull');
		}
		k.box('hull', 0, y, z + h, w * 0.9, l * 1.9, 0.008);
		k.parts.push(
			block('windows', [0, y, z + h * 0.3], [w * 1.2, l * 1.7, 0.004], { ...LIT, ...near })
		);
		return k.parts;
	},
	pad({ y, z, wide, long }) {
		const r = Math.min(wide * 0.46, long * 0.47);
		return [
			...disc('plating', [0, y], r, [z - 0.01, z + 0.014], { sides: 24 }),
			...disc('trim', [0, y], r * 0.86, [z + 0.012, z + 0.0165], { sides: 24, inner: 0.9 }),
			block('crates', [r * 0.22, y, z + 0.016], [r * 0.12, r * 0.72, 0.004], { mirror: true }),
			block('crates', [0, y, z + 0.016], [r * 0.4, r * 0.12, 0.004]),
			...Array.from({ length: 8 }, (_, i) => {
				const turn = ((i + 0.5) / 8) * Math.PI * 2;
				return block(
					'windows',
					[Math.cos(turn) * r * 0.95, y + Math.sin(turn) * r * 0.95, z + 0.017],
					[0.008, 0.008, 0.006],
					{ ...LIT, mirror: false }
				);
			})
		];
	},
	works({ y, z, wide, long, random, m }) {
		const k = yard();
		const reach: Span = [y - long * 0.44, y + long * 0.44];
		k.box('nozzles', 0, y, z + 0.002, wide * 0.94, long, 0.01);
		clutter(
			k,
			2 + Math.floor(random() * 900),
			[0, wide * 0.42],
			reach,
			z + 0.004,
			Math.max(0.016, m * 0.35),
			24
		);
		k.link([wide * 0.3, reach[0], z + 0.022], [wide * 0.3, reach[1], z + 0.022], 0.006, 'trim');
		k.link([wide * 0.36, reach[0], z + 0.018], [wide * 0.36, reach[1], z + 0.018], 0.005, 'crates');
		return k.parts;
	},
	masts({ y, z, wide, long, random }) {
		const tall = between(random, [0.1, 0.19]);
		return [
			block('plating', [0, y, z + 0.008], [wide * 0.4, long * 0.5, 0.026], { bevel: 0.006 }),
			mast([wide * 0.1, y, z + 0.01], tall, { mirror: false }),
			mast([-wide * 0.12, y - long * 0.1, z + 0.01], tall * 0.7, { mirror: false }),
			mast([wide * 0.02, y + long * 0.14, z + 0.01], tall * 0.45, { mirror: false }),
			...[0.5, 0.72].map((share) =>
				block('trim', [wide * 0.1, y, z + tall * share], [tall * 0.3, 0.006, 0.006], {
					mirror: false,
					...near
				})
			)
		];
	}
} satisfies Record<string, Fitting>;

export type GearKind = keyof typeof FITTINGS;

const ROLE_GEAR: Record<ShipPlan['role'], GearKind[]> = {
	transport: ['skylight', 'vents', 'radar', 'hatch', 'skylight', 'works'],
	freight: ['hatch', 'works', 'vents', 'tanks', 'masts', 'funnels'],
	survey: ['hexagons', 'masts', 'works', 'sensor', 'dish', 'vents'],
	combat: ['director', 'cells', 'works', 'radar', 'vents', 'radiators'],
	mining: ['works', 'funnels', 'hatch', 'ore', 'vents']
};
const KIT_GEAR: Record<ShipPlan['kit'], GearKind[]> = {
	utility: ['hatch', 'works'],
	radiators: ['radiators', 'radiators', 'vents'],
	sensor: ['dish', 'sensor', 'radar'],
	armor: ['cells', 'director'],
	tanks: ['tanks', 'tanks'],
	cargo: ['cargo', 'cargo'],
	rig: ['crane', 'funnels', 'ore'],
	hangar: ['pad', 'hatch']
};

/** Vents, hatches, bottles and pipes along both edges of a deck that is wider than what stands on it. */
export function gutters(
	{ y, z, long }: Patch,
	[inner, outer]: Span,
	random: Random,
	m: number
): ModelPart[] {
	const wide = outer - inner;
	const k = yard();
	const count = Math.max(1, Math.round(long / Math.max(0.05, m * 1.1)));
	const pitch = long / count;
	for (let i = 0; i < count; i++) {
		const at = y - long / 2 + pitch * (i + 0.5);
		const w = Math.min(wide * 0.8, 0.09);
		const x = inner + wide * between(random, [0.42, 0.58]);
		const roll = random();
		if (roll < 0.2) k.parts.push(...grate([x, at, z + 0.004], w, pitch * 0.72, 6, true));
		else if (roll < 0.36) k.parts.push(...cover(x, at, z + 0.003, w * 0.8, pitch * 0.66, true));
		else if (roll < 0.52) {
			const r = Math.min(w * 0.2, pitch * 0.2, 0.016);
			for (const side of [-1.15, 1.15])
				k.parts.push(
					...bottle([x + side * r, z + r], [at - pitch * 0.38, at + pitch * 0.38], r, 'trim', {
						mirror: true
					})
				);
			k.box('plating', x, at, z + r * 0.5, r * 5, pitch * 0.16, r);
		} else if (roll < 0.68) {
			const high = Math.min(0.03, w * 0.5);
			k.box('hull', x, at, z + high / 2, w * 0.7, pitch * 0.6, high, high * 0.16);
			ribs(
				k,
				'nozzles',
				x,
				[at - pitch * 0.24, at + pitch * 0.24],
				z + high,
				w * 0.5,
				0.004,
				5,
				0.006
			);
			k.box('crates', x + w * 0.36, at, z + high * 0.6, 0.003, pitch * 0.3, high * 0.3);
		} else
			clutter(
				k,
				1 + Math.floor(random() * 900),
				[x - w * 0.42, x + w * 0.42],
				[at - pitch * 0.36, at + pitch * 0.36],
				z,
				Math.min(0.018, w * 0.3),
				9
			);
	}
	if (wide > 0.05)
		for (const [lane, color] of [
			[0.04, 'trim'],
			[0.11, 'plating']
		] as const)
			k.link(
				[inner + wide * lane, y - long / 2, z + 0.005],
				[inner + wide * lane, y + long / 2, z + 0.005],
				0.0045,
				color
			);
	return k.parts;
}

/** What goes on each patch: what the kit asks for on the roomiest, then the role's own mix. */
export function gear(plan: ShipPlan, patches: Patch[], random: Random, m: number): ModelPart[] {
	const room = patches
		.map((patch, i) => ({ i, area: patch.wide * patch.long }))
		.sort((a, b) => b.area - a.area);
	const wanted = KIT_GEAR[plan.kit].filter((kind) => kind !== 'pad' || plan.meters >= 90);
	const own = [...ROLE_GEAR[plan.role]];
	const roll = dice(1 + Math.floor(random() * 9999));
	const picks = new Map<number, GearKind>();
	for (const { i } of room) {
		if (!wanted.length && !own.length) own.push(...ROLE_GEAR[plan.role]);
		const from = wanted.length ? wanted : own;
		picks.set(i, from.splice(wanted.length ? 0 : Math.floor(roll() * from.length), 1)[0]);
	}
	return patches.flatMap((patch, i) => {
		const kind = picks.get(i);
		return kind ? FITTINGS[kind]({ ...patch, plan, random, m }) : [];
	});
}
