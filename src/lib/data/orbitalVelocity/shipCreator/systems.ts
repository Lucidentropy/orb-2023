import type { ModelPart, ShipShape } from '$lib/types/orbitalVelocity';
import { between } from '$lib/orbitalVelocity/random';
import { block, drive, engineType, MIRROR, pair, retroDrive, ROUND, wing } from '../shipParts';
import type { Hull } from './hull';
import { CHOICES, shipRandom, type ShipPlan } from './settings';
import { freightBays, upperworks } from './yard';
import { thrusters } from './thrusters';
import { intakes } from './intakes';
import { shellFor } from './shell';
import { dressPod } from './dress';
import { skinFor } from './sections';
import type { Station } from '../prismHull';

export function propulsion(plan: ShipPlan, body: Hull) {
	const { at } = body;
	const random = shipRandom(plan.seeds.drives, 'drive layout');
	const [stern, width, top, bottom] = at(-1);
	const z = (top + bottom) / 2;
	const newParts = Number(plan.version) >= 4;
	const outboard = plan.mount === 'pylons' || plan.mount === 'shoulders';
	const stacked = newParts && plan.mount === 'stacked';
	const bank = plan.drives - (outboard ? 2 : 0);
	const columns = stacked ? Math.ceil(bank / 2) : bank;
	const radius = Math.min(
		(width * 0.9) / Math.max(1, columns) / 1.65,
		(top - bottom) * (stacked ? 0.144 : 0.33),
		0.137
	);
	const scale = between(random, [0.82, 1]);
	const parts: ModelPart[] = [];
	const spots: Parameters<typeof drive>[1] = [];
	const bankFace = stern + (newParts ? -0.021 : 0.02);

	function bankRow(count: number, height: number) {
		if (count % 2) spots.push([0, bankFace, height, radius * scale]);
		for (let i = 0; i < Math.floor(count / 2); i++) {
			const offset = i + (count % 2 ? 1 : 0.5);
			spots.push([(offset * width * 1.8) / count, bankFace, height, radius * scale]);
		}
	}
	if (stacked) {
		const rise = (top - bottom) * 0.229;
		bankRow(columns, z - rise);
		bankRow(bank - columns, z + rise);
	} else {
		bankRow(bank, z);
	}
	if (bank) {
		parts.push(
			block('plating', [0, stern + 0.032, z], [width * 1.92, 0.106, (top - bottom) * 0.87], {
				bevel: 0.028,
				front: [0.93, 0.92]
			})
		);
	}
	if (outboard) {
		const spread = plan.mount === 'pylons' ? 0.26 : 0.105;
		const x = at(-0.38)[1] + spread * scale;
		const r = Math.min((top - bottom) * 0.38, 0.12) * scale;
		const y = stern + between(random, [0, 0.07]);
		const up = plan.mount === 'pylons' ? z + 0.045 : z - 0.022;
		const length = between(random, plan.version === '1' ? [0.36, 0.54] : [0.48, 0.65]);
		const podRows: Station[] = [
			[y + length, r * 0.65, up + r * 0.42, up - r * 0.44, 0.7],
			[y + length - 0.12, r * 1.75, up + r * 1.21, up - r, 0.62],
			[y + 0.1, r * 1.72, up + r * 1.29, up - r * 1.22, 0.65],
			[y, r * 1.48, up + r, up - r * 0.96, 0.76]
		];
		const pod = shellFor(plan, podRows, x, 0.87);
		parts.push(
			...wing({
				root: {
					x: Math.min(at(-0.67)[1], at(-0.34)[1]) * 0.8,
					y: [-0.68, -0.34],
					z: [z - 0.054, z + 0.071]
				},
				tip: { x, y: [y + 0.06, y + length - 0.055], z: [up - 0.032, up + 0.039] },
				color: 'plating',
				marked: 0,
				plain: true
			}),
			...pod.body('hull'),
			pod.panel('plating', [y + 0.11, y + length - 0.13], 0, [0.14, 0.86], 0.006),
			pod.band('faction', [y + 0.12, y + 0.155], 0.009),
			...pod.ribs('nozzles', 5, [y + 0.175, y + length - 0.143], 0, [0.22, 0.78], 0.008, 0.011, {
				closeUp: true
			})
		);
		if (plan.version === '3' || newParts) {
			const duct: [number, number] = [y + 0.16, y + length - 0.15];
			parts.push(
				pod.panel('nozzles', duct, 2, [0.24, 0.81], 0.009),
				...pod.ribs('trim', 8, [duct[0] + 0.015, duct[1] - 0.015], 2, [0.33, 0.7], 0.006, 0.014, {
					closeUp: true
				}),
				pod.panel('faction', [y + length - 0.11, y + length - 0.055], 0, [0.18, 0.8], 0.009),
				pod.panel('trim', [y + 0.033, y + 0.082], 0, [0.12, 0.88], 0.014)
			);
		}
		if (Number(plan.version) >= 6) parts.push(...dressPod(plan, skinFor(plan, podRows, x, 0.87)));
		spots.push([x, y + 0.008, up, r * 0.9]);
	}
	const choice = CHOICES.nozzle[plan.nozzle];
	const main = newParts
		? thrusters(plan, spots)
		: drive(
				engineType(
					choice === 'Iris bells' || choice === 'Blade slots' || choice === 'Twin gimbals'
						? 'Bells'
						: choice
				).start,
				spots
			);
	const retroSpots: Parameters<typeof retroDrive>[0] = [];
	const maneuvering = plan.size.sideThrusters;
	for (let i = 0; i < maneuvering; i++) {
		const y = 0.225 - (i * 0.73) / Math.max(1, maneuvering - 1);
		const [, w, roof, keel] = at(y);
		const where =
			Number(plan.version) >= 5
				? body.hull.spot(y, 2, 0.73, 0)
				: [w, y, keel + (roof - keel) * 0.31];
		retroSpots.push([where[0], y, where[2], Math.min(0.021, w * 0.08), true]);
	}
	if (plan.meters >= 70) {
		const [, w, , keel] = at(0.46);
		retroSpots.push([w * 0.58, 0.5, keel + 0.006, Math.min(0.035, w * 0.13)]);
	}
	const retro = retroDrive(retroSpots);
	return {
		parts: [...parts, ...main.nozzles, ...retro.nozzles, ...(newParts ? intakes(plan, body) : [])],
		engines: main.engines,
		retros: retro.retros
	};
}

