import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between } from '$lib/orbitalVelocity/random';
import type { Station } from '../prismHull';
import { block, canopy, fin, GLASS, MIRROR, wing } from '../shipParts';
import { shipRandom, type ShipPlan } from './settings';
import { cockpit } from './cockpit';
import { airfoils } from './wings';
import { shellFor } from './shell';
import { cladding } from './cladding';

// Bow to stern in OV coordinates. Heights and widths are multiplied by the seed's proportions.
const PROFILES: Record<ShipPlan['hull'], Station[]> = {
	capsule: [
		[0.99, 0.11, 0.015, -0.057],
		[0.85, 0.27, 0.115, -0.142],
		[0.52, 0.34, 0.174, -0.19],
		[0.09, 0.36, 0.185, -0.2],
		[-0.49, 0.35, 0.175, -0.18],
		[-0.77, 0.28, 0.118, -0.116]
	],
	wedge: [
		[0.99, 0.032, -0.027, -0.074],
		[0.69, 0.13, 0.045, -0.106],
		[0.33, 0.25, 0.083, -0.125],
		[-0.08, 0.41, 0.124, -0.144],
		[-0.6, 0.58, 0.142, -0.17],
		[-0.77, 0.46, 0.108, -0.118]
	],
	clipper: [
		[0.99, 0.032, -0.027, -0.065],
		[0.82, 0.108, 0.035, -0.095],
		[0.49, 0.19, 0.107, -0.14],
		[0.02, 0.22, 0.129, -0.16],
		[-0.38, 0.39, 0.145, -0.15],
		[-0.77, 0.27, 0.082, -0.095]
	],
	bastion: [
		[0.99, 0.21, 0.067, -0.105],
		[0.85, 0.34, 0.203, -0.193],
		[0.47, 0.4, 0.214, -0.226],
		[-0.2, 0.41, 0.21, -0.23],
		[-0.59, 0.38, 0.181, -0.204],
		[-0.77, 0.3, 0.118, -0.136]
	],
	spindle: [
		[0.99, 0.043, 0.045, -0.095],
		[0.78, 0.17, 0.16, -0.125],
		[0.46, 0.235, 0.205, -0.17],
		[0.018, 0.19, 0.106, -0.118],
		[-0.32, 0.22, 0.139, -0.16],
		[-0.59, 0.32, 0.189, -0.2],
		[-0.77, 0.25, 0.127, -0.133]
	],
	fork: [
		[0.66, 0.14, 0.05, -0.085],
		[0.47, 0.26, 0.14, -0.14],
		[0.15, 0.39, 0.13, -0.174],
		[-0.28, 0.39, 0.157, -0.166],
		[-0.57, 0.35, 0.155, -0.174],
		[-0.77, 0.3, 0.112, -0.126]
	],
	booms: [
		[0.99, 0.12, 0.019, -0.075],
		[0.86, 0.23, 0.139, -0.147],
		[0.53, 0.26, 0.178, -0.172],
		[0.2, 0.34, 0.153, -0.159],
		[-0.03, 0.27, 0.116, -0.134],
		[-0.42, 0.15, 0.097, -0.096],
		[-0.77, 0.18, 0.073, -0.093]
	],
	cabover: [
		[0.99, 0.19, 0.049, -0.095],
		[0.9, 0.31, 0.158, -0.171],
		[0.7, 0.37, 0.241, -0.21],
		[0.41, 0.39, 0.226, -0.23],
		[0.13, 0.29, 0.145, -0.22],
		[-0.53, 0.32, 0.151, -0.199],
		[-0.77, 0.32, 0.111, -0.133]
	],
	catamaran: [
		[0.74, 0.12, 0.056, -0.066],
		[0.51, 0.24, 0.137, -0.148],
		[0.29, 0.34, 0.147, -0.17],
		[-0.27, 0.337, 0.151, -0.17],
		[-0.57, 0.283, 0.122, -0.146],
		[-0.77, 0.255, 0.112, -0.127]
	],
	needle: [
		[0.99, 0.018, 0.013, -0.029],
		[0.66, 0.092, 0.088, -0.091],
		[0.38, 0.163, 0.145, -0.127],
		[-0.23, 0.181, 0.129, -0.153],
		[-0.56, 0.235, 0.148, -0.138],
		[-0.77, 0.172, 0.113, -0.109]
	]
};

