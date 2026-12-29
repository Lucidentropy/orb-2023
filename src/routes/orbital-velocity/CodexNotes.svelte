<script lang="ts">
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexNotes } from '$lib/data/orbitalVelocity/codexTypes';
	import { CAREER_ICONS } from './careerIcons';
	import CodexText from './CodexText.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		notes: CodexNotes[];
		links: CodexLinks;
		/** The page they're on, which they don't link to. */
		page: CodexPage;
		onopen: (page: CodexPage) => void;
	}

	let { notes, links, page, onopen }: Props = $props();

	/** A name in front of a colon can be the page of what the rest is about. */
	function partsOf(text: string) {
		const name = /^[^:.]+(?=: )/.exec(text)?.[0] ?? '';
		return [
			...(name ? links.inList(name, page) : []),
			...links.inText(text.slice(name.length), page)
		];
	}
</script>

{#snippet line(sign: '+' | '−', text: string)}
	<li class="m-0 flex gap-2">
		<span
			class={['w-3 shrink-0', sign === '+' ? 'text-(--orb-success)' : 'text-(--orb-danger)']}
			aria-hidden="true">{sign}</span
		>
		<span><CodexText parts={partsOf(text)} {onopen} /></span>
	</li>
{/snippet}

<div class="flex max-w-3xl flex-col gap-4 text-lg text-orb-highlight">
	{#each notes as { title, career, good = [], bad = [], text, edge }, at (at)}
		<div class="flex flex-col gap-2">
			{#if title}
				<h4 class="game-heading m-0">
					{#if career}<StatusIcon icon={CAREER_ICONS[career]} class="size-5" />{/if}
					{title}
				</h4>
			{/if}
			{#if text}
				<p class="m-0"><CodexText parts={links.inText(text, page)} {onopen} /></p>
			{/if}
			{#if edge}
				<p class="m-0"><span class="text-white">Only this class:</span> {edge}</p>
			{/if}
			{#if good.length || bad.length}
				<ul class="m-0 flex list-none flex-col gap-1 p-0">
					{#each good as text (text)}{@render line('+', text)}{/each}
					{#each bad as text (text)}{@render line('−', text)}{/each}
				</ul>
			{/if}
		</div>
	{/each}
</div>
