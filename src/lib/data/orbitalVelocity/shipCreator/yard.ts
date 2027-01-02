import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between } from '$lib/orbitalVelocity/random';
import { hose, LIT } from '../hullForms';
import { prismHull, type Station } from '../prismHull';
import { block, MIRROR } from '../shipParts';
import type { Hull } from './hull';
import { shipRandom, type ShipPlan } from './settings';
import { shellFor } from './shell';

// Stations for raised decks. Beam is a share of the hull beneath, height is above its roof.
const UPPERWORKS: Record<Exclude<ShipPlan['role'], 'mining'>, [number, number, number][]> = {
	combat: [
		[0.45, 0.33, 0.016],
		[0.3, 0.46, 0.07],
		[-0.09, 0.58, 0.118],
		[-0.41, 0.56, 0.168],
		[-0.6, 0.47, 0.139],
		[-0.7, 0.36, 0.021]
	],
	transport: [
		[0.49, 0.25, 0.024],
		[0.3, 0.63, 0.101],
		[-0.18, 0.69, 0.121],
		[-0.45, 0.6, 0.093],
		[-0.62, 0.41, 0.025]
	],
	freight: [
		[0.36, 0.26, 0.013],
		[0.2, 0.36, 0.084],
		[-0.29, 0.43, 0.065],
		[-0.53, 0.56, 0.115],
		[-0.69, 0.44, 0.056]
	],
	survey: [
		[0.39, 0.28, 0.015],
		[0.24, 0.57, 0.089],
		[-0.09, 0.55, 0.147],
		[-0.32, 0.5, 0.107],
		[-0.59, 0.39, 0.028]
	]
};

export function upperworks(plan: ShipPlan, { at, depth }: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.hull, 'yard upperworks');
	const newParts = Number(plan.version) >= 4;
	const detailed = Number(plan.version) >= 3;
	const cut = detailed ? between(shipRandom(plan.seeds.hull, 'deck bevel'), [0.39, 0.75]) : 0.56;
	const height = between(random, [0.84, 1.24]) * depth * (plan.meters < 70 ? 0.63 : 1);
	const profile = detailed ? { flush: 0.46, stepped: 0.83, tall: 1.4 }[plan.deck] : 1;
	const rows: Station[] = UPPERWORKS[plan.role === 'mining' ? 'freight' : plan.role].map(
		([y, width, rise]) => {
			const [, beam, roof] = at(y);
			return [y, beam * width, roof + rise * height * profile, roof - 0.028, cut];
		}
	);
	const deck = shellFor(plan, rows, 0, 0.73);
	const parts: ModelPart[] = deck.body('hull');
	for (let i = 1; i < rows.length; i++) {
		const [rear, fore] = [rows[i][0], rows[i - 1][0]];
		const span = fore - rear;
		const patch: [number, number] = [rear + span * 0.08, fore - span * 0.08];
		if (Number(plan.version) < 5 || i % 2 === 0)
			parts.push(
				deck.panel(plan.role === 'combat' ? 'plating' : 'trim', patch, 0, [0.14, 0.86], 0.007),
				deck.panel('plating', patch, 1, [0.09, 0.91], 0.005),
				deck.panel('plating', patch, 7, [0.09, 0.91], 0.005)
			);
		if (plan.role === 'transport' || (plan.role === 'survey' && span > 0.23)) {
			const count = Math.max(2, Math.round(span * (plan.meters < 100 ? 12 : 24)));
			const inset: [number, number] = [rear + span * 0.21, fore - span * 0.21];
			for (const face of [2, 6]) parts.push(...deck.windows(count, inset, face, [0.22, 0.42]));
		}
		if (detailed && span >= 0.18) {
			const middle = rear + span * 0.46;
			const half = span * (plan.role === 'freight' ? 0.26 : 0.19);
			const recess: [number, number] = [middle - half, middle + half];
			const edge = plan.role === 'combat' || plan.role === 'freight' ? 'plating' : 'hull';
			if (newParts && i % 2) {
				parts.push(
					deck.panel('nozzles', recess, 0, [0.18, 0.82], 0.009),
					deck.panel('hull', [middle - half * 0.87, middle + half * 0.83], 0, [0.24, 0.76], 0.015),
					deck.panel('trim', [middle - half * 0.7, middle + half * 0.61], 0, [0.29, 0.37], 0.021),
					deck.panel(
						'faction',
						[middle + half * 0.44, middle + half * 0.64],
						0,
						[0.54, 0.69],
						0.023
					)
				);
				continue;
			}
			parts.push(
				deck.panel(edge, recess, 0, [0.19, 0.81], 0.021),
				deck.panel('nozzles', [middle - half * 0.77, middle + half * 0.83], 0, [0.29, 0.71], 0.026)
			);
			if (plan.role === 'transport') {
				parts.push(
					deck.panel(
						'glass',
						[middle - half * 0.67, middle + half * 0.74],
						0,
						[0.32, 0.68],
						0.029,
						{ gloss: 0.86 }
					),
					...deck.ribs(
						'hull',
						3,
						[middle - half * 0.5, middle + half * 0.5],
						0,
						[0.31, 0.69],
						0.006,
						0.033
					)
				);
			} else {
				parts.push(
					...deck.ribs(
						'trim',
						plan.role === 'freight' ? 6 : 4,
						[middle - half * 0.62, middle + half * 0.68],
						0,
						[0.31, 0.69],
						0.005,
						0.035
					)
				);
			}
			if (plan.detail >= 60) {
				const start = deck.spot(middle - half * 0.92, 0, 0.23, 0.02);
				const finish = deck.spot(middle + half * 0.9, 0, 0.22, 0.018);
				const bend = deck.spot(middle, 0, 0.26, 0.03);
				parts.push(hose('trim', [start, bend, finish], 0.004, { ...MIRROR, closeUp: true }));
			}
		}
	}
	if (plan.role === 'survey') {
		const y = -0.11;
		const [x, , z] = deck.spot(y, 0, 0.76, 0);
		const [, w] = at(y);
		parts.push(
			block('plating', [x, y, z], [w * 0.25, 0.135, 0.055], { ...MIRROR, bevel: 0.014 }),
			block('trim', [x, y + 0.014, z + 0.032], [w * 0.21, 0.105, 0.017], MIRROR),
			block('nozzles', [0, y - 0.037, z + 0.029], [w * 0.1, 0.025, 0.103], { bevel: 0.009 }),
			block('windows', [0, y - 0.037, z + 0.081], [0.013, 0.014, 0.012], { light: 'steady' })
		);
	}
	return parts;
}

