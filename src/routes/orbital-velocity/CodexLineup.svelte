<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import type { CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import { metersLong } from '$lib/data/orbitalVelocity/humanHeight';
	import { shortClassTag, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { ShipClass } from '$lib/types/orbitalVelocity';
	import type CodexStage from './CodexStage.svelte';
	import { reachOfPicture, type Reach } from './shipReach';

	/** The least room for a ship and its name, and the room between two, in CSS pixels. */
	const LEAST = 104;
	const GAP = 16;
	/** Pixels across the picture a ship is measured on, and how many times the size it's drawn at. */
	const MEASURED = 1024;
	const ROOM = 2;
	/** Seen from straight above, with the nose to the right. */
	const ANGLE = Math.PI / 2;
	const TILT = 0;
	const BAR_METERS = 500;

	interface Props {
		/** From the smallest to the largest. */
		ships: ShipClass[];
		preview: ComponentProps<typeof CodexStage>['preview'];
		onopen: (page: CodexPage) => void;
	}

	let { ships, preview, onopen }: Props = $props();

	let width = $state(0);
	const reaches = $state<Record<string, Reach>>({});

	/** CSS pixels to a meter that make all of them fill the width, with enough room for every name. */
	const scale = $derived.by(() => {
		let wide = ships;
		for (;;) {
			const left = width - GAP * (ships.length - 1) - LEAST * (ships.length - wide.length);
			const found = Math.max(0, left / wide.reduce((sum, { meters }) => sum + meters, 0));
			const fits = wide.filter(({ meters }) => meters * found >= LEAST);
			if (fits.length === wide.length || !fits.length) return found;
			wide = fits;
		}
	});

	function measure(ship: ShipClass): Reach | null {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = MEASURED;
		const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
		const size = MEASURED / ROOM;
		ctx.translate((MEASURED - size) / 2, (MEASURED - size) / 2);
		if (!preview(ctx, ship, size, ANGLE, 'codex', TILT)) return null;
		return reachOfPicture(ctx, ROOM / 2, size);
	}

	$effect(() => {
		let frame = 0;
		const waiting = [...ships];
		const next = () => {
			const reach = measure(waiting[0]);
			if (reach) reaches[waiting.shift()!.id] = reach;
			if (waiting.length) frame = requestAnimationFrame(next);
		};
		if (waiting.length) frame = requestAnimationFrame(next);
		return () => cancelAnimationFrame(frame);
	});

	/** Draws a ship so that it's exactly as long as its canvas is wide. */
	function toScale(ship: ShipClass, { left, right, top, bottom }: Reach) {
		return (canvas: HTMLCanvasElement) => {
			const size = (ship.meters * scale) / (left + right);
			const dpr = window.devicePixelRatio || 1;
			canvas.width = Math.ceil(ship.meters * scale * dpr);
			canvas.height = Math.ceil(size * (top + bottom) * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.setTransform(dpr, 0, 0, dpr, (left - 0.5) * size * dpr, (top - 0.5) * size * dpr);
			preview(ctx, ship, size, ANGLE, 'codex', TILT);
		};
	}
</script>

<div class="overflow-x-auto">
	<div class="lineup" bind:clientWidth={width}>
		<ul class="m-0 flex list-none items-end p-0" style:gap="{GAP}px">
			{#each ships as ship (ship.id)}
				{@const reach = reaches[ship.id]}
				<li class="m-0 shrink-0" style:width="{Math.max(LEAST, ship.meters * scale)}px">
					<button class="ship" onclick={() => onopen({ section: 'ships', id: ship.id })}>
						{#if reach && scale}
							<canvas
								class="block"
								style:width="{ship.meters * scale}px"
								aria-hidden="true"
								{@attach toScale(ship, reach)}
							></canvas>
						{/if}
						<span class="mt-3 block text-lg text-white">{ship.name}</span>
						<span class="block text-orb-muted">
							{shortClassTag(sizeClassOf(ship).id)}, {metersLong(ship)}
						</span>
					</button>
				</li>
			{/each}
		</ul>
		<div class="mt-4 flex items-center gap-3 text-orb-muted">
			<span class="bar" style:width="{BAR_METERS * scale}px"></span>
			{BAR_METERS} m
		</div>
	</div>
</div>

<style>
	.lineup {
		min-width: 56rem;
	}

	.ship {
		display: block;
		width: 100%;
		min-height: 0;
		padding: 0;
		border: 0;
		background: none;
		letter-spacing: normal;
		line-height: 1.3;
		text-align: left;
		text-transform: none;
	}

	.ship:is(:hover, :focus-visible) > span:first-of-type {
		text-decoration: underline;
		text-underline-offset: 0.2em;
	}

	.ship:focus-visible {
		outline: 1px solid var(--orb-highlight);
	}

	.bar {
		height: 0.5rem;
		border: 1px solid currentColor;
		border-top: 0;
	}
</style>
