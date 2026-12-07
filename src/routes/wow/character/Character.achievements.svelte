<script lang="ts">
	import { slide } from 'svelte/transition';
	import type {
		WowAchievementCategory,
		WowAchievementEntry,
		WowAchievementSummary
	} from '$lib/types/wow';

	type Achievement = Omit<WowAchievementEntry, 'progress'> & {
		progress?: WowAchievementEntry['progress'];
	};
	type Filter = 'all' | 'earned' | 'todo' | 'rewards';

	let {
		achievements,
		realm,
		name
	}: { achievements: WowAchievementSummary | null; realm: string; name: string } = $props();

	const FILTERS: { id: Filter; label: string }[] = [
		{ id: 'all', label: 'All' },
		{ id: 'earned', label: 'Earned' },
		{ id: 'todo', label: 'To do' },
		{ id: 'rewards', label: 'Rewards' }
	];

	let selected = $state<WowAchievementCategory | null>(null);
	let openIds = $state<number[]>([]);
	let lists = $state<Record<number, WowAchievementEntry[]>>({});
	let listLoading = $state(false);
	let listError = $state('');
	let filter = $state<Filter>('all');
	let query = $state('');
	let results = $state<WowAchievementEntry[]>([]);
	let searchLoading = $state(false);
	let searchError = $state('');
	let expanded = $state<number[]>([]);

	const MIN_QUERY = 3;
	// Matches the server's cap on search results.
	const SEARCH_LIMIT = 40;
	const searching = $derived(query.trim().length >= MIN_QUERY);

	// Searches every achievement by name, waiting for a pause in typing before asking the server.
	$effect(() => {
		const q = query.trim();
		if (q.length < MIN_QUERY) {
			results = [];
			searchError = '';
			return;
		}
		const ctrl = new AbortController();
		const timer = setTimeout(async () => {
			searchLoading = true;
			searchError = '';
			try {
				const res = await fetch(
					`/api/wow/character/achievements?realm=${encodeURIComponent(realm)}&name=${encodeURIComponent(name)}&q=${encodeURIComponent(q)}`,
					{ signal: ctrl.signal }
				);
				const data = await res.json();
				if (!res.ok || data?.error) throw new Error(data?.message || 'Search failed');
				results = (data as WowAchievementEntry[]).toSorted(
					(x, y) => Number(!!y.completedAt) - Number(!!x.completedAt)
				);
			} catch (err: unknown) {
				if (err instanceof Error && err.name === 'AbortError') return;
				searchError = err instanceof Error ? err.message : 'Unknown error';
			} finally {
				if (!ctrl.signal.aborted) searchLoading = false;
			}
		}, 350);
		return () => {
			clearTimeout(timer);
			ctrl.abort();
		};
	});
	let content = $state<HTMLDivElement>();

	const percent = (earned: number, total: number) =>
		total ? Math.min(100, (earned / total) * 100) : 0;
	const count = (c: WowAchievementCategory) =>
		c.total
			? `${c.earned.toLocaleString()} / ${c.total.toLocaleString()}`
			: c.earned.toLocaleString();

	/** Wowhead ticks off the criteria listed in cri, as the game does for a part-done achievement. */
	const wowheadData = (a: Achievement) =>
		a.criteriaDone?.length
			? `achievement=${a.id}&cri=${a.criteriaDone.join(':')}`
			: `achievement=${a.id}`;

	const formatDate = (ts: number) =>
		new Date(ts).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

	const parentOf = $derived(
		selected
			? (achievements?.categories.find((c) =>
					c.children.some((child) => child.id === selected!.id)
				) ?? null)
			: null
	);

	/** Groups achievements that follow on from each other (350, 400, 450 decor) into one series. */
	const series = $derived.by(() => {
		const list = selected ? (lists[selected.id] ?? []) : [];
		const byId = new Map(list.map((a) => [a.id, a]));
		const used = new Set<number>();
		const groups: WowAchievementEntry[][] = [];
		for (const a of list) {
			if (used.has(a.id) || (a.previous && byId.has(a.previous))) continue;
			const steps = [a];
			used.add(a.id);
			for (let n = a.next; n && byId.has(n) && !used.has(n); n = byId.get(n)!.next) {
				steps.push(byId.get(n)!);
				used.add(n);
			}
			groups.push(steps);
		}
		for (const a of list) if (!used.has(a.id)) groups.push([a]);
		return groups;
	});

	/** The step a series shows as its row, as the game does: the latest earned, or the next to do. */
	function shownStep(steps: WowAchievementEntry[]) {
		const lastEarned = steps.findLast((s) => s.completedAt);
		const nextUp = steps.find((s) => !s.completedAt);
		if (filter === 'rewards') {
			const rewarded = steps.filter((s) => s.reward);
			return rewarded.find((s) => !s.completedAt) ?? rewarded.at(-1);
		}
		if (filter === 'todo') return nextUp;
		if (filter === 'earned') return lastEarned;
		return lastEarned ?? nextUp;
	}

	const visible = $derived.by(() => {
		const matches = series
			.map((steps) => ({ a: shownStep(steps), steps }))
			.filter((row): row is { a: WowAchievementEntry; steps: WowAchievementEntry[] } => !!row.a);
		// Closest to done first, so the to-do list reads as what to go after next.
		return filter === 'todo'
			? matches.toSorted(
					(x, y) =>
						percent(y.a.progress?.amount ?? 0, y.a.progress?.goal ?? 1) -
						percent(x.a.progress?.amount ?? 0, x.a.progress?.goal ?? 1)
				)
			: // Earned first, as the game lists them, each group keeping the game's order.
				matches.toSorted((x, y) => Number(!!y.a.completedAt) - Number(!!x.a.completedAt));
	});

	async function select(category: WowAchievementCategory | null) {
		const previous = selected?.id;
		selected = category;
		query = '';
		listError = '';
		listLoading = false;
		content?.scrollTo({ top: 0 });
		if (!category) return;
		if (category.children.length) {
			// A second click on an open parent folds it away again.
			const reselect = openIds.includes(category.id) && previous === category.id;
			openIds = reselect
				? openIds.filter((o) => o !== category.id)
				: [...new Set([...openIds, category.id])];
		}
		if (lists[category.id]) return;

		listLoading = true;
		try {
			const res = await fetch(
				`/api/wow/character/achievements?realm=${encodeURIComponent(realm)}&name=${encodeURIComponent(name)}&category=${category.id}`
			);
			const data = await res.json();
			if (!res.ok || data?.error) throw new Error(data?.message || 'Failed to load achievements');
			lists[category.id] = data;
		} catch (err: unknown) {
			if (selected?.id === category.id)
				listError = err instanceof Error ? err.message : 'Unknown error';
		} finally {
			if (selected?.id === category.id) listLoading = false;
		}
	}
