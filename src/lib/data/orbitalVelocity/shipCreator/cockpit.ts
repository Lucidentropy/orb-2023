import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between } from '$lib/orbitalVelocity/random';
import { LIT } from '../hullForms';
import type { Station } from '../prismHull';
import { block, GLASS, MIRROR } from '../shipParts';
import type { Hull } from './hull';
import { shipRandom, type ShipPlan } from './settings';
import { shellFor } from './shell';

type Span = [number, number];
type Frame = [position: number, width: number, rise: number];

const CABINS = {
	canopy: {
		frames: [
			[1, 0.3, 0.08],
			[0.71, 0.72, 0.72],
			[0.37, 0.87, 0.96],
			[0.13, 0.76, 0.71],
			[0, 0.56, 0.2]
		],
		length: 0.34,
		height: 1.17,
		beam: 0.83,
		glass: [1, 2],
		panes: 2,
		cut: 0.87
	},
	cab: {
		frames: [
			[1, 0.73, 0.18],
			[0.73, 0.94, 0.87],
			[0.36, 0.97, 0.96],
			[0.13, 0.87, 0.77],
			[0, 0.68, 0.27]
		],
		length: 0.29,
		height: 1.22,
		beam: 1,
		glass: [1],
		panes: 3,
		cut: 0.71
	},
	split: {
		frames: [
			[1, 0.41, 0.09],
			[0.67, 0.91, 0.78],
			[0.38, 1, 0.92],
			[0.16, 0.9, 0.67],
			[0, 0.73, 0.24]
		],
		length: 0.31,
		height: 0.92,
		beam: 0.97,
		glass: [1],
		panes: 2,
		cut: 0.53
	},
	visor: {
		frames: [
			[1, 0.36, 0.06],
			[0.62, 0.86, 0.65],
			[0.32, 0.95, 0.71],
			[0.14, 0.81, 0.4],
			[0, 0.64, 0.13]
		],
		length: 0.31,
		height: 0.73,
		beam: 1.05,
		glass: [1],
		panes: 3,
		cut: 0.79
	},
	bridge: {
		frames: [
			[1, 0.5, 0.16],
			[0.73, 0.83, 0.92],
			[0.42, 0.93, 1],
			[0.14, 0.83, 0.73],
			[0, 0.66, 0.38]
		],
		length: 0.24,
		height: 1.16,
		beam: 0.83,
		glass: [1],
		panes: 5,
		cut: 0.42
	}
} satisfies Record<
	Exclude<ShipPlan['cockpit'], 'tower'>,
	{
		frames: Frame[];
		length: number;
		height: number;
		beam: number;
		glass: number[];
		panes: number;
		cut: number;
	}
>;

export function cockpit(plan: ShipPlan, body: Hull): ModelPart[] {
	const design = CABINS[plan.cockpit === 'tower' ? 'bridge' : plan.cockpit];
	const random = shipRandom(plan.seeds.hull, 'cockpit placement');
	const bow = plan.hull === 'fork' ? 0.61 : plan.hull === 'catamaran' ? 0.7 : 0.82;
	const scale = plan.meters < 30 ? 1 : plan.meters < 100 ? 0.87 : plan.meters < 250 ? 0.74 : 0.63;
	const end = bow - between(random, [0.006, 0.062]);
	const roomy = design.length * scale * between(random, [0.9, 1.08]);
	const length = plan.hull === 'spine' || plan.hull === 'flatbed' ? Math.min(roomy, 0.16) : roomy;
	const height =
		design.height *
		Math.min(1.18, body.depth) *
		(plan.meters < 30 ? 0.137 : 0.094 * scale) *
		(plan.hull === 'drums' ? 0.62 : 1);
	const mid = end - length * 0.51;
	const width = Math.min(body.at(mid)[1] * 0.87, 0.21 * scale) * design.beam;
	const rows: Station[] = design.frames.map(([at, beam, rise]) => {
		const y = end - length * (1 - at);
		const [, local, roof] = body.at(y);
		return [
			y,
			Math.min(width * beam, local * 0.94),
			roof + height * rise,
			roof - height * 0.41,
			design.cut
		];
	});
	const cabin = shellFor(plan, rows, 0, 0.84);
	const parts: ModelPart[] = [...cabin.body('hull')];
	for (let i = 1; i < rows.length; i++) {
		const [rear, fore] = [rows[i][0], rows[i - 1][0]];
		const span = fore - rear;
		const frame: Span = [rear + span * 0.08, fore - span * 0.08];
		const glazing = design.glass.includes(i);
		parts.push(cabin.panel(glazing ? 'plating' : 'trim', frame, 0, [0.1, 0.9], 0.004));
		if (!glazing) continue;
		const slit = plan.meters >= 250 || (plan.cockpit === 'bridge' && plan.meters >= 70);
		const panes: Span = slit
			? [rear + span * 0.37, fore - span * 0.37]
			: [rear + span * 0.15, fore - span * 0.13];
		const panesAcross = plan.meters >= 250 ? Math.max(design.panes, 6) : design.panes;
		for (let pane = 0; pane < panesAcross; pane++) {
			const pitch = 0.76 / panesAcross;
			const left = 0.12 + pitch * pane;
			parts.push(
				cabin.panel('glass', panes, 0, [left + pitch * 0.095, left + pitch * 0.91], 0.008, GLASS)
			);
		}
		for (const face of [1, 7]) {
			parts.push(
				cabin.panel('plating', frame, face, [0.09, 0.91], 0.005),
				cabin.panel('glass', panes, face, [0.17, 0.83], 0.008, GLASS)
			);
		}
	}
	const [, , roof] = body.at(end);
	const x = Math.min(body.at(end)[1] * 0.55, width * 0.55);
	parts.push(
		block('plating', [x, end - 0.006, roof + 0.004], [width * 0.23, length * 0.19, height * 0.26], {
			...MIRROR,
			bevel: 0.004
		}),
		block(
			'windows',
			[x, end + length * 0.074, roof + 0.006],
			[width * 0.135, 0.008, height * 0.13],
			{ ...MIRROR, ...LIT }
		)
	);
	return parts;
}
