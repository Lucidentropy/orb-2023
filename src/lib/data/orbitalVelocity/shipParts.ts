import type {
	BlockPart,
	LathePart,
	Hardpoint,
	ModelPart,
	PlatePart,
	ShipClass,
	ShipDetail,
	ShipEngine,
	ShipRetro,
	ShipTuning,
	SlabPart
} from '$lib/types/orbitalVelocity';

/** What's written by hand for each ship. The rest is tuned in the game and kept in the JSON files. */
export type ShipDesign = Omit<ShipClass, keyof ShipTuning | 'meters'>;

type Paint = ModelPart['color'];
type Point = [number, number, number];
type Span = [number, number];

export const FINS: ShipDetail = { label: 'Fin height', min: 0, max: 2, step: 0.05, start: 1 };

export const WINGS: ShipDetail = { label: 'Wingspan', min: 0.7, max: 1.4, step: 0.05, start: 1 };

const ENGINE_TYPES = ['Bells', 'Drums', 'Slots', 'Spikes', 'Clusters'];

/** A choice between every kind of engine, for a model's details. */
export const engineType = (start: 'Bells' | 'Drums' | 'Slots' | 'Spikes' | 'Clusters') => ({
	label: 'Engine type',
	min: 0,
	max: ENGINE_TYPES.length - 1,
	step: 1,
	start: ENGINE_TYPES.indexOf(start),
	names: ENGINE_TYPES
});

/** A smooth body along y at (`x`, `z`), its radius given at each y from back to front. */
export const lathe = (
	color: Paint,
	[x, z]: [number, number],
	profile: [number, number][],
	more: Partial<LathePart> = {}
): LathePart => ({ color, at: [x, z], profile, ...more });

export const block = (
	color: Paint,
	at: Point,
	size: Point,
	more: Partial<BlockPart> = {}
): BlockPart => ({ color, at, size, ...more });

export const plate = (
	color: Paint,
	plan: Span[],
	z: Span,
	more: Partial<PlatePart> = {}
): PlatePart => ({ color, plan, z, ...more });

export const slab = (
	color: Paint,
	side: Span[],
	x: number,
	thick: number,
	more: Partial<SlabPart> = {}
): SlabPart => ({ color, side, x, thick, ...more });

/** The outline of something centered, from just its right side, nose first. */
export const bothSides = (right: Span[]): Span[] => [
	...right,
	...right
		.filter(([x]) => x > 0)
		.reverse()
		.map(([x, y]): Span => [-x, y])
];

export const MIRROR = { mirror: true } as const;
export const ROUND = { round: true } as const;
export const GLASS = { gloss: 1 } as const;

const blend = (a: number, b: number, share: number) => a + (b - a) * share;

/**
 * The stretch of a block between two shares of its length, 0 at the back, a little larger than the
 * block itself so it lies on top. For stripes, ribs and window frames that follow a tapered shape.
 */
export function band(
	part: BlockPart,
	[from, to]: Span,
	color: Paint,
	grow = 0.012,
	more: Partial<BlockPart> = {}
): BlockPart {
	const [width, length, height] = part.size;
	const [frontWidth, frontHeight] = part.front ?? [1, 1];
	const across = (share: number): Span => [
		width * blend(1, frontWidth, share) + grow,
		height * blend(1, frontHeight, share) + grow
	];
	const [back, front] = [across(from), across(to)];
	const drop = part.drop ?? 0;
	const { round, bevel, mirror } = part;
	return {
		color,
		at: [part.at[0], part.at[1] + length * ((from + to) / 2 - 0.5), part.at[2] - drop * from],
		size: [back[0], length * (to - from), back[1]],
		front: [front[0] / back[0], front[1] / back[1]],
		drop: drop * (to - from),
		round,
		bevel,
		mirror,
		...more
	};
}

/** Even ribs along a block. */
export function ribs(part: BlockPart, count: number, color: Paint, grow = 0.016): BlockPart[] {
	const size = 0.22 / count;
	return Array.from({ length: count }, (_, i) => {
		const middle = (i + 0.5) / count;
		return band(part, [middle - size, middle + size], color, grow);
	});
}

/** A window with a frame around it and struts across. */
export function canopy(glass: BlockPart, struts: number, frame: Paint = 'hull'): ModelPart[] {
	const step = 1 / (struts + 1);
	const width = Math.min(0.05, step * 0.2);
	return [
		{ ...glass, gloss: 1 },
		...Array.from({ length: struts }, (_, i) =>
			band(glass, [step * (i + 1) - width / 2, step * (i + 1) + width / 2], frame, 0.008)
		),
		band(glass, [0, 0.07], frame, 0.016),
		// A rail along the middle of the roof.
		{
			...band(glass, [0, 1], frame, 0.008),
			size: [glass.size[0] * 0.09, glass.size[1], glass.size[2] + 0.01]
		}
	];
}