</script>

{#snippet meter(earned: number, total: number)}
	<span class="meter block h-0.5 overflow-hidden rounded-sm">
		<span class="meter-fill block h-full" style="width: {percent(earned, total)}%"></span>
	</span>
{/snippet}

{#snippet bar(label: string, earned: number, total: number, big = false)}
	<span class="bar relative block overflow-hidden {big ? 'h-8' : 'h-7'}">
		<span class="bar-fill absolute inset-y-0 left-0" style="width: {percent(earned, total)}%"
		></span>
		<span
			class="relative flex h-full items-center justify-between gap-2 px-3 {big
				? 'text-sm'
				: 'text-xs'}"
		>
			<span class="truncate font-semibold">{label}</span>
			<span class="shrink-0 tabular-nums"
				>{total
					? `${earned.toLocaleString()} / ${total.toLocaleString()}`
					: earned.toLocaleString()}</span
			>
		</span>
	</span>
{/snippet}

{#snippet navRow(category: WowAchievementCategory, depth: number)}
	{@const active = selected?.id === category.id}
	{@const open = openIds.includes(category.id)}
	<button
		type="button"
		class="nav-row btn-row block w-full px-2.5 py-1 text-left"
		class:active
		class:pl-6={depth > 0}
		aria-pressed={active}
		aria-expanded={category.children.length ? open : undefined}
		onclick={() => select(category)}
	>
		<span class="flex items-center gap-1.5 text-xs">
			<span class="nav-name flex-1 truncate">{category.name}</span>
			<span class="shrink-0 text-orb-muted tabular-nums">{count(category)}</span>
		</span>
		<span class="mt-0.5 block">{@render meter(category.earned, category.total)}</span>
	</button>
{/snippet}

{#snippet categoryCards(categories: WowAchievementCategory[])}
	<div class="grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
		{#each categories as category (category.id)}
			<button
				type="button"
				class="bar-button btn-row block w-full text-left"
				title="{category.name}: {Math.floor(percent(category.earned, category.total))}%"
				onclick={() => select(category)}
			>
				{@render bar(category.name, category.earned, category.total)}
			</button>
		{/each}
	</div>
{/snippet}

{#snippet achievementRow(a: Achievement, steps: Achievement[] = [])}
	{@const earned = !!a.completedAt}
	{@const criteria = 'criteria' in a ? (a.criteria ?? []) : []}
	{@const open = expanded.includes(a.id)}
	{@const nextStep = earned ? steps.find((s) => !s.completedAt) : null}
	{@const tracked = earned ? nextStep?.progress : a.progress}
	<li class="ach relative" class:earned class:expandable={criteria.length}>
		{#if criteria.length}
			<button
				type="button"
				class="btn-row absolute inset-0 block h-full w-full"
				aria-expanded={open}
				aria-label="{open ? 'Hide' : 'Show'} criteria for {a.name}"
				onclick={() =>
					(expanded = open ? expanded.filter((id) => id !== a.id) : [...expanded, a.id])}
			></button>
		{/if}
		<div class="ach-body pointer-events-none relative flex items-center gap-3 px-3 py-2.5">
			<a
				href="https://www.wowhead.com/achievement={a.id}"
				data-wowhead={wowheadData(a)}
				target="_blank"
				rel="noopener noreferrer"
				class="ach-icon shrink-0"
				aria-label={a.name}
			>
				{#if a.icon}
					<img src={a.icon} alt="" class="block h-12 w-12 {earned ? '' : 'opacity-50 grayscale'}" />
				{:else}
					<span class="block h-12 w-12 bg-black/40"></span>
				{/if}
			</a>
			<div class="min-w-0 flex-1 text-center leading-snug">
				<p class="ach-name mb-0 text-sm font-semibold">
					{a.name}{#if criteria.length}<span
							class="expand-mark ml-1 inline-block text-xs text-orb-subtle"
							class:rotate-180={open}
							aria-hidden="true">▾</span
						>{/if}
				</p>
				<p class="ach-desc mb-0 line-clamp-2 text-xs" title={a.description}>{a.description}</p>
				{#if earned}
					<p class="mb-0 mt-0.5 text-xs text-orb-subtle sm:hidden">{formatDate(a.completedAt!)}</p>
				{/if}
				{#if tracked}
					<div class="mx-auto mt-1.5 w-2/3 max-w-60">
						{@render bar(nextStep ? `Next: ${nextStep.name}` : '', tracked.amount, tracked.goal)}
					</div>
				{/if}
				{#if steps.length > 1}
					<ol class="mt-2 mb-0 flex list-none flex-wrap justify-center gap-1 pl-0">
						{#each steps as step (step.id)}
							<li>
								<a
									href="https://www.wowhead.com/achievement={step.id}"
									data-wowhead={wowheadData(step)}
									target="_blank"
									rel="noopener noreferrer"
									class="step block"
									class:done={step.completedAt}
									class:current={step.id === a.id}
									aria-label={step.name}
								>
									{#if step.icon}
										<img
											src={step.icon}
											alt=""
											class="block h-6 w-6 {step.completedAt ? '' : 'opacity-50 grayscale'}"
										/>
									{:else}
										<span class="block h-6 w-6 bg-black/40"></span>
									{/if}
								</a>
							</li>
						{/each}
					</ol>
				{/if}
				{#if a.reward}
					{#if a.reward.itemId}
						<a
							href="https://www.wowhead.com/item={a.reward.itemId}"
							data-wowhead="item={a.reward.itemId}"
							target="_blank"
							rel="noopener noreferrer"
							class="ach-reward mt-1 inline-block text-xs no-underline">{a.reward.text}</a
						>
					{:else}
						<p class="ach-reward mt-1 mb-0 text-xs">{a.reward.text}</p>
					{/if}
				{/if}
			</div>
			<div class="flex shrink-0 flex-col items-center gap-1 sm:w-16">
				{#if a.points}
					<span class="shield" class:dim={!earned} title="{a.points} points">
						<span class="relative text-sm font-bold tabular-nums">{a.points}</span>
					</span>
				{/if}
				{#if earned}
					<span class="hidden text-xs whitespace-nowrap text-orb-subtle sm:block"
						>{formatDate(a.completedAt!)}</span
					>
				{/if}
			</div>
		</div>
		{#if open}
			{@const done = new Set(a.criteriaDone ?? [])}
			<ul
				class="ach-body pointer-events-none relative mx-3 mb-3 grid list-none gap-x-6 gap-y-0.5 border-t border-white/10 pt-2.5 pl-0 text-xs sm:grid-cols-2 lg:grid-cols-3"
				transition:slide={{ duration: 150 }}
			>
				{#each criteria as c (c.id)}
					{@const isDone = earned || done.has(c.id)}
					<li class="crit flex gap-1.5" class:done={isDone}>
						<span class="w-3 shrink-0 text-center" aria-hidden="true">{isDone ? '✓' : '–'}</span>
						{#if c.achievementId}
							<a
								href="https://www.wowhead.com/achievement={c.achievementId}"
								data-wowhead="achievement={c.achievementId}"
								target="_blank"
								rel="noopener noreferrer"
								class="no-underline">{c.name}</a
							>
						{:else}
							<span>{c.name}</span>
						{/if}
						<span class="sr-only">{isDone ? '(done)' : '(not done)'}</span>
					</li>
				{/each}
			</ul>
		{/if}
	</li>
{/snippet}

<div class="flex flex-col md:h-full">
	{#if !achievements}
		<p class="p-5 text-sm text-orb-muted">
			No achievement data from Battle.net for this character.
		</p>
	{:else}
		<div
			class="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-border-faint/40 px-5 py-4"
		>
			<p class="mb-0 flex items-center gap-2.5">
				<span class="shield shield-lg" aria-hidden="true"></span>
				<span class="leading-tight">
					<span class="block text-3xl font-bold text-white tabular-nums"
						>{achievements.points.toLocaleString()}</span
					>
					<span class="text-xs uppercase tracking-wider text-orb-muted">Achievement points</span>
				</span>
			</p>
			<div class="min-w-48 flex-1">
				{@render bar(
					`Achievements Earned · ${Math.floor(percent(achievements.overall.earned, achievements.overall.total))}%`,
					achievements.overall.earned,
					achievements.overall.total,
					true
				)}
			</div>
			<div class="w-full sm:w-56">
				<label class="sr-only" for="achievement-search">Search all achievements</label>
				<input
					id="achievement-search"
					type="search"
					class="field-input w-full"
					placeholder="Search achievements..."
					maxlength="60"
					bind:value={query}
				/>
			</div>
		</div>

		<div class="grid grid-cols-1 md:min-h-0 md:flex-1 md:grid-cols-[15rem_minmax(0,1fr)]">
			<nav
				class="scroll-panel max-h-72 space-y-px overflow-y-auto border-b border-border-faint/40 p-2 md:max-h-none md:min-h-0 md:border-r md:border-b-0"
				aria-label="Achievement categories"
			>
				<button
					type="button"
					class="nav-row btn-row block w-full px-2.5 py-1 text-left text-xs"
					class:active={!selected}
					aria-pressed={!selected}
					onclick={() => select(null)}
				>
					<span class="nav-name">Overview</span>
				</button>
				{#each achievements.categories as category (category.id)}
					{@render navRow(category, 0)}
					{#if openIds.includes(category.id)}
						{#each category.children as child (child.id)}
							{@render navRow(child, 1)}
						{/each}
					{/if}
				{/each}
			</nav>

			<div class="flex min-w-0 flex-col md:min-h-0">
				{#if searching}
					<div
						class="flex items-center gap-3 border-b border-border-faint/40 px-4 py-2.5 text-xs uppercase tracking-wider"
					>
						<p class="mb-0 min-w-0 flex-1 truncate">
							<span class="text-orb-muted">Search ›</span>
							<span class="text-white">{query.trim()}</span>
							{#if !searchLoading && !searchError}
								<span class="normal-case tracking-normal text-orb-subtle tabular-nums"
									>({results.length}{results.length === SEARCH_LIMIT ? '+' : ''})</span
								>
							{/if}
						</p>
						<button
							type="button"
							class="btn-link uppercase tracking-wider"
							onclick={() => (query = '')}>Clear</button
						>
					</div>
					<div class="scroll-panel space-y-2 p-4 md:min-h-0 md:flex-1 md:overflow-y-auto">
						{#if searchLoading && !results.length}
							<p class="mb-0 text-xs uppercase tracking-widest text-orb-subtle">Searching...</p>
						{:else if searchError}
							<p class="mb-0 text-sm text-danger-muted">{searchError}</p>
						{:else if results.length}
							<ul class="list-none space-y-1.5 pl-0" class:opacity-60={searchLoading}>
								{#each results as achievement (achievement.id)}
									{@render achievementRow(achievement)}
								{/each}
							</ul>
							{#if results.length === SEARCH_LIMIT}
								<p class="mb-0 text-xs text-orb-subtle">
									Showing the first {SEARCH_LIMIT}. Type more of the name to narrow it down.
								</p>
							{/if}
						{:else}
							<p class="mb-0 text-sm text-orb-muted">No achievement names match.</p>
						{/if}
					</div>
				{:else}
					{#if selected}
						<div
							class="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border-faint/40 px-4 py-2.5"
						>
							<p
								class="mb-0 flex min-w-0 flex-1 basis-full flex-wrap sm:basis-0 items-center gap-1.5 text-xs uppercase tracking-wider"
							>
								<button
									type="button"
									class="btn-link uppercase tracking-wider"
									onclick={() => select(null)}>Overview</button
								>
								{#if parentOf}
									<span class="text-orb-subtle" aria-hidden="true">›</span>
									<button
										type="button"
										class="btn-link uppercase tracking-wider"
										onclick={() => select(parentOf)}>{parentOf.name}</button
									>
								{/if}
								<span class="text-orb-subtle" aria-hidden="true">›</span>
								<span class="truncate text-white">{selected.name}</span>
								<span class="normal-case tracking-normal text-orb-subtle tabular-nums"
									>({count(selected)})</span
								>
							</p>
							{#if lists[selected.id]?.length}
								<div class="flex items-center gap-1.5">
									{#each FILTERS as f (f.id)}
										<button
											type="button"
											class="btn-filter text-xs"
											aria-pressed={filter === f.id}
											onclick={() => (filter = f.id)}>{f.label}</button
										>
									{/each}
								</div>
							{/if}
						</div>
					{/if}

					<div
						bind:this={content}
						class="scroll-panel space-y-5 p-4 md:min-h-0 md:flex-1 {selected
							? 'md:overflow-y-auto'
							: 'md:flex md:flex-col md:overflow-hidden'}"
					>
						{#if !selected}
							<!-- Recent achievements scroll on their own so the overview below always shows in full -->
							{#if achievements.recent.length}
								<div class="space-y-2 md:flex md:min-h-0 md:flex-1 md:flex-col">
									<p class="subsection-label shrink-0">Recent Achievements</p>
									<ul
										class="scroll-panel list-none space-y-1.5 pl-0 md:min-h-0 md:flex-1 md:overflow-y-auto md:pr-1"
									>
										{#each achievements.recent as achievement (achievement.id)}
											{@render achievementRow(achievement)}
										{/each}
									</ul>
								</div>
							{/if}

							<div class="shrink-0">
								{@render categoryCards(achievements.categories)}
							</div>
						{:else}
							{#if selected.children.length}
								{@render categoryCards(selected.children)}
							{/if}

							{#if listLoading}
								<p class="mb-0 text-xs uppercase tracking-widest text-orb-subtle">Loading...</p>
							{:else if listError}
								<div class="flex flex-col items-start gap-3">
									<p class="mb-0 text-sm text-danger-muted">{listError}</p>
									<button type="button" class="btn-primary text-xs" onclick={() => select(selected)}
										>Retry</button
									>
								</div>
							{:else if visible.length}
								<ul class="list-none space-y-1.5 pl-0">
									{#each visible as row (row.a.id)}
										{@render achievementRow(row.a, row.steps)}
									{/each}
								</ul>
							{:else if lists[selected.id]?.length}
								<p class="mb-0 text-sm text-orb-muted">Nothing here matches.</p>
							{:else if lists[selected.id] && !selected.children.length}
								<p class="mb-0 text-sm text-orb-muted">No achievements in this category.</p>
							{/if}
						{/if}
					</div>
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	/* Styled after the in-game achievement window: framed bars, banner rows, edged in white when earned */
	.meter {
		background: color-mix(in srgb, var(--orb-highlight) 14%, transparent);
	}

	.meter-fill {
		background: var(--orb-highlight);
	}

	.bar {
		border: 1px solid var(--orb-border);
		border-radius: 2px;
		background: linear-gradient(to bottom, #020a14, var(--orb-bg-deep));
		box-shadow:
			inset 0 0 0 1px rgba(0, 0, 0, 0.8),
			0 1px 2px rgba(0, 0, 0, 0.6);
		color: #fff;
		text-shadow: 0 1px 2px #000;
	}

	.bar-fill {
		background: linear-gradient(
			to bottom,
			color-mix(in srgb, var(--orb-highlight) 55%, var(--orb-accent)) 0%,
			var(--orb-accent) 55%,
			var(--orb-bg-mid) 100%
		);
		box-shadow: inset 0 1px 0 color-mix(in srgb, var(--orb-highlight) 50%, transparent);
	}

	.bar-button:hover .bar,
	.bar-button:focus-visible .bar {
		border-color: var(--orb-border-strong);
		box-shadow:
			inset 0 0 0 1px rgba(0, 0, 0, 0.8),
			var(--orb-glow-highlight);
	}

	.nav-row {
		border: 1px solid transparent;
		border-radius: 2px;
	}

	.nav-name {
		color: var(--orb-highlight);
	}

	.nav-row:hover {
		background: rgba(255, 255, 255, 0.04);
		border-color: rgba(255, 255, 255, 0.08);
	}

	.nav-row.active {
		background: linear-gradient(
			to bottom,
			color-mix(in srgb, var(--orb-accent) 45%, transparent),
			color-mix(in srgb, var(--orb-bg-mid) 45%, transparent)
		);
		border-color: var(--orb-border);
	}

	.nav-row.active .nav-name {
		color: #fff;
	}

	.ach {
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 2px;
		background: linear-gradient(to bottom, rgba(38, 40, 46, 0.7), rgba(14, 15, 18, 0.8));
	}

	.ach.earned {
		border-color: rgba(255, 255, 255, 0.55);
		background: linear-gradient(to bottom, rgba(70, 74, 82, 0.6), rgba(20, 21, 25, 0.8));
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.15);
	}

	.ach-icon {
		border: 2px solid #4a4d55;
		border-radius: 2px;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.8);
	}

	.ach.earned .ach-icon {
		border-color: #e8e8e8;
	}

	.ach-name {
		color: var(--color-orb-muted);
		text-shadow: 0 1px 2px #000;
	}

	.ach.earned .ach-name {
		color: #fff;
	}

	.ach-desc {
		color: var(--color-orb-subtle);
	}

	.ach.earned .ach-desc {
		color: rgba(255, 255, 255, 0.85);
	}

	.ach-body a {
		pointer-events: auto;
	}

	.ach.expandable:hover {
		border-color: var(--orb-border-strong);
	}

	.expand-mark {
		transition: transform 150ms ease;
	}

	.crit {
		color: var(--color-orb-muted);
	}

	.crit a {
		color: inherit;
	}

	.crit.done {
		color: var(--orb-success);
	}

	.ach-reward {
		color: var(--orb-highlight);
		text-shadow: 0 1px 2px #000;
	}

	a.ach-reward:hover {
		color: var(--orb-link);
	}

	.step {
		border: 1px solid #4a4d55;
		border-radius: 2px;
	}

	.step.done {
		border-color: rgba(255, 255, 255, 0.55);
	}

	.step.current {
		border-color: #fff;
		box-shadow: 0 0 6px rgba(255, 255, 255, 0.5);
	}

	/* Points on a small shield, white when earned */
	.shield {
		position: relative;
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.75rem;
		padding-bottom: 0.4rem;
		clip-path: polygon(0 0, 100% 0, 100% 58%, 50% 100%, 0 58%);
		background: linear-gradient(to bottom, #ffffff, #9a9ea6);
		color: #fff;
		text-shadow: 0 1px 2px #000;
	}

	.shield::before {
		content: '';
		position: absolute;
		inset: 2px;
		clip-path: inherit;
		background: linear-gradient(to bottom, #3a3d44, #121317);
	}

	.shield-lg {
		width: 2.25rem;
		height: 2.6rem;
	}

	.shield.dim {
		background: linear-gradient(to bottom, #7c808a, #3e4148);
		color: var(--color-orb-subtle);
	}

	.shield.dim::before {
		background: linear-gradient(to bottom, #1e2025, #0c0d10);
	}
</style>
