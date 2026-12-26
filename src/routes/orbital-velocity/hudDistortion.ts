/** Height of the strips the picture is cut into, in CSS pixels. */
const STRIP = 4;
/** How far strips are pushed sideways, and how far off the ghost image is, at the worst. */
const SWAY = 15;
const GHOST = 9;
/** Most specks at once, and how often the torn strips and the specks change, a second. */
const SPECKS = 350;
const TEARS = 12;

let copy: CanvasRenderingContext2D | null = null;

const noise = (index: number, tick: number) => {
	const value = Math.sin(index * 12.9898 + tick * 78.233) * 43758.5453;
	return value - Math.floor(value);
};

/**
 * Bends what's drawn in a part of a canvas into waves, with torn strips, a ghost image and specks,
 * all of it worse the higher `strength` is, 0 to 1. `area` is in the canvas's CSS pixels. The
 * picture is copied once and drawn back in strips, as every copy of a canvas onto itself costs a
 * whole one.
 */
export function distort(
	ctx: CanvasRenderingContext2D,
	area: { x: number; y: number; width: number; height: number },
	strength: number,
	seconds: number,
	color: string
): void {
	const { canvas } = ctx;
	const scale = canvas.width / (canvas.clientWidth || canvas.width);
	const left = Math.max(0, Math.floor(area.x * scale));
	const top = Math.max(0, Math.floor(area.y * scale));
	const width = Math.min(canvas.width - left, Math.ceil(area.width * scale));
	const height = Math.min(canvas.height - top, Math.ceil(area.height * scale));
	if (strength <= 0 || width <= 0 || height <= 0) return;

	copy ??= document.createElement('canvas').getContext('2d');
	if (!copy) return;
	const from = copy.canvas;
	if (from.width < width || from.height < height) {
		from.width = Math.max(from.width, width);
		from.height = Math.max(from.height, height);
	} else copy.clearRect(0, 0, width, height);
	copy.drawImage(canvas, left, top, width, height, 0, 0, width, height);

	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.clearRect(left, top, width, height);
	const tick = Math.floor(seconds * TEARS);
	const strip = Math.max(1, Math.round(STRIP * scale));
	for (let y = 0; y < height; y += strip) {
		const at = y / scale;
		const wave =
			0.6 * Math.sin(at * 0.019 + seconds * 2.3) + 0.4 * Math.sin(at * 0.061 - seconds * 4.1);
		const block = Math.floor(at / 14);
		const torn = noise(block, tick) < strength * 0.16 ? noise(block, tick + 7) * 3 - 1.5 : 0;
		const shift = (wave + torn) * SWAY * strength * scale;
		const tall = Math.min(strip, height - y);
		ctx.drawImage(from, 0, y, width, tall, left + shift, top + y, width, tall);
	}
	ctx.globalAlpha = 0.45 * strength;
	const off = GHOST * strength * scale;
	ctx.drawImage(
		from,
		0,
		0,
		width,
		height,
		left + off * Math.sin(seconds * 3.1),
		top + off * 0.5 * Math.cos(seconds * 2.3),
		width,
		height
	);
	ctx.fillStyle = color;
	const specks = Math.floor(SPECKS * strength);
	for (let speck = 0; speck < specks; speck++)
		ctx.fillRect(
			left + noise(speck, tick) * width,
			top + noise(speck, tick + 3) * height,
			scale * (speck % 9 ? 1.5 : 7),
			scale
		);
	ctx.restore();
}
