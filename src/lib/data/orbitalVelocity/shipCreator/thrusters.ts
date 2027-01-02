import type { ModelPart, ShipEngine } from '$lib/types/orbitalVelocity';
import { capitalDrive } from '../capitalParts';
import { hose } from '../hullForms';
import { block, drive, engineType, lathe } from '../shipParts';
import { sheet, type Point } from '../solidParts';
import { CHOICES, type ShipPlan } from './settings';

export type DriveSocket = Parameters<typeof drive>[1][number];

/** Y runs forward. The housing starts on the socket and the exhaust points aft. */
export function thrusters(plan: ShipPlan, sockets: DriveSocket[]) {
	const kind = plan.nozzle;
	const parts = sockets.flatMap((socket) => housing(plan, socket));
	if (kind === 'iris' || kind === 'blade' || kind === 'gimbal') {
		const shaped = sockets.map((socket) => nozzle(kind, socket));
		return {
			nozzles: [...parts, ...shaped.flatMap(({ parts }) => parts)],
			engines: shaped.flatMap(({ engines }) => engines)
		};
	}
	const fit = Number(plan.version) >= 6 ? capitalDrive : drive;
	const fitted = fit(engineType(CHOICES.nozzle[kind]).start, sockets);
	return { nozzles: [...parts, ...fitted.nozzles], engines: fitted.engines };
}

function housing(plan: ShipPlan, [x, y, z, r]: DriveSocket): ModelPart[] {
	const mirror = { mirror: x !== 0 };
	const at = (a: number, b: number, c: number): Point => [x + a * r, y + b * r, z + c * r];
	const dimensions = (a: number, b: number, c: number): Point => [a * r, b * r, c * r];
	const collar = (atY: number, size: number, width: number) =>
		block('trim', at(0, atY, 0), dimensions(size, width, size), {
			...mirror,
			round: true,
			segments: 28
		});
	switch (plan.engine) {
		case 'exposed': {
			const parts: ModelPart[] = [
				block('plating', at(0, 0.25, 0), dimensions(2.46, 0.66, 2.02), {
					...mirror,
					bevel: r * 0.26
				}),
				collar(-0.38, 2.42, 0.18)
			];
			for (const side of [-1, 1]) {
				parts.push(
					block('trim', at(side * 0.72, 0.03, 0.96), dimensions(0.44, 0.76, 0.23), {
						...mirror,
						bevel: r * 0.11
					}),
					hose(
						'plating',
						[
							at(side * 0.89, 0.63, 0.64),
							at(side * 0.98, 0.05, 1.04),
							at(side * 0.89, -0.47, 1.01),
							at(side * 0.68, -0.8, 0.77)
						],
						r * 0.11,
						{ ...mirror, closeUp: true }
					)
				);
			}
			return parts;
		}
		case 'shrouded':
			return [
				block('hull', at(0, 0.14, 0), dimensions(2.76, 1.61, 2.19), {
					...mirror,
					front: [0.86, 0.85],
					bevel: r * 0.35,
					hollow: 0.81
				}),
				block('plating', at(0, 0.35, 1.05), dimensions(1.62, 0.96, 0.3), {
					...mirror,
					bevel: r * 0.14,
					surface: 'radiator'
				}),
				collar(-0.61, 2.31, 0.14)
			];
		case 'actuated':
			return [
				block('plating', at(0, 0.13, 0), dimensions(2.44, 0.91, 2.34), {
					...mirror,
					round: true,
					segments: 24,
					front: [0.86, 0.86]
				}),
				collar(-0.26, 2.62, 0.23),
				...[-1, 1].flatMap((side) => [
					block('hull', at(side * 1.06, -0.13, 0), dimensions(0.4, 0.87, 0.6), {
						...mirror,
						bevel: r * 0.14
					}),
					block('nozzles', at(side * 1.17, -0.49, 0.02), dimensions(0.23, 0.36, 0.33), {
						...mirror,
						bevel: r * 0.085
					})
				])
			];
		default:
			return [
				block('hull', at(0, 0.42, 0), dimensions(2.64, 1.18, 2.18), {
					...mirror,
					bevel: r * 0.31,
					front: [0.81, 0.83]
				}),
				collar(-0.19, 2.31, 0.19),
				block('plating', at(0, 0.25, 1.03), dimensions(1.57, 0.78, 0.29), {
					...mirror,
					bevel: r * 0.14
				})
			];
	}
}

