<script lang="ts">
	import { TIMEWALKING, difficultySlots, type WowDifficultySlot } from '$lib/data/wow/difficulties';
	import { SPEC_ROLE, wowKeyColor } from '$lib/wow/format';
	import type { WowInstanceDifficulty, WowInstanceProgress, WowProgressData } from '$lib/types/wow';

	type Kind = 'raids' | 'dungeons';

	const MIN_TOOLTIP_WIDTH = 260;
	const KINDS: Kind[] = ['raids', 'dungeons'];
	// The journal's tier for this season's Mythic+ dungeons, the only ones the rating covers.
	const CURRENT_SEASON = 'Current Season';

	let { progress }: { progress: WowProgressData } = $props();

	let expansionId = $state<number | null>(null);
	let hovered = $state<{
		instance: WowInstanceProgress;
		kind: Kind;
		x: number;
		top: number;
		bottom: number;
		width: number;
		/** The description didn't fit on the tile, so the tooltip carries it in full. */
		cut: boolean;
	} | null>(null);

	const expansion = $derived(
		progress.expansions.find((e) => e.id === expansionId) ?? progress.expansions[0]
	);

	// This season's raids are already shown under their own expansion.
	const kinds = $derived(
		expansion?.name === CURRENT_SEASON ? KINDS.filter((k) => k !== 'raids') : KINDS
	);

	/** The difficulties this instance comes in, so Naxxramas shows 10 and 25 but no heroic. */
	const ROLE_GLYPH: Record<string, string> = { Tank: '🛡', Healer: '✚', DPS: '⚔' };

	/** A run's length as the game shows it, 30:43 or 1:02:10. */
	function runTime(ms: number) {
		const total = Math.round(ms / 1000);
		const h = Math.floor(total / 3600);
		const m = Math.floor((total % 3600) / 60);
		const s = String(total % 60).padStart(2, '0');
		return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
	}

	// Optional bosses the journal lists after a raid's real end, on every difficulty.
	const OPTIONAL_LAST = new Set(['Algalon the Observer']);

	function slotsFor(instance: WowInstanceProgress, kind: Kind) {
		// Siege of Orgrimmar's old 10 and 25-player kills were carried over to Heroic and Mythic, and
		// Blizzard still reports them under both names. When the journal has moved a raid to Mythic
		// and lists no old sizes, the old-size records are those copies, so they're left out.
		const mirrored =
			instance.modes?.includes('MYTHIC') && !instance.modes.some((m) => m.startsWith('LEGACY_'));
		const kills = instance.difficulties
			.map((d) => d.type)
			.filter((t) => !(mirrored && t.startsWith('LEGACY_')));
		const modes = instance.modes?.length
			? [...instance.modes, ...kills]
			: kind === 'raids'
				? (expansion?.raidModes ?? [])
				: (expansion?.dungeonModes ?? []);
		// Raids from before flexible sizes now only run as Normal through Timewalking,
		// so the journal's Normal on them is the Timewalking version.
		// Siege of Orgrimmar had both sizes and flexible ones, so a Mythic mode marks a real Normal.
		const legacy =
			kind === 'raids' && modes.some((m) => m.startsWith('LEGACY_')) && !modes.includes('MYTHIC');
		const slots = difficultySlots(modes).map((s) => (legacy && s.label === 'N' ? TIMEWALKING : s));
		// The season view is about Mythic+, so it only asks whether each dungeon was done on Mythic.
		return expansion?.name === CURRENT_SEASON ? slots.filter((s) => s.label === 'M') : slots;
	}

	/** Every raid boss and dungeon in the expansion, and how many were killed or finished at least once. */
	const bossTally = $derived.by(() => {
		let killed = 0;
		let total = 0;
		for (const kind of kinds) {
			for (const instance of expansion?.[kind] ?? []) {
				const slots = slotsFor(instance, kind);
				// Blizzard only records a dungeon's final boss, so a dungeon counts once, as finished or not.
				if (kind === 'dungeons') {
					total++;
					if (runCount(instance, slots)) killed++;
					continue;
				}
				// A fight with an Alliance and a Horde version counts once, as a character only meets its own.
				const fights = new Map<string, boolean>();
				for (const boss of bossesOf(instance)) {
					const fight = boss.name.replace(/ \((Alliance|Horde)\)$/, '');
					const done = slots.some((slot) => killedIn(instance, slot, boss.id));
					fights.set(fight, (fights.get(fight) ?? false) || done);
				}
				total += fights.size;
				for (const done of fights.values()) if (done) killed++;
			}
		}
		return { killed, total };
	});

	function selectExpansion(id: number) {
		expansionId = id;
		hovered = null;
	}

	function stepExpansion(step: number) {
		const index = progress.expansions.findIndex((e) => e.id === expansion?.id);
		const next = progress.expansions[index + step];
		if (next) selectExpansion(next.id);
	}

	/** The furthest the character got in a slot. */
	function bestIn(
		instance: WowInstanceProgress,
		slot: WowDifficultySlot
	): WowInstanceDifficulty | undefined {
		return instance.difficulties
			.filter((d) => slot.types.includes(d.type))
			.sort((a, b) => b.completed / (b.total || 1) - a.completed / (a.total || 1))[0];
	}

	/** Every boss in the instance, falling back to the ones Blizzard listed kills for. */
	function bossesOf(instance: WowInstanceProgress) {
		if (instance.bosses?.length) return instance.bosses;
		const seen = new Map<number, string>();
		for (const d of instance.difficulties) for (const b of d.bosses) seen.set(b.id, b.name);
		return [...seen].map(([id, name]) => ({ id, name }));
	}

	/** Times the boss was killed on that difficulty, when Blizzard says. */
	function killCount(instance: WowInstanceProgress, slot: WowDifficultySlot, bossId: number) {
		return bestIn(instance, slot)?.bosses.find((b) => b.id === bossId)?.kills ?? 0;
	}

	function killedIn(instance: WowInstanceProgress, slot: WowDifficultySlot, bossId: number) {
		const d = bestIn(instance, slot);
		if (!d) return false;
		// A full clear with no boss list counts every boss; with one, only the bosses on it
		// (a Horde clear of Icecrown leaves out the Alliance gunship battle).
		if (!d.bosses.length) return !!d.total && d.completed >= d.total;
		return (d.bosses.find((b) => b.id === bossId)?.kills ?? 0) > 0;
	}

	function slotState(d: WowInstanceDifficulty | undefined) {
		if (!d) return 'none';
		return d.total && d.completed >= d.total ? 'done' : 'partial';
	}

	/**
	 * The boss that ends a run. The journal lists optional bosses last, so these are skipped: ones a
	 * full clear can leave out (Throne of Thunder's Ra-den) and Ulduar's Algalon, who is on every size.
	 */
	function finalBossId(instance: WowInstanceProgress, slots: WowDifficultySlot[]) {
		const fullClears = slots
			.map((slot) => bestIn(instance, slot))
			.filter((d) => d && d.total && d.completed >= d.total && d.bosses.length);
		const bosses = bossesOf(instance);
		const final = bosses.findLast(
			(b) =>
				!OPTIONAL_LAST.has(b.name) &&
				fullClears.every((d) => d!.bosses.some((killed) => killed.id === b.id))
		);
		return (final ?? bosses.at(-1))?.id;
	}

	/** Times the instance's final boss died, added up over every shown difficulty. */
	function runCount(instance: WowInstanceProgress, slots: WowDifficultySlot[]) {
		const lastId = finalBossId(instance, slots);
		let runs = 0;
		for (const slot of slots) {
			const bosses = bestIn(instance, slot)?.bosses ?? [];
			// Blizzard only records a dungeon's final boss, so that one entry stands in for it.
			const last = bosses.find((b) => b.id === lastId) ?? (bosses.length === 1 ? bosses[0] : null);
			runs += last?.kills ?? 0;
		}
		return runs;
	}

	function showTooltip(instance: WowInstanceProgress, kind: Kind, el: HTMLElement) {
		const rect = el.getBoundingClientRect();
		// Lined up under the card and as wide as it, unless the card is too narrow to read.
		const width = Math.max(rect.width, MIN_TOOLTIP_WIDTH);
		const x = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
		const lore = el.querySelector<HTMLElement>('.lore');
		// A few pixels over is just the last line's descenders, not a hidden line.
		const cut = !!lore && lore.scrollHeight > lore.clientHeight + 6;
		hovered = { instance, kind, x, width, top: rect.top, bottom: rect.bottom, cut };
	}

	// The tooltip is placed against the window, so any scroll (the page or a panel) moves its card away.
	$effect(() => {
		const hide = () => (hovered = null);
		document.addEventListener('scroll', hide, true);
		return () => document.removeEventListener('scroll', hide, true);
	});

	/** Below the card when it fits, otherwise above it. */
	function placeTooltip(node: HTMLElement) {
		if (!hovered) return;
		const fitsBelow = hovered.bottom + node.offsetHeight + 8 < window.innerHeight;
		node.style.top = `${fitsBelow ? hovered.bottom + 4 : Math.max(8, hovered.top - node.offsetHeight - 4)}px`;
	}
