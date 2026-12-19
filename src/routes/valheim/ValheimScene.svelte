<script lang="ts">
	import { onMount } from 'svelte';
	import { createValheimScene } from './scene';

	const FRAME_MS = 1000 / 30;
	const MAX_PIXELS = 1920 * 1080;
	// Steps down to the next one when the device can't keep up; below the last, the scene holds still.
	const QUALITY = [
		{ scale: 0.75, samples: 4 },
		{ scale: 0.55, samples: 2 },
		{ scale: 0.4, samples: 0 }
	];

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
				let quality = matchMedia('(pointer: coarse)').matches ? 1 : 0;
				let last = 0;
				let settleUntil = 0;
				let gaps: number[] = [];
				let resizeTimer: ReturnType<typeof setTimeout> | undefined;

				const settle = () => {
					settleUntil = performance.now() + 1000;
					gaps = [];
				};
				const resize = () => {
					const { scale, samples } = QUALITY[quality];
					const width = el.clientWidth * Math.min(devicePixelRatio, 1.5) * scale;
					const height = el.clientHeight * Math.min(devicePixelRatio, 1.5) * scale;
					const fit = Math.min(1, Math.sqrt(MAX_PIXELS / Math.max(width * height, 1)));
					scene.resize(Math.round(width * fit), Math.round(height * fit), samples);
					scene.render(last + 40000);
					settle();
				};
				/** Lowers the quality when frames keep arriving late. Returns false once even the lowest is too much. */
				const keepUp = (time: number) => {
					if (time < settleUntil) return true;
					gaps.push(time - last);
					if (gaps.length < 10) return true;
					const gap = gaps.sort((a, b) => a - b)[5];
					gaps = [];
					if (gap < FRAME_MS * 1.4) return true;
					if (quality === QUALITY.length - 1) return gap < 100;
					quality = Math.min(quality + (gap > 90 ? 2 : 1), QUALITY.length - 1);
					resize();
					return true;
				};
				const loop = (time: number) => {
					// A few milliseconds early still counts, so 60 Hz screens draw every second frame.
					if (time - last >= FRAME_MS - 4) {
						if (!keepUp(time)) return;
						last = time;
						scene.render(time + 40000);
					}
					frame = requestAnimationFrame(loop);
				};

				resize();
				const observer = new ResizeObserver(() => {
					clearTimeout(resizeTimer);
					resizeTimer = setTimeout(resize, 150);
				});
				observer.observe(el);
				document.addEventListener('visibilitychange', settle);
				if (!still) frame = requestAnimationFrame(loop);
				ready = true;
				dispose = () => {
					cancelAnimationFrame(frame);
					clearTimeout(resizeTimer);
					observer.disconnect();
					document.removeEventListener('visibilitychange', settle);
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
		inset: 0 0 auto;
		/* The largest viewport height, so a phone's address bar sliding away doesn't resize the scene. */
		height: 100vh;
		height: 100lvh;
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
