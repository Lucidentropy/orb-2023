<script lang="ts" module>
	const rosterPageMemory = { retail: 1, forever: 1 };
</script>

<script lang="ts">
	import { untrack } from 'svelte';
	import { WOW_EDITIONS } from '$lib/data/wow/editions';
	import { altMainNames, compareAlts, groupByAccount } from '$lib/wow/alts';
	import { isRecentlyActive, realmSuffix } from '$lib/wow/characters';
	import {
		factionName,
		foundedDate,
		realmName,
		wowClassName,
		wowRaceName,
		wowClassColor,
		wowSpecName,
		wowRankIcon
	} from '$lib/wow/format';
	import type { WowEdition, WowEnrichedMember, WowGuildResponse } from '$lib/types/wow';

	let {
		guild,
		members = [],
		realm = '',
		onSelectMember,
		edition = 'retail',
	}: {
		edition?: WowEdition;
		guild?: WowGuildResponse;
		members: WowEnrichedMember[];
		realm: string;
		onSelectMember?: (member: WowEnrichedMember) => void;
	} = $props();

	type SortKey = 'name' | 'rank' | 'achievementPoints' | 'mounts' | 'toys' | 'pets' | 'decor' | 'ilvl';

	interface GroupedMember extends WowEnrichedMember {
		alts: WowEnrichedMember[];
	}

	const config = $derived(WOW_EDITIONS[edition]);
	const features = $derived(config.features);

	let rosterPage   = $state(untrack(() => rosterPageMemory[edition]));
	const rosterPageSize = 10;
	let showInactive = $state(false);
	let groupAlts    = $state(untrack(() => WOW_EDITIONS[edition].features.altDetection));
	let sortKey      = $state<SortKey>('ilvl');
	let sortAsc      = $state(false);
	let expandedIds  = $state<Set<number>>(new Set());
	let hoveredId    = $state<number | null>(null);
	let searchQuery  = $state('');

	const isSearching   = $derived(searchQuery.trim().length > 0);
	const baseMembers   = $derived(Array.isArray(members) ? members : []);

	const filteredMembers = $derived(
		showInactive ? baseMembers : baseMembers.filter(isRecentlyActive)
	);

	const searchedMembers = $derived((() => {
		if (!isSearching) return filteredMembers;
		const q = searchQuery.trim().toLowerCase();
		return filteredMembers.filter((m) =>
			m.character?.name?.toLowerCase().includes(q)
		);
	})());

	const altGroups = $derived(features.altDetection ? groupByAccount(filteredMembers) : []);
	const altMainMap = $derived(altMainNames(altGroups));

	const groupedMembers = $derived((() => {
		if (!groupAlts || isSearching) return searchedMembers.map((m) => ({ ...m, alts: [] as WowEnrichedMember[] }));
		const result: GroupedMember[] = [];
		for (const group of altGroups) {
			const inSearch = group.filter((m) => searchedMembers.includes(m));
			if (inSearch.length === 0) continue;
			if (inSearch.length === 1) {
				result.push({ ...inSearch[0], alts: [] });
				continue;
			}
			const [main, ...alts] = inSearch;
			alts.sort(compareAlts);
			result.push({ ...main, alts });
		}
		return result;
	})());

	const sortedMembers = $derived((() => {
		const list = [...groupedMembers];
		list.sort((a, b) => {
			let av: number | string, bv: number | string;
			switch (sortKey) {
				case 'name':              av = a.character?.name ?? '';              bv = b.character?.name ?? '';              break;
				case 'rank':              av = a.rank ?? 99;                         bv = b.rank ?? 99;                         break;
				case 'achievementPoints': av = a.achievementPoints ?? -1;            bv = b.achievementPoints ?? -1;            break;
				case 'ilvl':              av = (a.character?.level ?? 0) * 10000 + (a.details?.equipped_item_level ?? -1); bv = (b.character?.level ?? 0) * 10000 + (b.details?.equipped_item_level ?? -1); break;
				case 'mounts':            av = a.mounts ?? -1;                       bv = b.mounts ?? -1;                       break;
				case 'toys':              av = a.toys ?? -1;                         bv = b.toys ?? -1;                       break;
				case 'pets':              av = a.pets ?? -1;                         bv = b.pets ?? -1;                         break;
				case 'decor':             av = a.decor ?? -1;                        bv = b.decor ?? -1;                        break;
				default:                  av = 0; bv = 0;
			}
			if (av < bv) return sortAsc ? -1 : 1;
			if (av > bv) return sortAsc ? 1 : -1;
			return 0;
		});
		return list;
	})());

	const totalPages   = $derived(Math.max(1, Math.ceil(sortedMembers.length / rosterPageSize)));
	const safePage     = $derived(Math.min(rosterPage, totalPages));
	const pagedMembers = $derived((() => {
		const slice = sortedMembers.slice((safePage - 1) * rosterPageSize, safePage * rosterPageSize);
		const padding = rosterPageSize - slice.length;
		return padding > 0 ? [...slice, ...Array(padding).fill(null)] : slice;
	})());

	function setPage(page: number) {
		rosterPage = Math.min(Math.max(1, page), totalPages);
		rosterPageMemory[edition] = rosterPage;
	}

	function toggleInactive() {
		showInactive = !showInactive;
		rosterPage = 1;
		rosterPageMemory[edition] = 1;
	}

	function toggleGroupAlts() {
		groupAlts = !groupAlts;
		expandedIds = new Set();
		rosterPage = 1;
		rosterPageMemory[edition] = 1;
	}

	function onSearchInput(e: Event) {
		searchQuery = (e.target as HTMLInputElement).value;
		rosterPage = 1;
		rosterPageMemory[edition] = 1;
		expandedIds = new Set();
	}

	function clearSearch() {
		searchQuery = '';
		rosterPage = 1;
		rosterPageMemory[edition] = 1;
	}

	function toggleExpand(id: number, e: MouseEvent) {
		e.stopPropagation();
		const next = new Set(expandedIds);
		if (next.has(id)) next.delete(id); else next.add(id);
		expandedIds = next;
	}

	function toggleSort(key: SortKey) {
		if (sortKey === key) {
			sortAsc = !sortAsc;
		} else {
			sortKey = key;
			sortAsc = false;
		}
		rosterPage = 1;
		rosterPageMemory[edition] = 1;
	}

	function sortIndicator(key: SortKey) {
		if (sortKey !== key) return '';
		return sortAsc ? ' ↑' : ' ↓';
	}

	const grid = $derived(
		edition === 'forever'
			? 'grid-cols-[36px_minmax(0,1fr)_52px] sm:grid-cols-[36px_minmax(0,1.6fr)_52px_52px_48px_48px]'
			: 'grid-cols-[36px_minmax(0,1fr)_52px_48px] sm:grid-cols-[36px_minmax(0,1.6fr)_52px_64px_52px_48px_48px_48px_48px]'
	);

	// The strip of portraits under the table, one per member on the page.
	const portraits = $derived(
		pagedMembers.filter(
			(m): m is GroupedMember => m != null && m.character?.id != null && !!(m.insetUrl || m.avatarUrl)
		)
	);
	const thClass = 'cursor-pointer select-none hover:text-orb-highlight/80 transition-colors';