</script>

{#snippet overTime()}
	<svg
		class="inline-block h-[1em] w-[1em] align-middle"
		viewBox="0 0 16 16"
		fill="none"
		stroke="currentColor"
		stroke-width="1.75"
		stroke-linecap="round"
		aria-label="Over time"
		role="img"
	>
		<circle cx="8" cy="8" r="6.25" />
		<path d="M8 4.5V8l2.5 1.75" />
	</svg>
{/snippet}

{#snippet chevron(direction: 'left' | 'right' | 'down')}
	<svg
		class="block h-5 w-5"
		viewBox="0 0 20 20"
		fill="none"
		stroke="currentColor"
		stroke-width="2.25"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"
	>
		<path
			d={direction === 'left'
				? 'M12.5 4.5 7 10l5.5 5.5'
				: direction === 'right'
					? 'M7.5 4.5 13 10l-5.5 5.5'
					: 'M5 7.5l5 5 5-5'}
		/>
	</svg>
{/snippet}

<div class="space-y-4 p-4 pb-3 md:px-5">
	{#if !progress.expansions.length || !expansion}
		<p class="mb-0 text-sm text-orb-muted">
			No dungeon or raid data from Battle.net for this character.
		</p>
	{:else}
		<div
			class="grid grid-cols-[minmax(0,1fr)] items-center gap-x-6 gap-y-3 lg:grid-cols-[1fr_auto_1fr]"
		>
			<div class="flex min-w-0 items-center gap-0.5">
				<button
					type="button"
					class="btn-ghost step-arrow"
					aria-label="Newer expansion"
					disabled={expansion.id === progress.expansions[0]?.id}
					onclick={() => stepExpansion(-1)}>{@render chevron('left')}</button
				>
				<span class="relative min-w-0">
					<select
						class="expansion-select"
						aria-label="Expansion"
						value={expansion.id}
						onchange={(e) => selectExpansion(Number(e.currentTarget.value))}
					>
						{#each progress.expansions as exp (exp.id)}
							<option value={exp.id}
								>{exp.name === CURRENT_SEASON ? 'Current Mythic Season' : exp.name}</option
							>
						{/each}
					</select>
					<span
						class="pointer-events-none absolute top-1/2 right-1 -translate-y-1/2 text-orb-muted"
						aria-hidden="true">{@render chevron('down')}</span
					>
				</span>
				<button
					type="button"
					class="btn-ghost step-arrow"
					aria-label="Older expansion"
					disabled={expansion.id === progress.expansions.at(-1)?.id}
					onclick={() => stepExpansion(1)}>{@render chevron('right')}</button
				>
			</div>

			{#if bossTally.total}
				<div
					class="tally relative h-8 w-full overflow-hidden lg:w-80"
					title="Raid bosses killed and dungeons finished at least once, on any difficulty"
				>
					<span
						class="tally-fill absolute inset-y-0 left-0"
						style="width: {(bossTally.killed / bossTally.total) * 100}%"
					></span>
					<span
						class="relative flex h-full items-center justify-between gap-2 px-3 text-sm font-semibold tabular-nums"
					>
						<span>{bossTally.killed} / {bossTally.total}</span>
						<span>{Math.floor((bossTally.killed / bossTally.total) * 100)}%</span>
					</span>
				</div>
			{:else}
				<span></span>
			{/if}

			<div
				class="flex flex-wrap gap-4 text-xs uppercase tracking-wide text-orb-subtle lg:justify-end"
			>
				<span class="flex items-center gap-1.5"><span class="dot dot-done"></span>Cleared</span>
				<span class="flex items-center gap-1.5"><span class="dot dot-partial"></span>Partial</span>
				<span class="flex items-center gap-1.5"><span class="dot dot-none"></span>Not done</span>
				{#if expansion.name === CURRENT_SEASON}
					<span class="flex items-center gap-1.5 text-sm"
						>{@render overTime()}<span class="text-xs">Over time</span></span
					>
				{/if}
			</div>
		</div>

		{#each kinds as kind (kind)}
			{@const instances = expansion[kind]}
			{#if instances.length}
				<div class="space-y-2">
					{#if kind === 'dungeons' && progress.mythicRating && expansion.name === CURRENT_SEASON}
						<p class="subsection-label items-baseline">
							Mythic+ Rating
							<span
								class="rating text-2xl font-bold tracking-normal tabular-nums"
								style="color: {progress.mythicRating.color ?? 'inherit'};"
								>{progress.mythicRating.rating.toLocaleString()}</span
							>
						</p>
					{:else}
						<p class="subsection-label">{kind === 'raids' ? 'Raids' : 'Dungeons'}</p>
					{/if}
					<ul
						class="grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))] gap-2.5 pl-0"
					>
						{#each instances as instance (instance.id)}
							{@const slots = slotsFor(instance, kind)}
							{@const runs = runCount(instance, slots)}
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<li
								class="instance relative aspect-[2/1] overflow-hidden rounded border outline-none"
								class:raid={kind === 'raids'}
								class:mythic={expansion.name === CURRENT_SEASON}
								tabindex="0"
								onmouseenter={(e) => showTooltip(instance, kind, e.currentTarget)}
								onmouseleave={() => (hovered = null)}
								onfocus={(e) => showTooltip(instance, kind, e.currentTarget)}
								onblur={() => (hovered = null)}
							>
								{#if instance.tile}
									<img
										src={instance.tile}
										alt=""
										loading="lazy"
										class="tile absolute inset-0 h-full w-full object-cover"
										onerror={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
									/>
								{/if}
								<span class="shade absolute inset-0"></span>
								<span class="portal-glow pointer-events-none absolute inset-0"></span>

								{#if instance.description}
									<span
										class="lore absolute inset-x-0 top-0 bottom-10 line-clamp-5 overflow-hidden px-3 pt-2 text-xs leading-tight text-orb-highlight italic sm:line-clamp-10"
										>{instance.description}</span
									>
								{/if}

								{#if instance.bestKey}
									<span
										class="best-key absolute inset-0 flex items-center justify-center text-5xl font-bold tabular-nums"
										style="color: {wowKeyColor(instance.bestKey.level)};"
										title={instance.bestKey.timed
											? 'Best key this season (timed)'
											: 'Best key this season (over time)'}
										><span class="relative"
											>+{instance.bestKey.level}{#if !instance.bestKey.timed}<span
													class="absolute top-1 -right-6 text-xl leading-none"
													>{@render overTime()}</span
												>{/if}</span
										></span
									>
								{/if}
								{#if runs && expansion.name !== CURRENT_SEASON}
									<span
										class="clear absolute top-2 right-2 tabular-nums"
										title="Final boss killed {runs.toLocaleString()} {runs === 1
											? 'time'
											: 'times'}, across all difficulties"
										>{runs.toLocaleString()} {runs === 1 ? 'run' : 'runs'}</span
									>
								{/if}

								<span class="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3">
									<span class="name min-w-0 text-base leading-tight font-semibold text-white"
										>{instance.name}<span class="sr-only">
											({kind === 'raids' ? 'raid' : 'dungeon'})</span
										></span
									>
									<span class="flex shrink-0 gap-1.5">
										{#each slots as slot (slot.label)}
											<span class="flex flex-col items-center gap-1" title={slot.name}>
												<span class="text-xs leading-none text-orb-muted">{slot.label}</span>
												<span class="dot dot-{slotState(bestIn(instance, slot))}"></span>
											</span>
										{/each}
									</span>
								</span>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		{/each}
	{/if}
</div>

{#if hovered}
	{@const instance = hovered.instance}
	{@const slots = slotsFor(instance, hovered.kind)}
	{@const bosses = bossesOf(instance)}
	{@const season = expansion?.name === CURRENT_SEASON}
	<div
		class="pointer-events-none fixed z-50 space-y-3 rounded border border-border-faint bg-bg-deep p-3 shadow-panel"
		style="left: {hovered.x}px; width: {hovered.width}px;"
		{@attach placeTooltip}
	>
		{#if hovered.cut && instance.description}
			<p class="mb-4 text-xs leading-snug text-orb-muted italic">{instance.description}</p>
		{/if}
		{#if season && instance.bestKey}
			{@const key = instance.bestKey}
			<div class="space-y-2.5 text-xs">
				<div class="flex items-start justify-between gap-3">
					<div>
						<p class="mb-0 text-orb-muted">Best run this season</p>
						<p
							class="mb-0 text-2xl leading-tight font-bold"
							style="color: {wowKeyColor(key.level)};"
						>
							+{key.level}
						</p>
					</div>
					<div class="text-right tabular-nums">
						{#if key.duration}
							<p class="mb-0 text-base font-semibold text-white">{runTime(key.duration)}</p>
						{/if}
						<p class="mb-0 {key.timed ? 'text-success' : 'text-danger-muted'}">
							{key.timed ? 'Timed' : 'Over time'}
						</p>
						{#if key.rating}
							<p class="mb-0" style="color: {wowKeyColor(key.level)};">
								Rating {Math.round(key.rating).toLocaleString()}
							</p>
						{/if}
					</div>
				</div>
				{#if key.affixes?.length}
					<p class="mb-0 text-orb-highlight">
						<span class="text-orb-subtle">Affixes:</span>
						{key.affixes.map((a) => a.name).join(', ')}
					</p>
				{/if}
				{#if key.party?.length}
					<ul class="mb-0 list-none space-y-0.5 border-t border-border-faint/30 pt-2 pl-0">
						{#each key.party as member (member.name + member.realm)}
							<li class="flex justify-between gap-2">
								<span class="min-w-0 truncate">
									<span class="role" aria-hidden="true"
										>{ROLE_GLYPH[SPEC_ROLE[member.spec ?? ''] ?? ''] ?? '•'}</span
									>
									<span class="font-semibold text-white">{member.name}</span>
									{#if member.spec}<span class="text-orb-subtle"> {member.spec}</span>{/if}
								</span>
								{#if member.itemLevel}
									<span class="shrink-0 text-orb-muted tabular-nums">{member.itemLevel}</span>
								{/if}
							</li>
						{/each}
					</ul>
				{/if}
				{#if key.completedAt}
					<p class="mb-0 text-orb-subtle">
						{new Date(key.completedAt).toLocaleDateString('en-US', {
							month: 'short',
							day: 'numeric',
							year: 'numeric'
						})}
					</p>
				{/if}
			</div>
		{:else if season}
			<p class="mb-0 text-xs text-orb-subtle">No keystone run this season.</p>
		{:else if hovered.kind === 'dungeons' && slots.length}
			<!-- Blizzard only records a dungeon's final boss, so each difficulty just shows its runs -->
			<dl class="mb-0 text-xs">
				{#each slots as slot (slot.label)}
					{@const runs = runCount(instance, [slot])}
					<div
						class="flex justify-between gap-3 border-t border-border-faint/30 py-1 first:border-t-0"
					>
						<dt class={runs ? 'text-orb-highlight' : 'text-orb-subtle'}>{slot.name}</dt>
						<dd class="mb-0 tabular-nums {runs ? 'font-semibold text-success' : 'text-orb-subtle'}">
							{runs ? `${runs.toLocaleString()} ${runs === 1 ? 'run' : 'runs'}` : '–'}
						</dd>
					</div>
				{/each}
			</dl>
		{:else if bosses.length && slots.length}
			<table class="w-full border-collapse text-xs">
				<thead>
					<tr>
						<th class="pb-1 text-left font-normal text-orb-subtle">Boss</th>
						{#each slots as slot (slot.label)}
							{@const d = bestIn(instance, slot)}
							<th class="w-9 pb-1 text-center font-semibold text-orb-muted" title={slot.name}>
								{slot.label}
								<span class="block font-normal text-orb-subtle tabular-nums"
									>{d ? `${d.completed}/${d.total}` : '–'}</span
								>
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each bosses as boss (boss.id)}
						{@const any = slots.some((slot) => killedIn(instance, slot, boss.id))}
						<tr class="border-t border-border-faint/30">
							<td
								class="max-w-0 truncate py-0.5 pr-2 {any
									? 'text-orb-highlight'
									: 'text-orb-subtle'}">{boss.name}</td
							>
							{#each slots as slot (slot.label)}
								{@const killed = killedIn(instance, slot, boss.id)}
								{@const kills = killCount(instance, slot, boss.id)}
								<td
									class="text-center tabular-nums {killed ? 'text-success' : 'text-orb-subtle'}"
									aria-label="{slot.name}: {killed
										? kills
											? `${kills} ${kills === 1 ? 'kill' : 'kills'}`
											: 'done'
										: 'not done'}">{killed ? (kills ? kills.toLocaleString() : '✓') : '–'}</td
								>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		{:else if !instance.difficulties.length}
			<p class="mb-0 text-xs text-orb-subtle">Not completed on any difficulty yet.</p>
		{/if}
	</div>
{/if}

<style>
	/* Three rows of cards fit the panel without scrolling; the panel is a size container */
	@media (min-width: 48rem) {
		.instance {
			max-height: calc((100cqh - 10rem) / 3);
		}
	}

	/* Tinted like the swirl of each kind's entrance portal: blue for dungeons, green for raids */
	.instance {
		--portal: #3f9bff;
		border-color: color-mix(in srgb, var(--portal) 55%, transparent);
		background: #05070c;
		box-shadow: inset 0 -18px 24px -14px color-mix(in srgb, var(--portal) 45%, transparent);
		transition:
			border-color 150ms ease,
			box-shadow 150ms ease;
	}

	.instance.raid {
		--portal: #4be36b;
	}

	/* This season's Mythic+ dungeons glow epic purple, like a keystone */
	.instance.mythic {
		--portal: #a335ee;
	}

	.instance:hover,
	.instance:focus-visible {
		border-color: var(--portal);
		box-shadow:
			0 0 0 1px color-mix(in srgb, var(--portal) 50%, transparent),
			0 0 14px color-mix(in srgb, var(--portal) 35%, transparent);
	}

	.tile {
		opacity: 0.9;
		transition:
			opacity 200ms ease,
			transform 300ms ease;
	}

	.instance:hover .tile {
		opacity: 1;
		transform: scale(1.04);
	}

	.shade {
		background: linear-gradient(
			to top,
			rgba(0, 0, 0, 0.9) 0%,
			rgba(0, 0, 0, 0.2) 45%,
			transparent 100%
		);
	}

	/* Cinzel stands in for the carved serif of the game's zone and dungeon titles */
	.name {
		font-family: 'Cinzel', serif;
		letter-spacing: 0.02em;
		text-shadow:
			0 1px 3px rgba(0, 0, 0, 0.95),
			0 0 8px rgba(0, 0, 0, 0.7);
	}

	/* The expansion reads as the view's title, so the select drops its field frame */
	.expansion-select {
		max-width: 100%;
		appearance: none;
		border: 0;
		background: transparent;
		padding: 0.125rem 1.75rem 0.125rem 0.25rem;
		color: #fff;
		font-size: 1.25rem;
		font-weight: 700;
		line-height: 1.3;
		cursor: pointer;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
	}

	.expansion-select:hover,
	.expansion-select:focus-visible {
		color: var(--orb-highlight);
		outline: none;
	}

	.expansion-select option {
		background: var(--orb-bg-deep);
		color: var(--orb-highlight);
		font-size: 0.875rem;
		font-weight: 400;
	}

	.step-arrow {
		display: grid;
		place-items: center;
		padding: 0.25rem;
		color: var(--orb-highlight);
	}

	.step-arrow:disabled {
		opacity: 0.25;
	}

	/* Framed like the achievement window's bars */
	.tally {
		border: 1px solid var(--orb-border);
		border-radius: 2px;
		background: linear-gradient(to bottom, #020a14, var(--orb-bg-deep));
		box-shadow:
			inset 0 0 0 1px rgba(0, 0, 0, 0.8),
			0 1px 2px rgba(0, 0, 0, 0.6);
		color: #fff;
		text-shadow: 0 1px 2px #000;
	}

	.tally-fill {
		background: linear-gradient(
			to bottom,
			color-mix(in srgb, var(--orb-highlight) 55%, var(--orb-accent)) 0%,
			var(--orb-accent) 55%,
			var(--orb-bg-mid) 100%
		);
		box-shadow: inset 0 1px 0 color-mix(in srgb, var(--orb-highlight) 50%, transparent);
	}

	.portal-glow {
		background: radial-gradient(
			ellipse at 0% 100%,
			color-mix(in srgb, var(--portal) 45%, transparent) 0%,
			color-mix(in srgb, var(--portal) 15%, transparent) 35%,
			transparent 60%
		);
		transition: opacity 200ms ease;
	}

	.instance:hover .portal-glow {
		opacity: 0;
	}

	/* On hover the art darkens and the adventure guide text fades in over it */
	.lore {
		opacity: 0;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.95);
		transition: opacity 200ms ease;
	}

	.shade::after {
		content: '';
		position: absolute;
		inset: 0;
		background: rgba(0, 0, 0, 0.72);
		opacity: 0;
		transition: opacity 200ms ease;
	}

	.instance:hover .lore,
	.instance:focus-visible .lore,
	.instance:hover .shade::after,
	.instance:focus-visible .shade::after {
		opacity: 1;
	}

	.best-key,
	.clear {
		transition: opacity 200ms ease;
	}

	.instance:hover:has(.lore) .best-key,
	.instance:hover:has(.lore) .clear,
	.instance:focus-visible:has(.lore) .best-key,
	.instance:focus-visible:has(.lore) .clear {
		opacity: 0;
	}

	.best-key {
		pointer-events: none;
		text-shadow:
			0 2px 6px rgba(0, 0, 0, 0.95),
			0 0 24px rgba(0, 0, 0, 0.8);
	}

	.rating {
		text-shadow: 0 0 12px currentColor;
	}

	.clear {
		color: var(--orb-highlight);
		font-size: 0.875rem;
		font-weight: 700;
		line-height: 1.2;
		text-shadow:
			0 1px 3px rgba(0, 0, 0, 0.95),
			0 0 8px rgba(0, 0, 0, 0.8);
	}

	.role {
		display: inline-block;
		width: 1.1em;
		color: var(--orb-muted);
	}

	.dot {
		display: inline-block;
		flex-shrink: 0;
		width: 0.625rem;
		height: 0.625rem;
		border: 1px solid color-mix(in srgb, var(--orb-highlight) 35%, transparent);
		border-radius: 9999px;
		background: rgba(0, 0, 0, 0.5);
	}

	.dot-partial {
		background: linear-gradient(
			to right,
			color-mix(in srgb, var(--orb-highlight) 60%, transparent) 50%,
			rgba(0, 0, 0, 0.5) 50%
		);
	}

	.dot-done {
		border-color: var(--orb-highlight);
		background: var(--orb-highlight);
		box-shadow:
			0 0 4px var(--orb-highlight),
			0 0 10px color-mix(in srgb, var(--orb-highlight) 60%, transparent);
	}
</style>
