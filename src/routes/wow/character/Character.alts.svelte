<script lang="ts">
	import { max_level } from '$lib/data/wow/editions';
	import { realmSuffix } from '$lib/wow/characters';
	import { wowClassColor, wowClassName, wowSpecName } from '$lib/wow/format';
	import type { WowEnrichedMember } from '$lib/types/wow';

	let {
		detectedAlts = [],
		onSelectMember
	}: {
		detectedAlts: WowEnrichedMember[];
		onSelectMember?: (member: WowEnrichedMember) => void;
	} = $props();

	const level = (a: WowEnrichedMember) => a.character?.level ?? 0;
	const ilvl = (a: WowEnrichedMember) => a.details?.equipped_item_level ?? 0;

	const altGroups = $derived.by(() => {
		const maxAlts = detectedAlts.filter((a) => level(a) >= max_level);
		const buckets = new Map<string, WowEnrichedMember[]>();
		for (const a of detectedAlts.filter((a) => level(a) < max_level)) {
			const floor = Math.floor(level(a) / 10) * 10;
			const key = `${floor}–${floor + 9}`;
			if (!buckets.has(key)) buckets.set(key, []);
			buckets.get(key)!.push(a);
		}
		const groups: { label: string; alts: WowEnrichedMember[] }[] = [];
		if (maxAlts.length) groups.push({ label: 'Max Level', alts: maxAlts });
		for (const [label, alts] of [...buckets.entries()].sort(
			(a, b) => parseInt(b[0]) - parseInt(a[0])
		)) {
			groups.push({ label, alts });
		}
		return groups;
	});

	const maxCount = $derived(detectedAlts.filter((a) => level(a) >= max_level).length);
	const best = $derived(
		detectedAlts.reduce<WowEnrichedMember | null>(
			(top, a) => (ilvl(a) > (top ? ilvl(top) : 0) ? a : top),
			null
		)
	);
	const classCount = $derived(
		new Set(detectedAlts.map((a) => a.character?.playable_class?.id).filter(Boolean)).size
	);
</script>

<div class="space-y-5 p-4 md:p-5">
	{#if detectedAlts.length === 0}
		<p class="mb-0 text-sm text-orb-muted">No alts found for this character.</p>
	{:else}
		<p class="mb-0 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm text-orb-muted">
			<span
				><span class="text-2xl font-bold text-white tabular-nums">{detectedAlts.length}</span>
				alt{detectedAlts.length === 1 ? '' : 's'}</span
			>
			<span><span class="font-semibold text-white tabular-nums">{maxCount}</span> at max level</span
			>
			<span
				><span class="font-semibold text-white tabular-nums">{classCount}</span>
				class{classCount === 1 ? '' : 'es'}</span
			>
			{#if best && ilvl(best)}
				<span>
					Highest item level
					<button
						type="button"
						class="btn-row font-semibold hover:underline"
						style="color: {wowClassColor(best.character?.playable_class?.id)};"
						onclick={() => onSelectMember?.(best)}>{best.character?.name}</button
					>
					<span class="font-semibold text-white tabular-nums">{ilvl(best)}</span>
				</span>
			{/if}
		</p>

		{#each altGroups as group, i (group.label)}
			<div class="space-y-2" class:pt-8={i === 0}>
				<p class="subsection-label">
					{group.label}
					<span class="text-orb-subtle tabular-nums">({group.alts.length})</span>
				</p>
				<div class="grid grid-cols-[repeat(auto-fill,minmax(13.5rem,1fr))] gap-2">
					{#each group.alts as alt (alt.character?.id)}
						{@const classId = alt.character?.playable_class?.id}
						{@const spec = wowSpecName(alt.details?.active_spec?.name ?? null)}
						<button
							type="button"
							class="alt-card btn-row relative flex w-full items-center gap-2.5 overflow-hidden rounded border border-border-faint/40 p-2 text-left"
							style="--class-color: {wowClassColor(classId)};"
							onclick={() => onSelectMember?.(alt)}
						>
							{#if classId}
								<img
									src="/images/wow/character_bg_{classId}.webp"
									alt=""
									class="backdrop absolute inset-0 h-full w-full object-cover"
								/>
							{/if}
							<span class="shade absolute inset-0"></span>

							{#if alt.avatarUrl}
								<img
									src={alt.avatarUrl}
									alt=""
									loading="lazy"
									class="avatar relative h-11 w-11 shrink-0 rounded object-cover"
									onerror={(e) =>
										((e.currentTarget as HTMLImageElement).style.visibility = 'hidden')}
								/>
							{:else}
								<span class="avatar relative block h-11 w-11 shrink-0 rounded bg-black/50"></span>
							{/if}

							<span class="relative block min-w-0 flex-1 leading-tight">
								<span class="name block truncate text-sm font-semibold">
									{alt.character?.name || 'Unknown'}<span
										class="text-xs font-normal text-orb-subtle"
										>{realmSuffix(alt.character?.realm?.slug)}</span
									>
								</span>
								<span class="flex items-center gap-1.5 text-xs text-orb-highlight">
									<img
										src="/images/wow/icon_class_{classId}.jpg"
										alt=""
										class="h-3 w-3 rounded-sm"
									/>
									<span class="truncate">{spec ? `${spec} ` : ''}{wowClassName(classId)}</span>
								</span>
								<span class="block text-xs text-orb-muted"
									>Level <span class="font-semibold text-white">{level(alt) || '—'}</span></span
								>
							</span>

							{#if ilvl(alt)}
								<span class="ilvl relative shrink-0" title="Item level">
									<span class="relative text-xs font-bold tabular-nums">{ilvl(alt)}</span>
								</span>
							{/if}
						</button>
					{/each}
				</div>
			</div>
		{/each}
	{/if}
</div>

<style>
	.alt-card {
		border-left: 2px solid var(--class-color);
		background: #05070c;
		transition:
			border-color 150ms ease,
			box-shadow 150ms ease;
	}

	.alt-card:hover,
	.alt-card:focus-visible {
		border-color: var(--class-color);
		box-shadow:
			0 0 0 1px color-mix(in srgb, var(--class-color) 50%, transparent),
			0 0 14px color-mix(in srgb, var(--class-color) 30%, transparent);
	}

	.backdrop {
		opacity: 0.3;
		filter: blur(2px);
	}

	.shade {
		background:
			linear-gradient(to right, rgba(0, 0, 0, 0.8), rgba(0, 0, 0, 0.55)),
			linear-gradient(
				135deg,
				color-mix(in srgb, var(--class-color) 18%, transparent),
				transparent 50%
			);
	}

	.avatar {
		border: 1px solid color-mix(in srgb, var(--class-color) 70%, #000);
		box-shadow: 0 0 6px color-mix(in srgb, var(--class-color) 30%, transparent);
	}

	.name {
		color: var(--class-color);
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
	}

	/* Item level in a small hexagon edged in the class color, like the character's own badge */
	.ilvl {
		display: grid;
		place-items: center;
		width: 2.25rem;
		height: 2.5rem;
		clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
		background: var(--class-color);
		color: #fff;
	}

	.ilvl::before {
		content: '';
		position: absolute;
		inset: 1.5px;
		clip-path: inherit;
		background: radial-gradient(
			circle at 50% 30%,
			color-mix(in srgb, var(--class-color) 40%, #000) 0%,
			#05070c 80%
		);
	}
</style>
