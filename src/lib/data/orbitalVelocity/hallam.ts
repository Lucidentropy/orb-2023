import type { ModelPart, ShipColors } from '$lib/types/orbitalVelocity';
import { onSide, stow, type Slot } from './loads';
import { block, plate, MIRROR, ROUND } from './shipParts';

export const hallamPaint: Partial<ShipColors> = {
	hull: [0.49, 0.46, 0.38],
	plating: [0.049, 0.067, 0.08],
	glass: [0.006, 0.035, 0.048],
	trim: [0.3, 0.32, 0.32],
	crates: [0.78, 0.154, 0.018],
	otherCrates: [0.027, 0.168, 0.185],
	nozzles: [0.022, 0.027, 0.035],
	windows: [1, 0.69, 0.28]
};
const fine = { ...MIRROR, closeUp: true };
const lamp = { ...fine, light: 'steady' } as const;

/** Paired angled safety stripes beside a recessed power connector. */
function connector(x: number, y: number, z: number, w: number): ModelPart[] {
	return [
		block('nozzles', [x, y, z], [w, w * 0.83, 0.018], { ...MIRROR, bevel: 0.006 }),
		block('trim', [x, y + w * 0.18, z + 0.009], [w * 0.8, w * 0.24, 0.008], {
			...fine,
			surface: 'radiator'
		}),
		...[-1, 0, 1].map((i) => {
			const a = x + i * w * 0.24;
			return plate(
				'crates',
				[
					[a - w * 0.13, y - w * 0.34],
					[a, y - w * 0.34],
					[a + w * 0.13, y - 0.02 * w],
					[a, y - 0.02 * w]
				],
				[z + 0.009, z + 0.014],
				fine
			);
		})
	];
}

/** Recessed windscreen, brow and twin work lights. The weapon mount stays clear in the middle. */
export function wheelhouse(w: number, y: number, z: number): ModelPart[] {
	const x = w * 0.38;
	return [
		block('plating', [0, y, z], [w, 0.137, 0.075], { bevel: 0.021, front: [0.86, 0.87] }),
		block('glass', [0, y + 0.027, z + 0.029], [w * 0.91, 0.099, 0.046], {
			front: [0.86, 0.45],
			drop: 0.027,
			gloss: 0.7
		}),
		block('hull', [0, y - 0.032, z + 0.054], [w * 0.98, 0.079, 0.031], {
			bevel: 0.009,
			front: [0.9, 0.78]
		}),
		block('crates', [0, y - 0.002, z + 0.069], [w * 0.9, 0.019, 0.01]),
		block('plating', [w * 0.21, y + 0.043, z + 0.037], [0.009, 0.079, 0.019], {
			...fine,
			drop: 0.025
		}),
		block('plating', [x, y + 0.081, z - 0.012], [w * 0.19, 0.036, 0.037], {
			...MIRROR,
			bevel: 0.008
		}),
		...[-1, 1].map((s) =>
			block('windows', [x + s * w * 0.043, y + 0.099, z - 0.008], [w * 0.056, 0.008, 0.013], lamp)
		),
		block('windows', [0, y - 0.074, z + 0.05], [w * 0.76, 0.007, 0.012], {
			surface: 'ports',
			closeUp: true
		})
	];
}

/** Recessed shore-power fittings and lifting eyes around the engine access covers. */
export function powerBay(x: number, z: number, w: number): ModelPart[] {
	return [
		block('plating', [x, -0.791, z - 0.023], [w, 0.208, 0.073], { ...MIRROR, bevel: 0.016 }),
		...connector(x, -0.748, z + 0.02, w * 0.79),
		block('nozzles', [x, -0.851, z + 0.017], [w * 0.8, 0.063, 0.015], MIRROR),
		block('trim', [x, -0.851, z + 0.026], [w * 0.67, 0.054, 0.006], {
			...fine,
			surface: 'radiator'
		}),
		...[-1, 1].flatMap((s) => [
			block('hull', [x + s * w * 0.46, -0.796, z + 0.017], [0.014, 0.184, 0.02], fine),
			block('windows', [x + s * w * 0.32, -0.887, z + 0.022], [0.013, 0.009, 0.009], lamp)
		])
	];
}

