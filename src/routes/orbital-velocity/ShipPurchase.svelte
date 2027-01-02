<script module lang="ts">
	/** Buying a ship and keeping the one that's flown, or trading that one in. */
	export type Purchase = 'keep' | 'replace';
</script>

<script lang="ts">
	import { cantCarry, cantSell, FLEET } from '$lib/data/orbitalVelocity/hangar';
	import { newShip } from '$lib/data/orbitalVelocity/pilotSave';
	import { SHOP, tradeInOf } from '$lib/data/orbitalVelocity/prices';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { PilotHoldings, SavedShip, ShipClass } from '$lib/types/orbitalVelocity';
	import Costs from './ui/Costs.svelte';
	import GameWindow from './ui/GameWindow.svelte';

	interface Props {
		ship: ShipClass;
		/** The pilot's own ship. */
		own: SavedShip;
		holdings: PilotHoldings;
		/** What the yard asks for the ship. */
		price: number;
		/** The pilot can't own any more ships. */
		full: boolean;
		freeShops: boolean;
		ways: Purchase[];
		onbuy: (way: Purchase) => void;
		/** Esc is the caller's to handle. */
		onclose: () => void;
	}

	let { ship, own, holdings, price, full, freeShops, ways, onbuy, onclose }: Props = $props();

	let yours = $derived(SHIPS[own.shipClass].name.toLowerCase());
	let unwanted = $derived(cantSell(own));
	let tradeIn = $derived(tradeInOf(own, holdings.deals));
	let fresh = $derived(newShip(ship.id));
	let load = $derived(cantCarry(holdings, fresh));

	let choices = $derived(
		(unwanted ? (['keep'] as const) : ways).map((way) => {
			const keeps = way === 'keep';
			const cost = keeps ? price : price - tradeIn;
			return {
				way,
				keeps,
				cost,
				title: keeps ? `Buy and keep your ${yours}` : `Replace your ${yours}`,
				button: keeps ? 'Buy' : 'Replace',
				cant: keeps && full ? `You own ${FLEET.most} ships, and can’t own more` : load,
				poor: cost > holdings.credits && !freeShops
			};
		})
	);
</script>

<div
	role="dialog"
	aria-modal="true"
	aria-label="Purchase the {ship.name}"
	tabindex="-1"
	class="outline-none [--game-panel:var(--orb-bg-deep)] [--game-scrim:rgb(0_0_0/0.65)]"
	{@attach (node) => node.focus({ preventScroll: true })}
>
	<GameWindow title={ship.name} kicker="Purchase" size="small" {onclose} {actions}>
		<div class={['grid gap-3', choices.length > 1 && 'sm:grid-cols-2']}>
			{#each choices as { way, keeps, title, cost, button, cant, poor }, at (way)}
				<div class="game-item flex flex-col gap-3">
					<h3 class="game-text text-lg!">{title}</h3>
					<Costs
						lines={[
							{ label: ship.name, amount: price },
							...(keeps ? [] : [{ label: `Your ${yours}`, amount: -tradeIn }])
						]}
						{cost}
						credits={holdings.credits}
						{freeShops}
					/>
					<p class="m-0 text-sm text-orb-muted">
						{#if keeps}
							Your {yours} stays at this yard until you come back for it.
						{:else}
							The yard takes your {yours} and everything on it, for {Math.round(
								SHOP.tradeIn * 100
							)}% of what it all cost.
						{/if}
					</p>
					<div class="mt-auto flex flex-col gap-2">
						{#if cant}
							<p class="m-0 text-sm text-(--orb-warning)">{cant}.</p>
						{/if}
						<button
							class={['w-full', at ? 'game-btn-secondary' : 'game-btn-primary']}
							disabled={!!cant || poor}
							onclick={() => onbuy(way)}>{button}</button
						>
					</div>
				</div>
			{/each}
		</div>
		{#if unwanted}
			<p class="m-0 text-sm text-orb-muted">{unwanted}, so you can’t trade it in.</p>
		{/if}
		{#if fresh.mounts.some(Boolean)}
			<p class="m-0 text-sm text-orb-muted">The {ship.name} comes with its own weapons.</p>
		{/if}
	</GameWindow>
</div>

{#snippet actions()}
	<button class="game-btn-secondary" onclick={onclose}>Cancel</button>
{/snippet}
