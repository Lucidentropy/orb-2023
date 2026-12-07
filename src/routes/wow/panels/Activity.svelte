<script lang="ts">
	import { activityTimestamp } from '$lib/wow/activity';
	import { wowClassColor } from '$lib/wow/format';
	import type { WowActivityItem, WowApiResponse } from '$lib/types/wow';

	type Kind = 'achievement' | 'level' | 'loot' | 'boss' | 'other';

	interface NewsEntry {
		kind: Kind;
		time: number;
		character: string | null;
		classId: number | null;
		/** What happened, after the character's name. */
		verb: string;
		/** The achievement, item or encounter, shown highlighted. */
		subject: string | null;
		achievementId: number | null;
	}

	const {
		wowData = null,
		rosterMap = {}
	}: {
		wowData?: WowApiResponse | null;
		rosterMap?: Record<string, { classId?: number }>;
		onSelectMember?: (member: never) => void;
	} = $props();

	const PAGE_SIZE = 12;
	const GLYPHS: Record<Kind, string> = {
		achievement: '★',
		level: '▲',
		loot: '◆',
		boss: '☠',
		other: '•'
	};

	let page = $state(1);

	function classOf(character?: { name?: string; realm?: { slug?: string } }) {
		if (!character?.name || !character.realm?.slug) return null;
		return rosterMap[`${character.name.toLowerCase()}-${character.realm.slug}`]?.classId ?? null;
	}

	/** Turns one Blizzard activity into a line of news. */
	function toEntry(item: WowActivityItem): NewsEntry {
		const raw = activityTimestamp(item);
		const time = raw && !isNaN(new Date(raw).getTime()) ? new Date(raw).getTime() : 0;
		const base = { time, character: null, classId: null, subject: null, achievementId: null };

		if (item.character_achievement) {
			const who = item.character_achievement.character;
			const name = item.character_achievement.achievement?.name ?? 'an achievement';
			return {
				...base,
				kind: /^Level \d+$/.test(name) ? 'level' : 'achievement',
				character: who?.name ?? 'Unknown',
				classId: classOf(who),
				verb: 'earned',
				subject: name,
				achievementId: item.character_achievement.achievement?.id ?? null
			};
		}
		if (item.guild_achievement) {
			return {
				...base,
				kind: 'achievement',
				character: 'The guild',
				verb: 'earned',
				subject: item.guild_achievement.achievement?.name ?? 'a guild achievement',
				achievementId: item.guild_achievement.achievement?.id ?? null
			};
		}
		if (item.character_level_up) {
			const who = item.character_level_up.character;
			return {
				...base,
				kind: 'level',
				character: who?.name ?? 'Unknown',
				classId: classOf(who),
				verb: 'reached',
				subject: `Level ${item.character_level_up.level ?? '?'}`
			};
		}
		if (item.item_looted) {
			const who = item.item_looted.character;
			return {
				...base,
				kind: 'loot',
				character: who?.name ?? 'Unknown',
				classId: classOf(who),
				verb: 'looted',
				subject: item.item_looted.item?.name ?? 'an item'
			};
		}
		if (item.encounter_completed) {
			return {
				...base,
				kind: 'boss',
				verb: 'The guild defeated',
				subject: item.encounter_completed.encounter?.name ?? 'an encounter'
			};
		}
		return { ...base, kind: 'other', verb: 'Guild activity recorded' };
	}

	const entries = $derived(
		Array.isArray(wowData?.activity?.activities)
			? (wowData.activity.activities as WowActivityItem[])
					.filter(Boolean)
					.map(toEntry)
					.sort((a, b) => b.time - a.time)
			: []
	);

	const totalPages = $derived(Math.max(1, Math.ceil(entries.length / PAGE_SIZE)));

	$effect(() => {
		if (page > totalPages) page = totalPages;
	});

	/** This page's news, split into days. */
	const days = $derived.by(() => {
		const groups: { label: string; entries: NewsEntry[] }[] = [];
		for (const entry of entries.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)) {
			const label = dayLabel(entry.time);
			const last = groups.at(-1);
			if (last?.label === label) last.entries.push(entry);
			else groups.push({ label, entries: [entry] });
		}
		return groups;
	});

	function dayLabel(time: number) {
		if (!time) return 'Undated';
		const day = new Date(time);
		const today = new Date();
		const yesterday = new Date();
		yesterday.setDate(today.getDate() - 1);
		if (day.toDateString() === today.toDateString()) return 'Today';
		if (day.toDateString() === yesterday.toDateString()) return 'Yesterday';
		return day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
	}

	const clock = (time: number) =>
		time ? new Date(time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';

	function setPage(next: number) {
		page = Math.min(Math.max(1, next), totalPages);
	}
</script>

{#snippet pager()}
	<nav class="pager flex-nowrap" aria-label="Guild news pages">
		<button
			type="button"
			class="pager-btn"
			aria-label="Newer news"
			disabled={page === 1}
			onclick={() => setPage(page - 1)}>←</button
		>
		<span class="px-2 text-xs whitespace-nowrap text-orb-muted tabular-nums"
			>{page} / {totalPages}</span
		>
		<button
			type="button"
			class="pager-btn"
			aria-label="Older news"
			disabled={page === totalPages}
			onclick={() => setPage(page + 1)}>→</button
		>
	</nav>
{/snippet}

<section class="flex h-full flex-col space-y-4">
	<p class="section-label">Guild News</p>

	<div
		class="news-frame flex min-h-0 flex-1 flex-col overflow-hidden rounded border border-border-faint/60"
	>
		<div class="scroll-panel min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-3">
			{#if entries.length}
				{#each days as day (day.label)}
					<p class="subsection-label mt-3 mb-1.5">{day.label}</p>
					<ol class="timeline mb-0 list-none space-y-0.5 pl-0">
						{#each day.entries as entry, i (i)}
							<li class="entry flex items-start gap-3 rounded px-2 py-1.5" data-kind={entry.kind}>
								<span
									class="glyph mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs"
									>{GLYPHS[entry.kind]}</span
								>
								<p class="mb-0 min-w-0 flex-1 text-sm leading-snug text-orb-muted">
									{#if entry.character}
										<span
											class="font-semibold"
											style="color: {entry.classId ? wowClassColor(entry.classId) : '#fff'};"
											>{entry.character}</span
										>
									{/if}
									{entry.verb}
									{#if entry.subject}
										{#if entry.achievementId}
											<a
												href="https://www.wowhead.com/achievement={entry.achievementId}"
												data-wowhead="achievement={entry.achievementId}"
												target="_blank"
												rel="noopener noreferrer"
												class="subject font-semibold no-underline">{entry.subject}</a
											>
										{:else}
											<span class="subject font-semibold">{entry.subject}</span>
										{/if}
									{/if}
								</p>
								<span class="mt-0.5 shrink-0 text-xs text-orb-subtle tabular-nums"
									>{clock(entry.time)}</span
								>
							</li>
						{/each}
					</ol>
				{/each}
			{:else}
				<p class="mt-3 mb-0 text-sm text-orb-muted">No recent guild activity returned.</p>
			{/if}
		</div>

		<div
			class="flex items-center justify-between gap-3 border-t border-border-faint/60 bg-black/30 px-4 py-2.5"
		>
			<p class="mb-0 text-xs text-orb-muted tabular-nums">
				{entries.length ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min(
					page * PAGE_SIZE,
					entries.length
				)}
				of {entries.length}
			</p>
			{@render pager()}
		</div>
	</div>
</section>

<style>
	.news-frame {
		background: linear-gradient(to bottom, rgba(2, 10, 20, 0.85), rgba(4, 20, 40, 0.55));
		box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6);
	}

	/* A thin line runs down through the glyphs, tying each day's news together */
	.timeline {
		position: relative;
	}

	.timeline::before {
		content: '';
		position: absolute;
		top: 0.75rem;
		bottom: 0.75rem;
		left: calc(0.5rem + 0.75rem - 0.5px);
		width: 1px;
		background: color-mix(in srgb, var(--orb-highlight) 18%, transparent);
	}

	.entry {
		position: relative;
		--tone: var(--orb-highlight);
		transition: background-color 150ms ease;
	}

	.entry:hover {
		background: rgba(255, 255, 255, 0.03);
	}

	.entry[data-kind='achievement'] {
		--tone: #f4c33f;
	}

	.entry[data-kind='level'] {
		--tone: var(--orb-success);
	}

	.entry[data-kind='loot'] {
		--tone: #a335ee;
	}

	.entry[data-kind='boss'] {
		--tone: var(--orb-danger);
	}

	.glyph {
		position: relative;
		border: 1px solid color-mix(in srgb, var(--tone) 60%, transparent);
		background: radial-gradient(circle, color-mix(in srgb, var(--tone) 22%, #05070c), #05070c 75%);
		color: var(--tone);
		box-shadow: 0 0 8px color-mix(in srgb, var(--tone) 20%, transparent);
	}

	.subject {
		color: var(--tone);
	}

	a.subject:hover {
		color: #fff;
	}
</style>
