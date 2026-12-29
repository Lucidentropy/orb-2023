import { afterPaint } from '$lib/client/afterPaint';
import { showSystem } from '$lib/data/orbitalVelocity/spaceObjects';
import type { Asteroid, SystemObject } from '$lib/types/orbitalVelocity';
import { isCalm } from './graphics';
import { nextFrame } from './pause';
import { Stage } from './stage';
import { SystemScene } from './systemScene';

/** Where the middle of an object goes on its canvas, in CSS pixels, and how many of those a unit of it gets. */
export interface Spot {
	x: number;
	y: number;
	zoom: number;
}

const STILL = { x: 0, y: 0 };
/** Radians a second that it's turned, on top of any spin of its own. */
const SPIN = 0.12;
/** Milliseconds for it to fade in once it's made. */
const FADE = 1000;
/** The radius that a planet is made at, in pixels. Larger ones get maps that take far more graphics memory. */
const MADE_AT = { least: 90, most: 690 };

/** Draws one thing from space as it looks in the game, turning, until its canvas is removed. Says once it's there, or that it can't be. */
export function objectView(
	object: SystemObject | Asteroid,
	place: (width: number, height: number) => Spot,
	said: (drawn: boolean) => void
) {
	return (canvas: HTMLCanvasElement): (() => void) => {
		const stage = Stage.create(canvas, true);
		if (!stage) {
			said(false);
			return () => {};
		}
		const shown = { ...structuredClone(object), x: 0, y: 0 };
		let size = 1;
		if ('kind' in shown) {
			shown.orbit = null;
			if (shown.kind === 'planet') {
				const { zoom } = place(canvas.clientWidth, canvas.clientHeight);
				const wanted = Math.max(MADE_AT.least, Math.min(MADE_AT.most, shown.radius * zoom));
				size = wanted / shown.radius;
				shown.radius = wanted;
			}
		}
		const settled = afterPaint();
		const scene = new SystemScene(stage, showSystem([shown]), 0, () => settled.then(nextFrame));
		let ready = 0;
		let last = performance.now();
		let frame = requestAnimationFrame(function loop(now) {
			frame = requestAnimationFrame(loop);
			const { clientWidth: w, clientHeight: h } = canvas;
			if (stage.lost) return said(false);
			if (!w || !h || !scene.ready) return;
			const dpr = Math.min(2, window.devicePixelRatio || 1);
			const [columns, rows] = [Math.round(w * dpr), Math.round(h * dpr)];
			if (canvas.width !== columns) canvas.width = columns;
			if (canvas.height !== rows) canvas.height = rows;
			if (!isCalm()) {
				const turned = (SPIN * (now - last)) / 1000;
				if ('kind' in shown) shown.turn = (shown.turn ?? 0) + turned;
				else shown.phase += turned;
			}
			last = now;
			const spot = place(w, h);
			const zoom = spot.zoom / size;
			stage.begin(dpr);
			scene.draw((w / 2 - spot.x) / zoom, (h / 2 - spot.y) / zoom, w, h, STILL, zoom, false);
			ready ||= now;
			if (now - ready > FADE) said(true);
		});
		return () => {
			cancelAnimationFrame(frame);
			scene.dispose();
			stage.dispose();
		};
	};
}
