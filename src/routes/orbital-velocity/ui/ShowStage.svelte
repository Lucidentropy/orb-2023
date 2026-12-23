<script lang="ts">
	import type { Snippet } from 'svelte';
	import { HUMAN_HEIGHT, METER } from '$lib/data/orbitalVelocity/humanHeight';
	import { isCalm } from '../graphics';

	/** How fast what's shown turns by itself, in radians a second. */
	const SPIN = 0.35;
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
	/** The most pixels across the picture, since each one is read back every frame. */
	const FINEST = 1100;
	/** The most room it gets to turn in, as a share of the height of the stage. */
	const WIDEST = 1.75;
	/** Lines around the pad, as shares of its size, and the marks along the outer one. */
	const RINGS = [0.42, 0.78, 1];
	const MARKS = 48;
	/** How far under the middle of what's shown the floor is, as a share of its size. */
	const FLOOR = 0.07;
	/** The share of the size that a ship's length takes up, as the game draws them. */
	const FILLS = 0.8;
	/** Sizes the squares on the floor can be, in meters, and the least pixels across one. */
	const SQUARES = [1, 10, 100];
	const LEAST_SQUARE = 10;
	/** How far the squares go before they've faded out, as a share of the size. */
	const FLOOR_REACH = 0.8;
	/** The least pixels tall that the person on the floor is still worth drawing. */
	const LEAST_PERSON = 5;

	interface Props {
		/** What's shown, so a new one makes an entrance. */
		id: string;
		/** What's shown, in words. */
		label: string;
		/** Large faint words on the wall behind it, such as who made it. */
		wall?: string;
		/** The color of the pad's lights. The interface's own if left out. */
		light?: string;
		/** How long what's shown is, in a ship's units. With it, the floor has squares to measure by. */
		length?: number;
		/** Draws it in the middle of a square `size` CSS pixels wide. */
		draw: (ctx: CanvasRenderingContext2D, size: number, angle: number, tilt: number) => void;
		class?: string;
		/** Goes over the picture. */
		children?: Snippet;
	}

	let { id, label, wall, light, length, draw, class: extra, children }: Props = $props();

	let angle = FACING;
	let tilt = LEAN.start;
	let arriving = 0;
	let heldUntil = 0;
	let grabbed = false;
	/** How big the squares are now, in meters. */
	let square = $state(0);

	$effect(() => {
		void id;
		angle = FACING;
		tilt = LEAN.start;
		heldUntil = 0;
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
		const far = size * FLOOR_REACH;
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

	/** Someone standing with their feet at a spot, `tall` pixels high. */
	function drawPerson(ctx: CanvasRenderingContext2D, x: number, y: number, tall: number) {
		ctx.save();
		ctx.translate(x, y);
		ctx.scale(tall / 100, tall / 100);
		ctx.globalAlpha = 1;
		ctx.lineCap = 'round';
		ctx.beginPath();
		ctx.arc(0, -91, 8, 0, Math.PI * 2);
		ctx.fill();
		// Their body, legs and arms: how thick each is, and where it starts and ends.
		for (const [width, fromX, fromY, toX, toY] of [
			[14, 0, -73, 0, -48],
			[8, -4, -45, -6, -4],
			[8, 4, -45, 6, -4],
			[6, -7, -77, -14, -48],
			[6, 7, -77, 14, -48]
		]) {
			ctx.lineWidth = width;
			ctx.beginPath();
			ctx.moveTo(fromX, fromY);
			ctx.lineTo(toX, toY);
			ctx.stroke();
		}
		ctx.restore();
	}

	/** `ink` is the color of the squares and the person. */
	function drawPad(
		ctx: CanvasRenderingContext2D,
		w: number,
		h: number,
		size: number,
		light: string,
		ink: string
	) {
		const flat = Math.cos(tilt);
		const reach = size * 0.46;
		ctx.clearRect(0, 0, w, h);
		ctx.translate(w / 2, h / 2 + size * FLOOR * Math.sin(tilt));

		const unit = length ? (size * FILLS) / length : 0;
		const meter = unit * METER;
		square = unit ? (SQUARES.find((side) => side * meter >= LEAST_SQUARE) ?? SQUARES.at(-1)!) : 0;
		if (square) {
			ctx.strokeStyle = ink;
			ctx.lineWidth = 1;
			drawSquares(ctx, size, square * meter, flat);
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
		for (const ring of RINGS) {
			ctx.globalAlpha = ring === 1 ? 0.6 : 0.22;
			ctx.beginPath();
			ctx.ellipse(0, 0, reach * ring, reach * ring * flat, 0, 0, Math.PI * 2);
			ctx.stroke();
		}
		for (let i = 0; i < MARKS; i++) {
			const at = angle + (i / MARKS) * Math.PI * 2;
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
		const tall = HUMAN_HEIGHT * unit * Math.sin(tilt);
		if (tall >= LEAST_PERSON) {
			ctx.strokeStyle = ctx.fillStyle = ink;
			drawPerson(ctx, reach * 1.15, reach * 0.55 * flat, tall);
		}
		ctx.globalAlpha = 1;
	}

	function show(stage: HTMLElement) {
		const [pad, picture] = stage.querySelectorAll('canvas');
		const ink = getComputedStyle(stage).color;
		let frame = 0;
		let last = performance.now();
		const next = (now: number) => {
			frame = requestAnimationFrame(next);
			const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
			last = now;
			if (!grabbed) {
				if (!isCalm() && now > heldUntil) angle += SPIN * dt;
				const left = arriving * Math.exp(-dt / ARRIVAL.settle);
				angle += arriving - left;
				arriving = left;
			}
			const { clientWidth: w, clientHeight: h } = stage;
			if (!w || !h) return;
			const size = Math.min(w, h * WIDEST);
			const dpr = window.devicePixelRatio || 1;
			const under = sized(pad, w, h, dpr);
			under.setTransform(dpr, 0, 0, dpr, 0, 0);
			drawPad(under, w, h, size, light ?? ink, ink);

			const fine = Math.min(dpr, FINEST / w);
			const ctx = sized(picture, w, h, fine);
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, picture.width, picture.height);
			ctx.setTransform(fine, 0, 0, fine, ((w - size) / 2) * fine, ((h - size) / 2) * fine);
			draw(ctx, size, angle, tilt);
		};
		frame = requestAnimationFrame(next);
		return () => cancelAnimationFrame(frame);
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

	function release() {
		if (!grabbed) return;
		grabbed = false;
		heldUntil = performance.now() + HOLD;
	}
</script>

<div class={['stage game-well relative overflow-hidden', extra]}>
	{#if wall}
		<div class="wall" aria-hidden="true">{wall}</div>
	{/if}
	<div
		class="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
		role="img"
		aria-label={label}
		title="Drag to turn it"
		onpointerdown={grab}
		onpointermove={turn}
		onpointerup={release}
		onpointercancel={release}
		{@attach show}
	>
		<canvas class="absolute inset-0 size-full"></canvas>
		<canvas class="absolute inset-0 size-full"></canvas>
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
