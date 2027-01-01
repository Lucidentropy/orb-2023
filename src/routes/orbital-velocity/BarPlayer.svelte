<script lang="ts">
	import type { PilotHelmet } from '$lib/types/orbitalVelocity';
	import type { BarPalette } from '$lib/types/ovBars';
	import {
		BAR_IDLE_MS,
		bustOf,
		bustsOf,
		drawGuest,
		GUEST,
		idleBreath,
		idleTurn,
		plainBust
	} from './barPatron';
	import { isCalm } from './graphics';
	import { borrowStudio, returnStudio } from './helmetRenderer';

	interface Props {
		helmet: PilotHelmet;
		palette: BarPalette;
		sitting: boolean;
		idle?: boolean;
	}

	let { helmet, palette, sitting, idle = false }: Props = $props();

	let canvas: HTMLCanvasElement;
	/** What they wear, as text, and how they're drawn, so nothing is drawn again until one of them changes. */
	let worn = $derived(JSON.stringify(helmet));
	let busts = $state.raw<HTMLCanvasElement[]>([]);
	let tick = $state(0);
	let animating = $derived(idle && !isCalm());

	$effect(() => {
		const wears: PilotHelmet = JSON.parse(worn);
		const lights = palette;
		const turns = animating;
		let gone = false;
		busts = [plainBust(wears, lights, GUEST.bust)];
		void (async () => {
			const studio = await borrowStudio();
			await studio?.ready(wears.id);
			if (gone || !studio) return;
			busts = turns
				? bustsOf(studio, wears, lights, false, GUEST.bust)
				: [bustOf(studio, wears, lights, GUEST.bust)];
		})();
		return () => {
			gone = true;
			returnStudio();
		};
	});

	$effect(() => {
		if (!animating) return;
		const timer = setInterval(() => tick++, BAR_IDLE_MS);
		return () => clearInterval(timer);
	});

	$effect(() => {
		const bust = busts[animating ? idleTurn(tick) : 0] ?? busts[0];
		if (!bust) return;
		const wears: PilotHelmet = JSON.parse(worn);
		drawGuest(
			canvas.getContext('2d')!,
			bust,
			wears,
			palette,
			sitting,
			animating ? idleBreath(tick) : 0
		);
	});
</script>

<canvas
	bind:this={canvas}
	class="block max-w-none"
	style:width="calc(var(--pixel) * {GUEST.width})"
	width={GUEST.width}
	height={GUEST.height}
	aria-hidden="true"
></canvas>

<style>
	canvas {
		image-rendering: pixelated;
	}
</style>
