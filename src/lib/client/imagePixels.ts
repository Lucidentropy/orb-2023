/** Reads an image's RGBA pixels once, so WebGL uploads of its tiles don't re-decode the whole image each call. */
export function imagePixels(img: HTMLImageElement): Uint8ClampedArray {
	const canvas = new OffscreenCanvas(img.width, img.height);
	const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
	ctx.drawImage(img, 0, 0);
	return ctx.getImageData(0, 0, img.width, img.height).data;
}