export function hullFor(plan: ShipPlan) {
	const random = shipRandom(plan.seeds.hull, 'proportions');
	const breadth = between(random, [0.83, 1.18]) * (plan.beam / 100);
	const depth = between(random, [0.74, 1.3]) * (plan.depth / 100);
	const cut = between(random, [0.28, 0.88]);
	const shoulders = between(random, [0.87, 1.13]);
	const waist = between(random, [0.89, 1.11]);
	const profile = PROFILES[plan.hull];
	const rows: Station[] = profile.map(([y, w, top, bottom]) => [
		y,
		w * breadth * (1 + (shoulders - 1) * (1 - y * y) + (waist - 1) * y),
		top * depth,
		bottom * depth,
		cut
	]);
	if (plan.version === '5') {
		for (const row of rows) {
			const nose = Math.max(0, (row[0] - 0.17) / (rows[0][0] - 0.17));
			const middle = Math.max(0, 1 - Math.abs(row[0] + 0.12) / 0.58) ** 2;
			row[1] *= 1 - (plan.rake * nose ** 2 * 0.65 + plan.waist * middle) / 100;
			row[2] -= (plan.rake / 100) * 0.062 * depth * nose ** 2;
		}
	}
	const hull = shellFor(plan, rows);
	return { rows, hull, at: hull.at, breadth, depth };
}

export type Hull = ReturnType<typeof hullFor>;

function splitBow(plan: ShipPlan, { at, breadth, depth }: Hull): ModelPart[] {
	const x = 0.27 * breadth;
	const root = at(0.12);
	const prong = shellFor(
		plan,
		[
			[0.99, 0.045 * breadth, -0.03, -0.064 * depth, 0.7],
			[0.83, 0.088 * breadth, 0.025 * depth, -0.11 * depth, 0.62],
			[0.48, 0.146 * breadth, 0.075 * depth, -0.136 * depth],
			[root[0], 0.17 * breadth, root[2] * 0.63, root[3] * 0.89]
		],
		x,
		0.82
	);
	return [
		...prong.body('hull'),
		prong.panel('plating', [0.48, 0.82], 0, [0.12, 0.88]),
		prong.panel('faction', [0.64, 0.73], 0, [0.12, 0.88], 0.005),
		...prong.ribs('trim', 4, [0.52, 0.6], 0, [0.22, 0.78], 0.006, 0.008, { closeUp: true })
	];
}

function wingParts(plan: ShipPlan, { at, breadth, depth }: Hull): ModelPart[] {
	if (plan.wings === 'none' || !['swept', 'delta', 'shoulder', 'outrigger'].includes(plan.wings))
		return [];
	const random = shipRandom(plan.seeds.hull, 'lifting surfaces');
	const extension = between(random, [0.83, 1.19]) * (plan.span / 100);
	const root = Math.min(at(0.19)[1], at(-0.48)[1]) * 0.83;
	const beam = at(-0.23)[1];
	const outer = {
		swept: { span: 0.34, rear: -0.64, front: -0.48, up: 0.045 },
		delta: { span: 0.5, rear: -0.58, front: -0.44, up: -0.025 },
		shoulder: { span: 0.19, rear: -0.41, front: 0.025, up: 0 },
		outrigger: { span: 0.48, rear: -0.45, front: -0.22, up: 0.06 }
	}[plan.wings as 'swept' | 'delta' | 'shoulder' | 'outrigger'];
	const tip = beam + outer.span * breadth * extension;
	const up = outer.up * depth * extension;
	const tipChord = (outer.rear + outer.front) / 2;
	return [
		...wing({
			root: {
				x: root,
				y: [-0.51, plan.wings === 'delta' ? 0.36 : 0.19],
				z: [-0.086 * depth, 0.052 * depth]
			},
			tip: { x: tip, y: [outer.rear, outer.front], z: [up - 0.018, up + 0.016] },
			marked: plan.wings === 'shoulder' ? 0.25 : 0.14
		}),
		...(plan.wings === 'outrigger'
			? [
					block('plating', [tip - 0.022, tipChord, up], [0.092, 0.42, 0.089], {
						...MIRROR,
						bevel: 0.03,
						front: [0.45, 0.67]
					}),
					block('trim', [tip - 0.02, tipChord - 0.015, up + 0.04], [0.048, 0.164, 0.016], MIRROR)
				]
			: []),
		block('rightLight', [tip - 0.015, tipChord, up + 0.014], [0.025, 0.042, 0.012], {
			light: 'steady'
		}),
		block('leftLight', [-tip + 0.015, tipChord, up + 0.014], [0.025, 0.042, 0.012], {
			light: 'steady'
		})
	];
}

