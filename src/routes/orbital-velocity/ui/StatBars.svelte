<script lang="ts">
	import Meter from './Meter.svelte';

	interface Props {
		stats: { label: string; value: number; most: number; unit?: string; was?: number }[];
	}

	let { stats }: Props = $props();

	let compared = $derived(stats.some(({ was }) => was !== undefined));

	/** How much more or less it is than what it's compared to. */
	const change = (value: number, was = value) =>
		value === was
			? ''
			: `${value > was ? '+' : '−'}${Math.abs(value - was).toLocaleString('en-US')}`;
</script>

<dl
	class={[
		'm-0 grid items-center gap-x-3 gap-y-1.5',
		compared ? 'grid-cols-[auto_1fr_auto_auto]' : 'grid-cols-[auto_1fr_auto]'
	]}
>
	{#each stats as { label, value, most, unit = '', was } (label)}
		<dt class="text-orb-highlight">{label}</dt>
		<dd class="m-0"><Meter {value} {most} {was} /></dd>
		<dd class="m-0 text-right text-white tabular-nums">{value.toLocaleString('en-US')}{unit}</dd>
		{#if compared}
			<dd class="m-0 min-w-12 text-right text-sm text-orb-muted tabular-nums">
				{change(value, was)}
			</dd>
		{/if}
	{/each}
</dl>
