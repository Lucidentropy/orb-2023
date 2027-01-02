import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between, type Random } from '$lib/orbitalVelocity/random';
import { belly } from '../kitParts';
import { tilesOver } from '../platedHull';
import { yard } from '../sund';
import { block, MIRROR } from '../shipParts';
import { bays, painted, prow, type Bay } from '../workboatParts';
import { CHOICES, shipRandom, type ShipPlan } from './settings';
import { nose } from './noses';
import type { Section, Skin, Span } from './sections';

/** How big a fitting of about a meter is drawn. Long ships get theirs larger than life, so they show. */
export const fittingSize = ({ meters }: ShipPlan) =>
	meters < 30
		? Math.min(0.12, 1.5 / meters)
		: Math.max(0.03, 0.075 - Math.log2(meters / 30) * 0.009);

/** Fits everything made for the right side on both. */
export const twins = (parts: ModelPart[]): ModelPart[] =>
	parts.map((part) => ({ ...part, mirror: true }));

const WALLS: Record<ShipPlan['role'], readonly Bay[]> = {
	transport: ['windows', 'door', 'windows', 'vent', 'sign', 'windows'],
	freight: ['shutter', 'locker', 'pipes', 'vent', 'door', 'sign'],
	survey: ['radiator', 'vent', 'windows', 'locker', 'pipes', 'radiator'],
	combat: ['vent', 'radiator', 'shutter', 'pipes', 'vent'],
	mining: ['pipes', 'shutter', 'vent', 'locker', 'radiator']
};

/** The stretches between a skin's frames, where its faces are flat. */
function stretches({ rows }: Skin, least: number): Span[] {
	return rows
		.slice(1)
		.map(([aft], i): Span => [aft + 0.008, rows[i][0] - 0.008])
		.filter(([aft, fore]) => fore - aft > least);
}

function armor(
	skin: Skin,
	[aft, fore]: Span,
	face: number,
	count: number,
	[l, r]: Span = [0.06, 0.94]
): ModelPart[] {
	const long = (fore - aft) / count;
	return Array.from({ length: count }, (_, i) => {
		const range: Span = [aft + long * (i + 0.06), aft + long * (i + 0.94)];
		const inner: Span = [range[0] + long * 0.1, range[1] - long * 0.1];
		return [
			skin.panel('plating', range, face, [l, r], 0.012),
			skin.panel('hull', inner, face, [l + 0.1, r - 0.1], 0.017)
		];
	}).flat();
}

function walls(plan: ShipPlan, { kind, skin }: Section, random: Random, size: number): ModelPart[] {
	const pitch = plan.meters < 30 ? 0.17 : plan.meters < 250 ? 0.12 : 0.085;
	const dense = plan.detail / 100;
	const parts: ModelPart[] = [];
	const tiles = tilesOver((...panel) => skin.panel(...panel));
	for (const [aft, fore] of stretches(skin, 0.05)) {
		const [, half, top, bottom] = skin.at((aft + fore) / 2);
		const tall = top - bottom;
		const long = fore - aft;
		const seed = Math.floor(random() * 9999) + 1;
		const course = plan.meters < 30 ? 0.09 : plan.meters < 250 ? 0.062 : 0.045;
		const across = (wide: number) => Math.max(1, Math.round((wide / course) * 0.8));
		if (plan.detail > 18)
			parts.push(
				...tiles(
					seed,
					[aft, fore],
					{ 0: across(half * 1.5), 1: across(tall * 0.3), 7: across(tall * 0.3) },
					'hull',
					course
				)
			);
		const fitted = long > pitch * 0.8 && tall > 0.09 && random() < 0.25 + dense * 0.7;
		if (plan.role === 'combat' && kind !== 'stern' && random() < 0.55) {
			parts.push(...twins(armor(skin, [aft, fore], 2, Math.max(1, Math.round(long / 0.13)))));
			continue;
		}
		if (fitted) {
			const count = Math.max(1, Math.round(long / pitch));
			const lanes: Span[] =
				plan.meters >= 250 && tall > 0.2
					? [
							[0.08, 0.46],
							[0.54, 0.92]
						]
					: [[0.14, 0.86]];
			for (const lane of lanes)
				parts.push(
					...twins(
						bays(
							skin,
							random,
							[aft, fore],
							count,
							2,
							lane,
							size,
							kind === 'stern' ? WALLS.survey : WALLS[plan.role]
						)
					)
				);
		} else if (plan.detail > 18) {
			parts.push(...twins(tiles(seed + 3, [aft, fore], { 2: across(tall * 0.6) }, 'hull', course)));
		}
	}
	return parts;
}

function trim(plan: ShipPlan, { kind, skin }: Section): ModelPart[] {
	const wide = kind === 'side' ? 0.014 : 0.018;
	const { bow, stern } = skin;
	const ends: ModelPart[] = [skin.band('trim', [stern + 0.004, stern + 0.004 + wide], 0.006)];
	if (kind !== 'bow' && kind !== 'side')
		ends.push(skin.band('trim', [bow - 0.004 - wide, bow - 0.004], 0.006));
	if (kind === 'stern' && plan.scheme !== 'plain')
		ends.push(skin.band('faction', [stern + wide * 2.2, stern + wide * 4], 0.005));
	return ends;
}