function bridge(plan: ShipPlan, { at, hull }: Hull): ModelPart[] {
	const random = shipRandom(plan.seeds.hull, 'bridge');
	const y = Math.min(plan.hull === 'fork' ? 0.49 : 0.62, 0.49 + random() * 0.15);
	const [, width, height] = at(y);
	const small = plan.meters < 30;
	const rise = (small ? 0.138 : plan.meters < 100 ? 0.09 : 0.058) * between(random, [0.84, 1.23]);
	const length = Math.min(plan.hull === 'fork' ? 0.26 : 0.35, small ? 0.32 : 0.24);
	const beam = Math.min(width * 1.4, small ? 0.31 : 0.2);
	const wheelhouse = block('hull', [0, y, height + rise * 0.13], [beam, length, rise * 1.75], {
		bevel: rise * 0.35,
		front: [0.68, 0.64],
		drop: rise * 0.58
	});
	if (small) {
		return [
			wheelhouse,
			...canopy(
				block(
					'glass',
					[0, y + length * 0.07, height + rise * 0.61],
					[beam * 0.83, length * 0.8, rise * 0.88],
					{ bevel: rise * 0.2, front: [0.74, 0.48], drop: rise * 0.43 }
				),
				random() < 0.5 ? 1 : 2
			)
		];
	}
	const front = y + length / 2 + 0.003;
	const panes = plan.meters >= 70 ? 5 : 3;
	return [
		wheelhouse,
		block('plating', [0, front, height - rise * 0.33], [beam * 0.52, 0.014, rise * 0.42], {
			bevel: 0.005
		}),
		...Array.from({ length: panes }, (_, i) =>
			block(
				'glass',
				[((i - (panes - 1) / 2) * beam * 0.48) / panes, front + 0.008, height - rise * 0.33],
				[(beam * 0.37) / panes, 0.009, rise * 0.19],
				GLASS
			)
		),
		hull.panel('trim', [y - length * 0.76, y - length * 0.47], 0, [0.38, 0.62], 0.008)
	];
}

export function bodyParts(plan: ShipPlan, body: Hull): ModelPart[] {
	const { hull, at, depth } = body;
	const random = shipRandom(plan.seeds.hull, 'deck');
	const newParts = Number(plan.version) >= 4;
	const parts: ModelPart[] = [
		...hull.body('hull'),
		...(newParts ? cockpit(plan, body) : bridge(plan, body)),
		...(newParts ? airfoils(plan, body) : wingParts(plan, body))
	];
	if (plan.hull === 'fork') parts.push(...splitBow(plan, body));
	if (plan.hull === 'booms') parts.push(...twinBooms(plan, body));
	if (plan.hull === 'catamaran') parts.push(...twinHulls(plan, body));
	const trimSide = random() > 0.55;
	parts.push(...(plan.version === '5' ? cladding(plan, body) : platedSkin(plan, body, trimSide)));
	const [, , top] = at(-0.48);
	if (plan.meters < 70 && (random() > 0.35 || plan.role === 'combat')) {
		parts.push(
			...fin(between(random, [0.085, 0.22]) * depth, {
				z: top - 0.028,
				rear: -0.66,
				front: -0.38,
				thick: 0.038
			})
		);
	}
	for (const [face, side] of [
		[2, 1],
		[6, -1]
	]) {
		const lamp = hull.spot(0.33, face, 0.34, 0.005);
		parts.push(
			block(side === 1 ? 'rightLight' : 'leftLight', lamp, [0.014, 0.041, 0.014], {
				light: 'steady'
			})
		);
	}
	return parts;
}

