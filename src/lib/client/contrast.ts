type Rgb = [number, number, number];

let ctx: CanvasRenderingContext2D | null = null;

/** Resolves any CSS color (including oklab and color-mix output) to sRGB by painting it over `under`. */
function toRgb(color: string, under = '#000'): Rgb {
	ctx ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
	if (!ctx) return [0, 0, 0];
	ctx.clearRect(0, 0, 1, 1);
	ctx.fillStyle = under;
	ctx.fillRect(0, 0, 1, 1);
	ctx.fillStyle = color;
	ctx.fillRect(0, 0, 1, 1);
	const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
	return [r, g, b];
}

function luminance([r, g, b]: Rgb): number {
	const lin = (c: number) => {
		c /= 255;
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio of a text color over a background color. */
export function contrastRatio(text: string, background: string): number {
	const bg = toRgb(background);
	const fg = toRgb(text, `rgb(${bg.join(',')})`);
	const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
	return (hi + 0.05) / (lo + 0.05);
}
