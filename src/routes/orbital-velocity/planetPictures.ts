import { afterPaint } from '$lib/client/afterPaint';
import { seededRandom } from '$lib/orbitalVelocity/random';
import { MENU_PLANET_ROOM, randomPlanet } from './menuPlanet';
import { nextFrame } from './pause';
import { PlanetRenderer } from './planetRenderer';
import { Stage } from './stage';

/** Milliseconds for a planet to fade in once it's made. */
const FADE = 850;

interface Picture {
	seed: number;
	/** A square 2D canvas, see-through until its planet is on it. */
	canvas: HTMLCanvasElement;
}

/** Draws the title screen's planet for each seed, one after another on one WebGL stage, until `signal` aborts. */
export async function drawPlanets(pictures: Picture[], signal: AbortSignal): Promise<void> {
	await afterPaint();
	if (signal.aborted) return;
	const stage = Stage.create(document.createElement('canvas'), true);
	if (!stage) throw new Error('No WebGL 2');
	try {
		for (const { seed, canvas } of pictures) {
			const planet = randomPlanet(seededRandom(seed));
			const renderer = new PlanetRenderer(stage, { objects: [planet] });
			try {
				await renderer.start(nextFrame);
				await new Promise((resolve) => setTimeout(resolve, FADE));
				if (signal.aborted) return;
				const pixels = Math.round(canvas.clientWidth * (window.devicePixelRatio || 1));
				const view = planet.radius * 2 * MENU_PLANET_ROOM;
				canvas.width = canvas.height = pixels;
				const ctx = canvas.getContext('2d')!;
				ctx.setTransform(pixels / view, 0, 0, pixels / view, 0, 0);
				stage.print(ctx, () => renderer.draw(planet, 0, 0, view, view));
				canvas.style.opacity = '1';
			} finally {
				renderer.dispose();
			}
			await afterPaint();
			if (signal.aborted) return;
		}
	} finally {
		stage.dispose();
	}
}