function cladding(plan: ShipPlan, { kind, skin }: Section): ModelPart[] {
	const parts: ModelPart[] = [];
	if (plan.cladding === 'skin') return parts;
	for (const [aft, fore] of stretches(skin, 0.05)) {
		const long = fore - aft;
		const range: Span = [aft + long * 0.06, fore - long * 0.06];
		if (plan.cladding === 'belts')
			for (const face of [1, 7]) {
				const lane: Span = face === 1 ? [0.3, 0.94] : [0.06, 0.7];
				parts.push(...armor(skin, range, face, Math.max(1, Math.round(long / 0.16)), lane));
			}
		if (plan.cladding === 'swept')
			for (const face of [1, 7])
				parts.push(
					skin.panel('trim', range, face, face === 1 ? [0.08, 0.6] : [0.4, 0.92], 0.012),
					skin.panel('plating', [range[0], range[0] + long * 0.3], face, [0.04, 0.96], 0.015)
				);
		if (plan.cladding === 'service' && kind !== 'side') {
			const middle = (aft + fore) / 2;
			parts.push(
				skin.band('plating', [middle - 0.013, middle + 0.013], 0.011),
				skin.band('trim', [middle - 0.005, middle + 0.005], 0.015)
			);
		}
	}
	return parts;
}

/** Plates, hatches, windows, paint and machinery for one length of hull. */
export function dress(plan: ShipPlan, part: Section, place: number): ModelPart[] {
	const { kind, skin } = part;
	const random = shipRandom(plan.seeds.detail, `dress ${place}`);
	const size = fittingSize(plan);
	const scheme = Object.keys(CHOICES.scheme).indexOf(plan.scheme);
	const metal = shipRandom(plan.seeds.color, `bare ${place}`)() < 0.34 && kind === 'stern';
	const long = skin.bow - skin.stern;
	const parts: ModelPart[] = [...skin.body(metal ? 'plating' : 'hull')];
	parts.push(...walls(plan, part, random, size), ...trim(plan, part), ...cladding(plan, part));
	if (scheme && kind !== 'stern') {
		const range: Span = [skin.stern + long * 0.1, skin.bow - long * 0.12];
		parts.push(...painted(skin, scheme, range, 1 + Math.floor(random() * 99)));
	}
	const [, half, top, bottom] = skin.rows[0];
	const blunt = half > 0.11 && top - bottom > 0.08 && plan.hull !== 'booms';
	if (blunt && (kind === 'bow' || kind === 'side')) {
		const kinds = {
			transport: [1, 5],
			freight: [0, 1, 4],
			survey: [5, 1],
			combat: [5],
			mining: [0, 2, 4]
		};
		const choices = kinds[plan.role];
		parts.push(...prow(skin, choices[Math.floor(random() * choices.length)], size));
	} else if (kind === 'bow' || (kind === 'side' && plan.hull !== 'booms'))
		parts.push(...nose(plan, skin, random));
	if (kind !== 'side' && plan.detail > 30 && long > 0.24) {
		const [aft, fore] = [skin.stern + long * 0.12, skin.bow - long * (kind === 'bow' ? 0.4 : 0.12)];
		const keel = Math.max(skin.at(aft)[3], skin.at(fore)[3]);
		const kit = yard();
		const wide = Math.min(skin.at(aft)[1], skin.at(fore)[1]) * 0.5;
		belly(kit, [aft, fore], wide, keel, between(random, [0.03, 0.06]), 3 + place);
		parts.push(...kit.parts);
	}
	return parts;
}

/** Fills in an engine pod's skin: a dark mouth, tiles and a row of fittings facing out. */
export function dressPod(plan: ShipPlan, skin: Skin): ModelPart[] {
	const random = shipRandom(plan.seeds.drives, 'pod');
	const tiles = tilesOver((...panel) => skin.panel(...panel));
	const { rows } = skin;
	const [tip, half, top, bottom] = rows[0];
	const z = (top + bottom) / 2;
	const mouth = (color: 'trim' | 'nozzles', y: number, share: number, long: number) =>
		block(color, [skin.x, y, z], [half * 2 * share, long, (top - bottom) * share], {
			...MIRROR,
			round: true,
			segments: 20
		});
	const parts: ModelPart[] = [
		mouth('trim', tip - 0.01, 1.25, 0.04),
		mouth('nozzles', tip + 0.008, 0.95, 0.008),
		mouth('trim', tip + 0.012, 0.35, 0.02),
		skin.band('trim', [rows[1][0] - 0.02, rows[1][0] - 0.008], 0.006),
		skin.band('trim', [rows[2][0] + 0.004, rows[2][0] + 0.016], 0.006)
	];
	if (plan.detail > 18)
		for (let i = 1; i < rows.length; i++) {
			const range: Span = [rows[i][0] + 0.022, rows[i - 1][0] - 0.022];
			if (range[1] - range[0] > 0.04)
				parts.push(
					...tiles(40 + Math.floor(random() * 90), range, { 1: 2, 3: 2, 6: 2, 7: 2 }, 'hull', 0.05)
				);
		}
	return parts;
}
