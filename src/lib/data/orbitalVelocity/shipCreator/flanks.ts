import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between, type Random } from '$lib/orbitalVelocity/random';
import { dice, LIT, near } from '../hullForms';
import { airlock, jets } from '../marlowParts';
import { block, GLASS, MIRROR } from '../shipParts';
import type { Paint, Point } from '../solidParts';
import { bays, bottle, rod, torus } from '../workboatParts';
import { fittingSize, twins } from './dress';
import { skinFor, type Section, type Skin, type Span } from './sections';
import { shipRandom, type ShipPlan } from './settings';

/** A place on the side of a hull: how far out its wall is, and how tall it stands there. */
interface Wall {
	plan: ShipPlan;
	random: Random;
	skin: Skin;
	aft: number;
	fore: number;
	x: number;
	z: number;
	tall: number;
	m: number;
}
type Mount = (wall: Wall) => ModelPart[];

const MOUNTS = {
	/** A room built out from the hull, with walls of its own. */
	blister({ plan, random, aft, fore, x, z, tall, m }) {
		const out = Math.min(0.055, tall * 0.28);
		const long = fore - aft;
		const room = skinFor(
			{ ...plan, rounding: 0 },
			[
				[fore, out * 0.55, z + tall * 0.2, z - tall * 0.2, 0.5],
				[fore - long * 0.14, out, z + tall * 0.3, z - tall * 0.3, 0.5],
				[aft + long * 0.1, out, z + tall * 0.3, z - tall * 0.3, 0.5],
				[aft, out * 0.7, z + tall * 0.24, z - tall * 0.24, 0.5]
			],
			x
		);
		const wall: Span = [aft + long * 0.14, fore - long * 0.18];
		const kinds = {
			transport: ['windows', 'door', 'windows', 'sign'],
			freight: ['door', 'locker', 'vent', 'pipes'],
			survey: ['radiator', 'windows', 'vent'],
			combat: ['shutter', 'vent', 'radiator'],
			mining: ['pipes', 'shutter', 'locker']
		} as const;
		return [
			...room.body('hull'),
			room.band('trim', [aft + long * 0.1, aft + long * 0.1 + 0.008], 0.005),
			room.band('faction', [fore - long * 0.18, fore - long * 0.18 + 0.008], 0.004),
			...twins(
				bays(
					room,
					random,
					wall,
					Math.max(1, Math.round(long / 0.085)),
					2,
					[0.08, 0.92],
					m * 0.8,
					kinds[plan.role]
				)
			),
			...room.ribs('plating', 5, wall, 0, [0.2, 0.9], 0.012, 0.007)
		];
	},
	/** Tanks strapped into a cradle, one over the other. */
	tanks({ aft, fore, x, z, tall, random }) {
		const r = Math.min(tall * 0.17, 0.034, (fore - aft) * 0.3);
		const color: Paint = random() < 0.5 ? 'trim' : 'hull';
		const rows = tall > r * 5 ? [-1.1, 1.1] : [0];
		return [
			block(
				'plating',
				[x, (aft + fore) / 2, z],
				[r * 0.8, (fore - aft) * 0.96, tall * 0.62],
				MIRROR
			),
			...rows.flatMap((row) => bottle([x + r * 1.1, z + row * r], [aft, fore], r, color, MIRROR)),
			...[0.24, 0.5, 0.76].map((share) =>
				block(
					'nozzles',
					[x + r * 1.05, aft + (fore - aft) * share, z],
					[r * 2.3, 0.01, rows.length * r * 2.15],
					{ ...MIRROR, bevel: r * 0.5 }
				)
			),
			rod(
				'crates',
				[x + r * 0.5, aft, z + tall * 0.34],
				[x + r * 0.5, fore, z + tall * 0.34],
				r * 0.16,
				MIRROR,
				6
			)
		];
	},
	/** Pipes that run along the side, clamped down, with a valve box. */
	conduits({ aft, fore, x, z, tall, random }) {
		const r = Math.min(0.01, tall * 0.05);
		const long = fore - aft;
		const clamps = Math.max(3, Math.round(long / 0.05));
		const box = aft + long * between(random, [0.3, 0.7]);
		const colors: Paint[] = ['trim', 'crates', 'plating', 'trim'];
		return [
			...colors.map((color, i) => {
				const up = z + r * 2.5 * (i - 1.5);
				return rod(
					color,
					[x + r, aft, up],
					[x + r, fore, up],
					r * (i === 2 ? 1.15 : 0.85),
					MIRROR,
					7
				);
			}),
			...Array.from({ length: clamps }, (_, i) =>
				block('nozzles', [x + r, aft + (long * (i + 0.5)) / clamps, z], [r * 2.7, 0.007, r * 11], {
					...MIRROR,
					...near
				})
			),
			block('hull', [x + r, box, z], [r * 4.4, Math.min(0.045, long * 0.3), r * 13], {
				...MIRROR,
				bevel: r
			}),
			block(
				'crates',
				[x + r * 3.3, box, z + r * 3],
				[r * 0.4, Math.min(0.024, long * 0.2), r * 3],
				MIRROR
			)
		];
	},
	/** An open bay with light inside and its door folded down. */
	bay({ aft, fore, x, z, tall }) {
		const [y, long] = [(aft + fore) / 2, fore - aft];
		const high = tall * 0.56;
		const out = Math.min(0.02, tall * 0.1);
		return [
			block('nozzles', [x + out * 0.2, y, z], [out * 0.8, long * 0.86, high], MIRROR),
			...[-1, 1].flatMap((end) => [
				block(
					'hull',
					[x + out * 0.4, y + end * long * 0.45, z],
					[out * 2, long * 0.06, high * 1.2],
					{
						...MIRROR,
						bevel: out * 0.2
					}
				),
				block(
					'crates',
					[x + out * 1.45, y + end * long * 0.45, z],
					[out * 0.2, long * 0.03, high],
					MIRROR
				)
			]),
			block(
				'hull',
				[x + out * 0.5, y, z + high * 0.56],
				[out * 2.2, long * 0.96, high * 0.12],
				MIRROR
			),
			block(
				'plating',
				[x + out * 1.7, y, z - high * 0.56],
				[out * 3.6, long * 0.84, high * 0.07],
				MIRROR
			),
			block('windows', [x + out * 1.1, y, z + high * 0.47], [out * 0.5, long * 0.7, high * 0.05], {
				...MIRROR,
				...LIT
			}),
			...Array.from({ length: 4 }, (_, i) =>
				block(
					i % 2 ? 'crates' : 'otherCrates',
					[x + out * 0.9, y + long * 0.19 * (i - 1.5), z - high * (i % 2 ? 0.28 : 0.2)],
					[out * 1.1, long * 0.15, high * (i % 2 ? 0.46 : 0.62)],
					{ ...MIRROR, bevel: out * 0.1 }
				)
			)
		];
	},
	/** Docking ports with a collar and lamps around them. */
	docking({ aft, fore, x, z, tall }) {
		const r = Math.min(tall * 0.24, (fore - aft) * 0.3, 0.05);
		const count = Math.max(1, Math.floor((fore - aft) / (r * 2.9)));
		const pitch = (fore - aft) / count;
		return Array.from({ length: count }, (_, i) => {
			const at: Point = [x + r * 0.05, aft + pitch * (i + 0.5), z];
			return [
				block('plating', [x, at[1], z], [r * 0.5, r * 2.6, r * 2.6], {
					...MIRROR,
					bevel: r * 0.16
				}),
				...airlock(at, r),
				...[-1, 1].map((end) =>
					block(
						'windows',
						[x + r * 0.3, at[1] + end * r * 1.13, z + r],
						[r * 0.1, r * 0.16, r * 0.16],
						{
							...MIRROR,
							...LIT
						}
					)
				)
			];
		}).flat();
	},
	/** Fins standing out from the hull around hot pipes. */
	cooler({ aft, fore, x, z, tall }) {
		const out = Math.min(0.04, tall * 0.2);
		const long = fore - aft;
		const count = Math.max(6, Math.round(long / 0.016));
		const high = tall * 0.6;
		return [
			block('nozzles', [x, (aft + fore) / 2, z], [out * 0.8, long, high], MIRROR),
			...Array.from({ length: count }, (_, i) =>
				block(
					'trim',
					[x + out * 0.5, aft + (long * (i + 0.5)) / count, z],
					[out, (long / count) * 0.32, high * 0.94],
					{ ...MIRROR, ...(i % 2 ? near : {}) }
				)
			),
			...[-0.52, 0.52].map((side) =>
				block(
					'hull',
					[x + out * 0.5, (aft + fore) / 2, z + high * side],
					[out * 1.3, long * 1.02, high * 0.09],
					{
						...MIRROR,
						bevel: 0.003
					}
				)
			),
			...[-0.2, 0.2].map((up) =>
				rod(
					'crates',
					[x + out * 0.95, aft, z + high * up],
					[x + out * 0.95, fore, z + high * up],
					out * 0.11,
					MIRROR,
					6
				)
			)
		];
	},
	/** A round gun house half sunk in the side. */
	casemate({ aft, fore, x, z, tall }) {
		const r = Math.min(tall * 0.26, (fore - aft) * 0.28, 0.045);
		const y = (aft + fore) / 2;
		return [
			block('plating', [x, y, z], [r * 0.8, (fore - aft) * 0.9, r * 2.7], {
				...MIRROR,
				bevel: r * 0.24
			}),
			rod('hull', [x + r * 0.5, y, z - r], [x + r * 0.5, y, z + r], r * 1.05, MIRROR, 16, r * 0.9),
			rod('trim', [x + r * 0.5, y, z + r], [x + r * 0.5, y, z + r * 1.16], r * 0.62, MIRROR, 12),
			torus('crates', [x + r * 0.5, y, z - r * 0.7], [0, 0, 1], r * 1.06, r * 0.08, MIRROR),
			...[-0.34, 0.34].flatMap((up) => [
				rod(
					'nozzles',
					[x + r * 1.1, y, z + r * up],
					[x + r * 1.5, y + r * 2.6, z + r * up],
					r * 0.14,
					MIRROR,
					8
				),
				rod(
					'trim',
					[x + r * 1.05, y, z + r * up],
					[x + r * 1.28, y + r * 1.1, z + r * up],
					r * 0.22,
					MIRROR,
					8
				)
			])
		];
	},
	/** A lookout with glass around it. */
	gallery({ aft, fore, x, z, tall }) {
		const [y, long] = [(aft + fore) / 2, fore - aft];
		const out = Math.min(0.04, tall * 0.2);
		const high = tall * 0.3;
		const panes = Math.max(4, Math.round(long / 0.028));
		return [
			block('hull', [x, y, z - high * 0.62], [out * 2.1, long, high * 0.3], {
				...MIRROR,
				bevel: 0.005
			}),
			block('hull', [x, y, z + high * 0.62], [out * 2.2, long * 1.03, high * 0.24], {
				...MIRROR,
				bevel: 0.005
			}),
			block('glass', [x, y, z], [out * 1.7, long * 0.94, high], { ...MIRROR, ...GLASS }),
			...Array.from({ length: panes + 1 }, (_, i) =>
				block(
					'hull',
					[x + out * 0.86, y + long * 0.47 * ((2 * i) / panes - 1), z],
					[out * 0.14, 0.004, high],
					{
						...MIRROR,
						...(i % 2 ? near : {})
					}
				)
			),
			block('windows', [x + out * 0.95, y, z - high * 0.44], [out * 0.2, long * 0.86, 0.004], {
				...MIRROR,
				...LIT
			}),
			...[-0.3, 0.3].map((end) =>
				rod(
					'plating',
					[x, y + long * end, z - high * 1.7],
					[x + out * 0.8, y + long * end, z - high * 0.75],
					out * 0.14,
					MIRROR,
					6
				)
			)
		];
	}
} satisfies Record<string, Mount>;