</script>

{#snippet pager()}
	<nav class="pager flex-nowrap" aria-label="Roster pages">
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

{#snippet avatar(m: WowEnrichedMember, size: string)}
	{#if m.avatarUrl}
		<img
			src={m.avatarUrl}
			alt=""
			class="avatar {size} shrink-0 rounded object-cover"
			onerror={(e) => ((e.currentTarget as HTMLImageElement).style.visibility = 'hidden')}
		/>
	{:else}
		<span class="avatar {size} block shrink-0 rounded bg-black/50"></span>
	{/if}
{/snippet}

<section class="flex h-full flex-col space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
		<p class="section-label mb-0 min-w-32 flex-1">Roster</p>
		{#if guild}
			<p class="mb-0 ml-auto flex flex-wrap justify-end gap-x-2 text-xs text-orb-muted">
				<span>{config.realmLabel ?? realmName(guild.realm)}</span>
				<span class="text-orb-subtle">·</span>
				<span>{factionName(guild.faction)}</span>
				<span class="text-orb-subtle">·</span>
				<span>Founded {foundedDate(guild.created_timestamp)}</span>
			</p>
		{/if}
	</div>

	<div class="roster-frame flex flex-1 flex-col overflow-hidden rounded border border-border-faint/60">
		<div
			class="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border-faint/60 bg-black/30 px-4 py-2.5"
		>
			<div class="relative">
				<label class="sr-only" for="roster-search-{edition}">Search the roster</label>
				<input
					id="roster-search-{edition}"
					type="search"
					placeholder="Search..."
					value={searchQuery}
					oninput={onSearchInput}
					class="field-input w-40 py-1.5 text-xs sm:w-52"
				/>
				{#if isSearching}
					<button
						type="button"
						class="btn-row absolute top-1/2 right-2 -translate-y-1/2 leading-none text-orb-subtle hover:text-white"
						aria-label="Clear search"
						onclick={clearSearch}>✕</button
					>
				{/if}
			</div>

			<div class="flex flex-wrap gap-x-5 gap-y-1">
				<label class="check gap-2.5 text-xs tracking-wide uppercase">
					<input
						type="checkbox"
						role="switch"
						class="switch-input"
						checked={showInactive}
						onchange={toggleInactive}
					/>
					<span>Show inactive</span>
				</label>
				{#if features.altDetection}
					<label class="check gap-2.5 text-xs tracking-wide uppercase">
						<input
							type="checkbox"
							role="switch"
							class="switch-input"
							checked={groupAlts}
							onchange={toggleGroupAlts}
						/>
						<span>Group alts</span>
					</label>
				{/if}
			</div>

			<div class="ml-auto">{@render pager()}</div>
		</div>

		<div
			class="grid {grid} items-center gap-2 border-b border-border-faint/40 px-4 py-2 font-mono text-xs tracking-widest text-orb-subtle uppercase"
		>
			<div></div>
			<button
				type="button"
				class="btn-link text-left text-xs whitespace-nowrap uppercase {thClass}"
				onclick={() => toggleSort('name')}>Name{sortIndicator('name')}</button
			>
			<button
				type="button"
				class="btn-link text-center text-xs whitespace-nowrap uppercase {thClass}"
				title={features.itemLevel ? 'Equipped item level' : 'Character level'}
				onclick={() => toggleSort('ilvl')}
				>{features.itemLevel ? 'iLvl' : 'Level'}{sortIndicator('ilvl')}</button
			>
			{#if features.achievementPoints}
				<button
					type="button"
					class="btn-link text-xs whitespace-nowrap uppercase max-sm:hidden {thClass}"
					title="Achievement points"
					onclick={() => toggleSort('achievementPoints')}
					>Achiev{sortIndicator('achievementPoints')}</button
				>
			{/if}
			<button
				type="button"
				class="btn-link text-xs whitespace-nowrap uppercase max-sm:hidden {thClass}"
				title="Mounts collected"
				onclick={() => toggleSort('mounts')}>Mounts{sortIndicator('mounts')}</button
			>
			<button
				type="button"
				class="btn-link text-xs whitespace-nowrap uppercase max-sm:hidden {thClass}"
				title="Toys collected"
				onclick={() => toggleSort('toys')}>Toys{sortIndicator('toys')}</button
			>
			<button
				type="button"
				class="btn-link text-xs whitespace-nowrap uppercase max-sm:hidden {thClass}"
				title="Battle pets collected"
				onclick={() => toggleSort('pets')}>Pets{sortIndicator('pets')}</button
			>
			{#if features.decor}
				<button
					type="button"
					class="btn-link text-xs whitespace-nowrap uppercase max-sm:hidden {thClass}"
					title="Housing decor collected"
					onclick={() => toggleSort('decor')}>Decor{sortIndicator('decor')}</button
				>
			{/if}
			{#if features.altDetection}
				<div class="whitespace-nowrap" title="Detected alts">Alts</div>
			{/if}
		</div>

		{#each pagedMembers as member, i (member?.character?.id ?? `empty-${i}`)}
			{#if member === null}
				<div class="h-14" aria-hidden="true"></div>
			{:else}
				{@const id = member.character?.id}
				{@const classId = member.character?.playable_class?.id}
				{@const alts = member.alts ?? []}
				{@const expanded = expandedIds.has(id)}
				{@const mainName = !groupAlts ? (altMainMap.get(Number(id)) ?? null) : null}
				{@const level = features.itemLevel
					? member.details?.equipped_item_level
					: member.character?.level}

				<div
					role="button"
					tabindex="0"
					class="roster-row grid w-full {grid} h-14 cursor-pointer items-center gap-2 px-4 text-left text-sm"
					class:hovered={hoveredId === id}
					style="--class-color: {wowClassColor(classId)};"
					onclick={() => onSelectMember?.(member)}
					onkeydown={(e) => {
						if (e.key === 'Enter' || e.key === ' ') onSelectMember?.(member);
					}}
					onmouseenter={() => (hoveredId = id ?? null)}
					onmouseleave={() => (hoveredId = null)}
				>
					{@render avatar(member, 'h-9 w-9')}

					<div class="min-w-0">
						<p
							class="mb-0 flex items-center gap-1.5 truncate leading-tight font-semibold"
							style="color: var(--class-color);"
						>
							<span class="truncate"
								>{member.character?.name || 'Unknown'}<span
									class="text-xs font-normal text-orb-subtle"
									>{realmSuffix(member.character?.realm?.slug || realm)}</span
								></span
							>
							<!-- eslint-disable-next-line svelte/no-at-html-tags -->
							{@html wowRankIcon(member.rank, 16, config.rankIcons)}
							{#if mainName}
								<span class="truncate text-xs font-normal text-orb-subtle">alt of {mainName}</span>
							{/if}
						</p>
						<p class="mb-0 flex items-center gap-1.5 truncate text-xs text-orb-muted">
							<span class="text-white tabular-nums">{member.character?.level ?? '-'}</span>
							<span>{wowRaceName(member.character?.playable_race?.id)}</span>
							<img
								src={`/images/wow/icon_class_${classId}.jpg`}
								alt=""
								class="inline h-3.5 w-3.5 rounded-sm"
							/>
							<span class="truncate"
								>{wowSpecName(member.details?.active_spec?.name ?? null) ??
									wowClassName(classId)}</span
							>
						</p>
					</div>

					<div class="flex justify-center">
						{#if level}
							<span
								class="ilvl relative grid place-items-center"
								title={features.itemLevel ? 'Equipped item level' : 'Level'}
							>
								<span class="relative text-xs font-bold tabular-nums">{level}</span>
							</span>
						{:else}
							<span class="text-orb-subtle">—</span>
						{/if}
					</div>
					{#if features.achievementPoints}
						<div class="num max-sm:hidden">
							{member.achievementPoints != null ? member.achievementPoints.toLocaleString() : '—'}
						</div>
					{/if}
					<div class="num max-sm:hidden">{member.mounts?.toLocaleString() ?? '—'}</div>
					<div class="num max-sm:hidden">{member.toys?.toLocaleString() ?? '—'}</div>
					<div class="num max-sm:hidden">{member.pets?.toLocaleString() ?? '—'}</div>
					{#if features.decor}
						<div class="num max-sm:hidden">{member.decor?.toLocaleString() ?? '—'}</div>
					{/if}
					{#if features.altDetection}
						<div class="h-full">
							{#if alts.length > 0}
								<button
									type="button"
									class="btn-row flex h-full w-full items-center gap-1 text-xs text-orb-muted hover:text-white"
									aria-expanded={expanded}
									aria-label="{expanded ? 'Hide' : 'Show'} {alts.length} alts"
									onclick={(e) => toggleExpand(id ?? 0, e)}
								>
									<span class="tabular-nums">{alts.length}</span>
									<span class="transition-transform duration-200" class:rotate-180={expanded}
										>▾</span
									>
								</button>
							{/if}
						</div>
					{/if}
				</div>

				{#if expanded && alts.length > 0}
					<div
						class="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-1.5 border-y border-border-faint/30 bg-black/40 py-2.5 pr-4 pl-16"
						onwheel={(e) => e.stopPropagation()}
					>
						{#each alts as alt (alt.character?.id)}
							{@const altClass = alt.character?.playable_class?.id}
							<button
								type="button"
								class="alt-chip btn-row flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs"
								style="--class-color: {wowClassColor(altClass)};"
								onclick={() => onSelectMember?.(alt)}
							>
								{@render avatar(alt, 'h-7 w-7')}
								<span class="min-w-0 leading-tight">
									<span class="block truncate font-semibold" style="color: var(--class-color);"
										>{alt.character?.name || 'Unknown'}{realmSuffix(
											alt.character?.realm?.slug || realm
										)}</span
									>
									<span class="block truncate text-orb-muted"
										><span class="text-white">{alt.character?.level ?? '-'}</span>
										{wowSpecName(alt.details?.active_spec?.name ?? null) ?? wowClassName(altClass)}
										{#if alt.details?.equipped_item_level}
											· <span class="tabular-nums">{alt.details.equipped_item_level}</span>
										{/if}</span
									>
								</span>
							</button>
						{/each}
					</div>
				{/if}
			{/if}
		{/each}

		{#if portraits.length}
			<div
				class="portraits grid overflow-hidden border-t border-border-faint/40"
				style="grid-template-columns: repeat({portraits.length}, minmax(0, 1fr));"
			>
				{#each portraits as m (m.character?.id)}
					{@const classId = m.character?.playable_class?.id}
					<div
						role="button"
						tabindex="0"
						class="portrait relative h-44 cursor-pointer overflow-hidden"
						class:hovered={hoveredId === m.character?.id}
						style="--class-color: {wowClassColor(classId)}; background: {classId
							? `url('/images/wow/character_bg_${classId}.webp') center/cover no-repeat`
							: '#000'};"
						title={m.character?.name}
						onclick={() => onSelectMember?.(m)}
						onkeydown={(e) => {
							if (e.key === 'Enter' || e.key === ' ') onSelectMember?.(m);
						}}
						onmouseenter={() => (hoveredId = m.character?.id ?? null)}
						onmouseleave={() => (hoveredId = null)}
					>
						<img
							src={m.insetUrl ?? m.avatarUrl}
							alt=""
							class="absolute inset-0 h-full w-full object-cover object-top"
							onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
						/>
						<span
							class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent px-1 pt-5 pb-1.5"
						>
							<span
								class="block truncate text-center text-xs leading-tight font-semibold"
								style="color: var(--class-color);">{m.character?.name}</span
							>
						</span>
					</div>
				{/each}
			</div>
		{/if}

		<div
			class="flex items-center justify-between gap-3 border-t border-border-faint/60 bg-black/30 px-4 py-2.5"
		>
			<p class="mb-0 text-xs text-orb-muted tabular-nums">
				{sortedMembers.length ? (safePage - 1) * rosterPageSize + 1 : 0}–{Math.min(
					safePage * rosterPageSize,
					sortedMembers.length
				)} of {sortedMembers.length}
				{showInactive ? 'members' : 'active members'}
			</p>
			{@render pager()}
		</div>
	</div>
</section>

<style>
	.roster-frame {
		background: linear-gradient(to bottom, rgba(2, 10, 20, 0.85), rgba(4, 20, 40, 0.55));
		box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6);
	}

	/* Rows light up in the character's class color, like the alts and character panels */
	.roster-row {
		position: relative;
		border-bottom: 1px solid color-mix(in srgb, var(--orb-highlight) 7%, transparent);
		transition: background-color 150ms ease;
	}

	.roster-row::before {
		content: '';
		position: absolute;
		inset: 0 auto 0 0;
		width: 2px;
		background: var(--class-color);
		opacity: 0;
		transition: opacity 150ms ease;
	}

	.roster-row:hover,
	.roster-row.hovered,
	.roster-row:focus-visible {
		outline: none;
		background: linear-gradient(
			to right,
			color-mix(in srgb, var(--class-color) 14%, transparent),
			transparent 60%
		);
	}

	.roster-row:hover::before,
	.roster-row.hovered::before,
	.roster-row:focus-visible::before {
		opacity: 1;
	}

	.avatar {
		border: 1px solid color-mix(in srgb, var(--class-color) 70%, #000);
		box-shadow: 0 0 6px color-mix(in srgb, var(--class-color) 25%, transparent);
	}

	.num {
		color: var(--color-orb-muted);
		font-size: 0.75rem;
		font-variant-numeric: tabular-nums;
	}

	/* Item level in a small hexagon edged in the class color, as on the character panel */
	.ilvl {
		width: 2.1rem;
		height: 2.35rem;
		clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
		background: color-mix(in srgb, var(--class-color) 85%, #000);
		color: #fff;
	}

	.ilvl::before {
		content: '';
		position: absolute;
		inset: 1.5px;
		clip-path: inherit;
		background: radial-gradient(
			circle at 50% 30%,
			color-mix(in srgb, var(--class-color) 35%, #000) 0%,
			#05070c 80%
		);
	}

	.alt-chip {
		border: 1px solid color-mix(in srgb, var(--orb-highlight) 10%, transparent);
		border-left: 2px solid var(--class-color);
		background: rgba(0, 0, 0, 0.35);
		transition: background-color 150ms ease;
	}

	.alt-chip:hover {
		background: color-mix(in srgb, var(--class-color) 12%, rgba(0, 0, 0, 0.35));
	}

	.portrait {
		transition: box-shadow 150ms ease;
	}

	.portrait img {
		opacity: 0.8;
		transition:
			opacity 200ms ease,
			transform 300ms ease;
	}

	.portrait:hover img,
	.portrait.hovered img {
		opacity: 1;
		transform: scale(1.04);
	}

	.portrait:hover,
	.portrait.hovered,
	.portrait:focus-visible {
		z-index: 1;
		outline: none;
		box-shadow:
			inset 0 0 0 2px var(--class-color),
			0 0 18px color-mix(in srgb, var(--class-color) 30%, transparent);
	}
</style>
