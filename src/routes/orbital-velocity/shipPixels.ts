import { sheet, type Rgb } from './barPixels';
import { gridOn, inksOf, layPixels, pixelate } from './helmetPixels';

/** Pixels across a ship, next to a ready-made head of 64. */
export const SHIP_PIXELS = 56;
/** The most colors a ship is made of, and how many bits of each part tell two apart. */
const COLORS = 8;
const BITS = 3;

/** How many times finer a ship that turns is drawn before it's made of pixels. */
const FINER = 2;

const made = new Map<string, Promise<string>>();

/** The colors there's the most of in a picture. */
function colorsIn(picture: HTMLImageElement): Rgb[] {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = SHIP_PIXELS;
	const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
	ctx.drawImage(picture, 0, 0, SHIP_PIXELS, SHIP_PIXELS);
	const { data } = ctx.getImageData(0, 0, SHIP_PIXELS, SHIP_PIXELS);
	const sums = new Map<number, [...Rgb, number]>();
	for (let at = 0; at < data.length; at += 4) {
		if (data[at + 3] < 200) continue;
		const [r, g, b] = data.subarray(at, at + 3);
		const key = [r, g, b].reduce((all, part) => (all << BITS) | (part >> (8 - BITS)), 0);
		const sum = sums.get(key) ?? [0, 0, 0, 0];
		sums.set(key, [sum[0] + r, sum[1] + g, sum[2] + b, sum[3] + 1]);
	}
	return [...sums.values()]
		.sort((a, b) => b[3] - a[3])
		.slice(0, COLORS)
		.map(([r, g, b, count]) => [r / count, g / count, b / count]);
}

async function load(url: string): Promise<HTMLImageElement> {
	const picture = new Image();
	picture.src = url;
	await picture.decode();
	return picture;
}

async function make(url: string, size: number): Promise<string> {
	const picture = await load(url);
	return pixelate(picture, size, inksOf(colorsIn(picture))).toDataURL();
}

/** Paints a ship that `draw` draws smoothly in pixel art, in the colors of its ready-made picture. */
export function pixelView(
	url: string,
	draw: (ctx: CanvasRenderingContext2D, size: number, angle: number) => boolean
) {
	let inks: Rgb[] | null = null;
	void load(url).then((picture) => (inks = inksOf(colorsIn(picture))));
	const { canvas, ctx: fine } = sheet(1, 1);
	return ({ canvas: onto }: CanvasRenderingContext2D, _size: number, angle: number): boolean => {
		const grid = gridOn(onto);
		if (!inks || !grid.width) return false;
		const side = grid.size * FINER;
		if (canvas.width !== side) canvas.width = canvas.height = side;
		fine.setTransform(1, 0, 0, 1, 0, 0);
		fine.clearRect(0, 0, side, side);
		if (!draw(fine, side, angle)) return false;
		layPixels(onto, pixelate(canvas, grid.size, inks), grid);
		return true;
	};
}

/** The address of a ship's ready-made picture in pixel art, which is only made once. */
export function pixelShip(url: string, size = SHIP_PIXELS): Promise<string> {
	const key = `${size} ${url}`;
	let picture = made.get(key);
	if (!picture) made.set(key, (picture = make(url, size)));
	return picture;
}
