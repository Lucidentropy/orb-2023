<script lang="ts">
	import { AMMO, magazinesOf, rearmOf, type AmmoId } from '$lib/data/orbitalVelocity/ammo';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { mountName } from '$lib/data/orbitalVelocity/outfits';
	import type { SavedShip } from '$lib/types/orbitalVelocity';
	import Meter from './ui/Meter.svelte';

	interface Props {
		ship: SavedShip;
		/** Rounds left on each hardpoint, by index, with null for full. Left out, the ship's saved ones. */
		rounds?: (number | null)[];
		credits: number;
		/** Landed at a port, where rounds can be bought. */
		landed: boolean;
		onrearm?: (ammo: AmmoId | null) => void;
	}

	let { ship, rounds, credits, landed, onrearm }: Props = $props();

	let loaded = $derived(rounds ? { ...ship, rounds } : ship);
	let kinds = $derived.by(() => {
		const by = new Map<AmmoId, ReturnType<typeof magazinesOf>>();
		for (const magazine of magazinesOf(loaded))
			by.set(magazine.ammo, [...(by.get(magazine.ammo) ?? []), magazine]);
		return [...by].map(([ammo, magazines]) => ({
			ammo,
			magazines,
			left: magazines.reduce((sum, { left }) => sum + left, 0),
			most: magazines.reduce((sum, { most }) => sum + most, 0),
			cost: rearmOf(loaded, ammo).cost
		}));
	});
	let total = $derived(rearmOf(loaded).cost);

	const count = (amount: number) => amount.toLocaleString('en-US');

	/** Which hardpoints carry a kind, with what each has left when there's more than one. */
	function where(magazines: ReturnType<typeof magazinesOf>): string {
		if (magazines.length === 1) return `hardpoint ${magazines[0].index + 1}`;
		return magazines
			.map(
				({ index, left, most }) => `${index + 1} ${mountName(ship, index) ?? ''}: ${left}/${most}`
			)
			.join(', ');
	}
</script>

{#if !kinds.length}
	<p class="m-0 text-orb-muted">
		Nothing on this ship needs ammunition. Its weapons fire on power, or carry more than a fight
		uses.
	</p>
{:else}
	<ul class="m-0 flex list-none flex-col gap-3 p-0">
		{#each kinds as { ammo, magazines, left, most, cost } (ammo)}
			<li class="m-0 flex flex-col gap-1">
				<div class="flex flex-wrap items-baseline justify-between gap-x-3">
					<span class="game-text text-lg text-white">{AMMO[ammo].name}</span>
					<span
						class={['tabular-nums', left ? 'text-white' : 'text-(--orb-danger)']}
						aria-label={`${left} of ${most} left`}
					>
						{left ? `${count(left)} of ${count(most)}` : `Empty, of ${count(most)}`}
					</span>
				</div>
				<Meter value={left} {most} />
				<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
					<span class="text-orb-muted">
						{formatCredits(AMMO[ammo].price)} a round · {where(magazines)}
					</span>
					{#if landed && onrearm && cost}
						<button
							class="game-btn-secondary game-btn-small"
							disabled={cost > credits}
							onclick={() => onrearm(ammo)}
						>
							Fill up · {formatCredits(cost)}
						</button>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	<div class="mt-3 flex flex-wrap items-center justify-between gap-3">
		{#if !total}
			<p class="m-0 text-sm text-orb-muted">Every magazine is full.</p>
		{:else if landed}
			<p class="m-0 text-sm text-orb-muted">
				Filling everything costs {formatCredits(total)}{total > credits
					? `, and you have ${formatCredits(credits)}`
					: ''}.
			</p>
			{#if onrearm}
				<button
					class="game-btn-primary game-btn-small"
					disabled={total > credits}
					onclick={() => onrearm(null)}
				>
					Fill everything
				</button>
			{/if}
		{:else}
			<p class="m-0 text-sm text-orb-muted">
				Filling everything would cost {formatCredits(total)}. Rounds are sold in port.
			</p>
		{/if}
	</div>
{/if}
