<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { OUTFITS, spareMass } from '$lib/data/orbitalVelocity/outfits';
	import {
		spareName,
		spareResale,
		stacked,
		storedAt,
		storeName
	} from '$lib/data/orbitalVelocity/spares';
	import type {
		PilotHoldings,
		Spare,
		SpareChange,
		SparePlace,
		SystemObject
	} from '$lib/types/orbitalVelocity';

	interface Props {
		port: SystemObject;
		holdings: PilotHoldings;
		/** The hardpoint a spare would go on, by its index, or -1 if there's none for it. */
		placeFor: (spare: Spare) => number;
		onchange: (change: SpareChange) => void;
	}

	let { port, holdings, placeFor, onchange }: Props = $props();

	let places = $derived<{ from: SparePlace; heading: string; spares: Spare[]; none: string }[]>([
		{
			from: 'port',
			heading: 'Stored here',
			spares: storedAt(holdings.storage, port.id),
			none: 'Nothing. Pick something on your ship and press Store to leave it here, which is free.'
		},
		{
			from: 'hold',
			heading: 'Spares in your hold',
			spares: holdings.spares,
			none: 'None. Ships you board often have some.'
		}
	]);
	let elsewhere = $derived(holdings.storage.filter((store) => store.port !== port.id));

	const canFit = (spare: Spare) => !OUTFITS[spare.id].mount || placeFor(spare) >= 0;

	function fit(spare: Spare, from: SparePlace) {
		const index = OUTFITS[spare.id].mount ? placeFor(spare) : undefined;
		onchange({ do: 'fit', spare, from, index });
	}
</script>

{#each places as { from, heading, spares, none } (from)}
	<h3 class="game-heading">{heading}</h3>
	{#if spares.length}
		<ul class="m-0 flex list-none flex-col gap-1.5 p-0" aria-label={heading}>
			{#each stacked(spares) as { spare, count } (`${spare.id}:${spare.edition ?? ''}`)}
				{@const name = spareName(spare)}
				<li class="game-item m-0 flex flex-col gap-1.5">
					<span class="flex items-baseline justify-between gap-2">
						<span class="min-w-0 text-white">{name}{count > 1 ? ` × ${count}` : ''}</span>
						<span class="shrink-0 text-sm text-orb-muted tabular-nums">{spareMass(spare)} t</span>
					</span>
					<span class="flex flex-wrap gap-1.5">
						<button
							class="game-btn-secondary game-btn-small"
							disabled={!canFit(spare)}
							aria-label="Fit the {name}"
							title={canFit(spare)
								? 'Puts it on your ship. What it replaces is stored here.'
								: 'Your ship has nowhere to put it'}
							onclick={() => fit(spare, from)}>Fit</button
						>
						<button
							class="game-btn-secondary game-btn-small"
							aria-label="{from === 'hold' ? 'Store' : 'Take along'} the {name}"
							onclick={() => onchange({ do: 'move', spare, from })}
							>{from === 'hold' ? 'Store' : 'To hold'}</button
						>
						<button
							class="game-btn-secondary game-btn-small"
							aria-label="Sell the {name}"
							onclick={() => onchange({ do: 'sell', spare, from })}
							>Sell · {formatCredits(spareResale(spare))}</button
						>
					</span>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="m-0 text-sm text-orb-muted">{none}</p>
	{/if}
{/each}
{#if elsewhere.length}
	<h3 class="game-heading">Stored elsewhere</h3>
	<ul class="m-0 flex list-none flex-col gap-1 p-0 text-sm text-orb-muted">
		{#each elsewhere as store (store.port)}
			<li class="m-0">
				<span class="text-orb-highlight">{storeName(store)}:</span>
				{stacked(store.spares)
					.map(({ spare, count }) => spareName(spare) + (count > 1 ? ` × ${count}` : ''))
					.join(', ')}
			</li>
		{/each}
	</ul>
{/if}
