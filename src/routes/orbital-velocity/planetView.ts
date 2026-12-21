import { afterPaint } from '$lib/client/afterPaint';
import type { Planet } from '$lib/types/orbitalVelocity';
import { nextFrame } from './pause';
import { PlanetRenderer } from './planetRenderer';
import { Stage } from './stage';

/** Only its shape matters, not its place. The size is enough for the detailed maps. */
const RADIUS = 200;
/** How much wider the view is than the planet, for its rings and air. */
const ROOM = 1.6;

/** Draws one planet, as it looks in its system, turning on a square canvas until the canvas is removed. */
export function planetView(planet: Planet) {
	return (canvas: HTMLCanvasElement): (() => void) => {
		const stage = Stage.create(canvas, true);
		if (!stage) return () => {};
		const shown: Planet = { ...structuredClone(planet), x: 0, y: 0, orbit: null, radius: RADIUS };
		const renderer = new PlanetRenderer(stage, { objects: [shown] });
		const settled = afterPaint();
		renderer
			.start(() => settled.then(nextFrame))
			.catch((err) => console.error('[orbital-velocity] codex planet failed:', err));
		const view = RADIUS * 2 * ROOM;
		let frame = requestAnimationFrame(function loop() {
			frame = requestAnimationFrame(loop);
			const pixels = Math.round(canvas.clientWidth * (window.devicePixelRatio || 1));
			if (!pixels || !renderer.made) return;
			canvas.style.opacity = '1';
			if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
			stage.begin(pixels / view);
			renderer.draw(shown, 0, 0, view, view);
		});
		return () => {
			cancelAnimationFrame(frame);
			renderer.dispose();
			stage.dispose();
		};
	};
}
