<script lang="ts">
	import { CARD_GAME } from '$lib/data/orbitalVelocity/arcadianCards';
	import type { CardAsk } from '$lib/types/ovArcadian';
	import HelmetView from './ui/HelmetView.svelte';

	interface Props {
		asks: CardAsk[];
		onanswer: (id: string, yes: boolean) => void;
		/** Takes the pilot's own challenge back. */
		onwithdraw: () => void;
	}

	let { asks, onanswer, onwithdraw }: Props = $props();
</script>

<div class="relative z-20 h-0" role="status">
	<div class="absolute inset-x-0 top-3 flex flex-col items-center gap-2 px-4">
		{#each asks as { id, name, helmet, mine } (`${id}:${mine}`)}
			<div
				class="flex max-w-full flex-wrap items-center gap-x-4 gap-y-2 border border-orb-highlight bg-bg-deep px-4 py-2"
			>
				<HelmetView {helmet} class="size-12 shrink-0" />
				<p class="m-0 text-lg text-white">
					{#if mine}
						Waiting for {name} to answer
					{:else}
						{name} wants to play {CARD_GAME} with you
					{/if}
				</p>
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
