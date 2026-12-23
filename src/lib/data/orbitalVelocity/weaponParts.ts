import type {
	BlockPart,
	LathePart,
	ModelPart,
	PlatePart,
	RingPart,
	SlabPart,
	SolidPart
} from '$lib/types/orbitalVelocity';
import { block, lathe, plate, slab } from './shipParts';

export type Paint = ModelPart['color'];
export type Span = [number, number];
export type Spot = [number, number, number];
type Glow = NonNullable<ModelPart['light']>;

/** A detailed weapon, pointing along y with its mounting at 0, to the same size as its plain one. */
export interface FineWeaponModel {
	base: ModelPart[];
	/** The part that slides back as it fires. */
	barrels: ModelPart[];
	/** Barrels that turn around a line along y, which crosses x and z at `axis`. They slide back too. */
	spinning?: { parts: ModelPart[]; axis: Span };
}

/** Sides of a round piece. */
const SIDES = 20;
const paired = (x: number) => ({ mirror: x !== 0 });

const around = (count: number, turn = 0) =>
	Array.from({ length: count }, (_, i): Span => {
		const angle = ((i + turn) / count) * Math.PI * 2;
		return [Math.cos(angle), Math.sin(angle)];
	});

/** A cylinder along y from `back` to `front`. Anywhere off the middle line it comes as a pair. */
export const tube = (
	color: Paint,
	[x, z]: Span,
	[back, front]: Span,
	wide: number,
	more: Partial<BlockPart> = {}
): BlockPart =>
	block(color, [x, (back + front) / 2, z], [wide, front - back, wide], {
		round: true,
		segments: SIDES,
		...paired(x),
		...more
	});

/** The open end of a barrel. */
export const bore = (color: Paint, at: Span, span: Span, wide: number, hollow = 0.66): BlockPart =>
	tube(color, at, span, wide, { hollow, open: 'front' });

/** A box. Anywhere off the middle line it comes as a pair. */
export const box = (color: Paint, at: Spot, size: Spot, more: Partial<BlockPart> = {}): BlockPart =>
	block(color, at, size, { ...paired(at[0]), ...more });

/** Something that glows in the color of the weapon's shots. */
export const lit = (
	at: Spot,
	size: Spot,
	light: Glow = 'steady',
	more: Partial<BlockPart> = {}
): BlockPart => box('windows', at, size, { light, ...more });

/** A round glowing piece along y. */
export const glow = (
	at: Span,
	span: Span,
	wide: number,
	light: Glow = 'steady',
	more: Partial<BlockPart> = {}
): BlockPart => tube('windows', at, span, wide, { light, ...more });

/** A smooth round piece along y, as wide as given at each y from back to front. */
export const turned = (
	color: Paint,
	[x, z]: Span,
	widths: Span[],
	more: Partial<LathePart> = {}
): LathePart =>
	lathe(
		color,
		[x, z],
		widths.map(([y, wide]): Span => [y, wide / 2]),
		{ ...paired(x), ...more }
	);

/** A round ring around y, like a winding or a tire. `wide` is across its middle. */
export const hoop = (
	color: Paint,
	[x, z]: Span,
	y: number,
	wide: number,
	thick: number,
	more: Partial<RingPart> = {}
): RingPart => ({
	color,
	ring: wide / 2,
	at: [x, y, z],
	tube: [thick, thick],
	round: true,
	...paired(x),
	...more
});

/** A flat band around y with nothing inside it. `wide` is across its middle. */
export const collar = (
	color: Paint,
	[x, z]: Span,
	[back, front]: Span,
	wide: number,
	thick: number,
	more: Partial<RingPart> = {}
): RingPart => ({
	color,
	ring: wide / 2,
	at: [x, (back + front) / 2, z],
	tube: [thick, front - back],
	...paired(x),
	...more
});

