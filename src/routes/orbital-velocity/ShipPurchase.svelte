<script module lang="ts">
	/** Buying a ship and keeping the one that's flown, or trading that one in. */
	export type Purchase = 'keep' | 'replace';
</script>

<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { cantCarry, FLEET } from '$lib/data/orbitalVelocity/hangar';
	import { newShip } from '$lib/data/orbitalVelocity/pilotSave';
	import { SHOP, tradeInOf } from '$lib/data/orbitalVelocity/prices';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import type { PilotHoldings, SavedShip, ShipClass } from '$lib/types/orbitalVelocity';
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
	let tradeIn = $derived(tradeInOf(own));
	let fresh = $derived(newShip(ship.id));
	let load = $derived(cantCarry(holdings, fresh));

	let choices = $derived(
		ways.map((way) => {
			const keeps = way === 'keep';
			const cost = keeps ? price : price - tradeIn;
			const left = holdings.credits - cost;
			return {
				way,
				keeps,
				cost,
				left,
				title: keeps ? `Buy and keep your ${yours}` : `Replace your ${yours}`,
				button: keeps ? 'Buy' : 'Replace',
				cant: keeps && full ? `You own ${FLEET.most} ships, and can’t own more` : load,
				poor: left < 0 && !freeShops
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
			{#each choices as { way, keeps, title, cost, left, button, cant, poor }, at (way)}
				<div class="game-item flex flex-col gap-3">
					<h3 class="game-text text-lg!">{title}</h3>
					<dl class="costs m-0 tabular-nums">
						<dt>{ship.name}</dt>
						<dd class={{ loss: !keeps }}>{keeps ? '' : '−'}{formatCredits(price)}</dd>
						{#if !keeps}
							<dt>Your {yours}</dt>
							<dd class="gain">+{formatCredits(tradeIn)}</dd>
						{/if}
						<dt class="total">{cost < 0 ? 'They pay you' : 'You pay'}</dt>
						<dd class={['total text-xl leading-tight', cost < 0 ? 'gain' : 'loss']}>
							{formatCredits(Math.abs(cost))}
						</dd>
						{#if poor}
							<dt class="loss">You’re short</dt>
							<dd class="loss">{formatCredits(-left)}</dd>
						{:else}
							<dt>Left after</dt>
							<dd>{formatCredits(Math.max(0, left))}</dd>
						{/if}
					</dl>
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
		{#if fresh.mounts.some(Boolean)}
			<p class="m-0 text-sm text-orb-muted">The {ship.name} comes with its own weapons.</p>
		{/if}
	</GameWindow>
</div>

{#snippet actions()}
	<button class="game-btn-secondary" onclick={onclose}>Cancel</button>
{/snippet}

<style>
	.costs {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: baseline;
		gap: 0.25rem 0;
	}

	.costs dt {
		color: var(--orb-muted);
	}

	.costs dd {
		margin: 0;
		padding-left: 1rem;
		color: white;
		text-align: right;
	}

	.costs .total {
		margin-top: 0.25rem;
		padding-top: 0.375rem;
		border-top: 1px solid var(--orb-border-faint);
		align-self: stretch;
		color: white;
	}

	.costs .gain {
		color: var(--orb-success-muted);
	}

	.costs .loss {
		color: var(--orb-danger-muted);
	}
</style>
