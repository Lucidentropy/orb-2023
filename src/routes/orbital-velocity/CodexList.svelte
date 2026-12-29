<script lang="ts">
	import type { CodexFound, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import CodexCards from './CodexCards.svelte';

	/** The most entries shown before the button for the others. */
	const MOST = 24;

	interface Props {
		title: string;
		found: CodexFound[];
		/** Whatever else was in the list. */
		rest?: string;
		onopen: (page: CodexPage) => void;
	}

	let { title, found, rest = '', onopen }: Props = $props();

	let all = $state(false);
	const shown = $derived(all ? found : found.slice(0, MOST));
	/** Systems are many and look alike, so their names do. */
	const isPictured = ({ section, entry }: CodexFound) => !!entry.picture && section !== 'systems';
	const cards = $derived(shown.filter(isPictured));
	const names = $derived(shown.filter((one) => !isPictured(one)));
</script>

<section class="m-0 flex flex-col gap-3">
	<h4 class="game-heading m-0">
		{title}
		<span class="text-sm tracking-normal text-orb-subtle tabular-nums">{found.length}</span>
	</h4>
	{#if cards.length}
		<CodexCards label={title} entries={cards} {onopen} />
	{/if}
	{#if names.length}
		<ul class="names m-0 grid list-none gap-2 p-0" aria-label={title}>
			{#each names as { section, entry } (`${section}:${entry.id}`)}
				<li class="m-0">
					<button class="game-tile" onclick={() => onopen({ section, id: entry.id })}>
						<span class="truncate">{entry.name}</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}
	{#if rest}<p class="m-0 text-orb-muted">And {rest}.</p>{/if}
	{#if found.length > shown.length}
		<button class="game-btn-secondary self-start" onclick={() => (all = true)}>
			Show all {found.length}
		</button>
	{/if}
</section>

<style>
	.names {
		grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
	}
</style>
