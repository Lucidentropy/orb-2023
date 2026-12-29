<script lang="ts">
	import type { PilotHelmet } from '$lib/types/orbitalVelocity';
	import type { BarPalette } from '$lib/types/ovBars';
	import { bustOf, drawGuest, GUEST, plainBust } from './barPatron';
	import { borrowStudio, returnStudio } from './helmetRenderer';

	interface Props {
		helmet: PilotHelmet;
		palette: BarPalette;
		sitting: boolean;
	}

	let { helmet, palette, sitting }: Props = $props();

	let canvas: HTMLCanvasElement;
	/** What they wear, as text, and how they're drawn, so nothing is drawn again until one of them changes. */
	let worn = $derived(JSON.stringify(helmet));
	let seated = $derived(sitting);

	$effect(() => {
		const wears: PilotHelmet = JSON.parse(worn);
		const ctx = canvas.getContext('2d')!;
		let gone = false;
		const draw = (bust: HTMLCanvasElement) => drawGuest(ctx, bust, wears, palette, seated);
		draw(plainBust(wears, palette, GUEST.bust));
		void (async () => {
			const studio = await borrowStudio();
			await studio?.ready(wears.id);
			if (!gone && studio) draw(bustOf(studio, wears, palette, GUEST.bust));
		})();
		return () => {
			gone = true;
			returnStudio();
		};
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
