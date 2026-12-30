<script lang="ts">
	import { OUTFITS, spareMass } from '$lib/data/orbitalVelocity/outfits';
	import { sameSpare, spareName, stacked, storedAt } from '$lib/data/orbitalVelocity/spares';
	import { WEAPON_EDITIONS } from '$lib/data/orbitalVelocity/weapons';
	import type { PilotHoldings, SavedShip, SystemObject } from '$lib/types/orbitalVelocity';
	import OutfitPicture from './OutfitPicture.svelte';
	import { letterOf, type PlacedSpare } from './outfitting';
	import Segmented from './ui/Segmented.svelte';
	import ShowRail from './ui/ShowRail.svelte';

	interface Props {
		ship: SavedShip;
		port: SystemObject;
		holdings: PilotHoldings;
		picked: PlacedSpare | null;
		onpick: (spare: PlacedSpare) => void;
		onshop: () => void;
		/** The pointer went down on one, which may be the start of dragging it. */
		ondown: (event: PointerEvent, spare: PlacedSpare) => void;
		onmenu: (event: MouseEvent, spare: PlacedSpare) => void;
	}

	let { ship, port, holdings, picked, onpick, onshop, ondown, onmenu }: Props = $props();

	/** The least height of the window that has room for large cards, in pixels. */
	const TALL = 820;
	const FILTERS = [
		{ id: 'all', label: 'All' },
		{ id: 'port', label: 'Stored here' },
		{ id: 'hold', label: 'In your hold' }
	] as const;

	let filter = $state<(typeof FILTERS)[number]['id']>('all');
	let windowHeight = $state(TALL);

	let gear = $derived(
		(['port', 'hold'] as const)
			.filter((from) => filter === 'all' || filter === from)
			.flatMap((from) =>
				stacked(from === 'hold' ? holdings.spares : storedAt(holdings.storage, port.id)).map(
					({ spare, count }) => ({
						id: `${from}:${spare.id}:${spare.edition ?? ''}`,
						name: spareName(spare),
						spare,
						from,
						count
					})
				)
			)
	);
	let on = $derived(
		gear.find(({ spare, from }) => picked?.from === from && sameSpare(picked.spare, spare))
	);
</script>

<svelte:window bind:innerHeight={windowHeight} />

<div class="flex items-center gap-x-4 gap-y-2 max-sm:flex-wrap">
	<h3 class="game-heading m-0! flex-1 whitespace-nowrap">Your gear</h3>
	<Segmented label="Where it is" options={FILTERS} value={filter} onpick={(id) => (filter = id)} />
</div>
{#if gear.length}
	<ShowRail
		large={windowHeight >= TALL}
		compact={windowHeight < TALL}
		items={gear}
		picked={on?.id ?? ''}
		label="Your gear"
		corner={({ spare }) => letterOf(OUTFITS[spare.id])}
		badge={({ count }) => ({ count: count > 1 ? count : 0, label: `${count} of these` })}
		tag={({ spare }) => (spare.edition ? WEAPON_EDITIONS[spare.edition].name : '')}
		{onpick}
		{ondown}
		{onmenu}
	>
		{#snippet art({ spare })}
			<OutfitPicture outfit={OUTFITS[spare.id]} {ship} class="size-full" />
		{/snippet}
		{#snippet note({ spare, from })}
			{from === 'port' ? 'Stored here' : 'In your hold'} · {spareMass(spare)} t
		{/snippet}
	</ShowRail>
{:else}
	<div class="flex flex-wrap items-center gap-x-4 gap-y-2">
		<p class="m-0 text-orb-highlight">
			{filter === 'hold'
				? 'There’s no equipment in your hold. Ships you board often have some.'
				: 'Nothing here yet. Buy something to storage, or drag something off your ship. It’s free.'}
		</p>
		<button class="game-btn-secondary game-btn-small" onclick={onshop}>Go to the shop</button>
	</div>
{/if}
