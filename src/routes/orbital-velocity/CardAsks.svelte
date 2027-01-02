<script lang="ts">
	import { CARD_GAME } from '$lib/data/orbitalVelocity/arcadianCards';
	import type { CardAsk } from '$lib/types/ovArcadian';
	import HelmetView from './ui/HelmetView.svelte';

	interface Props {
		asks: CardAsk[];
		/** What's around it has a gap, which it takes back, as it has no height of its own. */
		gapped: boolean;
		/** The player the pilot is about to ask, who still have to pick the decks. */
		picking: Pick<CardAsk, 'id' | 'name' | 'helmet'> | null;
		onchallenge: (id: string, starter: boolean) => void;
		oncancel: () => void;
		onanswer: (id: string, yes: boolean) => void;
		/** Takes the pilot's own challenge back. */
		onwithdraw: () => void;
	}

	let { asks, gapped, picking, onchallenge, oncancel, onanswer, onwithdraw }: Props = $props();
</script>

<div class={['sticky top-0 z-20 h-0 shrink-0', gapped && '-mb-3']} role="status">
	<div class="absolute inset-x-0 top-3 flex flex-col items-center gap-2 px-4">
		{#if picking}
			{@const { id, name, helmet } = picking}
			<div
				class="flex max-w-full flex-wrap items-center gap-x-4 gap-y-2 border border-orb-highlight bg-bg-deep px-4 py-2"
			>
				<HelmetView {helmet} class="size-12 shrink-0" />
				<div>
					<p class="m-0 text-lg text-white">Which decks do you want to play {name} with?</p>
					<p class="m-0 text-orb-muted">With starter decks, you both have the same cards.</p>
				</div>
				<div class="flex flex-wrap gap-2">
					<button class="game-btn-secondary" onclick={() => onchallenge(id, false)}>
						Own decks
					</button>
					<button class="game-btn-secondary" onclick={() => onchallenge(id, true)}>
						Starter decks
					</button>
					<button class="game-btn-secondary" onclick={oncancel}>Never mind</button>
				</div>
			</div>
		{/if}
		{#each asks as { id, name, helmet, mine, starter, port } (`${id}:${mine}`)}
			<div
				class="flex max-w-full flex-wrap items-center gap-x-4 gap-y-2 border border-orb-highlight bg-bg-deep px-4 py-2"
			>
				<HelmetView {helmet} class="size-12 shrink-0" />
				<div>
					<p class="m-0 text-lg text-white">
						{#if mine}
							Waiting for {name} to answer
						{:else}
							{name} wants to play {CARD_GAME} with you
						{/if}
					</p>
					<p class="m-0 text-orb-muted">
						{starter ? 'Starter decks, the same for both' : 'Own decks'}{port
							? `. They’re at ${port}`
							: ''}
					</p>
				</div>
				<div class="flex gap-2">
					{#if mine}
						<button class="game-btn-secondary" onclick={onwithdraw}>Never mind</button>
					{:else}
						<button class="game-btn-primary" onclick={() => onanswer(id, true)}>Play</button>
						<button class="game-btn-secondary" onclick={() => onanswer(id, false)}>
							No thanks
						</button>
					{/if}
				</div>
			</div>
		{/each}
	</div>
</div>
