import type { ModelPart } from '$lib/types/orbitalVelocity';
import { block, MIRROR } from '../shipParts';
import type { Hull } from './hull';
import { shipRandom, type ShipPlan } from './settings';

export function intakes(plan: ShipPlan, { rows, hull, at }: Hull): ModelPart[] {
	if (plan.intakes === 'none') return [];
	const open = plan.hull === 'spine' || plan.hull === 'flatbed';
	const [aft, fore] = open ? [-0.7, -0.37] : [0.04, plan.role === 'freight' ? 0.46 : 0.42];
	const bays = rows.slice(1).map(([y], i) => [Math.max(y, aft), Math.min(rows[i][0], fore)]);
	const [start, end] = bays.reduce((best, bay) =>
		bay[1] - bay[0] > best[1] - best[0] ? bay : best
	);
	const random = shipRandom(plan.seeds.drives, 'intake placement');
	const y = start + (end - start) * (0.53 + random() * 0.07);
	const [, width, top, bottom] = at(y);
	const length = Math.max(0.053, Math.min((end - start) * 0.8, 0.19));
	const height = Math.min(0.095, (top - bottom) * 0.26);
	const beam = Math.min(0.139, width * 0.47);
	const [x, , z] = hull.spot(y, 1, 0.38, 0);
	const slot: [number, number] = [y - length * 0.5, y + length * 0.49];
	if (plan.intakes === 'flush') {
		return [1, 7].flatMap((face) => [
			hull.panel('plating', slot, face, [0.12, 0.87], 0.018),
			hull.panel('nozzles', [y - length * 0.41, y + length * 0.39], face, [0.23, 0.75], 0.023),
			...hull.ribs(
				'trim',
				4,
				[y - length * 0.27, y + length * 0.22],
				face,
				[0.29, 0.69],
				length * 0.062,
				0.029
			)
		]);
	}
	const nose = y + length * 0.48;
	const portZ = z + height * 0.055;
	const ducts = plan.intakes === 'split' ? [-beam * 0.28, beam * 0.28] : [0];
	const round = plan.intakes === 'annular';
	const wide = round ? height * 1.26 : plan.intakes === 'split' ? beam * 0.6 : beam;
	const wall = {
		...MIRROR,
		round,
		segments: round ? 24 : undefined,
		bevel: round ? undefined : height * 0.25
	};
	const parts: ModelPart[] = [
		block(
			'plating',
			[x, y - length * 0.15, z - height * 0.24],
			[beam * 1.31, length * 1.16, height * 0.84],
			{ ...MIRROR, bevel: height * 0.28, front: [0.87, 0.79] }
		)
	];
	for (const offset of ducts) {
		const p = x + offset;
		const tall = round ? wide : height;
		parts.push(
			block('hull', [p, y, portZ], [wide, length, tall], {
				...wall,
				hollow: 0.73,
				open: 'front',
				front: [0.94, 1]
			}),
			block('trim', [p, nose - length * 0.07, portZ], [wide * 1.05, length * 0.18, tall * 1.09], {
				...wall,
				hollow: 0.73,
				open: 'front'
			}),
			block(
				'nozzles',
				[p, nose - length * 0.27, portZ],
				[wide * 0.7, length * 0.06, tall * 0.69],
				wall
			)
		);
		for (const slit of [-1, 0, 1]) {
			parts.push(
				block(
					'plating',
					[p, nose - length * 0.21, portZ + slit * tall * 0.15],
					[wide * (slit ? 0.54 : 0.66), length * 0.038, tall * 0.047],
					{ ...MIRROR, closeUp: true }
				)
			);
		}
	}
	return parts;
}
