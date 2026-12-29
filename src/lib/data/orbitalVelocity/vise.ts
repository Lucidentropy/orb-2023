import type { ModelPart } from '$lib/types/orbitalVelocity';
import { capitalDrive } from './capitalParts';
import { design } from './catalogKit';
import { dice, hose, LIT, near, nearBoth, steps } from './hullForms';
import { belly, type Span } from './kitParts';
import { CARGO, manifest, stow, type Slot } from './loads';
import { block, mast, MIRROR, type ShipDesign } from './shipParts';
import { beam, blend, solid, type More, type Paint, type Point } from './solidParts';
import { panes, sectionAt, type Section } from './structures';

/** How many model units a meter is. */
const M = 1 / 280;

/** How much of a body's width and height its cut corners take: inboard, outboard, above and below. */
type Cut = [inner: number, outer: number, up: number, down: number];

/** The faces of a body, clockwise as seen from its stern. */
const [TOP, SLOPE, SIDE, , UNDER, , INSIDE, INSLOPE] = [0, 1, 2, 3, 4, 5, 6, 7];

const JAW: Section[] = [
	[0.975, 0.285, 0.385, -0.12, 0.02],
	[0.9, 0.262, 0.43, -0.17, 0.075],
	[0.12, 0.262, 0.456, -0.185, 0.09],
	[-0.08, 0.262, 0.47, -0.19, 0.1],
	[-0.2, 0.275, 0.455, -0.16, 0.085],
	[-0.25, 0.3, 0.43, -0.12, 0.06]
];
const BODY: Section[] = [
	[0, -0.19, 0.19, -0.12, 0.125],
	[-0.12, -0.225, 0.225, -0.19, 0.155],
	[-0.3, -0.262, 0.262, -0.2, 0.16],
	[-0.66, -0.272, 0.272, -0.2, 0.16],
	[-0.86, -0.252, 0.252, -0.17, 0.13]
];
const HUMP: Section[] = [
	[0.1, -0.17, 0.17, 0.148, 0.222],
	[0.02, -0.212, 0.212, 0.145, 0.25],
	[-0.24, -0.218, 0.218, 0.14, 0.262],
	[-0.4, -0.165, 0.165, 0.14, 0.225]
];
/** The two hoods on either side of the bridge. */
const HOOD: Section[] = [
	[0.235, 0.112, 0.176, 0.158, 0.19],
	[0.18, 0.098, 0.204, 0.15, 0.222],
	[0.02, 0.094, 0.216, 0.148, 0.262],
	[-0.08, 0.1, 0.205, 0.148, 0.262]
];
/** The hood over the main engines. */
const COWL: Section[] = [
	[-0.82, -0.264, 0.264, 0.03, 0.142],
	[-0.965, -0.242, 0.242, 0.03, 0.115]
];
const POD: Section[] = [
	[-0.35, 0.318, 0.438, -0.105, 0.045],
	[-0.42, 0.302, 0.462, -0.135, 0.085],
	[-0.7, 0.302, 0.462, -0.13, 0.08],
	[-0.86, 0.322, 0.438, -0.1, 0.045]
];

