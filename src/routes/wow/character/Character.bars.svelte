<script lang="ts">
	import { characterSheet } from '$lib/wow/characterStats';
	import type { WowStatistics } from '$lib/types/wow';

	let { statistics }: { statistics: WowStatistics | null | undefined } = $props();

	const bars = $derived(characterSheet(statistics)?.bars ?? []);
</script>

{#if bars.length}
	<div class="space-y-1">
		{#each bars as bar (bar.label)}
			<div
				class="bar relative h-5 overflow-hidden rounded-sm"
				style="--bar: {bar.color};"
				title={bar.tip ? `${bar.label}: ${bar.tip}` : bar.label}
			>
				<span
					class="relative flex h-full items-center justify-center text-xs font-semibold text-white tabular-nums"
				>
					{bar.value.toLocaleString()}
				</span>
			</div>
		{/each}
	</div>
{/if}

<style>
	/* Full unit frame bars, lit from the top like the game's */
	.bar {
		/* Toned down from the game's colours so the bars don't outshine the rest of the panel */
		--tone: color-mix(in srgb, var(--bar) 72%, #4a4f57);
		border: 1px solid rgba(0, 0, 0, 0.85);
		background:
			linear-gradient(to bottom, rgba(255, 255, 255, 0.22), rgba(255, 255, 255, 0) 45%, rgba(0, 0, 0, 0.3)),
			var(--tone);
		box-shadow:
			0 0 0 1px color-mix(in srgb, var(--tone) 30%, transparent),
			0 1px 3px rgba(0, 0, 0, 0.7);
	}

	.bar span {
		text-shadow:
			0 1px 1px #000,
			0 0 3px #000;
	}
</style>