/** Two corners of a wing, each with its back and front. */
interface WingShape {
	root: { x: number; y: Span; z: Span };
	tip: { x: number; y: Span; z: Span };
	color?: Paint;
	/** Share of the span that has the faction's color. */
	marked?: number;
	/** Leaves out the flap along the back. */
	plain?: boolean;
}

/** A wing on each side, with its tip in the faction's color, a flap and a seam. */
export function wing({ root, tip, color = 'hull', marked = 0.16, plain }: WingShape): ModelPart[] {
	const at = (share: number) => ({
		x: blend(root.x, tip.x, share),
		y: root.y.map((y, i) => blend(y, tip.y[i], share)) as Span,
		z: root.z.map((z, i) => blend(z, tip.z[i], share)) as Span
	});
	const part = (from: number, to: number, [back, front]: Span, paint: Paint, grow = 0) => {
		const [a, b] = [at(from), at(to)];
		const y = ({ y }: typeof a, share: number) => blend(y[0], y[1], share);
		const z = ({ z }: typeof a): Span => [z[0] - grow, z[1] + grow];
		return plate(
			paint,
			[
				[a.x, y(a, back)],
				[a.x, y(a, front)],
				[b.x, y(b, front)],
				[b.x, y(b, back)]
			],
			z(a),
			{ outer: z(b), mirror: true }
		);
	};
	return [
		part(0, 1 - marked, [0, 1], color),
		...(marked ? [part(1 - marked, 1, [0, 1], 'faction')] : []),
		...(plain
			? []
			: [
					part(0.12, 0.9 - marked, [0.02, 0.2], 'plating', 0.006),
					part(0.04, 0.94 - marked, [0.86, 1.015], 'trim', 0.004)
				])
	];
}

/** A fin that sweeps back, with its tip in the faction's color. `rear` and `front` are at its foot. */
export function fin(
	height: number,
	{
		x = 0,
		z,
		rear,
		front,
		sweep = 0.12,
		lean = 0,
		thick = 0.035,
		color = 'hull'
	}: {
		x?: number;
		z: number;
		rear: number;
		front: number;
		sweep?: number;
		lean?: number;
		thick?: number;
		color?: Paint;
	}
): ModelPart[] {
	if (!height) return [];
	const back = (share: number) => rear - sweep * 0.6 * share;
	const fore = (share: number) => blend(front, rear + (front - rear) * 0.3 - sweep * 0.5, share);
	const part = (from: number, to: number, paint: Paint, grow: number) =>
		slab(
			paint,
			[
				[back(from), z + height * from],
				[fore(from), z + height * from],
				[fore(to), z + height * to],
				[back(to), z + height * to]
			],
			x,
			thick + grow,
			{ lean, foot: z, mirror: x !== 0 }
		);
	return [part(0, 0.72, color, 0), part(0.72, 1, 'faction', 0), part(0, 0.12, 'plating', 0.02)];
}

/** An engine's middle, where its mounting meets the hull, and its size. Those off-center are mirrored. */
type EngineSpot = [x: number, y: number, z: number, radius: number];

