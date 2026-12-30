<script module lang="ts">
	import type { OutfitId, ShipFit } from '$lib/types/orbitalVelocity';

	/** The index of the place that isn't on the ship: the pilot's storage at the port. */
	export const STORAGE = -2;

	/** One way to buy something: for a hardpoint, for inside the ship, or to keep in storage. */
	export interface OutfitPlace {
		/** The hardpoint's index, -1 for what goes inside, or `STORAGE`. */
		index: number;
		name: string;
		/** What's there now, and what they give for it. */
		holds: { id: OutfitId; name: string; resale: number } | null;
		/** The ship with it on, or null for storage. */
		next: ShipFit | null;
		/** What the item costs there, before what's given for the old one. */
		price: number;
		cost: number;
		/** Tons of upgrades on the ship afterwards. */
		used: number;
		/** Why it can't go there, or null if it can. */
		cant: string | null;
	}
</script>

<script lang="ts">
	import type { Outfit } from '$lib/types/orbitalVelocity';
	import { ownedWhere, type Owned } from './outfitting';
	import Blocks from './ui/Blocks.svelte';
	import Costs from './ui/Costs.svelte';
	import GameWindow from './ui/GameWindow.svelte';

	const BLOCKS = 20;

	interface Props {
		item: Outfit;
		/** The outfitter's tab where it's fitted. */
		tab: string;
		places: OutfitPlace[];
		/** The ones the pilot has already. */
		owns: Owned;
		/** The index of the place that's picked. */
		picked: number;
		/** Tons of upgrades on the ship now, and how many it has room for. */
		used: number;
		space: number;
		credits: number;
		freeShops: boolean;
		onpick: (index: number) => void;
		onbuy: (place: OutfitPlace) => void;
		/** Esc is the caller's to handle. */
		onclose: () => void;
	}

	let {
		item,
		tab,
		places,
		owns,
		picked,
		used,
		space,
		credits,
		freeShops,
		onpick,
		onbuy,
		onclose
	}: Props = $props();

	let place = $derived(places.find(({ index }) => index === picked) ?? places[0]);
	let poor = $derived(place.cost > credits && !freeShops);
	let old = $derived(place.holds?.name.toLowerCase());

	const blocks = (tons: number) =>
		space ? Math.min(BLOCKS, Math.ceil((tons / space) * BLOCKS)) : 0;
</script>

<div
	role="dialog"
	aria-modal="true"
	aria-label="Purchase the {item.name}"
	tabindex="-1"
	class="outline-none [--game-panel:var(--orb-bg-deep)] [--game-scrim:rgb(0_0_0/0.65)]"
	{@attach (node) => node.focus({ preventScroll: true })}
>
	<GameWindow title={item.name} kicker="Purchase" size="small" {onclose} {actions}>
		{#if owns.count}
			<div class="game-item owned">
				<p class="game-text m-0 text-lg text-white">
					You already own {owns.count} of these: {ownedWhere(owns, true)}.
				</p>
				{#if !item.mount}
					<p class="m-0 text-white">
						A ship only takes one, so another would just be a spare on this one.
					</p>
				{/if}
			</div>
		{/if}
		{#if places.length > 1}
			<h3 class="game-heading">Where does it go?</h3>
			<div class="grid gap-1.5 sm:grid-cols-2" role="group" aria-label="Where does it go?">
				{#each places as { index, name, holds } (index)}
					<button
						class="game-tile"
						aria-pressed={index === place.index}
						onclick={() => onpick(index)}
					>
						<span class="w-18 shrink-0 text-sm opacity-80">{name}</span>
						<span class="min-w-0 flex-1 truncate">
							{holds?.name ??
								(index === STORAGE ? 'Fit it later' : index < 0 ? 'Fit it now' : 'Empty')}
						</span>
					</button>
				{/each}
			</div>
		{/if}
		<div class="game-item flex flex-col gap-3">
			<h3 class="game-text text-lg!">
				{old
					? `Replace your ${old}`
					: place.index < 0
						? place.next
							? 'Buy and fit'
							: 'Buy to storage'
						: `Buy for ${place.name.toLowerCase()}`}
			</h3>
			<Costs
				lines={[
					{ label: item.name, amount: place.price },
					...(place.holds ? [{ label: `Your ${old}`, amount: -place.holds.resale }] : [])
				]}
				cost={place.cost}
				{credits}
				{freeShops}
			/>
			{#if place.used !== used}
				<div class="flex flex-col gap-1.5">
					<div class="flex items-baseline justify-between">
						<span class="game-label">Upgrade space</span>
						<span class="text-white tabular-nums">{place.used} of {space} t</span>
					</div>
					<Blocks lit={blocks(place.used)} was={blocks(used)} of={BLOCKS} />
				</div>
			{/if}
			{#if old}
				<p class="m-0 text-sm text-orb-muted">
					The outfitter takes your {old}. To keep it, buy this to storage, then swap them on the
					{tab} tab.
				</p>
			{/if}
			{#if !place.next}
				<p class="m-0 text-sm text-orb-muted">
					It stays at this port for free. You can put it on under {tab}, at the top of the
					outfitter.
				</p>
			{/if}
			{#if place.cant}
				<p class="m-0 text-sm text-(--orb-warning)">{place.cant}.</p>
			{/if}
		</div>
	</GameWindow>
</div>

{#snippet actions()}
	<button class="game-btn-secondary" onclick={onclose}>Cancel</button>
	<button class="game-btn-primary" disabled={!!place.cant || poor} onclick={() => onbuy(place)}>
		{old ? 'Replace' : owns.count ? 'Buy another' : 'Buy'}
	</button>
{/snippet}

<style>
	.owned {
		border-color: var(--orb-highlight);
		background: var(--game-lit-strong);
	}
</style>
