<script lang="ts" module>
	export interface Gauge {
		label: string;
		value: number;
		/** The value that fills the bar. */
		most: number;
		unit?: string;
		/** What it's compared to. */
		was?: number;
		/** The color of the bar, for a quantity with an instrument color. */
		tone?: string;
		/** `wide` is for numbers that run from a few to tens of thousands, and `count` gives each one its own block, up to 20. */
		scale?: 'even' | 'wide' | 'count';
	}

	/** Blocks in a bar, as on the flight instruments. */
	export const BLOCKS = 20;

	/** How many blocks an amount lights. Anything over nothing lights at least one. */
	export function blocksOf(value: number, { most, scale = 'even' }: Pick<Gauge, 'most' | 'scale'>) {
		if (scale === 'count') return Math.min(BLOCKS, value);
		if (value <= 0 || most <= 0) return 0;
		const share = scale === 'wide' ? Math.log1p(value) / Math.log1p(most) : value / most;
		return Math.max(1, Math.min(BLOCKS, Math.round(share * BLOCKS)));
	}
</script>

<script lang="ts">
	import Blocks from './Blocks.svelte';

	/** The fewest blocks a `count` shows, so a small number still has empty ones beside it. */
	const SOCKETS = 8;

	interface Props {
		gauges: Gauge[];
		/** Says how much more or less it is, in green or red, instead of an arrow. */
		changes?: boolean;
	}

	let { gauges, changes = false }: Props = $props();

	const amount = (value: number, unit = '') => `${value.toLocaleString('en-US')}${unit}`;
</script>

<dl class="m-0 grid grid-cols-[auto_1fr_auto_auto] items-center gap-x-3 gap-y-2">
	{#each gauges as gauge (gauge.label)}
		{@const { label, value, unit, was, tone, scale } = gauge}
		<dt class="game-label">{label}</dt>
		<dd class="m-0">
			<Blocks
				lit={blocksOf(value, gauge)}
				was={was === undefined ? undefined : blocksOf(was, gauge)}
				of={scale === 'count' ? Math.min(BLOCKS, Math.max(SOCKETS, value, was ?? 0)) : BLOCKS}
				{tone}
			/>
		</dd>
		<dd class="game-text m-0 text-right text-lg leading-none text-white tabular-nums">
			{amount(value, unit)}
		</dd>
		<dd
			class={[
				'm-0 leading-none',
				changes ? 'text-right text-sm tabular-nums' : 'w-3 text-center text-xs'
			]}
		>
			{#if changes && was !== undefined && value !== was}
				<span class={value > was ? 'text-(--orb-success)' : 'text-(--orb-danger)'}>
					{value > was ? '+' : '−'}{amount(Math.abs(value - was))}
				</span>
			{:else if was !== undefined && value !== was}
				<span
					class={value > was ? 'text-white' : 'text-orb-subtle'}
					title="{value > was ? 'Up' : 'Down'} from {amount(was, unit)}"
				>
					{value > was ? '▲' : '▼'}
					<span class="sr-only">{value > was ? 'up' : 'down'} from {amount(was, unit)}</span>
				</span>
			{/if}
		</dd>
	{/each}
</dl>
