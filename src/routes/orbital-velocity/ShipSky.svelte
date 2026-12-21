<script lang="ts">
	import { onMount } from 'svelte';
	import { afterPaint } from '$lib/client/afterPaint';
	import { randomSky } from '$lib/data/orbitalVelocity/systems/generate';
	import { SpaceBackdrop } from './spaceBackdrop';
	import { Stage } from './stage';

	interface Props {
		/** The middle of the view, which the stars and nebula drift with. */
		x: number;
		y: number;
		/** Set once the sky has faded in, or couldn't be drawn. */
		ready?: boolean;
	}

	let { x, y, ready = $bindable(false) }: Props = $props();

	const STILL = { x: 0, y: 0 };
	/** How many times finer the stars are than in the game, and the widest the nebula is painted. */
	const FINER = 2;
	const WIDEST = 3840;
	/** Finer stars leave more of them in view, so the sky gets fewer to begin with. */
	const DENSITY = 0.5;
	/** Milliseconds until the sky has surely faded in. */
	const FADED = 1300;

	let canvas: HTMLCanvasElement;
	let width = $state(0);
	let height = $state(0);

	let stage: Stage | null = null;
	let backdrop: SpaceBackdrop | null = null;

	/** Fills a canvas of any size with this sky. */
	export function paint(ctx: CanvasRenderingContext2D) {
		const { width: w, height: h } = ctx.canvas;
		stage?.print(ctx, () => backdrop?.draw(0, 0, w, h, STILL));
	}

	onMount(() => {
		let gone = false;
		let frame = 0;

		const sharpness = () => Math.max(FINER, window.devicePixelRatio || 1);
		const draw = () => {
			if (!stage || stage.lost) return;
			const scale = sharpness();
			const [w, h] = [Math.round(width * scale), Math.round(height * scale)];
			if (canvas.width !== w) canvas.width = w;
			if (canvas.height !== h) canvas.height = h;
			stage.begin(scale / FINER);
			backdrop?.draw(x * FINER, y * FINER, width * FINER, height * FINER, STILL);
			frame = requestAnimationFrame(draw);
		};
		const start = async () => {
			await afterPaint();
			if (gone) return;
			stage = Stage.create(canvas, true);
			if (!stage) return;
			const sky = randomSky(Math.random);
			backdrop = new SpaceBackdrop(stage, { ...sky, starDensity: sky.starDensity * DENSITY });
			await backdrop.start(width * sharpness(), afterPaint, WIDEST);
			if (!gone) draw();
		};
		start()
			.catch((err) => console.error('[orbital-velocity] ship line-up sky failed:', err))
			.finally(() => setTimeout(() => !gone && (ready = true), FADED));
		return () => {
			gone = true;
			cancelAnimationFrame(frame);
			backdrop?.dispose();
			stage?.dispose();
		};
	});
</script>

<div
	bind:clientWidth={width}
	bind:clientHeight={height}
	class="pointer-events-none absolute inset-0"
	aria-hidden="true"
>
	<canvas bind:this={canvas} class="absolute inset-0 size-full opacity-60"></canvas>
</div>