/** A hard-edged body that armor, seams and machinery can be laid on, face by face. */
export function hulk(rows: Section[], [inner, outer, up, down]: Cut) {
	const ring = (y: number): Point[] => {
		const [, l, r, b, t] = sectionAt(rows, y);
		const [w, h] = [r - l, t - b];
		return [
			[l + w * inner, y, t],
			[r - w * outer, y, t],
			[r, y, t - h * up],
			[r, y, b + h * down],
			[r - w * outer * 0.6, y, b],
			[l + w * inner, y, b],
			[l, y, b + h * down],
			[l, y, t - h * up]
		];
	};
	const spot = (face: number, y: number, share: number, lift = 0): Point => {
		const loop = ring(y);
		const [a, b] = [loop[face], loop[(face + 1) % 8]];
		const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
		const size = Math.hypot(dx, dz) || 1;
		return [
			blend(a[0], b[0], share) - (dz / size) * lift,
			y,
			blend(a[2], b[2], share) + (dx / size) * lift
		];
	};
	const width = (face: number, y: number) => {
		const [a, b] = [spot(face, y, 0), spot(face, y, 1)];
		return Math.hypot(b[0] - a[0], b[2] - a[2]);
	};
	const loopOn = (face: number, [aft, fore]: Span, [from, to]: Span, lift: number): Point[] => [
		spot(face, aft, from, lift),
		spot(face, fore, from, lift),
		spot(face, fore, to, lift),
		spot(face, aft, to, lift)
	];
	const body = (color: Paint, mirror = true): ModelPart[] =>
		rows
			.slice(1)
			.map(([y], i) => solid(color, ring(y), ring(rows[i][0]), { mirror, surface: undefined }));
	/** A flat piece on a face, between two distances along the ship and two shares across it. */
	const panel = (
		color: Paint,
		face: number,
		ys: Span,
		shares: Span,
		height: number | Span,
		more: More = MIRROR
	): ModelPart => {
		const [low, high] = typeof height === 'number' ? [-0.003, height] : height;
		return solid(color, loopOn(face, ys, shares, low), loopOn(face, ys, shares, high), {
			surface: undefined,
			...more
		});
	};
	/** A slab of cast armor, with edges cut at an angle. */
	const slab = (
		color: Paint,
		face: number,
		[aft, fore]: Span,
		[from, to]: Span,
		thick: number,
		more: More = MIRROR
	): ModelPart => {
		const edge = thick * 0.7;
		const inset = edge / (width(face, (aft + fore) / 2) || 1);
		return solid(
			color,
			loopOn(face, [aft, fore], [from, to], -0.003),
			loopOn(face, [aft + edge, fore - edge], [from + inset, to - inset], thick),
			{ surface: undefined, ...more }
		);
	};
	/** Rows of slabs with dark seams between them, thinner plates on top and bolts in their corners. */
	const cladding = (
		seed: number,
		face: number,
		stops: number[],
		shares: number[],
		thick = 0.006
	): ModelPart[] => {
		const random = dice(seed);
		return stops.slice(1).flatMap((end, i) =>
			shares.slice(1).flatMap((to, n): ModelPart[] => {
				const wide = width(face, (end + stops[i]) / 2) || 1;
				const [aft, fore] = [Math.min(end, stops[i]) + 0.0016, Math.max(end, stops[i]) - 0.0016];
				const [a, b] = [shares[n] + 0.0016 / wide, to - 0.0016 / wide];
				const pick = random();
				const color: Paint = pick < 0.12 ? 'plating' : pick < 0.14 ? 'trim' : 'hull';
				const on = (long: number) => blend(aft, fore, long);
				const over = (share: number) => blend(a, b, share);
				const [cut, flip] = [0.35 + random() * 0.3, random() < 0.5];
				const across = (b - a) * wide;
				const bolt = 0.0032;
				return [
					slab(color, face, [aft, fore], [a, b], thick),
					// A thinner plate over part of it, with a scribed line beside it.
					...(across > 0.03
						? [
								slab(
									color,
									face,
									flip ? [on(0.1), on(cut)] : [on(cut + 0.06), on(0.9)],
									[over(0.12), over(0.88)],
									thick + 0.0022,
									nearBoth
								),
								panel(
									'nozzles',
									face,
									flip ? [on(cut + 0.03), on(cut + 0.03) + 0.0015] : [on(cut), on(cut) + 0.0015],
									[over(0.1), over(0.9)],
									thick + 0.0005,
									nearBoth
								)
							]
						: []),
					// The rest of it: a grate, two small covers or a run of ribs.
					...(across > 0.03
						? ((): ModelPart[] => {
								const rest: Span = flip ? [cut + 0.08, 0.9] : [0.1, cut - 0.05];
								const at = (share: number) => on(blend(rest[0], rest[1], share));
								const kind = Math.floor(random() * 3);
								if (kind === 0)
									return [
										panel(
											'plating',
											face,
											[at(0.1), at(0.9)],
											[over(0.14), over(0.46)],
											thick + 0.0008,
											nearBoth
										),
										...steps(5).map((step) =>
											panel(
												'nozzles',
												face,
												[at(0.16 + step * 0.62), at(0.22 + step * 0.62)],
												[over(0.17), over(0.43)],
												thick + 0.0018,
												nearBoth
											)
										),
										slab(
											color,
											face,
											[at(0.1), at(0.9)],
											[over(0.54), over(0.86)],
											thick + 0.0016,
											nearBoth
										)
									];
								if (kind === 1)
									return [0.14, 0.52].map((share, m) =>
										slab(
											m === Number(flip) ? 'trim' : color,
											face,
											[at(0.18), at(m === Number(flip) ? 0.5 : 0.85)],
											[over(share), over(share + 0.32)],
											thick + 0.0018,
											nearBoth
										)
									);
								return steps(3).map((step) =>
									panel(
										step === 1 ? 'crates' : 'plating',
										face,
										[at(0.08), at(0.92)],
										[over(0.16 + step * 0.64), over(0.2 + step * 0.64)],
										thick + 0.0022,
										nearBoth
									)
								);
							})()
						: []),
					...[on(0.045), on(0.955)].flatMap((y) =>
						[over(0.06), over(0.94)].map((share) =>
							panel(
								'trim',
								face,
								[y - bolt / 2, y + bolt / 2],
								[share - bolt / wide / 2, share + bolt / wide / 2],
								thick + 0.0016,
								nearBoth
							)
						)
					)
				];
			})
		);
	};
	/** Machinery bolted on along a face, wherever `taken` says there's room. */
	const fixtures = (
		seed: number,
		face: number,
		[aft, fore]: Span,
		[from, to]: Span,
		count: number,
		foot = 0.006,
		taken: (y: number) => boolean = () => false
	): ModelPart[] => {
		const random = dice(seed);
		return Array.from({ length: count }, (_, i): ModelPart[] => {
			const y = blend(aft, fore, (i + 0.25 + random() * 0.5) / count);
			const share = blend(from, to, random());
			const kind = Math.floor(random() * 6);
			if (taken(y)) return [];
			const wide = width(face, y);
			const put = (
				color: Paint,
				[along, over]: Span,
				[long, broad]: Span,
				[low, high]: Span,
				more: More = nearBoth
			) =>
				panel(
					color,
					face,
					[y + along - long / 2, y + along + long / 2],
					[share + (over - broad / 2) / wide, share + (over + broad / 2) / wide],
					[foot + low, foot + high],
					more
				);
			const lit = { ...nearBoth, ...LIT };
			switch (kind) {
				case 0: // A vent with slats in a frame.
					return [
						put('nozzles', [0, 0], [0.042, 0.026], [-0.004, 0.0015]),
						...[-0.0145, 0.0145].map((over) => put('trim', [0, over], [0.046, 0.003], [0, 0.0045])),
						...steps(5).map((step) =>
							put('plating', [-0.0175 + step * 0.035, 0], [0.0035, 0.026], [0.001, 0.004])
						)
					];
				case 1: // A hatch with hinges and a lamp over it.
					return [
						put('plating', [0, 0], [0.026, 0.026], [-0.002, 0.0025]),
						put('hull', [0, 0], [0.02, 0.02], [0.0025, 0.0045]),
						...[-0.006, 0.006].map((over) =>
							put('trim', [-0.011, over], [0.005, 0.004], [0.0025, 0.0062])
						),
						put('trim', [0.005, 0], [0.002, 0.009], [0.0045, 0.0065]),
						put('windows', [0.0155, 0], [0.002, 0.007], [-0.001, 0.003], lit)
					];
				case 2: // Pipes under clamps, from box to box.
					return [
						...[-0.0065, 0, 0.0065].map((over) =>
							put(over ? 'trim' : 'crates', [0, over], [0.07, 0.0036], [0.001, 0.005])
						),
						...[-0.018, 0.018].map((along) =>
							put('nozzles', [along, 0], [0.004, 0.022], [-0.001, 0.0065])
						),
						...[-0.036, 0.036].map((along) =>
							put('plating', [along, 0], [0.012, 0.025], [-0.002, 0.009])
						)
					];
				case 3: // Switchgear: three boxes of different heights.
					return [
						put('plating', [0, 0], [0.034, 0.028], [-0.002, 0.0025]),
						put('trim', [-0.008, 0.005], [0.013, 0.013], [0.0025, 0.011]),
						put('hull', [0.008, 0.006], [0.012, 0.011], [0.0025, 0.0075]),
						put('nozzles', [0, -0.0085], [0.028, 0.006], [0.0025, 0.0055]),
						put('windows', [0.0002, 0.006], [0.0012, 0.008], [0.005, 0.009], {
							...nearBoth,
							light: 'blips'
						})
					];
				case 4: // A heat exchanger on a bed.
					return [
						put('nozzles', [0, 0], [0.044, 0.024], [-0.002, 0.003]),
						...steps(8).map((step) =>
							put('trim', [-0.018 + step * 0.036, 0], [0.0018, 0.02], [0.003, 0.0095])
						),
						...[-0.0115, 0.0115].map((over) => put('hull', [0, over], [0.046, 0.0028], [0, 0.0075]))
					];
				default: // Two lifting eyes with a spreader between them.
					return [
						...[-0.013, 0.013].flatMap((along) => [
							put('plating', [along, 0], [0.012, 0.016], [-0.002, 0.003]),
							put('crates', [along, 0], [0.0045, 0.008], [0.003, 0.011])
						]),
						put('trim', [0, 0], [0.022, 0.003], [0.006, 0.0085])
					];
			}
		}).flat();
	};
	return { ring, spot, width, body, panel, slab, cladding, fixtures };
}