/** Windings around a barrel, evenly spaced. */
export const coils = (
	color: Paint,
	at: Span,
	[back, front]: Span,
	count: number,
	wide: number,
	thick: number,
	more: Partial<RingPart> = {}
): RingPart[] =>
	Array.from({ length: count }, (_, i) =>
		hoop(color, at, back + ((front - back) * i) / Math.max(1, count - 1), wide, thick, more)
	);

/** Solid rings around a barrel, evenly spaced. */
export const rings = (
	color: Paint,
	at: Span,
	[back, front]: Span,
	count: number,
	wide: number,
	long = 0.05,
	more: Partial<BlockPart> = {}
): BlockPart[] =>
	Array.from({ length: count }, (_, i) => {
		const y = back + ((front - back) * i) / Math.max(1, count - 1);
		return tube(color, at, [y - long / 2, y + long / 2], wide, more);
	});

/** A cylinder standing up from `low` to `high`, or a cone with `top` under 1. */
export const disc = (
	color: Paint,
	[x, y]: Span,
	wide: number,
	z: Span,
	more: Partial<PlatePart> & { sides?: number } = {}
): PlatePart => {
	const { sides = 16, ...rest } = more;
	return plate(
		color,
		around(sides, 0.5).map(([c, s]): Span => [x + (c * wide) / 2, y + (s * wide) / 2]),
		z,
		{ ...paired(x), ...rest }
	);
};

/** A cylinder lying across the weapon, like the pin a gun tips up and down on. */
export const drum = (
	color: Paint,
	x: number,
	[y, z]: Span,
	wide: number,
	thick: number,
	more: Partial<SlabPart> = {}
): SlabPart =>
	slab(
		color,
		around(14).map(([c, s]): Span => [y + (c * wide) / 2, z + (s * wide) / 2]),
		x,
		thick,
		{ ...paired(x), ...more }
	);

/** A straight bar between any two places, for struts, rams, hoses and chutes. */
export function rod(
	color: Paint,
	from: Spot,
	to: Spot,
	thick: number,
	more: Partial<SolidPart> & { sides?: number } = {}
): SolidPart {
	const { sides = 6, ...rest } = more;
	const along = to.map((value, i) => value - from[i]);
	const length = Math.hypot(...along) || 1;
	const [ax, ay, az] = along.map((value) => value / length);
	// Any direction that isn't along the bar gives one across it.
	const [hx, hy, hz] = Math.abs(az) < 0.9 ? [0, 0, 1] : [1, 0, 0];
	const u = [ay * hz - az * hy, az * hx - ax * hz, ax * hy - ay * hx];
	const size = Math.hypot(...u);
	const [ux, uy, uz] = u.map((value) => value / size);
	const [vx, vy, vz] = [ay * uz - az * uy, az * ux - ax * uz, ax * uy - ay * ux];
	const outline = (middle: Spot) =>
		around(sides).map(([c, s]): Spot => {
			const [right, up] = [(c * thick) / 2, (s * thick) / 2];
			return [
				middle[0] + ux * right + vx * up,
				middle[1] + uy * right + vy * up,
				middle[2] + uz * right + vz * up
			];
		});
	return {
		color,
		low: outline(from),
		high: outline(to),
		mirror: from[0] !== 0 || to[0] !== 0,
		...rest
	};
}

/** Bolt heads on a flat top, at each place given. */
export const bolts = (color: Paint, spots: Span[], z: number, size = 0.05): PlatePart[] =>
	spots.map((spot) => disc(color, spot, size, [z, z + size * 0.5], { sides: 6 }));

/** Bolt heads in a circle on a flat top. */
export const boltCircle = (
	color: Paint,
	[x, y]: Span,
	wide: number,
	count: number,
	z: number,
	size = 0.05
): PlatePart[] =>
	around(count, 0.5).map(([c, s]) =>
		disc(color, [x + (c * wide) / 2, y + (s * wide) / 2], size, [z, z + size * 0.5], {
			sides: 6,
			mirror: false
		})
	);

