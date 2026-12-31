import type { ModelPart, ShipShape } from '$lib/types/orbitalVelocity';

/** How far a part is moved in the model's units: to the right, toward the nose and up. */
export type PartMove = [number, number, number];

/** The farthest a part can be moved each way. A ship is 2 units long. */
export const MOST_MOVED = 1;
export const SCALES = { min: 0.05, max: 20 };
export const NOT_SCALED: PartMove = [1, 1, 1];

type PartColor = ModelPart['color'];
export type PartSurface = NonNullable<ModelPart['surface']> | 'plain' | 'container' | 'clear';

export const PART_COLORS: Record<PartColor, string> = {
	hull: 'Hull',
	plating: 'Plating',
	trim: 'Trim',
	nozzles: 'Nozzles',
	glass: 'Cockpit glass',
	windows: 'Windows',
	crates: 'Containers',
	otherCrates: 'Other containers',
	leftLight: 'Left light',
	rightLight: 'Right light',
	accent: 'Accent',
	faction: 'Faction'
};

export const PART_SURFACES: Record<PartSurface, string> = {
	plain: 'Plain',
	ports: 'Ports',
	radiator: 'Radiator',
	bell: 'Engine bell',
	rough: 'Rough',
	gold: 'Gold foil',
	container: 'Folded metal',
	clear: 'See-through'
};

/** What's different about a part from how it is in the code. */
export interface PartChange {
	by: PartMove;
	/** Its width, length and height as shares of its own. */
	scale?: PartMove;
	color?: PartColor;
	surface?: PartSurface;
	/** 0 is matte, 1 is glass. */
	gloss?: number;
	removed?: true;
}

/** The saved changes to each ship's parts, as text: `k3f9a2:0,0.01,-0.005,color=trim,gloss=0.4;...`. */
export const PART_MOVES: Record<string, { moves: string }> = {};
/** Changes being tried out in the Ship Studio, which count in place of the saved ones. */
const drafts = new Map<string, string>();
/** The IDs of parts that have been moved, as moving them would change it. */
const known = new WeakMap<ModelPart, string>();

export const savedMoves = (ship: string): string => PART_MOVES[ship]?.moves ?? '';
export const movesOf = (ship: string): string => drafts.get(ship) ?? savedMoves(ship);

export function tryMoves(ship: string, moves: string | null): void {
	if (moves === null) drafts.delete(ship);
	else drafts.set(ship, moves);
}

const isKey = <T extends string>(names: Record<T, string>, key?: string): key is T =>
	!!key && Object.hasOwn(names, key);

const inScale = (share: number) => Math.max(SCALES.min, Math.min(SCALES.max, share));

export function readMoves(text: string): Map<string, PartChange> {
	const changes = new Map<string, PartChange>();
	for (const entry of text.split(';')) {
		const [id, rest = ''] = entry.split(':');
		const words = rest.split(',');
		const by = words.slice(0, 3).map(Number);
		if (!id || by.length !== 3 || !by.every(Number.isFinite)) continue;
		const look = Object.fromEntries(words.slice(3).map((word) => word.split('=')));
		const { color, surface } = look;
		const gloss = Number(look.gloss ?? NaN);
		const scale = look.scale?.split('/').map(Number) ?? [];
		changes.set(id, {
			by: by.map((one) => Math.max(-MOST_MOVED, Math.min(MOST_MOVED, one))) as PartMove,
			...(scale.length === 3 &&
				scale.every(Number.isFinite) && { scale: scale.map(inScale) as PartMove }),
			...(isKey(PART_COLORS, color) && { color }),
			...(isKey(PART_SURFACES, surface) && { surface }),
			...(gloss >= 0 && gloss <= 1 && { gloss }),
			...(look.removed && { removed: true as const })
		});
	}
	return changes;
}

function scaleText(scale: PartMove = NOT_SCALED): string | undefined {
	const shares = scale.map((share) => Number(share.toFixed(4)));
	return shares.some((share) => share !== 1) ? shares.join('/') : undefined;
}

