import type { SkinPart } from '$lib/types/orbitalVelocity';
import { block, GLASS, lathe, MIRROR, pair, ROUND, type ShipDesign } from './shipParts';
import { add, beam, blend, minus, unit, type Paint, type Point } from './solidParts';

type Span = [number, number];
type More = Partial<Omit<SkinPart, 'skin' | 'color'>>;

export const skin = (color: Paint, rows: Point[][], more: More = {}): SkinPart => ({
	color,
	skin: rows,
	...more
});

/** Even shares from 0 to 1. */
export const steps = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count);

/** A smooth curve through some points, at a share of the way from the first to the last. */
export function curve<T extends number[]>(points: T[], share: number): T {
	const at = share * (points.length - 1);
	const i = Math.min(points.length - 2, Math.floor(at));
	const t = at - i;
	const [a, b, c, d] = [-1, 0, 1, 2].map(
		(step) => points[Math.max(0, Math.min(points.length - 1, i + step))]
	);
	return b.map(
		(_, n) =>
			b[n] +
			(t * (c[n] - a[n])) / 2 +
			t * t * (a[n] - 2.5 * b[n] + 2 * c[n] - d[n] / 2) +
			t * t * t * ((d[n] - a[n]) / 2 + 1.5 * (b[n] - c[n]))
	) as T;
}

/** The hull from the nose back: y, half its width, its top, its waist and its underside. */
const HULL = [
	[1, 0, -0.008, -0.008, -0.008],
	[0.97, 0.034, 0.016, -0.018, -0.026],
	[0.93, 0.071, 0.041, -0.03, -0.042],
	[0.88, 0.114, 0.076, -0.045, -0.061],
	[0.81, 0.156, 0.108, -0.061, -0.095],
	[0.72, 0.189, 0.143, -0.074, -0.148],
	[0.6, 0.21, 0.174, -0.079, -0.183],
	[0.44, 0.228, 0.196, -0.077, -0.194],
	[0.26, 0.235, 0.2, -0.071, -0.194],
	[0.08, 0.225, 0.186, -0.063, -0.189],
	[-0.08, 0.194, 0.162, -0.049, -0.173],
	[-0.22, 0.152, 0.134, -0.033, -0.148],
	[-0.34, 0.107, 0.106, -0.017, -0.119],
	[-0.4, 0.077, 0.082, -0.008, -0.092],
	[-0.42, 0.05, 0.05, -0.004, -0.058]
];

const SLICES = steps(42).map((share) => curve(HULL, share));

/** The hull at a distance along it. */
function sliceAt(y: number): number[] {
	const i = Math.max(
		1,
		SLICES.findIndex((slice) => slice[0] <= y)
	);
	const [front, back] = [SLICES[i - 1], SLICES[i]];
	const share = (front[0] - y) / (front[0] - back[0]);
	return front.map((value, n) => blend(value, back[n], share));
}

/** A spot on the hull, `lift` above it. The angle is 0 on the right at the waist, and goes up and over. */
function onHull(y: number, angle: number, lift = 0): Point {
	const [, width, top, waist, under] = sliceAt(y);
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	const tall = s < 0 ? waist - under : top - waist;
	return [(width + lift) * c, y, waist + (tall + lift) * s];
}

/** A spot on the right side of the hull, at a height. */
function onSide(y: number, z: number, lift: number): Point {
	const [, , top, waist] = sliceAt(y);
	return onHull(y, Math.asin(Math.max(-1, Math.min(1, (z - waist) / (top - waist)))), lift);
}

/** A round piece lying on both sides of the hull. */
const spot = (color: Paint, y: number, z: number, r: number, lift: number, more: More = {}) =>
	skin(
		color,
		[0, 0.5, 1].map((out) =>
			steps(16).map((turn) => {
				const angle = turn * Math.PI * 2;
				return onSide(y + Math.cos(angle) * r * out, z - Math.sin(angle) * r * out, lift);
			})
		),
		{ ...MIRROR, ...more }
	);

/** A piece on both sides of the hull, between two distances along it and two heights over the waist. */
const panel = (color: Paint, [back, front]: Span, [low, high]: Span, lift: number) =>
	skin(
		color,
		steps(6).map((share) => {
			const y = blend(front, back, share);
			const waist = sliceAt(y)[3];
			return steps(5).map((up) => onSide(y, waist + blend(low, high, up), lift));
		}),
		MIRROR
	);

/** A piece turned around an upright line, its radius given at each height from the top down. */
export const turned = (color: Paint, [x, y]: Span, profile: Span[], more?: More) =>
	skin(
		color,
		profile.map(([r, z]) =>
			steps(24).map((turn): Point => {
				const angle = turn * Math.PI * 2;
				return [x + Math.cos(angle) * r, y - Math.sin(angle) * r, z];
			})
		),
		more
	);

