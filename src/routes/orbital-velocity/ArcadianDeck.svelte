<script lang="ts">
	import { cardsOf, deckOf, deckProblem } from '$lib/data/orbitalVelocity/arcadian';
	import {
		CARD_IDS,
		CARDS,
		DECK_SIZE,
		spread,
		STARTER_DECK,
		tally
	} from '$lib/data/orbitalVelocity/arcadianCards';
	import type { PilotHoldings } from '$lib/types/orbitalVelocity';
	import type { ArcadianCard, CardId } from '$lib/types/ovArcadian';
	import { untrack } from 'svelte';
	import CardPicture from './ui/CardPicture.svelte';
	import StarsCard, { toneOf } from './ui/StarsCard.svelte';
	import HoverTip from './ui/HoverTip.svelte';
	import MissingCard from './ui/MissingCard.svelte';

	interface Props {
		holdings: Pick<PilotHoldings, 'cards' | 'crew'>;
		/** A deck that can be played, or null for the starter deck. */
		onchange: (deck: CardId[] | null) => void;
	}

	let { holdings, onchange }: Props = $props();

	const TABS = [
		{ id: 'guns', label: 'Guns' },
		{ id: 'torpedoes', label: 'Torpedoes' },
		{ id: 'cover', label: 'Cover' },
		{ id: 'repairs', label: 'Repairs' },
		{ id: 'electronics', label: 'Electronics' },
		{ id: 'maneuvers', label: 'Maneuvers' },
		{ id: 'captains', label: 'Captains' },
		{ id: 'crew', label: 'Crew' }
	] as const;
	type Tab = (typeof TABS)[number]['id'];

	function tabOf({ kind, captain, electronic }: ArcadianCard): Tab {
		if (captain) return 'captains';
		if (electronic) return 'electronics';
		if (kind === 'crew') return 'crew';
		if (kind === 'guard') return 'cover';
		if (kind === 'repair') return 'repairs';
		if (kind === 'maneuver') return 'maneuvers';
		return kind === 'torpedo' ? 'torpedoes' : 'guns';
	}

	let tab = $state<Tab>('guns');
	let hint = $state('');
	let owned = $derived(cardsOf(holdings));
	let counts = $state.raw(tally(untrack(() => deckOf(holdings))));
	let deck = $derived(CARD_IDS.flatMap((id) => Array<CardId>(counts[id] ?? 0).fill(id)));
	let problem = $derived(deckProblem(deck, owned));
	let shown = $derived(CARD_IDS.filter((id) => tabOf(CARDS[id]) === tab));
	let yours = $derived(shown.filter((id) => owned[id]));
	let missing = $derived(shown.filter((id) => !owned[id]));

	const inDeck = (id: CardId) => counts[id] ?? 0;

	function change(next: Record<CardId, number>) {
		counts = next;
		hint = '';
		if (!problem) onchange(spread(counts));
	}

	const takeOut = (id: CardId) => change({ ...counts, [id]: inDeck(id) - 1 });

	/** Puts a card in the deck, in place of another one if it's dropped on it. */
	function putIn(id: CardId, instead?: CardId) {
		if (instead === id) return;
		if (inDeck(id) >= owned[id])
			return void (hint =
				owned[id] === 1 ? 'It’s in your deck already.' : 'All of yours are in your deck already.');
		if (deck.length < DECK_SIZE) return change({ ...counts, [id]: inDeck(id) + 1 });
		if (!instead)
			return void (hint =
				'Your deck is full. Drop it on a card to swap them, or take one out first.');
		change({ ...counts, [instead]: inDeck(instead) - 1, [id]: inDeck(id) + 1 });
	}

	function reset() {
		counts = tally(STARTER_DECK);
		hint = '';
		onchange(null);
	}

	/** The card that's being dragged, and whether it comes from the deck. */
	let drag = $state.raw<{ id: CardId; from: 'deck' | 'cards' } | null>(null);
	/** The place in the deck it's over, or -1. */
	let under = $state(-1);
	let overDeck = $state(false);
	let carried = $state<HTMLElement>();
	/** A click follows when a card is dropped where it came from, and shouldn't do anything. */
	let dropped = false;
	let letGo = () => {};
	$effect(() => () => letGo());

	function grab(start: PointerEvent, id: CardId, from: 'deck' | 'cards') {
		if (start.button || !start.isPrimary) return;
		letGo();
		const follow = ({ clientX, clientY }: PointerEvent) => {
			const below = document.elementFromPoint(clientX, clientY);
			overDeck = !!below?.closest('[data-deck]');
			under = Number(below?.closest<HTMLElement>('[data-slot]')?.dataset.slot ?? -1);
			if (carried) carried.style.translate = `${clientX}px ${clientY}px`;
		};
		const moved = (event: PointerEvent) => {
			if (event.pointerId !== start.pointerId) return;
			const { clientX, clientY } = event;
			if (!drag) {
				if (Math.hypot(clientX - start.clientX, clientY - start.clientY) < 6) return;
				if (from === 'cards' && inDeck(id) >= owned[id]) {
					letGo();
					return putIn(id);
				}
				hint = '';
				drag = { id, from };
			}
			follow(event);
		};
		const done = (event: PointerEvent) => {
			if (event.pointerId !== start.pointerId) return;
			const dragged = !!drag;
			if (dragged) follow(event);
			const [into, instead] = [overDeck, deck[under]];
			letGo();
			if (!dragged) return;
			dropped = true;
			setTimeout(() => (dropped = false));
			if (event.type !== 'pointerup') return;
			if (from === 'cards' && into) putIn(id, instead);
			if (from === 'deck' && !into) takeOut(id);
		};
		letGo = () => {
			drag = null;
			under = -1;
			overDeck = false;
			removeEventListener('pointermove', moved);
			removeEventListener('pointerup', done);
			removeEventListener('pointercancel', done);
		};
		addEventListener('pointermove', moved);
		addEventListener('pointerup', done);
		addEventListener('pointercancel', done);
	}

	const click = (act: () => void) => () => {
		if (!dropped) act();
	};
