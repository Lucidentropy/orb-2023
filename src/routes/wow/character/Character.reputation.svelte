<script lang="ts">
	import { WOW_REPUTATION_CATEGORIES, type WowFactionBranch } from '$lib/data/wow/reputation';
	import type { WowReputation } from '$lib/types/wow';
	import { editionForRealm } from '$lib/wow/characters';

	let { realm, name }: { realm: string; name: string } = $props();
	let reputations = $state<WowReputation[]>([]);
	let loading = $state(true);
	let error = $state('');
	let retry = $state(0);
	let query = $state('');

	const numbers = new Intl.NumberFormat('en-US');
	const queryText = $derived(query.trim().toLowerCase());

	interface FactionRow {
		id: number;
		name: string;
		reputation?: WowReputation;
		children: FactionRow[];
	}

	const visible = $derived.by(() => {
		const remaining = new Map(reputations.map((rep) => [rep.faction.id, rep]));
		const categories = WOW_REPUTATION_CATEGORIES[editionForRealm(realm).id];
		const matches = (name: string) => name.toLowerCase().includes(queryText);

		function factionRows(factions: WowFactionBranch[], showAll: boolean): FactionRow[] {
			return factions.flatMap((branch) => {
				const id = typeof branch === 'number' ? branch : branch.id;
				const rep = remaining.get(id);
				remaining.delete(id);

				const name = rep?.faction.name ?? (typeof branch === 'number' ? '' : branch.name);
				const showBranch = showAll || matches(name);
				const children = typeof branch === 'number' ? [] : factionRows(branch.children, showBranch);
				if (!children.length && (!rep || !showBranch)) return [];
				return [{ id, name, reputation: rep, children }];
			});
		}

		const grouped = categories.map(({ name, factions }) => ({
			name,
			entries: factionRows(factions, matches(name))
		}));
		grouped.push({
			name: 'Other',
			entries: [...remaining.values()]
				.filter(({ faction }) => matches('Other') || matches(faction.name))
				.sort((a, b) => a.faction.name.localeCompare(b.faction.name))
				.map((rep) => ({ ...rep.faction, reputation: rep, children: [] }))
		});
		return grouped.filter(({ entries }) => entries.length > 0);
	});

	$effect(() => {
		void retry;
		if (!realm || !name) return;
		const ctrl = new AbortController();
		loading = true;
		error = '';
		const params = new URLSearchParams({ realm, name });

		void (async () => {
			try {
				const res = await fetch(`/api/wow/character/reputation?${params}`, { signal: ctrl.signal });
				const body: { reputations?: WowReputation[]; message?: string } = await res.json();
				if (!res.ok || !body.reputations)
					throw new Error(body.message || 'Could not load reputation.');
				if (ctrl.signal.aborted) return;
				reputations = body.reputations;
			} catch (err) {
				if (!ctrl.signal.aborted)
					error = err instanceof Error ? err.message : 'Could not load reputation.';
			} finally {
				if (!ctrl.signal.aborted) loading = false;
			}
		})();
		return () => ctrl.abort();
	});
</script>

