<script lang="ts">
	import type { CodexPicture } from '$lib/data/orbitalVelocity/codexTypes';
	import { objectPicture, TILE_ROOM } from '$lib/data/orbitalVelocity/pictures';
	import { objectView, type Spot } from './objectView';

	interface Props {
		picture: Extract<CodexPicture, { kind: 'place' }>;
		name: string;
	}

	let { picture, name }: Props = $props();

	let width = $state(0);
	let height = $state(0);
	let shown = $state<'waiting' | 'drawn' | 'failed'>('waiting');

	/** To the right of the text. What's too large for that runs off the right and the bottom. */
	function place(w: number, h: number): Spot {
		const { object, view, width, height } = picture;
		const zoom = view ? h / view : Math.min((h * 0.8) / height, (w * 0.42) / width);
		const half = object.radius * zoom;
		return {
			x: Math.min(w * 1.1, Math.max(w * 0.75, w * 0.52 + half)),
			y: Math.min(h * 1.05, Math.max(h * 0.5, h * 0.1 + half)),
			zoom
		};
	}

	const spot = $derived(place(width, height));
	const tile = $derived(objectPicture(picture.tile));
	const side = $derived(Math.max(picture.width, picture.height) * TILE_ROOM * spot.zoom);
	const drawn = $derived(shown === 'drawn');
</script>

<div
	class="pointer-events-none absolute inset-0 overflow-hidden bg-linear-to-r from-transparent from-40% to-black to-65%"
	bind:clientWidth={width}
	bind:clientHeight={height}
>
	{#if width && height}
		{#if tile}
			<img
				class={[
					'absolute max-w-none -translate-1/2 transition-opacity duration-700 motion-reduce:transition-none',
					drawn && 'opacity-0 delay-500'
				]}
				src={tile}
				alt=""
				style:left="{spot.x}px"
				style:top="{spot.y}px"
				style:width="{side}px"
			/>
		{/if}
		<canvas
			class={[
				'absolute inset-0 size-full transition-opacity duration-700 motion-reduce:transition-none',
				!drawn && 'opacity-0'
			]}
			aria-label="{name}, turning"
			{@attach objectView(picture.object, place, (done) => (shown = done ? 'drawn' : 'failed'))}
		></canvas>
	{/if}
	<div class="shade absolute inset-0"></div>
	{#if !drawn}
		<p
			class="wait game-text absolute top-1/2 left-3/4 m-0 -translate-1/2 text-orb-muted"
			role="status"
		>
			{shown === 'failed' ? 'Couldn’t draw this one' : 'Loading'}
		</p>
	{/if}
</div>

<style>
	.shade {
		background:
			linear-gradient(rgb(0 0 0 / 0.7), transparent 4rem),
			linear-gradient(
				90deg,
				color-mix(in srgb, var(--orb-bg-deep) 88%, transparent) 42%,
				transparent 62%
			);
	}

	/* Most pictures are there at once, so this only shows when one isn't. */
	.wait {
		animation: appear 0.2s 0.2s backwards;
		text-shadow: 0 0 0.5rem black;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}
</style>
