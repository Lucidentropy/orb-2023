<script lang="ts">
	import type { Snippet } from 'svelte';
	import { isCalm } from '../graphics';
	import { PAD, showroom, type Box, type Showing } from '../showroom';
	import { easeZoom, wheelFactor } from '../zoom';

	/** How fast what's shown turns by itself, in radians a second. */
	const SPIN = 0.25;
	/** The heading something is first shown at, in three-quarter view. */
	const FACING = 2.3;
	/** How far the camera leans back from overhead: at first, and at the least and most. */
	const LEAN = { start: 1.05, least: 0.35, most: 1.3 };
	/** Extra turning as something new comes in, in radians, and how quickly it dies away, in seconds. */
	const ARRIVAL = { turn: 1.6, settle: 0.35 };
	/** Radians for each pixel dragged. */
	const DRAG = 0.008;
	/** How long it stays where it was turned to before it goes on by itself, in ms. */
	const HOLD = 2500;
	const ZOOM = { least: 0.6, most: 4 };
	/** The most pixels across the picture, since each one is read back every frame. */
	const FINEST = 1100;
	/** The most room it gets to turn in, as a share of the height of the stage, unless it's given another. */
	const WIDEST = 1.75;
	/** How far under the middle of what's shown the floor is, as a share of its size, without a `reach`. */
	const FLOOR = 0.07;
	/** The share of the size that a ship's length takes up, as the game draws them. */
	const FILLS = 0.8;
	/** The most of the stage's width and height that something with a `reach` takes up, whichever way it's turned. */
	const WIDE = 0.86;
	const TALL = 0.9;
	/** Sizes the squares on the floor can be, in meters, and the least pixels across one. */
	const SQUARES = [1, 10, 100];
	const LEAST_SQUARE = 10;
	/** What a stage's own black leaves of the window's surface under it. */
	const WELL = 45;

	interface Props {
		/** What's shown, so a new one makes an entrance. */
		id: string;
		/** What's shown, in words. */
		label: string;
		/** Large faint words on the wall behind it, such as who made it. */
		wall?: string;
		/** The color of the pad's lights. The interface's own if left out. */
		light?: string;
		/** How long what's shown is, in a ship's units. */
		length?: number;
		/** How long it really is, in meters. With it, the floor has squares to measure by. */
		meters?: number;
		/**
		 * How far it reaches from its middle, in the same units: `around` it seen from above, and over
		 * and under it. With it, everything fills the same share of the stage and stands on the floor.
		 */
		reach?: { around: number; above: number; below: number };
		/** How far the camera leans back from overhead at first, in radians. */
		lean?: number;
		/** Draws it in the middle of a square `size` CSS pixels wide. */
		draw: (ctx: CanvasRenderingContext2D, size: number, angle: number, tilt: number) => void;
		/**
		 * Draws it straight onto the game's canvas instead, for what the game can draw itself. The stage
		 * is then a hole in its window, with the pad and the wall drawn by the game too.
		 */
		live?: Showing['draw'] | null;
		/** Shows it out in space instead of on a pad. */
		space?: boolean;
		zooms?: boolean;
		/** The most room it gets to turn in, as a share of the stage's height. Less keeps tall things whole. */
		widest?: number;
		/** Whether it can be turned by dragging it. */
		turns?: boolean;
		/** Stops drawing while something covers it. */
		paused?: boolean;
		/** A right-click on what's shown. */
		onmenu?: (event: MouseEvent) => void;
		class?: string;
		/** Goes over the picture. */
		children?: Snippet;
	}

	let {
		id,
		label,
		wall,
		light,
		length,
		meters,
		reach,
		lean = LEAN.start,
		draw,
		live = null,
		space = false,
		zooms = false,
		widest = WIDEST,
		turns = true,
		paused = false,
		onmenu,
		class: extra,
		children
	}: Props = $props();

	let angle = FACING;
	let tilt: number = LEAN.start;
	let arriving = 0;
	let heldUntil = 0;
	let grabbed = false;
	let zoom = 1;
	let zoomGoal = 1;
	/** How big the squares are now, in meters. */
	let square = $state(0);
	/** Whether the game is drawing it, under the window. */
	let direct = $state(false);
	let words = $state<HTMLElement>();

	$effect(() => {
		void id;
		angle = FACING;
		tilt = lean;
		heldUntil = 0;
		zoom = zoomGoal = 1;
		arriving = isCalm() ? 0 : ARRIVAL.turn;
	});

	/** Gives a canvas `resolution` pixels for each CSS pixel. */
	function sized(canvas: HTMLCanvasElement, w: number, h: number, resolution: number) {
		const [width, height] = [Math.round(w * resolution), Math.round(h * resolution)];
		if (canvas.width !== width) canvas.width = width;
		if (canvas.height !== height) canvas.height = height;
		return canvas.getContext('2d')!;
	}

	/** Squares that turn with what's on them, with every tenth line brighter. They fade out toward the edge. */
	function drawSquares(ctx: CanvasRenderingContext2D, size: number, step: number, flat: number) {
		const far = size * PAD.squares;
		const lines = Math.floor(far / step);
		const [c, s] = [Math.cos(angle), Math.sin(angle)];
		for (const bright of [false, true]) {
			ctx.beginPath();
			for (let i = -lines; i <= lines; i++) {
				if ((i % 10 === 0) !== bright) continue;
				const at = i * step;
				ctx.moveTo(c * at - s * far, (s * at + c * far) * flat);
				ctx.lineTo(c * at + s * far, (s * at - c * far) * flat);
				ctx.moveTo(-c * far - s * at, (-s * far + c * at) * flat);
				ctx.lineTo(c * far - s * at, (s * far + c * at) * flat);
			}
			ctx.globalAlpha = bright ? 0.85 : 0.4;
			ctx.stroke();
		}
		ctx.save();
		ctx.scale(1, flat);
		const fade = ctx.createRadialGradient(0, 0, far * 0.45, 0, 0, far);
		fade.addColorStop(0, 'black');
		fade.addColorStop(1, 'transparent');
		ctx.globalAlpha = 1;
		ctx.globalCompositeOperation = 'destination-in';
		ctx.fillStyle = fade;
		ctx.fillRect(-far * 4, -far * 8, far * 8, far * 16);
		ctx.restore();
	}

	/**
	 * `floor` is how far down the middle of the pad is, `step` how far apart the lines of the squares
	 * are, and `ink` their color. `ShowroomScene` draws the same pad for a stage that's `live`.
	 */
	function drawPad(
		ctx: CanvasRenderingContext2D,
		w: number,
		h: number,
		size: number,
		floor: number,
		step: number,
		light: string,
		ink: string
	) {
		const flat = Math.cos(tilt);
		const reach = size * PAD.reach;
		ctx.clearRect(0, 0, w, h);
		ctx.translate(w / 2, floor);

		if (step) {
			ctx.strokeStyle = ink;
			ctx.lineWidth = 1;
			drawSquares(ctx, size, step, flat);
		}

		ctx.save();
		ctx.scale(1, flat);
		const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, reach * 1.25);
		glow.addColorStop(0, light);
		glow.addColorStop(1, 'transparent');
		ctx.globalAlpha = 0.2;
		ctx.fillStyle = glow;
		ctx.beginPath();
		ctx.arc(0, 0, reach * 1.25, 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();

		ctx.strokeStyle = light;
		ctx.lineWidth = 1;
		for (const ring of PAD.rings) {
			ctx.globalAlpha = ring === 1 ? 0.6 : 0.22;
			ctx.beginPath();
			ctx.ellipse(0, 0, reach * ring, reach * ring * flat, 0, 0, Math.PI * 2);
			ctx.stroke();
		}
		for (let i = 0; i < PAD.marks; i++) {
			const at = angle + (i / PAD.marks) * Math.PI * 2;
			const long = i % 12 === 0;
			const [x, y] = [Math.cos(at), Math.sin(at) * flat];
			const inner = reach * (long ? 0.86 : 0.95);
			ctx.globalAlpha = long ? 0.9 : 0.4;
			ctx.lineWidth = long ? 2 : 1;
			ctx.beginPath();
			ctx.moveTo(x * inner, y * inner);
			ctx.lineTo(x * reach, y * reach);
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
	}

	/** The part of a box that none of the things it scrolls in have cut off. */
	function inView(box: Box, within: HTMLElement[]): Box {
		let [left, top, right, bottom] = [
			box.left,
			box.top,
			box.left + box.width,
			box.top + box.height
		];
		for (const outer of within) {
			const { overflowX, overflowY } = getComputedStyle(outer);
			if (overflowX === 'visible' && overflowY === 'visible') continue;
			const edge = outer.getBoundingClientRect();
			left = Math.max(left, edge.left);
			top = Math.max(top, edge.top);
			right = Math.min(right, edge.right);
			bottom = Math.min(bottom, edge.bottom);
		}
		return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
	}

	function show(stage: HTMLElement) {
		const [under, picture] = stage.querySelectorAll('canvas');
		const ink = getComputedStyle(stage).color;
		// A window's surface and what's behind it, which a live stage is cut out of.
		const layer = stage.closest('.game-window-layer');
		const backs = [...(layer?.querySelectorAll<HTMLElement>('.game-window-back') ?? [])].filter(
			(back) => back.closest('.game-window-layer') === layer
		);
		const surface = backs.at(-1);
		const ground = surface
			? `color-mix(in srgb, ${getComputedStyle(surface).backgroundColor} ${WELL}%, black)`
			: 'black';
		const outside: HTMLElement[] = [];
		for (let up = stage.parentElement; up && up !== layer; up = up.parentElement) outside.push(up);
		const cuts = backs.map(() => '');
		let mine: Showing | null = null;
		let lettering = { key: '', font: '', size: 0, spacing: 0, color: '' };

		/** Cuts a box out of the window, or puts the window back whole. */
		const cut = (hole: Box | null) => {
			backs.forEach((back, i) => {
				let path = '';
				if (hole && hole.width > 0 && hole.height > 0) {
					const from = back.getBoundingClientRect();
					const [l, t] = [hole.left - from.left, hole.top - from.top].map((at) => at.toFixed(1));
					const [r, b] = [
						hole.left + hole.width - from.left,
						hole.top + hole.height - from.top
					].map((at) => at.toFixed(1));
					path = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${l}px ${t}px, ${r}px ${t}px, ${r}px ${b}px, ${l}px ${b}px, ${l}px ${t}px)`;
				}
				if (cuts[i] === path) return;
				cuts[i] = path;
				back.style.clipPath = path;
			});
		};
		const leave = () => {
			if (showroom.now === mine) showroom.now = null;
			mine = null;
		};

		let frame = 0;
		let last = performance.now();
		const next = (now: number) => {
			frame = requestAnimationFrame(next);
			const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
			last = now;
			if (paused) return leave();
			if (!grabbed) {
				if (!isCalm() && now > heldUntil) angle += SPIN * dt;
				const left = arriving * Math.exp(-dt / ARRIVAL.settle);
				angle += arriving - left;
				arriving = left;
			}
			zoom = easeZoom(zoom, zoomGoal, dt);
			const { clientWidth: w, clientHeight: h } = stage;
			if (!w || !h) return;
			let size = Math.min(w, h * widest) * zoom;
			let middle = h / 2;
			let floor = middle + size * FLOOR * Math.sin(tilt);
			let pad = size;
			if (length && reach) {
				const { around, above, below } = reach;
				const tall = 2 * around * Math.cos(lean) + (above + below) * Math.sin(lean);
				const unit = Math.min((w * WIDE) / (2 * around), (h * TALL) / tall) * zoom;
				size = (unit * length) / FILLS;
				pad = (unit * 2 * around) / FILLS;
				const upright = unit * Math.sin(tilt);
				middle += ((above - below) / 2) * upright;
				floor = middle + below * upright;
			}
			const meter = meters ? (size * FILLS) / meters : 0;
			const side = meter
				? (SQUARES.find((across) => across * meter >= LEAST_SQUARE) ?? SQUARES.at(-1)!)
				: 0;
			if (square !== side) square = side;

			if (live && backs.length) {
				if (!direct) direct = true;
				const box = stage.getBoundingClientRect();
				const shown = inView(box, outside);
				cut(shown);
				const key = `${wall}|${w}|${h}`;
				if (words && lettering.key !== key) {
					const { fontFamily, fontSize, letterSpacing, color } = getComputedStyle(words);
					lettering = {
						key,
						font: fontFamily,
						size: parseFloat(fontSize),
						spacing: parseFloat(letterSpacing) || 0,
						color
					};
				}
				mine = showroom.now = {
					box,
					shown,
					size,
					middle,
					pad,
					floor,
					angle,
					tilt,
					ground: space ? 'black' : ground,
					space,
					light: light ?? ink,
					ink,
					square: side * meter,
					wall:
						wall && words
							? { ...lettering, text: wall.toUpperCase(), box: words.getBoundingClientRect() }
							: null,
					draw: live
				};
				return;
			}
			if (direct) {
				direct = false;
				cut(null);
				leave();
			}

			const dpr = window.devicePixelRatio || 1;
			const base = sized(under, w, h, dpr);
			base.setTransform(dpr, 0, 0, dpr, 0, 0);
			if (space) base.clearRect(0, 0, w, h);
			else drawPad(base, w, h, pad, floor, side * meter, light ?? ink, ink);

			const fine = Math.min(dpr, FINEST / w);
			const ctx = sized(picture, w, h, fine);
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, picture.width, picture.height);
			ctx.setTransform(fine, 0, 0, fine, ((w - size) / 2) * fine, (middle - size / 2) * fine);
			draw(ctx, size, angle, tilt);
		};
		frame = requestAnimationFrame(next);
		return () => {
			cancelAnimationFrame(frame);
			cut(null);
			leave();
		};
	}

	function grab(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.button) return;
		grabbed = true;
		arriving = 0;
		event.currentTarget.setPointerCapture(event.pointerId);
	}

	function turn({ movementX, movementY }: PointerEvent) {
		if (!grabbed) return;
		angle -= movementX * DRAG;
		tilt = Math.max(LEAN.least, Math.min(LEAN.most, tilt - movementY * DRAG));
	}

	function onwheel(event: WheelEvent) {
		event.preventDefault();
		zoomGoal = Math.max(ZOOM.least, Math.min(ZOOM.most, zoomGoal * wheelFactor(event)));
	}

	function release() {
		if (!grabbed) return;
		grabbed = false;
		heldUntil = performance.now() + HOLD;
	}
</script>

<div
	class={['stage game-well relative overflow-hidden', extra]}
	style:background={direct ? 'none' : undefined}
	role="presentation"
	oncontextmenu={turns ? null : onmenu}
>
	{#if wall}
		<div bind:this={words} class={['wall', direct && 'invisible']} aria-hidden="true">{wall}</div>
	{/if}
	<div
		class={[
			'absolute inset-0',
			turns ? 'cursor-grab touch-pan-y active:cursor-grabbing' : 'pointer-events-none'
		]}
		role="img"
		aria-label={label}
		title={!turns ? undefined : zooms ? 'Drag to turn it, scroll to zoom' : 'Drag to turn it'}
		onpointerdown={grab}
		onpointermove={turn}
		onpointerup={release}
		onpointercancel={release}
		onwheel={zooms ? onwheel : null}
		oncontextmenu={turns ? onmenu : null}
		{@attach show}
	>
		<canvas class={['absolute inset-0 size-full', direct && 'hidden']}></canvas>
		<canvas class={['absolute inset-0 size-full', direct && 'hidden']}></canvas>
	</div>
	{#if square}
		<p class="pointer-events-none absolute bottom-3 left-4 m-0 text-sm text-orb-muted">
			Each square is {square} m
		</p>
	{/if}
	{@render children?.()}
</div>

<style>
	.stage {
		container-type: size;
	}

	.wall {
		position: absolute;
		inset: 1rem 1rem auto;
		color: var(--orb-highlight);
		font-size: min(9cqw, 26cqh);
		letter-spacing: 0.04em;
		line-height: 1;
		opacity: 0.08;
		text-align: right;
		text-transform: uppercase;
		white-space: nowrap;
	}
</style>
