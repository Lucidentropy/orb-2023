import type { ModelPart, ShipColors, ShipEngine, SkinPart } from '$lib/types/orbitalVelocity';
import { bothWays, dice, oneOf, steps, tile, turned } from './pigeon';
import { curve } from './parcel';
import { block, GLASS, MIRROR } from './shipParts';
import { add, beam, blend, solid, type More, type Paint, type Point } from './solidParts';

type Span = [number, number];

const RADIANS = Math.PI / 180;
const near = { closeUp: true };
const LIT = { light: 'steady' } as const;

/** Smooth paint, as the crate colors are rough on solid parts. */
export const SMOOTH = { surface: undefined };

/** The line's livery: off-white with slate machinery, and orange and blue markings in the crate colors. */
export const marlowPaint: Partial<ShipColors> = {
	hull: [0.5, 0.5, 0.465],
	plating: [0.085, 0.095, 0.115],
	trim: [0.26, 0.26, 0.25],
	nozzles: [0.033, 0.035, 0.04],
	glass: [0.012, 0.02, 0.03],
	windows: [1, 0.84, 0.46],
	crates: [0.55, 0.19, 0.02],
	otherCrates: [0.03, 0.1, 0.24]
};

/** Makes tiles on a round surface between two distances and two angles, with a gap around each. */
const wedgeOn =
	(on: (r: number, angle: number, lift?: number) => Point) =>
	(
		color: Paint,
		[inner, outer]: Span,
		[from, to]: Span,
		lift: number,
		gap = 0.003,
		more: More = {}
	) => {
		const trim = (r: number) => gap / r / RADIANS;
		const [a, b] = [inner + gap, outer - gap];
		return tile(
			color,
			[on(a, from + trim(a)), on(b, from + trim(b)), on(b, to - trim(b)), on(a, to - trim(a))],
			lift,
			more
		);
	};

/**
 * The round hold every Marlow ship is built around: where its middle is along the ship, how far out
 * its rim and its flat hub are, and its height at the hub and at the rim.
 */
export function turntable(middle: number, rim: number, hub: number, [high, edge]: Span) {
	const crown = (r: number) => blend(high, edge, Math.max(0, Math.min(1, (r - hub) / (rim - hub))));
	/** A spot at a height of its own. The angle is in degrees from the nose, clockwise. */
	const around = (r: number, angle: number, z: number): Point => [
		r * Math.sin(angle * RADIANS),
		middle + r * Math.cos(angle * RADIANS),
		z
	];
	/** A spot on its top, `lift` above it. */
	const on = (r: number, angle: number, lift = 0) => around(r, angle, crown(r) + lift);
	return { middle, rim, hub, edge, crown, around, on, wedge: wedgeOn(on) };
}

export type Turntable = ReturnType<typeof turntable>;

/** How far the gap between the two halves of a hold reaches above and below its middle. */
const grooveOf = (disc: Turntable) => disc.edge * 0.66;

/** Both halves of a hold, with the gap between them that its machinery shows in. */
export function shell(disc: Turntable): ModelPart {
	const { rim, hub, crown } = disc;
	const groove = grooveOf(disc);
	return turned(
		'plating',
		[0, disc.middle, 0],
		[0, 0, 1],
		[
			[0, -crown(hub)],
			[hub, -crown(hub)],
			[rim, -crown(rim)],
			[rim, -groove],
			[rim - 0.036, -groove + 0.002],
			[rim - 0.036, groove - 0.002],
			[rim, groove],
			[rim, crown(rim)],
			[hub, crown(hub)],
			[0, crown(hub)]
		],
		{ count: 72 }
	);
}

/** Even distances from one out to just past the rim, for rows of plates. */
export const rings = (disc: Turntable, from: number, count: number) =>
	steps(count).map((share) => blend(from, disc.rim + 0.004, share));

