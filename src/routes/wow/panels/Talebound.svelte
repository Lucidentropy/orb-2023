<script lang="ts">
	import { realmSuffix } from '$lib/wow/characters';
	import type {
		WowTaleboundDifficulty,
		WowTaleboundMember,
		WowTaleboundResponse
	} from '$lib/types/wow';

	let {
		data = null,
		loading = false,
		error = '',
		onSelectMember
	}: {
		data?: WowTaleboundResponse | null;
		loading?: boolean;
		error?: string;
		onSelectMember?: (member: WowTaleboundMember) => void;
	} = $props();

	type SortKey = 'name' | 'ducats';

	const DIFFICULTIES = ['Normal', 'Veteran', 'Heroic'];
	const pageSize = 10;

	let page = $state(1);
	let sortKey = $state<SortKey>('ducats');
	let sortAsc = $state(false);

	const stories = $derived(data?.stories ?? []);
	const bossCount = $derived(stories.reduce((sum, s) => sum + s.bosses.length, 0));

	/** "The Court of Night" -> "Court", "Greywake's Expedition" -> "Greywake". */
	const shortName = (story: string) =>
		(story.replace(/^The /, '').split(' ')[0] ?? story).replace(/'s$/, '');

	const ducatGoal = $derived(data?.ducatGoal ?? 0);

	const sortValue = (m: WowTaleboundMember, key: SortKey) => (key === 'name' ? m.name : m.ducats);

	const sortedMembers = $derived(
		[...(data?.members ?? [])].sort((a, b) => {
			const av = sortValue(a, sortKey);
			const bv = sortValue(b, sortKey);
			if (av !== bv) return (av < bv ? -1 : 1) * (sortAsc ? 1 : -1);
			return b.ducats - a.ducats || a.name.localeCompare(b.name);
		})
	);

	const totalPages = $derived(Math.max(1, Math.ceil(sortedMembers.length / pageSize)));
	const safePage = $derived(Math.min(page, totalPages));
	const pagedMembers = $derived(
		sortedMembers.slice((safePage - 1) * pageSize, safePage * pageSize)
	);

	function setPage(next: number) {
		page = Math.min(Math.max(1, next), totalPages);
	}

	function toggleSort(key: SortKey) {
		if (sortKey === key) sortAsc = !sortAsc;
		else {
			sortKey = key;
			sortAsc = key === 'name';
		}
		page = 1;
	}

	function sortIndicator(key: SortKey) {
		if (sortKey !== key) return '';
		return sortAsc ? ' ↑' : ' ↓';
	}

	const difficultyName = (d: WowTaleboundDifficulty) => (d ? DIFFICULTIES[d - 1] : 'Not done');

	// One tooltip for the whole panel, kept on <body> and held inside the viewport so nothing clips it.
	let tip = $state<{ el: HTMLElement; text: string; detail?: string } | null>(null);
	let tipWidth = $state(0);
	let tipHeight = $state(0);

	function onPointerOver(e: PointerEvent) {
		const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tip]');
		if (!el) tip = null;
		else if (tip?.el !== el) tip = { el, text: el.dataset.tip ?? '', detail: el.dataset.detail };
	}

	const tipStyle = $derived.by(() => {
		if (!tip) return '';
		const r = tip.el.getBoundingClientRect();
		const viewport = document.documentElement.clientWidth;
		const left = Math.min(
			Math.max(8, r.left + r.width / 2 - tipWidth / 2),
			viewport - tipWidth - 8
		);
		const above = r.top - tipHeight - 6;
		return `left: ${left}px; top: ${above >= 8 ? above : r.bottom + 6}px;`;
	});

	function portal(node: HTMLElement) {
		document.body.appendChild(node);
		return { destroy: () => node.remove() };
	}

	function select(member: WowTaleboundMember) {
		tip = null;
		onSelectMember?.(member);
	}

	const grid =
		'grid-cols-[52px_minmax(0,1fr)_104px] sm:grid-cols-[52px_minmax(0,1fr)_96px_repeat(var(--story-count),max-content)]';
	const thClass = 'cursor-pointer select-none hover:text-orb-highlight/80 transition-colors';
</script>

<svelte:window onscroll={() => (tip = null)} />