function platedSkin(plan: ShipPlan, { rows, hull }: Hull, trimSide: boolean): ModelPart[] {
	const armor = plan.role === 'combat' || plan.hull === 'bastion';
	const parts: ModelPart[] = [];
	for (let i = 1; i < rows.length; i++) {
		const [rear, fore] = [rows[i][0], rows[i - 1][0]];
		const range: [number, number] = [rear + 0.008, fore - 0.008];
		for (const face of [1, 7, 3, 5]) {
			const upper = face === 1 || face === 7;
			parts.push(
				hull.panel(
					upper && armor ? 'trim' : 'plating',
					range,
					face,
					[0.08, 0.92],
					upper ? 0.01 : 0.006
				)
			);
		}
		parts.push(hull.panel('plating', range, 4, [0.27, 0.73], 0.012));
		if (armor && i > 1) {
			parts.push(...facePlates(hull, range, i === rows.length - 1 ? 'faction' : 'plating'));
		}
		if (i > 1) parts.push(hull.band('trim', [fore - 0.015, fore - 0.004], 0.004));
		if (i === 2 || (i === rows.length - 1 && trimSide)) {
			const end = fore - (fore - rear) * 0.26;
			parts.push(hull.band('faction', [end - (trimSide ? 0.067 : 0.038), end], 0.013));
		}
	}
	return parts;
}

function twinHulls(plan: ShipPlan, { breadth, depth }: Hull): ModelPart[] {
	const x = 0.343 * breadth;
	const float = shellFor(
		plan,
		[
			[0.99, 0.048 * breadth, 0.02 * depth, -0.093 * depth, 0.62],
			[0.76, 0.122 * breadth, 0.072 * depth, -0.169 * depth, 0.68],
			[0.3, 0.169 * breadth, 0.108 * depth, -0.196 * depth, 0.57],
			[-0.39, 0.16 * breadth, 0.104 * depth, -0.177 * depth, 0.54],
			[-0.81, 0.121 * breadth, 0.046 * depth, -0.13 * depth, 0.62]
		],
		x
	);
	return [
		...float.body('hull'),
		float.panel('plating', [-0.35, 0.26], 0, [0.13, 0.87], 0.006),
		...float.ribs('trim', 7, [-0.31, -0.1], 0, [0.22, 0.76], 0.009, 0.012, { closeUp: true }),
		float.band('faction', [0.6, 0.69], 0.008),
		float.band('trim', [-0.71, -0.68], 0.006),
		...float.windows(6, [0.04, 0.25], 2, [0.22, 0.36])
	];
}

function twinBooms(plan: ShipPlan, { at, breadth, depth }: Hull): ModelPart[] {
	const x = 0.273 * breadth;
	const boom = shellFor(
		plan,
		[
			[0.39, 0.062 * breadth, 0.068 * depth, -0.091 * depth, 0.64],
			[0.17, 0.127 * breadth, 0.106 * depth, -0.132 * depth, 0.5],
			[-0.43, 0.108 * breadth, 0.078 * depth, -0.12 * depth, 0.54],
			[-0.76, 0.096 * breadth, 0.051 * depth, -0.093 * depth, 0.55]
		],
		x
	);
	const [y, width, top, bottom] = at(-0.48);
	return [
		...boom.body('hull'),
		boom.panel('plating', [-0.41, 0.13], 0, [0.12, 0.87], 0.005),
		boom.band('faction', [-0.54, -0.45], 0.009),
		...boom.ribs('trim', 7, [-0.36, -0.19], 0, [0.25, 0.76], 0.008, 0.01, { closeUp: true }),
		block('plating', [0, y, (top + bottom) / 2], [x * 2, 0.14, 0.089 * depth], {
			bevel: Math.min(width * 0.16, 0.023),
			front: [0.88, 0.83]
		})
	];
}

function facePlates(hull: Hull['hull'], [rear, fore]: [number, number], paint: ModelPart['color']) {
	const length = fore - rear;
	const span: [number, number] = [rear + length * 0.09, fore - length * 0.07];
	return [
		hull.panel(paint, span, 0, [0.045, 0.225], 0.014),
		hull.panel(paint, span, 0, [0.775, 0.955], 0.014),
		hull.panel('trim', span, 0, [0.228, 0.26], 0.008),
		hull.panel('trim', span, 0, [0.74, 0.772], 0.008)
	];
}
