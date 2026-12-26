<script lang="ts">
	import { whereToFind } from '$lib/data/orbitalVelocity/arcadian';
	import type { CardId } from '$lib/types/ovArcadian';
	import GalaxyCard from './GalaxyCard.svelte';
	import HoverTip from './HoverTip.svelte';

	interface Props {
		id: CardId;
	}

	let { id }: Props = $props();

	let hint = $derived(whereToFind(id));
</script>

<HoverTip class="block h-52">
	<GalaxyCard {id} missing />
	<span class="sr-only">Not found yet. {hint}</span>
	{#snippet tip()}
		<span class="hint">
			<span class="game-label block">Where to find it</span>
			{hint}
		</span>
	{/snippet}
</HoverTip>

<style>
	.hint {
		display: block;
		border: 1px solid var(--orb-highlight);
		background: var(--orb-bg-deep);
		color: white;
		line-height: 1.25;
		padding: 0.5rem 0.75rem;
	}
</style>
