// src/lib/client/brokenImage.ts

/** Calls onBroken when the image fails, including failures that happened before hydration. */
export function brokenImage(img: HTMLImageElement, onBroken: () => void) {
	const handle = () => onBroken();
	if (img.complete && img.naturalWidth === 0) handle();
	img.addEventListener('error', handle);

	return {
		destroy() {
			img.removeEventListener('error', handle);
		}
	};
}
