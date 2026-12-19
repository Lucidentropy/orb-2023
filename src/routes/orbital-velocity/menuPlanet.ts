import { afterPaint } from '$lib/client/afterPaint';
import { PLANET_LOOKS } from '$lib/data/orbitalVelocity/planets';
import type { Planet } from '$lib/types/orbitalVelocity';
import { isCalm } from './graphics';
import { nextFrame } from './pause';
import { PlanetRenderer } from './planetRenderer';

/** Only its shape matters, not its place. The size is enough for the detailed maps. */
const RADIUS = 200;
/** How much wider the canvas is than the planet, to fit the glow around it. */
export const MENU_PLANET_ROOM = 1.15;
const SETTLE_MS = 1500;

const planet: Planet = {
	id: 'menu',
	kind: 'planet',
	name: '',
	description: '',
	landable: false,
	shipyard: false,
	x: 0,
	y: 0,
	orbit: null,
	radius: RADIUS,
	axis: [0.3, 0.9, 0.2],
	spin: 0.03,
	...PLANET_LOOKS.earthlike
};

/** Draws the title screen's planet on a square canvas, until the canvas is removed. */
export function menuPlanet(canvas: HTMLCanvasElement): () => void {
	const ctx = canvas.getContext('2d')!;
	const renderer = new PlanetRenderer({ objects: [planet] });
	const settled = afterPaint();
	renderer
		.start(() => settled.then(nextFrame))
		.catch((err) => console.error('[orbital-velocity] menu planet failed:', err));

	const view = RADIUS * 2 * MENU_PLANET_ROOM;
	let madeAt = Infinity;
	let frame = requestAnimationFrame(function loop(now) {
		frame = requestAnimationFrame(loop);
		const pixels = Math.round(canvas.clientWidth * (window.devicePixelRatio || 1));
		if (!pixels) return;
		if (madeAt === Infinity && renderer.made) madeAt = now;
		const still = isCalm() && now - madeAt > SETTLE_MS;
		if (still && canvas.width === pixels) return;
		if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
		const scale = pixels / view;
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		ctx.clearRect(0, 0, view, view);
		renderer.draw(ctx, planet, 0, 0, view, view);
	});

	return () => {
		cancelAnimationFrame(frame);
		renderer.dispose();
	};
}
