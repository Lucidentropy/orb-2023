import type { HudPalette } from './hud';
import { drawBrackets } from './targeting';

/** How far a marker's middle keeps from the edges and from what's drawn over the view, in pixels. */
const MARGIN = 22;
/** Half the length of a marker, for a ship far away and for one just out of view. */
const SMALL = 7;
const LARGE = 11;
/** How far past the edge of the view a ship is when its marker is at its smallest, in pixels. */
const FAR = 2500;
/** The least room there is for arrows under the ship. On a phone the buttons can leave none. */
const LEAST_UNDER = 90;
/** The height of a line of text. */
const LINE = 16;

export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** A ship, place or crate to point at if it's out of view. */
export interface EdgeMark {
	/** Its middle on screen. */
	x: number;
	y: number;
	/** From its middle to its edge on screen. */
	reach: number;
	/** How far it is from the player. */
	distance: number;
	targeted: boolean;
	color: string;
	/** Written over the distance, for players. */
	name?: string;
}

/** How far along a line from `from` toward (`dx`, `dy`) a box begins, if the line is inside it at `at`. */
function entry(
	from: { x: number; y: number },
	[dx, dy]: [number, number],
	at: number,
	box: Box
): number | null {
	let begins = 0;
	for (const [start, step, low, size] of [
		[from.x, dx, box.x - MARGIN, box.width + MARGIN * 2],
		[from.y, dy, box.y - MARGIN, box.height + MARGIN * 2]
	]) {
		const end = start + step * at;
		if (end <= low + 0.01 || end >= low + size - 0.01) return null;
		if (start <= low) begins = Math.max(begins, (low - start) / step);
		else if (start >= low + size) begins = Math.max(begins, (low + size - start) / step);
	}
	return begins || null;
}

/**
 * Points at everything in `marks` that's out of view with an arrow at the edge, its distance and any name.
 * Arrows stay above the view's `bottom` and clear of `covers`, the boxes drawn over it.
 */
export function drawEdgeMarkers(
	ctx: CanvasRenderingContext2D,
	marks: EdgeMark[],
	view: { width: number; height: number; bottom: number },
	covers: Box[],
	palette: HudPalette
): void {
	const middle = { x: view.width / 2, y: view.height / 2 };
	const placed = marks
		.filter(
			({ x, y, reach }) =>
				x + reach < 0 || x - reach > view.width || y + reach < 0 || y - reach > view.height
		)
		.toSorted((one, other) => one.distance - other.distance)
		.map(({ x, y, distance, targeted, color, name }) => {
			const away = Math.hypot(x - middle.x, y - middle.y);
			const [dx, dy] = [(x - middle.x) / away, (y - middle.y) / away];
			const tall = dy > 0 ? Math.max(LEAST_UNDER, view.bottom - middle.y) : middle.y;
			const edge = Math.min((middle.x - MARGIN) / Math.abs(dx), (tall - MARGIN) / Math.abs(dy));
			let at = edge;
			// Backing out of one box can end up in another.
			for (let tries = 0; tries < covers.length; tries++)
				for (const box of covers) at = entry(middle, [dx, dy], at, box) ?? at;
			const size = LARGE - (LARGE - SMALL) * Math.min(1, Math.max(0, away - edge) / FAR);
			return {
				x: middle.x + dx * at,
				y: middle.y + dy * at,
				dx,
				dy,
				size,
				distance,
				targeted,
				color,
				name
			};
		});

	ctx.save();
	ctx.lineJoin = 'round';
	ctx.strokeStyle = palette.outline;
	ctx.lineWidth = 3;
	// The closest go on top.
	for (const { x, y, dx, dy, size, color } of placed.toReversed()) {
		ctx.fillStyle = color;
		ctx.beginPath();
		for (const [along, across] of [
			[1, 0],
			[-1, 0.8],
			[-0.5, 0],
			[-1, -0.8]
		])
			ctx.lineTo(x + (dx * along - dy * across) * size, y + (dy * along + dx * across) * size);
		ctx.closePath();
		ctx.stroke();
		ctx.fill();
	}

	ctx.font = `14px ${palette.letters}`;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	const written: { x: number; y: number; half: number; tall: number }[] = [];
	const rank = ({ targeted, name }: { targeted: boolean; name?: string }) =>
		targeted ? 2 : name ? 1 : 0;
	const inOrder = placed.toSorted((one, other) => rank(other) - rank(one));
	for (const { x, y, dx, dy, size, distance, targeted, color, name } of inOrder) {
		ctx.fillStyle = color;
		if (targeted) {
			ctx.strokeStyle = color;
			ctx.lineWidth = 2;
			drawBrackets(ctx, x, y, size + 5, 5);
			ctx.strokeStyle = palette.outline;
			ctx.lineWidth = 3;
		}
		const lines = [...(name ? [name] : []), Math.round(distance).toLocaleString()];
		const half = Math.max(...lines.map((line) => ctx.measureText(line).width)) / 2;
		const tall = lines.length * LINE;
		const inward = size + (targeted ? 12 : 6) + Math.abs(dx) * half + Math.abs(dy) * (tall / 2 - 1);
		const tx = Math.max(half + 4, Math.min(view.width - half - 4, x - dx * inward));
		let ty = y - dy * inward;
		const crowded = () =>
			written.some(
				(one) =>
					Math.abs(one.x - tx) < one.half + half + 4 && Math.abs(one.y - ty) < (one.tall + tall) / 2
			);
		// In a crowd, names move up or down toward the middle until there's room. Of the distances without
		// a name, only the target's and the closest are written.
		for (let tries = 0; name && tries < placed.length * 2 && crowded(); tries++)
			ty += dy > 0 ? -LINE : LINE;
		if (!name && crowded()) continue;
		written.push({ x: tx, y: ty, half, tall });
		lines.forEach((line, row) => {
			const at = ty + (row - (lines.length - 1) / 2) * LINE;
			ctx.strokeText(line, tx, at);
			ctx.fillText(line, tx, at);
		});
	}
	ctx.restore();
}
