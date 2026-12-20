<script lang="ts">
	interface Props {
		stats: { label: string; value: number; most: number; unit?: string; was?: number }[];
	}

	let { stats }: Props = $props();

	const share = (value: number, most: number) =>
		`${most ? Math.min(100, (value / most) * 100) : 0}%`;
</script>

<dl class="m-0 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5 text-sm">
	{#each stats as { label, value, most, unit = '', was } (label)}
		<dt class="text-orb-muted">{label}</dt>
		<dd class="relative m-0 h-1.5 bg-white/10" aria-hidden="true">
			<div class="h-full bg-orb-highlight" style:width={share(value, most)}></div>
			{#if was !== undefined && was !== value}
				<div class="absolute -inset-y-1 w-0.5 bg-white" style:left={share(was, most)}></div>
			{/if}
		</dd>
		<dd class="m-0 text-right text-white tabular-nums">{value.toLocaleString('en-US')}{unit}</dd>
	{/each}
</dl>
