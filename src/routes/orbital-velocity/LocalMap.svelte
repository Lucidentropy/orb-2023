<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { readHudPalette } from './hud';
	import {
		dragMap,
		drawLocalMap,
		markAt,
		placeOnMap,
		WHOLE_SYSTEM,
		zoomMap,
		type LocalMapView,
		type MapMark,
		type NameSides
	} from './localMap';
	import { wheelFactor } from './zoom';

	interface Props {
		/** The system's name, and how far it is across. */
		name: string;
		across: string;
		/** What's on the map, as it is now. */
		read: () => LocalMapView;
		/** Pixels of the view that the map keeps clear of, on the right and at the bottom. */
		right: number;
		bottom: number;
		/** Something on the map was clicked. */
		onpick: (key: MapMark['key']) => void;
		/** A spot in the system was right-clicked, and what's on it, if anything. */
		onmenu: (spot: { x: number; y: number; key: MapMark['key'] | null }, event: MouseEvent) => void;
		onclose: () => void;
		/** Goes under the map. */
		below?: Snippet;
	}

	let { name, across, read, right, bottom, onpick, onmenu, onclose, below }: Props = $props();

	const REFRESH_MS = 50;
	/** Pixels from something that a click still counts as on it. */
	const CLICK = 12;
	/** Pixels the pointer moves before a click turns into dragging the map. */
	const DRAG = 4;

	let canvas: HTMLCanvasElement;
	let camera = WHOLE_SYSTEM;
	let marks: MapMark[] = [];
	let redraw = () => {};
	/** Where the map was last held, until the button is let go. */
	let held: [number, number] | null = null;
	let dragging = $state(false);

	onMount(() => {
		const palette = readHudPalette(canvas);
		const ctx = canvas.getContext('2d')!;
		const sides: NameSides = new Map();
		redraw = () => {
			const size = canvas.clientWidth;
			if (!size) return;
			const sharp = window.devicePixelRatio || 1;
			const pixels = Math.round(size * sharp);
			if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
			ctx.setTransform(pixels / size, 0, 0, pixels / size, 0, 0);
			marks = drawLocalMap(ctx, size, palette, read(), sides, camera);
		};
		redraw();
		const timer = setInterval(redraw, REFRESH_MS);
		return () => clearInterval(timer);
	});

	/** Where the pointer is, in pixels from the middle of the map. */
	function pointAt(event: MouseEvent): [number, number] {
		const { left, top, width, height } = canvas.getBoundingClientRect();
		return [event.clientX - left - width / 2, event.clientY - top - height / 2];
	}

	function hold(event: PointerEvent) {
		dragging = false;
		held = event.button === 0 && event.isPrimary ? pointAt(event) : null;
	}

	function drag(event: PointerEvent) {
		if (!held || !event.isPrimary) return;
		const at = pointAt(event);
		const by: [number, number] = [at[0] - held[0], at[1] - held[1]];
		if (!dragging) {
			if (Math.hypot(...by) < DRAG) return;
			(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
			dragging = true;
		}
		held = at;
		camera = dragMap(camera, by, canvas.clientWidth, read().systemRadius);
		redraw();
	}

	function pick(event: MouseEvent) {
		if (dragging) {
			dragging = false;
			return;
		}
		const mark = markAt(marks, pointAt(event), CLICK);
		if (mark) onpick(mark.key);
	}

	function offer(event: MouseEvent) {
		event.preventDefault();
		const from = pointAt(event);
		const spot = placeOnMap(from, canvas.clientWidth, read().systemRadius, camera);
		onmenu({ ...spot, key: markAt(marks, from, CLICK)?.key ?? null }, event);
	}

	function zoom(event: WheelEvent) {
		if (event.ctrlKey) return;
		event.preventDefault();
		event.stopPropagation();
		const { systemRadius } = read();
		camera = zoomMap(camera, pointAt(event), canvas.clientWidth, systemRadius, wheelFactor(event));
		redraw();
	}
</script>

<div
	class={[
		'room pointer-events-none absolute top-14 left-2 flex flex-col items-end gap-2 max-sm:right-2!',
		below && 'shared'
	]}
	style:right="{right}px"
	style:bottom="{bottom}px"
>
	<section
		class="game-frame map pointer-events-auto m-0 shrink-0 rounded-none"
		aria-label="Map of {name}"
	>
		<div
			class={[
				'absolute inset-0 touch-none overflow-hidden',
				dragging ? 'cursor-grabbing' : 'cursor-pointer'
			]}
			role="presentation"
			onmousedown={(event) => event.preventDefault()}
			onpointerdown={hold}
			onpointermove={drag}
			onpointerup={() => (held = null)}
			onpointercancel={() => {
				held = null;
				dragging = false;
			}}
			onclick={pick}
			oncontextmenu={offer}
			onwheel={zoom}
		>
			<canvas bind:this={canvas} class="h-full w-full" aria-hidden="true"></canvas>
		</div>
		<h2 class="game-title pointer-events-none absolute top-3 left-4 text-xl!">{name}</h2>
		<p class="pointer-events-none absolute right-4 bottom-3 m-0 text-sm text-orb-muted">{across}</p>
		<button
			class="game-btn-secondary game-btn-icon absolute! top-2 right-2"
			aria-label="Close the map"
			title="Close (Esc)"
			onclick={onclose}>✕</button
		>
	</section>
	{#if below}
		<div class="below pointer-events-auto min-h-0">{@render below()}</div>
	{/if}
</div>

<style>
	.room {
		--below: 0rem;
		container-type: size;
	}

	.shared {
		--below: 10.5rem;
	}

	.map {
		width: min(100cqw, 100cqh - var(--below), 48rem);
		aspect-ratio: 1;
	}

	.below {
		width: min(100cqw, 48rem);
	}
</style>
