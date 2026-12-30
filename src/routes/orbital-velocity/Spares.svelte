<script lang="ts">
	import { OUTFITS, spareMass } from '$lib/data/orbitalVelocity/outfits';
	import { sameSpare, spareName, stacked, storedAt } from '$lib/data/orbitalVelocity/spares';
	import { WEAPON_EDITIONS } from '$lib/data/orbitalVelocity/weapons';
	import type {
		OutfitId,
		PilotHoldings,
		SavedShip,
		SystemObject
	} from '$lib/types/orbitalVelocity';
	import OutfitPicture from './OutfitPicture.svelte';
	import { letterOf, type PlacedSpare } from './outfitting';
	import Segmented from './ui/Segmented.svelte';
	import ShowRail from './ui/ShowRail.svelte';

	interface Props {
		ship: SavedShip;
		port: SystemObject;
		holdings: PilotHoldings;
		picked: PlacedSpare | null;
		/** Whether something is listed, and what the listed things are, such as "sensors". */
		lists: (id: OutfitId) => boolean;
		things: string;
		onpick: (spare: PlacedSpare) => void;
		onshop: () => void;
		/** The pointer went down on one, which may be the start of dragging it. */
		ondown: (event: PointerEvent, spare: PlacedSpare) => void;
		onmenu: (event: MouseEvent, spare: PlacedSpare) => void;
	}

	let { ship, port, holdings, picked, lists, things, onpick, onshop, ondown, onmenu }: Props =
		$props();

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
				stacked(from === 'hold' ? holdings.spares : storedAt(holdings.storage, port.id))
					.filter(({ spare }) => lists(spare.id))
					.map(({ spare, count }) => ({
						id: `${from}:${spare.id}:${spare.edition ?? ''}`,
						name: spareName(spare),
						spare,
						from,
						count
					}))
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
<div class={['flex flex-col', windowHeight >= TALL ? 'h-39' : 'h-14']}>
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
		<div
			class={[
				'empty flex flex-1 items-center justify-center gap-x-4 gap-y-3',
				windowHeight >= TALL && 'flex-col'
			]}
		>
			<p class="game-text m-0 text-center text-orb-muted">
				No {things} in {filter === 'hold'
					? 'your hold'
					: filter === 'port'
						? 'storage here'
						: 'storage'}
			</p>
			<button class="game-btn-secondary game-btn-small" onclick={onshop}>Go to the shop</button>
		</div>
	{/if}
</div>

<style>
	.empty {
		background: color-mix(in srgb, var(--orb-highlight) 6%, transparent);
	}
</style>
