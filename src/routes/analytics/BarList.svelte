<script lang="ts">
	import type { AnalyticsCount } from '$lib/types/analytics';
	import { barWidth, fmt } from './format';

	let {
		rows,
		metric = 'visitors',
		links = false
	}: { rows: AnalyticsCount[]; metric?: 'visitors' | 'views'; links?: boolean } = $props();

	const top = $derived(Math.max(1, ...rows.map((r) => r[metric])));
</script>

{#if rows.length}
	<ul class="m-0 list-none space-y-2.5 p-0">
		{#each rows as row (row.name)}
			<li>
				<div class="mb-1 flex items-baseline justify-between gap-3 text-sm">
					{#if links && row.name.startsWith('/')}
						<a href={row.name} class="truncate" title={row.name}>{row.name}</a>
					{:else}
						<span class="truncate text-orb-highlight" title={row.name}>{row.name}</span>
					{/if}
					<span class="shrink-0 font-mono text-xs text-orb-muted">{fmt(row[metric])}</span>
				</div>
				<div class="progress"><div class="progress-bar" style:width={barWidth(row[metric], top)}></div></div>
			</li>
		{/each}
	</ul>
{:else}
	<p class="body-secondary">Nothing recorded yet.</p>
{/if}
