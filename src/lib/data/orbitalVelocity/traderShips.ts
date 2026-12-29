import { capitalDrive } from './capitalParts';
import { barrel } from './hullForms';
import { prismHull } from './prismHull';
import { cargoHold, holdPaint } from './cargoHold';
import { hallamPaint, lightPods, powerBay, wheelhouse, manifold } from './hallam';
import { freighterBelly, tankerBow } from './hallamRefit';
import { CARGO, manifest, type Slot } from './loads';
import type { BlockPart, ModelPart } from '$lib/types/orbitalVelocity';
import {
	band,
	block,
	bridge,
	deckWindows,
	engineType,
	lathe,
	mast,
	MIRROR,
	pair,
	pipes,
	plate,
	ribs,
	retroDrive,
	ROUND,
	sideLights,
	windows,
	type ShipDesign
} from './shipParts';

export { CLIPPER } from './clipper';
export { BLOCKADE_RUNNER } from './fastTraders';
export { LINER } from './liner';
export { MINER } from './miner';

export const LIGHT_FREIGHTER: ShipDesign = {
	id: 'light-freighter',
	name: 'Light freighter',
	maker: 'meridian',
	tier: 3,
	description: 'A compact hauler with detachable cargo pods locked to a central keel.',
	model: {
		colors: hallamPaint,
		details: {
			engine: engineType('Drums'),
			rows: { label: 'Pod pairs', min: 3, max: 5, step: 1, start: 3 },
			layers: { label: 'Pod layers', min: 1, max: 2, step: 1, start: 1, usual: [1, 1, 1, 2] },
			...CARGO.details
		},
		capacity: CARGO.capacity,
		build: ({ engine, rows, layers, load, seed }) => {
			const pods = manifest({ load, seed }, rows * layers * 2, { own: 0.4 });
			// A square bow block that holds the crew, with a chin for the gun.
			const bow = prismHull([
				[0.995, 0.15, 0.08, -0.1, 0.35],
				[0.96, 0.23, 0.13, -0.14, 0.3],
				[0.9, 0.27, 0.16, -0.16, 0.25],
				[0.7, 0.28, 0.17, -0.17, 0.25],
				[0.6, 0.26, 0.15, -0.16, 0.25],
				[0.56, 0.16, 0.12, -0.12, 0.25]
			]);
			const keel = prismHull([
				[0.6, 0.11, 0.12, -0.12, 0.3],
				[-0.62, 0.11, 0.12, -0.12, 0.3]
			]);
			const stern = prismHull([
				[-0.58, 0.2, 0.15, -0.15, 0.3],
				[-0.62, 0.38, 0.2, -0.2, 0.22],
				[-0.9, 0.42, 0.22, -0.22, 0.22],
				[-0.94, 0.38, 0.2, -0.2, 0.25]
			]);
			const main = capitalDrive(engine, [
				[0.11, -0.95, 0, 0.075],
				[0.3, -0.95, 0, 0.095]
			]);
			return {
				parts: [
					...bow.body('hull'),
					bow.band('accent', [0.62, 0.66], 0.004),
					bow.band('plating', [0.57, 0.6], 0.006),
					bow.panel('plating', [0.6, 0.95], 4, [0.1, 0.9], 0.004),
					bow.panel('crates', [0.92, 0.96], 2, [0.1, 0.9], 0.004),
					...bow.windows(5, [0.64, 0.86], 2, [0.25, 0.7]),
					bow.panel('plating', [0.66, 0.74], 2, [0.2, 0.8], 0.006),
					...bow.ribs('trim', 4, [0.64, 0.86], 0, [0.05, 0.95], 0.008, 0.004),
					// A strip of bridge windows wrapped around the brow.
					...[7, 0, 1].map((face) => bow.panel('nozzles', [0.925, 0.962], face, [0, 1], 0.003)),
					...[7, 0, 1].flatMap((face) =>
						[0, 1, 2, 3].map((i) =>
							bow.panel('glass', [0.93, 0.957], face, [0.04 + i * 0.24, 0.22 + i * 0.24], 0.005, {
								gloss: 0.7
							})
						)
					),
					bow.panel('plating', [0.962, 0.975], 0, [0, 1], 0.009),
					...[-1, 1].map((side) =>
						block('windows', [side * 0.16, 0.985, 0.04], [0.03, 0.01, 0.02], {
							light: 'steady'
						})
					),
					...keel.body('plating'),
					...keel.ribs('trim', 12, [-0.56, 0.54], 0, [0, 1], 0.012, 0.006),
					...keel.ribs('trim', 12, [-0.56, 0.54], 4, [0, 1], 0.012, 0.006),
					...lightPods(rows, layers, pods, seed > 0),
					...stern.body('hull'),
					stern.band('accent', [-0.7, -0.67], 0.004),
					stern.band('trim', [-0.91, -0.89], 0.008),
					...stern.ribs('plating', 5, [-0.86, -0.72], 0, [0.15, 0.85], 0.012, 0.006),
					stern.panel('plating', [-0.88, -0.66], 2, [0.15, 0.85], 0.005),
					...stern.windows(3, [-0.84, -0.72], 2, [0.2, 0.5]),
					stern.panel('plating', [-0.88, -0.66], 4, [0.2, 0.8], 0.004),
					...powerBay(0.27, 0.215, 0.11),
					mast([0.16, -0.66, 0.2], 0.16, MIRROR),
					mast([0, -0.86, 0.22], 0.22),
					// The chin gun, one long barrel on the centerline under the bow.
					block('plating', [0, 0.9, -0.15], [0.09, 0.12, 0.05], { bevel: 0.006 }),
					...barrel([0, 0.86, -0.15], 0.17, 0.03),
					...main.nozzles,
					...sideLights(0.43, -0.74, 0, 0.43)
				],
				engines: main.engines,
				hardpoints: {
					guns: [[0, 1.03, -0.15]],
					turrets: [
						[0, 0.66, 0.18],
						[0, -0.76, 0.23]
					]
				}
			};
		}
	}
};