export const writeMoves = (changes: Map<string, PartChange>): string =>
	[...changes]
		.map(([id, { by, scale, ...look }]): [string, string[], number[]] => [
			id,
			Object.entries({ ...look, scale: scaleText(scale) })
				.filter(([, value]) => value !== undefined)
				.map(([key, value]) => `${key}=${value}`),
			by.map((one) => Number(one.toFixed(4)))
		])
		.filter(([, look, by]) => look.length || by.some((one) => one !== 0))
		.map(([id, look, by]) => `${id}:${[...by, ...look].join(',')}`)
		.join(';');

export const surfaceOf = ({ clear, surface, container }: ModelPart): PartSurface =>
	clear ? 'clear' : (surface ?? (container ? 'container' : 'plain'));

function relooked(part: ModelPart, { color, surface, gloss }: PartChange): ModelPart {
	const look = { ...part };
	if (color) look.color = color;
	if (gloss !== undefined) look.gloss = gloss;
	if (surface) {
		look.clear = surface === 'clear';
		look.container = surface === 'container';
		look.surface =
			surface === 'clear' || surface === 'container' || surface === 'plain' ? undefined : surface;
	}
	return look;
}

const LOOKS = new Set(['color', 'light', 'gloss', 'container', 'surface', 'clear', 'closeUp']);
const LETTERS = 6;

/**
 * Six letters and digits made from a part's shape and place, so it keeps its ID when other parts are
 * added or taken away. Exact copies in the same place share one.
 */
export function partId(part: ModelPart): string {
	const kept = known.get(part);
	if (kept) return kept;
	const shape = Object.entries(part)
		.filter(([key, value]) => !LOOKS.has(key) && value !== undefined)
		.sort(([a], [b]) => (a < b ? -1 : 1));
	const text = JSON.stringify(shape, (_, value) =>
		typeof value === 'number' ? Math.round(value * 10_000) : value
	);
	let [a, b] = [0x811c9dc5, 0x9e3779b9];
	for (let i = 0; i < text.length; i++) {
		a = Math.imul(a ^ text.charCodeAt(i), 0x01000193);
		b = Math.imul(b ^ text.charCodeAt(i), 0x5bd1e995);
		b ^= b >>> 15;
	}
	const mixed = (a >>> 0) * 0x100000 + ((b >>> 0) % 0x100000);
	return (mixed % 36 ** LETTERS).toString(36).padStart(LETTERS, '0');
}

type Point = [number, number, number];

const middleOf = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2;
const pointsMiddle = (points: Point[]) =>
	[0, 1, 2].map((axis) => middleOf(points.map((point) => point[axis]))) as Point;

/** The place in a part that stays put when it's scaled. */
export function anchorOf(part: ModelPart): Point {
	if ('plan' in part)
		return [
			middleOf(part.plan.map(([x]) => x)),
			middleOf(part.plan.map(([, y]) => y)),
			middleOf(part.z)
		];
	if ('side' in part)
		return [part.x, middleOf(part.side.map(([y]) => y)), middleOf(part.side.map(([, z]) => z))];
	if ('low' in part) return pointsMiddle([...part.low, ...part.high]);
	if ('skin' in part) return pointsMiddle(part.skin.flat());
	if ('cloth' in part) return pointsMiddle(part.cloth.flat());
	if ('profile' in part) return [part.at[0], middleOf(part.profile.map(([y]) => y)), part.at[1]];
	return part.at;
}