/** Thin plates across a weapon's side, to shed heat. `z` is their bottom and top. */
export const fins = (
	color: Paint,
	x: number,
	[back, front]: Span,
	count: number,
	[low, high]: Span,
	deep: number,
	more: Partial<BlockPart> = {}
): BlockPart[] =>
	Array.from({ length: count }, (_, i) => {
		const y = back + ((front - back) * (i + 0.5)) / count;
		const thin = ((front - back) / count) * 0.38;
		return box(color, [x, y, (low + high) / 2], [deep, thin, high - low], more);
	});

/** Slats lying across a flat top. */
export const slats = (
	color: Paint,
	[x, wide]: Span,
	[back, front]: Span,
	count: number,
	z: number,
	tall = 0.02
): BlockPart[] =>
	Array.from({ length: count }, (_, i) => {
		const y = back + ((front - back) * (i + 0.5)) / count;
		return box(color, [x, y, z], [wide, ((front - back) / count) * 0.5, tall]);
	});

/** Half a ball standing on a flat top. */
export const dome = (
	color: Paint,
	at: Span,
	wide: number,
	[low, tall]: Span,
	more: Partial<PlatePart> = {}
): PlatePart[] => {
	const tiers = 4;
	const edge = (tier: number) => (tier / tiers) * Math.PI * 0.47;
	return Array.from({ length: tiers }, (_, i) =>
		disc(
			color,
			at,
			wide * Math.cos(edge(i)),
			[low + tall * Math.sin(edge(i)), low + tall * Math.sin(edge(i + 1))],
			{ top: Math.cos(edge(i + 1)) / Math.cos(edge(i)), ...more }
		)
	);
};

/** A glass lens at the end of a barrel, lit from behind. */
export const lens = ([x, z]: Span, y: number, wide: number, light: Glow = 'steady'): LathePart =>
	turned(
		'windows',
		[x, z],
		[
			[y, wide],
			[y + wide * 0.14, wide * 0.9],
			[y + wide * 0.27, wide * 0.62],
			[y + wide * 0.34, 0]
		],
		{ light, gloss: 1 }
	);

/** A ball. */
export const ball = (
	color: Paint,
	at: Span,
	y: number,
	wide: number,
	more: Partial<LathePart> = {}
): LathePart =>
	turned(
		color,
		at,
		Array.from({ length: 9 }, (_, i): Span => {
			const angle = (i / 8) * Math.PI;
			return [y - (Math.cos(angle) * wide) / 2, Math.sin(angle) * wide];
		}),
		more
	);

/** The rounded point of a missile or shell, from `back` to its tip. */
export const nose = (
	color: Paint,
	at: Span,
	[back, tip]: Span,
	wide: number,
	more: Partial<LathePart> = {}
): LathePart => {
	const long = tip - back;
	return turned(
		color,
		at,
		[
			[back, wide],
			[back + long * 0.3, wide * 0.94],
			[back + long * 0.58, wide * 0.74],
			[back + long * 0.82, wide * 0.44],
			[back + long * 0.95, wide * 0.2],
			[tip, 0]
		],
		more
	);
};

/** Four fins around something along y. */
export const tail = (
	color: Paint,
	[x, z]: Span,
	[back, front]: Span,
	span: number,
	thick = 0.02
): BlockPart[] => [
	box(color, [x, (back + front) / 2, z], [span, front - back, thick], { front: [0.45, 1] }),
	box(color, [x, (back + front) / 2, z], [thick, front - back, span], { front: [1, 0.45] })
];

/** A whole missile lying along y, from its nozzle at `back` to its tip. */
export const missile = (
	at: Span,
	[back, tip]: Span,
	wide: number,
	body: Paint = 'hull',
	head: Paint = 'trim'
): ModelPart[] => {
	const long = tip - back;
	const neck = tip - Math.min(long * 0.3, wide * 2.2);
	return [
		tube(body, at, [back + long * 0.04, neck], wide),
		nose(head, at, [neck, tip - wide * 0.12], wide),
		lens(at, tip - wide * 0.3, wide * 0.42),
		tube('nozzles', at, [back, back + long * 0.06], wide * 0.7),
		tube('plating', at, [neck - wide * 0.5, neck - wide * 0.25], wide * 1.06),
		...tail('plating', at, [back + long * 0.02, back + long * 0.2], wide * 2.3)
	];
};

