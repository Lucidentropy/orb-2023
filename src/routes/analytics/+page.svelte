<PageMeta
	title="Analytics"
	description="Page views, visitors, referrers and browsers recorded by the site."
	noindex
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import type { AnalyticsCount } from '$lib/types/analytics';

	let { data } = $props();

	const stats = $derived(data.stats);
	const peak = $derived(Math.max(1, ...stats.daily.map((d) => d.views)));
	const topPageViews = $derived(Math.max(1, ...stats.pages.map((p) => p.views)));

	const fmt = (n: number) => n.toLocaleString('en-US');
	const pct = (n: number, of: number) => `${Math.max(1, Math.round((n / of) * 100))}%`;
</script>

{#snippet countList(label: string, rows: AnalyticsCount[])}
	<section>
		<p class="section-label">{label}</p>
		{#if rows.length}
			{@const top = Math.max(1, ...rows.map((r) => r.visitors))}
			<ul class="m-0 list-none space-y-2.5 p-0">
				{#each rows as row (row.name)}
					<li>
						<div class="mb-1 flex items-baseline justify-between gap-3 text-sm">
							<span class="truncate text-orb-highlight" title={row.name}>{row.name}</span>
							<span class="shrink-0 font-mono text-xs text-orb-muted">{fmt(row.visitors)}</span>
						</div>
						<div class="progress"><div class="progress-bar" style:width={pct(row.visitors, top)}></div></div>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="body-secondary">Nothing recorded yet.</p>
		{/if}
	</section>
{/snippet}

<Container>
	<h1>
		Analytics
		<p>Visits recorded by this site. Days are in UTC.</p>
	</h1>

	<div class="mb-6 flex flex-wrap items-center justify-between gap-3">
		<nav class="flex flex-wrap gap-1" aria-label="Date range">
			{#each data.ranges as days (days)}
				<a
					href="?days={days}{data.demo ? '&demo' : ''}"
					class="btn-filter no-underline"
					class:active={days === stats.days}
					aria-current={days === stats.days ? 'page' : undefined}>{days === 365 ? '1 year' : `${days} days`}</a
				>
			{/each}
		</nav>
		<a href="https://clanorb.goatcounter.com" target="_blank" rel="noopener" class="text-sm">
			GoatCounter dashboard
		</a>
	</div>

	<section>
		<div class="mb-5 grid grid-cols-2 gap-4">
			<div>
				<p class="field-label">Pageviews</p>
				<p class="m-0 font-mono text-3xl text-white">{fmt(stats.views)}</p>
			</div>
			<div>
				<p class="field-label">Visitors</p>
				<p class="m-0 font-mono text-3xl text-white">{fmt(stats.visitors)}</p>
			</div>
		</div>

		<div class="flex h-40 items-end gap-px border-b border-border-faint" role="img" aria-label="Pageviews and visitors per day">
			{#each stats.daily as day (day.day)}
				<div
					class="group relative flex h-full min-w-0 flex-1 items-end"
					title="{day.day}: {fmt(day.views)} views, {fmt(day.visitors)} visitors"
				>
					<div class="relative w-full bg-orb-highlight/25 group-hover:bg-orb-highlight/40" style:height="{(day.views / peak) * 100}%">
						<div class="absolute inset-x-0 bottom-0 bg-orb-highlight" style:height="{day.views ? (day.visitors / day.views) * 100 : 0}%"></div>
					</div>
				</div>
			{/each}
		</div>
		<div class="mt-1 flex justify-between font-mono text-xs text-orb-subtle">
			<span>{stats.daily[0].day}</span>
			<span>{stats.daily[stats.daily.length - 1].day}</span>
		</div>
		<div class="mt-2 flex flex-wrap gap-x-4 font-mono text-xs text-orb-subtle">
			<span><span class="mr-1 inline-block h-2 w-2 bg-orb-highlight"></span>Visitors</span>
			<span><span class="mr-1 inline-block h-2 w-2 bg-orb-highlight/25"></span>Views</span>
			{#if stats.views}
				<span>Busiest day: {fmt(peak)} {peak === 1 ? 'view' : 'views'}</span>
			{/if}
		</div>
	</section>

	<section>
		<p class="section-label">Pages</p>
		{#if stats.pages.length}
			<div class="overflow-x-auto rounded border border-border-default">
				<table class="w-full min-w-[28rem] text-sm">
					<thead>
						<tr class="border-b border-border-faint bg-black/50">
							<th class="px-4 py-3 text-left font-mono text-xs uppercase tracking-widest text-orb-muted">Page</th>
							<th class="px-4 py-3 text-right font-mono text-xs uppercase tracking-widest text-orb-muted">Visitors</th>
							<th class="px-4 py-3 text-right font-mono text-xs uppercase tracking-widest text-orb-muted">Views</th>
						</tr>
					</thead>
					<tbody class="divide-y divide-border-faint">
						{#each stats.pages as page (page.name)}
							<tr class="transition-colors hover:bg-orb-highlight/[0.04]">
								<td class="px-4 py-2.5">
									<a href={page.name} class="break-all">{page.name}</a>
									{#if page.title}
										<span class="block truncate text-xs text-orb-subtle">{page.title}</span>
									{/if}
									<div class="progress mt-1.5"><div class="progress-bar" style:width={pct(page.views, topPageViews)}></div></div>
								</td>
								<td class="px-4 py-2.5 text-right font-mono text-orb-muted">{fmt(page.visitors)}</td>
								<td class="px-4 py-2.5 text-right font-mono text-white">{fmt(page.views)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else}
			<div class="rounded border border-dashed border-border-faint bg-black/30 px-6 py-12 text-center">
				<h3 class="text-xl">No visits yet</h3>
				<p class="body-secondary mt-1">Pages show up here once someone visits the live site.</p>
			</div>
		{/if}
	</section>

	<div class="section-row">
		{@render countList('Referrers', stats.referrers)}
		{@render countList('Browsers', stats.browsers)}
	</div>
	<div class="section-row">
		{@render countList('Systems', stats.systems)}
		{@render countList('Screen sizes', stats.screens)}
	</div>
</Container>