</script>

{#snippet small(id: CardId)}
	<span class={['small', CARDS[id].rarity]} style:--tone={toneOf(CARDS[id])}>
		<CardPicture {id} class="min-h-0 w-full flex-1" />
		<span class="name">{CARDS[id].name}</span>
	</span>
{/snippet}

<div class={['builder', drag && 'dragging']}>
	<section
		class={['deck', drag?.from === 'cards' && 'wanted', overDeck && 'over']}
		data-deck
		aria-label="Your deck"
	>
		<div class="flex items-baseline justify-between gap-3">
			<h4 class="game-heading m-0">Your deck</h4>
			<span
				class={['text-xl tabular-nums', problem ? 'text-(--orb-warning)' : 'text-white']}
				role="status">{deck.length} / {DECK_SIZE}</span
			>
		</div>
		<ul class="slots" aria-label="Cards in your deck">
			{#each { length: DECK_SIZE }, at (at)}
				{@const id = deck[at]}
				<li
					class={['slot', under === at && drag?.from === 'cards' && 'target']}
					data-slot={at}
					oncontextmenu={(event) => {
						event.preventDefault();
						if (id && !drag) takeOut(id);
					}}
				>
					{#if id}
						<HoverTip class="block h-full">
							<button
								aria-label="Take out {CARDS[id].name}"
								onpointerdown={(event) => grab(event, id, 'deck')}
								onclick={click(() => takeOut(id))}>{@render small(id)}</button
							>
							{#snippet tip()}
								{#if !drag}<span class="block h-64 w-44"><StarsCard {id} /></span>{/if}
							{/snippet}
						</HoverTip>
					{/if}
				</li>
			{/each}
		</ul>
		<p class={['m-0 min-h-10 leading-tight', hint || problem ? 'text-(--orb-warning)' : '']}>
			{hint ||
				(problem
					? `${problem}. Until then you play your last full deck.`
					: 'Drag cards in and out, or right-click to take one out.')}
		</p>
		<div class="flex flex-wrap gap-2">
			<button class="game-btn-secondary game-btn-small" onclick={reset}>Starter deck</button>
		</div>
	</section>
	<section class="flex min-h-0 min-w-0 flex-col" aria-label="Your cards">
		<div class="game-tabs tabs" role="tablist" aria-label="Kinds of cards">
			{#each TABS as { id, label } (id)}
				<button
					class="game-tab"
					role="tab"
					aria-selected={tab === id}
					onclick={() => {
						tab = id;
						hint = '';
					}}>{label}</button
				>
			{/each}
		</div>
		{#key tab}
			<div class="cards" role="tabpanel" aria-label={TABS.find(({ id }) => id === tab)!.label}>
				{#if yours.length}
					<ul class="grid-of">
						{#each yours as id (id)}
							{@const all = inDeck(id) >= owned[id]}
							<li class="m-0">
								<button
									class={['whole', all && 'all']}
									aria-label="Put in {CARDS[id].name}. {CARDS[id].text}"
									onpointerdown={(event) => grab(event, id, 'cards')}
									onclick={click(() => putIn(id))}><StarsCard {id} /></button
								>
								<p class="m-0 pt-1 text-center text-sm text-orb-muted tabular-nums">
									{inDeck(id)} of {owned[id]} in your deck
								</p>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="m-0">You haven’t found any of these yet.</p>
				{/if}
				{#if missing.length}
					<h4 class="game-heading mt-4">Still to find</h4>
					<ul class="grid-of">
						{#each missing as id (id)}<li class="m-0"><MissingCard {id} /></li>{/each}
					</ul>
				{/if}
			</div>
		{/key}
	</section>
	{#if drag}
		<span
			bind:this={carried}
			class="carried"
			popover="manual"
			aria-hidden="true"
			{@attach (node) => (node as HTMLElement).showPopover()}>{@render small(drag.id)}</span
		>
	{/if}
</div>

<style>
	.builder {
		display: grid;
		min-height: 0;
		flex: 1;
		grid-template-columns: minmax(18rem, 2fr) 3fr;
		grid-template-rows: minmax(0, 1fr);
		gap: 1.25rem;
	}

	.dragging {
		cursor: grabbing;
		user-select: none;
	}

	.deck {
		display: flex;
		min-height: 0;
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.75rem;
		border: 1px solid var(--orb-border);
	}

	.wanted {
		border-color: var(--orb-highlight);
	}

	.over.wanted {
		background: var(--game-lit);
	}

	.slots {
		display: grid;
		min-height: 0;
		max-height: 36rem;
		flex: 1;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		grid-template-rows: repeat(4, minmax(0, 1fr));
		gap: 0.375rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.slot {
		min-height: 0;
		margin: 0;
		border: 1px dashed var(--orb-border);
		border-radius: 0.375rem;
	}

	.slot:has(button) {
		border-color: transparent;
	}

	.slot.target {
		outline: 2px solid white;
	}

	.slot button,
	.whole {
		display: block;
		width: 100%;
		height: 100%;
		min-height: 0;
		padding: 0;
		border: 0;
		border-radius: 0.5rem;
		background: none;
		cursor: grab;
		letter-spacing: normal;
		text-transform: none;
	}

	.whole {
		height: 13rem;
	}

	.whole:hover,
	.whole:focus-visible,
	.slot button:hover {
		outline: 2px solid var(--orb-highlight);
	}

	.dragging :is(.slot button, .whole) {
		cursor: grabbing;
		outline: none;
	}

	.all {
		opacity: 0.45;
	}

	.small {
		display: flex;
		width: 100%;
		height: 100%;
		flex-direction: column;
		align-items: center;
		overflow: hidden;
		border: 1px solid var(--edge, var(--orb-border));
		border-radius: 0.375rem;
		background:
			radial-gradient(
				circle at bottom left,
				color-mix(in srgb, var(--edge, var(--orb-subtle)) 45%, transparent),
				transparent 60%
			),
			radial-gradient(
				circle at top right,
				color-mix(in srgb, var(--tone) 70%, transparent),
				transparent 90%
			),
			var(--orb-bg-deep);
	}

	.uncommon {
		--edge: var(--orb-highlight);
	}

	.rare {
		--edge: var(--game-power);
	}

	.legendary {
		--edge: var(--orb-warning);
	}

	.name {
		width: 100%;
		overflow: hidden;
		padding: 0 0 0.125rem;
		color: white;
		font-size: 0.6875rem;
		line-height: 1.1;
		text-align: center;
	}

	.tabs {
		flex: none;
		flex-wrap: wrap;
	}

	.tabs .game-tab {
		flex: 1 0 auto;
		justify-content: center;
		padding: 0 0.5rem;
		font-size: 0.9375rem;
		letter-spacing: 0.02em;
	}

	.cards {
		min-height: 0;
		flex: 1;
		overflow-y: auto;
		padding: 0.75rem 0.25rem 0.25rem;
	}

	.grid-of {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.carried {
		position: fixed;
		inset: 0 auto auto 0;
		width: 5rem;
		height: 7rem;
		margin: -3.5rem 0 0 -2.5rem;
		padding: 0;
		border: 0;
		border-radius: 0.375rem;
		background: none;
		box-shadow: 0 0 1.5rem black;
		pointer-events: none;
	}

	@media (width < 48rem) {
		.builder {
			flex: none;
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: auto;
		}

		.slots {
			grid-template-rows: repeat(4, 6rem);
		}
	}
</style>
