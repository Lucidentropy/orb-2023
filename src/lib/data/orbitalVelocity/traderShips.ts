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

const FINE = { closeUp: true };
const FINE_BOTH = { ...MIRROR, ...FINE };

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
					bow.band('accent', [0.62, 0.66], 0.005),
					bow.band('accent', [0.669, 0.675], 0.004, FINE),
					bow.band('plating', [0.565, 0.6], 0.007),
					bow.band('trim', [0.604, 0.612], 0.005, FINE),
					bow.band('plating', [0.767, 0.771], 0.002, FINE),
					bow.panel('plating', [0.6, 0.95], 4, [0.08, 0.92], 0.005),
					...bow.ribs('trim', 9, [0.64, 0.9], 4, [0.14, 0.86], 0.01, 0.009, FINE),
					...[0.17, 0.52].flatMap((row) => [
						bow.panel('trim', [0.682, 0.762], 2, [row - 0.03, row + 0.17], 0.004, MIRROR),
						bow.panel('trim', [0.776, 0.888], 2, [row - 0.03, row + 0.17], 0.004, MIRROR),
						...[0.696, 0.722, 0.748, 0.79, 0.816, 0.842, 0.868].flatMap((y, i) => [
							bow.panel('nozzles', [y - 0.01, y + 0.01], 2, [row, row + 0.14], 0.006, FINE_BOTH),
							bow.panel(
								i === 2 && row > 0.5 ? 'glass' : 'windows',
								[y - 0.0075, y + 0.0075],
								2,
								[row + 0.02, row + 0.12],
								0.0075,
								i === 2 && row > 0.5 ? { ...MIRROR, gloss: 1 } : { ...MIRROR, light: 'steady' }
							)
						])
					]),
					bow.panel('nozzles', [0.902, 0.952], 2, [0.18, 0.94], 0.003, MIRROR),
					bow.panel('crates', [0.907, 0.947], 2, [0.22, 0.9], 0.008, MIRROR),
					bow.panel('glass', [0.917, 0.937], 2, [0.3, 0.44], 0.0095, { ...MIRROR, gloss: 1 }),
					bow.panel('trim', [0.91, 0.914], 2, [0.52, 0.66], 0.012, FINE_BOTH),
					bow.panel('hull', [0.69, 0.885], 2, [0.77, 0.94], 0.006, MIRROR),
					bow.panel('nozzles', [0.7, 0.76], 2, [0.81, 0.9], 0.0075, FINE_BOTH),
					...bow.ribs('trim', 6, [0.706, 0.754], 2, [0.81, 0.9], 0.004, 0.01, FINE_BOTH),
					bow.panel('nozzles', [0.79, 0.87], 2, [0.84, 0.87], 0.0075, FINE_BOTH),
					...[0.71, 0.8].flatMap((y) => [
						bow.panel('hull', [y - 0.025, y + 0.05], 1, [0.12, 0.88], 0.005, MIRROR),
						bow.panel('trim', [y, y + 0.025], 1, [0.35, 0.65], 0.009, FINE_BOTH)
					]),
					...[0.12, 0.84].map((u) =>
						bow.panel('hull', [0.69, 0.9], 0, [u - 0.09, u + 0.09], 0.005)
					),
					...[0.12, 0.84].flatMap((u) => [
						bow.panel('nozzles', [0.83, 0.88], 0, [u - 0.05, u + 0.05], 0.0065, FINE),
						...bow.ribs('trim', 6, [0.836, 0.874], 0, [u - 0.05, u + 0.05], 0.004, 0.01, FINE),
						bow.panel('trim', [0.72, 0.78], 0, [u - 0.045, u + 0.045], 0.008, FINE),
						bow.panel('hull', [0.725, 0.775], 0, [u - 0.035, u + 0.035], 0.012, FINE)
					]),
					bow.panel('plating', [0.745, 0.9], 0, [0.28, 0.7], 0.004),
					bow.panel('hull', [0.8, 0.892], 0, [0.32, 0.66], 0.012),
					bow.panel('nozzles', [0.81, 0.882], 0, [0.35, 0.47], 0.0135, FINE),
					...bow.ribs('trim', 7, [0.816, 0.876], 0, [0.35, 0.47], 0.004, 0.017, FINE),
					bow.panel('trim', [0.815, 0.877], 0, [0.52, 0.63], 0.016, FINE),
					bow.panel('crates', [0.84, 0.852], 0, [0.52, 0.63], 0.018, FINE),
					...pipes(3, -0.1, [0.745, 0.8], 0.18, 0.012).map((part) => ({ ...part, ...FINE })),
					// A strip of bridge windows wrapped around the brow.
					...[7, 0, 1].map((face) => bow.panel('nozzles', [0.915, 0.963], face, [0, 1], 0.004)),
					...[7, 0, 1].flatMap((face) => {
						const count = face ? 3 : 8;
						return Array.from({ length: count }, (_, i) =>
							bow.panel(
								'glass',
								[0.92, 0.957],
								face,
								[(i + 0.08) / count, (i + 0.92) / count],
								0.007,
								{ gloss: 0.8 }
							)
						);
					}),
					...[7, 0, 1].flatMap((face) => [
						bow.panel('hull', [0.902, 0.916], face, [0, 1], 0.013),
						bow.panel('plating', [0.963, 0.975], face, [0, 1], 0.009)
					]),
					block('plating', [0, 0.992, 0.0], [0.26, 0.016, 0.1], { bevel: 0.006 }),
					...[-0.03, -0.01, 0.01, 0.03].map((z) =>
						block('trim', [0, 1.001, z], [0.13, 0.005, 0.007], FINE)
					),
					...[0.018, -0.018].map((z) =>
						block('windows', [0.1, 1.001, z], [0.036, 0.004, 0.022], {
							...MIRROR,
							light: 'steady'
						})
					),
					mast([0.21, 0.72, 0.16], 0.12, MIRROR),
					mast([0.19, 0.7, 0.16], 0.07, FINE_BOTH),
					...keel.body('plating'),
					...keel.ribs('trim', 24, [-0.56, 0.54], 0, [0, 1], 0.01, 0.007),
					...keel.ribs('trim', 12, [-0.56, 0.54], 4, [0, 1], 0.012, 0.006),
					...pipes(3, -0.02, [-0.56, 0.55], 0.128, 0.016),
					...lightPods(rows, layers, pods, seed > 0),
					...stern.body('hull'),
					stern.band('accent', [-0.7, -0.67], 0.005),
					stern.band('accent', [-0.664, -0.659], 0.004, FINE),
					stern.band('trim', [-0.915, -0.892], 0.01),
					stern.band('nozzles', [-0.886, -0.88], 0.003, FINE),
					stern.panel('trim', [-0.87, -0.712], 0, [0.34, 0.66], 0.006),
					stern.panel('nozzles', [-0.862, -0.72], 0, [0.36, 0.64], 0.008),
					...stern.ribs('plating', 13, [-0.856, -0.726], 0, [0.36, 0.64], 0.005, 0.02),
					stern.panel('nozzles', [-0.876, -0.712], 2, [0.06, 0.94], 0.003, MIRROR),
					stern.panel('hull', [-0.788, -0.716], 2, [0.08, 0.92], 0.008, MIRROR),
					stern.panel('hull', [-0.872, -0.796], 2, [0.42, 0.92], 0.008, MIRROR),
					stern.panel('trim', [-0.872, -0.796], 2, [0.08, 0.36], 0.006, MIRROR),
					...[-0.857, -0.834, -0.811].flatMap((y) => [
						stern.panel('nozzles', [y - 0.009, y + 0.009], 2, [0.12, 0.32], 0.0075, FINE_BOTH),
						stern.panel('windows', [y - 0.0065, y + 0.0065], 2, [0.15, 0.29], 0.009, {
							...MIRROR,
							light: 'steady'
						})
					]),
					stern.panel('nozzles', [-0.86, -0.808], 2, [0.52, 0.82], 0.0095, FINE_BOTH),
					...stern.ribs('trim', 7, [-0.854, -0.814], 2, [0.52, 0.82], 0.004, 0.013, FINE_BOTH),
					stern.panel('trim', [-0.77, -0.734], 2, [0.18, 0.5], 0.011, FINE_BOTH),
					stern.panel('nozzles', [-0.757, -0.747], 2, [0.3, 0.38], 0.013, FINE_BOTH),
					stern.panel('crates', [-0.77, -0.734], 2, [0.62, 0.66], 0.0095, FINE_BOTH),
					...[-0.86, -0.785].flatMap((y) => [
						stern.panel('hull', [y, y + 0.068], 1, [0.1, 0.9], 0.006, MIRROR),
						stern.panel('trim', [y + 0.02, y + 0.048], 1, [0.35, 0.65], 0.01, FINE_BOTH)
					]),
					stern.panel('plating', [-0.88, -0.66], 4, [0.2, 0.8], 0.004),
					...pipes(3, 0.165, [-0.87, -0.72], 0.224, 0.013),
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
