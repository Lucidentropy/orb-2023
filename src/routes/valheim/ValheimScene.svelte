<script lang="ts">
	import { onMount } from 'svelte';
	import { createValheimScene } from './scene';

	let canvas: HTMLCanvasElement | undefined = $state();
	let { ready = $bindable(false) }: { ready?: boolean } = $props();

	onMount(() => {
		if (!canvas) return;
		const el = canvas;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		let frame = 0;
		let disposed = false;
		let dispose = () => {};

		createValheimScene(el)
			.then((scene) => {
				if (!scene || disposed) return scene?.dispose();
				const resize = () => {
					const scale = Math.min(devicePixelRatio, 1.5) * 0.75;
					scene.resize(Math.round(innerWidth * scale), Math.round(innerHeight * scale));
					if (still) scene.render(40000);
				};
				resize();
				addEventListener('resize', resize);
				const loop = (time: number) => {
					if (!document.hidden) scene.render(time + 40000);
					frame = requestAnimationFrame(loop);
				};
				scene.render(40000);
				if (!still) frame = requestAnimationFrame(loop);
				ready = true;
				dispose = () => {
					cancelAnimationFrame(frame);
					removeEventListener('resize', resize);
					scene.dispose();
				};
			})
			.catch((err) => console.error('[valheim] scene failed:', err));

		return () => {
			disposed = true;
			dispose();
		};
	});
</script>

<div class="valheim-backdrop" aria-hidden="true">
	<canvas bind:this={canvas} class:ready></canvas>
</div>

<style>
	.valheim-backdrop {
		position: fixed;
		inset: 0;
		z-index: -1;
		pointer-events: none;
		background: linear-gradient(to bottom, #030a0f 0%, #0d2b33 55%, #0a0c08 100%);
	}

	.valheim-backdrop::after {
		content: '';
		position: absolute;
		inset: 0;
		background:
			radial-gradient(ellipse at center, transparent 45%, rgb(8 8 12 / 0.55) 100%),
			linear-gradient(to bottom, rgb(8 10 18 / 0.15) 0%, transparent 35%, rgb(10 9 8 / 0.55) 100%);
	}

	canvas {
		display: block;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 1.5s ease;
	}

	canvas.ready {
		opacity: 1;
	}
</style>