/** Slices of a rounded blade between two edges, `thick` out to each side of its middle. */
export function blade(front: Point[], back: Point[], thick: (share: number) => number, count = 26) {
	const middle = (share: number) =>
		add(curve(front, share), minus(curve(back, share), curve(front, share)), 0.5);
	return steps(count).map((share): Point[] => {
		const at = middle(share);
		const reach = minus(curve(front, share), at);
		const along = unit(minus(middle(Math.min(1, share + 0.01)), middle(Math.max(0, share - 0.01))));
		const side = unit([
			along[1] * reach[2] - along[2] * reach[1],
			along[2] * reach[0] - along[0] * reach[2],
			along[0] * reach[1] - along[1] * reach[0]
		]);
		return steps(16).map((turn) => {
			const angle = turn * Math.PI * 2;
			return add(add(at, reach, Math.cos(angle)), side, Math.sin(angle) * thick(share));
		});
	});
}

/** A glowing red point with a collar, at the end of a fin. */
const tip = ([x, y, z]: Point, length: number, more: More = {}) => [
	lathe(
		'otherCrates',
		[x, z],
		[
			[y - 0.012, 0.014],
			[y + 0.008, 0.017],
			[y + 0.02, 0.013]
		],
		more
	),
	lathe(
		'leftLight',
		[x, z],
		[
			[y - length, 0],
			[y - length * 0.5, 0.009],
			[y - 0.01, 0.0125]
		],
		{ light: 'steady', ...more }
	)
];

/** Where the windscreen is at an angle around the hull, from its front edge to its back. It sweeps back at the sides. */
const windscreen = (angle: number, share: number) =>
	0.905 - 0.09 * Math.abs(Math.cos(angle)) ** 2.2 - 0.085 * share;

/** Part of the windscreen between two angles, `trim` in from its front and back edges. */
const pane = (color: Paint, [from, to]: Span, trim: number, lift: number, more?: More) =>
	skin(
		color,
		[0, 0.33, 0.67, 1].map((share) =>
			steps(10).map((turn) => {
				const angle = blend(from, to, turn);
				return onHull(windscreen(angle, blend(trim, 1 - trim, share)), angle, lift);
			})
		),
		more
	);

/** The almond shape on the hull that the tail fin grows out of. */
const tailFoot = (grow: number, lift: number) =>
	steps(16).map((share) => {
		const y = blend(0.085 + grow, -0.38 - grow * 0.2, share);
		const reach = (0.04 + grow) * Math.sin(Math.PI * (share * 0.88 + 0.015)) ** 0.7;
		const lean = Math.min(1.5, reach / sliceAt(y)[1]);
		return steps(8).map((turn) => onHull(y, Math.PI / 2 + lean * (turn * 2 - 1), lift));
	});

const TURRET: Span = [0, 0.405];

/** A ring of six jets around one, and six more around those. */
const JETS: Span[] = [
	[0, 0],
	...Array.from({ length: 12 }, (_, i): Span => {
		const [r, angle] = i < 6 ? [0.036, (i * Math.PI) / 3] : [0.064, ((i + 0.5) * Math.PI) / 3];
		return [Math.cos(angle) * r, Math.sin(angle) * r];
	})
];

