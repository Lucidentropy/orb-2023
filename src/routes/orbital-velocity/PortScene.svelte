<script module lang="ts">
	/** The last place landed at, so it stays the same picture after a visit to a shop. */
	let kept: { key: string; picture: HTMLCanvasElement | ImageBitmap } | null = null;

	function keep(key: string, picture: HTMLCanvasElement | ImageBitmap) {
		if (kept && 'close' in kept.picture) kept.picture.close();
		kept = { key, picture };
	}
</script>

<script lang="ts">
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { sendsShuttle } from '$lib/data/orbitalVelocity/sizeClasses';
	import type {
		LinearColor,
		ShipClass,
		ShipClassId,
		StarSystem,
		Station,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import { untrack } from 'svelte';
	import { graphics, isCalm } from './graphics';
	import { drawGround, groundCamera, padIn, type DrawGlobe } from './groundView';
	import { sunlightAt } from './lighting';
	import { blowOver } from './groundWeather';
	import { reachOfPicture } from './shipReach';

	/** How long the window has to keep its size before the view is drawn for it, in ms. */
	const STEADY = 250;
	/** How long a ground view can take before the planet is shown from space meanwhile, in ms. */
	const QUICK = 700;
	/** The most pixels across. */
	const WIDEST = 1920;
	/** How a station is framed: its size, and where its middle is, as shares of the picture. */
	const STATION = { share: 0.4, across: 0.62, down: 0.36 };
	/** Where the ship is at a station, and how long. */
	const BESIDE = { across: 0.24, down: 0.43, length: 0.2 };
	/** The way the ship faces, and how far the camera leans back: from a bit above, and from the ground. */
	const POSE = { angle: 2.25, above: 1.15, ground: 1.36 };
	/** Lengths in meters that ships are shown at on the pad, so a tiny one can be seen and a big one fits. */
	const SHOWN = { least: 20, most: 44 };
	/** The share of its picture that a ship's length takes up, as the game draws them. */
	const FILLS = 0.8;
	/** How long to wait before asking again for something that's still being made, in ms, and how often to for a ship. */
	const RETRY = 300;
	const PATIENCE = 40;

	interface Props {
		port: SystemObject;
		star: StarSystem;
		ship: ShipClassId;
		/** A planet with nowhere to land but open ground. */
		bare?: boolean;
		portrait: (
			ctx: CanvasRenderingContext2D,
			w: number,
			h: number,
			share?: number,
			across?: number,
			down?: number
		) => boolean;
		/** Draws the other planets in the sky, where there's a scene that has them. */
		globe?: DrawGlobe;
		preview: (
			ctx: CanvasRenderingContext2D | null,
			ship: ShipClass,
			size: number,
			angle?: number,
			id?: string,
			tilt?: number
		) => boolean | void;
	}

	let { port, star, ship, bare = false, portrait, globe, preview }: Props = $props();

	let width = $state(0);
	let height = $state(0);
	let space = $state<HTMLCanvasElement>();
	let place = $state<HTMLCanvasElement>();
	let air = $state<HTMLCanvasElement>();
	/** The ground view is on its canvas. */
	let landed = $state(false);
	/** The planet from space stands in for a ground view that takes a while. */
	let standsIn = $state(false);

	let id = $derived(port.id);
	/** Ships too big to land send a shuttle down. */
	let shown = $derived(SHIPS[sendsShuttle(SHIPS[ship]) ? 'shuttle' : ship]);

	function sized(canvas: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D {
		const scale = Math.min(window.devicePixelRatio || 1, WIDEST / w);
		canvas.width = Math.round(w * scale);
		canvas.height = Math.round(h * scale);
		const ctx = canvas.getContext('2d')!;
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		return ctx;
	}

	/** A picture of the ship on its own, `length` CSS pixels long, or null while it's still being built. */
	function shipPicture(length: number, scale: number, tilt: number) {
		const size = length / FILLS;
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = Math.round(size * scale);
		const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		if (preview(ctx, shown, size, POSE.angle, undefined, tilt) === false) return null;
		return { canvas, size, reach: reachOfPicture(ctx, size / 2, scale) };
	}

	function shadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(rx, ry);
		const dark = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
		dark.addColorStop(0, 'rgb(0 0 0 / 0.85)');
		dark.addColorStop(0.55, 'rgb(0 0 0 / 0.6)');
		dark.addColorStop(1, 'transparent');
		ctx.fillStyle = dark;
		ctx.fillRect(-1, -1, 2, 2);
		ctx.restore();
	}

	/** Puts the ship on the picture. Returns false while it can't yet. */
	function addShip(
		ctx: CanvasRenderingContext2D,
		w: number,
		h: number,
		onGround: boolean
	): boolean {
		const scale = ctx.getTransform().a;
		const pad = padIn(w, h);
		const length = onGround
			? Math.min(SHOWN.most, Math.max(SHOWN.least, shown.meters)) * pad.meter
			: w * BESIDE.length;
		const made = shipPicture(length, scale, onGround ? POSE.ground : POSE.above);
		if (!made) return false;
		const { canvas, size, reach } = made;
		let [x, y] = [w * BESIDE.across, h * BESIDE.down];
		if (onGround) {
			const across = reach.left + reach.right;
			const deep = across * 0.13;
			x = pad.x - (reach.right - reach.left) / 2;
			y = pad.y + deep * 0.6 - reach.bottom;
			shadow(ctx, pad.x, pad.y, across * 0.58, deep);
		}
		ctx.drawImage(canvas, x - size / 2, y - size / 2, size, size);
		return true;
	}

	/** The color of the light here, at full strength. */
	function lightHere(): LinearColor {
		const { color } = sunlightAt(star, port);
		const most = Math.max(...color);
		return most > 0 ? (color.map((part) => part / most) as LinearColor) : [1, 1, 1];
	}

	$effect(() => {
		const [w, h, under, over] = [width, height, space, place];
		if (!w || !h || !under || !over) return;
		void [shown, id];
		return untrack(() => draw(w, h, under, over));
	});

	/** Draws the place for a window of this size. Returns what stops it. */
	function draw(w: number, h: number, under: HTMLCanvasElement, over: HTMLCanvasElement) {
		const stop = new AbortController();
		const timers: ReturnType<typeof setTimeout>[] = [];
		let weather: (() => void) | null = null;
		const later = (run: () => void, ms: number) =>
			timers.push(setTimeout(() => !stop.signal.aborted && run(), ms));

		const withShip = (ctx: CanvasRenderingContext2D, onGround: boolean, tries = PATIENCE) => {
			if (!addShip(ctx, w, h, onGround) && tries)
				later(() => withShip(ctx, onGround, tries - 1), RETRY);
		};

		if (port.kind === 'planet') {
			const planet = port;
			const { surface, atmosphere, cities } = planet;
			const looks = [surface, atmosphere, cities, star.sky, bare];
			const key = JSON.stringify([id, w, h, graphics.planetDetail, graphics.nebula, ...looks]);
			const show = (picture: HTMLCanvasElement | ImageBitmap) => {
				const ctx = sized(over, w, h);
				ctx.drawImage(picture, 0, 0, w, h);
				if (!bare) withShip(ctx, true);
				landed = true;
				if (!air || isCalm()) return;
				const scale = Math.min(1, WIDEST / w);
				air.width = Math.round(w * scale);
				air.height = Math.round(h * scale);
				weather = blowOver(air, picture, planet, groundCamera(planet, bare, w, h));
			};
			if (kept?.key === key) show(kept.picture);
			else {
				const began = performance.now();
				const fromSpace = () => {
					if (landed) return;
					if (!portrait(sized(under, w, h), w, h)) return later(fromSpace, RETRY);
					later(() => (standsIn = true), QUICK - (performance.now() - began));
				};
				// Drawn before the ground view starts, as drawing meanwhile holds up Firefox.
				fromSpace();
				later(() => {
					drawGround(planet, star, lightHere(), bare, w, h, stop.signal, globe)
						.then((picture) => {
							if (stop.signal.aborted) return;
							if (!picture) return;
							keep(key, picture);
							show(picture);
						})
						.catch((err) => {
							console.error('[orbital-velocity] ground view failed:', err);
						});
				}, STEADY);
			}
		} else {
			const { stationClass, colors, damage } = port as Station;
			const key = JSON.stringify([id, w, h, stationClass, colors, damage]);
			const show = (picture: HTMLCanvasElement | ImageBitmap) => {
				const ctx = sized(under, w, h);
				ctx.drawImage(picture, 0, 0, w, h);
				withShip(ctx, false);
			};
			const take = () => {
				const picture = document.createElement('canvas');
				const { share, across, down } = STATION;
				if (!portrait(sized(picture, w, h), w, h, share, across, down)) return later(take, RETRY);
				keep(key, picture);
				show(picture);
			};
			if (kept?.key === key) show(kept.picture);
			else take();
		}
		return () => {
			stop.abort();
			weather?.();
			timers.forEach(clearTimeout);
		};
	}
</script>

<div
	bind:clientWidth={width}
	bind:clientHeight={height}
	class="scene pointer-events-none absolute inset-0 overflow-hidden"
	aria-hidden="true"
>
	<canvas
		bind:this={space}
		class={[
			'absolute inset-0 size-full object-cover transition-opacity duration-500 motion-reduce:transition-none',
			port.kind === 'planet' && !standsIn && 'opacity-0'
		]}
	></canvas>
	<canvas
		bind:this={place}
		class={[
			'absolute inset-0 size-full object-cover transition-opacity duration-700 motion-reduce:transition-none',
			!landed && 'opacity-0'
		]}
	></canvas>
	<canvas
		bind:this={air}
		class={[
			'absolute inset-0 size-full object-cover transition-opacity duration-1000 motion-reduce:transition-none',
			!landed && 'opacity-0'
		]}
	></canvas>
	<div class={['shade absolute inset-0', bare && 'open']}></div>
</div>

<style>
	/* Behind the window's own text, and in front of its surface. */
	.scene {
		z-index: -1;
	}

	/* Keeps the words readable over a bright sky. */
	.shade {
		background:
			linear-gradient(var(--orb-bg-deep), transparent 34%),
			linear-gradient(to top, var(--orb-bg-deep) 12%, transparent 52%);
		opacity: 0.88;
	}

	/* Open ground has nothing to visit, so only the footer covers it. */
	.shade.open {
		background:
			linear-gradient(var(--orb-bg-deep), transparent 34%),
			linear-gradient(to top, var(--orb-bg-deep) 8%, transparent 20%);
	}
</style>
