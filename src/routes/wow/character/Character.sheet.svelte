<script lang="ts">
	import { characterSheet, type WowSecondaryStat } from '$lib/wow/characterStats';
	import type { WowStatistics } from '$lib/types/wow';

	let { statistics }: { statistics: WowStatistics | null | undefined } = $props();

	const sheet = $derived(characterSheet(statistics));

	// Secondary stats sit on the corners, read clockwise from the top left.
	const CORNERS = [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	] as const;
	const ORDER = ['Critical Strike', 'Mastery', 'Versatility', 'Haste'];
	const SIZE = 96;
	const MID = SIZE / 2;
	const REACH = 38;

	const radar = $derived.by(() => {
		const byLabel = new Map(sheet?.secondary.map((s) => [s.label, s]) ?? []);
		const stats = ORDER.map((label) => byLabel.get(label));
		if (stats.some((s) => !s)) return null;
		// Some profiles report no gear bonus at all; weigh the totals instead then.
		const weight = stats.some((s) => s!.bonus > 0)
			? (s: WowSecondaryStat) => s.bonus
			: (s: WowSecondaryStat) => s.percent;
		const top = Math.max(...stats.map((s) => weight(s!)), 1);
		const point = (i: number, share: number) => {
			const [x, y] = CORNERS[i];
			const r = (REACH * share) / Math.SQRT2;
			return `${(MID + x * r).toFixed(1)},${(MID + y * r).toFixed(1)}`;
		};
		return {
			shape: stats.map((s, i) => point(i, 0.15 + (0.85 * weight(s!)) / top)).join(' '),
			guides: [0.5, 1].map((share) => CORNERS.map((_, i) => point(i, share)).join(' ')),
			stats: stats as NonNullable<(typeof stats)[number]>[]
		};
	});
</script>

{#if sheet}
	<div class="space-y-4">
		{#if sheet.attributes.length}
			<dl class="stat-table mb-0">
				{#each sheet.attributes as row (row.label)}
					<div class="flex items-center justify-between px-3 py-1">
						<dt class="text-xs uppercase tracking-wider text-orb-muted">{row.label}</dt>
						<dd class="mb-0 text-sm font-semibold text-white tabular-nums">{row.value}</dd>
					</div>
				{/each}
			</dl>
		{/if}

		{#if radar}
			<div class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 gap-y-3 pt-5">
				{#each [radar.stats[0], radar.stats[1]] as stat, i (stat.label)}
					<div class="{i ? 'col-start-3 text-right' : 'col-start-1'} row-start-1 leading-tight">
						<p class="mb-0 text-xs uppercase tracking-wider text-orb-muted">{stat.label}</p>
						<p class="mb-0 text-sm font-semibold text-white tabular-nums">
							{stat.percent.toFixed(2)}%
						</p>
					</div>
				{/each}
				<svg
					class="col-start-2 row-span-2 row-start-1 h-24 w-24"
					viewBox="0 0 {SIZE} {SIZE}"
					role="img"
					aria-label="Secondary stats: {radar.stats
						.map((s) => `${s.label} ${s.percent.toFixed(2)}%`)
						.join(', ')}"
				>
					{#each radar.guides as guide (guide)}
						<polygon points={guide} class="guide" />
					{/each}
					<line x1={MID - 27} y1={MID - 27} x2={MID + 27} y2={MID + 27} class="guide" />
					<line x1={MID + 27} y1={MID - 27} x2={MID - 27} y2={MID + 27} class="guide" />
					<polygon points={radar.shape} class="shape" />
				</svg>
				{#each [radar.stats[3], radar.stats[2]] as stat, i (stat.label)}
					<div class="{i ? 'col-start-3 text-right' : 'col-start-1'} row-start-2 leading-tight">
						<p class="mb-0 text-xs uppercase tracking-wider text-orb-muted">{stat.label}</p>
						<p class="mb-0 text-sm font-semibold text-white tabular-nums">
							{stat.percent.toFixed(2)}%
						</p>
					</div>
				{/each}
			</div>
		{:else if sheet.secondary.length}
			<dl class="stat-table mb-0">
				{#each sheet.secondary as row (row.label)}
					<div class="flex items-center justify-between px-3 py-1">
						<dt class="text-xs uppercase tracking-wider text-orb-muted">{row.label}</dt>
						<dd class="mb-0 text-sm font-semibold text-white tabular-nums">
							{row.percent.toFixed(2)}%
						</dd>
					</div>
				{/each}
			</dl>
		{/if}

		{#if sheet.tertiary.length}
			<dl class="mb-0 grid grid-cols-3 gap-2 text-center">
				{#each sheet.tertiary as row (row.label)}
					<div>
						<dt class="text-xs uppercase tracking-wider text-orb-subtle">{row.label}</dt>
						<dd class="mb-0 text-sm text-orb-highlight tabular-nums">{row.value}</dd>
					</div>
				{/each}
			</dl>
		{/if}
	</div>
{/if}

<style>
	.guide {
		fill: none;
		stroke: color-mix(in srgb, var(--orb-highlight) 22%, transparent);
		stroke-width: 1;
	}

	.shape {
		fill: color-mix(in srgb, var(--class-color, var(--orb-highlight)) 35%, transparent);
		stroke: var(--class-color, var(--orb-highlight));
		stroke-width: 1.5;
		stroke-linejoin: round;
	}

	.stat-table > div:nth-child(odd) {
		background: color-mix(in srgb, var(--orb-highlight) 7%, transparent);
	}

	.stat-table > div {
		border-left: 2px solid
			color-mix(in srgb, var(--class-color, var(--orb-highlight)) 60%, transparent);
	}
</style>
