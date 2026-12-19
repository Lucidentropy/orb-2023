/** The part of a square picture that's inside the view, in the picture's own pixels from its top left. */
export interface Crop {
	/** Size of the whole picture. */
	pixels: number;
	left: number;
	top: number;
	columns: number;
	rows: number;
	/** The most of the picture this view could ever show. */
	widest: number;
	tallest: number;
}

/**
 * Crops a picture reaching `size` CSS pixels from (`x`, `y`) to a view `w` by `h`, so large objects cost
 * no more than what shows of them. Returns null if none of it does.
 */
export function cropToView(
	x: number,
	y: number,
	size: number,
	w: number,
	h: number,
	scale: number
): Crop | null {
	const pixels = Math.ceil(size * 2 * scale);
	const [left, right] = [size - x, size - x + w].map((edge) => edge * scale);
	const [top, bottom] = [size - y, size - y + h].map((edge) => edge * scale);
	const crop = {
		pixels,
		left: Math.max(0, Math.floor(left)),
		top: Math.max(0, Math.floor(top)),
		columns: Math.min(pixels, Math.ceil(right)),
		rows: Math.min(pixels, Math.ceil(bottom)),
		widest: Math.min(pixels, Math.ceil(w * scale) + 1),
		tallest: Math.min(pixels, Math.ceil(h * scale) + 1)
	};
	crop.columns -= crop.left;
	crop.rows -= crop.top;
	return crop.columns > 0 && crop.rows > 0 ? crop : null;
}

/**
 * Sets a WebGL canvas up to draw only the crop into its top left corner, and clears that. Resizing is
 * slow, so the canvas only grows, and at once to the most it needs rather than as more slides into view.
 */
export function startCrop(gl: WebGL2RenderingContext, crop: Crop, clear: number): void {
	const canvas = gl.canvas;
	if (canvas.width < crop.widest) canvas.width = crop.widest;
	if (canvas.height < crop.tallest) canvas.height = crop.tallest;
	const { pixels, left, top } = crop;
	gl.viewport(-left, canvas.height + top - pixels, pixels, pixels);
	gl.enable(gl.SCISSOR_TEST);
	clipCrop(gl, crop);
	gl.clear(clear);
}

/** Limits drawing to the middle of the picture, as a share of its size, or to all of it. */
export function clipCrop(gl: WebGL2RenderingContext, crop: Crop, share = Infinity): void {
	const { height } = gl.canvas;
	const { pixels, left, top, columns, rows } = crop;
	const reach = (pixels / 2) * share + 2;
	const [x, y] = [pixels / 2 - left, pixels / 2 - top];
	const x0 = Math.max(0, Math.floor(x - reach));
	const y0 = Math.max(0, Math.floor(y - reach));
	// A little more than is drawn, as scaling the copy blends in the pixels just outside it.
	const x1 = Math.min(columns + 2, Math.ceil(x + reach));
	const y1 = Math.min(rows + 2, Math.ceil(y + reach));
	gl.scissor(x0, height - y1, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
}

/** Copies the crop to where it belongs on a 2D canvas, with the picture's middle at (`x`, `y`). */
export function drawCrop(
	ctx: CanvasRenderingContext2D,
	canvas: HTMLCanvasElement,
	{ pixels, left, top, columns, rows }: Crop,
	x: number,
	y: number,
	size: number
): void {
	const unit = (size * 2) / pixels;
	ctx.drawImage(
		canvas,
		0,
		0,
		columns,
		rows,
		x - size + left * unit,
		y - size + top * unit,
		columns * unit,
		rows * unit
	);
}
