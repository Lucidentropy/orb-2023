import { reachOfPicture, type Reach } from './shipReach';
import { VIEW_TILT } from './view';

/** Draws a ship in the middle of a square `size` CSS pixels wide. Returns false until it can. */
type DrawShip = (
	ctx: CanvasRenderingContext2D,
	size: number,
	angle: number,
	tilt: number
) => boolean;

/** The most of its square that a ship takes up through a full turn. */
const FILLS = 0.88;
/** Pixels across the pictures a ship is measured on, and how many times the size it's drawn at. */
const MEASURED = 256;
const ROOM = 2.5;
/** How many ways it's turned to be measured. */
const TURNS = 16;

/** Where a ship is and how far it reaches, as shares of the size it's drawn at. */
interface Frame {
	/** From what it turns around to the middle of its shape, seen from above. */
	middle: [number, number];
	/** How far it reaches from the middle of its shape, whichever way it's turned. */
	reach: Reach;
}

function shifted([x, y]: [number, number], angle: number, tilt = VIEW_TILT): [number, number] {
	const [c, s] = [Math.cos(angle), Math.sin(angle)];
	return [x * c - y * s, (x * s + y * c) * Math.cos(tilt)];
}

function measure(draw: DrawShip): Frame | null {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = MEASURED;
	const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
	const size = MEASURED / ROOM;
	const edge = (MEASURED - size) / 2;
	ctx.setTransform(1, 0, 0, 1, edge, edge);
	const reachAt = (angle: number, tilt: number) =>
		draw(ctx, size, angle, tilt) ? reachOfPicture(ctx, ROOM / 2, size) : null;

	const flat = reachAt(0, 0);
	if (!flat) return null;
	const middle: Frame['middle'] = [(flat.right - flat.left) / 2, (flat.bottom - flat.top) / 2];
	const reach: Reach = { left: 0, right: 0, top: 0, bottom: 0 };
	for (let turn = 0; turn < TURNS; turn++) {
		const angle = (turn / TURNS) * Math.PI * 2;
		const seen = reachAt(angle, VIEW_TILT);
		if (!seen) return null;
		const [x, y] = shifted(middle, angle);
		reach.left = Math.max(reach.left, seen.left + x);
		reach.right = Math.max(reach.right, seen.right - x);
		reach.top = Math.max(reach.top, seen.top + y);
		reach.bottom = Math.max(reach.bottom, seen.bottom - y);
	}
	return { middle, reach };
}

/**
 * Draws a ship turning around the middle of its shape, so that every ship fills as much of its
 * square. It's measured again when what `look` gives is replaced.
 */
export function framed(draw: DrawShip, look?: () => unknown) {
	let frame: Frame | null = null;
	let measured: unknown;
	return (
		ctx: CanvasRenderingContext2D,
		across: number,
		angle: number,
		tilt = VIEW_TILT
	): boolean => {
		const now = look?.();
		if (now !== measured) frame = null;
		measured = now;
		frame ??= measure(draw);
		if (!frame) return false;
		const { left, right, top, bottom } = frame.reach;
		const size = (across * FILLS) / Math.max(left + right, top + bottom);
		const [x, y] = shifted(frame.middle, angle, tilt);
		ctx.translate(
			(across - size) / 2 - (x + (right - left) / 2) * size,
			(across - size) / 2 - (y + (bottom - top) / 2) * size
		);
		return draw(ctx, size, angle, tilt);
	};
}