/** Hull plates in rows around a hold, cut to different widths and none of them quite level. */
export function plates(
	disc: Turntable,
	seed: number,
	rows: number[],
	[from, to]: Span = [-180, 180],
	step = 15
): ModelPart[] {
	const random = dice(seed);
	const parts: ModelPart[] = [];
	for (let sector = from; sector < to - 0.01; sector += step)
		for (let i = 1; i < rows.length; i++) {
			const cuts = Math.ceil(random() * (i < 2 ? 1 : i < 4 ? 2 : 3));
			for (let cut = 0; cut < cuts; cut++) {
				const pick = random();
				parts.push(
					disc.wedge(
						pick < 0.07 ? 'trim' : pick < 0.1 ? 'plating' : 'hull',
						[rows[i - 1], rows[i]],
						[sector + (step * cut) / cuts, sector + (step * (cut + 1)) / cuts],
						0.002 + random() * 0.0045,
						0.002
					)
				);
			}
		}
	return parts;
}

/** The machinery that shows between the two halves of a hold, on both sides. `skip` leaves out angles. */
export function rimWorks(
	disc: Turntable,
	seed: number,
	skip: (angle: number) => boolean = () => false
): ModelPart[] {
	const random = dice(seed);
	const groove = grooveOf(disc);
	const step = 1.3 / disc.rim;
	const parts: ModelPart[] = [];
	for (let angle = step; angle < 180; angle += step) {
		const wide = step * (0.3 + random() * 0.4);
		const [low, high] = [-groove * (0.85 - random() * 0.8), groove * (0.15 + random() * 0.7)];
		const out = disc.rim - 0.03 + random() * 0.022;
		const color = oneOf(['plating', 'trim', 'nozzles', 'hull', 'plating'], random());
		if (skip(angle)) continue;
		const corners = (z: number) => [
			disc.around(disc.rim - 0.05, angle - wide, z),
			disc.around(out, angle - wide, z),
			disc.around(out, angle + wide, z),
			disc.around(disc.rim - 0.05, angle + wide, z)
		];
		parts.push(solid(color, corners(low), corners(high), { mirror: true, ...near }));
	}
	return parts;
}

/** Boxes, hatches and conduits on an open stretch of a hold. */
export function litter(
	disc: Turntable,
	count: number,
	range: Span,
	angles: Span,
	seed: number
): ModelPart[] {
	const random = dice(seed);
	return Array.from({ length: count }, () => {
		const r = blend(range[0], range[1], random());
		const angle = blend(angles[0], angles[1], random());
		const long = 0.008 + random() * 0.03;
		const spread = (0.004 + random() * 0.01) / r / RADIANS;
		return disc.wedge(
			oneOf(['hull', 'trim', 'plating', 'plating', 'nozzles'], random()),
			[r, r + long],
			[angle - spread, angle + spread],
			0.01 + random() * 0.009,
			0,
			near
		);
	});
}

/** The raised ring over the pivot of a hold, on top and underneath, with a well for a turret in it. */
export function roundel(disc: Turntable, r: number): { parts: ModelPart[]; mount: Point } {
	const top = disc.crown(0) + r * 0.22;
	const well = r * 0.42;
	const floor = top - r * 0.13;
	const ring = (color: Paint, profile: Span[], more?: Parameters<typeof turned>[4]) =>
		turned(color, [0, disc.middle, 0], [0, 0, 1], profile, more);
	const paints: Paint[] = ['hull', 'crates', 'hull', 'hull', 'otherCrates', 'hull'];
	return {
		mount: [0, disc.middle, floor],
		parts: [
			...bothWays([
				ring(
					'hull',
					[
						[r + 0.004, top - r * 0.4],
						[r, top - r * 0.08],
						[r * 0.88, top],
						[well, top],
						[well, floor - 0.002]
					],
					{ count: 48 }
				),
				ring('nozzles', [
					[well, floor],
					[0, floor + 0.0001]
				]),
				...Array.from({ length: 12 }, (_, i) =>
					tile(
						paints[i % 6],
						[
							disc.around(well + r * 0.07, i * 30 + 1.5, top - 0.001),
							disc.around(r * 0.84, i * 30 + 1.5, top - 0.001),
							disc.around(r * 0.84, i * 30 + 28.5, top - 0.001),
							disc.around(well + r * 0.07, i * 30 + 28.5, top - 0.001)
						],
						r * 0.022,
						SMOOTH
					)
				)
			]),
			ring(
				'trim',
				[
					[well + r * 0.05, top],
					[well + r * 0.035, top + r * 0.05],
					[well - r * 0.02, top + r * 0.05],
					[well - r * 0.03, top - r * 0.03]
				],
				{ count: 32 }
			)
		]
	};
}