function holds(plan: ShipPlan, at: Hull['at']): ModelPart[] {
	const random = shipRandom(plan.seeds.detail, 'cargo holds');
	const count = plan.meters < 30 ? 1 : plan.meters < 140 ? 2 : 3 + Math.floor(random() * 3);
	const pitch = 0.87 / count;
	const pods = random() < 0.52;
	const parts: ModelPart[] = [];
	for (let i = 0; i < count; i++) {
		const y = 0.38 - pitch * (i + 0.5);
		const [, w, top, bottom] = at(y);
		const beam = Math.min(w * 0.73, 0.22);
		const z = (top + bottom) * 0.5 + 0.024;
		const height = (top - bottom) * (pods ? 0.7 : 0.86);
		const hold = block('hull', [w + beam * 0.13, y, z], [beam, pitch * 0.9, height], {
			...MIRROR,
			bevel: beam * (pods ? 0.43 : 0.24),
			front: [0.89, 0.87]
		});
		parts.push(
			block('plating', [w - 0.02, y, z], [beam * 1.2, pitch * 0.97, height * 0.79], MIRROR),
			hold,
			block(
				i % 3 === 0 ? 'faction' : 'trim',
				[w + beam * 0.15, y + pitch * 0.25, z + height * 0.4],
				[beam * 0.71, pitch * 0.12, height * 0.19],
				MIRROR
			),
			block('nozzles', [w + beam * 0.62, y, z], [0.013, pitch * 0.43, height * 0.24], {
				...MIRROR,
				closeUp: true
			})
		);
	}
	return parts;
}

function windows(plan: ShipPlan, { rows, hull }: Hull, face: number): ModelPart[] {
	const parts: ModelPart[] = [];
	const density = Math.min(24, 5 + Math.sqrt(plan.meters) * 0.65);
	const level = plan.role === 'transport' ? 0.13 : 0.2;
	for (let i = 1; i < rows.length; i++) {
		const aft = Math.max(rows[i][0], -0.4);
		const fore = Math.min(rows[i - 1][0], 0.38);
		const span = fore - aft;
		if (span < 0.075) continue;
		const range: [number, number] = [aft + span * 0.19, fore - span * 0.19];
		const count = Math.max(1, Math.round(span * density));
		parts.push(...hull.windows(count, range, face, [level, level + 0.09]));
		if (plan.role === 'transport' && plan.meters >= 100) {
			parts.push(...hull.windows(count, range, face, [0.3, 0.36], { closeUp: true }));
		}
	}
	return parts;
}

