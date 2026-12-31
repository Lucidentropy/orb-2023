import { partId, type PartMove } from '$lib/data/orbitalVelocity/partMoves';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import type { ModelPart, ShipClassId, ShipLook } from '$lib/types/orbitalVelocity';
import { atRest, buildShipMesh, SHIP_FLOATS } from '../modelMesh';
import { PERSPECTIVE, shipLength, type Framing } from './framing';

export interface PickedPart {
	id: string;
	part: ModelPart;
	/** Whether other parts have the same shape in the same place, so that they move along with it. */
	copies: number;
	/** Whether it's the copy on the left that was clicked, which moves the other way sideways. */
	left: boolean;
	/** Whether the copies on both sides are picked. */
	both: boolean;
}

export type Pick = Omit<PickedPart, 'part' | 'copies'>;

interface MeshedPart {
	id: string;
	part: ModelPart;
	/** Three corners of three numbers for each triangle, in the model's units. */
	corners: Float32Array;
}

/** A ship's parts one by one, to find the one that's clicked and draw an outline of it. */
export function meshParts(ship: ShipClassId, look: ShipLook): MeshedPart[] {
	const { model } = SHIPS[ship];
	const shape = atRest({ ...model.build(look.details), arms: undefined, belt: undefined });
	return shape.parts.map((part) => {
		const mesh = buildShipMesh({ ...shape, parts: [part], engines: [] }, look.colors);
		const corners = new Float32Array((mesh.length / SHIP_FLOATS) * 3);
		for (let i = 0; i < mesh.length / SHIP_FLOATS; i++)
			corners.set(mesh.subarray(i * SHIP_FLOATS, i * SHIP_FLOATS + 3), i * 3);
		return { id: partId(part), part, corners };
	});
}

/** Places a model's points in the view, in CSS pixels and how near they are, the same way as the ship is drawn. */
export function projector(width: number, height: number, framing: Framing) {
	const half = shipLength(width, height, framing.zoom) / 2;
	const tilt = Math.PI / 2 - framing.elevation;
	const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
	const [c, s] = [Math.cos(framing.azimuth), Math.sin(framing.azimuth)];
	const [cx, cy] = [width / 2 + framing.x, height / 2 + framing.y];
	return (x: number, y: number, z: number): [number, number, number] => {
		const near = s * st * x - c * st * y + ct * z;
		const scale = half / Math.max(0.25, 1 - near * (PERSPECTIVE / 2));
		return [cx + (c * x + s * y) * scale, cy - (-s * ct * x + c * ct * y + st * z) * scale, near];
	};
}

/** The parts at a place in the view, the nearest first. */
export function partsAt(
	parts: MeshedPart[],
	width: number,
	height: number,
	framing: Framing,
	x: number,
	y: number
): Pick[] {
	const project = projector(width, height, framing);
	const found = new Map<string, Pick & { near: number }>();
	for (const { id, part, corners } of parts)
		for (let i = 0; i < corners.length; i += 9) {
			const [ax, ay, az] = project(corners[i], corners[i + 1], corners[i + 2]);
			const [bx, by, bz] = project(corners[i + 3], corners[i + 4], corners[i + 5]);
			const [cx, cy, cz] = project(corners[i + 6], corners[i + 7], corners[i + 8]);
			const area = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
			if (!area) continue;
			const a = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / area;
			const b = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / area;
			if (a < 0 || b < 0 || a + b > 1) continue;
			const near = a * az + b * bz + (1 - a - b) * cz;
			if (near <= (found.get(id)?.near ?? -Infinity)) continue;
			found.set(id, { id, left: isLeft(part, corners, i), both: false, near });
		}
	return [...found.values()].sort((a, b) => b.near - a.near);
}

/** Whether a corner belongs to the copy of a part on the left, which comes after the one on the right. */
const isLeft = ({ mirror }: ModelPart, corners: Float32Array, i: number): boolean =>
	mirror === 'only' || (!!mirror && i >= corners.length / 2);

/** The parts that are all the way inside a box in the view, hidden ones included. */
export function partsIn(
	parts: MeshedPart[],
	width: number,
	height: number,
	framing: Framing,
	[x0, y0, x1, y1]: [number, number, number, number]
): Pick[] {
	const project = projector(width, height, framing);
	const picks: Pick[] = [];
	for (const { id, part, corners } of parts) {
		const outside = new Set<boolean>();
		const sides = new Set<boolean>();
		for (let i = 0; i < corners.length; i += 3) {
			const left = isLeft(part, corners, i);
			sides.add(left);
			if (outside.has(left)) continue;
			const [x, y] = project(corners[i], corners[i + 1], corners[i + 2]);
			if (x < x0 || x > x1 || y < y0 || y > y1) outside.add(left);
		}
		for (const left of sides) if (!outside.has(left)) picks.push({ id, left, both: false });
	}
	return withPicks([], picks);
}

