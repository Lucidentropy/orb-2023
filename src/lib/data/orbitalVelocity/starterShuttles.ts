import type { ModelPart } from '$lib/types/orbitalVelocity';
import { LIVERY } from './catalogKit';
import { hose, LIT } from './hullForms';
import { prismHull } from './prismHull';
import { block, engineType, MIRROR, plate, type ShipDesign } from './shipParts';
import {
	add,
	beam,
	between,
	fine,
	fineBoth,
	sheet,
	solid,
	type More,
	type Paint,
	type Point
} from './solidParts';
import { yard } from './sund';

type Parts = ModelPart[];
type Hull = ReturnType<typeof prismHull>;
type Span = [number, number];

function cockpit(parts: Parts, x: number, sill: Point[], brow: Point[]) {
	const shell = (color: Paint, a: number, b: number, thickness: number) =>
		sheet(color, [sill[a], sill[b], brow[b], brow[a]], thickness);

	for (let i = 0; i < sill.length; i++) {
		const next = (i + 1) % sill.length;
		const rear = i === sill.length - 1;
		if (rear) parts.push(shell('plating', i, next, 0.021));
		else
			parts.push({
				color: 'glass',
				skin: [
					[sill[i], sill[next]],
					[brow[i], brow[next]]
				],
				clear: true
			});
		parts.push(
			beam('nozzles', sill[i], brow[i], 0.011),
			beam('trim', brow[i], brow[next], 0.011),
			beam('nozzles', sill[i], sill[next], 0.01)
		);
	}
	parts.push(
		sheet('hull', brow, 0.027),
		solid(
			'hull',
			sill.map((point) => add(point, [0, 0, -0.082])),
			sill.map((point) => add(point, [0, 0, -0.011]))
		),
		sheet('plating', sill, 0.026),
		beam('nozzles', between(sill[2], sill[3], 0.5), between(brow[2], brow[3], 0.5), 0.0085)
	);

	const back = sill[0][1];
	const low = sill[0][2];
	const seatY = back + 0.14;
	const panelY = (brow[2][1] + sill[2][1]) / 2 - 0.067;
	const seatSpacing = (brow[5][0] - x) * 0.53;
	for (const side of [-1, 1]) {
		const seatX = x + side * seatSpacing;
		const stickX = seatX + side * 0.057;
		const head: Point = [seatX, seatY - 0.059, low + 0.141];
		const shoulder: Point = [seatX, seatY - 0.053, low + 0.105];
		const hip: Point = [seatX, seatY - 0.042, low + 0.043];
		parts.push(
			block('plating', [seatX, seatY, low + 0.02], [0.075, 0.107, 0.033], {
				...fine,
				bevel: 0.006
			}),
			block('otherCrates', [seatX, seatY, low + 0.044], [0.113, 0.116, 0.031], {
				...fine,
				bevel: 0.01
			}),
			sheet(
				'plating',
				[
					add(hip, [-0.05, 0, 0]),
					add(hip, [0.05, 0, 0]),
					add(shoulder, [0.055, 0, 0]),
					add(shoulder, [-0.055, 0, 0])
				],
				0.02,
				fine
			),
			sheet(
				'otherCrates',
				[
					add(hip, [-0.043, 0.013, 0]),
					add(hip, [0.043, 0.013, 0]),
					add(shoulder, [0.048, 0.013, 0]),
					add(shoulder, [-0.048, 0.013, 0])
				],
				0.015,
				fine
			),
			beam('trim', shoulder, head, 0.014, 0.01, fine),
			block('otherCrates', head, [0.071, 0.034, 0.034], { ...fine, bevel: 0.008 }),
			block('plating', [stickX, seatY + 0.028, low + 0.061], [0.031, 0.102, 0.034], {
				...fine,
				bevel: 0.005
			}),
			beam(
				'trim',
				[stickX, seatY + 0.065, low + 0.074],
				[stickX, seatY + 0.053, low + 0.107],
				0.009,
				0.008,
				fine
			),
			beam(
				'nozzles',
				[stickX, seatY + 0.053, low + 0.101],
				[stickX, seatY + 0.049, low + 0.125],
				0.012,
				0.012,
				fine
			),
			block('crates', [stickX, seatY + 0.05, low + 0.128], [0.014, 0.012, 0.005], fine),
			block('nozzles', [seatX, panelY, low + 0.024], [0.147, 0.098, 0.044], {
				...fine,
				bevel: 0.007
			})
		);
		const display = (w: number, offset: Point): Point[] =>
			(
				[
					[seatX - w, panelY - 0.044, low + 0.027],
					[seatX + w, panelY - 0.044, low + 0.027],
					[seatX + w, panelY - 0.004, low + 0.058],
					[seatX - w, panelY - 0.004, low + 0.058]
				] as Point[]
			).map((point) => add(point, offset));
		parts.push(
			sheet('plating', display(0.067, [0, 0, 0]), 0.009, fine),
			sheet('windows', display(0.046, [0, -0.004, 0.007]), 0.003, { ...fine, ...LIT })
		);
	}
	parts.push(
		block('plating', [x, seatY + 0.079, low + 0.038], [0.058, 0.111, 0.053], {
			...fine,
			bevel: 0.007
		})
	);
	for (const dx of [-0.016, 0.016]) {
		const throttleY = seatY + (dx < 0 ? 0.1 : 0.088);
		parts.push(
			block('nozzles', [x + dx, seatY + 0.084, low + 0.066], [0.012, 0.058, 0.004], fine),
			beam(
				'trim',
				[x + dx, throttleY - 0.01, low + 0.067],
				[x + dx, throttleY, low + 0.092],
				0.005,
				0.006,
				fine
			),
			block('crates', [x + dx, throttleY, low + 0.095], [0.021, 0.017, 0.013], {
				...fine,
				bevel: 0.004
			})
		);
	}
}

