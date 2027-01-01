<script lang="ts">
	import { amount, isBetter, signed, type Reading } from './outfitting';

	interface Props {
		changes: Reading[];
	}

	let { changes }: Props = $props();
</script>

<dl class="changes m-0 tabular-nums">
	{#each changes as change (change.label)}
		{@const { label, value, unit, was } = change}
		<dt class="text-orb-highlight">{label}</dt>
		<dd class="text-orb-muted">
			{#if value !== was}
				<span class="sr-only">From</span>
				{amount(was)}
				<span aria-hidden="true">→</span>
				<span class="sr-only">to</span>
			{/if}
			<span class="text-white">{amount(value)}</span>
			{unit}
		</dd>
		<dd class={isBetter(change) ? 'text-(--orb-success)' : 'text-(--orb-danger)'}>
			{#if value !== was}{signed(change)}{/if}
		</dd>
	{/each}
</dl>

<style>
	.changes {
		display: grid;
		grid-template-columns: 1fr auto auto;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
	}

	.changes dd {
		margin: 0;
		text-align: right;
	}

	.changes dd + dd {
		white-space: nowrap;
	}
</style>
