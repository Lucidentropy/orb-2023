import type { ModelPart } from '$lib/types/orbitalVelocity';
import { fin, FINS, pair, type ShipDesign, sideLights, WINGS } from './shipParts';

export const GUNBOAT: ShipDesign = {
	id: 'gunboat',
	name: 'Gunboat',
	tier: 3,
	description: 'A wide, curved wing with a gun on each tip, and room for a turret on its back.',
	model: {
		details: { wings: WINGS, fins: FINS },
		build: ({ wings, fins }) => ({
			parts: [
				{ at: [0, -0.1, 0], size: [0.42, 1.1, 0.3], color: 'hull' },
				{
					at: [0, 0.6, -0.02],
					size: [0.42, 0.36, 0.26],
					color: 'hull',
					front: [0.45, 0.4],
					drop: 0.05
				},
				{
					at: [0, 0.36, 0.17],
					size: [0.26, 0.46, 0.15],
					color: 'glass',
					front: [0.55, 0.2],
					drop: 0.08,
					gloss: 1
				},
				{
					at: [0, -0.36, -0.04],
					size: [1.5 * wings, 0.64, 0.12],
					color: 'hull',
					front: [0.4, 1]
				},
				{ at: [0, -0.69, -0.04], size: [1.5 * wings, 0.07, 0.14], color: 'accent' },
				{
					at: [0.76 * wings, -0.14, -0.04],
					size: [0.2, 1.06, 0.2],
					color: 'plating',
					front: [0.35, 0.45],
					mirror: true
				},
				{
					at: [0.76 * wings, -0.36, -0.04],
					size: [0.21, 0.1, 0.22],
					color: 'accent',
					mirror: true
				},
				{ at: [0, 0.06, 0], size: [0.45, 0.08, 0.33], color: 'accent' },
				{
					at: [0, -0.36, 0.17],
					size: [0.24, 0.56, 0.08],
					color: 'plating',
					front: [0.8, 0.6],
					drop: 0.01
				},
				...fin(
					{
						at: [0.46, -0.58, 0.13],
						size: [0.05, 0.34, 0.26],
						color: 'hull',
						front: [1, 0.2],
						drop: 0.1,
						mirror: true
					},
					fins
				),
				{
					at: [0.13, -0.72, 0],
					size: [0.24, 0.16, 0.24],
					color: 'nozzles',
					round: true,
					mirror: true
				},
				{
					at: [0.42, -0.74, -0.04],
					size: [0.17, 0.12, 0.17],
					color: 'nozzles',
					round: true,
					mirror: true
				},
				...sideLights(0.76 * wings + 0.11, -0.4, -0.04)
			],
			engines: [
				{ at: [-0.13, -0.81, 0], radius: 0.11 },
				{ at: [0.13, -0.81, 0], radius: 0.11 },
				{ at: [-0.42, -0.81, -0.04], radius: 0.075 },
				{ at: [0.42, -0.81, -0.04], radius: 0.075 }
			],
			hardpoints: {
				guns: [...pair(0.76 * wings, 0.4, -0.04), ...pair(0.28, 0.1, -0.08)],
				turrets: [[0, -0.34, 0.21]]
			}
		})
	}
};

