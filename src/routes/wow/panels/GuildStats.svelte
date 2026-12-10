<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { ROLE_COLOR, WOW_CLASSES } from '$lib/data/wow/classes';
	import { max_level } from '$lib/data/wow/editions';
	import type { WowEnrichedMember, WowGuildResponse } from '$lib/types/wow';
	import { foundedDate, wowClassName, wowSpecName } from '$lib/wow/format';
	import {
		filterGuildStats,
		groupGuildStatsMembers,
		guildAge,
		guildStatsMembers,
		ROLE_NAMES,
		type GuildStatsFacet,
		type GuildStatsFilters,
		type GuildStatsMember,
		type GuildStatsOption
	} from '$lib/wow/guildStats';

	let {
		members = [],
		guild = null,
		onSelectMember
	}: {
		members: WowEnrichedMember[];
		guild?: WowGuildResponse | null;
		onSelectMember?: (member: WowEnrichedMember) => void;
	} = $props();

	type CountedOption = GuildStatsOption & { count: number };
	const emptyFacets = () => ({ role: '', class: '', race: '', spec: '' });
	const pageSize = 40;
	const rankingLimit = 5;
	const compactClassNames: Record<string, string> = { '6': 'DK', '12': 'DH', unknown: '' };
	const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 });
	let filters: GuildStatsFilters = $state({
		activeOnly: true,
		maxLevelOnly: false,
		hideUnknownSpec: false,
		facets: emptyFacets()
	});
	let groupAlts = $state(true);
	let breakdown: 'class' | 'race' = $state('class');
	let page = $state(1);
	let now = $state(Date.now());
	const expandedGroups = new SvelteSet<WowEnrichedMember>();

	const roster = $derived(guildStatsMembers(members));
	const stats = $derived(filterGuildStats(roster, filters, groupAlts));
	const founded = $derived(guild?.created_timestamp);
	const groups = $derived(groupGuildStatsMembers(stats.matching, groupAlts));
	const rosterCount = $derived(groupGuildStatsMembers(roster, groupAlts).length);
	const activeCount = $derived(
		groups.filter(({ main, alts }) => main.active || alts.some((alt) => alt.active)).length
	);
	const maxLevelCount = $derived(groups.filter(({ main }) => main.level >= max_level).length);
	const pages = $derived(Math.max(1, Math.ceil(groups.length / pageSize)));
	const currentPage = $derived(Math.min(page, pages));
	const first = $derived((currentPage - 1) * pageSize);
	const visibleGroups = $derived(groups.slice(first, first + pageSize));
	const visibleMembers = $derived(
		visibleGroups.flatMap(({ main, alts }) => [
			{ entry: main, altCount: alts.length, isAlt: false },
			...(expandedGroups.has(main.member)
				? alts.map((entry) => ({ entry, altCount: 0, isAlt: true }))
				: [])
		])
	);

	const roles = $derived(
		ROLE_NAMES.map((role) => ({
			id: role,
			label: role,
			color: ROLE_COLOR[role] ?? 'var(--stats-muted)',
			count: stats.role.find((item) => item.id === role)?.count ?? 0
		}))
	);
	const roleTotal = $derived(roles.reduce((sum, item) => sum + item.count, 0));
	const specTotal = $derived(stats.spec.reduce((sum, item) => sum + item.count, 0));
	const topSpecs = $derived(stats.spec.slice(0, rankingLimit));
	const topClasses = $derived(stats.class.slice(0, rankingLimit));
	const classTotal = $derived(stats.class.reduce((sum, item) => sum + item.count, 0));
	const classSummary = $derived(
		stats.class.length
			? stats.class
					.map(({ label, count }) => `${label} ${percent.format(count / classTotal)} (${count})`)
					.join(', ')
			: 'No matching classes'
	);

	const classes = $derived([
		...stats.class,
		...Object.entries(WOW_CLASSES)
			.filter(([id]) => !stats.class.some((item) => item.id === id))
			.map(([id, info]) => ({
				id,
				label: info.name,
				color: info.color,
				classId: Number(id),
				count: 0
			}))
	]);
	const chartRows = $derived(breakdown === 'class' ? classes : stats.race);
	const chartMax = $derived(Math.max(1, ...chartRows.map((row) => row.count)));
	const selections = $derived(
		(['role', 'class', 'race', 'spec'] as const).flatMap((facet) => {
			const id = filters.facets[facet];
			const option = id && roster.find((entry) => entry.facets[facet].id === id)?.facets[facet];
			return option ? [{ facet, option }] : [];
		})
	);

	$effect(() => {
		if (!founded) return;
		const timer = setInterval(() => {
			now = Date.now();
		}, 1000);
		return () => clearInterval(timer);
	});

	function resetPage() {
		page = 1;
		expandedGroups.clear();
	}

	function toggleFacet(facet: GuildStatsFacet, id: string) {
		filters.facets[facet] = filters.facets[facet] === id ? '' : id;
		resetPage();
	}

	function clearChartFilters() {
		filters.facets = emptyFacets();
		resetPage();
	}

	function toggleUnknownSpec(event: Event & { currentTarget: HTMLInputElement }) {
		filters.hideUnknownSpec = event.currentTarget.checked;
		if (filters.hideUnknownSpec && filters.facets.spec === 'unknown') filters.facets.spec = '';
		resetPage();
	}

	function toggleGroup(member: WowEnrichedMember) {
		if (expandedGroups.has(member)) expandedGroups.delete(member);
		else expandedGroups.add(member);
	}

	function distribution(options: CountedOption[], total: number) {
		if (!total) return 'var(--stats-track)';
		let start = 0;
		const segments = options
			.filter((item) => item.count)
			.flatMap((item) => {
				const share = (item.count / total) * 100;
				const end = start + share;
				const gap = Math.min(share / 8, 0.45);
				const stops = [
					item.color + ' ' + start + '% ' + (end - gap) + '%',
					'var(--stats-track) ' + (end - gap) + '% ' + end + '%'
				];
				start = end;
				return stops;
			});
		return 'conic-gradient(' + segments.join(',') + ')';
	}