/**
 * The crew cab, a tube with a round front like a locomotive's: a windscreen that wraps around the
 * top of it and a headlamp in the middle. It starts at `back` and is `length` long.
 */
export function cab([x, back, z]: Point, r: number, length: number): ModelPart[] {
	const cap = r * 1.5;
	const tube = length - cap;
	const lamp = 0.36;
	/** The round front at a share of the way to the lamp: how far along it is, and its radius. */
	const front = (share: number): Span => [
		tube + cap * Math.sin((share * Math.PI) / 2),
		r * (lamp + (1 - lamp) * Math.cos((share * Math.PI) / 2))
	];
	const on = (share: number, angle: number, lift: number): Point => {
		const [along, radius] = front(share);
		return [
			x + Math.sin(angle) * (radius + lift),
			back + along,
			z + Math.cos(angle) * (radius + lift)
		];
	};
	/** A piece lying on the round front, between two angles from the top and two shares of the way forward. */
	const patch = (
		color: Paint,
		[from, to]: Span,
		[low, high]: Span,
		lift: number,
		more: Partial<SkinPart> = {}
	): SkinPart => ({
		color,
		skin: steps(5).map((row) =>
			steps(8).map((column) => on(blend(low, high, row), blend(from, to, column), lift))
		),
		...more
	});
	const body = (color: Paint, profile: Span[], more?: Parameters<typeof turned>[4]) =>
		turned(color, [x, back, z], [0, 1, 0], profile, { count: 32, ...more });
	const band = (color: Paint, from: number, to: number) =>
		body(color, [
			[r * 1.035, tube * from],
			[r * 1.035, tube * to]
		]);
	return [
		body(
			'hull',
			[
				[0, 0],
				[r * 0.9, 0.0001],
				[r, r * 0.2],
				[r, tube],
				...steps(6)
					.slice(1)
					.map((share): Span => {
						const [along, radius] = front(share);
						return [radius, along];
					})
			],
			{ smooth: true }
		),
		body('plating', [
			[r * lamp, length],
			[0, length + 0.0005]
		]),
		// The headlamp.
		body('trim', [
			[r * 0.25, length],
			[r * 0.25, length + r * 0.12],
			[r * 0.17, length + r * 0.12],
			[r * 0.17, length + r * 0.03]
		]),
		body(
			'windows',
			[
				[r * 0.17, length + r * 0.06],
				[0, length + r * 0.06 + 0.0001]
			],
			LIT
		),
		// The windscreen: five panes around the top.
		...steps(4).map((share) => {
			const middle = blend(-1.48, 1.48, share);
			return patch('glass', [middle - 0.3, middle + 0.3], [0.14, 0.62], r * 0.06, GLASS);
		}),
		band('plating', 0.24, 0.29),
		band('faction', 0.68, 0.84),
		band('plating', 0.955, 1),
		block('plating', [x, back + tube * 0.46, z + r], [r * 0.7, tube * 0.26, r * 0.16], {
			bevel: r * 0.05
		}),
		block('trim', [x, back + tube * 0.46, z + r * 1.1], [r * 0.3, tube * 0.12, r * 0.1], near)
	];
}

/**
 * A drum engine with ribs around it and an intake cone, and the light in its nozzle. One off the
 * middle line gets a twin on the other side. It starts at `back` and is `length` long.
 */