function cabOutline(
	x: number,
	rear: number,
	shoulder: number,
	nose: number,
	w: number,
	z: number
): Point[] {
	return [
		[x - w, rear, z],
		[x - w, shoulder, z],
		[x - w * 0.72, nose, z],
		[x + w * 0.72, nose, z],
		[x + w, shoulder, z],
		[x + w, rear, z]
	];
}

function radiator(
	parts: Parts,
	hull: Hull,
	span: Span,
	face: number,
	across: Span,
	count: number,
	more: More = {}
) {
	const [a, b] = span;
	parts.push(
		hull.panel('plating', [a - 0.018, b + 0.018], face, across, 0.013, more),
		hull.panel('nozzles', [a - 0.008, b + 0.008], face, across, 0.015, more),
		...hull.ribs('trim', count, span, face, across, (b - a) / (count * 2.4), 0.024, {
			...fine,
			...more
		})
	);
}

function accessHatch(
	parts: Parts,
	hull: Hull,
	face: number,
	y: number,
	width: number,
	color: Paint,
	more: More = {}
) {
	const span: Span = [y - width / 2, y + width / 2];
	const panel = (paint: Paint, range: Span, height: Span, lift: number) =>
		hull.panel(paint, range, face, height, lift, more);
	parts.push(
		panel('plating', span, [0.02, 0.99], 0.008),
		panel(color, [span[0] + 0.011, span[1] - 0.011], [0.055, 0.95], 0.012),
		panel('nozzles', [y + width * 0.27, y + width * 0.4], [0.45, 0.57], 0.016),
		panel('trim', [y + width * 0.28, y + width * 0.39], [0.48, 0.53], 0.025),
		panel('crates', [y - width * 0.35, y - width * 0.18], [0.24, 0.32], 0.016)
	);
	for (const end of [span[0] + 0.02, span[1] - 0.02]) {
		for (const height of [0.13, 0.81]) {
			const range: Span = [end - 0.01, end + 0.01];
			parts.push(
				hull.panel('trim', range, face, [height, height + 0.045], 0.02, { ...fine, ...more })
			);
		}
	}
}

function runningGear(
	parts: Parts,
	x: number,
	fore: number,
	aft: number,
	bed: number,
	skid: number
) {
	parts.push(
		block('plating', [x, (fore + aft) / 2, skid], [0.084, fore - aft + 0.24, 0.034], {
			...MIRROR,
			bevel: 0.012
		}),
		block('trim', [x, (fore + aft) / 2, skid - 0.021], [0.063, fore - aft + 0.18, 0.012], {
			...fineBoth,
			bevel: 0.005
		})
	);
	for (const y of [fore, aft]) {
		parts.push(
			block('nozzles', [x, y, bed], [0.116, 0.15, 0.041], { ...MIRROR, bevel: 0.011 }),
			beam('plating', [x - 0.022, y + 0.06, bed], [x, y, skid], 0.024, 0.018, MIRROR),
			beam('trim', [x + 0.014, y - 0.062, bed], [x, y, skid + 0.006], 0.014, 0.012, MIRROR)
		);
	}
}