/** A sealed hold with a chamfered pressure shell, dark mating flange and recessed transfer coupling. */
function pod(
	x: number,
	y: number,
	z: number,
	w: number,
	l: number,
	h: number,
	paint: ModelPart['color'],
	exposed: boolean
): ModelPart[] {
	const mirror = x !== 0;
	const shell = (scale: number): [number, number][] => {
		const a = (w * scale) / 2,
			b = (l * scale) / 2;
		return [
			[x - a, y - b * 0.5],
			[x - a * 0.23, y - b],
			[x + a * 0.23, y - b],
			[x + a, y - b * 0.5],
			[x + a, y + b * 0.5],
			[x + a * 0.23, y + b],
			[x - a * 0.23, y + b],
			[x - a, y + b * 0.5]
		];
	};
	const top = z + h;
	const parts: ModelPart[] = [
		plate('plating', shell(0.82), [z, z + h * 0.26], {
			mirror,
			top: 1.19
		}),
		plate(paint, shell(0.985), [z + h * 0.25, z + h * 0.68], { mirror }),
		plate('nozzles', shell(1), [z + h * 0.62, z + h * 0.72], { mirror }),
		plate(paint, shell(0.975), [z + h * 0.72, top], { mirror, top: 0.74 })
	];
	const side = (
		color: ModelPart['color'],
		[along, up]: [number, number],
		[long, tall]: [number, number],
		out: number
	) =>
		block(color, [x + w * 0.4925, y + along * l, z + up * h], [out * 2, long * l, tall * h], {
			mirror,
			closeUp: true
		});
	parts.push(
		side('trim', [0, 0.45], [0.4, 0.3], 0.004),
		side(paint, [0, 0.45], [0.36, 0.25], 0.008),
		...[-0.12, -0.04, 0.04, 0.12].map((along) =>
			side('plating', [along, 0.45], [0.025, 0.23], 0.012)
		),
		...[-0.225, 0.225].flatMap((along) => [
			side('plating', [along, 0.48], [0.024, 0.46], 0.011),
			side('crates', [along, 0.67], [0.05, 0.1], 0.016)
		]),
		...[-1, 1].flatMap((s) =>
			[-1, 1].map((end) =>
				plate(
					'trim',
					[
						[x + s * w * 0.3, y + end * l * 0.387],
						[x + s * w * 0.37, y + end * l * 0.338],
						[x + s * w * 0.385, y + end * l * 0.362],
						[x + s * w * 0.315, y + end * l * 0.411]
					],
					[z + h * 0.24, z + h * 0.62],
					{ mirror, closeUp: true }
				)
			)
		)
	);
	if (!exposed) return parts;
	const seam = (scale: number, low: number, high: number, color: ModelPart['color']) =>
		plate(color, shell(scale), [top + low, top + high], { mirror });
	parts.push(
		seam(0.69, -0.002, 0.003, 'nozzles'),
		seam(0.665, 0, 0.0055, paint),
		...[-1, 1].flatMap((s) =>
			[-1, 1].map((end) =>
				block('trim', [x + s * w * 0.265, y + end * l * 0.13, top + 0.006], [0.012, 0.012, 0.008], {
					mirror,
					closeUp: true
				})
			)
		)
	);
	const r = Math.min(w, l) * 0.162;
	const socket = (color: ModelPart['color'], radius: number, dz: number, height: number) =>
		plate(
			color,
			Array.from({ length: 10 }, (_, i): [number, number] => [
				x + radius * Math.cos((i * Math.PI) / 5),
				y + radius * Math.sin((i * Math.PI) / 5)
			]),
			[top + dz, top + dz + height],
			{ mirror, closeUp: true, top: 0.87 }
		);
	parts.push(
		socket('plating', r, 0, 0.012),
		socket('trim', r * 0.78, 0.012, 0.006),
		socket('glass', r * 0.55, 0.018, 0.003),
		block('crates', [x, y, top + 0.022], [r * 0.72, r * 0.21, 0.003], { mirror, closeUp: true })
	);
	for (const s of [-1, 1]) {
		parts.push(
			block('plating', [x, y + s * l * 0.245, top + 0.003], [w * 0.18, l * 0.15, 0.009], {
				mirror,
				closeUp: true
			}),
			block('nozzles', [x, y + s * l * 0.245, top + 0.009], [w * 0.15, l * 0.125, 0.002], {
				mirror,
				closeUp: true
			}),
			...[-0.045, -0.015, 0.015, 0.045].map((off) =>
				block('trim', [x, y + (s * 0.245 + off) * l, top + 0.011], [w * 0.15, l * 0.011, 0.005], {
					mirror,
					closeUp: true
				})
			),
			block('crates', [x + s * w * 0.413, y, top - 0.106 * h], [w * 0.093, l * 0.29, h * 0.21], {
				mirror,
				bevel: 0.005
			}),
			block('windows', [x + s * w * 0.397, y, top + 0.002], [0.008, l * 0.095, 0.005], {
				mirror,
				light: 'steady',
				closeUp: true
			})
		);
	}
	return parts;
}

