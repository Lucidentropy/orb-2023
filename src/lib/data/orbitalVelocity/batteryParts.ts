import type { ModelPart } from '$lib/types/orbitalVelocity';
import { block, MIRROR, plate } from './shipParts';

type Span = [number, number];

/** The outline of the gun house from above, grown a little for the skirt under it. */
export const batteryOutline = (grow: number): Span[] => [
	[-0.33 - grow, -0.45 - grow],
	[0.33 + grow, -0.45 - grow],
	[0.46 + grow, -0.16],
	[0.37 + grow, 0.36 + grow],
	[-0.37 - grow, 0.36 + grow],
	[-0.46 - grow, -0.16]
];

const barrel = (
	color: ModelPart['color'],
	[back, front]: Span,
	wide: number,
	hollow?: number
): ModelPart =>
	block(color, [0.18, (back + front) / 2, 0.16], [wide, front - back, wide], {
		...MIRROR,
		round: true,
		hollow,
		open: 'front'
	});

/** A twin naval turret, pointing along y and turning around 0, with its foot at the bottom. */
export const BATTERY_PARTS: { base: ModelPart[]; barrels: ModelPart[] } = {
	base: [
		plate('nozzles', batteryOutline(0.03), [-0.02, 0.03]),
		plate('hull', batteryOutline(0), [0.02, 0.29], { top: 0.84 }),
		plate(
			'plating',
			batteryOutline(0).map(([x, y]): Span => [x * 0.62, y * 0.62 - 0.02]),
			[0.28, 0.33],
			{ top: 0.9 }
		),
		// The rangefinder across the back, with a lens at each end.
		block('plating', [0, -0.27, 0.23], [1.06, 0.12, 0.12], { bevel: 0.025 }),
		block('windows', [0.51, -0.205, 0.23], [0.06, 0.02, 0.05], { ...MIRROR, light: 'steady' }),
		block('faction', [0, -0.02, 0.33], [0.06, 0.36, 0.02]),
		block('nozzles', [0.16, -0.12, 0.34], [0.1, 0.1, 0.035], MIRROR),
		block('nozzles', [0.18, 0.33, 0.16], [0.23, 0.16, 0.23], { ...MIRROR, bevel: 0.04 })
	],
	barrels: [
		barrel('plating', [0.34, 0.74], 0.18),
		barrel('nozzles', [0.68, 1.21], 0.125),
		barrel('plating', [1.17, 1.28], 0.17, 0.6)
	]
};