export const CLIPPER: ShipDesign = {
	id: 'clipper',
	name: 'Clipper',
	tier: 4,
	description: 'A long, slim trader that outruns most of what it can’t fight.',
	model: {
		details: {
			wings: WINGS,
			holds: { label: 'Cargo hold length', min: 0.5, max: 1.2, step: 0.05, start: 1 },
			fins: FINS
		},
		build: ({ wings, holds, fins }) => ({
			parts: [
				{ at: [0, -0.08, 0], size: [0.26, 1.36, 0.24], color: 'hull' },
				{
					at: [0, 0.78, -0.01],
					size: [0.26, 0.4, 0.2],
					color: 'hull',
					front: [0.2, 0.3],
					drop: 0.04
				},
				{
					at: [0, 0.58, 0.12],
					size: [0.17, 0.32, 0.1],
					color: 'glass',
					front: [0.6, 0.2],
					drop: 0.05,
					gloss: 1
				},
				{ at: [0, 0.4, 0], size: [0.28, 0.05, 0.26], color: 'accent' },
				{
					at: [0, -0.1, 0.14],
					size: [0.14, 0.9, 0.07],
					color: 'plating',
					front: [0.6, 0.5],
					drop: 0.01
				},
				{
					at: [0.19, 0.02, -0.02],
					size: [0.16, 0.74 * holds, 0.19],
					color: 'plating',
					front: [0.6, 0.7],
					mirror: true
				},
				{ at: [0.2, -0.06, -0.02], size: [0.17, 0.05, 0.2], color: 'accent', mirror: true },
				{
					at: [0, -0.6, -0.01],
					size: [1.02 * wings, 0.44, 0.06],
					color: 'hull',
					front: [0.34, 1]
				},
				{ at: [0, -0.8, -0.01], size: [1.02 * wings, 0.05, 0.07], color: 'accent' },
				{
					at: [0.25, -0.7, 0],
					size: [0.19, 0.46, 0.19],
					color: 'plating',
					round: true,
					front: [0.7, 0.7],
					mirror: true
				},
				{
					at: [0.25, -0.96, 0],
					size: [0.17, 0.08, 0.17],
					color: 'nozzles',
					round: true,
					mirror: true
				},
				{ at: [0, -0.8, 0], size: [0.18, 0.12, 0.18], color: 'nozzles', round: true },
				...fin(
					{
						at: [0, -0.62, 0.25],
						size: [0.04, 0.34, 0.28],
						color: 'hull',
						front: [1, 0.15],
						drop: 0.12
					},
					fins
				),
				...sideLights(0.51 * wings + 0.02, -0.74, -0.01, 0.7)
			],
			engines: [
				{ at: [-0.25, -1.01, 0], radius: 0.08 },
				{ at: [0.25, -1.01, 0], radius: 0.08 },
				{ at: [0, -0.87, 0], radius: 0.07 }
			],
			hardpoints: {
				guns: pair(0.15, 0.52, -0.06),
				turrets: [
					[0, 0.2, 0.17],
					[0, -0.32, 0.17]
				]
			}
		})
	}
};

export const CORVETTE: ShipDesign = {
	id: 'corvette',
	name: 'Corvette',
	tier: 4,
	description: 'A small warship: armored sides, a hammer-shaped bow and a crew of a dozen.',
	model: {
		details: {
			armor: { label: 'Side armor', min: 0.6, max: 1.5, step: 0.05, start: 1 },
			bow: { label: 'Bow width', min: 0.6, max: 1.5, step: 0.05, start: 1 }
		},
		build: ({ armor, bow }) => ({
			parts: [
				{ at: [0, -0.22, 0], size: [0.42, 1.2, 0.32], color: 'hull' },
				{ at: [0, 0.48, 0], size: [0.28, 0.36, 0.24], color: 'plating' },
				{
					at: [0, 0.76, 0],
					size: [0.62 * bow, 0.32, 0.26],
					color: 'hull',
					front: [0.7, 0.5],
					drop: 0.03
				},
				{ at: [0, 0.6, 0], size: [0.64 * bow, 0.05, 0.28], color: 'accent' },
				{
					at: [0, -0.3, 0.24],
					size: [0.24, 0.4, 0.18],
					color: 'hull',
					front: [0.8, 0.65],
					drop: 0.02
				},
				{
					at: [0, -0.08, 0.25],
					size: [0.2, 0.06, 0.08],
					color: 'glass',
					front: [0.9, 0.5],
					gloss: 1
				},
				{
					at: [0.21 + 0.09 * armor, -0.2, -0.01],
					size: [0.18 * armor, 0.94, 0.28],
					color: 'plating',
					front: [0.6, 0.7],
					mirror: true
				},
				{
					at: [0.21 + 0.09 * armor, -0.06, -0.01],
					size: [0.19 * armor, 0.07, 0.3],
					color: 'accent',
					mirror: true
				},
				{
					at: [0.46, -0.48, -0.02],
					size: [0.42, 0.34, 0.1],
					color: 'hull',
					front: [0.6, 1],
					mirror: true
				},
				{ at: [0, -0.84, 0], size: [0.6, 0.14, 0.3], color: 'plating' },
				{
					at: [0.2, -0.94, 0],
					size: [0.2, 0.1, 0.22],
					color: 'nozzles',
					round: true,
					mirror: true
				},
				{ at: [0, -0.94, 0], size: [0.17, 0.1, 0.2], color: 'nozzles', round: true },
				{ at: [0.07, -0.42, 0.4], size: [0.015, 0.02, 0.18], color: 'nozzles', mirror: true },
				...sideLights(0.68, -0.52, -0.02, 0.7)
			],
			engines: [
				{ at: [-0.2, -1, 0], radius: 0.09 },
				{ at: [0, -1, 0], radius: 0.08 },
				{ at: [0.2, -1, 0], radius: 0.09 }
			],
			hardpoints: {
				guns: [...pair(0.25 * bow, 0.84, -0.03), ...pair(0.21 + 0.09 * armor, 0.24, -0.02)],
				turrets: [[0, 0.16, 0.16], ...pair(0.5, -0.46, 0.03)]
			}
		})
	}
};

