<PageMeta
	title="Analytics"
	description="Page views, visitors, referrers and browsers recorded by the site."
	noindex
/>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import { invalidateAll, replaceState } from '$app/navigation';
	import { page } from '$app/state';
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

	const PANELS = [
		{ id: 'traffic', label: 'Traffic' },
		{ id: 'live', label: 'Live' },
		{ id: 'pages', label: 'Pages' },
		{ id: 'sources', label: 'Sources' },
		{ id: 'journeys', label: 'Journeys' },
		{ id: 'audience', label: 'Audience' },
		{ id: 'devices', label: 'Devices' },
		{ id: 'calendar', label: 'Calendar' }
	];
	const RANGE_LABELS: Record<string, string> = {
		'1': 'Today',
		'7': '7 days',
		'30': '30 days',
		'90': '90 days',
		'365': '1 year',
		all: 'All'
	};

	const stats = $derived(data.stats);
	const current = $derived(stats.current);
	const previous = $derived(stats.previous);
	const topPageViews = $derived(Math.max(1, ...stats.pages.map((p) => p.views)));
	const topFlow = $derived(Math.max(1, ...stats.flows.map((f) => f.count)));
	const topDepth = $derived(Math.max(1, ...stats.depth.map((d) => d.visitors)));
	const depthTotal = $derived(stats.depth.reduce((n, d) => n + d.visitors, 0));

	let panel = $state(
		PANELS.some((p) => p.id === page.url.searchParams.get('tab'))
			? (page.url.searchParams.get('tab') as string)
			: 'traffic'
	);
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

	function href(range: string, tab: string) {
		const params = new URLSearchParams({ days: range });
		if (tab !== 'traffic') params.set('tab', tab);
		if (data.demo) params.set('demo', '');
		return `?${params}`;
	}

	function showPanel(id: string) {
		panel = id;
		replaceState(href(data.range, id), page.state);
	}

	async function refresh() {
		refreshing = true;
		await invalidateAll();
		now = Date.now();
		refreshing = false;
	}

	const compared = (now: number | null, before: number | null) => (stats.all ? null : change(now, before));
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

