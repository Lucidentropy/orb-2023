<PageMeta
	title="Analytics"
	description="Page views, visitors, referrers and browsers recorded by the site."
	noindex
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import { invalidateAll } from '$app/navigation';
	import type { AnalyticsCount, AnalyticsLive } from '$lib/types/analytics';
	import StatTile from './StatTile.svelte';
	import TimelineChart from './TimelineChart.svelte';
	import Donut from './Donut.svelte';
	import BarList from './BarList.svelte';
	import WeekHeatmap from './WeekHeatmap.svelte';
	import YearCalendar from './YearCalendar.svelte';
	import LiveFeed from './LiveFeed.svelte';
	import { barWidth, change, dayLabel, fmt, percent } from './format';

	let { data } = $props();

	const stats = $derived(data.stats);
	const current = $derived(stats.current);
	const previous = $derived(stats.previous);
	const hourly = $derived(stats.days === 1);
	const topPageViews = $derived(Math.max(1, ...stats.pages.map((p) => p.views)));
	const topFlow = $derived(Math.max(1, ...stats.flows.map((f) => f.count)));
	const topDepth = $derived(Math.max(1, ...stats.depth.map((d) => d.visitors)));
	const depthTotal = $derived(stats.depth.reduce((n, d) => n + d.visitors, 0));

	let live = $derived<AnalyticsLive>(data.live);
	let now = $state(Date.now());
	let refreshing = $state(false);
	let allPages = $state(false);

	$effect(() => {
		const url = `/api/analytics/live${data.demo ? '?demo' : ''}`;
		const poll = setInterval(async () => {
			try {
				const res = await fetch(url);
				if (res.ok) live = await res.json();
			} catch {
				// Try again on the next tick.
			}
		}, 15_000);
		const tick = setInterval(() => (now = Date.now()), 5_000);
		return () => {
			clearInterval(poll);
			clearInterval(tick);
		};
	});

	async function refresh() {
		refreshing = true;
		await invalidateAll();
		now = Date.now();
		refreshing = false;
	}

	const rangeLabel = (days: number) =>
		days === 1 ? 'Today' : days === 365 ? '1 year' : `${days} days`;
	const donut = (rows: AnalyticsCount[]) => rows.map((r) => ({ name: r.name, value: r.visitors }));
	const returningRows = $derived(
		current.known
			? [
					{ name: 'New', value: current.known - current.returning },
					{ name: 'Returning', value: current.returning }
				]
			: []
	);
</script>

