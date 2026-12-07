<script lang="ts">
	import {
		OVER_LIMIT,
		characterSheet,
		type WowSecondaryStat,
		type WowStatRow,
		type WowStatTip
	} from '$lib/wow/characterStats';
	import { max_level } from '$lib/data/wow/editions';
	import { DIMINISHING_RETURNS, STAT_PRIORITIES } from '$lib/data/wow/statPriorities';
	import type { WowCharacter, WowSpecMastery, WowStatistics } from '$lib/types/wow';

	let {
		statistics,
		profile = null,
		heroSpec = null,
		mastery = null
	}: {
		statistics: WowStatistics | null | undefined;
		profile?: (WowCharacter & { character_class?: { id: number; name?: string } }) | null;
		heroSpec?: string | null;
		mastery?: WowSpecMastery | null;
	} = $props();

	const classId = $derived(profile?.character_class?.id ?? profile?.playable_class?.id);
	const sheet = $derived(
		characterSheet(statistics, {
			classId,
			specName: profile?.active_spec?.name,
			level: profile?.level,
			mastery
		})
	);

	// Secondary stats sit on the corners, read clockwise from the top left.
	const CORNERS = [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	] as const;
	const ORDER = ['Critical Strike', 'Mastery', 'Versatility', 'Haste'];
	// Drawn larger than the 6rem it takes up in the layout, spilling into the margin around it.
	const SIZE = 128;
	const MID = SIZE / 2;
	const HALF = 44;
	const TIP_WIDTH = 300;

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
			return `${(MID + x * HALF * share).toFixed(1)},${(MID + y * HALF * share).toFixed(1)}`;
		};
		return {
			shape: stats.map((s, i) => point(i, 0.15 + (0.85 * weight(s!)) / top)).join(' '),
			guides: [0.5, 1].map((share) => CORNERS.map((_, i) => point(i, share)).join(' ')),
			stats: stats as NonNullable<(typeof stats)[number]>[]
		};
	});

	const specName = $derived(profile?.active_spec?.name ?? null);
	const className = $derived(profile?.character_class?.name ?? profile?.playable_class?.name);

	/** Wowhead's orders for this spec, narrowed to the character's hero talents when listed apart. */
	const priorities = $derived.by(() => {
		const all = STAT_PRIORITIES[profile?.active_spec?.id ?? 0] ?? [];
		const mine = heroSpec ? all.filter((p) => p.label.startsWith(heroSpec)) : [];
		return mine.length ? mine : all;
	});

	/**
	 * Orders that come out the same once primary stats are dropped share one row. It keeps a
	 * label only when the rows differ, with "Voidweaver (raid)" and "(dungeons)" read as Voidweaver.
	 */
	const priorityGroups = $derived.by(() => {
		const groups = new Map<string, { steps: string[][]; labels: string[] }>();
		for (const p of priorities) {
			const steps = secondarySteps(p.order);
			const key = JSON.stringify(steps);
			const group = groups.get(key) ?? { steps, labels: [] };
			group.labels.push(p.label);
			groups.set(key, group);
		}
		const base = (label: string) => label.replace(/ \(.*\)$/, '');
		const list = [...groups.values()];
		// "(raid)" or "(dungeons)" only drops when no other row has the same hero tree.
		const shortened = (label: string, group: (typeof list)[number]) =>
			list.every((other) => other === group || !other.labels.some((l) => base(l) === base(label)))
				? base(label)
				: label;
		return list.map((g) => ({
			steps: g.steps,
			label:
				list.length > 1 ? [...new Set(g.labels.map((l) => shortened(l, g)))].join(' / ') : null
		}));
	});

	// Wowhead's orders are for max level gear, so the card is left out while levelling.
	const maxLevel = $derived((profile?.level ?? 0) >= max_level);

	const NOT_SECONDARY = /^(Strength|Agility|Intellect|Item Level|Weapon Damage)\b/;

	/**
	 * The order as steps of equally good stats, without primary stats, and without Versatility
	 * when it only comes last on its own as usual.
	 */
	function secondarySteps(order: string[]) {
		const steps = order
			.filter((step) => !NOT_SECONDARY.test(step))
			.map((step) => step.split(/\s*=\s*/));
		const last = steps.at(-1);
		return last?.length === 1 && last[0] === 'Versatility' ? steps.slice(0, -1) : steps;
	}

	// Rough pixel widths of the chip row, measured on the card: per letter, per chip, per › and per =.
	const CHIP_ROW = { fit: 290, letter: 7.6, chip: 18, arrow: 22, equals: 22 };

	/** A stat's name on its chip: Critical and Mastery in full while the row fits, Vers always short. */
	const chipName = (stat: string, compact: boolean) =>
		stat
			.replace(/Critical Strike/g, compact ? 'Crit' : 'Critical')
			.replace(/Mastery/g, compact ? 'Mast' : 'Mastery')
			.replace(/Versatility/g, 'Vers');

	/** Whether the first three steps need the shortest names to stay on one row. */
	function needsCompact(steps: string[][]) {
		const row = steps.slice(0, 3);
		const letters = row.flat().reduce((sum, stat) => sum + chipName(stat, false).length, 0);
		const width =
			letters * CHIP_ROW.letter +
			row.length * CHIP_ROW.chip +
			(row.length - 1) * CHIP_ROW.arrow +
			row.reduce((sum, step) => sum + (step.length - 1), 0) * CHIP_ROW.equals;
		return width > CHIP_ROW.fit;
	}

	let statView = $state<'offense' | 'defense'>('offense');

	let tip = $state<{
		x: number;
		top: number;
		bottom: number;
		stat: WowStatTip | null;
	} | null>(null);

	function show(stat: WowStatTip | null, el: HTMLElement) {
		const rect = el.getBoundingClientRect();
		const x = Math.max(8, Math.min(rect.left, window.innerWidth - TIP_WIDTH - 8));
		tip = { x, top: rect.top, bottom: rect.bottom, stat };
	}

	const hide = () => (tip = null);

	// The card is placed against the window, so any scroll moves its stat away.
	$effect(() => {
		document.addEventListener('scroll', hide, true);
		return () => document.removeEventListener('scroll', hide, true);
	});

	/** Below the stat when it fits, otherwise above it. */
	function place(node: HTMLElement) {
		if (!tip) return;
		const fitsBelow = tip.bottom + node.offsetHeight + 8 < window.innerHeight;
		node.style.top = `${fitsBelow ? tip.bottom + 4 : Math.max(8, tip.top - node.offsetHeight - 4)}px`;
	}

	const hover = (stat: WowStatTip | null) => ({
		onmouseenter: (e: MouseEvent) => show(stat, e.currentTarget as HTMLElement),
		onmouseleave: hide,
		onfocus: (e: FocusEvent) => show(stat, e.currentTarget as HTMLElement),
		onblur: hide
	});
