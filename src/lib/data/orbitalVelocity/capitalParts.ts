import type { ModelPart, BlockPart } from '$lib/types/orbitalVelocity';
import { block, plate, drive } from './shipParts';

/** Keep the original mounts, burn radii and distant meshes. */
export function capitalDrive(...args: Parameters<typeof drive>) {
	const main = drive(...args);
	const segments = args[0] === 4 ? 20 : 32;
	for (const disc of main.engines) disc.segments = segments;
	for (const part of main.nozzles) {
		if (!('size' in part) || !part.round) continue;
		part.segments = segments;
		if (!part.hollow) continue;
		part.surface = 'bell';
		if (args[0] === 4) continue;
		const [x, y, z] = part.at,
			[d, l] = part.size;
		for (const t of [0.06, 0.58]) {
			const radius = d * 0.5 * (1 + t * ((part.front?.[0] ?? 1) - 1));
			main.nozzles.push({
				color: t < 0.1 ? 'hull' : 'plating',
				ring: radius,
				at: [x, y + l * (t - 0.5), z],
				tube: [d * 0.045, l * 0.082],
				mirror: part.mirror,
				closeUp: true
			});
		}
	}
	return main;
}

type Paint = ModelPart['color'];
// Equipment is placed by its foot. Positive x installs a matching unit on the other side.
function fit(
	color: Paint,
	x: number,
	y: number,
	z: number,
	w: number,
	l: number,
	h: number,
	extra: Partial<BlockPart> = {}
) {
	return block(color, [x, y, z + h / 2], [w, l, h], { mirror: x !== 0, closeUp: true, ...extra });
}
const lights = (x: number, y: number, z: number, l: number) =>
	fit('windows', x, y, z, 0.008, l, 0.005, { surface: 'ports' });
function cap(color: Paint, x: number, y: number, z: number, r: number, h: number) {
	return plate(
		color,
		Array.from({ length: 12 }, (_, i): [number, number] => [
			x + r * Math.cos((i * Math.PI) / 6),
			y + r * Math.sin((i * Math.PI) / 6)
		]),
		[z, z + h],
		{ mirror: x !== 0, top: 0.9, closeUp: true }
	);
}
function collar(x: number, y: number, z: number, r: number): ModelPart[] {
	return [
		cap('nozzles', x, y, z - 0.005, r, 0.012),
		cap('hull', x, y, z + 0.007, r * 0.82, 0.012),
		cap('glass', x, y, z + 0.019, r * 0.61, 0.004),
		cap('plating', x, y, z + 0.023, r * 0.39, 0.006),
		...[-1, 1].map((s) => fit('faction', x, y + s * r * 0.74, z + 0.018, r * 0.45, r * 0.21, 0.005))
	];
}
function exchanger(x: number, y: number, z: number, w: number, l: number): ModelPart[] {
	return [
		fit('nozzles', x, y, z - 0.009, w, l, 0.014),
		fit('plating', x, y, z + 0.005, w * 0.76, l * 0.92, 0.006, { surface: 'radiator' }),
		...[-1, 1].flatMap((s) => [
			fit('hull', x + s * w * 0.46, y, z + 0.004, w * 0.1, l, 0.012),
			fit('trim', x, y + s * l * 0.36, z + 0.011, w, 0.007, 0.005)
		])
	];
}
function trunk(x: number, y: number, z: number, w: number, l: number): ModelPart[] {
	return [
		fit('nozzles', x, y, z - 0.013, w, l, 0.017),
		...[-1, 0, 1].map((i) =>
			fit(i ? 'plating' : 'faction', x + i * w * 0.27, y, z + 0.003, w * 0.18, l, 0.012, {
				bevel: 0.002
			})
		),
		...[-0.44, -0.19, 0.16, 0.44].flatMap((t) => [
			fit('hull', x, y + t * l, z + 0.009, w + 0.005, 0.012, 0.011),
			fit('trim', x, y + t * l, z + 0.02, w * 0.54, 0.005, 0.003)
		])
	];
}

