<script lang="ts">
	import Meter from './Meter.svelte';

	interface Props {
		stats: { label: string; value: number; most: number; unit?: string; was?: number }[];
	}

	let { stats }: Props = $props();
</script>

<dl class="m-0 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5">
	{#each stats as { label, value, most, unit = '', was } (label)}
		<dt class="text-orb-muted">{label}</dt>
		<dd class="m-0"><Meter {value} {most} {was} /></dd>
		<dd class="m-0 text-right text-white tabular-nums">{value.toLocaleString('en-US')}{unit}</dd>
	{/each}
</dl>