export function freightBays(plan: ShipPlan, { at }: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.detail, 'yard loading bays');
	const count = plan.meters < 70 ? 2 : 3 + (plan.meters >= 250 ? Math.floor(random() * 3) : 0);
	const hullMid = Math.min(at(0.25)[1], at(-0.34)[1]);
	const x = hullMid * 0.94;
	const width = Math.min(hullMid * 0.75, 0.23);
	const packed = random() > 0.45;
	const pitch = 0.79 / count;
	const cradle = prismHull(
		[0.38, 0.23, -0.38, -0.48].map((y, i): Station => {
			const [, , roof, keel] = at(y);
			const lip = i === 0 || i === 3;
			return [y, width * (lip ? 0.43 : 0.68), roof - (roof - keel) * 0.22, keel + 0.018, 0.46];
		}),
		x
	);
	const parts: ModelPart[] = [...cradle.body('plating')];
	for (let i = 0; i < count; i++) {
		const y = 0.3 - (i + 0.5) * pitch;
		const [, , roof, keel] = at(y);
		const z = (roof + keel) / 2;
		const height = (roof - keel) * (packed ? 0.84 : 0.67);
		const w = width * (packed ? 1.25 : 1.09);
		const center = x + width * 0.48;
		const bay = block(
			i % 3 === 0 && !packed ? 'faction' : 'hull',
			[center, y, z],
			[w, pitch * (packed ? 0.94 : 0.84), height],
			{
				...MIRROR,
				bevel: Math.min(w * 0.26, height * 0.21),
				front: [0.88, 0.88]
			}
		);
		parts.push(
			bay,
			block(
				'trim',
				[center, y, z + height * 0.45],
				[w * 0.58, pitch * 0.72, height * 0.12],
				MIRROR
			),
			block('plating', [center + w * 0.49, y, z], [0.015, pitch * 0.47, height * 0.46], {
				...MIRROR,
				surface: 'radiator'
			}),
			block(
				'faction',
				[x + width * 0.52, y - pitch * 0.44, z + height * 0.43],
				[w * 0.72, pitch * 0.12, height * 0.14],
				MIRROR
			)
		);
		if (Number(plan.version) >= 3) {
			const edge = center + w * 0.48;
			parts.push(
				block('plating', [edge, y + pitch * 0.36, z], [w * 0.18, pitch * 0.14, height * 0.81], {
					...MIRROR,
					bevel: 0.008,
					front: [0.77, 0.94]
				}),
				block('plating', [edge, y - pitch * 0.33, z], [w * 0.19, pitch * 0.13, height * 0.81], {
					...MIRROR,
					bevel: 0.008
				}),
				block(
					'windows',
					[edge + w * 0.081, y + pitch * 0.35, z + height * 0.17],
					[0.009, pitch * 0.065, height * 0.07],
					{ ...MIRROR, ...LIT, closeUp: true }
				)
			);
		}
	}
	return parts;
}