/** Armored rangefinders and ammunition elevators flanking the Cruiser's main battery. */
export function cruiserDeck(side: number): ModelPart[] {
	const x = side - 0.08;
	return [
		...collar(0, 0.603, 0.12, 0.047),
		...collar(0, 0.04, 0.17, 0.048),
		...collar(x, 0.04, 0.09, 0.035),
		...collar(x, -0.482, 0.09, 0.034),
		...exchanger((side + 0.19) / 2, -0.121, 0.09, 0.049, 0.204),
		lights((side + 0.19) / 2 + 0.022, -0.12, 0.102, 0.2),
		...trunk(0.115, -0.285, 0.12, 0.039, 0.58),
		lights(0.094, -0.215, 0.122, 0.46),
		...exchanger(0.18, -0.396, 0.07, 0.044, 0.31),
		...exchanger(0.28, -0.709, 0.125, 0.083, 0.123),
		...trunk(0.074, -0.818, 0.11, 0.073, 0.114),
		...director(0.129, -0.555, 0.184, 0.027),
		...collar(0, -0.234, 0.244, 0.032),
		...[0.19, 0.287, 0.384, 0.481].flatMap((y) => [
			fit('nozzles', 0.106, y, 0.112, 0.039, 0.071, 0.013),
			fit('hull', 0.106, y, 0.125, 0.03, 0.045, 0.023, { bevel: 0.006 }),
			lights(0.106, y, 0.148, 0.034)
		]),
		...[-0.52, -0.33, -0.14, 0.05].flatMap((y) => [
			fit('plating', 0.212, y, 0.064, 0.032, 0.104, 0.024),
			lights(0.212, y, 0.088, 0.085)
		])
	];
}

/** Each articulated section carries a capacitor bank and a transverse feed. */
export function capacitor(
	x: number,
	y: number,
	pitch: number,
	width: number,
	i: number
): ModelPart[] {
	return [
		...[-1, 1].map((s) => fit('trim', x + s * 0.024 * width, y, 0.107, 0.004, pitch * 0.43, 0.005)),
		fit('windows', x, y + pitch * 0.285, 0.094, 0.04 * width, 0.007, 0.006, { surface: 'ports' }),
		...exchanger(x, y, 0.095, 0.059 * width, pitch * 0.48),
		lights(x + 0.032 * width, y, 0.093, pitch * 0.39),
		fit('nozzles', 0, y, 0.075, 0.046, pitch * 0.4, 0.01),
		fit(i % 2 ? 'accent' : 'faction', 0, y, 0.085, 0.014, pitch * 0.34, 0.006),
		fit('trim', x * 0.47, y, 0.026, x * 0.56, 0.022, 0.018),
		fit('plating', x * 0.47, y, 0.044, x * 0.48, 0.012, 0.008),
		fit('hull', x, y - pitch * 0.34, 0.073, 0.048 * width, 0.014, 0.013)
	];
}
export function battleDeck() {
	return [
		...collar(0, 0.78, 0.066, 0.037),
		lights(0.034, 0.736, 0.065, 0.066),
		...director(0.047, -0.664, 0.15, 0.024),
		...trunk(0.103, -0.683, 0.124, 0.043, 0.348),
		...exchanger(0.055, -0.785, 0.145, 0.061, 0.14),
		...collar(0, -0.789, 0.145, 0.028),
		lights(0.132, -0.686, 0.119, 0.35)
	];
}

