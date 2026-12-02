<script lang="ts">
	import { fmt, percent, shade } from './format';

	let {
		rows,
		unit = 'visitors'
	}: { rows: { name: string; value: number }[]; unit?: string } = $props();

	const SHADES = [100, 72, 52, 38, 27, 19, 13, 9];
	const R = 48;
	const C = 2 * Math.PI * R;

	let hover = $state<number | null>(null);

	const total = $derived(rows.reduce((n, r) => n + r.value, 0));
	const segments = $derived.by(() => {
		let start = 0;
		return rows.map((row, i) => {
			const length = total ? (row.value / total) * C : 0;
			const segment = { ...row, i, start, length: Math.max(0, length - (rows.length > 1 ? 1.5 : 0)) };
			start += length;
			return segment;
		});
	});
	const focus = $derived(hover === null ? null : rows[hover]);
</script>

{#if total}
	<div class="flex flex-wrap items-center gap-5">
		<div class="relative h-32 w-32 shrink-0">
			<svg viewBox="0 0 120 120" class="h-full w-full -rotate-90" aria-hidden="true">
				<circle r={R} cx="60" cy="60" fill="none" class="stroke-orb-highlight/10" stroke-width="14" />
				{#each segments as s (s.name)}
					<circle
						r={R}
						cx="60"
						cy="60"
						fill="none"
						stroke-width={hover === s.i ? 17 : 14}
						stroke={shade(SHADES[s.i] ?? 8)}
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
			<div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
				<span class="font-mono text-lg leading-none text-white">
					{focus ? percent(focus.value / total) : fmt(total)}
				</span>
				<span class="mt-1 max-w-20 truncate text-[10px] uppercase tracking-wider text-orb-subtle">
					{focus ? focus.name : unit}
				</span>
			</div>
		</div>

		<ul class="m-0 min-w-40 flex-1 list-none space-y-1.5 p-0 text-sm">
			{#each segments as s (s.name)}
				<li
					class="flex items-center gap-2 transition-opacity {hover === null || hover === s.i ? '' : 'opacity-40'}"
					onpointerenter={() => (hover = s.i)}
					onpointerleave={() => (hover = null)}
				>
					<span class="h-2.5 w-2.5 shrink-0" style:background-color={shade(SHADES[s.i] ?? 8)}></span>
					<span class="min-w-0 flex-1 truncate text-orb-highlight">{s.name}</span>
					<span class="font-mono text-xs text-orb-muted">{fmt(s.value)}</span>
					<span class="w-10 text-right font-mono text-xs text-orb-subtle">{percent(s.value / total)}</span>
				</li>
			{/each}
		</ul>
	</div>
{:else}
	<p class="body-secondary">Nothing recorded yet.</p>
{/if}