function pressureTank(
	{ kind, paint }: Slot,
	[x, y, z]: [number, number, number],
	size: number,
	long: number
): ModelPart[] {
	const r = size * 0.47;
	const ring = (
		color: ModelPart['color'],
		along: number,
		out: number,
		thick: number,
		more: Partial<BlockPart> = {}
	): ModelPart =>
		block(color, [x, y + along, z], [r * 2 * out, thick, r * 2 * out], {
			...ROUND,
			segments: 20,
			...more
		});
	const body = (color: ModelPart['color'], along: number, half: number, cap: number): ModelPart =>
		lathe(
			color,
			[x, z],
			[
				[-half, 0],
				[-half + cap * 0.1, r * 0.48],
				[-half + cap * 0.42, r * 0.82],
				[-half + cap, r],
				[half - cap, r],
				[half - cap * 0.42, r * 0.82],
				[half - cap * 0.1, r * 0.48],
				[half, 0]
			].map(([off, wide]): [number, number] => [y + along + off, wide])
		);
	const neck = block('plating', [x, y, z], [r * 0.7, long, r * 0.7], ROUND);
	if (kind === 'tank')
		return [
			neck,
			body(paint, 0, long / 2, r * 0.7),
			...[-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].map((share) =>
				ring('trim', share * long, 1.07, long * 0.022)
			),
			ring('windows', long * 0.05, 1.03, long * 0.012, { light: 'steady', closeUp: true })
		];
	const count = kind === 'pair' ? 2 : Math.max(1, Math.min(3, Math.round(long / (r * 2))));
	const half = long / count / 2;
	return [
		neck,
		...Array.from({ length: count }, (_, i): ModelPart[] => {
			const along = (i + 0.5 - count / 2) * half * 2;
			const color = i % 2 ? 'trim' : paint;
			const round = Math.min(half * 0.97, r);
			return [
				body(
					color,
					along,
					kind === 'pair' ? half * 0.95 : round,
					kind === 'pair' ? r * 0.5 : round * 0.86
				),
				ring('plating', along, 1.05, long * 0.03),
				ring('crates', along + long * 0.03, 1.04, long * 0.012),
				ring('plating', along - long * 0.03, 1.03, long * 0.01, { closeUp: true })
			];
		}).flat()
	];
}

