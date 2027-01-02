<script lang="ts">
	import { CAREERS, careerShips } from '$lib/data/orbitalVelocity/careers';
	import type { CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { shipPrice } from '$lib/data/orbitalVelocity/prices';
	import { OPEN_TIERS } from '$lib/data/orbitalVelocity/shipCareers';
	import { tierOf } from '$lib/data/orbitalVelocity/ships';
	import type { ShipClassId } from '$lib/types/orbitalVelocity';
	import CodexBrowser from './CodexBrowser.svelte';
	import CodexCards from './CodexCards.svelte';
	import ClassBuffs from './ui/ClassBuffs.svelte';
	import Segmented from './ui/Segmented.svelte';

	interface Props {
		section: CodexSection;
		sort: 'size' | 'class';
		display: 'cards' | 'lineup';
		/** The ship last opened from the lineup, which it opens at again. */
		from: ShipClassId | null;
		admin: boolean;
		onopen: (page: CodexPage) => void;
	}

	let {
		section,
		sort = $bindable(),
		display = $bindable(),
		from = $bindable(),
		admin,
		onopen
	}: Props = $props();

	const SORTS = [
		{ id: 'class', label: 'Sort by class' },
		{ id: 'size', label: 'Sort by size' }
	] as const;
	const DISPLAYS = [
		{ id: 'cards', label: 'Cards' },
		{ id: 'lineup', label: '3D lineup' }
	] as const;
	const TIERS = [1, 2, 3, 4, 5, 6];
	/** Its ships are all for starting out, so their tiers aren't shown. */
	const UNTIERED = 'nomad';

	let special = $state(false);
	const view = $derived(
		special && admin ? 'special' : sort === 'class' ? 'careers' : 'regular'
	);

	const classes = $derived(
		CAREERS.map((career) => {
			const own = careerShips(career);
			const ships = own
				.toSorted((a, b) => shipPrice(a.id) - shipPrice(b.id))
				.flatMap((ship) => {
					const entry = section.entries.find(({ id }) => id === ship.id);
					return entry ? { section: section.id, entry, tier: tierOf(ship) } : [];
				});
			return {
				id: career.id,
				name: career.name,
				best: own.at(-1)?.id,
				ships,
				tiers: TIERS.map((tier) => ({
					tier,
					ships: ships.filter((ship) => ship.tier === tier)
				}))
			};
		})
	);
	const others = $derived.by(() => {
		const placed = new Set(
			classes.flatMap(({ ships }) => ships.map(({ entry }) => entry))
		);
		const rest = section.entries
			.filter((entry) => !placed.has(entry))
			.map((entry) => ({ section: section.id, entry }));
		return [
			{ name: 'No class', ships: rest.filter(({ entry }) => !entry.secret) },
			{ name: 'Special ships', ships: rest.filter(({ entry }) => entry.secret) }
		].filter(({ ships }) => ships.length);
	});
</script>

<div class={['flex flex-col gap-5', display === 'lineup' && 'h-full']}>
	<div class="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
		<Segmented
			label="Sort ships"
			options={SORTS}
			value={sort}
			onpick={(id) => {
				sort = id;
				special = false;
				from = null;
			}}
		/>
		<div class="flex items-center gap-3">
			<span class="game-label" aria-hidden="true">Display as</span>
			<Segmented
				label="Display as"
				options={DISPLAYS}
				value={display}
				onpick={(id) => {
					display = id;
					from = null;
				}}
			/>
		</div>
	</div>
	{#if display === 'lineup'}
		<div class="relative isolate min-h-112 flex-1 border border-(--orb-border-faint)">
			{#await import('./ShipLineup.svelte')}
				<p class="game-empty">Loading…</p>
			{:then { default: ShipLineup }}
				{#key `${view}:${admin}`}
					<ShipLineup
						cover={null}
						{admin}
						{view}
						{from}
						onview={admin
							? (next) => {
									special = next === 'special';
									from = null;
								}
							: undefined}
						onread={(id) => {
							from = id;
							onopen({ section: section.id, id });
						}}
					/>
				{/key}
			{:catch}
				<p class="game-empty">The ships didn’t load. Check your connection and try again.</p>
			{/await}
		</div>
	{:else if sort === 'size'}
		<CodexBrowser {section} {onopen} />
	{:else}
		<p class="m-0 max-w-4xl text-lg text-orb-muted">
			Apart from Nomads, the ships of each class go up in tiers, from 1 to {TIERS.length}. A higher
			tier is a better ship for the same kind of work. You’ll see fewer of them around, and it takes
			a more advanced shipyard to sell them. Ships up to tier {OPEN_TIERS} never need a license.
		</p>
		{#each classes as { id, name, best, ships: own, tiers } (id)}
			<section class="class m-0 flex flex-col gap-3">
				<div class="game-heading">
					<h3 class="m-0">
						<button
							class="link"
							title="Read about this class"
							onclick={() => onopen({ section: 'classes', id })}
						>
							{name}
							<svg viewBox="0 0 24 24" class="size-5" aria-hidden="true">
								<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.5" />
							</svg>
						</button>
					</h3>
					{#if best}
						<div class="tracking-normal normal-case">
							<ClassBuffs ship={best} iconsOnly />
						</div>
					{/if}
				</div>
				{#if id === UNTIERED}
					<div class="untiered">
						<CodexCards label={name} entries={own} framed {onopen} />
					</div>
				{:else}
					<div class="tiers grid gap-x-2 gap-y-4">
						{#each tiers as { tier, ships } (tier)}
							<div
								class={['tier min-w-0', !ships.length && 'vacant']}
								style:--tier="var(--game-tier-{tier})"
							>
								<h4 class="name game-text m-0">Tier {tier}</h4>
								{#if ships.length}
									<div class={['stack', ships.length === 2 && 'pair', ships.length > 2 && 'many']}>
										<CodexCards label="{name}, tier {tier}" entries={ships} framed {onopen} />
									</div>
								{:else}
									<p class="none m-0 text-sm text-orb-subtle">None</p>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</section>
		{/each}
		{#each others as { name, ships } (name)}
			<section class="m-0 flex flex-col gap-3">
				<h3 class="game-heading m-0">{name}</h3>
				<CodexCards label={name} entries={ships} framed {onopen} />
			</section>
		{/each}
	{/if}
</div>

<style>
	.class {
		container-type: inline-size;
	}

	.link {
		display: inline-flex;
		min-height: 0;
		align-items: center;
		gap: 0.375rem;
		border: 0;
		background: none;
		padding: 0;
		color: var(--game-heading);
		font-family: var(--font-display);
		font-size: 1.75rem;
		letter-spacing: 0.06em;
		line-height: 1.1;
		text-align: left;
		text-transform: uppercase;
	}

	.link:is(:hover, :focus-visible) {
		outline: none;
		color: white;
	}

	.tiers,
	.untiered > :global(ul) {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}

	.untiered :global(.tier) {
		display: none;
	}

	.tier {
		display: flex;
		flex-direction: column;
		container-type: inline-size;
	}

	.name {
		margin-bottom: 0.5rem;
		border-bottom: 2px solid var(--tier);
		padding-bottom: 0.25rem;
		color: var(--tier);
		font-size: 1rem;
		line-height: 1.25;
	}

	.vacant .name {
		opacity: 0.45;
	}

	.stack > :global(ul) {
		grid-template-columns: minmax(0, 1fr);
	}

	/* Two ships in a tier are wide, low cards that are as tall together as the card beside them. */
	.pair {
		position: relative;
		min-height: 13.5rem;
		flex: 1;
	}

	.pair > :global(ul) {
		position: absolute;
		inset: 0;
		grid-auto-rows: minmax(0, 1fr);
	}

	.pair :global(.game-tile) {
		height: 100%;
		justify-content: flex-end;
		overflow: hidden;
	}

	.pair :global(.game-tile > img) {
		position: absolute;
		top: 50%;
		right: 6%;
		width: 68%;
		margin: 0;
		translate: 0 -50%;
	}

	.pair :global(.heading) {
		font-size: max(1.3125rem, 10cqi);
	}

	.pair :global(.figures) {
		font-size: max(1rem, 7.5cqi);
	}

	.pair :global(.tier) {
		font-size: max(1.0625rem, 9cqi);
	}

	.pair :global(.backdrop) {
		font-size: max(1.875rem, 17cqi);
	}

	.none {
		display: flex;
		aspect-ratio: 10 / 11;
		align-items: center;
		justify-content: center;
		border: 1px dashed var(--orb-border-faint);
	}

	@container (width < 56rem) {
		.vacant {
			display: none;
		}
	}

	@container (width >= 30rem) {
		.tiers,
		.untiered > :global(ul) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}

	@container (width >= 56rem) {
		.tiers,
		.untiered > :global(ul) {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}

	/* More than two sit side by side, so the row stays about as tall as the others. */
	@container (width >= 13rem) {
		.many > :global(ul) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
