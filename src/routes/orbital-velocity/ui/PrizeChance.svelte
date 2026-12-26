<script lang="ts">
	import { CARDS } from '$lib/data/orbitalVelocity/arcadianCards';
	import type { PilotHelmet } from '$lib/types/orbitalVelocity';
	import type { CardId } from '$lib/types/ovArcadian';
	import type { ClassValue } from 'svelte/elements';
	import CardPicture from './CardPicture.svelte';
	import GalaxyCard from './GalaxyCard.svelte';
	import HelmetView from './HelmetView.svelte';
	import HoverTip from './HoverTip.svelte';

	interface Props {
		id: CardId;
		/** From 0 to 1. */
		chance: number;
		/** Shown instead of a small card. */
		helmet?: PilotHelmet;
		class?: ClassValue;
	}

	let { id, chance, helmet, class: extra }: Props = $props();

	let says = $derived(
		`${Math.round(chance * 100)}% chance to win the ${CARDS[id].name} card if you beat them`
	);
</script>

<HoverTip class={['inline-flex', extra]}>
	<span class={['prize', helmet && 'portrait']}>
		{#if helmet}
			<HelmetView {helmet} class="size-24" />
		{:else}
			<span class="card"><CardPicture {id} class="w-full" /></span>
		{/if}
		<span class="sr-only">{says}</span>
	</span>
	{#snippet tip()}
		<span class="block h-64 w-44"><GalaxyCard {id} /></span>
	{/snippet}
</HoverTip>

<style>
	.prize {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		line-height: 1.2;
		white-space: nowrap;
	}

	.portrait > :global(:first-child) {
		box-sizing: content-box;
		border: 2px solid var(--orb-warning);
	}

	.card {
		display: grid;
		width: 1.5rem;
		flex: none;
		aspect-ratio: 5 / 7;
		align-items: center;
		border: 1px solid var(--orb-warning);
		border-radius: 0.25rem;
		background:
			radial-gradient(
				circle at top right,
				color-mix(in srgb, var(--game-pilot) 75%, transparent),
				transparent 95%
			),
			var(--orb-bg-deep);
	}
</style>
