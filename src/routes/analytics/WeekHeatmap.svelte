<script lang="ts">
	import { plural, shade } from './format';

	let { grid }: { grid: number[][] } = $props();

	const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
	const max = $derived(Math.max(1, ...grid.flat()));
	const busiest = $derived.by(() => {
		let best = { day: 0, hour: 0, views: 0 };
		grid.forEach((row, day) => row.forEach((views, hour) => views > best.views && (best = { day, hour, views })));
		return best;
	});
	const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`;
</script>

<div class="grid grid-cols-[2.25rem_repeat(24,minmax(0,1fr))] gap-[2px]">
	{#each DAYS as day, d (day)}
		<span class="self-center font-mono text-[10px] text-orb-subtle">{day}</span>
		{#each grid[d] as views, h (h)}
			<div
				class="h-5 rounded-[1px] sm:h-7"
				style:background-color={shade(views ? 12 + (views / max) * 88 : 5)}
				title="{day} {hourLabel(h)}: {plural(views, 'view')}"
			></div>
		{/each}
	{/each}
	<span></span>
	{#each Array.from({ length: 24 }, (_, h) => h) as h (h)}
		<span class="text-center font-mono text-[10px] text-orb-subtle">{h % 3 === 0 ? String(h).padStart(2, '0') : ''}</span>
	{/each}
</div>
{#if busiest.views}
	<p class="body-secondary mt-3 mb-0">
		Busiest: {DAYS[busiest.day]} around {hourLabel(busiest.hour)} UTC, {plural(busiest.views, 'view')}.
	</p>
{/if}
