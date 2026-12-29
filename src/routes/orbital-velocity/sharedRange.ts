import { afterPaint } from '$lib/client/afterPaint';
import { OutfitRange } from './outfitRange';
import { Stage } from './stage';

export interface SharedRange {
	canvas: HTMLCanvasElement;
	stage: Stage;
	range: OutfitRange;
}

let opening: Promise<SharedRange | null> | null = null;
let ready: SharedRange | null = null;

async function open(): Promise<SharedRange | null> {
	await afterPaint();
	const canvas = document.createElement('canvas');
	canvas.className = 'block size-full';
	const stage = Stage.create(canvas, true);
	if (!stage) return null;
	const range = new OutfitRange(stage);
	await range.start();
	return { canvas, stage, range };
}

/**
 * The one range that all pages of the Codex show outfits on, or null where there's no WebGL. Its
 * shaders take Firefox seconds to compile, with the page frozen, so it stays until `closeRange`.
 */
export function openRange(): Promise<SharedRange | null> {
	if (ready?.stage.lost) closeRange();
	if (opening) return opening;
	const made = (opening = open());
	made.then(
		(shared) => {
			if (opening === made) ready = shared;
		},
		() => {
			if (opening === made) opening = null;
		}
	);
	return made;
}

export function closeRange(): void {
	const last = opening;
	opening = ready = null;
	void last
		?.then((shared) => {
			shared?.range.dispose();
			shared?.stage.dispose();
		})
		.catch(() => {});
}