export const PARCEL: ShipDesign = {
	id: 'parcel',
	name: 'Parcel Comet',
	maker: 'vey',
	tier: 3,
	special: true,
	description:
		'A delivery ship from a small and badly run courier firm. It gets there, more or less, with more or less of the parcel.',
	model: {
		colors: {
			hull: [0.012, 0.2, 0.078],
			plating: [0.005, 0.055, 0.032],
			nozzles: [0.03, 0.035, 0.06],
			glass: [0.3, 0.52, 0.56],
			windows: [0.05, 0.16, 1],
			crates: [0.5, 0.025, 0.015],
			otherCrates: [0.3, 0.19, 0.08]
		},
		details: {},
		build: () => {
			const half = (from: number, to: number) =>
				SLICES.map(([y]) => steps(24).map((share) => onHull(y, blend(from, to, share))));
			const waistline = (lift: number) =>
				SLICES.map(([y, width, , waist]): Point => [width, y, waist + lift]);
			const taper = (share: number) => blend(0.034, 0.01, share);
			return {
				parts: [
					skin('hull', half(0, Math.PI)),
					skin('hull', half(Math.PI, Math.PI * 2)),
					skin(
						'crates',
						blade(waistline(0.011), waistline(-0.011), () => 0.011, 42),
						MIRROR
					),

					// The windscreen, with a frame around its five panes.
					pane('plating', [0.2, Math.PI - 0.2], -0.12, 0.005),
					...steps(4).map((share) => {
						const middle = blend(0.5, Math.PI - 0.5, share);
						return pane('glass', [middle - 0.235, middle + 0.235], 0.06, 0.009, GLASS);
					}),
					...[0.69, 0.6, 0.45, 0.28].flatMap((y) => [
						spot('plating', y, 0.05, 0.027, 0.005),
						spot('glass', y, 0.05, 0.019, 0.009, GLASS)
					]),

					// A door and a long grille on each side.
					panel('otherCrates', [0.07, 0.13], [0.012, 0.118], 0.006),
					panel('plating', [0.084, 0.121], [0.072, 0.106], 0.009),
					panel('otherCrates', [-0.27, 0], [0.012, 0.108], 0.006),
					...steps(12).map((share) => {
						const y = blend(-0.255, -0.015, share);
						return panel('nozzles', [y - 0.0055, y + 0.0055], [0.022, 0.098], 0.009);
					}),

					// The tail fin, which sweeps back far past the engine.
					skin('otherCrates', tailFoot(0.014, 0.005)),
					skin(
						'plating',
						blade(
							[
								[0, 0.06, 0.15],
								[0, -0.055, 0.238],
								[0, -0.165, 0.298],
								[0, -0.3, 0.334],
								[0, -0.47, 0.35],
								[0, -0.68, 0.362],
								[0, -0.92, 0.38]
							],
							[
								[0, -0.33, 0.06],
								[0, -0.352, 0.15],
								[0, -0.385, 0.213],
								[0, -0.455, 0.255],
								[0, -0.578, 0.292],
								[0, -0.742, 0.328],
								[0, -0.92, 0.358]
							],
							taper
						)
					),
					...tip([0, -0.92, 0.369], 0.08),

					// Two fins curving out and down, which it also stands on.
					skin(
						'otherCrates',
						blade(
							[
								[0.07, 0.115, -0.13],
								[0.121, 0.09, -0.178]
							],
							[
								[0.07, -0.24, -0.07],
								[0.121, -0.238, -0.108]
							],
							() => 0.042,
							4
						),
						MIRROR
					),
					skin(
						'plating',
						blade(
							[
								[0.075, 0.1, -0.13],
								[0.155, 0.045, -0.212],
								[0.205, -0.035, -0.283],
								[0.245, -0.13, -0.345],
								[0.272, -0.24, -0.381],
								[0.283, -0.355, -0.382],
								[0.28, -0.48, -0.352]
							],
							[
								[0.075, -0.23, -0.085],
								[0.15, -0.226, -0.168],
								[0.195, -0.237, -0.23],
								[0.229, -0.264, -0.277],
								[0.253, -0.312, -0.309],
								[0.268, -0.388, -0.326],
								[0.276, -0.48, -0.33]
							],
							taper
						),
						MIRROR
					),
					...tip([0.278, -0.48, -0.341], 0.08, MIRROR),

					// The saucer on top, which the turret stands on.
					turned('plating', TURRET, [
						[0, 0.232],
						[0.06, 0.23],
						[0.092, 0.216],
						[0.112, 0.196],
						[0.112, 0.17]
					]),
					turned('otherCrates', TURRET, [
						[0, 0.252],
						[0.04, 0.25],
						[0.054, 0.242],
						[0.058, 0.226]
					]),
					turned(
						'glass',
						TURRET,
						steps(6).map((share): Span => {
							const angle = (share * Math.PI) / 2;
							return [0.034 * Math.sin(angle), 0.246 + 0.032 * Math.cos(angle)];
						}),
						GLASS
					),

					beam('otherCrates', [0, 0.43, 0.256], [0, 0.55, 0.292], 0.009, 0.007, {
						surface: undefined
					}),
					beam('plating', [0, 0.54, 0.289], [0, 0.575, 0.2995], 0.012),

					// One big engine bell, full of small jets.
					lathe(
						'otherCrates',
						[0, 0],
						[
							[-0.5, 0.082],
							[-0.488, 0.093],
							[-0.465, 0.095],
							[-0.435, 0.085],
							[-0.4, 0.062],
							[-0.37, 0.05]
						]
					),
					lathe(
						'nozzles',
						[0, 0],
						[
							[-0.506, 0.078],
							[-0.49, 0.08]
						]
					),
					...JETS.flatMap(([x, z]) => [
						block('nozzles', [x, -0.512, z], [0.031, 0.026, 0.031], ROUND),
						lathe(
							'windows',
							[x, z],
							[
								[-0.532, 0],
								[-0.529, 0.007],
								[-0.522, 0.0115],
								[-0.51, 0.012]
							],
							{ light: 'steady' }
						)
					])
				],
				engines: [{ at: [0, -0.5075, 0], radius: 0.075 }],
				hardpoints: {
					guns: pair(0.1, 0.78, -0.09),
					turrets: [[...TURRET, 0.25]]
				}
			};
		}
	}
};
