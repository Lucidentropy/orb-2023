<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { CodexEntry } from '$lib/data/orbitalVelocity/codex';
	import PrevNext from './PrevNext.svelte';

	interface Props {
		entries: CodexEntry[];
		/** The ID of the entry that's shown. */
		picked: string;
		/** What each entry is, such as "ship". */
		noun: string;
		onpick: (id: string) => void;
		/** A small picture of the entry at the top of its card. */
		thumb?: Snippet<[CodexEntry]>;
		/** The line under each name. The first fact if not given. */
		subtitle?: (entry: CodexEntry) => string;
	}

	let { entries, picked, noun, onpick, thumb, subtitle }: Props = $props();

	const index = $derived(
		Math.max(
			0,
			entries.findIndex(({ id }) => id === picked)
		)
	);
</script>

<div class="flex min-w-0 flex-col gap-2">
	<div class="flex items-center justify-between gap-3 border-b border-border-faint pb-2">
		<span class="section-label m-0"
			>{entries.length} {entries.length === 1 ? noun : `${noun}s`}</span
		>
		<PrevNext {index} count={entries.length} {noun} onpick={(at) => onpick(entries[at].id)} />
	</div>
	<ul
		class="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-2 p-0"
		aria-label="{noun}s"
	>
		{#each entries as entry, at (`${entry.edit ?? noun}:${entry.id}:${at}`)}
			<li class="m-0">
				<button
					class="game-tile game-card"
					aria-pressed={at === index}
					onclick={() => onpick(entry.id)}
				>
					{#if thumb}
						{@render thumb(entry)}
					{/if}
					<span class="min-w-0">
						<span class="game-text block leading-tight text-white">{entry.name}</span>
						<span class="block truncate text-xs text-orb-muted"
							>{subtitle ? subtitle(entry) : (entry.facts[0]?.[1] ?? '')}</span
						>
					</span>
				</button>
			</li>
		{/each}
	</ul>
</div>
