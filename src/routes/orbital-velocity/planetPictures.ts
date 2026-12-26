import { afterPaint } from '$lib/client/afterPaint';
import { STARTING_SKY } from '$lib/data/orbitalVelocity/skyTuning';
import { PHENOMENON_SIZES } from '$lib/data/orbitalVelocity/spaceObjects';
import { readCreationSeed } from '$lib/orbitalVelocity/creationSeed';
import type { Phenomenon } from '$lib/types/orbitalVelocity';
import { creationOf, phenomenonFor, tunedPlanet } from './creatorRandom';
import { STARTING_LIGHT, systemOf } from './creatorView';
import { MENU_PLANET_ROOM } from './menuPlanet';
import { nextFrame } from './pause';
import { PlanetRenderer } from './planetRenderer';
import { Stage } from './stage';
import { SystemScene } from './systemScene';

/** Milliseconds for a planet to fade in once it's made. */
const FADE = 850;

interface Picture {
	seed: string;
	/** A square 2D canvas, see-through until its planet is on it. */
	canvas: HTMLCanvasElement;
}

function fitted(canvas: HTMLCanvasElement, view: number): CanvasRenderingContext2D {
	const pixels = Math.round(canvas.clientWidth * (window.devicePixelRatio || 1));
	canvas.width = canvas.height = pixels;
	const ctx = canvas.getContext('2d')!;
	ctx.setTransform(pixels / view, 0, 0, pixels / view, 0, 0);
	return ctx;
}

async function drawPhenomenon(
	stage: Stage,
	object: Phenomenon,
	canvas: HTMLCanvasElement,
	signal: AbortSignal
): Promise<void> {
	const system = systemOf(object, STARTING_SKY, STARTING_LIGHT, null);
	const scene = new SystemScene(stage, system, canvas.clientWidth, nextFrame);
	try {
		while (!scene.ready && !signal.aborted) await nextFrame();
		if (signal.aborted) return;
		const { width, height } = PHENOMENON_SIZES[object.phenomenon];
		const view = Math.max(width, height);
		stage.print(fitted(canvas, view), () => scene.draw(0, 0, view, view, { x: 0, y: 0 }));
		canvas.style.opacity = '1';
	} finally {
		scene.dispose();
	}
}

/** Draws the planet, star or phenomenon for each seed, one after another on one WebGL stage, until `signal` aborts. */
export async function drawPlanets(pictures: Picture[], signal: AbortSignal): Promise<void> {
	await afterPaint();
	if (signal.aborted) return;
	const stage = Stage.create(document.createElement('canvas'), true);
	if (!stage) throw new Error('No WebGL 2');
	try {
		for (const { seed, canvas } of pictures) {
			const wanted = readCreationSeed(seed);
			const made = wanted && creationOf(wanted);
			if (!made) continue;
			if ('look' in made) {
				await drawPhenomenon(stage, phenomenonFor(made.look), canvas, signal);
				if (signal.aborted) return;
				continue;
			}
			const planet = tunedPlanet(wanted.seed, made.tuned);
			const renderer = new PlanetRenderer(stage, { objects: [planet] });
			try {
				await renderer.start(nextFrame);
				await new Promise((resolve) => setTimeout(resolve, FADE));
				if (signal.aborted) return;
				const view = planet.radius * 2 * MENU_PLANET_ROOM;
				stage.print(fitted(canvas, view), () => renderer.draw(planet, 0, 0, view, view));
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
