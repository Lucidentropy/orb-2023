import { afterPaint } from '$lib/client/afterPaint';
import {
	STARTING_CITIES,
	STARTING_MOONLETS,
	STARTING_SHELL
} from '$lib/data/orbitalVelocity/lookTuning';
import { MENU_SEEDS } from '$lib/data/orbitalVelocity/menuSeeds';
import { NO_FEATURES, PLANET_LOOKS } from '$lib/data/orbitalVelocity/planets';
import { OPEN_RINGS } from '$lib/data/orbitalVelocity/systems/generate';
import type { Planet, PlanetLook } from '$lib/types/orbitalVelocity';
import { compilesInBackground } from './compileProgram';
import { graphics, isCalm } from './graphics';
import { loadingScreen } from './loadingScreen.svelte';
import { gentle, nextFrame, type Pause } from './pause';
import { stopPlanetWork, warmPlanetShaders } from './planetMaps';
import { PlanetRenderer } from './planetRenderer';
import { planetRecipe } from './planetTypes';
import { between, seededRandom, type Random } from '$lib/orbitalVelocity/random';
import { randomLook } from '$lib/orbitalVelocity/randomLook';
import { spanOf } from '$lib/orbitalVelocity/starChanges';
import { randomProps } from './randomize';
import { Stage } from './stage';
import { viewScale } from './view';
import { easeZoom, wheelFactor } from './zoom';

/** Only its shape matters, not its place. The size is enough for the detailed maps. */
const RADIUS = 200;
/** How much wider the planet's place in the menu is than the planet, to fit its rings and the glow around it. */
export const MENU_PLANET_ROOM = 1.55;
/** The same for a planet of any look. Stars can have discs or a companion that reach much further. */
export const planetRoom = ({ surface }: Planet): number =>
	Math.max(
		MENU_PLANET_ROOM,
		surface.type === 'star' ? spanOf(surface) * (surface.dust ? 0.8 : 1.05) : 0
	);

/** How many times the size of its place in the menu the planet is drawn before any zooming. */
export const START_SIZE = 2.5;
/** How far from the middle rings, flames and flares may reach, in planet radii. */
const REACH = 1.48;
/** The closest rings get to the planet, in its radii. */
const RING_START = 1.1;
const SETTLE_MS = 1500;
/** Slow enough for the next planet to be ready by the time the last one is gone. */
const FADE_OUT_MS = 1800;
const FADE_IN_MS = 2200;
const CLOSEST = 6;
/**
 * Where compiling holds up the page, how long the planet waits before it starts loading, and how long
 * the pointer and keys have to be still before each step, so that the menu can be used first.
 */
const HEAD_START_MS = 1500;
const STILL_MS = 600;
/** Lets clicks through between two of those steps. */
const BREATHER_MS = 30;

export const newMenuSeed = () => Math.floor(Math.random() * MENU_SEEDS);