/** Keeps machinery off a painted band. */
const clearOf = (band: number, room: number) => (y: number) => Math.abs(y - band) < room;

/** A handrail along a line of points, on posts. */
export const railing = (points: Point[], high = 0.0085, more: More = nearBoth) => {
	const top = points.map(([x, y, z]): Point => [x, y, z + high]);
	return points.flatMap((point, i) => [
		beam('trim', point, top[i], 0.0011, 0.0011, more),
		...(i
			? [
					beam('trim', top[i - 1], top[i], 0.0012, 0.0012, more),
					beam(
						'trim',
						[points[i - 1][0], points[i - 1][1], points[i - 1][2] + high / 2],
						[point[0], point[1], point[2] + high / 2],
						0.0008,
						0.0008,
						more
					)
				]
			: [])
	]);
};

/** A flat-sided drum lying across the ship or standing up, between two distances along its axis. */
function drumOn(
	color: Paint,
	axis: 0 | 2,
	[x, y, z]: Point,
	[a, ra]: Span,
	[b, rb]: Span,
	more: More = MIRROR,
	sides = 16
): ModelPart {
	const loop = (along: number, r: number): Point[] =>
		Array.from({ length: sides }, (_, n) => {
			const turn = ((n + 0.5) / sides) * Math.PI * 2;
			const [u, v] = [Math.cos(turn) * r, Math.sin(turn) * r];
			return axis ? [x + u, y + v, z + along] : [x + along, y + u, z + v];
		});
	return solid(color, loop(a, ra), loop(b, rb), { surface: undefined, ...more });
}

/** Where the vaults stand between the jaws, from the stern forward, and how long and wide each is. */
const VAULT = { first: 0.105, pitch: 0.176, long: 0.166, wide: 0.205, low: -0.165, high: 0.115 };
const VAULTS = 5;

/** One of the vaults in the jaws, cast like an ingot. A hot one still glows through its lid. */
function vault(i: number, paint?: Paint, hot = i === 1 || i === 4): ModelPart[] {
	const y = VAULT.first + i * VAULT.pitch;
	const { long, wide, low, high } = VAULT;
	const color: Paint = paint ?? (i % 2 ? 'otherCrates' : 'crates');
	const half = long / 2;
	/** Its outline from above at some height, with cut corners. */
	const loop = (w: number, l: number, z: number, cut = 0.022): Point[] => [
		[-w + cut, y - l, z],
		[w - cut, y - l, z],
		[w, y - l + cut, z],
		[w, y + l - cut, z],
		[w - cut, y + l, z],
		[-w + cut, y + l, z],
		[-w, y + l - cut, z],
		[-w, y - l + cut, z]
	];
	const layer = (
		paint: Paint,
		a: [number, number, number],
		b: [number, number, number],
		more = {}
	) => solid(paint, loop(...a), loop(...b), { surface: undefined, ...more });
	const shoulder = high - 0.05;
	const lid = high + 0.012;
	return [
		layer(
			'plating',
			[wide * 0.94, half * 0.94, low - 0.012],
			[wide * 0.94, half * 0.94, low + 0.02]
		),
		layer(color, [wide * 0.96, half * 0.97, low], [wide, half, -0.03]),
		layer('nozzles', [wide * 0.985, half * 0.985, -0.03], [wide * 0.985, half * 0.985, -0.02]),
		layer(color, [wide, half, -0.02], [wide * 0.985, half * 0.985, shoulder]),
		layer(color, [wide * 0.985, half * 0.985, shoulder], [wide * 0.84, half * 0.78, high]),
		layer(
			'plating',
			[wide * 0.76, half * 0.68, high - 0.002],
			[wide * 0.76, half * 0.68, high + 0.004]
		),
		layer(color, [wide * 0.72, half * 0.62, high + 0.004], [wide * 0.7, half * 0.58, lid]),
		// Straps over the whole of it, with a shackle where each crosses the lid.
		...[0.36, 0.0].flatMap((share): ModelPart[] => {
			const x = wide * share;
			const rest = x ? MIRROR : {};
			const wideness = 0.018;
			const strap = (from: Point, to: Point) =>
				solid(
					'trim',
					[
						[from[0] - wideness / 2, from[1], from[2] - 0.004],
						[from[0] + wideness / 2, from[1], from[2] - 0.004],
						[to[0] + wideness / 2, to[1], to[2] - 0.004],
						[to[0] - wideness / 2, to[1], to[2] - 0.004]
					],
					[
						[from[0] - wideness / 2, from[1], from[2] + 0.004],
						[from[0] + wideness / 2, from[1], from[2] + 0.004],
						[to[0] + wideness / 2, to[1], to[2] + 0.004],
						[to[0] - wideness / 2, to[1], to[2] + 0.004]
					],
					rest
				);
			return [-1, 1].flatMap((end) => [
				strap([x, y + end * half * 0.985, shoulder], [x, y + end * half * 0.78, high]),
				strap([x, y + end * half * 0.79, high], [x, y + end * half * 0.6, high + 0.002]),
				block('trim', [x, y + end * (half + 0.0005), -0.05], [wideness, 0.004, 0.22], rest),
				block('plating', [x, y + end * half * 0.64, lid], [0.024, 0.012, 0.014], rest),
				block('crates', [x, y + end * half * 0.64, lid + 0.008], [0.008, 0.005, 0.01], {
					...rest,
					...near
				})
			]);
		}),
		// The lid: slots that show the heat, or a wheel that locks it.
		...(hot
			? steps(4).flatMap((share) => {
					const x = blend(-0.62, 0.62, share) * wide * 0.7;
					return [
						block('nozzles', [x, y, lid], [0.03, half * 0.72, 0.005]),
						...steps(3).map((step) =>
							block(
								'windows',
								[x, y + (step - 0.5) * half * 0.56, lid + 0.0015],
								[0.022, 0.007, 0.004],
								LIT
							)
						)
					];
				})
			: [
					drumOn('plating', 2, [0, y, lid], [-0.002, 0.034], [0.006, 0.032], {}),
					drumOn('trim', 2, [0, y, lid], [0.006, 0.025], [0.01, 0.023], {}),
					...[0, 1, 2].map((n) => {
						const turn = (n / 3) * Math.PI;
						const [c, s] = [Math.cos(turn) * 0.03, Math.sin(turn) * 0.03];
						return beam(
							'crates',
							[-c, y - s, lid + 0.011],
							[c, y + s, lid + 0.011],
							0.0022,
							0.0022,
							near
						);
					}),
					...[0.5, 0.72].map((share) =>
						block('nozzles', [wide * share, y, lid], [0.02, half * 0.6, 0.004], nearBoth)
					)
				]),
		// Skids to stand on, and the seams, vents and pipes of the lid.
		...[0.28, 0.72].map((share) =>
			block('trim', [wide * share, y, low - 0.016], [0.022, long * 0.86, 0.012], MIRROR)
		),
		...[-0.3, 0, 0.3].map((share) =>
			block('plating', [0, y + long * share, low - 0.014], [wide * 1.3, 0.01, 0.008], near)
		),
		...[-1, 1].flatMap((end) => [
			// Sunken panels in the ends, between the straps, with ribs below them.
			...[0.18, 0.55, 0.74].flatMap((share, n) => [
				block(
					'nozzles',
					[wide * share, y + end * (half + 0.0005), 0.018],
					[0.03, 0.003, 0.05],
					nearBoth
				),
				block(
					'trim',
					[wide * share, y + end * (half + 0.002), 0.045],
					[0.034, 0.004, 0.003],
					nearBoth
				),
				block('windows', [wide * share, y + end * (half + 0.002), 0.03], [0.018, 0.002, 0.004], {
					...nearBoth,
					light: n ? 'steady' : 'blips'
				})
			]),
			...[0.09, 0.27, 0.45, 0.6, 0.75, 0.88].map((share) =>
				block(
					'plating',
					[wide * share, y + end * (half - 0.001), -0.095],
					[0.007, 0.006, 0.1],
					nearBoth
				)
			),
			block(
				'trim',
				[wide * 0.55, y + end * half * 0.52, lid + 0.002],
				[0.05, 0.003, 0.004],
				nearBoth
			),
			block(
				'plating',
				[wide * 0.43, y + end * half * 0.52, lid + 0.002],
				[0.008, 0.008, 0.007],
				nearBoth
			)
		]),
		// Lifting trunnions and castings on the corners.
		...[-1, 1].flatMap((end) => [
			block(
				'plating',
				[wide * 0.93, y + end * half * 0.72, shoulder + 0.012],
				[0.024, 0.026, 0.03],
				{
					...MIRROR,
					bevel: 0.003
				}
			),
			block(
				'trim',
				[wide * 0.93, y + end * half * 0.72, shoulder + 0.03],
				[0.013, 0.013, 0.01],
				nearBoth
			),
			block('nozzles', [wide * 0.99, y + end * half * 0.4, 0.03], [0.006, 0.03, 0.045], nearBoth)
		]),
		// Gauges down the shoulder.
		...steps(5).map((share, n) =>
			block(
				'windows',
				[wide * 0.925, y + (share - 0.5) * half * 0.8, shoulder + 0.023],
				[0.005, 0.004, 0.005],
				{
					...nearBoth,
					light: n % 3 ? 'steady' : 'blips'
				}
			)
		)
	];
}