function cargoDoors(parts: Parts, y: number, x: number, z: number, w: number, h: number) {
	const face = (
		color: Paint,
		dx: number,
		dz: number,
		width: number,
		height: number,
		lift: number
	) =>
		block(color, [x + dx, y - lift, z + dz], [width, lift * 2 + 0.004, height], { bevel: 0.003 });
	parts.push(face('plating', 0, 0, w, h, 0.005));
	for (const door of [-1, 1]) {
		const dx = door * w * 0.24;
		parts.push(
			face('hull', dx, 0, w * 0.445, h * 0.9, 0.008),
			face('crates', dx, -h * 0.31, w * 0.438, h * 0.14, 0.01),
			face('nozzles', door * w * 0.085, 0, w * 0.07, h * 0.54, 0.013),
			face('trim', door * w * 0.085, -0.029, w * 0.15, 0.014, 0.019)
		);
		for (const dz of [-h * 0.28, h * 0.31])
			parts.push(face('trim', door * w * 0.44, dz, 0.028, 0.032, 0.018));
	}
	parts.push(
		block('plating', [x, y - 0.053, z - h * 0.55], [w * 1.08, 0.108, 0.027], { bevel: 0.009 })
	);
	for (let i = 0; i < 7; i++)
		parts.push(
			block(
				i % 2 ? 'crates' : 'trim',
				[x + w * (i - 3) * 0.13, y - 0.062, z - h * 0.55 + 0.015],
				[w * 0.09, 0.054, 0.003],
				fine
			)
		);
}