</script>

{#snippet secondaryStat(stat: WowSecondaryStat, right: boolean)}
	<div
		class="stat-hover leading-tight {right ? 'text-right' : ''}"
		role="note"
		tabindex="0"
		{...hover(stat.tip)}
	>
		<p class="mb-0 text-xs uppercase tracking-wider text-orb-muted">{stat.label}</p>
		<p class="mb-0 text-sm font-semibold tabular-nums" style="color: {stat.color};">
			{stat.percent.toFixed(2)}%
		</p>
	</div>
{/snippet}

{#snippet defenseStat(stat: WowStatRow | undefined, right: boolean)}
	{#if stat}
		<div
			class="stat-hover leading-tight {right ? 'text-right' : ''}"
			role="note"
			tabindex="0"
			{...hover(stat.tip)}
		>
			<p class="mb-0 text-xs uppercase tracking-wider text-orb-muted">{stat.label}</p>
			<p class="mb-0 text-sm font-semibold text-white tabular-nums">{stat.value}</p>
		</div>
	{/if}
{/snippet}

{#if sheet}
	<div class="space-y-4">
		{#if sheet.attributes.length}
			<dl class="stat-table mb-0">
				{#each sheet.attributes as row (row.label)}
					<div
						class="stat-hover flex items-center justify-between px-3 py-1"
						role="note"
						tabindex="0"
						{...hover(row.tip)}
					>
						<dt class="text-xs uppercase tracking-wider text-orb-muted">{row.label}</dt>
						<dd class="mb-0 text-sm font-semibold text-white tabular-nums">{row.value}</dd>
					</div>
				{/each}
			</dl>
		{/if}

		<div class="tabs stat-tabs justify-center pt-1" role="tablist" aria-label="Combat stats">
			{#each ['offense', 'defense'] as const as view (view)}
				<button
					type="button"
					class="tab text-xs"
					role="tab"
					aria-selected={statView === view}
					onclick={() => (statView = view)}>{view === 'offense' ? 'Offensive' : 'Defensive'}</button
				>
			{/each}
		</div>

		{#if statView === 'defense'}
			{@const [dodge, parry, versatility, block] = sheet.defense}
			<div class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 gap-y-3 pt-2">
				<div class="col-start-1 row-start-1">{@render defenseStat(dodge, false)}</div>
				<div class="col-start-3 row-start-1">{@render defenseStat(parry, true)}</div>
				{#if sheet.armor}
					<div
						class="armor stat-hover col-start-2 row-span-2 row-start-1 grid h-24 w-24 place-items-center text-center"
						role="note"
						tabindex="0"
						{...hover(sheet.armor.tip)}
					>
						<span class="leading-tight">
							<span class="block text-xl font-bold text-white tabular-nums">{sheet.armor.value}</span>
							<span class="text-xs uppercase tracking-wider text-orb-muted">Armor</span>
						</span>
					</div>
				{/if}
				<div class="col-start-1 row-start-2">{@render defenseStat(block, false)}</div>
				<div class="col-start-3 row-start-2">{@render defenseStat(versatility, true)}</div>
			</div>
		{:else if radar}
			<div class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 gap-y-3 pt-2">
				<div class="col-start-1 row-start-1">{@render secondaryStat(radar.stats[0], false)}</div>
				<div class="col-start-3 row-start-1">{@render secondaryStat(radar.stats[1], true)}</div>
				<svg
					class="radar col-start-2 row-span-2 row-start-1 -m-4 h-32 w-32"
					class:has-tip={maxLevel}
					viewBox="0 0 {SIZE} {SIZE}"
					role="img"
					tabindex={maxLevel ? 0 : undefined}
					aria-label="Secondary stats: {radar.stats
						.map((s) => `${s.label} ${s.percent.toFixed(2)}%`)
						.join(', ')}"
					{...maxLevel ? hover(null) : {}}
				>
					{#each radar.guides as guide (guide)}
						<polygon points={guide} class="guide" />
					{/each}
					<line x1={MID - HALF} y1={MID - HALF} x2={MID + HALF} y2={MID + HALF} class="guide" />
					<line x1={MID + HALF} y1={MID - HALF} x2={MID - HALF} y2={MID + HALF} class="guide" />
					<polygon points={radar.shape} class="shape" />
				</svg>
				<div class="col-start-1 row-start-2">{@render secondaryStat(radar.stats[3], false)}</div>
				<div class="col-start-3 row-start-2">{@render secondaryStat(radar.stats[2], true)}</div>
			</div>
		{:else if sheet.secondary.length}
			<dl class="stat-table mb-0">
				{#each sheet.secondary as row (row.label)}
					<div
						class="stat-hover flex items-center justify-between px-3 py-1"
						role="note"
						tabindex="0"
						{...hover(row.tip)}
					>
						<dt class="text-xs uppercase tracking-wider text-orb-muted">{row.label}</dt>
						<dd class="mb-0 text-sm font-semibold tabular-nums" style="color: {row.color};">
							{row.percent.toFixed(2)}%
						</dd>
					</div>
				{/each}
			</dl>
		{/if}

		{#if sheet.tertiary.length}
			<dl class="mb-0 grid grid-cols-3 gap-2 text-center">
				{#each sheet.tertiary as row (row.label)}
					<div class="stat-hover" role="note" tabindex="0" {...hover(row.tip)}>
						<dt class="text-xs uppercase tracking-wider text-orb-subtle">{row.label}</dt>
						<dd class="mb-0 text-sm text-orb-highlight tabular-nums">{row.value}</dd>
					</div>
				{/each}
			</dl>
		{/if}
	</div>
{/if}

{#if tip && sheet}
	<div
		class="pointer-events-none fixed z-50 space-y-2 rounded border border-border-faint bg-bg-deep p-3 text-xs leading-snug shadow-panel"
		style="left: {tip.x}px; width: {TIP_WIDTH}px;"
		{@attach place}
	>
		{#if tip.stat}
			<p class="mb-0 flex justify-between gap-3 text-sm font-semibold text-white">
				<span>{tip.stat.title}</span>
				{#if tip.stat.value}<span class="tabular-nums">{tip.stat.value}</span>{/if}
			</p>
			{#if tip.stat.text}
				<p class="mb-0 whitespace-pre-line text-orb-highlight">{tip.stat.text}</p>
			{/if}
			{#if tip.stat.note}
				<p class="mb-0 font-semibold" style="color: {OVER_LIMIT};">Note: {tip.stat.note}</p>
			{/if}
		{:else}
			<p class="mb-0 text-sm font-semibold text-white">
				{[heroSpec, specName, className].filter(Boolean).join(' ')}
			</p>
			{#if priorityGroups.length}
				{#each priorityGroups as group (group.label)}
					{@const steps = group.steps}
				{@const compact = needsCompact(steps)}
					<div class="pt-1.5 text-center">
						<p class="mb-1 text-orb-muted">
							Stat priority{#if group.label}:
								<span class="font-semibold text-orb-highlight">{group.label}</span>{/if}
						</p>
						<ol
							class="mb-0 flex list-none flex-wrap items-center justify-center gap-1.5 pl-0 text-white"
							aria-label="Secondary stat priority"
						>
							{#each steps.slice(0, 3) as step, i (step.join())}
								{#if i}<li class="text-base text-orb-subtle" aria-hidden="true">›</li>{/if}
								<li class="step rounded px-2 py-1 text-sm font-semibold whitespace-nowrap">
									{#each step as stat, j (stat)}
										{#if j}<span class="mx-1 font-normal text-orb-muted">=</span>{/if}{chipName(
											stat,
											compact
										)}
									{/each}
								</li>
							{/each}
						</ol>
						{#if steps.length > 3}
							<p class="mt-1.5 mb-0 text-orb-muted">
								then {steps
									.slice(3)
									.map((step) => step.join(' = '))
									.join(' › ')}
							</p>
						{/if}
					</div>
				{/each}
			{/if}
			<div class="border-t border-border-faint/50 pt-2">
				<p class="mb-1 text-orb-muted">
					Diminishing returns: each stat loses 10% of its value per step past these ratings.
				</p>
				<table class="w-full text-xs tabular-nums">
					<tbody>
						{#each sheet.secondary as stat (stat.label)}
							<tr>
								<td class="py-px text-orb-highlight">{stat.label}</td>
								<td class="py-px text-right whitespace-nowrap">
									<span class="font-semibold" style="color: {stat.color};"
										>{stat.rating.toLocaleString()}</span
									>
									<span class="text-orb-subtle"
										>/ {DIMINISHING_RETURNS[stat.label]?.toLocaleString() ?? '–'}</span
									>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<p class="mb-0 text-orb-subtle">From Wowhead's Midnight stat priority guides.</p>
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

	.radar {
		outline: none;
	}

	/* A shield in the class colour in place of the stat polygon */
	.armor {
		position: relative;
		clip-path: polygon(50% 0, 92% 14%, 92% 52%, 50% 100%, 8% 52%, 8% 14%);
		background: color-mix(in srgb, var(--class-color, var(--orb-highlight)) 70%, transparent);
	}

	.armor::before {
		content: '';
		position: absolute;
		inset: 2px;
		clip-path: inherit;
		background: radial-gradient(
			circle at 50% 35%,
			color-mix(in srgb, var(--class-color, var(--orb-highlight)) 30%, #05070c),
			#05070c 80%
		);
	}

	.armor > span {
		position: relative;
		margin-top: -0.75rem;
	}

	.armor > span > span:first-child {
		text-shadow: 0 2px 3px rgba(0, 0, 0, 0.9);
	}

	.radar.has-tip {
		cursor: help;
	}

	.step {
		background: color-mix(in srgb, var(--class-color, var(--orb-highlight)) 18%, transparent);
		border: 1px solid color-mix(in srgb, var(--class-color, var(--orb-highlight)) 40%, transparent);
	}

	.stat-hover {
		cursor: help;
		outline: none;
	}

	.stat-hover:focus-visible,
	.radar:focus-visible {
		outline: 1px solid var(--orb-highlight);
	}

	.stat-table > div:nth-child(odd) {
		background: color-mix(in srgb, var(--orb-highlight) 7%, transparent);
	}

	.stat-table > div {
		border-left: 2px solid
			color-mix(in srgb, var(--class-color, var(--orb-highlight)) 60%, transparent);
	}
</style>
