import { afterPaint } from '$lib/client/afterPaint';
import { STARTING_CITIES, STARTING_SHELL } from '$lib/data/orbitalVelocity/lookTuning';
import { PLANET_LOOKS } from '$lib/data/orbitalVelocity/planets';
import type { Planet, PlanetLook } from '$lib/types/orbitalVelocity';
import { isCalm } from './graphics';
import { gentle, nextFrame, type Pause } from './pause';
import { warmPlanetShaders } from './planetMaps';
import { PlanetRenderer } from './planetRenderer';
import { planetRecipe } from './planetTypes';
import { between, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import { randomLook } from '$lib/orbitalVelocity/randomLook';
import { randomProps } from './randomize';
import { Stage } from './stage';
import { easeZoom, wheelFactor } from './zoom';

/** Only its shape matters, not its place. The size is enough for the detailed maps. */
const RADIUS = 200;
/** How much wider the planet's place in the menu is than the planet, to fit its rings and the glow around it. */
export const MENU_PLANET_ROOM = 1.55;
/** How far from the middle rings, flames and flares may reach, in planet radii. */
const REACH = 1.48;
/** The closest rings get to the planet, in its radii. */
const RING_START = 1.1;
const SETTLE_MS = 1500;
/** Slow enough for the next planet to be ready by the time the last one is gone. */
const FADE_OUT_MS = 1800;
const FADE_IN_MS = 2200;
const CLOSEST = 6;

/** Seeds go from 0 up to this, so they're short enough to write down. */
export const MENU_SEEDS = 1000000;
export const newMenuSeed = () => Math.floor(Math.random() * MENU_SEEDS);

/** A random version of one of the ready-made looks, with or without air, clouds, a shell, rings and cities. */
function randomMenuLook(random: Random): PlanetLook {
	const chance = (odds: number) => random() < odds;
	const looks: PlanetLook[] = Object.values(PLANET_LOOKS);
	const base = structuredClone(looks[Math.floor(random() * looks.length)]);
	if (base.surface.type === 'star') {
		const { surface, ...rest } = randomLook(base, random);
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
	base.cities = base.surface.type !== 'gas' && chance(0.45) ? STARTING_CITIES : null;
	const look = randomLook(base, random);
	if (look.rings) {
		// Shrunk to fit, but still as wide or thin next to the others as their style is.
		const usual = look.rings.outer - look.rings.inner;
		const width = Math.min(usual * between(random, [0.25, 0.45]), REACH - RING_START);
		const inner = between(random, [RING_START, REACH - width]);
		look.rings = { ...look.rings, inner, outer: inner + width };
	}
	return look;
}

/** Every kind of ground's shaders, so that a double-click never waits on compiling one. */
function warmEveryKind(): void {
	const recipes = Object.values(PLANET_LOOKS).map(({ surface }) => planetRecipe(surface));
	warmPlanetShaders(recipes.flatMap(({ height, color }) => (height ? [height, color] : [color])));
}

/** The title screen's planet for a seed's random numbers. */
export const randomPlanet = (random: Random): Planet => ({
	id: 'menu',
	kind: 'planet',
	name: '',
	description: '',
	landable: false,
	shipyard: false,
	outfitter: false,
	x: 0,
	y: 0,
	orbit: null,
	...randomProps({ kind: 'planet' }, random),
	...randomMenuLook(random),
	radius: RADIUS
});

function makePlanet(stage: Stage, pause: Pause, seed: number) {
	const planet = randomPlanet(seededRandom(seed));
	const renderer = new PlanetRenderer(stage, { objects: [planet] });
	renderer
		.start(pause)
		.catch((err) => console.error('[orbital-velocity] menu planet failed:', err));
	return { planet, renderer, seed };
}

/** The wheel zooms around the pointer, starting from the planet. Zooming all the way out puts it back. */
function planetZoom(canvas: HTMLCanvasElement, place: HTMLElement, area: HTMLElement) {
	let now = 1;
	let wanted = 1;
	let [pointerX, pointerY] = [0, 0];
	/** How far the planet's middle is from its place. */
	let [offX, offY] = [0, 0];

	/** Where the planet's place is on the canvas, which is mirrored where only its right side shows. */
	const home = () => {
		const view = canvas.getBoundingClientRect();
		const { left, top, width, height } = place.getBoundingClientRect();
		const mirrored = new DOMMatrix(getComputedStyle(canvas).transform).a < 0;
		const across = (clientX: number) => (mirrored ? view.right - clientX : clientX - view.left);
		const [x, y] = [across(left + width / 2), top + height / 2 - view.top];
		return { x, y, width, radius: width / 2 / MENU_PLANET_ROOM, across, top: view.top };
	};

	const wheel = (event: WheelEvent) => {
		if (event.ctrlKey) return;
		const { x, y, radius, across, top } = home();
		const [toX, toY] = [across(event.clientX), event.clientY - top];
		const over = Math.hypot(toX - x, toY - y) < radius;
		if (wanted === 1 && now === 1 && (!over || event.deltaY >= 0)) return;
		event.preventDefault();
		[pointerX, pointerY] = [toX, toY];
		wanted = Math.min(CLOSEST, Math.max(1, wanted * wheelFactor(event)));
	};
	area.addEventListener('wheel', wheel, { passive: false });

	/** Moves on by `dt` seconds. Returns the planet's middle on the canvas, and its place's size. */
	const step = (dt: number) => {
		const { x, y, width, radius } = home();
		const before = now;
		now = easeZoom(now, wanted, dt);
		const grown = now / before;
		offX = pointerX - x + (x + offX - pointerX) * grown;
		offY = pointerY - y + (y + offY - pointerY) * grown;
		const farthest = radius * (now - 1);
		const fit = Math.min(1, farthest / (Math.hypot(offX, offY) || 1));
		offX *= fit;
		offY *= fit;
		return { x: x + offX, y: y + offY, width: width * now, zoomed: wanted > 1 };
	};
	return { step, dispose: () => area.removeEventListener('wheel', wheel) };
}

interface MenuPlanetOptions {
	/** Where the planet goes when it isn't zoomed in on. */
	place: HTMLElement;
	/** Where the wheel zooms. */
	area: HTMLElement;
	seed: number;
	onseed: (seed: number) => void;
	onzoom: (zoomed: boolean) => void;
}

/**
 * Draws the title screen's planet on a canvas that covers the menu, until it's disposed. A seed always
 * gives the same planet. Double-clicking its place fades it out, and a new one in once that has been
 * made, which `onseed` hears of. `show` does the same for a given seed.
 */
export function menuPlanet(
	canvas: HTMLCanvasElement,
	{ place, area, seed, onseed, onzoom }: MenuPlanetOptions
): { show: (seed: number) => void; dispose: () => void } {
	const stage = Stage.create(canvas, true);
	if (!stage) return { show: () => {}, dispose: () => {} };
	const settled = afterPaint();
	let shown = makePlanet(stage, () => settled.then(nextFrame), seed);
	let next: typeof shown | null = null;
	let opacity = 1;

	const zoom = planetZoom(canvas, place, area);
	let zoomed = false;
	let drawn = '';
	let madeAt = Infinity;
	let warmed = false;
	let last = performance.now();
	let frame = requestAnimationFrame(function loop(now) {
		frame = requestAnimationFrame(loop);
		const elapsed = Math.min(50, now - last);
		last = now;
		if (next) {
			opacity = Math.max(0, opacity - elapsed / FADE_OUT_MS);
			if (opacity === 0 && next.renderer.made) {
				shown.renderer.dispose();
				shown = next;
				next = null;
				onseed(shown.seed);
				madeAt = Infinity;
			}
		} else if (shown.renderer.made) opacity = Math.min(1, opacity + elapsed / FADE_IN_MS);
		canvas.style.opacity = String(opacity * opacity * (3 - 2 * opacity));

		const at = zoom.step(elapsed / 1000);
		if (at.zoomed !== zoomed) onzoom((zoomed = at.zoomed));
		const dpr = window.devicePixelRatio || 1;
		const columns = Math.round(canvas.clientWidth * dpr);
		const rows = Math.round(canvas.clientHeight * dpr);
		if (!columns || !rows || !at.width || opacity === 0) return;
		if (madeAt === Infinity && shown.renderer.made) {
			if (!warmed) warmEveryKind();
			warmed = true;
			madeAt = now;
		}
		const still = isCalm() && now - madeAt > SETTLE_MS;
		const wanted = [columns, rows, at.x, at.y, at.width].join();
		if (still && drawn === wanted) return;
		drawn = wanted;
		if (canvas.width !== columns) canvas.width = columns;
		if (canvas.height !== rows) canvas.height = rows;
		const unit = at.width / (RADIUS * 2 * MENU_PLANET_ROOM);
		if (at.zoomed && shown.renderer.made) shown.renderer.sharpen(RADIUS * unit * dpr);
		const [w, h] = [columns / dpr / unit, rows / dpr / unit];
		stage.begin(unit * dpr);
		shown.renderer.draw(shown.planet, w / 2 - at.x / unit, h / 2 - at.y / unit, w, h);
	});

	const show = (wanted: number) => {
		if (wanted === (next ?? shown).seed) return;
		next?.renderer.dispose();
		next = makePlanet(stage, gentle, wanted);
	};
	const change = () => {
		if (opacity === 1 && !next) show(newMenuSeed());
	};
	place.addEventListener('dblclick', change);

	const dispose = () => {
		cancelAnimationFrame(frame);
		place.removeEventListener('dblclick', change);
		zoom.dispose();
		shown.renderer.dispose();
		next?.renderer.dispose();
		stage.dispose();
	};
	return { show, dispose };
}
