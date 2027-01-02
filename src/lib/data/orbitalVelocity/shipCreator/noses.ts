import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between, type Random } from '$lib/orbitalVelocity/random';
import { near } from '../hullForms';
import type { Station } from '../prismHull';
import { rod } from '../workboatParts';
import { skinFor, type Skin } from './sections';
import type { ShipPlan } from './settings';

type Nose = (tip: {
	plan: ShipPlan;
	random: Random;
	x: number;
	y: number;
	half: number;
	top: number;
	bottom: number;
}) => ModelPart[];

const sized = (tall: number, half: number) => Math.min(tall, half * 1.6);

const NOSES = {
	/** A wedge that closes to an edge, with a dark gap behind it. */
	blade({ plan, x, y, half, top, bottom }) {
		const tall = top - bottom;
		const long = Math.min(0.075, Math.max(0.035, sized(tall, half) * 0.9));
		const low = bottom + tall * 0.24;
		const row = (at: number, w: number, up: number, down: number): Station => [
			at,
			w,
			up,
			down,
			0.3
		];
		const gap = skinFor(
			{ ...plan, rounding: 0 },
			[
				row(y + 0.01, half * 0.86, top - tall * 0.1, bottom + tall * 0.1),
				row(y - 0.01, half, top, bottom)
			],
			x
		);
		const edge = skinFor(
			{ ...plan, rounding: 0 },
			[
				row(y + 0.008 + long, half * 0.6, low + tall * 0.08, low),
				row(y + 0.008 + long * 0.3, half * 0.94, top - tall * 0.24, bottom + tall * 0.1),
				row(y + 0.008, half, top, bottom)
			],
			x
		);
		return [
			...gap.body('nozzles'),
			...edge.body('plating'),
			...[2, 6].map((face) =>
				edge.panel('hull', [y + 0.014, y + long * 0.3], face, [0.14, 0.86], 0.004)
			)
		];
	},
	/** A stepped collar around a probe. */
	probe({ x, y, half, top, bottom, random }) {
		const z = (top + bottom) / 2;
		const r = Math.min(half, (top - bottom) / 2) * 0.86;
		const long = Math.max(0.05, r * between(random, [1.5, 2.6]));
		const more = { mirror: !!x };
		return [
			rod('plating', [x, y - 0.01, z], [x, y + r * 0.5, z], r, more, 8, r * 0.8),
			rod('trim', [x, y + r * 0.5, z], [x, y + r * 0.8, z], r * 0.6, more, 8),
			rod(
				'hull',
				[x, y + r * 0.8, z],
				[x, y + r * 0.8 + long * 0.5, z],
				r * 0.42,
				more,
				8,
				r * 0.26
			),
			rod('nozzles', [x, y, z], [x, y + r * 0.8 + long, z], r * 0.1, more, 6),
			...[0.62, 0.84].map((share) =>
				rod(
					'crates',
					[x, y + r * 0.8 + long * share, z],
					[x, y + r * 0.8 + long * (share + 0.05), z],
					r * 0.2,
					{ ...more, ...near },
					8
				)
			)
		];
	}
} satisfies Record<string, Nose>;

type NoseKind = keyof typeof NOSES;
const ROLE_NOSES: Record<ShipPlan['role'], NoseKind[]> = {
	transport: ['blade'],
	freight: ['blade'],
	survey: ['probe', 'probe', 'blade'],
	combat: ['blade', 'blade', 'probe'],
	mining: ['blade']
};

/** Finishes the front end of a length of hull, which would otherwise be a flat stump. */
export function nose(plan: ShipPlan, skin: Skin, random: Random): ModelPart[] {
	const kinds = ROLE_NOSES[plan.role];
	const [y, half, top, bottom] = skin.rows[0];
	const kind = kinds[Math.floor(random() * kinds.length)];
	const flat = half > (top - bottom) * 1.6;
	return NOSES[flat ? 'blade' : kind]({ plan, random, x: skin.x, y, half, top, bottom });
}