export function nacelle(
	[x, back, z]: Point,
	r: number,
	length: number
): { parts: ModelPart[]; engines: ShipEngine[] } {
	const mirror = { mirror: x !== 0 };
	const part = (color: Paint, profile: Span[], more: Parameters<typeof turned>[4] = {}) =>
		turned(color, [x, back, z], [0, 1, 0], profile, { count: 32, ...mirror, ...more });
	const band = (color: Paint, from: number, to: number, radius: number) =>
		part(color, [
			[r * radius, length * from],
			[r * radius, length * to]
		]);
	return {
		parts: [
			part('hull', [
				[r * 0.74, r * 0.55],
				[r * 0.8, 0],
				[r * 0.93, 0],
				[r, r * 0.35],
				[r, length * 0.58],
				[r * 0.88, length * 0.62],
				[r * 0.88, length * 0.82],
				[r * 0.56, length * 0.955],
				[r * 0.2, length],
				[0, length + 0.0005]
			]),
			part('nozzles', [
				[0, r * 0.5],
				[r * 0.76, r * 0.5 + 0.0001]
			]),
			band('plating', 0, (r * 0.3) / length, 1.03),
			...[0.3, 0.39, 0.48].map((at) => band('plating', at, at + 0.035, 1.05)),
			band('trim', 0.3, 0.515, 1.012),
			band('nozzles', 0.585, 0.612, 0.965),
			band('faction', 0.66, 0.75, 0.915),
			...[45, 135, 225, 315].map((angle) => {
				const at = (share: number): Point => [
					x + Math.cos(angle * RADIANS) * r * 0.9,
					back + length * share,
					z + Math.sin(angle * RADIANS) * r * 0.9
				];
				return beam('plating', at(0.63), at(0.83), r * 0.07, r * 0.05, mirror);
			}),
			part('plating', [
				[r * 0.59, length * 0.945],
				[r * 0.22, length * 0.995],
				[r * 0.1, length + r * 0.16],
				[0, length + r * 0.161]
			])
		],
		engines: (x ? [-1, 1] : [1]).map((side) => ({
			at: [x * side, back + r * 0.3, z],
			radius: r * 0.75
		}))
	};
}

/** A small dish on a post, facing ahead. */
export function aerial(foot: Point, size: number): ModelPart[] {
	const head = add(foot, [0, 0, size * 0.8]);
	return [
		beam('trim', foot, head, size * 0.09),
		block('plating', add(head, [0, -size * 0.1, 0]), [size * 0.2, size * 0.24, size * 0.2]),
		block('trim', add(head, [0, size * 0.12, 0]), [size * 0.28, size * 0.3, size * 0.28], {
			round: true,
			front: [3.4, 3.4]
		})
	];
}

/**
 * A smooth hull through a table of slices from the nose back: y, half its width, its height above
 * the waist and its depth below it. Marlow's streamlined ships are drawn on these.
 */
