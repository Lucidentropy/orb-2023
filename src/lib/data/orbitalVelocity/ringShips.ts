import { capitalDrive, haulerDeck, freightRing } from './capitalParts';
import type { ModelPart, RingPart } from '$lib/types/orbitalVelocity';
import {
	band,
	block,
	bridge,
	deckWindows,
	engineType,
	mast,
	MIRROR,
	pair,
	pipes,
	retroDrive,
	ROUND,
	sideLights,
	vents,
	type ShipDesign
} from './shipParts';

/** A hoop around the ship's middle line. */
const hoop = (
	color: ModelPart['color'],
	y: number,
	ring: number,
	tube: RingPart['tube'],
	more: Partial<RingPart> = {}
): RingPart => ({ color, at: [0, y, 0], ring, tube, ...more });

export { PATHFINDER } from './pathfinder';

export const BULK_HAULER: ShipDesign = {
	id: 'bulk-hauler',
	name: 'Bulk hauler',
	maker: 'tessaly',
	tier: 5,
	description:
		'A row of pressurized rings, each big enough to get lost in. The crew lives in the small end.',
	model: {
		colors: {
			hull: [0.46, 0.46, 0.44],
			crates: [0.075, 0.077, 0.084],
			otherCrates: [0.36, 0.36, 0.345]
		},
		finish: 1,
		details: {
			engine: engineType('Drums'),
			rings: { label: 'Cargo rings', min: 2, max: 7, step: 1, start: 5 },
			size: { label: 'Ring size', min: 0.75, max: 1.15, step: 0.05, start: 1 }
		},
		build: ({ engine, rings, size }) => {
			const pitch = 1.14 / Math.max(4, rings);
			const r = 0.27 * size;
			const thick = 0.2 * size;
			const edge = r + thick / 2;
			const ys = Array.from({ length: rings }, (_, i) => 0.54 - pitch * (i + 0.5));
			const back = ys[rings - 1] - pitch / 2;
			const cab = block('hull', [0, 0.84, 0.01], [0.2, 0.3, 0.14], {
				front: [0.5, 0.45],
				drop: 0.03,
				bevel: 0.035
			});
			const stern = block('hull', [0, -0.8, 0], [0.5, 0.24, 0.42], {
				front: [0.8, 0.8],
				bevel: 0.12
			});
			const main = capitalDrive(engine, [
				[0, -0.92, 0.02, 0.085],
				[0.2, -0.91, 0, 0.06]
			]);
			const slowing = retroDrive([
				[0.06, 1, -0.01, 0.013],
				[0.085, 0.74, -0.015, 0.012, true]
			]);
			return {
				parts: [
					block('plating', [0, -0.06, 0], [0.22, 1.36, 0.22], ROUND),
					...ys.flatMap((y, row): ModelPart[] => [
						...freightRing(y, edge, pitch),
						hoop('crates', y, r, [thick, pitch * 0.94], { round: true }),
						// Armor over the outside, in pieces with gaps between them.
						...Array.from({ length: 8 }, (_, i) =>
							hoop(
								row % 2 === 0 && i % 4 === 1 ? 'faction' : 'otherCrates',
								y,
								edge - 0.004,
								[0.03, pitch * 0.46],
								{ arc: [(i + 0.12) / 8, (i + 0.88) / 8] }
							)
						),
						...Array.from({ length: 8 }, (_, i) =>
							hoop(
								'plating',
								y + pitch * 0.33 * (i % 2 ? 1 : -1),
								edge - 0.032,
								[0.03, pitch * 0.14],
								{ arc: [(i + 0.2) / 8, (i + 0.8) / 8] }
							)
						)
					]),
					...ys.slice(1).map((y) => hoop('trim', y + pitch / 2, r + 0.02, [0.05, 0.018])),
					// Rails that hold the rings together.
					...[0.125, 0.375].map((turn): ModelPart => {
						const angle = turn * Math.PI * 2;
						const at = edge + 0.012;
						return block(
							'trim',
							[Math.cos(angle) * at, (0.54 + back) / 2, Math.sin(angle) * at],
							[0.022, 0.54 - back, 0.022]
						);
					}),
					block('plating', [0, 0.56, 0], [0.4 * size, 0.06, 0.4 * size], {
						...ROUND,
						front: [0.6, 0.6]
					}),
					block('trim', [0, 0.65, 0], [0.1, 0.16, 0.09], { bevel: 0.02 }),
					...pipes(2, 0.02, [0.58, 0.72], 0.05, 0.018),
					cab,
					band(cab, [0.04, 0.14], 'accent', 0.01),
					band(cab, [0.5, 0.56], 'faction', 0.006),
					...deckWindows(cab, 9, 0.012, 0.012, 0.006),
					...deckWindows(cab, 9, 0.008, -0.014, 0.006),
					block('plating', [0, 0.86, 0.072], [0.1, 0.16, 0.03], { front: [0.7, 0.5], drop: 0.02 }),

					mast([0.03, 0.8, 0.08], 0.06, MIRROR),
					stern,
					band(stern, [0.3, 0.4], 'accent', 0.012),
					block('plating', [0.29, -0.8, 0], [0.12, 0.2, 0.2], {
						front: [0.8, 0.8],
						bevel: 0.03,
						mirror: true
					}),
					...bridge([0, -0.76, 0.2], [0.16, 0.12, 0.1]),
					...vents(4, [0.13, 0.08], [-0.88, -0.76], 0.205),

					...haulerDeck(),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(edge + 0.02, 0.4, 0, 0.5),
					...sideLights(0.36, -0.8, 0, 0.5)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.1, 0.8, 0),
					turrets: [
						[0, 0.67, 0.06],
						[0, ys[0], edge + 0.014],
						[0, ys[rings - 1], edge + 0.014],
						...pair(0.2, -0.82, 0.11)
					]
				}
			};
		}
	}
};