export const TIDE_HOP: ShipDesign = {
	id: 'tide-hop',
	name: 'Tide Hop',
	maker: 'sund',
	tier: 1,
	description:
		'A harbor launch with twin sponsons and a raised wheelhouse. Sund gives up a little hold space for two more folding seats.',
	model: {
		colors: { ...LIVERY.sund, glass: [0.035, 0.14, 0.21] },
		details: { engine: engineType('Drums') },
		build: ({ engine }) => {
			const { parts, box, link, finish } = yard();
			const nacelle = prismHull(
				[
					[0.97, 0.06, -0.035, -0.125, 0.6],
					[0.855, 0.13, 0.045, -0.217, 0.6],
					[0.64, 0.149, 0.07, -0.237, 0.45],
					[-0.66, 0.149, 0.07, -0.237, 0.45],
					[-0.86, 0.104, 0.026, -0.195, 0.45]
				],
				0.478
			);
			const body = prismHull([
				[0.8, 0.22, -0.03, -0.18, 0.45],
				[0.58, 0.304, 0.043, -0.23, 0.35],
				[-0.67, 0.304, 0.043, -0.23, 0.35],
				[-0.78, 0.275, 0.002, -0.196, 0.4]
			]);
			const cabin = prismHull([
				[0.12, 0.267, 0.249, 0.002, 0.28],
				[-0.53, 0.267, 0.249, 0.002, 0.28],
				[-0.762, 0.237, 0.221, -0.04, 0.43]
			]);
			parts.push(
				...body.body('plating'),
				...cabin.body('hull'),
				...nacelle.body('hull'),
				nacelle.band('crates', [0.67, 0.779], 0.007),
				nacelle.band('accent', [-0.823, -0.749], 0.006),
				nacelle.panel('plating', [-0.65, 0.65], 2, [0.58, 0.82], 0.019),
				nacelle.panel('trim', [-0.64, 0.64], 2, [0.67, 0.73], 0.024),
				...nacelle.ribs('trim', 11, [-0.58, 0.56], 5, [0.1, 0.94], 0.029, 0.013, fineBoth)
			);
			cockpit(
				parts,
				0,
				cabOutline(0, 0.133, 0.574, 0.67, 0.249, 0.045),
				cabOutline(0, 0.127, 0.441, 0.519, 0.209, 0.264)
			);
			for (const y of [-0.54, -0.16, 0.3]) {
				box('plating', 0.33, y, -0.106, 0.27, 0.111, 0.094, 0.012);
				link([0.252, y, -0.145], [0.463, y - 0.13, -0.19], 0.018, 'trim');
			}
			for (const face of [2, 6]) {
				parts.push(...cabin.windows(3, [-0.45, 0.03], face, [0.19, 0.62]));
				parts.push(
					cabin.panel('trim', [-0.484, 0.071], face, [0.105, 0.155], 0.011),
					cabin.panel('plating', [-0.484, 0.071], face, [0.615, 0.66], 0.009)
				);
				radiator(parts, body, [-0.54, -0.19], face, [0.17, 0.86], 12);
				accessHatch(parts, body, face, 0.18, 0.39, 'hull');
				parts.push(
					...cabin.ribs('trim', 8, [-0.489, 0.035], face, [0.7, 0.89], 0.011, 0.013, fine)
				);
			}
			parts.push(cabin.panel('crates', [-0.48, -0.09], 0, [0.37, 0.64], 0.004));
			for (const face of [1, 7]) radiator(parts, cabin, [-0.47, -0.24], face, [0.18, 0.82], 8);
			radiator(parts, nacelle, [-0.48, 0.44], 0, [0.21, 0.83], 24);
			for (const y of [-0.59, -0.18, 0.48]) {
				parts.push(nacelle.panel('plating', [y - 0.036, y + 0.036], 0, [0.1, 0.91], 0.013));
				box('trim', 0.48, y, 0.09, 0.089, 0.025, 0.025, 0.004);
			}
			for (const [a, b] of [
				[-0.642, -0.396],
				[0.313, 0.604]
			] as Span[]) {
				parts.push(
					nacelle.panel('plating', [a, b], 2, [0.12, 0.49], 0.008),
					nacelle.panel('hull', [a + 0.011, b - 0.011], 2, [0.16, 0.44], 0.011),
					nacelle.panel('crates', [a + 0.036, a + 0.076], 2, [0.225, 0.39], 0.013),
					...nacelle.ribs('trim', 5, [b - 0.103, b - 0.028], 2, [0.2, 0.39], 0.007, 0.016, fineBoth)
				);
			}
			parts.push(
				cabin.panel('plating', [-0.192, 0.065], 0, [0.25, 0.75], 0.005),
				cabin.panel('hull', [-0.181, 0.053], 0, [0.277, 0.723], 0.009),
				cabin.panel('trim', [0.016, 0.041], 0, [0.44, 0.56], 0.016),
				...cabin.ribs('trim', 3, [-0.164, -0.112], 0, [0.34, 0.66], 0.008, 0.015, fine)
			);
			for (const x of [0.409, 0.541]) {
				box('plating', x, 0.635, 0.077, 0.046, 0.074, 0.03, 0.006);
				link([x, 0.611, 0.086], [x, 0.657, 0.086], 0.013, 'crates');
			}
			box('plating', 0, 0.785, -0.067, 0.37, 0.071, 0.057, 0.009);
			parts.push(
				block('windows', [0.137, 0.824, -0.061], [0.08, 0.009, 0.022], { ...MIRROR, ...LIT }),
				block('nozzles', [0.105, -0.38, 0.251], [0.155, 0.31, 0.019], { ...MIRROR, bevel: 0.008 }),
				block('crates', [0.105, -0.379, 0.269], [0.133, 0.273, 0.035], { ...MIRROR, bevel: 0.012 })
			);
			for (const y of [-0.468, -0.291]) {
				box('plating', 0.105, y, 0.279, 0.145, 0.032, 0.019, 0.005);
				box('trim', 0.105, y, 0.291, 0.067, 0.034, 0.01, 0.003, true);
			}
			for (const [x, a, b, z] of [
				[0.188, -0.53, -0.206, 0.248],
				[0.454, 0.52, 0.684, 0.068]
			]) {
				for (const y of [a, b]) {
					box('plating', x, y, z + 0.003, 0.042, 0.029, 0.013, 0.005);
					link([x, y, z], [x, y, z + 0.039], 0.009, 'trim');
				}
				link([x, a, z + 0.039], [x, b, z + 0.039], 0.009, 'trim');
			}
			link([0.199, -0.46, 0.225], [0.203, -0.495, 0.32], 0.009, 'plating');
			box('crates', 0.203, -0.494, 0.315, 0.024, 0.027, 0.024, 0.006);
			for (const z of [-0.105, -0.168])
				parts.push(
					hose(
						'trim',
						[
							[0.282, -0.31, z],
							[0.318, -0.36, z],
							[0.382, -0.38, z - 0.036],
							[0.47, -0.41, z - 0.036]
						],
						0.009
					)
				);
			cargoDoors(parts, -0.782, 0, 0.013, 0.432, 0.378);
			for (const z of [-0.117, 0.128, 0.178])
				parts.push(
					block('windows', [0.249, -0.79, z], [0.025, 0.018, 0.016], { ...MIRROR, ...LIT })
				);
			runningGear(parts, 0.466, 0.49, -0.52, -0.226, -0.294);
			return {
				...finish(
					engine,
					[[0.478, -0.86, -0.088, 0.093]],
					[[0.546, 0.835, -0.081, 0.026, true]],
					[0.608, -0.41, -0.018]
				),
				lamps: [-0.137, 0.137].map((x) => ({
					at: [x, 0.83, -0.061],
					radius: 0.12,
					color: [0.58, 0.85, 1]
				})),
				panels: 0.95,
				flatShade: true
			};
		}
	}
};