{#snippet pager()}
	<nav class="pager flex-nowrap" aria-label="Talebound pages">
		<button
			type="button"
			class="pager-btn"
			aria-label="Previous page"
			disabled={safePage === 1}
			onclick={() => setPage(safePage - 1)}>←</button
		>
		<span class="px-2 text-xs whitespace-nowrap text-orb-muted tabular-nums"
			>{safePage} / {totalPages}</span
		>
		<button
			type="button"
			class="pager-btn"
			aria-label="Next page"
			disabled={safePage === totalPages}
			onclick={() => setPage(safePage + 1)}>→</button
		>
	</nav>
{/snippet}

{#snippet pip(difficulty: WowTaleboundDifficulty, text: string, detail: string)}
	<span
		class="pip d{difficulty}"
		role="img"
		aria-label="{text}: {detail}"
		data-tip={text}
		data-detail={detail}
	></span>
{/snippet}

{#snippet storyPips(member: WowTaleboundMember, s: number)}
	{@const story = stories[s]}
	{@const progress = member.stories[s]}
	<span class="flex items-center gap-0.5 sm:gap-1">
		{#each story.bosses as boss, b (boss)}
			{@const difficulty = progress?.bosses[b] ?? 0}
			{@render pip(difficulty, boss, `${story.name} · ${difficultyName(difficulty)}`)}
		{/each}
		{#if story.finish}
			{@const finished = progress?.finished ?? 0}
			<span
				class="pip finish d{finished}"
				role="img"
				aria-label="{story.finish}: {difficultyName(finished)}"
				data-tip={story.finish}
				data-detail="Story finished · {difficultyName(finished)}"
			></span>
		{/if}
	</span>
{/snippet}

{#snippet sortButton(key: SortKey, label: string, extra = '')}
	<button
		type="button"
		class="btn-link text-xs whitespace-nowrap uppercase {extra} {thClass}"
		onclick={() => toggleSort(key)}>{label}{sortIndicator(key)}</button
	>
{/snippet}

<section class="flex h-full flex-col space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
		<p class="section-label mb-0 min-w-32 flex-1">Talebound</p>
		<p class="mb-0 ml-auto text-xs text-orb-muted">
			Ducats, boss kills and stories for each main with a Talebound achievement
		</p>
	</div>

	{#if error}
		<div class="alert-danger">
			<span class="font-mono">⛔</span>
			<div>
				<p class="font-semibold">Failed to load Talebound progress.</p>
				<p class="opacity-80">{error}</p>
			</div>
		</div>
	{:else if loading || !data}
		<div class="rounded border border-border-faint/60 bg-bg-deep/20 p-6">
			<p class="mb-0 text-sm tracking-wider text-orb-highlight/70 uppercase">
				Loading Talebound progress...
			</p>
		</div>
	{:else}
		<div
			class="tale-frame flex flex-1 flex-col overflow-hidden rounded border border-border-faint/60"
			style="--story-count: {stories.length}"
			role="group"
			aria-label="Talebound progress"
			onpointerover={onPointerOver}
			onpointerleave={() => (tip = null)}
		>
			<div
				class="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border-faint/60 bg-black/30 px-4 py-2.5"
			>
				<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-orb-muted">
					{#each DIFFICULTIES as name, i (name)}
						<span class="flex items-center gap-1.5">
							<span class="pip d{i + 1}"></span>{name}
						</span>
					{/each}
					<span
						class="flex cursor-help items-center gap-1.5"
						data-tip="Traveler's Fortune"
						data-detail="The bar fills toward the {ducatGoal.toLocaleString()} ducats it asks for"
					>
						<span class="ducat-bar block h-1.5 w-5 overflow-hidden rounded-sm"
							><span class="block h-full w-full"></span></span
						>Ducats
					</span>
					<span class="flex items-center gap-1.5">
						<span class="pip finish"></span>Story finished
					</span>
				</div>
				<div class="ml-auto">{@render pager()}</div>
			</div>

			<div class="grid {grid} gap-x-2 sm:gap-x-4">
				<div
					class="col-span-full grid grid-cols-subgrid items-center border-b border-border-faint/40 px-4 py-2 font-mono text-xs tracking-widest text-orb-subtle uppercase"
				>
					<div></div>
					{@render sortButton('name', 'Name', 'text-left')}
					{@render sortButton('ducats', 'Ducats', 'text-left')}
					{#each stories as story (story.name)}
						<div
							class="font-sans tracking-normal whitespace-nowrap normal-case max-sm:hidden"
							data-tip={story.name}
							data-detail={story.finish
								? `Each boss, then ${story.finish}`
								: 'Highest difficulty beaten for each boss'}
						>
							{shortName(story.name)}
						</div>
					{/each}
				</div>

				{#each pagedMembers as member (member.id)}
					{@const share = ducatGoal ? Math.min(1, member.ducats / ducatGoal) : 0}
					<div
						role="button"
						tabindex="0"
						class="tale-row col-span-full grid min-h-14 cursor-pointer grid-cols-subgrid items-center px-4 py-2 text-left text-sm sm:h-14 sm:py-0"
						onclick={() => select(member)}
						onkeydown={(e) => {
							if (e.key === 'Enter' || e.key === ' ') select(member);
						}}
					>
						{#if member.avatarUrl}
							<img
								src={member.avatarUrl}
								alt=""
								class="avatar h-9 w-9 shrink-0 rounded object-cover"
								onerror={(e) => ((e.currentTarget as HTMLImageElement).style.visibility = 'hidden')}
							/>
						{:else}
							<span class="avatar block h-9 w-9 shrink-0 rounded bg-black/50"></span>
						{/if}

						<div class="min-w-0">
							<p class="mb-0 truncate leading-tight font-semibold text-white">
								{member.name}<span class="text-xs font-normal text-orb-subtle"
									>{realmSuffix(member.realm)}</span
								>
							</p>
							<p class="mb-0 truncate text-xs text-orb-muted max-sm:hidden">
								<span class="tabular-nums">{member.earned}</span>
								{member.earned === 1 ? 'achievement' : 'achievements'}
							</p>
							<div class="mt-1 flex flex-wrap gap-x-2.5 gap-y-1 sm:hidden">
								{#each stories as story, s (story.name)}
									{@render storyPips(member, s)}
								{/each}
							</div>
						</div>

						<div
							class="min-w-0"
							data-tip="{member.ducats.toLocaleString()} ducats"
							data-detail="{Math.floor(
								share * 100
							)}% of the {ducatGoal.toLocaleString()} for Traveler's Fortune"
						>
							<p class="mb-1 text-xs font-bold text-white tabular-nums">
								{member.ducats.toLocaleString()}
							</p>
							<div class="ducat-bar h-1.5 overflow-hidden rounded-sm bg-black/50">
								<div class="h-full" style="width: {share * 100}%"></div>
							</div>
						</div>

						{#each stories as story, s (story.name)}
							<div class="max-sm:hidden">
								{@render storyPips(member, s)}
							</div>
						{/each}
					</div>
				{:else}
					<p class="col-span-full mb-0 px-4 py-6 text-sm text-orb-muted">
						No mains have a Talebound achievement yet.
					</p>
				{/each}
			</div>

			<div
				class="mt-auto flex items-center justify-between gap-3 border-t border-border-faint/60 bg-black/30 px-4 py-2.5"
			>
				<p class="mb-0 text-xs text-orb-muted tabular-nums">
					{sortedMembers.length ? (safePage - 1) * pageSize + 1 : 0}–{Math.min(
						safePage * pageSize,
						sortedMembers.length
					)} of {sortedMembers.length} mains · {bossCount} bosses
				</p>
				{@render pager()}
			</div>
		</div>
	{/if}
</section>

{#if tip}
	<div
		use:portal
		class="pointer-events-none fixed z-50 max-w-72 rounded border border-border-faint bg-bg-deep px-2 py-1 text-xs text-white shadow-panel"
		style={tipStyle}
		bind:clientWidth={tipWidth}
		bind:clientHeight={tipHeight}
	>
		{tip.text}
		{#if tip.detail}<span class="block text-orb-muted">{tip.detail}</span>{/if}
	</div>
{/if}

<style>
	/* Talebound key art, washed out and darkening toward the edges so the table stays readable */
	.tale-frame {
		background:
			radial-gradient(ellipse at center, transparent 20%, rgba(2, 10, 20, 0.9) 75%),
			linear-gradient(to bottom, rgba(2, 10, 20, 0.85), rgba(4, 20, 40, 0.8)),
			url('/images/wow/echoesOfTheWorldcore00.jpg') center / cover no-repeat,
			#020a14;
		box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6);
	}

	.tale-row {
		position: relative;
		border-bottom: 1px solid color-mix(in srgb, var(--orb-highlight) 7%, transparent);
		transition: background-color 150ms ease;
	}

	.tale-row::before {
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: 2px;
		background: var(--orb-highlight);
		opacity: 0;
		transition: opacity 150ms ease;
	}

	.tale-row:hover,
	.tale-row:focus-visible {
		outline: none;
		background: linear-gradient(
			to right,
			color-mix(in srgb, var(--orb-highlight) 12%, transparent),
			transparent 60%
		);
	}

	.tale-row:hover::before,
	.tale-row:focus-visible::before {
		opacity: 1;
	}

	.avatar {
		border: 1px solid color-mix(in srgb, var(--orb-highlight) 40%, #000);
	}

	.ducat-bar > :global(*) {
		background: linear-gradient(to right, #8a6a1c, #f0c04a);
	}

	/* Boss kills in WoW's item quality colors: uncommon, rare, epic */
	.pip {
		display: inline-block;
		width: 0.7rem;
		height: 0.7rem;
		border-radius: 2px;
		border: 1px solid rgba(0, 0, 0, 0.8);
		background: rgba(255, 255, 255, 0.08);
	}

	/* Finishing a story: a round dot set a little apart from its bosses */
	.pip.finish {
		margin-left: 0.2rem;
		border-radius: 50%;
		box-shadow: 0 0 0 1px color-mix(in srgb, var(--orb-highlight) 45%, transparent);
	}

	.pip.d1 {
		background: #1eff00;
	}

	.pip.d2 {
		background: #0070dd;
	}

	.pip.d3 {
		background: #a335ee;
		box-shadow: 0 0 4px rgba(163, 53, 238, 0.6);
	}
</style>