{#snippet heading(text: string)}
	<p class="field-label mb-3">{text}</p>
{/snippet}

<Container>
	<h1>
		Analytics
		<p>Visits recorded by this site. Times are in UTC.</p>
	</h1>

	<div class="mb-2 flex items-end gap-3 border-b border-border-faint">
		<nav class="tabs min-w-0 flex-1 border-b-0" aria-label="Date range">
			{#each data.ranges as range (range)}
				<a
					href={href(range, panel)}
					class="tab no-underline"
					class:active={range === data.range}
					aria-current={range === data.range ? 'page' : undefined}>{RANGE_LABELS[range]}</a
				>
			{/each}
		</nav>
		<button class="btn-ghost btn-sm mb-1.5 shrink-0" onclick={refresh} disabled={refreshing}>
			{refreshing ? 'Refreshing…' : 'Refresh'}
		</button>
	</div>
	<p class="mb-5 text-xs text-orb-subtle">
		{#if stats.all}
			Everything since recording started{stats.records.since ? ` on ${dayLabel(stats.records.since)}` : ''}.
		{:else if stats.unit === 'hour'}
			Changes compare with yesterday up to this time.
		{:else}
			Changes compare with the {stats.days} days before.
		{/if}
	</p>

	<div class="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
		<StatTile
			label="Pageviews"
			value={fmt(current.views)}
			change={compared(current.views, previous.views)}
			series={stats.timeline.map((b) => b.views)}
		/>
		<StatTile
			label="Visitors"
			value={fmt(current.visitors)}
			change={compared(current.visitors, previous.visitors)}
			series={stats.timeline.map((b) => b.visitors)}
		/>
		<StatTile
			label="Pages / visitor"
			value={current.pagesPerVisitor?.toFixed(1) ?? '–'}
			change={compared(current.pagesPerVisitor, previous.pagesPerVisitor)}
			series={stats.timeline.map((b) => b.pagesPerVisitor)}
		/>
		<StatTile
			label="Bounce rate"
			value={percent(current.bounceRate)}
			change={compared(current.bounceRate, previous.bounceRate)}
			lowerIsBetter
			series={stats.timeline.map((b) => b.bounceRate)}
		/>
		<StatTile
			label="Returning"
			value={percent(current.returningRate)}
			change={compared(current.returningRate, previous.returningRate)}
			series={stats.timeline.map((b) => b.returningRate)}
		/>
		<StatTile label="Online now" value={fmt(live.active)} series={live.minutes} live />
	</div>

	<section>
		<div class="tabs mb-6" role="tablist" aria-label="Sections">
			{#each PANELS as p (p.id)}
				<button
					class="tab"
					role="tab"
					id="tab-{p.id}"
					aria-selected={panel === p.id}
					aria-controls="panel-{p.id}"
					onclick={() => showPanel(p.id)}
				>
					{p.label}
					{#if p.id === 'live' && live.active}
						<span class="ml-1 text-success">{live.active}</span>
					{/if}
				</button>
			{/each}
		</div>

		<div id="panel-{panel}" role="tabpanel" aria-labelledby="tab-{panel}">
			{#if panel === 'traffic'}
				<TimelineChart buckets={stats.timeline} unit={stats.unit} compare={!stats.all} />
				<dl class="m-0 mt-8 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-border-faint pt-5 sm:grid-cols-3 xl:grid-cols-6">
					<div>
						<dt class="field-label">Recording since</dt>
						<dd class="m-0 font-mono text-white">{stats.records.since ? dayLabel(stats.records.since) : '–'}</dd>
					</div>
					<div>
						<dt class="field-label">Days with visits</dt>
						<dd class="m-0 font-mono text-white">{fmt(stats.records.days)}</dd>
					</div>
					<div>
						<dt class="field-label">All-time views</dt>
						<dd class="m-0 font-mono text-white">{fmt(stats.records.views)}</dd>
					</div>
					<div>
						<dt class="field-label">All-time visitors</dt>
						<dd class="m-0 font-mono text-white">{fmt(stats.records.visitors)}</dd>
					</div>
					<div>
						<dt class="field-label">Average day</dt>
						<dd class="m-0 font-mono text-white">
							{stats.records.days ? fmt(Math.round(stats.records.visitors / stats.records.days)) : '–'}
							<span class="text-xs text-orb-subtle">visitors</span>
						</dd>
					</div>
					<div>
						<dt class="field-label">Busiest day</dt>
						<dd class="m-0 font-mono text-white">
							{#if stats.records.bestDay}
								{dayLabel(stats.records.bestDay.day)}
								<span class="text-xs text-orb-subtle">{fmt(stats.records.bestDay.views)} views</span>
							{:else}
								–
							{/if}
						</dd>
					</div>
				</dl>
			{:else if panel === 'live'}
				<LiveFeed {live} {now} />
			{:else if panel === 'pages'}
				<div class="grid gap-8 xl:grid-cols-[2fr_1fr]">
					<div>
						{#if stats.pages.length}
							<div class="overflow-x-auto rounded border border-border-default">
								<table class="w-full min-w-[32rem] text-sm">
									<thead>
										<tr class="border-b border-border-faint bg-black/50">
											{#each ['Page', 'Visitors', 'Views', 'Change'] as col, i (col)}
												<th class="px-4 py-2.5 font-mono text-xs uppercase tracking-widest text-orb-muted {i ? 'text-right' : 'text-left'}">{col}</th>
											{/each}
										</tr>
									</thead>
									<tbody class="divide-y divide-border-faint">
										{#each allPages ? stats.pages : stats.pages.slice(0, 10) as row (row.name)}
											{@const delta = stats.all ? null : change(row.views, row.previous)}
											<tr class="transition-colors hover:bg-orb-highlight/[0.04]">
												<td class="px-4 py-2">
													<a href={row.name} class="break-all">{row.name}</a>
													{#if row.title}
														<span class="ml-2 text-xs text-orb-subtle">{row.title}</span>
													{/if}
													<div class="progress mt-1"><div class="progress-bar" style:width={barWidth(row.views, topPageViews)}></div></div>
												</td>
												<td class="px-4 py-2 text-right font-mono text-orb-muted">{fmt(row.visitors)}</td>
												<td class="px-4 py-2 text-right font-mono text-white">{fmt(row.views)}</td>
												<td class="px-4 py-2 text-right font-mono text-xs">
													{#if stats.all}
														<span class="text-orb-subtle">–</span>
													{:else if !row.previous}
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
							{#if stats.pages.length > 10}
								<button class="btn-ghost btn-sm mt-3" onclick={() => (allPages = !allPages)}>
									{allPages ? 'Show top 10' : `Show all ${stats.pages.length}`}
								</button>
							{/if}
						{:else}
							<div class="rounded border border-dashed border-border-faint bg-black/30 px-6 py-12 text-center">
								<h3 class="text-xl">No visits yet</h3>
								<p class="body-secondary mt-1">Pages show up here once someone visits the live site.</p>
							</div>
						{/if}
					</div>
					<div>
						{@render heading('Site sections')}
						<Donut rows={stats.sections.map((s) => ({ name: s.name, value: s.views }))} unit="views" />
					</div>
				</div>
			{:else if panel === 'sources'}
				<div class="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
					<div>
						{@render heading('Traffic sources')}
						<Donut rows={donut(stats.sources)} />
					</div>
					<div>
						{@render heading('Referrers')}
						<BarList rows={stats.referrers} />
					</div>
					<div>
						{@render heading('Landing pages')}
						<BarList rows={stats.landing} links />
					</div>
				</div>
			{:else if panel === 'journeys'}
				<div class="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
					<div>
						{@render heading('Where people go next')}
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
					</div>
					<div>
						{@render heading('Exit pages')}
						<BarList rows={stats.exits} links />
					</div>
					<div>
						{@render heading('Pages per visitor')}
						{#if depthTotal}
							<div class="flex h-40 items-end gap-2 border-b border-border-faint">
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
					</div>
				</div>
			{:else if panel === 'audience'}
				<div class="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
					<div>
						{@render heading('Countries')}
						<BarList rows={stats.countries} />
						<p class="mt-4 mb-0 text-xs text-orb-subtle">
							<a href="https://db-ip.com" target="_blank" rel="noopener">IP geolocation by DB-IP</a>
						</p>
					</div>
					<div>
						{@render heading('Languages')}
						<BarList rows={stats.languages} />
					</div>
					<div>
						{@render heading('New vs returning')}
						<Donut rows={returningRows} />
					</div>
				</div>
			{:else if panel === 'devices'}
				<div class="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
					<div>
						{@render heading('Browsers')}
						<Donut rows={donut(stats.browsers)} />
					</div>
					<div>
						{@render heading('Systems')}
						<Donut rows={donut(stats.systems)} />
					</div>
					<div>
						{@render heading('Screen sizes')}
						<Donut rows={donut(stats.screens)} />
					</div>
				</div>
			{:else if panel === 'calendar'}
				{#if stats.unit !== 'hour'}
					{@render heading('When people visit')}
					<WeekHeatmap grid={stats.week} />
				{/if}
				<div class={stats.unit !== 'hour' ? 'mt-8' : ''}>
					{@render heading('Past year')}
					<YearCalendar days={stats.year} />
				</div>
			{/if}
		</div>
	</section>
</Container>
