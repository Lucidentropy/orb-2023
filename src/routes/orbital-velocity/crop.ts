import type { Stage } from './stage';

/** The part of a square picture that's inside the view, in the picture's own pixels from its top left. */
export interface Crop {
	/** Size of the whole picture. */
	pixels: number;
	left: number;
	top: number;
	columns: number;
	rows: number;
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
		rows: Math.min(pixels, Math.ceil(bottom))
	};
	crop.columns -= crop.left;
	crop.rows -= crop.top;
	return crop.columns > 0 && crop.rows > 0 ? crop : null;
}

/**
 * Starts a picture that only has the crop in it. Returns the height that `clipCrop` needs. Models get
 * depth and smooth edges.
 */
export function startCrop(stage: Stage, crop: Crop, models: boolean): number {
	const { pixels, left, top, columns, rows } = crop;
	const height = stage.startPicture(columns, rows, models);
	stage.gl.viewport(-left, height + top - pixels, pixels, pixels);
	return height;
}

/** Limits drawing to the middle of the picture, as a share of its size, or to all of it. */
export function clipCrop(
	gl: WebGL2RenderingContext,
	height: number,
	crop: Crop,
	share = Infinity
): void {
	const { pixels, left, top, columns, rows } = crop;
	const reach = (pixels / 2) * share + 2;
	const [x, y] = [pixels / 2 - left, pixels / 2 - top];
	const x0 = Math.max(0, Math.floor(x - reach));
	const y0 = Math.max(0, Math.floor(y - reach));
	const x1 = Math.min(columns, Math.ceil(x + reach));
	const y1 = Math.min(rows, Math.ceil(y + reach));
	gl.scissor(x0, height - y1, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
}

/** Puts the crop where it belongs on the stage, with the picture's middle at (`x`, `y`). */
export function drawCrop(
	stage: Stage,
	{ pixels, left, top, columns, rows }: Crop,
	x: number,
	y: number,
	size: number
): void {
	const unit = (size * 2) / pixels;
	stage.paint(
		columns,
		rows,
		x - size + left * unit,
		y - size + top * unit,
		columns * unit,
		rows * unit
	);
}
