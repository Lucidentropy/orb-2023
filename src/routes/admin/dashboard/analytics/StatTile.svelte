<script lang="ts">
	let {
		label,
		value,
		change = null,
		lowerIsBetter = false,
		series = [],
		live = false
	}: {
		label: string;
		value: string;
		change?: number | null;
		lowerIsBetter?: boolean;
		series?: (number | null)[];
		live?: boolean;
	} = $props();

	const points = $derived.by(() => {
		const values = series.map((v) => v ?? 0);
		if (values.length < 2) return null;
		const max = Math.max(...values) || 1;
		return values.map((v, i) => [(i / (values.length - 1)) * 100, 22 - (v / max) * 20]);
	});
	const line = $derived(points?.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ') ?? '');
	const area = $derived(points ? `${line} L100,24 L0,24 Z` : '');

	const flat = $derived(change === null || Math.abs(change) < 0.005);
	const good = $derived(change !== null && change > 0 !== lowerIsBetter);
</script>

<div class="flex flex-col rounded border border-border-faint bg-black/30 p-3">
	<div class="flex items-start justify-between gap-2">
		<p class="field-label m-0 flex items-center gap-1.5">
			{#if live}<span class="live-dot"></span>{/if}{label}
		</p>
		{#if change !== null}
			<span
				class="font-mono text-xs {flat ? 'text-orb-subtle' : good ? 'text-success' : 'text-danger'}"
				title="Compared with the previous period"
			>
				{flat ? '±' : change > 0 ? '▲' : '▼'}{Math.abs(change * 100).toFixed(0)}%
			</span>
		{/if}
	</div>
	<p class="m-0 mt-1 font-mono text-2xl text-white">{value}</p>
	{#if points}
		<svg viewBox="0 0 100 24" preserveAspectRatio="none" class="mt-auto h-8 w-full pt-2" aria-hidden="true">
			<path d={area} class="fill-orb-highlight/15" />
			<path d={line} fill="none" class="stroke-orb-highlight" stroke-width="1.5" vector-effect="non-scaling-stroke" />
		</svg>
	{/if}
</div>

<style>
	.live-dot {
		width: 0.45rem;
		height: 0.45rem;
		border-radius: 9999px;
		background: var(--orb-success);
		box-shadow: 0 0 0 0 var(--orb-success);
		animation: live-pulse 2s infinite;
	}

	@keyframes live-pulse {
		0% {
			box-shadow: 0 0 0 0 color-mix(in srgb, var(--orb-success) 60%, transparent);
		}
		70% {
			box-shadow: 0 0 0 6px transparent;
		}
		100% {
			box-shadow: 0 0 0 0 transparent;
		}
	}
</style>
