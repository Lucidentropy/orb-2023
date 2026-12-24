import {
	bar,
	block,
	line,
	whole,
	facing,
	normalOn,
	on,
	plate,
	seated,
	turned,
	trimOn,
	type Form,
	type Grid,
	type Point,
	type Shape,
	type Spot
} from './helmetForms';

export const RIVET = turned(
	[
		[0.034, -0.02],
		[0.034, 0.008],
		[0.022, 0.024],
		[0, 0.028]
	],
	10
);

export const DISC = turned([
	[0.3, -0.12],
	[0.3, 0.05],
	[0.26, 0.1],
	[0.17, 0.1],
	[0.15, 0.06],
	[0, 0.06]
]);

export const HUB = turned(
	[
		[0.13, 0],
		[0.13, 0.1],
		[0.1, 0.13],
		[0, 0.13]
	],
	24
);

/** A short can with a grille, for breathing through. */
export const FILTER = {
	can: turned([
		[0.2, -0.15],
		[0.2, 0.16],
		[0.17, 0.2],
		[0.14, 0.2],
		[0.14, 0.16]
	]),
	mesh: turned([
		[0.15, 0.16],
		[0, 0.17]
	]),
	band: turned([
		[0.2, 0.0],
		[0.215, 0.01],
		[0.215, 0.07],
		[0.2, 0.08]
	])
};

export const lens = (radius: number, bulge = 0.4) =>
	turned(
		Array.from({ length: 13 }, (_, step): [number, number] => {
			const angle = (step / 12) * (Math.PI / 2);
			return [Math.cos(angle) * radius, Math.sin(angle) * radius * bulge];
		})
	);

export const hoop = (radius: number, thick: number, high = thick) =>
	turned([
		[radius - thick, -0.08],
		[radius - thick, high],
		[radius - thick * 0.6, high + thick * 0.5],
		[radius + thick * 0.5, high + thick * 0.5],
		[radius + thick, high],
		[radius + thick, -0.08]
	]);

/** Spots evenly around a circle on a form. */
export const around = ([across, up]: Spot, radius: number, count: number): Spot[] =>
	Array.from({ length: count }, (_, index) => {
		const angle = ((index + 0.5) / count) * Math.PI * 2;
		return [across + Math.cos(angle) * radius, up + Math.sin(angle) * radius];
	});

export function rivets(shape: Shape, form: Form, spots: Spot[], size = 1): void {
	for (const spot of spots) shape.add('metal', seated(form, spot, RIVET, size));
}

export function filter(shape: Shape, form: Form, spot: Spot, way?: Point, size = 1): void {
	const at = on(form, spot);
	const out = way ?? normalOn(form, spot);
	const put = (grids: Grid[]) => facing(at, out, grids, size);
	shape
		.add('rubber', put(FILTER.can), { both: true })
		.add('metal', put(FILTER.mesh), { both: true, lies: true })
		.add('trim', put(FILTER.band), { both: true });
}

export function visor(shape: Shape, form: Form, edge: Spot[], bulge: number, rim = 0.05): void {
	shape
		.add('visor', plate(form, edge, 0.02, bulge), { lies: true })
		.add('rubber', trimOn(form, edge, rim * 0.55, rim * 1.1));
}

/** Points along a curve, from 0 to 1. */
export const curve = (count: number, at: (along: number) => Point): Point[] =>
	Array.from({ length: count }, (_, step) => at(step / (count - 1)));

/** A flat blade along a curve, widest where it starts and pointed where it ends. */
export const blade = (path: Point[], wide: number, thick: number, out: Point): Grid[] =>
	bar(
		path,
		(along) => {
			const left = Math.sqrt(Math.max(0, 1 - along ** 2.4));
			return [wide * left + 0.004, thick * left + 0.004];
		},
		{ square: 3, out: path.map(() => out) }
	);

export const ball = (size: number): Grid[] => whole(block(size, size, size), 18, 12);

/** A box from its middle, with half its width, height and depth. More `square` is less round. */
export function box(wide: number, high: number, deep: number, square = 7): Grid[] {
	const half = [wide, high, deep];
	const top = Math.min(...half);
	const thin = half.indexOf(top);
	const [across, up] = [(thin + 1) % 3, (thin + 2) % 3];
	const round = Math.min(half[across], half[up]) / square;
	const bevel = Math.min(round, top) * 0.35;
	/** Eight points around each corner, and the first again to close it. */
	const ring = (inset: number, lift: number): Point[] =>
		Array.from({ length: 33 }, (_, step) => {
			const quarter = Math.floor((step % 32) / 8);
			const angle = ((quarter + (step % 8) / 7) * Math.PI) / 2;
			const at: Point = [0, 0, 0];
			at[across] =
				(quarter % 3 ? -1 : 1) * (half[across] - round) + Math.cos(angle) * (round - inset);
			at[up] = (quarter < 2 ? 1 : -1) * (half[up] - round) + Math.sin(angle) * (round - inset);
			at[thin] = lift;
			return at;
		});
	const middle = (lift: number): Point[] =>
		ring(0, lift).map(() => [0, 1, 2].map((axis) => (axis === thin ? lift : 0)) as Point);
	return [
		[middle(-top), ring(bevel, -top)],
		[ring(bevel, -top), ring(0, bevel - top)],
		[ring(0, bevel - top), ring(0, top - bevel)],
		[ring(0, top - bevel), ring(bevel, top)],
		[ring(bevel, top), middle(top)]
	];
}

/** The round fittings over the ears, this far out. */
export function ears(shape: Shape, out: number, up: number, size: number): void {
	shape
		.add('metal', facing([out - 0.04, up, -0.05], [1, 0, 0], DISC, 0.9 * size), { both: true })
		.add('trim', facing([out, up, -0.05], [1, 0, 0], HUB, size), { both: true });
}

/** Slots to talk through, at each height. */
export function mouth(shape: Shape, form: Form, heights: number[], reach: number): void {
	for (const up of heights)
		shape.add(
			'rubber',
			trimOn(form, line([-reach, up], [reach, up], 12), 0.026, 0.02, { closed: false })
		);
}
