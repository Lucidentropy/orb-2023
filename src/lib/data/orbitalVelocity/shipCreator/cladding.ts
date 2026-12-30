import type { ModelPart } from '$lib/types/orbitalVelocity';
import type { Hull } from './hull';
import { shipRandom, type ShipPlan } from './settings';

type Span = [number, number];

export function cladding(plan: ShipPlan, { rows, hull }: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.color, 'skin panels');
	const parts: ModelPart[] = [];
	const dense = plan.detail > 63;
	for (let i = 1; i < rows.length; i++) {
		const [rear, front] = [rows[i][0], rows[i - 1][0]];
		const span = front - rear;
		if (span < 0.085) continue;
		const last = i === rows.length - 1;
		const range: Span = [rear + span * 0.08, front - span * 0.12];
		const mark = rear + span * (0.58 + random() * 0.16);
		// Keep color and panel breaks around assemblies. Main stretches can read as one shell.
		if (i === 2 || (last && plan.cladding === 'service')) {
			for (const face of [0, 1, 7]) {
				parts.push(hull.panel('faction', [mark - span * 0.18, mark], face, [0, 1], 0.004));
			}
		}
		if (plan.cladding === 'skin') {
			if (last) parts.push(hull.panel('plating', range, 4, [0.16, 0.84], 0.007));
			continue;
		}
		if (plan.cladding === 'swept' && (i % 2 === 0 || last)) {
			for (const face of [1, 7]) {
				const lane: Span = face === 1 ? [0.08, 0.78] : [0.22, 0.92];
				parts.push(hull.panel(last ? 'plating' : 'trim', range, face, lane, 0.008));
				if (dense)
					parts.push(
						hull.panel(
							'hull',
							[range[0] + span * 0.16, range[1]],
							face,
							face === 1 ? [0.1, 0.32] : [0.68, 0.9],
							0.012,
							{ closeUp: true }
						)
					);
			}
			continue;
		}
		if (plan.cladding === 'belts' && i > 1) {
			for (const face of [2, 6]) {
				const lane: Span = face === 2 ? [0.29, 0.73] : [0.27, 0.71];
				parts.push(hull.panel('plating', range, face, lane, 0.017));
				parts.push(
					hull.panel(
						'trim',
						[rear + span * 0.17, front - span * 0.22],
						face,
						face === 2 ? [0.34, 0.42] : [0.58, 0.66],
						0.021
					)
				);
			}
			if (last) parts.push(hull.panel('trim', range, 4, [0.21, 0.79], 0.014));
			continue;
		}
		if (plan.cladding === 'service' && i > 1 && (i % 2 === 0 || last)) {
			for (const face of [3, 4, 5])
				parts.push(hull.panel('plating', range, face, [0.09, 0.91], 0.011));
			if (dense && last)
				parts.push(
					...hull.ribs(
						'trim',
						5,
						[rear + span * 0.21, front - span * 0.26],
						4,
						[0.2, 0.8],
						0.008,
						0.018,
						{ closeUp: true }
					)
				);
		}
	}
	return parts;
}