/** Nozzles of one kind in any mix of sizes, with the light inside them. */
export function drive(
	type: number,
	spots: EngineSpot[]
): { nozzles: ModelPart[]; engines: ShipEngine[] } {
	const nozzles: ModelPart[] = [];
	const engines: ShipEngine[] = [];
	for (const [x, y, z, r] of spots) {
		const more = { mirror: x !== 0 };
		const add = (color: Paint, back: number, size: Point, rest: Partial<BlockPart> = {}) =>
			nozzles.push(
				block(
					color,
					[x, y - r * (back - size[1] / 2), z],
					[size[0] * r, size[1] * r, size[2] * r],
					{
						...more,
						...rest
					}
				)
			);
		/** Light across a nozzle, at shares of its radius. */
		const burn = (dx: number, dz: number, back: number, size: number) => {
			for (const side of x ? [-1, 1] : [1])
				engines.push({ at: [(x + dx * r) * side, y - r * back, z + dz * r], radius: r * size });
		};
		if (type === 1) {
			add('plating', 1.7, [2.5, 1.9, 2.5], { round: true, hollow: 0.82 });
			add('trim', 0.5, [2.7, 0.22, 2.7], ROUND);
			add('nozzles', 1.15, [2.66, 0.22, 2.66], ROUND);
			burn(0, 0, 1.1, 0.95);
		} else if (type === 2) {
			add('plating', 0.5, [3.3, 0.9, 1.8], { bevel: 0.35 * r });
			add('nozzles', 1.5, [3.1, 1.1, 1.5], { bevel: 0.3 * r, hollow: 0.84 });
			add('trim', 0.95, [3.2, 0.16, 1.65], { bevel: 0.32 * r });
			for (const dx of [-0.75, 0.75]) burn(dx, 0, 1.1, 0.62);
		} else if (type === 3) {
			add('plating', 0.4, [2.3, 0.8, 2.3], ROUND);
			add('nozzles', 1.3, [2.6, 1.1, 2.6], { round: true, hollow: 0.88 });
			add('trim', 2.1, [0.3, 1.5, 0.3], { round: true, front: [3.6, 3.6] });
			burn(0, 0, 0.75, 1.1);
		} else if (type === 4) {
			add('plating', 0.6, [2.9, 1, 2.9], { bevel: 0.5 * r });
			for (const dz of [-0.66, 0.66])
				for (const dx of [-0.66, 0.66]) {
					const at: Point = [x + dx * r, y - r * 0.95, z + dz * r];
					nozzles.push(
						block('nozzles', at, [1.25 * r, 1.1 * r, 1.25 * r], {
							round: true,
							front: [0.65, 0.65],
							hollow: 0.82,
							...more
						})
					);
				}
			for (const dz of [-0.66, 0.66]) for (const dx of [-0.66, 0.66]) burn(dx, dz, 1.1, 0.46);
		} else {
			add('plating', 0.3, [2, 0.8, 2], ROUND);
			add('trim', 0.45, [2.15, 0.16, 2.15], ROUND);
			add('nozzles', 1.8, [2.6, 1.6, 2.6], { round: true, front: [0.62, 0.62], hollow: 0.86 });
			burn(0, 0, 1.15, 0.9);
		}
	}
	return { nozzles, engines };
}

/** A repeatable scatter of numbers from 0 to 1. */
function scatter(seed: number): () => number {
	let step = 0;
	return () => {
		const value = Math.sin((seed * 91.7 + ++step) * 78.233) * 43758.5453;
		return value - Math.floor(value);
	};
}

/** Hatches, boxes and machinery spread over a flat stretch of hull. */
export function clutter(
	seed: number,
	count: number,
	[left, right]: Span,
	[back, front]: Span,
	z: number,
	size: number
): ModelPart[] {
	const random = scatter(seed);
	const paints: Paint[] = ['plating', 'plating', 'hull', 'trim', 'nozzles'];
	return Array.from({ length: count }, () => {
		const [width, length] = [0.6 + random() * 1.6, 0.6 + random() * 2.2];
		const tall = size * (0.3 + random() * 0.5);
		const [x, y] = [blend(left, right, random()), blend(back, front, random())];
		return block(
			paints[Math.floor(random() * paints.length)],
			[x, y, z + tall / 2],
			[width * size, length * size, tall],
			{ mirror: left >= 0, front: [0.85, 0.8] }
		);
	});
}

/** A row of lit windows along each side, or over the middle when `x` is 0. */
export function windows(count: number, x: number, [back, front]: Span, z: number, size: number) {
	const step = (front - back) / count;
	return Array.from({ length: count }, (_, i) =>
		block('windows', [x, back + step * (i + 0.5), z], [size, step * 0.5, size], {
			mirror: x !== 0,
			light: 'steady'
		})
	);
}

/** Dark slats across a flat stretch of hull. */
export function vents(
	count: number,
	[x, width]: Span,
	[back, front]: Span,
	z: number
): ModelPart[] {
	const step = (front - back) / count;
	return Array.from({ length: count }, (_, i) =>
		block('nozzles', [x, back + step * (i + 0.5), z], [width, step * 0.5, 0.014], {
			mirror: x !== 0
		})
	);
}

/** Pipes side by side along the hull, with clamps. */
export function pipes(
	count: number,
	x: number,
	[back, front]: Span,
	z: number,
	size: number
): ModelPart[] {
	const [y, length] = [(back + front) / 2, front - back];
	const more = { mirror: x !== 0 };
	const middle = x + ((count - 1) * size * 1.25) / 2;
	return [
		...Array.from({ length: count }, (_, i) =>
			block('trim', [x + i * size * 1.25, y, z], [size, length, size], { round: true, ...more })
		),
		...[-0.35, 0, 0.35].map((share) =>
			block(
				'nozzles',
				[middle, y + share * length, z],
				[count * size * 1.35, size * 0.8, size * 1.25],
				more
			)
		)
	];
}

