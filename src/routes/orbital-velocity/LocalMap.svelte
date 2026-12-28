<script lang="ts">
	import { onMount } from 'svelte';
	import { readHudPalette } from './hud';
	import { drawLocalMap, placeOnMap, type LocalMapView, type NameSides } from './localMap';

	interface Props {
		/** The system's name. */
		name: string;
		/** What's on the map, as it is now. */
		read: () => LocalMapView;
		/** Pixels of the view that the map keeps clear of, on the right and at the bottom. */
		right: number;
		bottom: number;
		/** A spot in the system was clicked, and how far from it still counts as on it. */
		onpick: (spot: { x: number; y: number; reach: number }, event: MouseEvent) => void;
		onclose: () => void;
	}

	let { name, read, right, bottom, onpick, onclose }: Props = $props();

	const REFRESH_MS = 50;
	/** Pixels from something that a click still counts as on it. */
	const CLICK = 12;

	let canvas: HTMLCanvasElement;

	onMount(() => {
		const palette = readHudPalette(canvas);
		const ctx = canvas.getContext('2d')!;
		const sides: NameSides = new Map();
		function draw() {
			const size = canvas.clientWidth;
			if (!size) return;
			const sharp = window.devicePixelRatio || 1;
			const pixels = Math.round(size * sharp);
			if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
			ctx.setTransform(pixels / size, 0, 0, pixels / size, 0, 0);
			drawLocalMap(ctx, size, palette, read(), sides);
		}
		draw();
		const timer = setInterval(draw, REFRESH_MS);
		return () => clearInterval(timer);
	});

	function pick(event: MouseEvent) {
		event.preventDefault();
		const { left, top, width, height } = canvas.getBoundingClientRect();
		const from: [number, number] = [
			event.clientX - left - width / 2,
			event.clientY - top - height / 2
		];
		onpick(placeOnMap(from, width, read().systemRadius, CLICK), event);
	}
</script>

<div
	class="room pointer-events-none absolute top-14 left-2 flex items-start justify-end max-sm:right-2!"
	style:right="{right}px"
	style:bottom="{bottom}px"
>
	<section class="game-frame map pointer-events-auto m-0 rounded-none" aria-label="Map of {name}">
		<div
			class="absolute inset-0 cursor-pointer"
			role="presentation"
			onmousedown={(event) => event.preventDefault()}
			onclick={pick}
			oncontextmenu={pick}
		>
			<canvas bind:this={canvas} class="h-full w-full" aria-hidden="true"></canvas>
		</div>
		<h2 class="game-title pointer-events-none absolute top-3 left-4 text-xl!">{name}</h2>
		<button
			class="game-btn-secondary game-btn-icon absolute! top-2 right-2"
			aria-label="Close the map"
			title="Close (Esc)"
			onclick={onclose}>✕</button
		>
	</section>
</div>

<style>
	.room {
		container-type: size;
	}

	.map {
		width: min(100cqw, 100cqh, 48rem);
		aspect-ratio: 1;
	}
</style>
