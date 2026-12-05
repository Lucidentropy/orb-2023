<script lang="ts">
	import type { WowAchievementCategory, WowAchievementEntry, WowAchievementSummary } from '$lib/types/wow';

	type Achievement = Omit<WowAchievementEntry, 'progress'> & { progress?: WowAchievementEntry['progress'] };

	let {
		achievements,
		realm,
		name
	}: { achievements: WowAchievementSummary | null; realm: string; name: string } = $props();

	let selected = $state<WowAchievementCategory | null>(null);
	let openIds = $state<number[]>([]);
	let lists = $state<Record<number, WowAchievementEntry[]>>({});
	let listLoading = $state(false);
	let listError = $state('');

	const percent = (earned: number, total: number) => (total ? Math.min(100, (earned / total) * 100) : 0);
	const count = (c: WowAchievementCategory) =>
		c.total ? `${c.earned.toLocaleString()}/${c.total.toLocaleString()}` : c.earned.toLocaleString();

	const formatDate = (ts: number) =>
		new Date(ts).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

	async function select(category: WowAchievementCategory | null) {
		const previous = selected?.id;
		selected = category;
		listError = '';
		if (!category) return;
		if (category.children.length) {
			// A second click on an open parent folds it away again.
			const reselect = openIds.includes(category.id) && previous === category.id;
			openIds = reselect ? openIds.filter((o) => o !== category.id) : [...new Set([...openIds, category.id])];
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
			if (selected?.id === category.id) listError = err instanceof Error ? err.message : 'Unknown error';
		} finally {
			if (selected?.id === category.id) listLoading = false;
		}
	}

</script>

