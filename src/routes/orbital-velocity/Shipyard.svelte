<script lang="ts">
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { ShipClass, ShipClassId } from '$lib/types/orbitalVelocity';

	const PREVIEW = 72;

	interface Props {
		current: ShipClassId;
		/** Draws a ship in the middle of a square canvas `size` CSS pixels wide. */
		preview: (ctx: CanvasRenderingContext2D, ship: ShipClass, size: number) => void;
		onswap: (id: ShipClassId) => void;
	}

	let { current, preview, onswap }: Props = $props();

	function picture(ship: ShipClass) {
		return (canvas: HTMLCanvasElement) => {
			const dpr = window.devicePixelRatio || 1;
			canvas.width = canvas.height = Math.round(PREVIEW * dpr);
			const ctx = canvas.getContext('2d')!;
			ctx.scale(dpr, dpr);
			preview(ctx, ship, PREVIEW);
		};
	}
</script>

<ul class="m-0 flex min-h-0 list-none flex-col gap-2 overflow-y-auto p-0 scheme-dark">
	{#each Object.values(SHIPS) as ship (ship.id)}
		<li class="m-0 flex shrink-0 items-center gap-3 rounded border border-border-faint p-2">
			<canvas class="size-18 shrink-0" aria-hidden="true" {@attach picture(ship)}></canvas>
			<div class="min-w-0 flex-1 text-sm">
				<div class="text-base text-white">
					{ship.name} <span class="text-sm text-orb-subtle">Tier {ship.tier}</span>
				</div>
				<div class="text-orb-muted">{ship.description}</div>
				<div class="text-orb-subtle">
					Speed {ship.stats.maxSpeed} · Acceleration {ship.stats.acceleration} · Turning
					{Math.round((ship.stats.turnRate * 180) / Math.PI)}°/s
				</div>
			</div>
			{#if ship.id === current}
				<span class="text-sm text-orb-subtle">Your ship</span>
			{:else}
				<button
					class="btn-secondary"
					aria-label="Swap to {ship.name}"
					onclick={() => onswap(ship.id)}>Swap</button
				>
			{/if}
		</li>
	{/each}
</ul>