/**
 * A random version of one of the ready-made looks, with or without air, clouds, a shell, rings,
 * cities, rocks in orbit and a special feature.
 */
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
	// Decided last, so that seeds from before there were any still give the same planet.
	// Big rocks make a gas giant look small, and few have any. Rocky planets have them most.
	const giant = look.surface.type === 'gas';
	if (chance(giant ? 0.04 : look.surface.type === 'terran' ? 0.1 : 0.22)) {
		const wrecked = chance(0.3);
		const inner = between(random, [RING_START, 1.25]);
		look.moonlets = {
			...STARTING_MOONLETS,
			seed: Math.floor(random() * 900) + 1,
			count: Math.round(between(random, [8, 40]) * (giant ? 2.5 : 1)),
			inner,
			outer: between(random, [inner + 0.1, REACH - 0.06]),
			size: between(random, [0.05, 0.1]) * (giant ? 0.3 : 1),
			spread: between(random, [0.02, 0.1]),
			speed: (between(random, [2, 6]) * Math.PI) / 180,
			scrap: wrecked ? between(random, [0.4, 1]) : 0,
			tilt: look.rings?.tilt ?? between(random, [-0.1, 0.1]),
			angle: look.rings?.angle ?? between(random, [-0.15, 0.15])
		};
	}
	if (chance(0.25)) {
		const { type } = look.surface;
		const lights = { aurora: 1, lightning: type === 'lava' ? 0 : 0.6 };
		const choices =
			type === 'gas'
				? [{ heat: 0.9 }, lights, { aurora: 0.8 }]
				: type === 'terran'
					? [lights, { aurora: 0.8 }]
					: [{ caps: between(random, [0.15, 0.4]) }, lights, { plumes: 4 }];
		const seed = Math.floor(random() * 900) + 1;
		look.features = { ...NO_FEATURES, seed, ...choices[Math.floor(random() * choices.length)] };
	}
	const { surface } = look;
	const clouds = look.atmosphere?.clouds;
	if (clouds && surface.type === 'terran' && chance(0.6)) {
		clouds.cyclones = random() < 0.1 ? 1 : 0;
		clouds.bands = random() * 0.8;
	}
	if (surface.type === 'terran' && chance(0.6)) {
		surface.ranges = between(random, [0.4, 1]);
		surface.snow = random();
	}
	if (surface.type === 'gas' && chance(0.2)) {
		surface.haze = between(random, [0.6, 0.95]);
		surface.streaks = random() * 0.8;
		surface.turbulence *= 0.3;
	}
	if (chance(0.2))
		look.features = { ...(look.features ?? NO_FEATURES), moons: 1 + Math.floor(random() * 3) };
	if (look.rings) {
		if (chance(0.3)) look.rings.spokes = between(random, [0.3, 0.9]);
		if (look.rings.gapWidth > 0 && chance(0.4)) look.rings.shepherd = between(random, [0.2, 1]);
	}
	if (clouds && chance(0.5)) clouds.high = random() * 0.8;
	if (look.atmosphere) {
		look.atmosphere.sunset = random();
		if (surface.type === 'dunes' && chance(0.35))
			look.atmosphere.dust = between(random, [0.2, 0.8]);
		if (chance(0.12))
			look.features = { ...(look.features ?? NO_FEATURES), airglow: random() + 0.3 };
	}
	if (look.features?.heat) look.features.escape = between(random, [0.8, 2.2]);
	if (surface.type === 'terran') {
		if (chance(0.08)) look.features = { ...(look.features ?? NO_FEATURES), nightGlow: 0.8 };
		if (chance(0.6)) surface.rivers = random();
		if (chance(0.4)) surface.tundra = random();
	}
	if (surface.type === 'cratered' && chance(0.3)) surface.basin = between(random, [0.3, 1]);
	if (surface.type === 'ice') {
		if (chance(0.4)) surface.stripes = between(random, [0.5, 1]);
		if (chance(0.5)) surface.chaos = random();
	}
	if ((surface.type === 'ice' || surface.type === 'cratered') && chance(0.2)) {
		const marks = chance(0.3) ? { twoFaced: between(random, [0.6, 1]) } : { stain: random() };
		look.features = { ...(look.features ?? NO_FEATURES), ...marks };
	}
	if (surface.type === 'dunes' && chance(0.4)) surface.flats = between(random, [0.3, 0.75]);
	if (surface.type === 'cratered' && chance(0.3)) surface.metal = between(random, [0.4, 1]);
	if (look.atmosphere && surface.type !== 'terran' && surface.type !== 'gas' && chance(0.12)) {
		const [veil, layers] = [between(random, [0.85, 1]), random()];
		look.atmosphere = { ...look.atmosphere, haze: 0.7, veil, layers, clouds: null };
		look.cities = null;
	}
	const marked = surface.type !== 'gas' && surface.type !== 'lava' && !look.atmosphere?.veil;
	if (marked && chance(0.1)) {
		const impacts = 1 + Math.floor(random() ** 2 * 3);
		const impactSize = between(random, [0.2, 0.5]);
		look.features = { ...(look.features ?? NO_FEATURES), impacts, impactSize };
	}
	if (clouds && surface.type === 'terran' && chance(0.06)) clouds.storms = 1;
	// Seas make weather, so most worlds with any have clouds. Added last to keep each seed's planet.
	if (!clouds && surface.type === 'terran' && chance(0.85)) {
		const { atmosphere } = randomLook(earthlike, random);
		if (atmosphere?.clouds) {
			atmosphere.sunset = random();
			atmosphere.clouds.bands = random() * 0.8;
			if (chance(0.5)) atmosphere.clouds.high = random() * 0.8;
			look.atmosphere = { ...atmosphere, ...look.atmosphere, clouds: atmosphere.clouds };
		}
	}
	return look;
}

/** Every kind of ground's shaders, so that a double-click never waits on compiling one. */
function warmEveryKind(): void {
	const recipes = Object.values(PLANET_LOOKS).map(({ surface }) => planetRecipe(surface));
	warmPlanetShaders(recipes.flatMap(({ height, color }) => (height ? [height, color] : [color])));
}

/** The title screen's planet for a seed's random numbers. */
export function randomPlanet(random: Random): Planet {
	const props = randomProps({ kind: 'planet' }, random);
	const look = randomMenuLook(random);
	// Rings circle the equator, which leans toward the viewer enough to show them open.
	if (look.rings) {
		look.rings = { ...look.rings, tilt: 0, angle: 0 };
		props.axis = [props.axis[0], props.axis[1], Math.max(props.axis[2], OPEN_RINGS)];
	}
	return {
		id: 'menu',
		kind: 'planet',
		name: '',
		description: '',
		landable: false,
		shipyard: false,
		outfitter: false,
		postOffice: false,
		x: 0,
		y: 0,
		orbit: null,
		...props,
		...look,
		radius: RADIUS
	};
}