{#snippet bar(label: string, earned: number, total: number, value: string, size = 'text-sm')}
	<span class="relative flex w-full items-center justify-between gap-2 overflow-hidden rounded border border-border-faint/60 bg-bg-deep/60 px-2.5 py-1.5 {size}">
		<span class="absolute inset-y-0 left-0 bg-orb-highlight/20" style="width: {percent(earned, total)}%"></span>
		<span class="relative truncate text-orb-highlight">{label}</span>
		<span class="relative shrink-0 text-white">{value}</span>
	</span>
{/snippet}

{#snippet achievementRow(a: Achievement)}
	{@const earned = !!a.completedAt}
	<li class="flex items-center gap-3 rounded border border-border-faint/60 p-2 {earned ? 'bg-bg-deep/40' : 'bg-bg-deep/20'}">
		<a
			href="https://www.wowhead.com/achievement={a.id}"
			data-wowhead="achievement={a.id}"
			target="_blank"
			rel="noopener noreferrer"
			class="shrink-0"
			aria-label={a.name}
		>
			{#if a.icon}
				<img src={a.icon} alt="" class="h-10 w-10 rounded border border-black/60 {earned ? '' : 'opacity-50 grayscale'}" />
			{:else}
				<span class="block h-10 w-10 rounded border border-border-faint/40 bg-black/30"></span>
			{/if}
		</a>
		<div class="min-w-0 flex-1">
			<a
				href="https://www.wowhead.com/achievement={a.id}"
				data-wowhead="achievement={a.id}"
				target="_blank"
				rel="noopener noreferrer"
				class="block truncate text-sm font-medium {earned ? 'text-white' : 'text-orb-muted'}"
			>{a.name}</a>
			<p class="mb-0 truncate text-xs text-orb-muted" title={a.description}>{a.description}</p>
			{#if earned}
				<p class="mb-0 text-[10px] text-orb-subtle">{formatDate(a.completedAt!)}</p>
			{:else if a.progress}
				<div class="mt-1 flex items-center gap-2">
					<div class="progress max-w-40">
						<div class="progress-bar" style="width: {percent(a.progress.amount, a.progress.goal)}%"></div>
					</div>
					<span class="text-[10px] text-orb-subtle">{a.progress.amount.toLocaleString()}/{a.progress.goal.toLocaleString()}</span>
				</div>
			{/if}
		</div>
		{#if a.points}
			<span class="w-8 shrink-0 text-right text-sm font-semibold {earned ? 'text-white' : 'text-orb-subtle'}" title="Points">{a.points}</span>
		{/if}
	</li>
{/snippet}

<div class="p-5">
	{#if !achievements}
		<p class="text-sm text-orb-muted">No achievement data from Battle.net for this character.</p>
	{:else}
		<div class="grid gap-5 md:h-[40rem] md:grid-cols-[14rem_1fr] md:grid-rows-1">
			<nav class="scroll-panel max-h-80 space-y-1 pr-1 md:max-h-none" aria-label="Achievement categories">
				<button type="button" class="btn-row w-full text-left" aria-pressed={!selected} onclick={() => select(null)}>
					<span class="block rounded border border-border-faint/60 bg-bg-deep/60 px-2.5 py-1.5 text-xs {selected ? 'text-orb-highlight' : 'text-white ring-1 ring-orb-highlight/60'}">Summary</span>
				</button>
				{#each achievements.categories as category (category.id)}
					{@const open = openIds.includes(category.id)}
					<button
						type="button"
						class="btn-row w-full text-left {selected?.id === category.id ? 'ring-1 ring-orb-highlight/60' : ''}"
						aria-pressed={selected?.id === category.id}
						aria-expanded={category.children.length ? open : undefined}
						onclick={() => select(category)}
					>
						{@render bar(
							category.children.length ? `${open ? '−' : '+'} ${category.name}` : category.name,
							category.earned,
							category.total,
							count(category),
							'text-xs'
						)}
					</button>
					{#if open}
						<div class="space-y-1 border-l border-border-faint/60 pl-2">
							{#each category.children as child (child.id)}
								<button
									type="button"
									class="btn-row w-full text-left {selected?.id === child.id ? 'ring-1 ring-orb-highlight/60' : ''}"
									aria-pressed={selected?.id === child.id}
									onclick={() => select(child)}
								>
									{@render bar(child.name, child.earned, child.total, count(child), 'text-xs')}
								</button>
							{/each}
						</div>
					{/if}
				{/each}
			</nav>

			<div class="flex min-w-0 flex-col gap-6 md:min-h-0">
				{#if !selected}
					<div class="shrink-0 space-y-3">
						<div class="flex items-baseline justify-between gap-4">
							<p class="section-label mb-0 flex-1">Summary</p>
							<p class="mb-0 text-sm text-orb-muted">
								<span class="text-2xl font-bold text-white">{achievements.points.toLocaleString()}</span> points
							</p>
						</div>
						{@render bar(
							'Achievements Earned',
							achievements.overall.earned,
							achievements.overall.total,
							`${achievements.overall.earned.toLocaleString()}/${achievements.overall.total.toLocaleString()}`
						)}
					</div>

					{#if achievements.recent.length}
						<div class="flex min-h-0 flex-1 flex-col gap-2">
							<p class="section-label shrink-0">Recent</p>
							<ul class="scroll-panel list-none space-y-2 pl-0 pr-1 md:min-h-0 md:flex-1">
								{#each achievements.recent as achievement (achievement.id)}
									{@render achievementRow(achievement)}
								{/each}
							</ul>
						</div>
					{/if}
				{:else}
					<div class="shrink-0 space-y-2">
						<p class="section-label">{selected.name}</p>
						{@render bar('Earned', selected.earned, selected.total, count(selected))}
					</div>
					{#if listLoading}
						<p class="mb-0 text-xs uppercase tracking-widest text-orb-subtle">Loading...</p>
					{:else if listError}
						<div class="flex flex-col items-start gap-3">
							<p class="mb-0 text-sm text-danger-muted">{listError}</p>
							<button type="button" class="btn-primary text-xs" onclick={() => select(selected)}>Retry</button>
						</div>
					{:else if lists[selected.id]?.length}
						<ul class="scroll-panel max-h-[36rem] list-none space-y-2 pl-0 pr-1 md:max-h-none md:min-h-0 md:flex-1">
							{#each lists[selected.id] as achievement (achievement.id)}
								{@render achievementRow(achievement)}
							{/each}
						</ul>
					{:else if lists[selected.id]}
						<p class="text-sm text-orb-muted">
							{selected.children.length ? 'Everything here is in the sub-categories.' : 'No achievements in this category.'}
						</p>
					{/if}
				{/if}
			</div>
		</div>
	{/if}
</div>