export const TANKER: ShipDesign = {
	id: 'tanker',
	name: 'Tanker',
	maker: 'hallam',
	tier: 4,
	description:
		'Rings of pressure tanks around one long pipe. It runs on what it carries, so it hardly ever has to stop for fuel. Please don’t shoot near it.',
	model: {
		colors: hallamPaint,
		details: {
			engine: engineType('Bells'),
			rows: { label: 'Rings of tanks', min: 2, max: 7, step: 1, start: 5 },
			around: { label: 'Tanks in each ring', min: 4, max: 8, step: 1, start: 6 },
			...CARGO.details
		},
		capacity: CARGO.capacity,
		build: ({ engine, rows, around, load, seed }) => {
			const pitch = 1.14 / rows;
			const cargo = manifest({ load, seed }, rows * around, {
				own: 0.45,
				kinds: ['spheres', 'pair', 'tank']
			});
			const tanks = cargo.flatMap((slot, i): ModelPart[] => {
				const row = Math.floor(i / around);
				const angle = (((i % around) + 0.5) / around) * Math.PI * 2;
				const size = Math.min(0.24, 1.35 / around);
				const y = 0.48 - pitch * (row + 0.5);
				const at = (out: number): [number, number, number] => [
					Math.cos(angle) * out,
					y,
					Math.sin(angle) * out * 0.83
				];
				if (!slot.aboard)
					return [
						block('plating', at(0.13), [size * 0.5, pitch * 0.62, size * 0.5], {
							bevel: size * 0.1
						}),
						...[-0.24, 0.24].map((off) =>
							block(
								'trim',
								[at(0.16)[0], y + off * pitch, at(0.16)[2]],
								[size * 0.7, 0.02, size * 0.7],
								{
									bevel: size * 0.12
								}
							)
						)
					];
				if (slot.kind !== 'own') return pressureTank(slot, at(0.24), size, pitch - 0.05);
				const tank = block(
					seed ? slot.paint : row % 3 === 1 ? 'otherCrates' : 'hull',
					[Math.cos(angle) * 0.24, y, Math.sin(angle) * 0.2],
					[size, pitch - 0.07, size],
					{ ...ROUND, segments: 20 }
				);
				return [
					tank,
					block(
						'plating',
						[tank.at[0], tank.at[1] + pitch / 2 - 0.02, tank.at[2]],
						[size, 0.04, size],
						{
							...ROUND,
							front: [0.7, 0.7]
						}
					),
					band(tank, [0.08, 0.18], 'plating', 0.009, { closeUp: true }),
					band(tank, [0.72, 0.85], 'crates', 0.012),
					band(tank, [0.88, 0.93], 'plating', 0.009, { closeUp: true }),
					block(
						'trim',
						[tank.at[0], tank.at[1] - (pitch - 0.07) / 2 - 0.012, tank.at[2]],
						[size * 0.66, 0.028, size * 0.66],
						{ ...ROUND, front: [1.44, 1.44], closeUp: true }
					)
				];
			});
			// A faceted engine section that narrows off the last ring of tanks and flares to the drives.
			const stern = prismHull([
				[-0.655, 0.18, 0.15, -0.15, 0.4],
				[-0.69, 0.29, 0.2, -0.19, 0.32],
				[-0.81, 0.32, 0.21, -0.2, 0.3],
				[-0.875, 0.3, 0.18, -0.18, 0.34],
				[-0.9, 0.26, 0.15, -0.15, 0.4]
			]);
			const nozzles: [number, number, number, number][] = [
				[0, -0.93, 0, 0.1],
				[0.19, -0.925, 0, 0.072]
			];
			const main = capitalDrive(engine, nozzles);
			const aft: ModelPart[] = [
				...stern.body('hull'),
				stern.band('accent', [-0.75, -0.73], 0.004),
				stern.band('plating', [-0.69, -0.675], 0.006),
				stern.band('trim', [-0.89, -0.875], 0.006),
				...[2, 6].flatMap((face) => [
					stern.panel('plating', [-0.86, -0.7], face, [0.12, 0.88], 0.004),
					...stern.windows(6, [-0.85, -0.76], face, [0.55, 0.8])
				]),
				...stern.ribs('trim', 6, [-0.86, -0.7], 4, [0.15, 0.85], 0.008, 0.005),
				// The drive plate: a dark recess with each nozzle in a shroud and a lit ring.
				block('nozzles', [0, -0.9, 0], [0.48, 0.012, 0.26], { bevel: 0.02 }),
				...nozzles.flatMap(([x, , z, r]): ModelPart[] => [
					{
						ring: r * 0.62,
						tube: [r * 0.32, 0.05],
						at: [x, -0.905, z],
						color: 'plating',
						mirror: !!x
					},
					{
						ring: r * 0.62 + r * 0.16,
						tube: [r * 0.05, 0.052],
						at: [x, -0.905, z],
						color: 'trim',
						mirror: !!x
					},
					{
						ring: r * 0.5,
						tube: [r * 0.04, 0.006],
						at: [x, -0.928, z],
						color: 'windows',
						light: 'steady',
						mirror: !!x
					}
				]),
				// Radiator fins swept out from both flanks.
				...[0.08, -0.08].flatMap((z) => [
					plate(
						'plating',
						[
							[0.3, -0.7],
							[0.47, -0.75],
							[0.47, -0.85],
							[0.3, -0.87]
						],
						[z - 0.004, z + 0.004],
						{ ...MIRROR, surface: 'radiator' }
					),
					block('trim', [0.47, -0.8, z], [0.012, 0.11, 0.014], { ...MIRROR, bevel: 0.003 })
				])
			];
			const slowing = retroDrive([
				[0.09, 0.965, -0.045, 0.014],
				[0.158, 0.76, -0.06, 0.012, true]
			]);
			return {
				parts: [
					block('plating', [0, 0, 0], [0.14, 1.5, 0.14], ROUND),
					...tanks,
					block('plating', [0, 0.54, 0], [0.5, 0.06, 0.44], { ...ROUND, front: [0.7, 0.7] }),
					block('trim', [0, 0.62, 0], [0.18, 0.12, 0.18], ROUND),
					...tankerBow(),
					...manifold(rows),
					...aft,
					...bridge([0, -0.76, 0.2], [0.24, 0.16, 0.17]),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.47, -0.8, 0.09, 0.38)
				],
				engines: main.engines,
				retros: slowing.retros,
				hardpoints: {
					guns: pair(0.12, 0.84, -0.08),
					turrets: [[0, 0.655, 0.12], ...pair(0.24, -0.8, 0.212)]
				}
			};
		}
	}
};