/** What a turret stands on: a ring bolted to the hull, a bearing race and the turntable in it. */
export const plinth = (wide: number): ModelPart[] => [
	disc('nozzles', [0, 0], wide * 1.12, [0, 0.07], { sides: 24, top: 0.96 }),
	disc('plating', [0, 0], wide * 1.0, [0.07, 0.12], { sides: 24 }),
	disc('trim', [0, 0], wide * 0.9, [0.12, 0.15], { sides: 24 }),
	disc('plating', [0, 0], wide * 0.84, [0.15, 0.2], { sides: 24, top: 0.97 }),
	...boltCircle('trim', [0, 0], wide * 1.05, 12, 0.07, 0.045),
	// Where the power comes up from the hull.
	box('nozzles', [0, -wide * 0.56, 0.06], [wide * 0.22, 0.1, 0.1], { bevel: 0.02 }),
	rod('trim', [0, -wide * 0.52, 0.1], [0, -wide * 0.4, 0.17], 0.05)
];

/** The outline of a turret's gun house seen from above, nose first: `wide` by `long` around `y`. */
export const houseOutline = (wide: number, long: number, y: number, pinch = 0.62): Span[] => {
	const [w, l] = [wide / 2, long / 2];
	return [
		[w * pinch, y + l],
		[w, y + l * 0.3],
		[w, y - l * 0.55],
		[w * 0.72, y - l],
		[-w * 0.72, y - l],
		[-w, y - l * 0.55],
		[-w, y + l * 0.3],
		[-w * pinch, y + l]
	];
};

/** A turret's gun house: an armored shell on a skirt, with a roof plate, hatch, vents and grab rails. */
export const house = (wide: number, long: number, tall: number, z = 0.2): ModelPart[] => {
	const y = -long * 0.08;
	const roof = z + tall;
	return [
		plate('nozzles', houseOutline(wide * 1.04, long * 1.04, y), [z - 0.02, z + 0.03]),
		plate('hull', houseOutline(wide, long, y), [z + 0.02, roof], { top: 0.86 }),
		plate('plating', houseOutline(wide * 0.6, long * 0.56, y - long * 0.08), [roof, roof + 0.04], {
			top: 0.92
		}),
		disc('trim', [0, y - long * 0.2], wide * 0.2, [roof + 0.04, roof + 0.06]),
		box('nozzles', [0, y - long * 0.2, roof + 0.07], [0.03, 0.08, 0.02]),
		...slats(
			'nozzles',
			[wide * 0.2, wide * 0.12],
			[y - long * 0.3, y + long * 0.02],
			4,
			roof + 0.045
		),
		// Grab rails along both sides.
		rod(
			'trim',
			[wide * 0.47, y - long * 0.3, z + tall * 0.62],
			[wide * 0.47, y + long * 0.12, z + tall * 0.62],
			0.025
		),
		box('trim', [wide * 0.455, y - long * 0.3, z + tall * 0.6], [0.03, 0.03, 0.05]),
		box('trim', [wide * 0.455, y + long * 0.12, z + tall * 0.6], [0.03, 0.03, 0.05]),
		box('plating', [0, y - long * 0.5, z + tall * 0.5], [wide * 0.5, 0.05, tall * 0.55], {
			bevel: 0.02,
			surface: 'radiator'
		})
	];
};

/** The slot in a gun house's face that barrels come out of, with the pin they tip on. */
export const mantlet = (x: number, y: number, z: number, wide: number): ModelPart[] => [
	box('plating', [x, y, z], [wide * 1.5, 0.16, wide * 1.7], { bevel: 0.04 }),
	tube('nozzles', [x, z], [y + 0.06, y + 0.16], wide * 1.25),
	drum('trim', x + wide * 0.82, [y - 0.02, z], wide * 0.7, 0.04)
];