export function streamlined(table: number[][], count = 96) {
	const slices = steps(count).map((share) => {
		const [y, wide, top, deep] = curve(table, share);
		return [y, Math.max(0, wide), Math.max(0, top), Math.max(0, deep)];
	});
	const sliceAt = (y: number): number[] => {
		const found = slices.findIndex((slice) => slice[0] <= y);
		const i = found < 0 ? slices.length - 1 : Math.max(1, found);
		const [front, back] = [slices[i - 1], slices[i]];
		const share = Math.max(0, Math.min(1, (front[0] - y) / (front[0] - back[0])));
		return front.map((value, n) => blend(value, back[n], share));
	};
	/** A spot on it, `lift` above it. The angle is 0 on the right at the waist, and goes up and over. */
	const on = (y: number, angle: number, lift = 0): Point => {
		const [, wide, top, deep] = sliceAt(y);
		const [c, s] = [Math.cos(angle), Math.sin(angle)];
		return [(wide + lift) * c, y, ((s < 0 ? deep : top) + lift) * s];
	};
	const half = (color: Paint, from: number, to: number): SkinPart => ({
		color,
		skin: slices.map(([y]) => steps(48).map((share) => on(y, blend(from, to, share))))
	});
	const hull = (color: Paint): ModelPart[] => [
		half(color, 0, Math.PI),
		half(color, Math.PI, Math.PI * 2)
	];
	/** A piece lying on it, between two distances along it and two angles. */
	const patch = (
		color: Paint,
		[back, front]: Span,
		[from, to]: Span,
		lift: number,
		more: Partial<SkinPart> = {}
	): SkinPart => ({
		color,
		skin: steps(Math.max(4, Math.ceil((front - back) * 60))).map((share) =>
			steps(Math.max(4, Math.ceil(Math.abs(to - from) * 12))).map((turn) =>
				on(blend(front, back, share), blend(from, to, turn), lift)
			)
		),
		...more
	});
	/** One face of it seen from straight above: its top, or its underside drawn as if it were on top. */
	const face = (height: 2 | 3) => {
		/** A spot on it at a distance across, `lift` above it. */
		const at = (x: number, y: number, lift = 0): Point => {
			const slice = sliceAt(y);
			const across = Math.max(-1, Math.min(1, x / (slice[1] || 1)));
			return [x, y, slice[height] * Math.sqrt(1 - across * across) + lift];
		};
		/**
		 * A sheet on it around a point on the middle line, between two distances from that and two
		 * angles in degrees from the nose, clockwise.
		 */
		const arc = (
			color: Paint,
			middle: number,
			[inner, outer]: Span,
			[from, to]: Span,
			lift: number,
			more: Partial<SkinPart> = {}
		): SkinPart => ({
			color,
			skin: steps(Math.max(1, Math.ceil((outer - inner) / 0.025))).map((out) =>
				steps(Math.max(2, Math.ceil((to - from) / 4))).map((turn) => {
					const angle = blend(to, from, turn) * RADIANS;
					const r = blend(outer, inner, out);
					return at(r * Math.sin(angle), middle + r * Math.cos(angle), lift);
				})
			),
			...more
		});
		/** A round stretch of it that takes the same plates, pits and fittings as a hold. */
		const table = (middle: number, rim: number): Turntable => {
			const around = (r: number, angle: number, z: number): Point => [
				r * Math.sin(angle * RADIANS),
				middle + r * Math.cos(angle * RADIANS),
				z
			];
			const spot = (r: number, angle: number, lift = 0) => {
				const [x, y] = around(r, angle, 0);
				return at(x, y, lift);
			};
			const crown = (r: number) => at(r, middle)[2];
			return {
				middle,
				rim,
				hub: 0,
				edge: crown(rim),
				crown,
				around,
				on: spot,
				wedge: wedgeOn(spot)
			};
		};
		return { at, arc, table };
	};
	return { on, hull, patch, ...face(2), below: face(3) };
}

export type Streamlined = ReturnType<typeof streamlined>;

/**
 * The rim of a hold where it stands out of a streamlined hull: both halves from `inner` out, with
 * the gap between them.
 */
export function rimRing(disc: Turntable, inner: number): ModelPart {
	const { rim, crown } = disc;
	const groove = grooveOf(disc);
	return turned(
		'plating',
		[0, disc.middle, 0],
		[0, 0, 1],
		[
			[inner, -crown(inner)],
			[rim, -crown(rim)],
			[rim, -groove],
			[rim - 0.036, -groove + 0.002],
			[rim - 0.036, groove - 0.002],
			[rim, groove],
			[rim, crown(rim)],
			[inner, crown(inner)]
		],
		{ count: 96 }
	);
}

/** Lamps in the gap between the two halves of a hold, on both sides. */
export function rimLamps(disc: Turntable, [from, to]: Span, step: number): ModelPart[] {
	const groove = grooveOf(disc) * 0.45;
	const wide = 0.9 / disc.rim;
	const parts: ModelPart[] = [];
	for (let angle = from; angle <= to; angle += step) {
		const corners = (z: number) => [
			disc.around(disc.rim - 0.03, angle - wide, z),
			disc.around(disc.rim - 0.004, angle - wide, z),
			disc.around(disc.rim - 0.004, angle + wide, z),
			disc.around(disc.rim - 0.03, angle + wide, z)
		];
		parts.push(solid('windows', corners(-groove), corners(groove), { mirror: true, ...LIT }));
	}
	return parts;
}