/** Two layers of containers, two deep on each side of the spine. */
function stacks(rows: number, layers: number): ModelPart[] {
	const pitch = 1.28 / Math.max(6, rows);
	return Array.from({ length: rows * layers * 2 }, (_, i): ModelPart => {
		const row = i % rows;
		const column = Math.floor(i / rows) % 2;
		const layer = Math.floor(i / rows / 2);
		return {
			at: [0.15 + column * 0.18, 0.7 - pitch * (row + 0.5), -0.02 + layer * 0.17],
			size: [0.165, pitch - 0.025, 0.155],
			color: (row * 2 + column + layer) % 3 ? 'crates' : 'otherCrates',
			mirror: true
		};
	});
}

export const HEAVY_FREIGHTER: ShipDesign = {
	id: 'heavy-freighter',
	name: 'Heavy freighter',
	tier: 4,
	description: 'A small town’s worth of containers with engines on one end. Plan your turns early.',
	model: {
		details: {
			rows: { label: 'Rows of containers', min: 0, max: 10, step: 1, start: 7 },
			layers: { label: 'Container layers', min: 1, max: 3, step: 1, start: 2 }
		},
		build: ({ rows, layers }) => ({
			parts: [
				{ at: [0, 0, 0], size: [0.12, 1.6, 0.16], color: 'plating' },
				{
					at: [0, 0.82, 0],
					size: [0.5, 0.22, 0.24],
					color: 'hull',
					front: [0.55, 0.6],
					drop: 0.03
				},
				{ at: [0, 0.73, 0], size: [0.52, 0.04, 0.26], color: 'accent' },
				...stacks(rows, layers),
				{ at: [0, -0.8, 0.02], size: [0.78, 0.34, 0.32], color: 'hull', front: [0.92, 0.9] },
				{ at: [0, -0.9, 0.02], size: [0.8, 0.05, 0.34], color: 'accent' },
				{
					at: [0, -0.74, 0.28],
					size: [0.34, 0.14, 0.24],
					color: 'hull',
					front: [0.95, 0.8]
				},
				{ at: [0, -0.665, 0.33], size: [0.3, 0.02, 0.05], color: 'glass', gloss: 1 },
				{ at: [0.12, -0.78, 0.45], size: [0.012, 0.015, 0.14], color: 'nozzles', mirror: true },
				{ at: [0, -0.99, 0.02], size: [0.16, 0.07, 0.18], color: 'nozzles', round: true },
				{
					at: [0.17, -0.99, 0.02],
					size: [0.15, 0.07, 0.17],
					color: 'nozzles',
					round: true,
					mirror: true
				},
				{
					at: [0.32, -0.99, 0.02],
					size: [0.12, 0.07, 0.14],
					color: 'nozzles',
					round: true,
					mirror: true
				},
				...sideLights(0.41, -0.72, 0.02, 0.5),
				...sideLights(0.25, 0.8, 0, 0.5)
			],
			engines: [
				{ at: [0, -1.03, 0.02], radius: 0.07 },
				{ at: [-0.17, -1.03, 0.02], radius: 0.065 },
				{ at: [0.17, -1.03, 0.02], radius: 0.065 },
				{ at: [-0.32, -1.03, 0.02], radius: 0.05 },
				{ at: [0.32, -1.03, 0.02], radius: 0.05 }
			],
			hardpoints: {
				guns: pair(0.1, 0.9, -0.06),
				turrets: [[0, 0.8, 0.1], ...pair(0.3, -0.78, 0.17)]
			}
		})
	}
};

