<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexSection } from '$lib/data/orbitalVelocity/codexTypes';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { classLabel, shortClassTag, SIZE_CLASSES } from '$lib/data/orbitalVelocity/sizeClasses';
	import { sightTable, sightText, SIZE_EXAMPLES } from '$lib/data/orbitalVelocity/sizeGuide';
	import CodexCards from './CodexCards.svelte';
	import CodexLineup from './CodexLineup.svelte';
	import CodexTable from './CodexTable.svelte';

	interface Props {
		section: CodexSection;
		sections: CodexSection[];
		links: CodexLinks;
		preview: ComponentProps<typeof CodexLineup>['preview'];
		onopen: (page: CodexPage) => void;
	}

	let { section, sections, links, preview, onopen }: Props = $props();

	const cards = $derived(
		section.entries.map((entry) => {
			const size = SIZE_CLASSES.find(({ id }) => id === entry.id)!;
			return {
				section: section.id,
				entry: { ...entry, name: shortClassTag(size.id), tag: size.name }
			};
		})
	);

	/** Equipment that no ship of the smallest size can fit, by the smallest size that can. */
	const gear = $derived(
		SIZE_CLASSES.slice(1).flatMap((size) => {
			const entries = sections.flatMap(({ id, entries }) =>
				entries
					.filter(({ corner }) => corner === size.letter)
					.map((entry) => ({ section: id, entry }))
			);
			return entries.length ? [{ size, entries }] : [];
		})
	);

	const lineup = SIZE_CLASSES.map(({ id }) => SHIPS[SIZE_EXAMPLES[id]]);
</script>

<div class="flex flex-col gap-10">
	<div class="flex flex-col gap-5">
		{#each section.intro ?? [section.about] as line, at (at)}
			<p class="m-0 max-w-4xl text-lg text-orb-muted">{line}</p>
		{/each}
		<CodexCards label={section.title} entries={cards} {onopen} />
	</div>
	<section class="m-0 flex flex-col gap-5">
		<h3 class="game-heading m-0">At the same scale</h3>
		<CodexLineup ships={lineup} {preview} {onopen} />
	</section>
	<section class="m-0 flex flex-col gap-4">
		<h3 class="game-heading m-0">Gear that needs a bigger ship</h3>
		<p class="m-0 max-w-4xl text-lg text-orb-muted">
			There’s a size A ship that can fit almost everything else, if it has the room and the right
			hardpoint.
		</p>
		{#each gear as { size, entries } (size.id)}
			<h4 class="game-label m-0">{classLabel(size)} and up</h4>
			<CodexCards label={classLabel(size)} {entries} {onopen} />
		{/each}
	</section>
	<section class="m-0 flex flex-col gap-4">
		<h3 class="game-heading m-0">How close you have to be to lock on</h3>
		{#each sightText() as line (line)}
			<p class="m-0 max-w-4xl text-lg text-white">{line}</p>
		{/each}
		<CodexTable table={sightTable()} {links} plain {onopen} />
	</section>
</div>