export const FOLDWING: ShipDesign = {
	id: 'foldwing',
	name: 'Foldwing',
	maker: 'vey',
	tier: 1,
	description:
		'Vey put a commuter cabin under a thin swept shell. There is a little less room for freight and a little more thrust for getting home.',
	model: {
		colors: {
			...LIVERY.vey,
			hull: [0.2, 0.36, 0.33],
			trim: [0.68, 0.72, 0.61],
			crates: [0.57, 0.39, 0.13],
			glass: [0.19, 0.116, 0.052]
		},
		details: { engine: engineType('Slots') },
		build: ({ engine }) => {
			const { parts, box, link, finish } = yard();
			const keel = prismHull([
				[0.982, 0.178, -0.02, -0.093, 0.56],
				[0.74, 0.281, 0.017, -0.185, 0.47],
				[0.33, 0.345, 0.084, -0.225, 0.38],
				[-0.4, 0.368, 0.084, -0.225, 0.38],
				[-0.805, 0.286, 0.009, -0.182, 0.45]
			]);
			const cover = prismHull([
				[0.13, 0.246, 0.239, -0.01, 0.58],
				[-0.16, 0.286, 0.254, -0.01, 0.65],
				[-0.68, 0.248, 0.198, -0.02, 0.62],
				[-0.807, 0.223, 0.151, -0.044, 0.5]
			]);
			const wing = prismHull(
				[
					[0.48, 0.014, 0.002, -0.025, 0.52],
					[0.04, 0.127, 0.062, -0.073, 0.52],
					[-0.55, 0.227, 0.089, -0.118, 0.48],
					[-0.82, 0.14, 0.058, -0.152, 0.49]
				],
				0.42
			);
			parts.push(...keel.body('plating'), ...cover.body('hull'), ...wing.body('hull'));
			for (const [a, b] of [
				[0.741, 0.98],
				[0.331, 0.739],
				[-0.399, 0.329]
			] as Span[])
				parts.push(keel.panel('hull', [a, b], 0, [0.04, 0.96], 0.009));
			cockpit(
				parts,
				0,
				cabOutline(0, 0.142, 0.601, 0.787, 0.256, 0.048),
				cabOutline(0, 0.134, 0.375, 0.49, 0.205, 0.222)
			);
			for (const face of [1, 7])
				parts.push(...cover.windows(3, [-0.645, -0.204], face, [0.12, 0.82]));
			for (const face of [2, 6]) {
				accessHatch(parts, keel, face, 0.14, 0.33, 'hull');
				radiator(parts, keel, [-0.35, -0.08], face, [0.21, 0.87], 11);
			}
			parts.push(
				cover.panel('trim', [-0.143, 0.122], 0, [0.45, 0.55], 0.006),
				cover.panel('trim', [-0.669, -0.164], 0, [0.45, 0.55], 0.006),
				wing.panel('trim', [-0.535, 0.03], 0, [0.77, 0.96], 0.008),
				wing.panel('crates', [-0.807, -0.559], 0, [0.7, 0.98], 0.008),
				wing.panel('accent', [-0.807, -0.559], 1, [0.05, 0.96], 0.009),
				wing.panel('plating', [-0.533, 0.032], 4, [0.14, 0.92], 0.01)
			);
			radiator(parts, wing, [-0.49, -0.16], 0, [0.34, 0.67], 18);
			radiator(parts, wing, [-0.786, -0.6], 4, [0.16, 0.79], 10);
			parts.push(
				keel.panel('plating', [0.762, 0.924], 0, [0.37, 0.63], 0.011),
				keel.panel('glass', [0.795, 0.913], 0, [0.415, 0.585], 0.015),
				keel.panel('trim', [0.778, 0.795], 0, [0.41, 0.59], 0.016),
				wing.panel('plating', [-0.525, -0.125], 1, [0.11, 0.85], 0.005),
				wing.panel('trim', [-0.509, -0.139], 1, [0.28, 0.59], 0.008),
				wing.panel('plating', [-0.539, -0.369], 2, [0.16, 0.45], 0.006),
				wing.panel('hull', [-0.528, -0.381], 2, [0.19, 0.41], 0.009),
				wing.panel('accent', [-0.502, -0.402], 2, [0.247, 0.31], 0.011),
				wing.panel('nozzles', [-0.788, -0.599], 2, [0.61, 0.9], 0.006),
				...wing.ribs('trim', 9, [-0.769, -0.615], 2, [0.65, 0.87], 0.006, 0.01, fineBoth)
			);
			for (const [a, b] of [
				[-0.603, -0.29],
				[-0.125, 0.098]
			] as Span[]) {
				for (const across of [
					[0.202, 0.235],
					[0.765, 0.798]
				] as Span[]) {
					parts.push(
						cover.panel('nozzles', [a, b], 0, across, 0.015, fine),
						cover.panel(
							'trim',
							[a + 0.02, b - 0.016],
							0,
							[across[0] + 0.009, across[1] - 0.009],
							0.017,
							fine
						)
					);
				}
			}
			parts.push(
				cover.panel('plating', [-0.62, -0.27], 0, [0.1, 0.33], 0.009),
				cover.panel('hull', [-0.605, -0.285], 0, [0.12, 0.31], 0.012),
				cover.panel('plating', [-0.62, -0.27], 0, [0.67, 0.9], 0.009),
				cover.panel('hull', [-0.605, -0.285], 0, [0.69, 0.88], 0.012)
			);
			for (const y of [-0.718, -0.677, -0.636, -0.595]) {
				parts.push(wing.panel('plating', [y - 0.009, y + 0.009], 2, [0.18, 0.79], 0.015, fineBoth));
				parts.push(wing.panel('trim', [y - 0.005, y + 0.005], 2, [0.23, 0.33], 0.02, fineBoth));
			}
			box('nozzles', 0.219, 0.41, 0.115, 0.071, 0.111, 0.038, 0.009);
			box('trim', 0.227, 0.413, 0.138, 0.05, 0.072, 0.014, 0.005, true);
			for (const y of [-0.31, -0.55])
				box('crates', 0.133, y, 0.246 + 0.095 * (y + 0.16), 0.03, 0.023, 0.017, 0.004, true);
			for (const x of [0.095, 0.135, 0.175]) {
				parts.push(
					beam('trim', [x, 0.76, 0.019], [x * 0.83, 0.903, -0.001], 0.006, 0.004, fineBoth)
				);
			}
			for (const x of [0.075, 0.108, 0.141]) {
				parts.push(
					block('windows', [x, 0.985, -0.051], [0.025, 0.009, 0.014], {
						...fineBoth,
						...LIT
					})
				);
			}
			for (const y of [-0.66, -0.44, -0.2, 0.38]) {
				box('plating', 0.167, y, -0.22, 0.168, 0.117, 0.05, 0.012);
				link([0.095, y, -0.228], [0.237, y, -0.24], 0.009, 'trim');
			}
			for (const x of [0.145, 0.182])
				parts.push(
					hose(
						'trim',
						[
							[x, 0.21, -0.222],
							[x, 0.06, -0.25],
							[x, -0.49, -0.258],
							[x + 0.06, -0.63, -0.202]
						],
						0.009
					)
				);
			parts.push(
				plate(
					'plating',
					[
						[0.27, -0.57],
						[0.53, -0.41],
						[0.56, -0.6],
						[0.44, -0.79],
						[0.29, -0.8]
					],
					[-0.122, -0.088],
					MIRROR
				)
			);
			cargoDoors(parts, -0.805, 0, -0.025, 0.385, 0.246);
			runningGear(parts, 0.206, 0.37, -0.49, -0.239, -0.303);
			return {
				...finish(
					engine,
					[[0.452, -0.817, -0.049, 0.085]],
					[[0.309, 0.351, -0.101, 0.026, true]],
					[0.621, -0.48, 0.008]
				),
				lamps: [-0.108, 0.108].map((x) => ({
					at: [x, 0.993, -0.051],
					radius: 0.1,
					color: [0.9, 0.98, 1]
				})),
				panels: 0.65,
				flatShade: true
			};
		}
	}
};