export const CRUISER: ShipDesign = {
	id: 'cruiser',
	name: 'Cruiser',
	tier: 5,
	description: 'The biggest thing around here with a steering wheel. Turrets all over.',
	model: {
		details: {
			flanks: { label: 'Side hull width', min: 0.6, max: 1.4, step: 0.05, start: 1 },
			tower: { label: 'Bridge height', min: 0.4, max: 1.8, step: 0.05, start: 1 }
		},
		build: ({ flanks, tower }) => {
			const side = 0.22 + 0.1 * flanks;
			return {
				parts: [
					{ at: [0, -0.1, 0], size: [0.44, 1.44, 0.22], color: 'hull' },
					{
						at: [0, 0.8, 0],
						size: [0.44, 0.36, 0.2],
						color: 'hull',
						front: [0.25, 0.4],
						drop: 0.03
					},
					{ at: [0, 0.6, 0], size: [0.46, 0.04, 0.24], color: 'accent' },
					{
						at: [0, -0.12, 0.14],
						size: [0.26, 1.06, 0.09],
						color: 'plating',
						front: [0.55, 0.7],
						drop: 0.01
					},
					{
						at: [0, -0.52, 0.18 + 0.11 * tower],
						size: [0.2, 0.24, 0.22 * tower],
						color: 'hull',
						front: [0.9, 0.6]
					},
					{
						at: [0, -0.395, 0.18 + 0.14 * tower],
						size: [0.16, 0.02, 0.05],
						color: 'glass',
						gloss: 1
					},
					{
						at: [0, -0.56, 0.18 + 0.3 * tower],
						size: [0.012, 0.015, 0.2],
						color: 'nozzles'
					},
					{
						at: [side, -0.06, -0.01],
						size: [0.2 * flanks, 0.92, 0.18],
						color: 'hull',
						front: [0.55, 0.75],
						mirror: true
					},
					{
						at: [side, 0.1, -0.01],
						size: [0.21 * flanks, 0.04, 0.19],
						color: 'accent',
						mirror: true
					},
					{
						at: [side + 0.1 * flanks, -0.3, -0.01],
						size: [0.015, 0.3, 0.09],
						color: 'glass',
						gloss: 0.4,
						mirror: true
					},
					{
						at: [0.29, -0.74, 0],
						size: [0.28, 0.46, 0.24],
						color: 'plating',
						front: [0.75, 0.7],
						mirror: true
					},
					{ at: [0.29, -0.9, 0], size: [0.29, 0.04, 0.25], color: 'accent', mirror: true },
					{
						at: [0.29, -0.99, 0],
						size: [0.2, 0.07, 0.2],
						color: 'nozzles',
						round: true,
						mirror: true
					},
					{
						at: [0.1, -0.85, 0],
						size: [0.13, 0.08, 0.15],
						color: 'nozzles',
						round: true,
						mirror: true
					},
					...sideLights(side + 0.1 * flanks + 0.01, 0.02, -0.01, 0.45),
					...sideLights(0.44, -0.76, 0, 0.45)
				],
				engines: [
					{ at: [-0.29, -1.03, 0], radius: 0.085 },
					{ at: [0.29, -1.03, 0], radius: 0.085 },
					{ at: [-0.1, -0.9, 0], radius: 0.055 },
					{ at: [0.1, -0.9, 0], radius: 0.055 }
				],
				hardpoints: {
					guns: [...pair(0.1, 0.84, -0.05), ...pair(side, 0.38, -0.02)],
					turrets: [
						[0, 0.46, 0.11],
						[0, 0.06, 0.18],
						...pair(side, 0.2, 0.08),
						...pair(side, -0.28, 0.08)
					]
				}
			};
		}
	}
};