type MountKind = keyof typeof MOUNTS;
const ROLE_MOUNTS: Record<ShipPlan['role'], MountKind[]> = {
	transport: ['gallery', 'docking', 'blister', 'gallery', 'bay', 'conduits'],
	freight: ['tanks', 'bay', 'conduits', 'blister', 'docking', 'cooler'],
	survey: ['cooler', 'docking', 'tanks', 'blister', 'gallery', 'conduits'],
	combat: ['casemate', 'cooler', 'casemate', 'bay', 'blister', 'conduits'],
	mining: ['tanks', 'conduits', 'cooler', 'bay', 'blister']
};

/** Groups of parts that stand out from the sides, in the places where the hull runs nearly straight. */
export function flanks(plan: ShipPlan, sections: Section[], clear: Span[]): ModelPart[] {
	if (plan.detail <= 18) return [];
	const random = shipRandom(plan.seeds.detail, 'flanks');
	const side = sections.filter(({ kind }) => kind === 'side');
	const walls = side.length
		? [...side, ...sections.filter(({ kind }) => kind === 'stern')]
		: sections;
	const m = fittingSize(plan);
	const order = [...ROLE_MOUNTS[plan.role]];
	const turn = Math.floor(random() * order.length);
	let next = turn;
	const parts: ModelPart[] = [];
	const step = plan.meters < 30 ? 0.24 : plan.meters < 250 ? 0.17 : 0.13;
	for (const { skin, kind } of walls) {
		const from = Math.max(skin.stern + 0.03, kind === 'side' ? -0.7 : -0.72);
		const to = Math.min(skin.bow - 0.03, 0.72);
		const count = Math.floor((to - from) / step);
		for (let i = 0; i < count; i++) {
			const pitch = (to - from) / count;
			const [aft, fore]: Span = [from + pitch * (i + 0.1), from + pitch * (i + 0.9)];
			if (clear.some(([a, b]) => a < fore && b > aft)) continue;
			if (random() > 0.3 + plan.detail / 250) continue;
			const ends = [skin.at(aft), skin.at((aft + fore) / 2), skin.at(fore)];
			const reach = ends.map(([, half]) => half);
			const [low, high] = [Math.min(...reach), Math.max(...reach)];
			if (high - low > 0.03) continue;
			const [top, bottom] = [
				Math.min(...ends.map((row) => row[2])),
				Math.max(...ends.map((row) => row[3]))
			];
			const tall = (top - bottom) * (plan.rounding ? 0.62 : 0.8);
			if (tall < 0.07) continue;
			const mount = MOUNTS[order[next++ % order.length]];
			parts.push(
				...mount({
					plan,
					random,
					skin,
					aft,
					fore,
					x: skin.x + low,
					z: (top + bottom) / 2,
					tall,
					m
				})
			);
		}
	}
	return parts;
}

