<script lang="ts">
	import { difficultySlots, type WowDifficultySlot } from '$lib/data/wow/difficulties';
	import type { WowInstanceDifficulty, WowInstanceProgress, WowProgressData } from '$lib/types/wow';

	type Kind = 'raids' | 'dungeons';

	const TOOLTIP_WIDTH = 288;

	let { progress }: { progress: WowProgressData } = $props();

	let expansionId = $state<number | null>(null);
	let kind = $state<Kind>('raids');
	let hovered = $state<{ instance: WowInstanceProgress; x: number; top: number; bottom: number } | null>(null);

	const expansion = $derived(
		progress.expansions.find((e) => e.id === expansionId) ?? progress.expansions[0]
	);
	const instances = $derived(expansion?.[kind] ?? []);
	const slots = $derived(
		expansion ? difficultySlots(kind === 'raids' ? expansion.raidModes : expansion.dungeonModes) : []
	);

	function selectExpansion(id: number) {
		expansionId = id;
		hovered = null;
		const exp = progress.expansions.find((e) => e.id === id);
		if (exp && !exp[kind].length) kind = kind === 'raids' ? 'dungeons' : 'raids';
	}

	function stepExpansion(step: number) {
		const index = progress.expansions.findIndex((e) => e.id === expansion?.id);
		const next = progress.expansions[index + step];
		if (next) selectExpansion(next.id);
	}

	/** The furthest the character got in a slot. */
	function bestIn(instance: WowInstanceProgress, slot: WowDifficultySlot): WowInstanceDifficulty | undefined {
		return instance.difficulties
			.filter((d) => slot.types.includes(d.type))
			.sort((a, b) => b.completed / (b.total || 1) - a.completed / (a.total || 1))[0];
	}

	function slotState(d: WowInstanceDifficulty | undefined) {
		if (!d) return 'none';
		return d.total && d.completed >= d.total ? 'done' : 'partial';
	}

	function showTooltip(instance: WowInstanceProgress, el: HTMLElement) {
		if (!instance.difficulties.length) return;
		const rect = el.getBoundingClientRect();
		const x = Math.max(8, Math.min(rect.right - TOOLTIP_WIDTH, window.innerWidth - TOOLTIP_WIDTH - 8));
		hovered = { instance, x, top: rect.top, bottom: rect.bottom };
	}

	/** Below the row when it fits, otherwise above it. */
	function placeTooltip(node: HTMLElement) {
		if (!hovered) return;
		const fitsBelow = hovered.bottom + node.offsetHeight + 8 < window.innerHeight;
		node.style.top = `${fitsBelow ? hovered.bottom + 4 : Math.max(8, hovered.top - node.offsetHeight - 4)}px`;
	}
</script>

<svelte:window onscroll={() => (hovered = null)} />

