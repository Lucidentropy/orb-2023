import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between, type Random } from '$lib/orbitalVelocity/random';
import { hose, LIT } from '../hullForms';
import { block, MIRROR } from '../shipParts';
import { beam } from '../solidParts';
import type { Hull } from './hull';
import { shipRandom, type ShipPlan } from './settings';

type Span = [number, number];
type Panel = Hull['hull']['panel'];

function hardware(
	panel: Panel,
	face: number,
	[aft, fore]: Span,
	lane: Span,
	random: Random
): ModelPart[] {
	const span = fore - aft;
	const [a, b] = lane;
	const mid = (a + b) * 0.5;
	const handle = (fore - aft) * 0.13;
	const lite = random() < 0.37;
	return [
		panel('plating', [aft, fore], face, lane, 0.016, { closeUp: true }),
		panel('hull', [aft + span * 0.11, fore - span * 0.16], face, [a + 0.021, b - 0.021], 0.02, {
			closeUp: true
		}),
		panel(
			lite ? 'windows' : 'trim',
			[fore - handle * 1.6, fore - handle * 0.72],
			face,
			[mid - 0.026, mid + 0.026],
			0.024,
			{ closeUp: true, ...(lite ? LIT : {}) }
		),
		...[a + 0.012, b - 0.02].map((side) =>
			panel('trim', [aft + span * 0.1, aft + span * 0.21], face, [side, side + 0.009], 0.022, {
				closeUp: true
			})
		)
	];
}

function kitPanel(
	plan: ShipPlan,
	{ hull }: Hull,
	face: number,
	[aft, fore]: Span,
	lane: Span
): ModelPart[] {
	const span = fore - aft;
	const inner: Span = [lane[0] + 0.055, lane[1] - 0.055];
	const pad = hull.panel('plating', [aft, fore], face, lane, 0.019);
	const stock = hull.panel('nozzles', [aft + span * 0.11, fore - span * 0.1], face, inner, 0.023);
	const ribs = (count: number, lift: number) =>
		hull.ribs(
			'trim',
			count,
			[aft + span * 0.16, fore - span * 0.16],
			face,
			inner,
			Math.min(0.009, span / (count * 2)),
			lift
		);
	switch (plan.kit) {
		case 'radiators':
			return [
				pad,
				stock,
				...ribs(7, 0.036),
				hull.panel(
					'plating',
					[aft + span * 0.13, fore - span * 0.12],
					face,
					[lane[0] + 0.016, inner[0]],
					0.033
				)
			];
		case 'armor':
			return [
				pad,
				hull.panel('hull', [aft + span * 0.08, fore - span * 0.06], face, inner, 0.04),
				...ribs(3, 0.046),
				hull.panel(
					'faction',
					[aft + span * 0.73, fore - span * 0.12],
					face,
					[lane[1] - 0.064, lane[1] - 0.014],
					0.029
				)
			];
		case 'sensor':
			return [
				pad,
				stock,
				hull.panel('glass', [aft + span * 0.29, fore - span * 0.29], face, inner, 0.033, {
					gloss: 0.9
				}),
				hull.panel('windows', [fore - span * 0.22, fore - span * 0.12], face, inner, 0.028, LIT)
			];
		default:
			return [pad, stock, ...ribs(4, 0.028)];
	}
}

/** Equipment stays within one hull station interval so its panels follow the hull faces. */
export function hullHardware(plan: ShipPlan, body: Hull): ModelPart[] {
	const { rows, hull } = body;
	const random = shipRandom(plan.seeds.detail, 'service hardware');
	const marks = shipRandom(plan.seeds.color, 'yard markings');
	const parts: ModelPart[] = [];
	const heavy = plan.meters >= 250;
	const bays = plan.meters < 30 ? 1 : heavy ? 3 : 2;
	const dense = plan.detail / 100;
	for (let i = 1; i < rows.length; i++) {
		const [rear, front] = [rows[i][0], rows[i - 1][0]];
		const aft = Math.max(-0.7, rear);
		const fore = Math.min(0.68, front);
		const span = fore - aft;
		if (span < 0.096) continue;
		const panelSpan: Span = [aft + span * 0.15, fore - span * 0.14];
		if (i % 2 === 0 || span > 0.35) {
			parts.push(
				...kitPanel(plan, body, 3, panelSpan, [0.22, 0.76]),
				...kitPanel(plan, body, 5, panelSpan, [0.24, 0.78])
			);
		}
		if (marks() < 0.58) {
			const stripeAt = aft + span * between(marks, [0.21, 0.68]);
			for (const face of [1, 7]) {
				parts.push(
					hull.panel(
						'faction',
						[stripeAt, stripeAt + span * 0.089],
						face,
						face === 1 ? [0.3, 0.89] : [0.11, 0.7],
						0.014
					)
				);
			}
		}
		for (let j = 0; j < bays; j++) {
			if (random() >= dense) continue;
			const y = aft + (span * (j + 0.5)) / bays;
			const reach = Math.min((span * 0.29) / bays, heavy ? 0.024 : 0.043);
			for (const face of [2, 6]) {
				const lane: Span = face === 2 ? [0.57, 0.88] : [0.12, 0.43];
				parts.push(...hardware(hull.panel, face, [y - reach, y + reach], lane, random));
			}
			parts.push(
				...hardware(
					hull.panel,
					4,
					[y - reach, y + reach],
					j % 2 ? [0.1, 0.31] : [0.69, 0.9],
					random
				)
			);
		}
	}
	if (plan.meters >= 30) parts.push(...keelBay(plan, body));
	if (Number(plan.version) >= 4) parts.push(...boardingHatches(plan, body));
	return parts;
}

