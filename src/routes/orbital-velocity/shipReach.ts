/** How far a ship's picture reaches from its middle, in the units of its length. */
export interface Reach {
	left: number;
	right: number;
	top: number;
	bottom: number;
}

/** Which way a ship points and how far the camera leans from straight above. */
export interface Pose {
	angle: number;
	tilt: number;
}

/**
 * How far a picture reaches from its middle, from its pixels. It's `half` units from the middle to
 * each edge, at `scale` pixels a unit.
 */
export function reachOfPicture(ctx: CanvasRenderingContext2D, half: number, scale: number): Reach {
	const { width: w, height: h } = ctx.canvas;
	const { data } = ctx.getImageData(0, 0, w, h);
	let [left, right, top, bottom] = [w, 0, h, 0];
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			if (data[(y * w + x) * 4 + 3] < 8) continue;
			left = Math.min(left, x);
			right = Math.max(right, x);
			top = Math.min(top, y);
			bottom = Math.max(bottom, y);
		}
	}
	if (left > right) return { left: half, right: half, top: half / 2, bottom: half / 2 };
	// A pixel more on every side, for what fell between the pixels.
	return {
		left: half - (left - 1) / scale,
		right: (right + 2) / scale - half,
		top: half - (top - 1) / scale,
		bottom: (bottom + 2) / scale - half
	};
}