export const HEAVY_FREIGHTER: ShipDesign = {
	id: 'heavy-freighter',
	name: 'Heavy freighter',
	maker: 'hallam',
	tier: 4,
	description:
		'A small planet’s groceries, sealed in cells under one long ribcage. Plan your turns early.',
	model: {
		colors: holdPaint,
		details: {
			engine: engineType('Drums'),
			layers: { label: 'Cargo layers', min: 2, max: 4, step: 1, start: 3 },
			...CARGO.details
		},
		capacity: CARGO.capacity,
		build: ({ engine, layers, load, seed }) => {
			const spine = block('plating', [0, 0, -0.113], [0.12, 1.6, 0.088], { bevel: 0.02 });
			const bow = block('hull', [0, 0.84, 0], [0.5, 0.26, 0.26], {
				front: [0.5, 0.55],
				drop: 0.03,
				bevel: 0.06
			});
			const stern = block('hull', [0, -0.8, 0.02], [0.8, 0.34, 0.34], {
				front: [0.9, 0.9],
				bevel: 0.07
			});
			const main = capitalDrive(engine, [
				[0, -0.95, 0.02, 0.05],
				[0.16, -0.95, 0.02, 0.07],
				[0.32, -0.95, 0.02, 0.05]
			]);
			const slowing = retroDrive([
				[0.1, 0.975, -0.03, 0.014],
				[0.235, 0.77, -0.03, 0.013, true]
			]);
			return {
				parts: [
					spine,
					...ribs(spine, 9, 'trim', 0.012),
					...pipes(2, 0.018, [-0.6, 0.7], -0.064, 0.022),
					bow,
					band(bow, [0.06, 0.16], 'accent', 0.012),
					band(bow, [0.88, 1.01], 'plating', 0.01),
					...deckWindows(bow, 9, 0.02, 0.03),
					...deckWindows(bow, 9, 0.012, -0.012),
					...cargoHold(load, layers, seed),
					...wheelhouse(0.343, 0.842, 0.112),
					...powerBay(0.256, 0.19, 0.148),
					...freighterBelly(),
					stern,
					band(stern, [0.28, 0.36], 'accent', 0.012),
					band(stern, [0.7, 0.74], 'trim', 0.008),
					...bridge([0, -0.75, 0.18], [0.34, 0.15, 0.22]),
					...windows(6, 0.39, [-0.92, -0.68], 0.05, 0.014),
					...main.nozzles,
					...slowing.nozzles,
					...sideLights(0.42, -0.72, 0.02, 0.5),
					...sideLights(0.25, 0.8, 0, 0.5)
				],
				engines: main.engines,
				retros: slowing.retros,
				bellyShade: true,
				hardpoints: {
					guns: pair(0.1, 0.9, 0.075),
					turrets: [[0, 0.8, 0.12], ...pair(0.3, -0.78, 0.19)]
				}
			};
		}
	}
};