function stacks(slot: Slot, i: number): ModelPart[] {
	const y = VAULT.first + i * VAULT.pitch;
	const { long, wide, low, high } = VAULT;
	const [columns, tiers] = slot.kind === 'hopper' ? [2, 1] : slot.random() < 0.4 ? [3, 2] : [4, 2];
	const [across, tall] = [(wide * 2) / columns, (high - low + 0.01) / tiers];
	return [
		block('plating', [0, y, low - 0.01], [wide * 1.98, long * 0.96, 0.018], { bevel: 0.003 }),
		...Array.from({ length: columns * tiers }, (_, n): ModelPart[] => {
			const [column, tier] = [n % columns, Math.floor(n / columns)];
			const paint = slot.random() < 0.6 ? slot.paint : tier ? 'hull' : 'otherCrates';
			if (tier === 1 && slot.random() < 0.18) return [];
			return stow(
				{ ...slot, paint },
				[(column + 0.5) * across - wide, y, low + (tier + 0.5) * tall],
				[across * 0.95, long * 0.94, tall * 0.96]
			);
		}).flat()
	];
}

const base = design(
	'vise',
	'Vise',
	'harrow',
	5,
	'Slots',
	'Two jaws with a ship behind them. Anything that fits in between is cargo, and Harrow has a loose idea of what fits. It was built to move furnaces from one side of Slagheap to the other without waiting for them to cool.',
	(k, e, _length, details) => {
		const { parts, box, link, station, grille, finish } = k;
		const jaw = hulk(JAW, [0.1, 0.42, 0.34, 0.2]);
		const body = hulk(BODY, [0.16, 0.16, 0.34, 0.3]);
		const hump = hulk(HUMP, [0.24, 0.24, 0.55, 0.1]);
		const hood = hulk(HOOD, [0.2, 0.3, 0.5, 0.1]);
		const cowl = hulk(COWL, [0.12, 0.12, 0.4, 0]);
		const pod = hulk(POD, [0.24, 0.3, 0.32, 0.26]);

		// The jaws: thick slabs outside, bare machinery on the side that holds the load.
		const lengths = [0.89, 0.76, 0.6, 0.46, 0.3, 0.14, -0.07];
		parts.push(
			...jaw.body('plating'),
			...jaw.cladding(21, TOP, lengths, [0, 0.5, 1], 0.008),
			...jaw.cladding(22, SLOPE, lengths, [0, 1], 0.009),
			...jaw.cladding(23, SIDE, lengths, [0.02, 0.56], 0.009),
			...jaw.cladding(24, SIDE, [0.89, 0.68, 0.38, 0.14, -0.07], [0.66, 0.98], 0.006),
			...jaw.cladding(25, TOP, [-0.085, -0.19], [0, 1], 0.006),
			...jaw.cladding(26, SLOPE, [-0.085, -0.19], [0, 1], 0.006),
			...jaw.cladding(27, SIDE, [-0.085, -0.19], [0.05, 0.95], 0.006),
			...jaw.cladding(28, SLOPE, [0.97, 0.905], [0, 1], 0.004),
			...jaw.cladding(29, TOP, [0.97, 0.905], [0, 1], 0.004),
			jaw.panel('nozzles', SIDE, [-0.06, 0.885], [0.57, 0.65], 0.002),
			jaw.panel('nozzles', INSIDE, [0, 0.89], [0.06, 0.94], 0.003),
			...steps(26).map((share, n) =>
				jaw.slab(
					n % 5 === 2 ? 'crates' : 'trim',
					INSIDE,
					[0.01 + share * 0.86, 0.022 + share * 0.86],
					[0.1, 0.9],
					0.01
				)
			),
			...steps(25).map((share) =>
				jaw.panel(
					'windows',
					INSIDE,
					[0.029 + share * 0.826, 0.036 + share * 0.826],
					[0.72, 0.84],
					0.004,
					{
						...MIRROR,
						...LIT
					}
				)
			),
			...jaw.fixtures(41, SLOPE, [0.16, 0.88], [0.25, 0.75], 17, 0.0085),
			...jaw.fixtures(42, SIDE, [-0.04, 0.88], [0.16, 0.44], 19, 0.0085, clearOf(0.033, 0.07)),
			...jaw.fixtures(43, TOP, [0.62, 0.86], [0.3, 0.7], 3, 0.0075),
			// Lit cabins along the seam between the upper and lower slabs.
			...steps(54)
				.filter((_, n) => n % 9 < 7)
				.map((share) =>
					jaw.panel(
						'windows',
						SIDE,
						[blend(-0.05, 0.87, share), blend(-0.05, 0.87, share) + 0.0075],
						[0.59, 0.63],
						0.0035,
						{ ...MIRROR, ...LIT }
					)
				)
		);
		// The upper part of the inner side shows over the load: cells between frames, under two rails.
		parts.push(
			jaw.panel('nozzles', INSLOPE, [0.0, 0.89], [0.04, 0.96], 0.002),
			...[0.16, 0.86].map((share) =>
				jaw.panel('hull', INSLOPE, [0.0, 0.89], [share - 0.05, share + 0.05], 0.008)
			),
			...steps(22).map((share) =>
				jaw.slab(
					'plating',
					INSLOPE,
					[0.004 + share * 0.872, 0.014 + share * 0.872],
					[0.06, 0.94],
					0.012
				)
			),
			...steps(21).flatMap((share, n) => {
				const y = 0.0165 + share * 0.832;
				const color: Paint = n % 4 === 1 ? 'otherCrates' : 'crates';
				return [
					jaw.panel(color, INSLOPE, [y + 0.003, y + 0.012], [0.26, 0.76], 0.0075),
					...[0.33, 0.69].map((up) =>
						jaw.panel(
							'trim',
							INSLOPE,
							[y + 0.0055, y + 0.0095],
							[up - 0.03, up + 0.03],
							0.0095,
							nearBoth
						)
					),
					jaw.panel('windows', INSLOPE, [y + 0.0165, y + 0.021], [0.42, 0.6], 0.004, {
						...MIRROR,
						light: n % 5 ? 'steady' : 'blips'
					})
				];
			}),
			...[0.7, 0.52, 0.34, 0.16, -0.04].map((aft, n) =>
				jaw.slab(
					n === 2 ? 'plating' : 'hull',
					UNDER,
					[aft + 0.002, aft + 0.178],
					[0.05, 0.95],
					0.005
				)
			),
			...jaw.fixtures(47, UNDER, [0, 0.86], [0.25, 0.75], 9, 0.0045)
		);
		// The owner's bands at the heel, and warning stripes at the tip.
		for (const y of [0.0, 0.042])
			parts.push(
				...[TOP, SLOPE].map((face) => jaw.panel('faction', face, [y, y + 0.024], [0, 1], 0.0128)),
				jaw.panel('faction', SIDE, [y, y + 0.024], [0, 0.56], 0.0138)
			);
		for (const n of [0, 1, 2, 3]) {
			const y = 0.8 + n * 0.022;
			const slant = 0.018;
			const strip = (face: number, from: number, to: number, start: number) => {
				const corner = (share: number, off: number, lift: number) =>
					jaw.spot(face, y + start + off + share * slant, share, lift);
				const loop = (lift: number) => [
					corner(from, 0, lift),
					corner(from, 0.011, lift),
					corner(to, 0.011, lift),
					corner(to, 0, lift)
				];
				return solid('nozzles', loop(-0.002), loop(0.0098), { ...MIRROR, surface: undefined });
			};
			parts.push(strip(SLOPE, 0.02, 0.98, 0), strip(SIDE, 0.03, 0.55, -0.006));
		}
		// Tips that hook in ahead of the load, with floodlights on them.
		parts.push(
			solid(
				'plating',
				[
					[0.165, 0.945, -0.15],
					[0.31, 0.945, -0.16],
					[0.31, 0.99, -0.12],
					[0.19, 0.985, -0.12]
				],
				[
					[0.165, 0.945, 0.03],
					[0.31, 0.945, 0.045],
					[0.31, 0.985, 0.01],
					[0.19, 0.98, 0.005]
				],
				MIRROR
			),
			...[-0.11, -0.065, -0.02].map((z) =>
				block('crates', [0.18, 0.945, z], [0.03, 0.022, 0.026], { ...MIRROR, bevel: 0.003 })
			),
			block('hull', [0.24, 0.962, 0.036], [0.11, 0.034, 0.014], { ...MIRROR, bevel: 0.004 }),
			// Armor, bolts and a striped edge on the front of the hooks.
			...[-0.128, -0.086, -0.044, -0.002].map((z, n) =>
				block(
					n % 2 ? 'nozzles' : 'hull',
					[0.25, 0.986 - Math.abs(z + 0.065) * 0.03, z],
					[0.1, 0.01, 0.034],
					{
						...MIRROR,
						bevel: 0.003
					}
				)
			),
			...[0.21, 0.29].flatMap((x) =>
				[-0.128, -0.044].map((z) => block('trim', [x, 0.991, z], [0.007, 0.004, 0.007], nearBoth))
			),
			...[0.205, 0.235, 0.265].flatMap((x) => [
				block('plating', [x, 0.968, 0.049], [0.022, 0.016, 0.014], { ...MIRROR, bevel: 0.002 }),
				block('windows', [x, 0.9768, 0.049], [0.016, 0.002, 0.009], { ...MIRROR, ...LIT })
			]),
			block('nozzles', [0.335, 0.976, -0.05], [0.07, 0.008, 0.075], MIRROR),
			...steps(4).map((share) =>
				block('trim', [0.335, 0.981, -0.08 + share * 0.06], [0.074, 0.005, 0.005], MIRROR)
			)
		);

		// The load, and the rams that hold it.
		const load = manifest(details, VAULTS, { own: 0.45 });
		for (let i = 0; i < VAULTS; i++) {
			const y = VAULT.first + i * VAULT.pitch;
			const slot = load[i];
			if (slot.aboard && slot.kind !== 'own') parts.push(...stacks(slot, i));
			else if (slot.aboard)
				parts.push(...(details.seed ? vault(i, slot.paint, slot.random() < 0.4) : vault(i)));
			for (const off of [-0.045, 0.045]) {
				const at: Point = [0.236, y + off, 0.0];
				parts.push(
					drumOn('trim', 0, at, [-0.022, 0.012], [0.03, 0.012], MIRROR, 10),
					drumOn('plating', 0, at, [0.004, 0.019], [0.03, 0.019], MIRROR, 10),
					drumOn('hull', 0, at, [0.008, 0.021], [0.013, 0.021], nearBoth, 10),
					block('plating', [0.211, y + off, 0], [0.012, 0.052, 0.06], { ...MIRROR, bevel: 0.003 })
				);
			}
			parts.push(
				block('plating', [0.236, y + VAULT.pitch / 2, 0.062], [0.05, 0.012, 0.005], nearBoth),
				block('windows', [0.216, y + VAULT.pitch / 2, 0.066], [0.004, 0.009, 0.004], {
					...nearBoth,
					...LIT
				})
			);
		}

		// A catwalk along the top of each jaw, inboard, with a ladder at every other slab.
		const walk = (y: number) => jaw.spot(TOP, y, 0.06, 0.0085);
		parts.push(
			...steps(24)
				.slice(1)
				.map((share) => {
					const [a, b] = [walk(blend(0.1, 0.88, share - 1 / 24)), walk(blend(0.1, 0.88, share))];
					return beam('trim', a, b, 0.006, 0.006, nearBoth, 0.25);
				}),
			...railing(steps(32).map((share) => jaw.spot(TOP, blend(0.1, 0.88, share), -0.02, 0.0085)))
		);

		// The body, with its slabs in larger pieces than the jaws'.
		const bays = [-0.04, -0.19, -0.33, -0.49, -0.66, -0.84];
		parts.push(
			...body.body('plating', false),
			...body.cladding(31, TOP, [-0.42, -0.54, -0.66, -0.84], [0.52, 0.76, 1], 0.007),
			...body.cladding(32, SLOPE, bays, [0, 1], 0.009),
			...body.cladding(33, SIDE, bays, [0.03, 0.97], 0.009),
			...body.fixtures(44, SLOPE, [-0.82, -0.36], [0.25, 0.75], 12, 0.0085, clearOf(-0.788, 0.045)),
			body.panel('faction', SLOPE, [-0.8, -0.776], [0, 1], 0.0138),
			body.panel('faction', TOP, [-0.8, -0.776], [0.5, 1], 0.0118),
			...hump.body('plating', false),
			...hump.cladding(34, TOP, [0.015, -0.11, -0.235, -0.385], [0.5, 0.72, 1], 0.007),
			...hump.cladding(35, SLOPE, [-0.03, -0.13, -0.235, -0.385], [0, 1], 0.009),
			...hump.fixtures(45, SLOPE, [-0.38, -0.04], [0.3, 0.7], 9, 0.0085, clearOf(-0.203, 0.045)),
			hump.panel('faction', SLOPE, [-0.215, -0.19], [0, 1], 0.0138),
			...hump.fixtures(48, TOP, [-0.37, -0.02], [0.66, 0.92], 7, 0.0075),
			...body.fixtures(49, TOP, [-0.82, -0.44], [0.8, 0.93], 6, 0.0075, clearOf(-0.788, 0.045)),
			...railing(steps(8).map((share) => hump.spot(TOP, blend(-0.37, -0.03, share), 0.985, 0.007))),
			// A walk down the middle of the hump, with hatches along it.
			hump.panel('plating', TOP, [-0.36, 0.0], [0.47, 0.53], 0.0085, near),
			...steps(3).map((share) =>
				block('trim', [0, blend(-0.13, -0.03, share), 0.266], [0.016, 0.014, 0.006], near)
			)
		);
		// Two hoods that reach out over the load, with the bridge sunk between them.
		parts.push(
			...hood.body('plating'),
			...hood.cladding(36, TOP, [0.225, 0.175, 0.085, -0.015], [0, 1], 0.006),
			...hood.cladding(37, SLOPE, [0.225, 0.175, 0.085, -0.015], [0, 1], 0.007),
			...hood.cladding(38, INSLOPE, [0.225, 0.175, 0.085], [0, 1], 0.004),
			block('nozzles', [0.144, 0.2355, 0.1725], [0.05, 0.004, 0.018], MIRROR),
			...[0.128, 0.144, 0.16].map((x) =>
				block('windows', [x, 0.238, 0.1725], [0.011, 0.003, 0.01], { ...MIRROR, ...LIT })
			),
			...railing(steps(7).map((share) => hood.spot(TOP, blend(0.0, 0.17, share), 0.95, 0.006)))
		);
		// The bridge: three decks of small panes that lean in as they go up.
		const wide = 0.09;
		const deck = 3.4 * M;
		for (const n of [0, 1, 2]) {
			const [y, z] = [0.212 - n * 0.016, 0.152 + n * 0.0215];
			const loop = (w: number, fore: number, high: number): Point[] => [
				[-w, -0.02, high],
				[-w, fore - 0.022, high],
				[-w * 0.7, fore, high],
				[w * 0.7, fore, high],
				[w, fore - 0.022, high],
				[w, -0.02, high]
			];
			parts.push(
				solid('hull', loop(wide, y, z), loop(wide, y - 0.004, z + 0.0185)),
				solid(
					'trim',
					loop(wide * 1.03, y + 0.004, z + 0.0185),
					loop(wide * 1.02, y + 0.001, z + 0.022)
				),
				...panes(
					[wide * 0.68, y - 0.0005, z + 0.004],
					[-wide * 0.68, y - 0.0005, z + 0.004],
					[0, -0.003, 0.0125],
					[Math.round((wide * 1.36) / deck / 0.7), 1],
					{ seed: 60 + n, dark: 0.14 }
				),
				...panes(
					[wide * 0.99, y - 0.021, z + 0.004],
					[wide * 0.72, y - 0.001, z + 0.004],
					[0, -0.003, 0.0125],
					[5, 1],
					{ seed: 70 + n, dark: 0.2, mirror: true }
				)
			);
		}
		box('hull', 0, 0.09, 0.224, 0.186, 0.17, 0.014, 0.003);
		box('plating', 0, 0.09, 0.233, 0.11, 0.12, 0.008, 0.002);
		grille(0, 0.085, 0.238, 0.08, 0.09);
		for (const x of [0.066, 0.081]) box('trim', x, 0.09, 0.232, 0.003, 0.15, 0.005, 0, true);

		// Hinges: a pin as thick as a house through each heel, held in forks above and below.
		const pin: Point = [0.352, -0.125, 0.11];
		for (const [z, way] of [
			[0.118, 1],
			[-0.2, -1]
		]) {
			const fork = (grow: number, high: number): Point[] =>
				[
					[0.19, -0.27],
					[0.19, -0.08],
					[0.33, -0.052],
					[0.392, -0.064],
					[0.424, -0.1],
					[0.424, -0.15],
					[0.392, -0.186],
					[0.3, -0.205]
				].map(([x, y]): Point => [0.31 + (x - 0.31) * grow, -0.14 + (y + 0.14) * grow, high]);
			parts.push(
				solid('plating', fork(1, z - 0.008 * way), fork(0.98, z + 0.012 * way), MIRROR),
				solid('hull', fork(0.86, z + 0.01 * way), fork(0.84, z + 0.018 * way), {
					...MIRROR,
					surface: undefined
				}),
				// Webs and hatches on the plate behind the pin.
				...[-0.115, -0.15, -0.185, -0.22].map((y) =>
					block('plating', [0.25, y, z + 0.0185 * way], [0.07, 0.006, 0.007], nearBoth)
				),
				...[-0.1325, -0.2025].flatMap((y) => [
					block('trim', [0.245, y, z + 0.018 * way], [0.03, 0.014, 0.005], nearBoth),
					block('crates', [0.272, y, z + 0.018 * way], [0.006, 0.014, 0.007], nearBoth)
				]),
				drumOn('nozzles', 2, [pin[0], pin[1], z], [0.012 * way, 0.054], [0.021 * way, 0.054]),
				drumOn('trim', 2, [pin[0], pin[1], z], [0.02 * way, 0.047], [0.03 * way, 0.044]),
				drumOn('plating', 2, [pin[0], pin[1], z], [0.03 * way, 0.032], [0.036 * way, 0.03]),
				drumOn(
					'crates',
					2,
					[pin[0], pin[1], z],
					[0.036 * way, 0.014],
					[0.044 * way, 0.012],
					MIRROR,
					6
				),
				...Array.from({ length: 12 }, (_, n) => {
					const turn = ((n + 0.5) / 12) * Math.PI * 2;
					return block(
						'nozzles',
						[pin[0] + Math.cos(turn) * 0.038, pin[1] + Math.sin(turn) * 0.038, z + 0.031 * way],
						[0.0045, 0.0045, 0.004],
						nearBoth
					);
				})
			);
		}
		// The cylinders that swing the jaws, from the body to the back of each heel.
		for (const z of [0.012, -0.068]) {
			const [from, to]: Point[] = [
				[0.262, -0.35, z],
				[0.365, -0.24, z]
			];
			parts.push(
				beam('plating', from, [0.318, -0.29, z], 0.017, 0.017, MIRROR),
				beam('trim', [0.31, -0.299, z], to, 0.01, 0.01, MIRROR),
				beam('plating', [0.346, -0.26, z], to, 0.021, 0.021, MIRROR),
				beam('crates', [0.311, -0.2975, z], [0.32, -0.2878, z], 0.0195, 0.0195, MIRROR)
			);
		}

		// Fans that cool the furnaces, one in each flank.
		const fan: Point = [0.272, -0.415, 0.035];
		parts.push(
			drumOn('plating', 0, fan, [-0.02, 0.062], [0.018, 0.058]),
			drumOn('trim', 0, fan, [0.016, 0.052], [0.021, 0.05]),
			drumOn('nozzles', 0, fan, [0.018, 0.044], [0.0225, 0.044]),
			drumOn('crates', 0, fan, [0.02, 0.011], [0.027, 0.008], MIRROR, 8),
			...Array.from({ length: 9 }, (_, n) => {
				const at = (turn: number, r: number): Point => [
					fan[0] + 0.0235,
					fan[1] + Math.cos(turn) * r,
					fan[2] + Math.sin(turn) * r
				];
				const turn = (n / 9) * Math.PI * 2;
				return beam('trim', at(turn, 0.011), at(turn + 0.5, 0.043), 0.0022, 0.0036, nearBoth);
			})
		);

		// Engine pods on short pylons.
		const podStops = [-0.425, -0.52, -0.61, -0.695];
		parts.push(
			...pod.body('plating'),
			...[TOP, SLOPE, SIDE, INSLOPE].flatMap((face, n) =>
				pod.cladding(51 + n, face, podStops, [0, 1], 0.007)
			),
			...[TOP, SLOPE, SIDE].flatMap((face, n) =>
				pod.cladding(56 + n, face, [-0.71, -0.785, -0.855], [0, 1], 0.005)
			),
			...pod.fixtures(46, SIDE, [-0.69, -0.43], [0.3, 0.7], 6, 0.0065, clearOf(-0.595, 0.04)),
			...[TOP, SLOPE, SIDE].map((face) =>
				pod.panel('faction', face, [-0.604, -0.586], [0, 1], 0.0118)
			),
			block('nozzles', [0.378, -0.352, -0.03], [0.104, 0.012, 0.11], MIRROR),
			...steps(5).map((share) =>
				block('trim', [0.378, -0.347, -0.075 + share * 0.09], [0.112, 0.01, 0.006], MIRROR)
			),
			...[-0.49, -0.66].flatMap((y) => [
				block('plating', [0.285, y, -0.01], [0.06, 0.07, 0.04], MIRROR),
				block('trim', [0.285, y, 0.013], [0.05, 0.02, 0.008], nearBoth),
				block('hull', [0.285, y, -0.038], [0.06, 0.05, 0.016], MIRROR)
			])
		);

		// The hooded stern.
		parts.push(
			...cowl.body('plating', false),
			...cowl.cladding(61, TOP, [-0.828, -0.888, -0.952], [0.5, 0.66, 0.83, 1], 0.006),
			...cowl.cladding(62, SLOPE, [-0.828, -0.888, -0.952], [0, 1], 0.006),
			...cowl.cladding(63, SIDE, [-0.828, -0.888, -0.952], [0, 1], 0.006),
			...cowl.fixtures(64, TOP, [-0.945, -0.835], [0.7, 0.92], 3),
			...cowl.fixtures(65, SLOPE, [-0.945, -0.835], [0.4, 0.6], 2),
			// Louvers over the engines.
			...steps(9).map((share) =>
				cowl.panel(
					'nozzles',
					TOP,
					[-0.94, -0.9],
					[0.515 + share * 0.13, 0.523 + share * 0.13],
					0.0095,
					nearBoth
				)
			),
			...[TOP, SLOPE, SIDE].map((face) =>
				cowl.panel('trim', face, [-0.9635, -0.9555], [face ? 0 : 0.5, 1], 0.0075)
			),
			block('hull', [0.25, -0.895, -0.035], [0.016, 0.135, 0.13], { ...MIRROR, bevel: 0.004 }),
			...steps(4).map((share) =>
				block('plating', [0.2585, -0.945 + share * 0.1, -0.035], [0.006, 0.01, 0.12], nearBoth)
			),
			block('nozzles', [0, -0.868, -0.015], [0.47, 0.02, 0.19]),
			block('plating', [0, -0.9, -0.105], [0.49, 0.13, 0.018], { bevel: 0.004 }),
			...steps(6).map((share) =>
				block('plating', [blend(-0.216, 0.216, share) + 0.0001, -0.88, -0.01], [0.008, 0.03, 0.18])
			),
			...steps(14).map((share) =>
				block('windows', [blend(-0.2, 0.2, share), -0.967, 0.085], [0.013, 0.003, 0.006], LIT)
			),
			block('nozzles', [0, -0.9655, 0.085], [0.44, 0.002, 0.014])
		);

		// Radiator blades on a mast, held up out of the way of the engines.
		for (const [y, reach, z] of [
			[-0.46, 0.215, 0.262],
			[-0.56, 0.165, 0.238]
		]) {
			const vane = (inner: number, outer: number, high: number): Point[] => [
				[0.03 + (reach - 0.03) * inner, y - 0.034 - inner * 0.02, z + inner * 0.05 + high],
				[0.03 + (reach - 0.03) * inner, y + 0.034 - inner * 0.02, z + inner * 0.05 + high],
				[0.03 + (reach - 0.03) * outer, y + 0.03 - outer * 0.02, z + outer * 0.05 + high],
				[0.03 + (reach - 0.03) * outer, y - 0.034 - outer * 0.02, z + outer * 0.05 + high]
			];
			parts.push(
				block('plating', [0, y, (z + 0.15) / 2], [0.05, 0.05, z - 0.15], { bevel: 0.006 }),
				block('hull', [0, y, z], [0.074, 0.06, 0.026], { bevel: 0.006 }),
				block('crates', [0, y, z + 0.0145], [0.03, 0.03, 0.006]),
				solid('trim', vane(0, 1, -0.003), vane(0, 1, 0.003), MIRROR),
				...steps(6)
					.slice(1)
					.map((share) =>
						solid(
							'plating',
							vane(share - 0.15, share - 0.015, 0.002),
							vane(share - 0.15, share - 0.015, 0.006),
							{
								...MIRROR,
								surface: 'radiator'
							}
						)
					),
				solid('faction', vane(0.93, 1.02, -0.005), vane(0.93, 1.02, 0.0065), MIRROR)
			);
		}

		// Tanks and pipework on the back deck.
		for (const [i, y] of [-0.665, -0.735].entries())
			parts.push(
				drumOn(
					i ? 'otherCrates' : 'crates',
					0,
					[0.03, y, 0.185],
					[0, 0.025],
					[0.085, 0.025],
					MIRROR,
					12
				),
				...[0.012, 0.072].map((x) =>
					drumOn('trim', 0, [0.03, y, 0.185], [x, 0.0265], [x + 0.006, 0.0265], nearBoth, 12)
				),
				drumOn('plating', 0, [0.03, y, 0.185], [0.085, 0.02], [0.095, 0.012], MIRROR, 12)
			);
		parts.push(
			block('plating', [0, -0.7, 0.18], [0.05, 0.12, 0.04], { bevel: 0.004 }),
			...railing(
				[-0.44, -0.52, -0.6, -0.68, -0.76, -0.83].map((y) => body.spot(TOP, y, 0.985, 0.007))
			)
		);
		grille(0.15, -0.6, 0.169, 0.07, 0.06);

		// Feed lines from the body over the hinges and along the jaws.
		const line = (off: number, end: number): Point[] => [
			[0.17, -0.2, 0.235 - off * 0.2],
			[0.235, -0.19 + off, 0.222],
			[0.285, -0.02 + off, 0.165],
			[0.3 + off, 0.1, 0.112],
			[0.302 + off, 0.25, 0.107],
			[0.302 + off, end, 0.106],
			[0.302 + off, end + 0.02, 0.09]
		];
		parts.push(
			hose('nozzles', line(0, 0.68), 0.0085, MIRROR),
			hose('crates', line(0.021, 0.52), 0.007, MIRROR),
			hose('nozzles', line(0.04, 0.36), 0.0085, MIRROR),
			...[0.16, 0.24, 0.32].map((y) =>
				block('trim', [0.322, y, 0.108], [0.066, 0.008, 0.022], MIRROR)
			),
			...[0.42, 0.5].map((y) => block('trim', [0.312, y, 0.108], [0.044, 0.008, 0.02], MIRROR)),
			...[
				[0.302, 0.7],
				[0.323, 0.54],
				[0.342, 0.38]
			].map(([x, y]) =>
				block('plating', [x, y, 0.1], [0.024, 0.034, 0.028], { ...MIRROR, bevel: 0.003 })
			)
		);

		for (const [i, aft] of [-0.82, -0.44].entries())
			belly(k, [aft, aft + 0.36], 0.2, -0.198, 0.04, 301 + i * 3);
		link([0.06, 0.02, -0.15], [0.06, -0.1, -0.18], 0.012, 'plating');

		// Aerials on the hump, and stairs down from it.
		parts.push(
			mast([0.12, -0.3, 0.25], 0.075, MIRROR),
			mast([0.075, -0.34, 0.24], 0.05, MIRROR),
			block('windows', [0.12, -0.3, 0.327], [0.004, 0.004, 0.004], { ...nearBoth, light: 'blips' })
		);

		const jawTop = (y: number) => jaw.spot(TOP, y, 0.6)[2] + 0.03;
		station(0.16, -0.06, 0.292, 0.021);
		station(0.352, 0.77, jawTop(0.77), 0.021);
		station(0.378, -0.64, 0.112, 0.021);
		station(0.37, 0.2, jawTop(0.2), 0.021);
		station(0.21, -0.77, 0.178, 0.021);
		station(0.36, 0.48, jawTop(0.48), 0.021);

		const shape = finish(
			e,
			[
				[0.075, -0.885, 0.04, 0.034],
				[0.185, -0.885, 0.04, 0.03],
				[0.075, -0.885, -0.055, 0.034],
				[0.185, -0.885, -0.055, 0.03]
			],
			[
				[0.31, 0.985, -0.02, 0.009],
				[0.45, 0.72, -0.05, 0.01, true],
				[0.455, 0.62, -0.05, 0.01, true],
				[0.468, -0.5, -0.03, 0.01, true]
			],
			[0.472, 0.25, -0.03]
		);
		const outboard = capitalDrive(0, [[0.38, -0.86, -0.028, 0.044]]);
		return {
			...shape,
			parts: [...shape.parts, ...outboard.nozzles],
			engines: [...outboard.engines, ...shape.engines],
			turning: [
				{
					parts: [
						block('trim', [0, -0.16, 0.285], [0.01, 0.01, 0.04]),
						block('hull', [0, -0.16, 0.308], [0.09, 0.008, 0.018], { bevel: 0.002 }),
						block('nozzles', [0, -0.1555, 0.308], [0.08, 0.002, 0.012])
					],
					at: [0, -0.16],
					speed: 0.7
				}
			],
			bellyShade: true,
			panels: 2
		};
	},
	CARGO
);

export const VISE: ShipDesign = {
	...base,
	model: {
		...base.model,
		colors: {
			...base.model.colors,
			hull: [0.45, 0.29, 0.12],
			trim: [0.5, 0.47, 0.41],
			plating: [0.075, 0.075, 0.08],
			crates: [0.27, 0.045, 0.025],
			otherCrates: [0.15, 0.185, 0.2]
		}
	}
};