function nozzle(kind: 'iris' | 'blade' | 'gimbal', [x, y, z, r]: DriveSocket) {
	const mirror = { mirror: x !== 0 };
	const point = (a: number, b: number, c: number): Point => [x + a * r, y + b * r, z + c * r];
	const size = (a: number, b: number, c: number): Point => [a * r, b * r, c * r];
	const parts: ModelPart[] = [];
	const engines: ShipEngine[] = [];
	const exhaust = (dx: number, depth: number, radius: number) => {
		const at = point(dx, depth, 0);
		engines.push({ at, radius: r * radius });
		if (x !== 0) engines.push({ at: [-at[0], at[1], at[2]], radius: r * radius });
	};
	const ring = (offset: number, diameter: number, color: 'trim' | 'plating' = 'trim') =>
		block(color, point(0, offset, 0), size(diameter, 0.15, diameter), {
			...mirror,
			round: true,
			segments: 32,
			hollow: 0.82
		});
	if (kind === 'iris') {
		parts.push(
			lathe(
				'plating',
				[x, z],
				[
					[y - r * 1.82, r * 1.08],
					[y - r * 0.87, r * 0.79],
					[y - r * 0.44, r * 1.03]
				],
				{ ...mirror, surface: 'bell' }
			),
			block('nozzles', point(0, -1.66, 0), size(1.93, 0.24, 1.93), {
				...mirror,
				round: true,
				segments: 32
			}),
			ring(-1.82, 2.33),
			ring(-0.54, 2.13, 'plating')
		);
		const rim = (angle: number, depth: number, reach: number) =>
			point(Math.cos(angle) * reach, depth, Math.sin(angle) * reach);
		for (let i = 0; i < 12; i++) {
			const a = (Math.PI * i) / 6;
			parts.push(
				sheet(
					i % 3 ? 'trim' : 'plating',
					[
						rim(a, -1.74, 1.11),
						rim(a + 0.38, -1.74, 1.11),
						rim(a + 0.31, -0.7, 0.91),
						rim(a + 0.06, -0.7, 0.91)
					],
					r * 0.055,
					{ ...mirror, closeUp: true }
				)
			);
		}
		exhaust(0, -1.79, 0.81);
	} else if (kind === 'blade') {
		parts.push(
			block('plating', point(0, -0.49, 0), size(3.14, 1.02, 1.35), { ...mirror, bevel: r * 0.29 }),
			block('trim', point(0, -1.17, 0), size(3.13, 0.64, 1.28), {
				...mirror,
				bevel: r * 0.21,
				hollow: 0.83
			}),
			block('nozzles', point(0, -1.28, 0), size(2.69, 0.14, 0.99), { ...mirror, bevel: r * 0.15 })
		);
		for (const offset of [-0.96, -0.48, 0, 0.48, 0.96]) {
			parts.push(
				block('plating', point(offset, -1.38, 0), size(0.075, 0.21, 0.84), {
					...mirror,
					bevel: r * 0.024,
					closeUp: true
				})
			);
		}
		exhaust(-0.78, -1.43, 0.36);
		exhaust(0.78, -1.43, 0.36);
	} else {
		parts.push(
			block('plating', point(0, -0.42, 0), size(2.9, 0.61, 1.57), { ...mirror, bevel: r * 0.27 })
		);
		for (const offset of [-0.68, 0.68]) {
			parts.push(
				block('nozzles', point(offset, -1.13, 0), size(1.31, 1.33, 1.29), {
					...mirror,
					round: true,
					segments: 24,
					front: [0.71, 0.71],
					hollow: 0.79
				}),
				block('trim', point(offset, -1.57, 0), size(1.32, 0.16, 1.32), {
					...mirror,
					round: true,
					segments: 24,
					hollow: 0.82
				}),
				block('trim', point(offset, -0.66, 0.57), size(0.39, 0.46, 0.33), {
					...mirror,
					bevel: r * 0.11
				})
			);
			exhaust(offset, -1.58, 0.44);
		}
	}
	return { parts, engines };
}