/** A double row of small craft on the launch rails, with illuminated blast deflectors. */
function squadron(x: number, y: number, z: number, n: number, step: number): ModelPart[] {
	return Array.from({ length: n }, (_, i) => {
		const at = y + i * step,
			r = step * 0.27;
		return [
			plate(
				'hull',
				[
					[x - r, at - r],
					[x, at + r],
					[x + r, at - r]
				],
				[z, z + 0.005],
				{ mirror: true, closeUp: true }
			),
			fit('trim', x, at, z + 0.005, r * 0.54, r * 2.7, 0.006, { front: [0.3, 0.5] }),
			fit('glass', x, at + r * 0.15, z + 0.011, r * 0.34, r * 0.7, 0.003),
			fit('windows', x, at - step * 0.42, z, r * 1.8, 0.004, 0.003, { surface: 'ports' })
		];
	}).flat();
}
export function dreadnoughtDeck(tip: number): ModelPart[] {
	return [
		...squadron(0.034, 0.092, -0.019, 5, 0.052),
		lights(0.057, 0.19, -0.02, 0.257),
		...trunk(0.121, 0.26 * tip, 0.068, 0.031, 0.28 * tip),
		...exchanger(0.164, 0.22 * tip, 0.05, 0.029, 0.201 * tip),
		...collar(0.116, 0.608 * tip, 0.05, 0.022),
		...trunk(0.184, -0.394, 0.08, 0.047, 0.502),
		lights(0.154, -0.393, 0.08, 0.494),
		...exchanger(0.244, -0.333, 0.045, 0.048, 0.48),
		...collar(0.105, -0.62, 0.112, 0.032),
		...collar(0.103, -0.16, 0.112, 0.03),
		...exchanger(0.091, -0.335, 0.112, 0.041, 0.21),
		lights(0.12, -0.331, 0.112, 0.175),
		...director(0.101, -0.52, 0.16, 0.022),
		...director(0, -0.26, 0.168, 0.024),
		...collar(0, -0.26, 0.139, 0.038),
		...trunk(0.034, -0.363, 0.14, 0.029, 0.105),
		...Array.from({ length: 5 }, (_, i) => {
			const y = -0.534 + i * 0.084;
			return [
				fit('plating', 0.213, y, 0.076, 0.022, 0.048, 0.021),
				lights(0.213, y, 0.097, 0.038),
				fit('hull', 0.237, y, 0.056, 0.053, 0.01, 0.009)
			];
		}).flat(),
		...trunk(0.065, -0.797, 0.095, 0.061, 0.169),
		...exchanger(0.235, -0.743, 0.115, 0.104, 0.128),
		...[0.153, 0.214, 0.275, 0.336].flatMap((t) => [
			fit('plating', 0.188, t * tip, 0.026, 0.034, 0.027, 0.018),
			lights(0.188, t * tip, 0.044, 0.021)
		]),
		...Array.from({ length: 6 }, (_, i) => {
			const y = -0.55 + i * 0.077;
			return [
				fit('plating', 0.276, y, 0.041, 0.026, 0.054, 0.02),
				fit('hull', 0.276, y, 0.061, 0.022, 0.028, 0.012),
				lights(0.276, y, 0.073, 0.022),
				fit('trim', 0.147, y, 0.076, 0.022, 0.013, 0.016)
			];
		}).flat()
	];
}

export function bulwarkDeck() {
	return [
		...collar(0, 0.736, 0.08, 0.089),
		...director(0, 0.736, 0.108, 0.052),
		...squadron(0.047, 0.582, 0.08, 1, 0.078),
		...[-0.4, -0.05, 0.3].flatMap((y) => [
			fit('nozzles', 0.19, y, 0.018, 0.14, 0.044, 0.01),
			fit('trim', 0.19, y, 0.028, 0.13, 0.009, 0.006),
			fit('faction', 0.204, y, 0.034, 0.021, 0.016, 0.004)
		]),
		...exchanger(0.118, 0.726, 0.08, 0.048, 0.217),
		lights(0.088, 0.726, 0.081, 0.217),
		...trunk(0.035, 0.28, 0.064, 0.042, 0.371),
		...trunk(0.077, -0.426, 0.094, 0.048, 0.61),
		...exchanger(0.026, -0.543, 0.094, 0.042, 0.377),
		...collar(0, -0.285, 0.094, 0.051),
		...collar(0, 0.013, 0.09, 0.045),
		fit('nozzles', 0.29, -0.02, 0.033, 0.065, 1.02, 0.004),
		lights(0.315, -0.02, 0.037, 0.982),
		lights(0.265, -0.02, 0.037, 0.982),
		...squadron(0.29, -0.443, 0.037, 4, 0.079),
		...[-0.086, 0.113, 0.312, 0.481].flatMap((y) => [
			fit('faction', 0.29, y, 0.037, 0.041, 0.009, 0.003),
			fit('plating', 0.247, y, 0.024, 0.016, 0.044, 0.023),
			lights(0.247, y, 0.047, 0.03)
		])
	];
}