function boardingHatches(plan: ShipPlan, { rows, hull }: Hull): ModelPart[] {
	const positions = plan.meters >= 250 ? [0.39, -0.27] : [0.28];
	const parts: ModelPart[] = [];
	for (const y of positions) {
		const i = rows.findIndex(([at]) => at < y);
		const space = i > 0 ? Math.min(y - rows[i][0], rows[i - 1][0] - y) : 0;
		const reach = Math.min(space * 0.88, plan.meters >= 250 ? 0.036 : 0.054);
		if (reach < 0.015) continue;
		const aft = y - reach;
		const fore = y + reach;
		for (const face of [2, 6]) {
			const lane: Span = face === 2 ? [0.49, 0.85] : [0.15, 0.51];
			const [l, r] = lane;
			const mid = (l + r) * 0.5;
			const foot: Span = face === 2 ? [r - 0.062, r + 0.016] : [l - 0.016, l + 0.062];
			parts.push(
				hull.panel('plating', [aft, fore], face, lane, 0.019),
				hull.panel(
					'nozzles',
					[aft + reach * 0.19, fore - reach * 0.17],
					face,
					[l + 0.044, r - 0.044],
					0.023
				),
				hull.panel(
					'hull',
					[aft + reach * 0.31, fore - reach * 0.3],
					face,
					[l + 0.062, r - 0.066],
					0.027
				),
				hull.panel('faction', [aft + reach * 0.3, fore - reach * 0.29], face, foot, 0.031),
				hull.panel(
					'trim',
					[y - reach * 0.18, y + reach * 0.16],
					face,
					[mid - 0.031, mid + 0.028],
					0.033,
					{
						closeUp: true
					}
				),
				hull.panel(
					'windows',
					[fore - reach * 0.32, fore - reach * 0.18],
					face,
					[mid - 0.038, mid + 0.038],
					0.028,
					LIT
				)
			);
		}
	}
	return parts;
}

function keelBay(plan: ShipPlan, { at, hull }: Hull): ModelPart[] {
	const y = -0.13;
	const [, width, , floor] = at(y);
	const depth = Math.min(width * 0.17, 0.047);
	const length = plan.meters >= 250 ? 0.25 : 0.17;
	const parts: ModelPart[] = [
		block('plating', [0, y, floor], [width * 0.87, length, depth * 2.2], { bevel: depth * 0.43 }),
		block('nozzles', [0, y, floor - depth], [width * 0.64, length * 0.77, depth * 0.45], {
			bevel: depth * 0.26
		}),
		block(
			'trim',
			[0, y + length * 0.09, floor - depth * 1.05],
			[width * 0.37, length * 0.43, depth * 0.49],
			{ bevel: depth * 0.22 }
		)
	];
	const x = width * 0.35;
	const light = { ...MIRROR, ...LIT, closeUp: true };
	parts.push(
		block(
			'windows',
			[x, y + length * 0.22, floor - depth * 0.78],
			[0.009, length * 0.27, 0.007],
			light
		)
	);
	if (plan.detail > 36) {
		const fore = hull.spot(y + 0.16, 4, 0.21, 0.008);
		const aft = hull.spot(y - 0.16, 4, 0.23, 0.008);
		parts.push(
			hose(
				'trim',
				[aft, [x, y - 0.065, floor - depth], [x, y + 0.068, floor - depth], fore],
				Math.min(0.008, width * 0.037),
				{ ...MIRROR, closeUp: true }
			)
		);
	}
	if (plan.kit === 'sensor' || plan.kit === 'utility') {
		const mount = hull.spot(0.28, 4, 0.5, -0.012);
		const foot: [number, number, number] = [0, 0.29, mount[2] - depth * 1.8];
		parts.push(
			beam('trim', mount, foot, depth * 0.63, depth * 0.4),
			block('glass', foot, [depth * 1.66, depth * 2.3, depth * 0.8], {
				gloss: 0.92,
				bevel: depth * 0.25
			})
		);
	}
	return parts;
}