/** One deck of lit windows all the way around a block, with struts between them. `lift` is how far it is above the middle. */
export function deckWindows(
	part: BlockPart,
	struts: number,
	tall: number,
	lift = 0,
	grow = 0.008
): ModelPart[] {
	const [width, length] = part.size;
	const [narrow] = part.front ?? [1, 1];
	const { mirror } = part;
	const strip = (color: Paint, height: number, out: number): BlockPart =>
		block(color, [part.at[0], part.at[1], part.at[2] + lift], [width + out, length + out, height], {
			front: [narrow, 1],
			drop: part.drop,
			mirror
		});
	const glass = { ...strip('windows', tall, grow), light: 'steady' as const };
	return [
		strip('nozzles', tall * 1.5, grow * 0.6),
		glass,
		...ribs(glass, struts, 'plating', grow * 0.3)
	];
}

/** A command tower: a deck with lit windows all the way around, a roof, a mast and a dish. */
export function bridge([x, y, z]: Point, [width, length, height]: Point): ModelPart[] {
	const deck = block('hull', [x, y, z + height * 0.35], [width, length, height * 0.7], {
		front: [0.86, 0.8],
		bevel: Math.min(width, height) * 0.12
	});
	const top = z + height * 0.7;
	return [
		deck,
		band(deck, [0.1, 0.22], 'faction', 0.008),
		block('plating', [x, y - length * 0.08, top], [width * 0.84, length * 0.7, height * 0.3], {
			front: [0.9, 0.7]
		}),
		...deckWindows(deck, 7, height * 0.13, height * 0.17, 0.01),
		block(
			'trim',
			[x, y - length * 0.1, top + height * 0.16],
			[width * 0.6, length * 0.4, height * 0.06]
		),
		mast([x - width * 0.25, y - length * 0.25, top + height * 0.1], height * 0.7),
		mast([x + width * 0.3, y - length * 0.3, top + height * 0.1], height * 0.45),
		block(
			'trim',
			[x + width * 0.15, y - length * 0.15, top + height * 0.26],
			[width * 0.28, length * 0.08, width * 0.2],
			{ round: true, front: [0.4, 0.4] }
		)
	];
}

export const mast = ([x, y, z]: Point, height: number, more: Partial<BlockPart> = {}): ModelPart =>
	block('trim', [x, y, z + height / 2], [height * 0.06, height * 0.06, height], more);

/** A long gun barrel with a thicker breech and a muzzle. `y` is its back end. */
export function cannon([x, y, z]: Point, length: number, size: number): ModelPart[] {
	const more = { round: true, mirror: x !== 0 };
	const at = (share: number): Point => [x, y + length * share, z];
	return [
		block('plating', at(0.14), [size * 1.5, length * 0.28, size * 1.5], more),
		block('nozzles', at(0.32), [size * 1.65, length * 0.06, size * 1.65], more),
		block('trim', at(0.55), [size, length * 0.5, size], { ...more, front: [0.8, 0.8] }),
		block('plating', at(0.9), [size * 1.05, length * 0.2, size * 1.05], {
			...more,
			hollow: 0.6,
			open: 'front'
		})
	];
}

/** The same place on both sides of a ship. */
export const pair = (x: number, y: number, z: number): Hardpoint['at'][] => [
	[-x, y, z],
	[x, y, z]
];

/** Navigation lights on both sides. `size` is for larger ships, whose parts are small next to them. */
export function sideLights(x: number, y: number, z: number, size = 1): ModelPart[] {
	const light = (side: number, color: Paint): ModelPart =>
		block(color, [side * x, y, z], [0.05 * size, 0.09 * size, 0.06 * size], { light: 'steady' });
	return [light(-1, 'leftLight'), light(1, 'rightLight')];
}

/** A retro thruster's place and size, and whether it points to the side rather than ahead. */
type RetroSpot = [x: number, y: number, z: number, radius: number, sideways?: boolean];

/** Small nozzles on both sides of a ship, for slowing down. */
export function retroDrive(spots: RetroSpot[]): { nozzles: ModelPart[]; retros: ShipRetro[] } {
	const nozzles = spots.flatMap(([x, y, z, r, sideways]): ModelPart[] =>
		sideways
			? [
					block('plating', [x, y, z], [r * 1.6, r * 3.4, r * 2.6], { bevel: r * 0.4, ...MIRROR }),
					block('nozzles', [x + r * 0.9, y, z], [r * 0.5, r * 2.4, r * 1.7], MIRROR)
				]
			: [
					block('plating', [x, y - r * 0.6, z], [r * 2.8, r * 2, r * 2.6], {
						bevel: r * 0.5,
						...MIRROR
					}),
					block('nozzles', [x, y + r * 0.7, z], [r * 2, r * 1.4, r * 2], {
						...ROUND,
						...MIRROR,
						hollow: 0.78,
						open: 'front'
					})
				]
	);
	const retros = spots.flatMap(([x, y, z, radius, sideways]) =>
		[-1, 1].map(
			(side): ShipRetro => ({
				at: [x * side, y, z],
				radius,
				heading: sideways ? (side * Math.PI) / 2 : 0
			})
		)
	);
	return { nozzles, retros };
}