</script>

{#snippet classIcon(option: GuildStatsOption)}
	{#if option.classId && WOW_CLASSES[option.classId]}
		<img class="class-icon" src="/images/wow/icon_class_{option.classId}.jpg" alt="" />
	{/if}
{/snippet}

{#snippet donut(options: CountedOption[], total: number, label = 'Characters', value = total)}
	<div class="donut" style:--distribution={distribution(options, total)} aria-hidden="true">
		<div class="donut-center"><strong>{value}</strong><span>{label}</span></div>
	</div>
{/snippet}

{#snippet ranking(facet: 'class' | 'spec', options: CountedOption[], total: number)}
	{#if options.length}
		<div class="legend">
			{#each options as option (option.id)}
				<button
					type="button"
					class="btn-ghost legend-row ranking-row"
					aria-pressed={filters.facets[facet] === option.id}
					onclick={() => toggleFacet(facet, option.id)}
				>
					<span class="dot" style:background={option.color}></span>
					<span>
						{option.label}{#if facet === 'spec' && option.classId}
							<span class="muted">· {wowClassName(option.classId)}</span>
						{/if}
					</span>
					<span class="muted">{percent.format(option.count / total)}</span>
					<strong>{option.count}</strong>
				</button>
			{/each}
		</div>
	{:else}
		<p class="muted text-sm">No matches.</p>
	{/if}
{/snippet}

{#snippet memberCard(entry: GuildStatsMember)}
	{@const { member, facets, name, realm, level } = entry}
	{@const showClass = filters.facets.class !== facets.class.id}
	{@const shortSpec =
		facets.spec.id === 'unknown' ? 'Unknown' : wowSpecName(facets.spec.label, true)}
	{@const shortClass = compactClassNames[facets.class.id] ?? facets.class.label}
	{@const specLabel = [facets.spec.label, showClass && facets.class.label]
		.filter(Boolean)
		.join(' ')}
	{@const shortLabel = [shortSpec, showClass && shortClass].filter(Boolean).join(' ')}
	<button
		type="button"
		class="btn-ghost member"
		title={[name, specLabel, realm].filter(Boolean).join(' · ')}
		onclick={() => onSelectMember?.(member)}
	>
		<strong class="member-name" style:color={`color-mix(in srgb, ${facets.class.color} 75%, white)`}
			>{name}</strong
		>
		<span class="member-details">
			<span class="member-level">{level || '—'}</span>
			<span class="member-label">
				<span aria-hidden="true" class="full-label">{specLabel}</span>
				<span aria-hidden="true" class="short-label">{shortLabel}</span>
				<span class="sr-only">{specLabel}</span>
			</span>
		</span>
	</button>
{/snippet}

<div class="guild-stats">
	<header class="orb-card overview">
		<div>
			<h2>Guild stats</h2>
			<p class="muted text-sm">
				{guild?.name ?? 'Orb'} · World of Warcraft
			</p>
			{#if founded}
				<p class="muted text-sm">
					Founded <time datetime={new Date(founded).toISOString()} title={foundedDate(founded)}
						>{guildAge(founded, now)} ago</time
					>
				</p>
			{/if}
		</div>
		<dl class="metrics">
			<div>
				<dt>{groupAlts ? 'Matching groups' : 'Matching characters'}</dt>
				<dd>{groups.length}<small> / {rosterCount}</small></dd>
			</div>
			<div>
				<dt>Active</dt>
				<dd>{activeCount}</dd>
			</div>
			<div>
				<dt>Max level</dt>
				<dd>{maxLevelCount}</dd>
			</div>
		</dl>
	</header>

	<div class="dashboard">
		<section class="orb-card chart-card" aria-labelledby="guild-stats-roles">
			<h3 id="guild-stats-roles">Role distribution</h3>
			<div class="chart-layout">
				{@render donut(roles, roleTotal, groupAlts ? 'Groups' : 'Characters')}
				<div class="legend">
					{#each roles as role (role.id)}
						<button
							type="button"
							class="btn-ghost legend-row"
							aria-pressed={filters.facets.role === role.id}
							disabled={!role.count && filters.facets.role !== role.id}
							onclick={() => toggleFacet('role', role.id)}
						>
							<span class="dot" style:background={role.color}></span>
							<span>{role.label}</span>
							<strong>{role.count}</strong>
						</button>
					{/each}
				</div>
			</div>
			<a class="roster-link text-sm" href="#guild-stats-roster"
				>View roster <span aria-hidden="true">↓</span></a
			>
		</section>

		<section class="orb-card chart-card diversity-card" aria-labelledby="guild-stats-classes">
			<div class="class-chart">
				<h3 id="guild-stats-classes">Class diversity</h3>
				<div class="class-ring" role="img" aria-label={classSummary} title={classSummary}>
					{@render donut(stats.class, classTotal, 'Classes', stats.class.length)}
				</div>
			</div>
			<div class="ranking">
				<h3>Top classes</h3>
				{@render ranking('class', topClasses, classTotal)}
			</div>
			<div class="ranking">
				<h3>Top specs</h3>
				{@render ranking('spec', topSpecs, specTotal)}
			</div>
		</section>

		<section class="orb-card chart-card" aria-labelledby="guild-stats-breakdown">
			<h3 id="guild-stats-breakdown">Roster breakdown</h3>
			<div class="chart-switch" role="group" aria-label="Breakdown view">
				<button
					type="button"
					class="btn-ghost"
					aria-pressed={breakdown === 'class'}
					onclick={() => {
						breakdown = 'class';
					}}>Classes</button
				>
				<button
					type="button"
					class="btn-ghost"
					aria-pressed={breakdown === 'race'}
					onclick={() => {
						breakdown = 'race';
					}}>Races</button
				>
			</div>
			{#if chartRows.length}
				<div class="bars">
					{#each chartRows as row (row.id)}
						<button
							type="button"
							class="btn-ghost bar-row"
							aria-pressed={filters.facets[breakdown] === row.id}
							disabled={!row.count && filters.facets[breakdown] !== row.id}
							onclick={() => toggleFacet(breakdown, row.id)}
						>
							<span class="bar-label">{@render classIcon(row)} {row.label}</span>
							<span class="bar-track" aria-hidden="true"
								><span
									class="bar-fill"
									style:--length={row.count / chartMax}
									style:--tone={row.color}
								></span></span
							>
							<strong>{row.count}</strong>
						</button>
					{/each}
				</div>
			{:else}
				<p class="muted text-sm">No characters for this breakdown.</p>
			{/if}
		</section>

		<section
			class="orb-card roster"
			id="guild-stats-roster"
			aria-labelledby="guild-stats-roster-title"
		>
			<header class="roster-header">
				<h3 id="guild-stats-roster-title">Characters</h3>
				<div class="toggles" role="group" aria-label="Roster options">
					<label class="check"
						><input
							type="checkbox"
							class="check-input"
							bind:checked={filters.activeOnly}
							onchange={resetPage}
						/> Active</label
					>
					<label class="check"
						><input
							type="checkbox"
							class="check-input"
							bind:checked={filters.maxLevelOnly}
							onchange={resetPage}
						/> Max Level</label
					>
					<label class="check"
						><input
							type="checkbox"
							class="check-input"
							bind:checked={groupAlts}
							onchange={resetPage}
						/> Group Alts</label
					>
					<label class="check"
						><input
							type="checkbox"
							class="check-input"
							checked={filters.hideUnknownSpec}
							onchange={toggleUnknownSpec}
						/> Hide Unknown</label
					>
				</div>
				<p class="muted roster-count" aria-live="polite">
					{#if visibleGroups.length}
						{first + 1}–{first + visibleGroups.length} of
						<strong>{groups.length} {groupAlts ? 'groups' : 'characters'}</strong>
					{:else}
						0 matches
					{/if}
				</p>
			</header>
			{#if selections.length}
				<div class="selection-row">
					{#each selections as { facet, option } (facet)}
						<button
							type="button"
							class="btn-ghost"
							aria-label="Remove {option.label} filter"
							onclick={() => toggleFacet(facet, option.id)}
						>
							{option.label} <span aria-hidden="true">×</span>
						</button>
					{/each}
					<button type="button" class="btn-link" onclick={clearChartFilters}
						>Clear chart filters</button
					>
				</div>
			{/if}
			{#if visibleGroups.length}
				<ul class="member-grid">
					{#each visibleMembers as { entry, altCount, isAlt } (entry.member)}
						{@const expanded = expandedGroups.has(entry.member)}
						<li class:alt={isAlt} class:has-alts={altCount > 0}>
							{@render memberCard(entry)}
							{#if altCount}
								<button
									type="button"
									class="btn-ghost alt-toggle"
									aria-expanded={expanded}
									aria-label={`${expanded ? 'Collapse' : 'Expand'} ${altCount} alts for ${entry.name}`}
									onclick={() => toggleGroup(entry.member)}
								>
									<span>{expanded ? '−' : '+'}{altCount}</span>
								</button>
							{/if}
						</li>
					{/each}
				</ul>
				{#if pages > 1}
					<nav class="roster-page" aria-label="Character pages">
						<button
							type="button"
							class="btn-ghost"
							disabled={currentPage === 1}
							onclick={() => {
								page = currentPage - 1;
							}}>Previous</button
						>
						<span>Page {currentPage} of {pages}</span>
						<button
							type="button"
							class="btn-ghost"
							disabled={currentPage === pages}
							onclick={() => {
								page = currentPage + 1;
							}}>Next</button
						>
					</nav>
				{/if}
			{:else}
				<p class="empty-roster muted">
					{roster.length ? 'No characters match these filters.' : 'The guild roster is empty.'}
				</p>
			{/if}
		</section>
	</div>
</div>

<style>
	.guild-stats {
		--stats-muted: var(--color-orb-muted);
		--stats-surface: color-mix(in srgb, var(--orb-bg-mid) 45%, var(--orb-bg-base));
		--stats-track: color-mix(in srgb, var(--orb-highlight) 16%, var(--stats-surface));
		container-type: inline-size;
		display: grid;
		gap: 1rem;
		padding-block-start: 0.75rem;
	}

	h2,
	h3,
	p,
	dl,
	dd,
	ul {
		margin: 0;
	}
	h2 {
		padding: 0;
		background: none;
		font-size: clamp(1.8rem, 4cqi, 2.5rem);
		letter-spacing: normal;
	}
	h3 {
		font-size: 1.125rem;
		letter-spacing: normal;
	}
	.muted,
	.metrics dt,
	.metrics small {
		color: var(--stats-muted);
	}

	.overview,
	.chart-card,
	.roster {
		min-width: 0;
		margin: 0;
		border: 0;
		background-color: var(--stats-surface);
		box-shadow: none;
	}
	.overview {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.75rem 1.5rem;
	}
	.metrics {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
	}
	.metrics > div {
		border-inline-start: 1px solid var(--orb-border-faint);
		padding-inline-start: 0.75rem;
	}
	.metrics dt,
	.metrics small {
		font-size: 0.75rem;
	}
	.metrics dd {
		font-size: 1.5rem;
		font-weight: 700;
		line-height: 1.3;
		color: white;
		font-variant-numeric: tabular-nums;
	}

	.dashboard {
		display: grid;
		gap: 1rem;
		min-width: 0;
		align-content: start;
	}
	.chart-card {
		display: grid;
		align-content: start;
		gap: 0.75rem;
		padding: 1rem;
	}
	.chart-card > *,
	.roster > * {
		margin: 0;
	}
	.chart-layout {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1rem;
	}
	.donut {
		flex: 0 0 7.25rem;
		margin-inline: auto;
		aspect-ratio: 1;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: var(--distribution);
		animation: donut-in 450ms ease both;
	}
	.donut-center {
		width: 77%;
		aspect-ratio: 1;
		display: grid;
		align-content: center;
		text-align: center;
		border-radius: 50%;
		background: var(--stats-surface);
	}
	.donut-center strong {
		font-size: 1.5rem;
		line-height: 1.1;
		font-variant-numeric: tabular-nums;
		color: white;
	}
	.donut-center span {
		color: var(--stats-muted);
		font-size: 0.75rem;
	}
	.legend {
		display: grid;
		flex: 1 1 9.5rem;
		align-content: start;
	}
	.diversity-card {
		grid-template-columns: auto minmax(0, 0.9fr) minmax(0, 1.1fr);
		align-items: start;
		gap: 1rem;
	}
	.class-chart,
	.ranking {
		display: grid;
		gap: 0.5rem;
		min-width: 0;
	}
	.class-ring {
		display: grid;
		width: min(100%, 8.25rem);
		margin-inline: auto;
	}
	.class-ring .donut {
		width: 100%;
	}
	.ranking-row.legend-row {
		min-height: 1.6rem;
		padding-block: 0.15rem;
		gap: 0.35rem;
		overflow-wrap: anywhere;
	}
	.legend-row,
	.bar-row {
		display: grid;
		align-items: center;
		gap: 0.5rem;
		min-height: 1.875rem;
		padding: 0.25rem 0.4rem;
		color: white;
		font-variant-numeric: tabular-nums;
		text-align: left;
		border-radius: var(--orb-radius-sm);
		border-color: transparent;
		background: transparent;
	}
	.legend-row:hover:not(:disabled),
	.bar-row:hover:not(:disabled) {
		background: color-mix(in srgb, var(--orb-highlight) 9%, var(--stats-surface));
	}
	.legend-row {
		grid-template-columns: auto minmax(0, 1fr) auto;
	}
	.ranking-row {
		grid-template-columns: auto minmax(0, 1fr) auto auto;
	}
	.ranking-row strong,
	.bar-row strong {
		text-align: right;
	}
	.dot {
		width: 0.55rem;
		height: 0.55rem;
		flex: 0 0 0.55rem;
		border-radius: 50%;
	}
	button[aria-pressed='true'] {
		background: color-mix(in srgb, var(--orb-highlight) 13%, var(--stats-surface));
		color: white;
	}

	.toggles,
	.selection-row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 0.9rem;
	}
	.toggles {
		grid-area: filters;
		column-gap: 0.25rem;
	}
	.toggles label {
		gap: 0.2rem;
		font-size: 0.75rem;
		white-space: nowrap;
	}
	.selection-row button {
		padding: 0.25rem 0.5rem;
		gap: 0.4rem;
	}
	.selection-row {
		padding: 0 1rem 0.65rem;
	}
	.chart-switch {
		display: flex;
		gap: 0.3rem;
		border-bottom: 1px solid var(--orb-border-faint);
		padding-bottom: 0.4rem;
	}
	.chart-switch button {
		flex: 1;
		justify-content: center;
		padding: 0.4rem 0.5rem;
		border-color: transparent;
	}
	.bars {
		display: grid;
		gap: 0.125rem;
	}
	.bar-row {
		grid-template-columns: minmax(0, 1.4fr) minmax(1rem, 1fr) 2rem;
	}
	.bar-row:disabled {
		color: var(--stats-muted);
		opacity: 0.85;
	}
	.bar-label {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}
	.class-icon {
		width: 1rem;
		height: 1rem;
		border-radius: var(--orb-radius-sm);
		flex: 0 0 auto;
	}
	.bar-track {
		height: 0.375rem;
		overflow: hidden;
		border-radius: var(--orb-radius-sm);
		background: var(--stats-track);
	}
	.bar-fill {
		display: block;
		height: 100%;
		transform-origin: left center;
		transform: scaleX(var(--length));
		background: var(--tone);
		transition: transform 360ms ease;
		animation: bar-in 420ms ease both;
	}

	.roster {
		container: roster / inline-size;
		scroll-margin-top: 1rem;
		padding: 0;
	}
	.roster-header,
	.roster-page {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0.5rem;
		padding: 0.75rem 1rem;
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
	}
	.roster-header {
		display: grid;
		grid-template-columns: 1fr auto;
		grid-template-areas: 'title count' 'filters filters';
		gap: 0.65rem 1rem;
		padding-block: 1rem;
	}
	.roster-header h3 {
		grid-area: title;
	}
	.roster-count {
		grid-area: count;
		text-align: right;
	}
	@container roster (min-width: 38rem) {
		.roster-header {
			grid-template-columns: auto 1fr auto;
			grid-template-areas: 'title filters count';
		}
		.toggles {
			justify-content: center;
			column-gap: 0.8rem;
		}
	}
	.member-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 8.5rem), 1fr));
		gap: 0.4rem;
		list-style: none;
		padding: 0 0.75rem 0.75rem;
	}
	.roster-page {
		border-top: 1px solid var(--orb-border-faint);
	}
	.member-grid li {
		position: relative;
		min-width: 0;
		border-radius: var(--orb-radius);
		background: color-mix(in srgb, var(--orb-highlight) 5%, var(--orb-bg-base));
	}
	.member-grid li.alt {
		background: color-mix(in srgb, var(--orb-highlight) 10%, var(--orb-bg-base));
	}
	.member {
		min-width: 0;
		width: 100%;
		height: 100%;
		display: grid;
		align-content: start;
		justify-content: stretch;
		gap: 0.1rem;
		padding: 0.4rem 0.55rem;
		border: 0;
		border-radius: inherit;
		background: transparent;
		text-align: left;
		color: white;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}
	.member:hover {
		background: color-mix(in srgb, var(--orb-highlight) 13%, var(--orb-bg-base));
	}
	.member:focus-visible {
		outline-offset: -2px;
	}
	.member-name {
		font-size: 0.875rem;
	}
	.member-details {
		display: flex;
		gap: 0.35rem;
	}
	.member-level {
		flex: none;
		color: var(--orb-highlight);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.member-label {
		container-type: inline-size;
		flex: 1;
		min-width: 0;
	}
	.full-label,
	.short-label {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.short-label {
		display: none;
	}
	@container (max-width: 8rem) {
		.full-label {
			display: none;
		}
		.short-label {
			display: block;
		}
	}
	.has-alts .member-name {
		padding-inline-end: 1.75rem;
	}
	.alt-toggle {
		position: absolute;
		top: 0.15rem;
		inset-inline-end: 0.15rem;
		min-width: 1.5rem;
		min-height: 1.5rem;
		display: grid;
		place-content: center;
		padding: 0;
		background: transparent;
		border-color: transparent;
	}
	.alt-toggle span {
		padding: 0.1rem 0.15rem;
		border-radius: var(--orb-radius-sm);
		background: var(--stats-track);
		line-height: 1;
	}
	.empty-roster {
		padding: 1.5rem 1rem;
		text-align: center;
		font-size: 0.875rem;
	}
	.roster-page button {
		padding: 0.4rem 0.65rem;
	}

	@container (min-width: 49rem) {
		.dashboard {
			grid-template-columns: minmax(18rem, 0.85fr) minmax(0, 1.5fr);
		}
		.roster-link {
			display: none;
		}
	}
	@container (max-width: 34rem) {
		.diversity-card {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.class-chart {
			grid-column: 1 / -1;
		}
	}
	@keyframes donut-in {
		from {
			opacity: 0;
			transform: scale(0.9);
		}
	}
	@keyframes bar-in {
		from {
			scale: 0 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.donut,
		.bar-fill {
			animation: none;
			transition: none;
		}
	}
</style>
