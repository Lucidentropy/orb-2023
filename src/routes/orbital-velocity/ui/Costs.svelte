<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';

	interface Props {
		/** What's bought, and what's given in return as an amount below 0. */
		lines: { label: string; amount: number }[];
		/** What it comes to. Below 0, the port pays the pilot. */
		cost: number;
		/** What the pilot has. */
		credits: number;
		freeShops: boolean;
	}

	let { lines, cost, credits, freeShops }: Props = $props();

	let left = $derived(credits - cost);
	let trades = $derived(lines.length > 1);
</script>

<dl class="m-0 tabular-nums">
	{#each lines as { label, amount }, at (at)}
		<dt>{label}</dt>
		<dd class={trades ? (amount < 0 ? 'gain' : 'loss') : undefined}>
			{trades ? (amount < 0 ? '+' : '−') : ''}{formatCredits(Math.abs(amount))}
		</dd>
	{/each}
	<dt class="total">{cost < 0 ? 'They pay you' : 'You pay'}</dt>
	<dd class={['total text-xl leading-tight', cost < 0 ? 'gain' : 'loss']}>
		{formatCredits(Math.abs(cost))}
	</dd>
	{#if left < 0 && !freeShops}
		<dt class="loss">You’re short</dt>
		<dd class="loss">{formatCredits(-left)}</dd>
	{:else}
		<dt>Left after</dt>
		<dd>{formatCredits(Math.max(0, left))}</dd>
	{/if}
</dl>

<style>
	dl {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: baseline;
		gap: 0.25rem 0;
	}

	dt {
		color: var(--orb-highlight);
	}

	dd {
		margin: 0;
		padding-left: 1rem;
		color: white;
		text-align: right;
	}

	.total {
		margin-top: 0.25rem;
		padding-top: 0.375rem;
		border-top: 1px solid var(--orb-border-faint);
		align-self: stretch;
		color: white;
	}

	.gain {
		color: var(--orb-success-muted);
	}

	.loss {
		color: var(--orb-danger-muted);
	}
</style>