/** A gap in the plating of a hold with the machinery under it showing. */
export function pit(disc: Turntable, range: Span, angles: Span, seed: number): ModelPart[] {
	const random = dice(seed);
	const at = (r: number, share: number, lift = 0.01) =>
		disc.on(r, blend(angles[0], angles[1], share), lift);
	const [inner, outer] = range;
	const middle = (inner + outer) / 2;
	const frame = [at(inner, 0), at(outer, 0), at(outer, 1), at(inner, 1), at(inner, 0)];
	return [
		disc.wedge('nozzles', range, angles, 0.0085, 0),
		...frame.slice(1).map((to, i) => beam('hull', frame[i], to, 0.004, 0.004, near)),
		beam('trim', at(inner, 0.5, 0.013), at(outer, 0.65, 0.013), 0.005),
		beam('plating', at(middle, 0.05), at(middle + 0.01, 0.95), 0.006),
		...Array.from({ length: 12 }, (_, i) =>
			block(
				(['trim', 'plating', 'otherCrates', 'plating'] as const)[i % 4],
				at(blend(inner + 0.018, outer - 0.018, random()), blend(0.2, 0.8, random()), 0.008),
				[0.01 + random() * 0.02, 0.01 + random() * 0.025, 0.01 + random() * 0.008],
				near
			)
		)
	];
}

/** A round vent on a hold, with slats across it. */
export function vent(disc: Turntable, r: number, angle: number, size: number): ModelPart[] {
	const at = disc.on(r, angle, -size * 0.07);
	const part = (color: Paint, profile: Span[]) => turned(color, at, [0, 0, 1], profile);
	return [
		part('trim', [
			[size * 1.21, 0],
			[size * 1.12, size * 0.54],
			[size * 0.95, size * 0.54],
			[size * 0.93, size * 0.21]
		]),
		part('nozzles', [
			[size, size * 0.3],
			[0, size * 0.3 + 0.0001]
		]),
		...steps(6).map((share) => {
			const across = blend(-0.82, 0.82, share);
			const half = size * Math.sqrt(1 - across * across) - 0.002;
			return block(
				'plating',
				add(at, [across * size, 0, size * 0.39]),
				[size * 0.08, half * 2, size * 0.1],
				near
			);
		})
	];
}

/** A round airlock that stands out of the right side of a hull, and its twin on the left. */
export function airlock(at: Point, r: number): ModelPart[] {
	const part = (color: Paint, profile: Span[]) =>
		turned(color, at, [1, 0, 0], profile, { ...MIRROR, count: 28 });
	return [
		part('hull', [
			[r, -r * 0.4],
			[r, r * 0.45],
			[r * 0.92, r * 0.6],
			[r * 0.8, r * 0.6],
			[r * 0.77, r * 0.4]
		]),
		part('plating', [
			[r * 1.035, r * 0.1],
			[r * 1.035, r * 0.24]
		]),
		part('nozzles', [
			[r * 0.79, r * 0.42],
			[0, r * 0.421]
		]),
		part('trim', [
			[r * 0.45, r * 0.42],
			[r * 0.42, r * 0.56],
			[r * 0.3, r * 0.56],
			[r * 0.28, r * 0.45]
		]),
		...Array.from({ length: 6 }, (_, i) => {
			const angle = (i / 6) * Math.PI * 2;
			const spot = (out: number) =>
				add(at, [r * 0.47, Math.cos(angle) * r * out, Math.sin(angle) * r * out]);
			return beam('plating', spot(0.5), spot(0.76), r * 0.08, r * 0.08, { ...MIRROR, ...near });
		})
	];
}

/** A block of small steering jets, and its twin on the other side. */
export function jets(at: Point, size: number): ModelPart[] {
	return [
		block('trim', at, [size, size * 1.7, size * 0.7], { ...MIRROR, bevel: size * 0.15 }),
		...[-0.5, 0.5].map((along) =>
			block(
				'nozzles',
				add(at, [size * 0.5, size * along, 0]),
				[size * 0.5, size * 0.45, size * 0.45],
				{ ...MIRROR, ...near }
			)
		),
		block('plating', add(at, [0, 0, size * 0.4]), [size * 0.5, size * 1.2, size * 0.2], {
			...MIRROR,
			...near
		})
	];
}

