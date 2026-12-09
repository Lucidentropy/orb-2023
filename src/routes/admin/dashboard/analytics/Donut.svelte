<script lang="ts">
	import { fmt, percent, shade } from './format';

	let {
		rows,
		unit = 'visitors',
		formatValue = fmt,
		sideLegend = false,
		hideZeroPercent = false
	}: { rows: { name: string; value: number; color?: string }[]; unit?: string; formatValue?: (value: number) => string; sideLegend?: boolean; hideZeroPercent?: boolean } = $props();

	const SHADES = [100, 72, 52, 38, 27, 19, 13, 9];
	const R = 48;
	const C = 2 * Math.PI * R;

	let hover = $state<number | null>(null);

	const total = $derived(rows.reduce((n, r) => n + r.value, 0));
	const segments = $derived.by(() => {
		let start = 0;
		return rows.map((row, i) => {
			const share = total ? row.value / total : 0;
			const length = share * C;
			const segment = { ...row, percentage: percent(share), color: row.color ?? shade(SHADES[i] ?? 8), i, start, length: Math.max(0, length - (rows.length > 1 ? 1.5 : 0)) };
			start += length;
			return segment;
		}).filter(segment => !hideZeroPercent || segment.percentage !== '0%');
	});
	const focus = $derived(hover === null ? null : rows[hover]);
</script>

{#if total}
	<div class={sideLegend ? 'grid grid-cols-[clamp(5rem,20%,8rem)_minmax(0,1fr)] items-start gap-3 sm:gap-5' : 'flex flex-wrap items-center gap-5'}>
		<div class="relative shrink-0 {sideLegend ? 'w-full' : 'w-32'}">
			<svg viewBox="0 0 120 120" class="block aspect-square w-full -rotate-90" aria-hidden="true">
				<circle r={R} cx="60" cy="60" fill="none" class="stroke-orb-highlight/10" stroke-width="14" />
				{#each segments as s (s.name)}
					<circle
						r={R}
						cx="60"
						cy="60"
						fill="none"
						stroke-width={hover === s.i ? 17 : 14}
						stroke={s.color}
						stroke-dasharray="{s.length} {C - s.length}"
						stroke-dashoffset={-s.start}
						opacity={hover === null || hover === s.i ? 1 : 0.35}
						class="transition-all duration-200"
						role="presentation"
						onpointerenter={() => (hover = s.i)}
						onpointerleave={() => (hover = null)}
					/>
				{/each}
			</svg>
			<div class="pointer-events-none flex flex-col items-center justify-center text-center {sideLegend ? 'mt-2' : 'absolute inset-0'}">
				<span class="font-mono text-lg leading-none text-white">
					{focus ? percent(focus.value / total) : formatValue(total)}
				</span>
				<span class="mt-1 max-w-20 truncate text-xs uppercase tracking-wider text-orb-subtle">
					{focus ? focus.name : unit}
				</span>
			</div>
		</div>

		<ul class="m-0 flex-1 list-none space-y-1.5 p-0 text-sm {sideLegend ? 'min-w-0' : 'min-w-40'}">
			{#each segments as s (s.name)}
				<li
					class="flex items-center gap-2 transition-opacity {hover === null || hover === s.i ? '' : 'opacity-40'}"
					onpointerenter={() => (hover = s.i)}
					onpointerleave={() => (hover = null)}
				>
					<span class="h-2.5 w-2.5 shrink-0 rounded-full" style:background-color={s.color}></span>
					<span class="min-w-0 flex-1 truncate text-orb-highlight" title={s.name}>{s.name}</span>
					<span class="font-mono text-xs text-orb-muted">{formatValue(s.value)}</span>
					<span class="w-10 text-right font-mono text-xs text-orb-subtle">{s.percentage}</span>
				</li>
			{/each}
		</ul>
	</div>
{:else}
	<p class="body-secondary">Nothing recorded yet.</p>
{/if}
