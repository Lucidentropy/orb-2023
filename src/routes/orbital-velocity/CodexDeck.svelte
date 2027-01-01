<script lang="ts">
	import { OPPONENTS, whereToFind } from '$lib/data/orbitalVelocity/arcadian';
	import { ACES, CARD_GAME, CARDS, tally } from '$lib/data/orbitalVelocity/arcadianCards';
	import type { CodexLinks, CodexPage } from '$lib/data/orbitalVelocity/codexLinks';
	import type { CodexEntry } from '$lib/data/orbitalVelocity/codexTypes';
	import CodexText from './CodexText.svelte';
	import Difficulty from './ui/Difficulty.svelte';
	import StarsCard from './ui/StarsCard.svelte';

	interface Props {
		cards: NonNullable<CodexEntry['cards']>;
		links: CodexLinks;
		/** The page it's on, which it doesn't link to. */
		page: CodexPage;
		onopen: (page: CodexPage) => void;
	}

	let { cards, links, page, onopen }: Props = $props();

	const player = $derived(cards.player ? OPPONENTS[cards.player] : undefined);
	const deck = $derived(cards.unbeaten ? [] : Object.entries(tally(player?.deck ?? [])));
	const about = $derived(
		[
			player?.about,
			player &&
				`Starts with ${player.hull.toLocaleString('en-US')} hull and gets ${player.reactor} charge a turn.`,
			player?.ace &&
				!cards.unbeaten &&
				`Their ace is ${ACES[player.ace].name}. ${ACES[player.ace].text}`
		].filter((line) => !!line)
	);
</script>

<section class="m-0 flex flex-col gap-4">
	<h4 class="game-heading m-0">Cards in {CARD_GAME}</h4>
	<div class="flex flex-wrap gap-x-8 gap-y-4">
		{#if cards.own}
			<div class="h-64 w-44 shrink-0"><StarsCard id={cards.own} /></div>
		{/if}
		<div class="flex max-w-2xl min-w-0 flex-1 basis-72 flex-col gap-3 text-lg text-white">
			{#if player}<Difficulty level={player.level} />{/if}
			{#each about as line, at (at)}<p class="m-0">{line}</p>{/each}
			{#if player && cards.own}
				<p class="m-0">
					<span class="text-orb-highlight">Getting their card:</span>
					<CodexText parts={links.inText(whereToFind(cards.own), page)} {onopen} />
				</p>
			{/if}
			{#if cards.unbeaten}
				<p class="m-0">Beat them at cards to see the deck they play.</p>
			{/if}
		</div>
	</div>
	{#if deck.length}
		<h5 class="game-label m-0">The deck they play</h5>
		<ul class="deck m-0 grid list-none gap-3 p-0">
			{#each deck as [id, count] (id)}
				<li class="m-0">
					<div class="h-52"><StarsCard {id} /></div>
					<p class="m-0 pt-1 text-center text-orb-muted tabular-nums">
						<span class="sr-only">{CARDS[id].name}:</span>
						{count} in the deck
					</p>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<style>
	.deck {
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
	}
</style>
