<script lang="ts">
	import { realmSuffix } from '$lib/wow/characters';
	import type { WowTaleboundMember, WowTaleboundResponse } from '$lib/types/wow';

	let {
		data = null,
		loading = false,
		error = ''
	}: {
		data?: WowTaleboundResponse | null;
		loading?: boolean;
		error?: string;
	} = $props();

	type SortKey = 'name' | 'ducats';

	const DIFFICULTIES = ['Normal', 'Veteran', 'Heroic'];
	const pageSize = 10;

	let page = $state(1);
	let sortKey = $state<SortKey>('ducats');
	let sortAsc = $state(false);

	const bosses = $derived(data?.bosses ?? []);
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

	const grid =
		'grid-cols-[36px_minmax(0,1fr)_88px] sm:grid-cols-[36px_minmax(0,1.2fr)_110px_minmax(0,1.4fr)]';
	const thClass = 'cursor-pointer select-none hover:text-orb-highlight/80 transition-colors';
</script>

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

{#snippet bossPips(member: WowTaleboundMember)}
	<div class="flex flex-wrap gap-0.5 sm:gap-1">
		{#each member.bosses as difficulty, i (i)}
			{@const result = difficulty ? DIFFICULTIES[difficulty - 1] : 'Not beaten'}
			<span class="group relative" role="img" aria-label="{bosses[i]}: {result}">
				<span class="pip d{difficulty} block"></span>
				<span
					class="pointer-events-none absolute bottom-full z-10 mb-1.5 hidden rounded border border-border-faint bg-bg-deep px-2 py-1 text-xs whitespace-nowrap text-white shadow-panel group-hover:block {i <
					bosses.length / 2
						? 'left-0'
						: 'right-0'}">{bosses[i]} <span class="text-orb-muted">· {result}</span></span
				>
			</span>
		{/each}
	</div>
{/snippet}

{#snippet sortButton(key: SortKey, label: string, title: string, extra = '')}
	<button
		type="button"
		class="btn-link text-xs whitespace-nowrap uppercase {extra} {thClass}"
		{title}
		onclick={() => toggleSort(key)}>{label}{sortIndicator(key)}</button
	>
{/snippet}

<section class="flex h-full flex-col space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
		<p class="section-label mb-0 min-w-32 flex-1">Talebound</p>
		<p class="mb-0 ml-auto text-xs text-orb-muted">
			Ducats and boss kills for each main with a Talebound achievement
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
				</div>
				<div class="ml-auto">{@render pager()}</div>
			</div>

			<div
				class="grid {grid} items-center gap-2 border-b border-border-faint/40 px-4 py-2 font-mono text-xs tracking-widest text-orb-subtle uppercase"
			>
				<div></div>
				{@render sortButton('name', 'Name', 'Character name', 'text-left')}
				{@render sortButton(
					'ducats',
					'Ducats',
					"Ducats counted toward Traveler's Fortune",
					'text-left'
				)}
				<div
					class="whitespace-nowrap max-sm:hidden sm:pl-6"
					title="Highest difficulty beaten for each boss"
				>
					Bosses
				</div>
			</div>

			{#each pagedMembers as member (member.id)}
				{@const share = ducatGoal ? Math.min(1, member.ducats / ducatGoal) : 0}
				<div class="tale-row grid {grid} h-14 items-center gap-2 px-4 text-sm">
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
						<div class="mt-1 sm:hidden">{@render bossPips(member)}</div>
					</div>

					<div
						class="min-w-0"
						title="{member.ducats.toLocaleString()} of {ducatGoal.toLocaleString()} ducats"
					>
						<p class="mb-1 text-xs font-bold text-white tabular-nums">
							{member.ducats.toLocaleString()}
						</p>
						<div class="ducat-bar h-1.5 overflow-hidden rounded-sm bg-black/50">
							<div class="h-full" style="width: {share * 100}%"></div>
						</div>
					</div>

					<div class="max-sm:hidden sm:pl-6">{@render bossPips(member)}</div>
				</div>
			{:else}
				<p class="mb-0 px-4 py-6 text-sm text-orb-muted">
					No mains have a Talebound achievement yet.
				</p>
			{/each}

			<div
				class="mt-auto flex items-center justify-between gap-3 border-t border-border-faint/60 bg-black/30 px-4 py-2.5"
			>
				<p class="mb-0 text-xs text-orb-muted tabular-nums">
					{sortedMembers.length ? (safePage - 1) * pageSize + 1 : 0}–{Math.min(
						safePage * pageSize,
						sortedMembers.length
					)} of {sortedMembers.length} mains · {bosses.length} bosses
				</p>
				{@render pager()}
			</div>
		</div>
	{/if}
</section>

<style>
	.tale-frame {
		background: linear-gradient(to bottom, rgba(2, 10, 20, 0.85), rgba(4, 20, 40, 0.55));
		box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6);
	}

	.tale-row {
		border-bottom: 1px solid color-mix(in srgb, var(--orb-highlight) 7%, transparent);
	}

	.avatar {
		border: 1px solid color-mix(in srgb, var(--orb-highlight) 40%, #000);
	}

	.ducat-bar > div {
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