/** Steering jets, lamps, hatches and aerials over the whole hull: the small things that show its size. */
export function trifles(plan: ShipPlan, sections: Section[]): ModelPart[] {
	if (plan.detail <= 30) return [];
	const roll = dice(1 + Math.floor(shipRandom(plan.seeds.detail, 'trifles')() * 9999));
	const size = fittingSize(plan) * 0.34;
	const parts: ModelPart[] = [];
	for (const { skin, kind } of sections) {
		const long = skin.bow - skin.stern;
		const count = Math.round((long / (size * 2.1)) * (plan.detail / 100));
		for (let i = 0; i < count; i++) {
			const y = skin.stern + long * (0.08 + 0.84 * roll());
			const [face, u] = [[1, 7, 3, 1][i % 4], 0.14 + 0.72 * roll()];
			const range = (share: number): Span => [y - size * share, y + size * share];
			const wide = Math.hypot(
				...[0, 2].map((axis) => skin.spot(y, face, 1, 0)[axis] - skin.spot(y, face, 0, 0)[axis])
			);
			if (wide < size) continue;
			const half = Math.min(0.2, (size * 0.45) / wide);
			const lane = (share: number): Span => [
				Math.max(0, u - half * share),
				Math.min(1, u + half * share)
			];
			const fine = { ...near, ...(skin.x ? MIRROR : {}) };
			const kindOf = Math.floor(roll() * 5);
			if (kindOf === 0)
				parts.push(
					skin.panel('nozzles', range(0.5), face, lane(1), size * 0.06, fine),
					skin.panel('plating', range(0.4), face, lane(0.8), size * 0.14, fine),
					skin.panel('trim', [y + size * 0.16, y + size * 0.26], face, lane(0.4), size * 0.22, fine)
				);
			else if (kindOf === 1)
				parts.push(
					skin.panel('plating', range(0.8), face, lane(0.5), size * 0.24, fine),
					skin.panel('trim', range(0.3), face, lane(0.34), size * 0.36, fine)
				);
			else if (kindOf === 2)
				for (const n of [-1, 0, 1])
					parts.push(
						skin.panel(
							'nozzles',
							[y + size * (n * 0.3 - 0.09), y + size * (n * 0.3 + 0.09)],
							face,
							lane(1.1),
							size * 0.08,
							fine
						)
					);
			else if (kindOf === 3) {
				const foot = skin.spot(y, face, u, 0);
				parts.push(
					rod(
						'trim',
						foot,
						skin.spot(y - size * 0.3, face, u, size * between(roll, [0.8, 1.9])),
						size * 0.045,
						{ mirror: !!skin.x, ...near },
						4
					)
				);
			} else
				parts.push(
					skin.panel('plating', range(0.3), face, lane(0.6), size * 0.1, fine),
					skin.panel('windows', range(0.14), face, lane(0.3), size * 0.2, { ...fine, ...LIT })
				);
		}
		if (kind === 'side' || long < 0.1) continue;
		const y = kind === 'bow' ? skin.stern + long * 0.55 : skin.stern + long * 0.12;
		const [x, , z] = skin.spot(y, 1, 0.5, 0);
		parts.push(...jets([x + size * 0.2, y, z + size * 0.15], size * 0.9));
	}
	return parts;
}
