<script lang="ts">
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexNotes } from '$lib/data/orbitalVelocity/codexTypes';
	import CodexText from './CodexText.svelte';

	interface Props {
		notes: CodexNotes[];
		links: CodexLinks;
		/** The page they're on, which they don't link to. */
		page: CodexPage;
		onopen: (page: CodexPage) => void;
	}

	let { notes, links, page, onopen }: Props = $props();

	const good = $derived(notes.flatMap(({ good = [] }) => good));
	const bad = $derived(notes.flatMap(({ bad = [] }) => bad));

	/** A name in front of a colon can be the page of what the rest is about. */
	function partsOf(text: string) {
		const name = /^[^:.]+(?=: )/.exec(text)?.[0] ?? '';
		return [
			...(name ? links.inList(name, page) : []),
			...links.inText(text.slice(name.length), page)
		];
	}
</script>

{#snippet side(title: string, lines: string[], tone: string)}
	<section class="m-0 flex flex-col gap-1.5">
		<h4 class="game-label m-0" style:color={tone}>{title}</h4>
		<ul class="m-0 flex list-none flex-col gap-1.5 p-0">
			{#each lines as text, at (at)}
				<li class="m-0"><CodexText parts={partsOf(text)} {onopen} /></li>
			{/each}
		</ul>
	</section>
{/snippet}

<div class="grid max-w-4xl gap-x-10 gap-y-4 text-lg text-white sm:grid-cols-2">
	{#if good.length}{@render side('Good', good, 'var(--orb-success)')}{/if}
	{#if bad.length}{@render side('Bad', bad, 'var(--orb-danger)')}{/if}
</div>
