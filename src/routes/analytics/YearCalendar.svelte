<script lang="ts">
	import type { AnalyticsDay } from '$lib/types/analytics';
	import { dayLabel, fmt, plural, shade } from './format';

	let { days }: { days: AnalyticsDay[] } = $props();

	const LEVELS = [5, 25, 45, 70, 100];
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

	let scroller = $state<HTMLDivElement>();

	// Scaled to the 95th percentile so a few unusually busy days don't wash out the rest.
	const max = $derived.by(() => {
		const sorted = days.map((d) => d.visitors).filter(Boolean).sort((a, b) => a - b);
		return Math.max(1, sorted[Math.floor(sorted.length * 0.95)] ?? 1);
	});
	const total = $derived(days.reduce((n, d) => n + d.visitors, 0));
	const activeDays = $derived(days.filter((d) => d.views).length);

	// Columns are Monday-first weeks, so the first column is padded up to the first day's weekday.
	const weeks = $derived.by(() => {
		const offset = days.length ? (new Date(`${days[0].day}T00:00:00Z`).getUTCDay() + 6) % 7 : 0;
		const cells: (AnalyticsDay | null)[] = [...Array<null>(offset).fill(null), ...days];
		return Array.from({ length: Math.ceil(cells.length / 7) }, (_, w) => cells.slice(w * 7, w * 7 + 7));
	});
	const monthAt = (week: (AnalyticsDay | null)[]) => {
		const first = week.find((d) => d?.day.endsWith('-01'));
		return first ? MONTHS[Number(first.day.slice(5, 7)) - 1] : '';
	};
	const level = (d: AnalyticsDay) => (d.visitors ? Math.min(4, Math.ceil((d.visitors / max) * 4)) : 0);

	$effect(() => {
		if (scroller) scroller.scrollLeft = scroller.scrollWidth;
	});
</script>

<div
	bind:this={scroller}
	class="overflow-x-auto pb-1 [scrollbar-color:var(--orb-border)_transparent] [scrollbar-width:thin]"
>
	<div class="min-w-[640px]">
		<div class="grid gap-[3px]" style:grid-template-columns="repeat({weeks.length}, minmax(0, 1fr))">
			{#each weeks as week, w (w)}
				<span class="h-4 font-mono text-[10px] whitespace-nowrap text-orb-subtle">{monthAt(week)}</span>
			{/each}
			{#each weeks as week, w (w)}
				<div class="grid grid-rows-7 gap-[3px]">
					{#each week as day, d (d)}
						{#if day}
							<div
								class="aspect-square rounded-[2px]"
								style:background-color={shade(LEVELS[level(day)])}
								title="{dayLabel(day.day)}: {plural(day.visitors, 'visitor')}, {plural(day.views, 'view')}"
							></div>
						{:else}
							<div class="aspect-square"></div>
						{/if}
					{/each}
				</div>
			{/each}
		</div>
	</div>
</div>

<div class="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-orb-subtle">
	<span>{fmt(total)} visitors over {plural(activeDays, 'day')} with visits</span>
	<span class="flex items-center gap-1 font-mono">
		Less
		{#each LEVELS as l (l)}
			<span class="h-2.5 w-2.5 rounded-[2px]" style:background-color={shade(l)}></span>
		{/each}
		More
	</span>
</div>