function scaled(part: ModelPart, [sx, sy, sz]: PartMove): ModelPart {
	const [ax, ay, az] = anchorOf(part);
	const wide = (x: number) => ax + (x - ax) * sx;
	const long = (y: number) => ay + (y - ay) * sy;
	const high = (z: number) => az + (z - az) * sz;
	const point = ([x, y, z]: Point): Point => [wide(x), long(y), high(z)];
	if ('plan' in part)
		return {
			...part,
			plan: part.plan.map(([x, y]) => [wide(x), long(y)]),
			z: [high(part.z[0]), high(part.z[1])],
			...(part.outer && { outer: [high(part.outer[0]), high(part.outer[1])] })
		};
	if ('side' in part)
		return {
			...part,
			side: part.side.map(([y, z]) => [long(y), high(z)]),
			thick: part.thick * sx,
			foot: high(part.foot ?? 0),
			...(part.lean && { lean: (part.lean * sx) / sz })
		};
	if ('low' in part) return { ...part, low: part.low.map(point), high: part.high.map(point) };
	if ('skin' in part) return { ...part, skin: part.skin.map((row) => row.map(point)) };
	if ('cloth' in part) return { ...part, cloth: part.cloth.map((row) => row.map(point)) };
	if ('profile' in part)
		return {
			...part,
			profile: part.profile.map(([y, radius]) => [long(y), radius * sx]),
			squash: ((part.squash ?? 1) * sz) / sx
		};
	if ('ring' in part)
		return {
			...part,
			ring: part.ring * sx,
			tube: [part.tube[0] * sx, part.tube[1] * sy],
			squash: ((part.squash ?? 1) * sz) / sx
		};
	return {
		...part,
		size: [part.size[0] * sx, part.size[1] * sy, part.size[2] * sz],
		...(part.drop && { drop: part.drop * sz }),
		...(part.bevel && { bevel: part.bevel * Math.min(sx, sz) })
	};
}

export function changedPart(original: ModelPart, change: PartChange): ModelPart {
	const [x, y, z] = change.by;
	const look = relooked(original, change);
	const part = change.scale ? scaled(look, change.scale) : look;
	const shift = ([px, py, pz]: Point): Point => [px + x, py + y, pz + z];
	const across = ([low, high]: [number, number], by: number): [number, number] => [
		low + by,
		high + by
	];
	const move = (): ModelPart => {
		if ('plan' in part)
			return {
				...part,
				plan: part.plan.map(([px, py]) => [px + x, py + y]),
				z: across(part.z, z),
				...(part.outer && { outer: across(part.outer, z) })
			};
		if ('side' in part)
			return {
				...part,
				side: part.side.map(([py, pz]) => [py + y, pz + z]),
				x: part.x + x,
				foot: (part.foot ?? 0) + z
			};
		if ('low' in part) return { ...part, low: part.low.map(shift), high: part.high.map(shift) };
		if ('skin' in part) return { ...part, skin: part.skin.map((row) => row.map(shift)) };
		if ('cloth' in part) return { ...part, cloth: part.cloth.map((row) => row.map(shift)) };
		if ('profile' in part)
			return {
				...part,
				at: [part.at[0] + x, part.at[1] + z],
				profile: part.profile.map(([py, radius]) => [py + y, radius])
			};
		return { ...part, at: shift(part.at) };
	};
	const moved = move();
	known.set(moved, partId(original));
	return moved;
}

/** A ship's shape with the changes to its parts made. */
export function withMoves(shape: ShipShape, text: string): ShipShape {
	if (!text) return shape;
	const changes = readMoves(text);
	const move = (parts: ModelPart[]) =>
		parts.flatMap((part) => {
			const change = changes.get(partId(part));
			if (change?.removed) return [];
			return change ? changedPart(part, change) : part;
		});
	const each = <T extends { parts: ModelPart[] }>(groups: T[]) =>
		groups.map((group) => ({ ...group, parts: move(group.parts) }));
	const { centerHull, spinning, turning, rolling } = shape;
	return {
		...shape,
		parts: move(shape.parts),
		...(centerHull && { centerHull: move(centerHull) }),
		...(spinning && { spinning: { ...spinning, parts: move(spinning.parts) } }),
		...(turning && { turning: each(turning) }),
		...(rolling && { rolling: each(rolling) })
	};
}