export function withPicks(picks: Pick[], more: Pick[]): Pick[] {
	const all = new Map(picks.map((one) => [one.id, one]));
	for (const one of more) {
		const before = all.get(one.id);
		const both = !!before && (before.both || before.left !== one.left);
		all.set(one.id, both ? { id: one.id, left: false, both } : one);
	}
	return [...all.values()];
}

export function describe(parts: MeshedPart[], picks: Pick[]): PickedPart[] {
	const known = new Map<string, { part: ModelPart; copies: number }>();
	for (const { id, part } of parts) {
		const same = known.get(id);
		if (same) same.copies++;
		else known.set(id, { part, copies: 0 });
	}
	return picks.flatMap((one) => {
		const found = known.get(one.id);
		return found ? { ...one, ...found } : [];
	});
}

/** The middle of the picked copies of some parts, in the model's units. */
export function middleOf(parts: MeshedPart[], picks: Pick[]): PartMove {
	const low = [Infinity, Infinity, Infinity];
	const high = [-Infinity, -Infinity, -Infinity];
	const byId = new Map(picks.map((one) => [one.id, one]));
	for (const { id, part, corners } of parts) {
		const one = byId.get(id);
		if (!one) continue;
		for (let i = 0; i < corners.length; i++) {
			if (!one.both && isLeft(part, corners, i) !== one.left) continue;
			low[i % 3] = Math.min(low[i % 3], corners[i]);
			high[i % 3] = Math.max(high[i % 3], corners[i]);
		}
	}
	if (low[0] === Infinity) return [0, 0, 0];
	const middle = low.map((one, axis) => (one + high[axis]) / 2) as PartMove;
	return picks.some(({ both }) => both) ? [0, middle[1], middle[2]] : middle;
}

/** An SVG path over every side of some parts, hidden ones included. `place` puts their corners elsewhere. */
export function partPath(
	parts: MeshedPart[],
	picks: PickedPart[],
	width: number,
	height: number,
	framing: Framing,
	place: ((one: PickedPart, at: PartMove) => PartMove) | null
): string {
	const project = projector(width, height, framing);
	const path: string[] = [];
	const byId = new Map(picks.map((one) => [one.id, one]));
	for (const { id, part, corners } of parts) {
		const one = byId.get(id);
		if (!one) continue;
		for (let i = 0; i < corners.length; i += 9) {
			const side = isLeft(part, corners, i) ? -1 : 1;
			const [[ax, ay], [bx, bottom], [cx, cy]] = [i, i + 3, i + 6].map((at) => {
				const corner: PartMove = [corners[at], corners[at + 1], corners[at + 2]];
				if (!place) return project(...corner).map((far) => Number(far.toFixed(1)));
				const [x, y, z] = place(one, [corner[0] * side, corner[1], corner[2]]);
				return project(x * side, y, z).map((far) => Number(far.toFixed(1)));
			});
			// All the same way around, or a side would cancel out the one behind it.
			const flipped = (bx - ax) * (cy - ay) < (cx - ax) * (bottom - ay);
			path.push(
				flipped
					? `M${ax} ${ay}L${cx} ${cy}L${bx} ${bottom}Z`
					: `M${ax} ${ay}L${bx} ${bottom}L${cx} ${cy}Z`
			);
		}
	}
	return path.join('');
}

/** The height of a model's lowest point, in its own units. */
export function lowestPoint(parts: MeshedPart[]): number {
	let lowest = Infinity;
	for (const { corners } of parts)
		for (let i = 2; i < corners.length; i += 3) lowest = Math.min(lowest, corners[i]);
	return Number.isFinite(lowest) ? lowest : 0;
}

/** Half the floor's width, in the model's units. */
const FLOOR = 1.6;

/** How wide a floor square is for a ship this long: 1, 2 or 5 meters, or the same with zeros. */
export function squareSize(meters: number): number {
	const rough = meters / 8;
	const unit = 10 ** Math.floor(Math.log10(rough));
	return ([1, 2, 5].find((one) => one * unit >= rough) ?? 10) * unit;
}

/** SVG paths of a grid under the ship: its squares, and the lines through the middle across and along the ship. */
export function floorPaths(
	z: number,
	meters: number,
	width: number,
	height: number,
	framing: Framing
): { squares: string; across: string; along: string } {
	const project = projector(width, height, framing);
	const line = (x0: number, y0: number, x1: number, y1: number) => {
		const [[ax, ay], [bx, by]] = [project(x0, y0, z), project(x1, y1, z)];
		return `M${ax.toFixed(1)} ${ay.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}`;
	};
	const step = (squareSize(meters) * 2) / meters;
	const count = Math.ceil(FLOOR / step);
	const edge = count * step;
	const squares: string[] = [];
	for (let i = -count; i <= count; i++) {
		if (!i) continue;
		squares.push(line(i * step, -edge, i * step, edge), line(-edge, i * step, edge, i * step));
	}
	return {
		squares: squares.join(''),
		across: line(-edge, 0, edge, 0),
		along: line(0, -edge, 0, edge)
	};
}
