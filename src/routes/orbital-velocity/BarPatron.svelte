<script lang="ts">
	import type { BarFigure, BarPalette } from '$lib/types/ovBars';
	import {
		BAR_IDLE_MS,
		bustsOf,
		drawPatron,
		idleBreath,
		idleTurn,
		PATRON,
		plainBust
	} from './barPatron';
	import { isCalm } from './graphics';
	import { borrowStudio, returnStudio } from './helmetRenderer';

	interface Props {
		figure: BarFigure;
		palette: BarPalette;
		/** Someone is pointing at them or talking to them. */
		near: boolean;
		/** The pilot is talking to someone at the table, so they all lean back. */
		low: boolean;
	}

	let { figure, palette, near, low }: Props = $props();

	let canvas: HTMLCanvasElement;
	/** Them and anyone with them, with their head turned each way. */
	let busts = $state.raw<HTMLCanvasElement[][]>([]);
	let tick = $state(Math.floor(Math.random() * 60));

	$effect(() => {
		const { helmets, flipped } = figure;
		const lights = palette;
		let gone = false;
		busts = helmets.map((helmet) => [plainBust(helmet, lights)]);
		void (async () => {
			const studio = await borrowStudio();
			for (const { id } of helmets) await studio?.ready(id);
			if (gone || !studio) return;
			busts = helmets.map((helmet, index) =>
				bustsOf(studio, helmet, lights, index ? !flipped : flipped)
			);
		})();
		return () => {
			gone = true;
			returnStudio();
		};
	});

	$effect(() => {
		if (isCalm()) return;
		const timer = setInterval(() => tick++, BAR_IDLE_MS);
		return () => clearInterval(timer);
	});

	$effect(() => {
		const ctx = canvas.getContext('2d')!;
		const breath = isCalm() ? 0 : idleBreath(tick);
		const shown = busts.map(
			(turns, index) => turns[near ? 0 : idleTurn(tick + index * 31)] ?? turns[0]
		);
		if (!shown.length) return;
		drawPatron(ctx, shown, figure, palette, { near, low, breath });
	});
</script>

<canvas
	bind:this={canvas}
	class="block max-w-none"
	style:width="calc(var(--pixel) * {PATRON.width})"
	width={PATRON.width}
	height={PATRON.height}
	aria-hidden="true"
></canvas>

<style>
	canvas {
		image-rendering: pixelated;
	}
</style>