function deck(plan: ShipPlan, body: Hull): ModelPart[] {
	const { at, hull } = body;
	const random = shipRandom(plan.seeds.hull, 'superstructure');
	const [, width, top] = at(-0.19);
	const spine = Math.min(width * 0.79, 0.27);
	const height = between(random, [0.04, 0.105]);
	const raised = plan.role === 'combat' || plan.meters >= 70;
	const parts: ModelPart[] =
		plan.version === '1'
			? [
					block('plating', [0, -0.22, top - 0.015], [spine, 0.58, height], {
						bevel: 0.028,
						front: [0.76, 0.72]
					}),
					block(
						'hull',
						[0, -0.26, top + height * 0.31 - 0.015],
						[spine * 0.79, 0.36, height * (raised ? 0.78 : 0.42)],
						{ bevel: 0.022, front: [0.72, 0.78] }
					)
				]
			: upperworks(plan, body);
	const rows = plan.meters < 70 ? 5 : 9;
	parts.push(...hull.ribs('trim', rows, [-0.61, -0.31], 4, [0.31, 0.69], 0.013, 0.021));
	for (const lane of [
		[0.26, 0.39],
		[0.61, 0.74]
	] as [number, number][]) {
		const y = -0.6;
		const [, , z] = at(y);
		const x = hull.spot(y, 0, (lane[0] + lane[1]) / 2, 0)[0];
		parts.push(
			hull.panel('nozzles', [-0.66, -0.55], 0, lane, 0.011),
			...hull.ribs('trim', 5, [-0.65, -0.56], 0, lane, 0.007, 0.015, { closeUp: true }),
			block('plating', [x, -0.53, z], [spine * 0.13, 0.028, 0.047], { bevel: 0.01 }),
			block('windows', [x, -0.531, z + 0.025], [spine * 0.07, 0.012, 0.005], {
				light: 'steady',
				closeUp: true
			})
		);
	}
	if (plan.role === 'survey' && plan.version === '1') {
		const y = -0.2;
		const z = top + height * 0.56 - 0.012;
		parts.push(
			block('trim', [0, y, z + 0.024], [spine * 0.44, 0.065, 0.081], { bevel: 0.012 }),
			block('nozzles', [0, y, z + 0.065], [spine * 0.92, 0.12, 0.035], { bevel: 0.023 }),
			block('trim', [0, y, z + 0.088], [spine * 0.88, 0.107, 0.017], { bevel: 0.012 }),
			block('plating', [0, y, z + 0.125], [0.013, 0.013, 0.065], { closeUp: true })
		);
	}
	if (plan.role === 'freight') {
		parts.push(...(plan.version === '1' ? holds(plan, at) : freightBays(plan, body)));
	}
	const ports = plan.meters >= 30 || plan.role === 'transport';
	for (const face of [2, 6]) {
		if (ports && plan.role !== 'freight') {
			parts.push(...windows(plan, body, face));
		}
		parts.push(
			...hull.ribs('nozzles', 7, [-0.68, -0.46], face, [0.28, 0.69], 0.012, 0.007, {
				closeUp: true
			})
		);
	}
	return parts;
}

export function equipment(plan: ShipPlan, body: Hull) {
	const { hull } = body;
	const parts = deck(plan, body);
	const turrets: ShipShape['hardpoints']['turrets'] = [];
	const pairs = Math.floor(plan.turrets / 2);
	const size = Math.min(plan.meters < 30 ? 0.069 : 0.05, 0.095 / Math.sqrt(Math.max(1, pairs) / 2));
	for (let i = 0; i < pairs; i++) {
		const y = pairs === 1 ? -0.39 : -0.64 + i * (1.02 / (pairs - 1));
		const [x, , z] = hull.spot(y, 0, 0.89, 0.004);
		turrets.push(...pair(x, y, z + size * 0.3));
	}
	if (plan.turrets % 2) {
		const y = 0.27;
		const [, , z] = hull.spot(y, 0, 0.5, 0.004);
		turrets.push([0, y, z + size * 0.3]);
	}
	for (const [x, y, z] of turrets) {
		parts.push(
			block('plating', [x, y, z - size * 0.31], [size * 1.7, size * 1.62, size * 0.64], ROUND)
		);
	}
	return { parts, hardpoints: { guns: [], turrets, size } };
}
