import { afterPaint } from '$lib/client/afterPaint';
import { STARTING_SHELL } from '$lib/data/orbitalVelocity/lookTuning';
import { PLANET_LOOKS } from '$lib/data/orbitalVelocity/planets';
import type { Planet, PlanetLook } from '$lib/types/orbitalVelocity';
import { isCalm } from './graphics';
import { nextFrame } from './pause';
import { PlanetRenderer } from './planetRenderer';
import { randomLook, randomProps } from './randomize';

/** Only its shape matters, not its place. The size is enough for the detailed maps. */
const RADIUS = 200;
/** How much wider the canvas is than the planet, to fit its rings and the glow around it. */
export const MENU_PLANET_ROOM = 1.55;
/** How far from the middle rings, flames and flares may reach, in planet radii. */
const REACH = 1.48;
const SETTLE_MS = 1500;

const chance = (odds: number) => Math.random() < odds;

/** A random version of one of the ready-made looks, with or without air, clouds, a shell and rings. */
function randomMenuLook(): PlanetLook {
	const looks: PlanetLook[] = Object.values(PLANET_LOOKS);
	const base = structuredClone(looks[Math.floor(Math.random() * looks.length)]);
	if (base.surface.type === 'star') {
		const { surface, ...rest } = randomLook(base);
		if (surface.type !== 'star') return base;
		const corona = Math.min(surface.corona, REACH - 1);
		const flareHeight = Math.min(surface.flareHeight, (REACH - 1.05) / 1.15);
		return { ...rest, surface: { ...surface, corona, flareHeight } };
	}
	const { earthlike, ringedGiant } = PLANET_LOOKS;
	base.atmosphere = chance(0.8)
		? {
				...(base.atmosphere ?? earthlike.atmosphere),
				clouds: chance(0.65) ? earthlike.atmosphere.clouds : null,
				shell: chance(0.35) ? STARTING_SHELL : null
			}
		: null;
	base.rings = chance(0.4) ? ringedGiant.rings : null;
	const look = randomLook(base);
	if (look.rings) {
		const inner = 1.1 + Math.random() * 0.15;
		const outer = inner + 0.12 + Math.random() * (REACH - inner - 0.12);
		look.rings = { ...look.rings, inner, outer };
	}
	return look;
}

const randomPlanet = (): Planet => ({
	id: 'menu',
	kind: 'planet',
	name: '',
	description: '',
	landable: false,
	shipyard: false,
	x: 0,
	y: 0,
	orbit: null,
	...randomProps({ kind: 'planet' }),
	...randomMenuLook(),
	radius: RADIUS
});

/** Draws the title screen's planet, another one each time, on a square canvas, until the canvas is removed. */
export function menuPlanet(canvas: HTMLCanvasElement): () => void {
	const ctx = canvas.getContext('2d')!;
	const planet = randomPlanet();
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
