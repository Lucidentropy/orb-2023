<script lang="ts">
	import { GAMBLING, newsAt } from '$lib/data/orbitalVelocity/barLife';
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import type { OvOutcome, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';

	interface Props {
		system: StarSystem;
		port: SystemObject;
		credits: number;
		/** The last throw, as the server settled it. */
		dice: Extract<OvOutcome, { type: 'gambled' }> | null;
		ongamble: (stake: number) => void;
	}

	let { system, port, credits, dice, ongamble }: Props = $props();

	let news = $derived(newsAt(system, port, Date.now()));
</script>

<section class="m-0 flex flex-col gap-2 border-t border-border-faint pt-4">
	<h3 class="game-heading m-0">Talk at the bar</h3>
	{#if news.length}
		<ul class="m-0 flex max-w-prose list-none flex-col gap-1.5 p-0">
			{#each news as line (line)}
				<li class="game-item m-0 text-orb-highlight">{line}</li>
			{/each}
		</ul>
	{:else}
		<p class="m-0 text-orb-muted">Nothing anyone thinks is worth repeating.</p>
	{/if}
</section>

<section class="m-0 flex flex-col gap-2 border-t border-border-faint pt-4">
	<h3 class="game-heading m-0">Dice</h3>
	<p class="m-0 max-w-prose text-orb-muted">
		A table in the corner. Roll high and they double your stake, three sixes pays five times, and
		the house wins a little more often than you do.
	</p>
	<div class="flex flex-wrap items-center gap-2">
		{#each GAMBLING.stakes as stake (stake)}
			<button class="game-btn-secondary" disabled={stake > credits} onclick={() => ongamble(stake)}>
				Stake {formatCredits(stake)}
			</button>
		{/each}
	</div>
	<p class="m-0 text-orb-highlight" role="status">
		{#if dice}
			{dice.text}
			<span class="text-white tabular-nums">
				{dice.won > dice.stake
					? `+${formatCredits(dice.won - dice.stake)}`
					: dice.won < dice.stake
						? `-${formatCredits(dice.stake - dice.won)}`
						: 'Even'}
			</span>
		{/if}
	</p>
</section>