export const CLINKER: ShipDesign = {
	id: 'clinker',
	name: 'Clinker',
	maker: 'harrow',
	tier: 1,
	description:
		'A foundry runabout with a side cab and a removable freight cassette. It takes one more ton than a Burch shuttle and takes a little longer to turn.',
	model: {
		colors: {
			...LIVERY.harrow,
			hull: [0.33, 0.112, 0.067],
			trim: [0.37, 0.41, 0.405],
			otherCrates: [0.19, 0.208, 0.158]
		},
		details: { engine: engineType('Bells') },
		build: ({ engine }) => {
			const { parts, box, link, finish } = yard();
			const deck = prismHull([
				[0.931, 0.411, -0.055, -0.149, 0.6],
				[0.801, 0.529, -0.01, -0.197, 0.43],
				[0.59, 0.543, -0.052, -0.212, 0.38],
				[-0.71, 0.543, -0.052, -0.212, 0.38],
				[-0.849, 0.483, -0.089, -0.192, 0.4]
			]);
			const cabX = -0.285;
			const cargo = prismHull(
				[
					[0.475, 0.204, 0.186, -0.045, 0.58],
					[0.393, 0.241, 0.215, -0.065, 0.34],
					[-0.607, 0.241, 0.215, -0.065, 0.34],
					[-0.701, 0.209, 0.155, -0.065, 0.48]
				],
				0.202
			);
			const spine = prismHull(
				[
					[0.39, 0.201, 0.205, -0.073, 0.4],
					[-0.62, 0.201, 0.205, -0.073, 0.48],
					[-0.816, 0.158, 0.135, -0.085, 0.49]
				],
				cabX
			);
			const single = { mirror: false };
			parts.push(
				...deck.body('plating'),
				...cargo.body('otherCrates', single),
				...spine.body('hull', single)
			);
			cockpit(
				parts,
				cabX,
				cabOutline(cabX, 0.391, 0.785, 0.895, 0.215, -0.017),
				cabOutline(cabX, 0.39, 0.702, 0.793, 0.167, 0.263)
			);
			for (const y of [-0.55, -0.235, 0.09, 0.365]) {
				parts.push(cargo.band('trim', [y - 0.018, y + 0.018], 0.01, single));
				parts.push(block('crates', [0.39, y, 0.219], [0.063, 0.057, 0.033], { bevel: 0.006 }));
				for (const x of [-0.006, 0.421])
					parts.push(
						block('nozzles', [x, y, 0.093], [0.049, 0.078, 0.097], { bevel: 0.007 }),
						beam('crates', [x, y - 0.028, 0.057], [x, y + 0.03, 0.123], 0.015, 0.012),
						block('trim', [x, y + 0.033, 0.121], [0.051, 0.025, 0.024], fine)
					);
			}
			for (const face of [0, 1, 2]) {
				for (const y of [-0.39, -0.073, 0.23]) {
					parts.push(
						cargo.panel('plating', [y - 0.132, y + 0.13], face, [0.1, 0.91], 0.004, single)
					);
					parts.push(
						cargo.panel('otherCrates', [y - 0.12, y + 0.119], face, [0.15, 0.86], 0.008, single)
					);
					parts.push(
						...cargo.ribs('trim', 6, [y - 0.095, y + 0.096], face, [0.22, 0.83], 0.012, 0.013, {
							...fine,
							...single
						})
					);
				}
			}
			parts.push(
				cargo.panel('plating', [0.4, 0.468], 0, [0.095, 0.905], 0.009, single),
				cargo.panel('trim', [0.409, 0.458], 0, [0.15, 0.85], 0.013, single),
				cargo.panel('crates', [0.409, 0.458], 0, [0.19, 0.33], 0.017, single),
				cargo.panel('nozzles', [0.409, 0.458], 0, [0.33, 0.47], 0.017, single),
				cargo.panel('crates', [0.409, 0.458], 0, [0.47, 0.61], 0.017, single),
				cargo.panel('nozzles', [0.409, 0.458], 0, [0.61, 0.75], 0.017, single),
				cargo.panel('crates', [0.409, 0.458], 0, [0.75, 0.82], 0.017, single),
				block('nozzles', [0.274, 0.61, -0.031], [0.183, 0.166, 0.031], { bevel: 0.009 }),
				block('trim', [0.198, 0.609, 0.004], [0.026, 0.121, 0.091], { bevel: 0.008 }),
				block('trim', [0.348, 0.609, 0.004], [0.026, 0.121, 0.091], { bevel: 0.008 }),
				block('hull', [0.274, 0.607, 0.012], [0.129, 0.082, 0.065], { bevel: 0.012 }),
				block('nozzles', [0.276, 0.655, 0.012], [0.115, 0.018, 0.041], { bevel: 0.006 }),
				beam('trim', [0.22, 0.669, 0.012], [0.334, 0.669, 0.012], 0.008),
				beam('plating', [0.276, 0.671, 0.008], [0.275, 0.792, -0.003], 0.008, 0.006),
				block('crates', [0.276, 0.793, -0.008], [0.051, 0.038, 0.032], { bevel: 0.008 })
			);
			for (let i = 0; i < 7; i++) {
				parts.push(block('trim', [0.228 + i * 0.015, 0.604, 0.046], [0.004, 0.06, 0.007], fine));
			}
			parts.push(...spine.windows(2, [0.03, 0.304], 6, [0.15, 0.46], single));
			accessHatch(parts, spine, 6, -0.367, 0.332, 'trim', single);
			accessHatch(parts, spine, 6, 0.067, 0.31, 'hull', single);
			radiator(parts, spine, [-0.549, -0.12], 0, [0.12, 0.88], 22, single);
			parts.push(
				block('plating', [-0.299, -0.684, 0.172], [0.207, 0.112, 0.063], { bevel: 0.011 }),
				block('nozzles', [-0.301, -0.685, 0.228], [0.138, 0.084, 0.049], { bevel: 0.008 }),
				beam('hull', [-0.301, -0.683, 0.238], [-0.194, -0.525, 0.298], 0.039, 0.026),
				beam('trim', [-0.296, -0.638, 0.225], [-0.22, -0.564, 0.268], 0.014, 0.011),
				beam('plating', [-0.194, -0.525, 0.298], [0.071, -0.518, 0.283], 0.019, 0.014),
				block('crates', [0.071, -0.518, 0.278], [0.046, 0.054, 0.045], { bevel: 0.006 }),
				beam('trim', [0.071, -0.518, 0.264], [0.071, -0.518, 0.235], 0.006, 0.006, fine)
			);
			for (const y of [-0.524, -0.22, 0.12, 0.44, 0.69]) {
				box('plating', 0.492, y, -0.018, 0.057, 0.059, 0.077, 0.007);
				box('trim', 0.492, y, 0.025, 0.029, 0.032, 0.018, 0.003, true);
			}
			for (const [x, a, b] of [
				[-0.49, 0.426, 0.682],
				[0.494, -0.518, 0.12]
			]) {
				parts.push(
					beam('trim', [x, a, -0.028], [x, a + 0.024, 0.055], 0.01),
					beam('trim', [x, a + 0.024, 0.055], [x, b - 0.024, 0.055], 0.01),
					beam('trim', [x, b - 0.024, 0.055], [x, b, -0.028], 0.01)
				);
			}
			for (const face of [2, 6]) {
				parts.push(deck.panel('hull', [-0.707, 0.581], face, [0.09, 0.92], 0.019));
				parts.push(deck.panel('trim', [-0.69, 0.573], face, [0.15, 0.24], 0.023));
				parts.push(
					...deck.ribs('nozzles', 15, [-0.651, 0.524], face, [0.43, 0.77], 0.019, 0.022, fine)
				);
				for (const y of [-0.602, -0.335, 0.064, 0.459]) {
					parts.push(
						deck.panel('plating', [y - 0.032, y + 0.032], face, [0.28, 0.91], 0.026),
						deck.panel('trim', [y - 0.025, y + 0.025], face, [0.35, 0.46], 0.03, fine),
						deck.panel('trim', [y - 0.025, y + 0.025], face, [0.74, 0.85], 0.03, fine)
					);
				}
			}
			for (const x of [0.124, 0.397]) {
				box('nozzles', x, 0.913, -0.09, 0.119, 0.063, 0.065, 0.006);
				parts.push(
					block('windows', [x, 0.948, -0.09], [0.084, 0.015, 0.034], { ...MIRROR, ...LIT })
				);
			}
			for (let i = 0; i < 7; i++)
				box(
					i % 2 ? 'crates' : 'nozzles',
					0.033 + i * 0.059,
					0.932,
					-0.141,
					0.056,
					0.04,
					0.025,
					0.004
				);
			for (const y of [-0.64, 0.53]) {
				box('plating', 0.433, y, -0.234, 0.164, 0.155, 0.082, 0.017);
				link([0.381, y - 0.071, -0.21], [0.51, y + 0.064, -0.252], 0.021, 'trim');
			}
			for (const x of [0.122, 0.168, 0.219])
				parts.push(
					hose(
						x === 0.168 ? 'crates' : 'trim',
						[
							[x, 0.55, -0.194],
							[x, 0.42, -0.249],
							[x, -0.516, -0.256],
							[x + 0.062, -0.727, -0.152]
						],
						0.011
					)
				);
			cargoDoors(parts, -0.698, 0.208, 0.05, 0.395, 0.196);
			runningGear(parts, 0.411, 0.529, -0.626, -0.232, -0.3);
			return {
				...finish(
					engine,
					[[0.292, -0.841, -0.086, 0.105]],
					[[0.531, 0.583, -0.125, 0.03, true]],
					[0.552, -0.625, -0.091]
				),
				lamps: [-0.397, 0.397].map((x) => ({
					at: [x, 0.959, -0.09],
					radius: 0.135,
					color: [1, 0.65, 0.29]
				})),
				panels: 1.25,
				flatShade: true
			};
		}
	}
};
