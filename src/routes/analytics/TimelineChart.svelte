<script lang="ts">
	import type { AnalyticsBucket } from '$lib/types/analytics';
	import { dayLabel, fmt, monthLabel, percent } from './format';

	let {
		buckets,
		unit,
		compare = true
	}: { buckets: AnalyticsBucket[]; unit: 'hour' | 'day' | 'month'; compare?: boolean } = $props();

	const hourly = $derived(unit === 'hour');

	let hover = $state<number | null>(null);

	/** Rounds up to 1, 2 or 5 times a power of ten, so the gridlines get even numbers. */
	function niceMax(n: number): number {
		const step = 10 ** Math.floor(Math.log10(Math.max(1, n)));
		return [1, 2, 5, 10].map((m) => m * step).find((v) => v >= n) ?? n;
	}

	const peak = $derived(niceMax(Math.max(4, ...buckets.flatMap((b) => [b.views, b.previousViews]))));
	const previousLine = $derived(
		buckets.map((b, i) => `${i + 0.5},${100 - (b.previousViews / peak) * 100}`).join(' ')
	);
	const ticks = $derived(
		[...new Set([0, 1, 2, 3, 4, 5].map((k) => Math.round((k * (buckets.length - 1)) / 5)))]
	);
	const label = (b: AnalyticsBucket, short: boolean) =>
		unit === 'hour' ? b.label : unit === 'month' ? monthLabel(b.label) : dayLabel(b.label, short);
	const active = $derived(hover === null ? null : buckets[hover]);
	const align = $derived(
		hover === null ? '' : hover < buckets.length * 0.2 ? 'left' : hover > buckets.length * 0.8 ? 'right' : 'center'
	);
</script>

<div class="flex gap-2">
	<div class="relative h-56 w-8 shrink-0 font-mono text-[10px] text-orb-subtle">
		{#each [1, 0.5, 0] as f (f)}
			<span class="absolute right-0 -translate-y-1/2" style:top="{(1 - f) * 100}%">{fmt(peak * f)}</span>
		{/each}
	</div>

	<div class="min-w-0 flex-1">
		<div
			class="relative h-56 border-b border-border-faint"
			role="img"
			aria-label="Pageviews and visitors over time"
			onpointerleave={() => (hover = null)}
		>
			{#each [0.25, 0.5, 0.75, 1] as f (f)}
				<div class="absolute inset-x-0 border-t border-dashed border-border-faint/60" style:bottom="{f * 100}%"></div>
			{/each}

			<div class="absolute inset-0 flex items-end gap-px">
				{#each buckets as bucket, i (bucket.label)}
					<div
						class="relative flex h-full min-w-0 flex-1 items-end {hover === i ? 'bg-orb-highlight/[0.06]' : ''}"
						onpointerenter={() => (hover = i)}
						role="presentation"
					>
						<div
							class="relative w-full transition-[height] duration-300 {hover === i ? 'bg-orb-highlight/45' : 'bg-orb-highlight/25'}"
							style:height="{(bucket.views / peak) * 100}%"
						>
							<div
								class="absolute inset-x-0 bottom-0 bg-orb-highlight"
								style:height="{bucket.views ? (bucket.visitors / bucket.views) * 100 : 0}%"
							></div>
						</div>
					</div>
				{/each}
			</div>

			{#if compare}
				<svg
					class="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
					viewBox="0 0 {buckets.length} 100"
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					<polyline
						points={previousLine}
						fill="none"
						class="stroke-orb-muted"
						stroke-width="1.5"
						stroke-dasharray="4 3"
						vector-effect="non-scaling-stroke"
					/>
				</svg>
			{/if}

			{#if active && hover !== null}
				<div
					class="pointer-events-none absolute top-2 z-10 w-44 rounded border border-border-default bg-bg-deep/95 p-2.5 text-xs shadow-panel"
					style:left="{((hover + 0.5) / buckets.length) * 100}%"
					style:transform={align === 'left' ? 'translateX(0)' : align === 'right' ? 'translateX(-100%)' : 'translateX(-50%)'}
				>
					<p class="m-0 mb-1.5 font-mono text-white">{label(active, false)}</p>
					<dl class="m-0 grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 font-mono">
						<dt class="text-orb-muted">Views</dt>
						<dd class="m-0 text-right text-white">{fmt(active.views)}</dd>
						<dt class="text-orb-muted">Visitors</dt>
						<dd class="m-0 text-right text-white">{fmt(active.visitors)}</dd>
						<dt class="text-orb-muted">Bounce</dt>
						<dd class="m-0 text-right text-orb-highlight">{percent(active.bounceRate)}</dd>
						{#if compare}
							<dt class="text-orb-subtle">{hourly ? 'Yesterday' : 'Previous'}</dt>
							<dd class="m-0 text-right text-orb-subtle">{fmt(active.previousViews)}</dd>
						{/if}
					</dl>
				</div>
			{/if}
		</div>

		<div class="relative mt-1 h-4 font-mono text-[10px] text-orb-subtle">
			{#each ticks as i (i)}
				<span
					class="absolute whitespace-nowrap"
					style:left="{((i + 0.5) / buckets.length) * 100}%"
					style:transform={i === 0 ? 'translateX(-10%)' : i === buckets.length - 1 ? 'translateX(-90%)' : 'translateX(-50%)'}
				>
					{label(buckets[i], true)}
				</span>
			{/each}
		</div>

		<div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-orb-subtle">
			<span><span class="mr-1 inline-block h-2 w-2 bg-orb-highlight"></span>Visitors</span>
			<span><span class="mr-1 inline-block h-2 w-2 bg-orb-highlight/25"></span>Views</span>
			{#if compare}
				<span>
					<span class="mr-1 inline-block w-3 border-t-2 border-dashed border-orb-muted align-middle"></span>
					{hourly ? 'Yesterday' : 'Previous period'}
				</span>
			{/if}
		</div>
	</div>
</div>