/**
 * The engine of the streamlined ships: a tapered pod with cooling ribs and strakes, and a bell
 * with petals around the light at its back. One off the middle line gets a twin on the other side.
 * The bell ends at `back`, and all of it is `length` long.
 */
export function thruster(
	[x, back, z]: Point,
	r: number,
	length: number
): { parts: ModelPart[]; engines: ShipEngine[] } {
	const mirror = { mirror: x !== 0 };
	const bell = r * 0.6;
	const at = (share: number) => bell + (length - bell) * share;
	const part = (color: Paint, profile: Span[], more: Parameters<typeof turned>[4] = {}) =>
		turned(color, [x, back, z], [0, 1, 0], profile, { count: 40, ...mirror, ...more });
	const band = (color: Paint, from: number, to: number, radius: number) =>
		part(color, [
			[r * radius, at(from)],
			[r * radius, at(to)]
		]);
	const spot = (angle: number, radius: number, along: number): Point => [
		x + Math.cos(angle * RADIANS) * r * radius,
		back + along,
		z + Math.sin(angle * RADIANS) * r * radius
	];
	const throat = at(0) + r * 0.25;
	return {
		parts: [
			part(
				'hull',
				[
					[r * 0.8, at(0)],
					[r * 0.95, at(0.05)],
					[r, at(0.2)],
					[r * 0.97, at(0.42)],
					[r * 0.82, at(0.7)],
					[r * 0.48, at(0.91)],
					[r * 0.2, at(0.985)],
					[0, at(1)]
				],
				{ smooth: true }
			),
			// The bell, dark inside, around a disc of light.
			part('nozzles', [
				[r * 0.44, throat],
				[r * 0.84, 0],
				[r * 0.92, 0],
				[r * 0.76, at(0) + 0.002]
			]),
			part(
				'windows',
				[
					[0, throat - 0.001],
					[r * 0.46, throat - 0.0009]
				],
				LIT
			),
			part('trim', [
				[r * 0.2, throat - r * 0.3],
				[r * 0.26, throat - r * 0.12],
				[r * 0.3, throat - r * 0.12],
				[r * 0.24, throat - r * 0.32]
			]),
			...Array.from({ length: 12 }, (_, i) =>
				beam(
					'plating',
					spot(i * 30 + 15, 0.75, at(0) + 0.004),
					spot(i * 30 + 15, 0.915, r * 0.05),
					r * 0.15,
					r * 0.2,
					{ ...mirror, ...near },
					0.3
				)
			),
			band('plating', -0.012, 0.04, 0.975),
			...[0.085, 0.125, 0.165].map((from) => band('trim', from, from + 0.02, 1.035)),
			band('plating', 0.25, 0.275, 1.02),
			band('faction', 0.31, 0.39, 1.004),
			band('plating', 0.56, 0.575, 0.94),
			...[45, 135, 225, 315].map((angle) =>
				beam(
					'plating',
					spot(angle, 0.97, at(0.27)),
					spot(angle, 0.6, at(0.87)),
					r * 0.1,
					r * 0.05,
					mirror,
					0.4
				)
			),
			beam('trim', spot(90, 1.05, at(0.02)), spot(90, 0.93, at(0.56)), r * 0.09, r * 0.09, {
				...mirror,
				...near
			}),
			block('plating', [x, back + at(0.47), z - r * 0.93], [r * 0.5, length * 0.16, r * 0.2], {
				...mirror,
				bevel: r * 0.05
			}),
			part('plating', [
				[r * 0.5, at(0.905)],
				[r * 0.22, at(0.98)],
				[r * 0.07, at(1) + r * 0.3],
				[0, at(1) + r * 0.301]
			])
		],
		engines: (x ? [-1, 1] : [1]).map((side) => ({
			at: [x * side, back + bell * 0.6, z],
			radius: r * 0.62
		}))
	};
}