<div class="p-5 space-y-8">
	{#if progress.mythicRating}
		<div class="space-y-2">
			<p class="section-label">Mythic+</p>
			<p class="mb-0 text-sm text-orb-muted">
				Rating this season
				<span class="ml-1 text-lg font-bold" style="color: {progress.mythicRating.color ?? 'inherit'}">{progress.mythicRating.rating.toLocaleString()}</span>
			</p>
		</div>
	{/if}

	<div class="space-y-3">
		<p class="section-label">Dungeons &amp; Raids</p>

		{#if !progress.expansions.length || !expansion}
			<p class="text-sm text-orb-muted">No dungeon or raid data from Battle.net for this character.</p>
		{:else}
			<div class="flex flex-wrap items-center gap-2">
				<div class="flex items-center gap-1">
				<button
					type="button"
					class="btn-ghost px-2 py-1.5 text-sm"
					aria-label="Newer expansion"
					disabled={expansion.id === progress.expansions[0]?.id}
					onclick={() => stepExpansion(-1)}
				>&larr;</button>
				<select
					class="field-input w-auto py-1.5 text-sm"
					aria-label="Expansion"
					value={expansion.id}
					onchange={(e) => selectExpansion(Number(e.currentTarget.value))}
				>
					{#each progress.expansions as exp (exp.id)}
						<option value={exp.id}>{exp.name}</option>
					{/each}
				</select>
				<button
					type="button"
					class="btn-ghost px-2 py-1.5 text-sm"
					aria-label="Older expansion"
					disabled={expansion.id === progress.expansions.at(-1)?.id}
					onclick={() => stepExpansion(1)}
				>&rarr;</button>
				</div>
				<div class="flex gap-1">
					{#each ['raids', 'dungeons'] as const as k (k)}
						<button
							type="button"
							class="btn-filter text-xs uppercase tracking-wide"
							aria-pressed={kind === k}
							disabled={!expansion[k].length}
							onclick={() => { kind = k; hovered = null; }}
						>{k === 'raids' ? 'Raids' : 'Dungeons'}</button>
					{/each}
				</div>
			</div>

			{#if !instances.length}
				<p class="text-sm text-orb-muted">No {kind} in this expansion.</p>
			{:else}
				<div>
					<div class="flex items-center gap-3 border-b border-border-faint/40 px-2 pb-1.5 text-[10px] uppercase tracking-wide text-orb-subtle">
						<span class="flex-1">{kind === 'raids' ? 'Raid' : 'Dungeon'}</span>
						<span class="flex">
							{#each slots as slot (slot.label)}
								<span class="w-5 text-center" title={slot.name}>{slot.label}</span>
							{/each}
						</span>
					</div>

					<ul class="list-none pl-0 divide-y divide-border-faint/40 border-b border-border-faint/40">
						{#each instances as instance (instance.id)}
							{@const any = instance.difficulties.length > 0}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<li
								class="flex items-center gap-3 px-2 py-2 outline-none hover:bg-orb-highlight/[0.05] focus:bg-orb-highlight/[0.05]"
								tabindex={any ? 0 : undefined}
								onmouseenter={(e) => showTooltip(instance, e.currentTarget)}
								onmouseleave={() => (hovered = null)}
								onfocus={(e) => showTooltip(instance, e.currentTarget)}
								onblur={() => (hovered = null)}
							>
								<span class="min-w-0 flex-1 truncate text-sm {any ? 'text-orb-highlight' : 'text-orb-subtle'}">{instance.name}</span>
								{#if instance.bestKey}
									<span
										class="shrink-0 text-sm font-semibold text-orb-highlight"
										title={instance.bestKey.timed ? 'Best key this season (timed)' : 'Best key this season (over time)'}
									>+{instance.bestKey.level}{instance.bestKey.timed ? '' : '*'}</span>
								{/if}
								<span class="flex shrink-0">
									{#each slots as slot (slot.label)}
										<span class="flex w-5 justify-center"><span class="dot dot-{slotState(bestIn(instance, slot))}"></span></span>
									{/each}
								</span>
							</li>
						{/each}
					</ul>

					<div class="flex flex-wrap justify-end gap-4 px-2 pt-2 text-[10px] uppercase tracking-wide text-orb-subtle">
						<span class="flex items-center gap-1.5"><span class="dot dot-done"></span>Cleared</span>
						<span class="flex items-center gap-1.5"><span class="dot dot-partial"></span>Partial</span>
						<span class="flex items-center gap-1.5"><span class="dot dot-none"></span>Not done</span>
					</div>
				</div>
			{/if}
		{/if}
	</div>
</div>

{#if hovered}
	{@const instance = hovered.instance}
	<div
		class="pointer-events-none fixed z-50 space-y-3 rounded border border-border-faint bg-bg-deep p-3 shadow-panel"
		style="left: {hovered.x}px; width: {TOOLTIP_WIDTH}px;"
		{@attach placeTooltip}
	>
		<p class="mt-0 border-b border-border-faint/40 pb-2 text-sm font-semibold leading-tight text-white">{instance.name}</p>
		{#each [...slots].reverse() as slot (slot.label)}
			{@const d = bestIn(instance, slot)}
			<div class="space-y-1">
				<div class="flex items-center justify-between gap-2 text-xs">
					<span class="flex items-center gap-1.5 text-orb-highlight"><span class="dot dot-{slotState(d)}"></span>{d?.name ?? slot.name}</span>
					<span class="text-orb-subtle">{d ? `${d.completed}/${d.total}` : 'Not done'}</span>
				</div>
				{#if d && d.completed < d.total}
					<ul class="list-none space-y-0.5 pl-4">
						{#each d.bosses as boss (boss.id)}
							<li class="flex justify-between gap-2 text-xs">
								<span class="truncate {boss.kills ? 'text-orb-highlight' : 'text-orb-subtle'}">{boss.name}</span>
								<span class="shrink-0 {boss.kills ? 'text-success' : 'text-orb-subtle'}" aria-label={boss.kills ? 'Done' : 'Not done'}>{boss.kills ? '✓' : '–'}</span>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		{/each}
	</div>
{/if}

<style>
	.dot {
		display: inline-block;
		flex-shrink: 0;
		width: 0.625rem;
		height: 0.625rem;
		border-radius: 9999px;
		border: 1px solid color-mix(in srgb, var(--orb-highlight) 35%, transparent);
	}

	.dot-partial {
		background: linear-gradient(to right, color-mix(in srgb, var(--orb-highlight) 60%, transparent) 50%, transparent 50%);
	}

	.dot-done {
		background: var(--orb-highlight);
		border-color: var(--orb-highlight);
		box-shadow:
			0 0 4px var(--orb-highlight),
			0 0 10px color-mix(in srgb, var(--orb-highlight) 60%, transparent);
	}
</style>
