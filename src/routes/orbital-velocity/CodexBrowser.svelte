<script lang="ts">
	import type { CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexEntry, CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import CodexCards from './CodexCards.svelte';

	interface Props {
		section: CodexSection;
		onopen: (page: CodexPage) => void;
	}

	let { section, onopen }: Props = $props();

	/** The entries under their headings, or all together if they have none. */
	const groups = $derived.by(() => {
		const found = new Map<string, CodexEntry[]>();
		for (const entry of section.entries) {
			const group = entry.group ?? '';
			found.set(group, [...(found.get(group) ?? []), entry]);
		}
		return [...found];
	});
</script>

<div class="flex flex-col gap-5">
	{#each section.intro ?? [section.about] as line, at (at)}
		<p class="m-0 max-w-4xl text-lg text-orb-muted">{line}</p>
	{/each}
	{#each groups as [group, entries] (group)}
		<section class="m-0 flex flex-col gap-3">
			{#if group}
				<h3 class="game-heading m-0">
					{group}
					<span class="text-sm tracking-normal text-orb-subtle tabular-nums">{entries.length}</span>
				</h3>
			{/if}
			<CodexCards
				label={group || section.title}
				entries={entries.map((entry) => ({ section: section.id, entry }))}
				{onopen}
			/>
		</section>
	{:else}
		<p class="game-empty">Nothing here yet.</p>
	{/each}
	{#if section.unseen}
		<p class="m-0 text-orb-subtle">
			{section.unseen.toLocaleString('en-US')} more you haven’t come across yet.
		</p>
	{/if}
</div>