/**
 * Independently releasable pairs on the light ship's central keel, with a place in `load` for each
 * on both sides, a layer at a time.
 */
export function lightPods(rows: number, layers: number, load: Slot[], mixed: boolean): ModelPart[] {
	const pitch = 1.2 / rows;
	const parts: ModelPart[] = [
		block('plating', [0.088, -0.02, 0.135], [0.053, 1.21, 0.074], { ...MIRROR, bevel: 0.014 }),
		block('crates', [0.087, -0.02, 0.175], [0.019, 1.19, 0.01], MIRROR),
		block('windows', [0, -0.02, 0.149], [0.012, 1.14, 0.008], { surface: 'ports', closeUp: true })
	];
	for (let i = 0; i < rows; i++) {
		const y = 0.58 - pitch * (i + 0.5);
		parts.push(
			block('plating', [0.199, y, -0.075], [0.262, 0.123, 0.099], { ...MIRROR, bevel: 0.025 }),
			block('trim', [0.265, y, -0.125], [0.136, 0.088, 0.025], MIRROR),
			block('crates', [0.135, y, 0.013], [0.079, 0.092, 0.143], { ...MIRROR, bevel: 0.017 })
		);
		for (const [n, side] of [1, -1].entries()) {
			const stack = Array.from(
				{ length: layers },
				(_, tier) => load[(tier * rows + i) * 2 + n]
			).filter(({ aboard }) => aboard);
			for (const [tier, slot] of stack.entries()) {
				const z = -0.135 + tier * 0.281;
				parts.push(
					...(slot.kind === 'own'
						? onSide(
								pod(
									0.28,
									y,
									z,
									0.346,
									pitch - 0.009,
									0.281,
									mixed ? slot.paint : i === 1 ? 'otherCrates' : 'hull',
									tier === stack.length - 1
								),
								side
							)
						: stow(slot, [0.28 * side, y, z + 0.14], [0.33, pitch - 0.02, 0.27]))
				);
			}
		}
		parts.push(
			block('plating', [0.123, y, 0.14], [0.061, 0.082, 0.077], { ...MIRROR, bevel: 0.012 }),
			block('windows', [0.122, y, 0.181], [0.013, 0.043, 0.006], lamp)
		);
	}
	return parts;
}

/** Pressure and return lines stand on saddles tied to the central pipe between tank rings. */
export function manifold(rows: number): ModelPart[] {
	const pitch = 1.14 / rows;
	const parts: ModelPart[] = [
		block('plating', [0, -0.09, 0.335], [0.132, 1.187, 0.025], { bevel: 0.008 }),
		block('crates', [0.041, -0.09, 0.36], [0.032, 1.17, 0.032], { ...ROUND, ...MIRROR }),
		block('trim', [0, -0.09, 0.354], [0.02, 1.17, 0.02], ROUND),
		...connector(0.185, -0.78, 0.185, 0.092),
		block('plating', [0.185, -0.78, 0.148], [0.107, 0.146, 0.068], { ...MIRROR, bevel: 0.014 })
	];
	for (let i = 0; i <= rows; i++) {
		const y = 0.48 - pitch * i;
		parts.push(
			block('plating', [0, y, 0.193], [0.073, 0.024, 0.293]),
			block('hull', [0, y, 0.355], [0.152, 0.029, 0.061], { bevel: 0.012 }),
			block('nozzles', [0, y, 0.39], [0.095, 0.022, 0.014], { closeUp: true })
		);
	}
	for (let row = 0; row < rows; row++) {
		const y = 0.48 - pitch * (row + 0.5);
		parts.push(
			block('plating', [0, y, 0], [0.351, 0.034, 0.31], { ...ROUND, closeUp: true }),
			block('plating', [0, y, 0.36], [0.175, 0.05, 0.042], { bevel: 0.009 }),
			block('trim', [0, y, 0.388], [0.101, 0.074, 0.019], { bevel: 0.008 }),
			block('crates', [0, y, 0.403], [0.067, 0.053, 0.018], { bevel: 0.006 }),
			block('glass', [0, y, 0.414], [0.046, 0.035, 0.006], { closeUp: true }),
			block('windows', [0.076, y, 0.384], [0.013, 0.025, 0.012], lamp),
			block('plating', [0.077, y, 0.273], [0.024, 0.035, 0.161], fine)
		);
	}
	return parts;
}