function makePlanet(stage: Stage, pause: Pause, seed: number) {
	const planet = randomPlanet(seededRandom(seed));
	const renderer = new PlanetRenderer(stage, { objects: [planet] });
	renderer
		.start(pause, !compilesInBackground(stage.gl))
		.catch((err) => console.error('[orbital-velocity] menu planet failed:', err));
	return { planet, renderer, seed };
}

/** A pause that lasts until the player has left the pointer and keys alone for a moment. */
function whenStill() {
	let stillAt = performance.now() + HEAD_START_MS;
	const stir = () => (stillAt = Math.max(stillAt, performance.now() + STILL_MS));
	const events = ['pointermove', 'pointerdown', 'keydown'];
	for (const event of events) window.addEventListener(event, stir);
	const pause: Pause = async () => {
		do
			await new Promise((resolve) =>
				setTimeout(resolve, Math.max(BREATHER_MS, stillAt - performance.now()))
			);
		while (performance.now() < stillAt);
	};
	const dispose = () => events.forEach((event) => window.removeEventListener(event, stir));
	return { pause, dispose };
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
		const { left, top, width: room, height } = place.getBoundingClientRect();
		const width = room * START_SIZE;
		const mirrored = new DOMMatrix(getComputedStyle(canvas).transform).a < 0;
		const across = (clientX: number) => (mirrored ? view.right - clientX : clientX - view.left);
		const [x, y] = [across(left + room / 2), top + height / 2 - view.top];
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
	onshown: () => void;
	onseed: (seed: number) => void;
	onzoom: (zoomed: boolean) => void;
}

/**
 * Draws the title screen's planet on a canvas that covers the menu, until it's disposed. A seed always
 * gives the same planet, and `onshown` hears when the first has faded in. Double-clicking its place fades
 * it out, and a new one in once that has been made, which `onseed` hears of. `show` does the same for
 * a given seed.
 */
export function menuPlanet(
	canvas: HTMLCanvasElement,
	{ place, area, seed, onshown, onseed, onzoom }: MenuPlanetOptions
): { show: (seed: number) => void; dispose: () => void } {
	const stage = Stage.create(canvas, true);
	if (!stage) return { show: () => {}, dispose: () => {} };
	const settled = afterPaint();
	const background = compilesInBackground(stage.gl);
	const still = whenStill();
	let shown = makePlanet(stage, () => settled.then(background ? nextFrame : still.pause), seed);
	let next: typeof shown | null = null;
	let opacity = 1;

	const zoom = planetZoom(canvas, place, area);
	let zoomed = false;
	let drawn = '';
	let madeAt = Infinity;
	let warmed = false;
	let heard = false;
	let last = performance.now();
	let due = 0;
	let frame = requestAnimationFrame(function loop(now) {
		frame = requestAnimationFrame(loop);
		if (graphics.pauseUnfocused && madeAt !== Infinity && !document.hasFocus()) return;
		if (loadingScreen.hiding && madeAt !== Infinity) return;
		const gap = graphics.frameLimit && 1000 / graphics.frameLimit;
		if (gap && now < due - 1) return;
		due = now - due > gap ? now + gap : due + gap;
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
		const scale = viewScale();
		const columns = Math.round(canvas.clientWidth * scale);
		const rows = Math.round(canvas.clientHeight * scale);
		if (!columns || !rows || !at.width || opacity === 0) return;
		if (madeAt === Infinity && shown.renderer.made) {
			if (!warmed && background) warmEveryKind();
			warmed = true;
			madeAt = now;
		}
		if (!heard && shown.renderer.shows(shown.planet)) {
			heard = true;
			onshown();
		}
		const settledDown = isCalm() && now - madeAt > SETTLE_MS;
		const wanted = [columns, rows, at.x, at.y, at.width, graphics.planetDetail].join();
		if (settledDown && drawn === wanted) return;
		drawn = wanted;
		if (canvas.width !== columns) canvas.width = columns;
		if (canvas.height !== rows) canvas.height = rows;
		const unit = at.width / (RADIUS * 2 * MENU_PLANET_ROOM);
		if ((at.zoomed || START_SIZE > 1) && shown.renderer.made)
			shown.renderer.sharpen(RADIUS * unit * scale * graphics.planetDetail);
		const [w, h] = [columns / scale / unit, rows / scale / unit];
		stage.begin(unit * scale);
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
		still.dispose();
		stopPlanetWork();
		shown.renderer.dispose();
		next?.renderer.dispose();
		stage.dispose();
	};
	return { show, dispose };
}