{#snippet empty()}
	<p class="body-secondary">Nothing recorded yet.</p>
{/snippet}

<Container>
	<h1>
		Analytics
		<p>Visits recorded by this site. Times are in UTC.</p>
	</h1>

	<div class="mb-2 flex items-end gap-3 border-b border-border-faint">
		<nav class="tabs min-w-0 flex-1 border-b-0" aria-label="Date range">
			{#each data.ranges as days (days)}
				<a
					href="?days={days}{data.demo ? '&demo' : ''}"
					class="tab no-underline"
					class:active={days === stats.days}
					aria-current={days === stats.days ? 'page' : undefined}>{rangeLabel(days)}</a
				>
			{/each}
		</nav>
		<button class="btn-ghost btn-sm mb-1.5 shrink-0" onclick={refresh} disabled={refreshing}>
			{refreshing ? 'Refreshing…' : 'Refresh'}
		</button>
	</div>
	<p class="mb-5 text-xs text-orb-subtle">
		Changes compare with {hourly ? 'yesterday up to this time' : `the ${stats.days} days before`}.
	</p>

	<div class="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
		<StatTile
			label="Pageviews"
			value={fmt(current.views)}
			change={change(current.views, previous.views)}
			series={stats.timeline.map((b) => b.views)}
		/>
		<StatTile
			label="Visitors"
			value={fmt(current.visitors)}
			change={change(current.visitors, previous.visitors)}
			series={stats.timeline.map((b) => b.visitors)}
		/>
		<StatTile
			label="Pages / visitor"
			value={current.pagesPerVisitor?.toFixed(1) ?? '–'}
			change={change(current.pagesPerVisitor, previous.pagesPerVisitor)}
			series={stats.timeline.map((b) => b.pagesPerVisitor)}
		/>
		<StatTile
			label="Bounce rate"
			value={percent(current.bounceRate)}
			change={change(current.bounceRate, previous.bounceRate)}
			lowerIsBetter
			series={stats.timeline.map((b) => b.bounceRate)}
		/>
		<StatTile
			label="Returning"
			value={percent(current.returningRate)}
			change={change(current.returningRate, previous.returningRate)}
			series={stats.timeline.map((b) => b.returningRate)}
		/>
		<StatTile label="Online now" value={fmt(live.active)} series={live.minutes} live />
	</div>

	<section>
		<p class="section-label">Traffic</p>
		<TimelineChart buckets={stats.timeline} {hourly} />
	</section>

	<div class="section-row">
		<section>
			<p class="section-label">Live</p>
			<LiveFeed {live} {now} />
		</section>
		<section>
			<p class="section-label">Site sections</p>
			<Donut rows={stats.sections.map((s) => ({ name: s.name, value: s.views }))} unit="views" />
			<p class="subsection-label mt-6 mb-4">Traffic sources</p>
			<Donut rows={donut(stats.sources)} />
		</section>
	</div>

	<section>
		<p class="section-label">Pages</p>
		{#if stats.pages.length}
			<div class="overflow-x-auto rounded border border-border-default">
				<table class="w-full min-w-[32rem] text-sm">
					<thead>
						<tr class="border-b border-border-faint bg-black/50">
							{#each ['Page', 'Visitors', 'Views', 'Change'] as col, i (col)}
								<th class="px-4 py-3 font-mono text-xs uppercase tracking-widest text-orb-muted {i ? 'text-right' : 'text-left'}">{col}</th>
							{/each}
						</tr>
					</thead>
					<tbody class="divide-y divide-border-faint">
						{#each allPages ? stats.pages : stats.pages.slice(0, 15) as page (page.name)}
							{@const delta = change(page.views, page.previous)}
							<tr class="transition-colors hover:bg-orb-highlight/[0.04]">
								<td class="px-4 py-2.5">
									<a href={page.name} class="break-all">{page.name}</a>
									{#if page.title}
										<span class="block truncate text-xs text-orb-subtle">{page.title}</span>
									{/if}
									<div class="progress mt-1.5"><div class="progress-bar" style:width={barWidth(page.views, topPageViews)}></div></div>
								</td>
								<td class="px-4 py-2.5 text-right font-mono text-orb-muted">{fmt(page.visitors)}</td>
								<td class="px-4 py-2.5 text-right font-mono text-white">{fmt(page.views)}</td>
								<td class="px-4 py-2.5 text-right font-mono text-xs">
									{#if !page.previous}
										<span class="badge-success">new</span>
									{:else if delta !== null}
										<span class={Math.abs(delta) < 0.005 ? 'text-orb-subtle' : delta > 0 ? 'text-success' : 'text-danger'}>
											{delta > 0 ? '▲' : delta < 0 ? '▼' : '±'}{Math.abs(delta * 100).toFixed(0)}%
										</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			{#if stats.pages.length > 15}
				<button class="btn-ghost btn-sm mt-3" onclick={() => (allPages = !allPages)}>
					{allPages ? 'Show top 15' : `Show all ${stats.pages.length}`}
				</button>
			{/if}
		{:else}
			<div class="rounded border border-dashed border-border-faint bg-black/30 px-6 py-12 text-center">
				<h3 class="text-xl">No visits yet</h3>
				<p class="body-secondary mt-1">Pages show up here once someone visits the live site.</p>
			</div>
		{/if}
	</section>

	<div class="section-row">
		<section>
			<p class="section-label">Referrers</p>
			<BarList rows={stats.referrers} />
		</section>
		<section>
			<p class="section-label">Landing pages</p>
			<BarList rows={stats.landing} links />
		</section>
	</div>

	<div class="section-row">
		<section>
			<p class="section-label">Exit pages</p>
			<BarList rows={stats.exits} links />
		</section>
		<section>
			<p class="section-label">Where people go next</p>
			{#if stats.flows.length}
				<ul class="m-0 list-none space-y-2.5 p-0">
					{#each stats.flows as flow (flow.from + flow.to)}
						<li>
							<div class="mb-1 flex items-baseline gap-2 text-sm">
								<a href={flow.from} class="truncate">{flow.from}</a>
								<span class="shrink-0 text-orb-subtle">→</span>
								<a href={flow.to} class="min-w-0 flex-1 truncate">{flow.to}</a>
								<span class="shrink-0 font-mono text-xs text-orb-muted">{fmt(flow.count)}</span>
							</div>
							<div class="progress"><div class="progress-bar" style:width={barWidth(flow.count, topFlow)}></div></div>
						</li>
					{/each}
				</ul>
			{:else}
				{@render empty()}
			{/if}
		</section>
	</div>

	<div class="section-row">
		<section>
			<p class="section-label">Pages per visitor</p>
			{#if depthTotal}
				<div class="flex h-36 items-end gap-2 border-b border-border-faint">
					{#each stats.depth as d (d.name)}
						<div class="flex h-full flex-1 flex-col items-center justify-end gap-1" title="{fmt(d.visitors)} visitors">
							<span class="font-mono text-[10px] text-orb-muted">{percent(d.visitors / depthTotal)}</span>
							<div class="w-full bg-orb-highlight/70" style:height="{(d.visitors / topDepth) * 85}%"></div>
						</div>
					{/each}
				</div>
				<div class="mt-1 flex gap-2">
					{#each stats.depth as d (d.name)}
						<span class="flex-1 text-center font-mono text-xs text-orb-subtle">{d.name}</span>
					{/each}
				</div>
			{:else}
				{@render empty()}
			{/if}
		</section>
		<section>
			<p class="section-label">New vs returning</p>
			<Donut rows={returningRows} />
		</section>
	</div>

	{#if !hourly}
		<section>
			<p class="section-label">When people visit</p>
			<WeekHeatmap grid={stats.week} />
		</section>
	{/if}

	<section>
		<p class="section-label">Devices</p>
		<div class="grid gap-x-8 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
			<div>
				<p class="field-label mb-3">Browsers</p>
				<Donut rows={donut(stats.browsers)} />
			</div>
			<div>
				<p class="field-label mb-3">Systems</p>
				<Donut rows={donut(stats.systems)} />
			</div>
			<div>
				<p class="field-label mb-3">Screen sizes</p>
				<Donut rows={donut(stats.screens)} />
			</div>
		</div>
	</section>

	<div class="section-row">
		<section>
			<p class="section-label">Countries</p>
			<BarList rows={stats.countries} />
			<p class="mt-4 mb-0 text-xs text-orb-subtle">
				<a href="https://db-ip.com" target="_blank" rel="noopener">IP geolocation by DB-IP</a>
			</p>
		</section>
		<section>
			<p class="section-label">Languages</p>
			<BarList rows={stats.languages} />
		</section>
	</div>

	<section>
		<p class="section-label">All time</p>
		<dl class="m-0 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-6">
			<div>
				<dt class="field-label">Recording since</dt>
				<dd class="m-0 font-mono text-lg text-white">{stats.records.since ? dayLabel(stats.records.since) : '–'}</dd>
			</div>
			<div>
				<dt class="field-label">Days with visits</dt>
				<dd class="m-0 font-mono text-lg text-white">{fmt(stats.records.days)}</dd>
			</div>
			<div>
				<dt class="field-label">Pageviews</dt>
				<dd class="m-0 font-mono text-lg text-white">{fmt(stats.records.views)}</dd>
			</div>
			<div>
				<dt class="field-label">Visitors</dt>
				<dd class="m-0 font-mono text-lg text-white">{fmt(stats.records.visitors)}</dd>
			</div>
			<div>
				<dt class="field-label">Average day</dt>
				<dd class="m-0 font-mono text-lg text-white">
					{stats.records.days ? fmt(Math.round(stats.records.visitors / stats.records.days)) : '–'}
					<span class="block text-xs text-orb-subtle">visitors</span>
				</dd>
			</div>
			<div>
				<dt class="field-label">Busiest day</dt>
				<dd class="m-0 font-mono text-lg text-white">
					{#if stats.records.bestDay}
						{dayLabel(stats.records.bestDay.day)}
						<span class="block text-xs text-orb-subtle">{fmt(stats.records.bestDay.views)} views</span>
					{:else}
						–
					{/if}
				</dd>
			</div>
		</dl>
	</section>

	<section>
		<p class="section-label">Past year</p>
		<YearCalendar days={stats.year} />
	</section>
</Container>