/** Interlocking clamps on both rails, plus an airlock on the crown of every pressure vessel. */
export function freightRing(y: number, edge: number, pitch: number) {
	const rail = (edge + 0.012) * Math.SQRT1_2;
	return [
		...collar(0, y, edge, 0.047),
		fit('plating', 0.05, y, edge - 0.018, 0.017, pitch * 0.36, 0.019),
		fit('nozzles', 0.094, y, edge - 0.046, 0.065, pitch * 0.42, 0.047),
		...exchanger(0.094, y, edge, 0.053, pitch * 0.39),
		fit('plating', rail, y, rail - 0.024, 0.055, pitch * 0.62, 0.047, { bevel: 0.008 }),
		fit('faction', rail, y, rail + 0.023, 0.039, pitch * 0.43, 0.007),
		lights(rail, y, rail + 0.03, pitch * 0.35),
		...[-1, 1].flatMap((s) => [
			fit('hull', rail, y + s * pitch * 0.24, rail + 0.015, 0.067, 0.018, 0.026, { bevel: 0.006 }),
			fit('trim', rail, y + s * pitch * 0.24, rail + 0.041, 0.036, 0.009, 0.005)
		]),
		lights(0.05, y, edge + 0.001, pitch * 0.34)
	];
}
export function haulerDeck() {
	return [
		fit('plating', 0.146, -0.811, 0.119, 0.084, 0.154, 0.085),
		...trunk(0.146, -0.811, 0.205, 0.084, 0.154),
		...exchanger(0.29, -0.807, 0.1, 0.069, 0.135),
		...collar(0, 0.81, 0.084, 0.032)
	];
}

/** Instrument collars follow the sphere's latitude. The pod pickups face the forward probe. */
export function thresholdDeck(): ModelPart[] {
	const parts: ModelPart[] = [
		...collar(0, 0.806, 0.062, 0.027),
		...exchanger(0.33, -0.16, 0.031, 0.035, 0.102),
		...trunk(0.034, -0.192, 0.04, 0.032, 0.217),
		lights(0.015, 0.276, 0.023, 0.636),
		...collar(0, -0.66, 0.28, 0.055),
		...director(0.131, -0.222, 0.02, 0.036),
		...exchanger(0.202, -0.242, 0.02, 0.051, 0.105),
		lights(0.092, -0.203, 0.02, 0.128),
		...director(0, 0.805, 0.09, 0.024)
	];
	for (const dy of [-0.136, 0, 0.136]) {
		const radius = Math.sqrt(0.27 ** 2 - dy ** 2);
		for (let i = 0; i < 9; i++) {
			const t = (i + 0.5) / 18;
			parts.push(
				{
					color: i % 3 ? 'plating' : 'accent',
					ring: radius + 0.009,
					at: [0, -0.66 + dy, 0],
					tube: [0.022, 0.036],
					arc: [t - 0.022, t + 0.022],
					closeUp: true
				},
				{
					color: 'windows',
					ring: radius + 0.021,
					at: [0, -0.66 + dy, 0],
					tube: [0.004, 0.006],
					arc: [t - 0.016, t + 0.016],
					light: 'steady',
					closeUp: true
				}
			);
		}
	}
	return parts;
}

/** A rotating rangefinder with a forked yoke and two sighting tubes. */
function director(x: number, y: number, z: number, r: number): ModelPart[] {
	const parts: ModelPart[] = [
		cap('plating', x, y, z - 0.009, r, 0.017),
		cap('hull', x, y, z + 0.008, r * 0.69, 0.013),
		fit('nozzles', x, y, z + 0.02, 2 * r, 0.014, 0.024, { bevel: 0.004 }),
		fit('windows', x, y + 0.007, z + 0.027, r * 1.7, 0.004, 0.007, { surface: 'ports' })
	];
	for (const s of x ? [-1, 1] : [1]) {
		parts.push(
			fit('hull', x + s * r * 0.75, y, z + 0.013, 0.009, 0.025, 0.035),
			fit('trim', x + s * r * 0.75, y + 0.017, z + 0.041, 0.006, 0.049, 0.006)
		);
	}
	return parts;
}