{#snippet progress(label: string, value: number, max: number)}
	{#if max > 0}
		{@const current = Math.max(0, Math.min(value, max))}
		<div
			class="rep-bar"
			role="progressbar"
			aria-label={label}
			aria-valuemin={0}
			aria-valuenow={current}
			aria-valuemax={max}
		>
			<div class="rep-fill" style:width={`${(current / max) * 100}%`}></div>
			<span class="rep-value">{numbers.format(value)} / {numbers.format(max)}</span>
		</div>
	{:else}
		<div class="rep-bar" aria-hidden="true"><div class="rep-fill w-full"></div></div>
	{/if}
{/snippet}

{#snippet factionList(entries: FactionRow[], depth: number)}
	<ul class="m-0 list-none divide-y divide-border-faint/25 p-0">
		{#each entries as { id, name, reputation, children } (id)}
			<li style:--faction-depth={depth}>
				{#if reputation}
					{@const { standing, paragon } = reputation}
					{@const showParagon = paragon && paragon.max > 0}
					{@const bar = showParagon ? paragon : standing}
					{@const label = showParagon ? 'Paragon' : standing.name}
					<div class="rep-row py-2" data-standing={label}>
						<span class="rep-faction text-sm font-medium text-white">{name}</span>
						<span class="rep-standing text-xs text-orb-highlight">{label}</span>
						{@render progress(
							`${name} ${showParagon ? 'Paragon' : 'standing'}`,
							bar.value,
							bar.max
						)}
					</div>
				{:else}
					<p class="rep-faction mb-0 py-2 text-sm font-semibold text-orb-muted">{name}</p>
				{/if}
				{#if children.length}
					{@render factionList(children, depth + 1)}
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#if loading}
	<p class="mb-0 p-5 text-xs uppercase tracking-widest text-orb-subtle" role="status">
		Loading reputation...
	</p>
{:else if error}
	<div class="flex flex-col items-start gap-3 p-5">
		<p class="mb-0 text-sm text-danger-muted" role="alert">{error}</p>
		<button type="button" class="btn-primary text-xs" onclick={() => retry++}>Retry</button>
	</div>
{:else if !reputations.length}
	<p class="mb-0 p-5 text-sm text-orb-muted">
		Battle.net has no reputation standings for this character.
	</p>
{:else}
	<div class="reputation p-4 md:p-5">
		<div class="mb-4 flex flex-wrap items-center justify-between gap-3">
			<p class="mb-0 text-sm text-orb-muted">
				{numbers.format(reputations.length)}
				{reputations.length === 1 ? 'faction' : 'factions'}
			</p>
			<label class="sr-only" for="reputation-search">Search factions or categories</label>
			<input
				id="reputation-search"
				type="search"
				class="field-input w-full sm:w-56"
				placeholder="Search factions or categories..."
				bind:value={query}
			/>
		</div>
		{#if visible.length}
			<div class="space-y-5">
				{#each visible as group (group.name)}
					<section class="border-t border-border-faint/50 pt-3">
						<h2 class="mb-2 text-xs font-bold tracking-wider text-orb-highlight uppercase">
							{group.name}
						</h2>
						{@render factionList(group.entries, 0)}
					</section>
				{/each}
			</div>
		{:else}
			<p class="mb-0 py-3 text-sm text-orb-muted" role="status">No factions match your search.</p>
		{/if}
	</div>
{/if}

<style>
	.reputation {
		container-type: inline-size;
	}
	.rep-row {
		--rep-fill: #347caa;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0.25rem 0.75rem;
	}
	.rep-row[data-standing='Hated'],
	.rep-row[data-standing='Hostile'],
	.rep-row[data-standing='Unfriendly'] {
		--rep-fill: #aa5154;
	}
	.rep-row[data-standing='Neutral'] {
		--rep-fill: #9c793c;
	}
	.rep-row[data-standing='Friendly'],
	.rep-row[data-standing='Honored'],
	.rep-row[data-standing='Revered'],
	.rep-row[data-standing='Exalted'] {
		--rep-fill: #387958;
	}
	.rep-row[data-standing='Paragon'] {
		--rep-fill: #7760a8;
	}
	.rep-faction {
		padding-inline-start: calc(var(--faction-depth, 0) * 1.5rem);
	}
	.rep-standing {
		text-align: right;
	}
	.rep-bar {
		position: relative;
		grid-column: 1 / -1;
		min-height: 1.125rem;
		overflow: hidden;
		border: 1px solid var(--orb-border);
		border-radius: 0.2rem;
		background: rgb(0 0 0 / 45%);
	}
	.rep-fill {
		position: absolute;
		inset: 0 auto 0 0;
		background: var(--rep-fill);
	}
	.rep-value {
		position: relative;
		display: block;
		padding-inline: 0.4rem;
		color: white;
		font-size: 0.68rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		text-shadow: 0 1px 2px black;
	}
	@container (min-width: 32rem) {
		.rep-row {
			grid-template-columns: minmax(0, 4fr) minmax(0, 5fr) minmax(6rem, 2fr);
		}
		.rep-bar {
			grid-area: 1 / 2;
		}
		.rep-standing {
			grid-area: 1 / 3;
			text-align: left;
		}
	}
</style>
