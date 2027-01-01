<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { shipPrice } from '$lib/data/orbitalVelocity/prices';
	import type { ShipClass } from '$lib/types/orbitalVelocity';
	import ShipCard from './ui/ShipCard.svelte';

	interface Props {
		ship: ShipClass;
		/** Whether only admins have its page. */
		secret?: boolean;
		picked?: boolean;
		frameless?: boolean;
		/** Shown under its name instead of its price. */
		subtitle?: string;
		onpick: () => void;
	}

	let { ship, secret = false, picked, frameless = false, subtitle, onpick }: Props = $props();
</script>

<ShipCard {ship} {picked} {frameless} {onpick}>
	{#snippet note()}
		{#if secret}
			<span class="game-tone-admin text-orb-highlight">Admins only</span>
		{:else if subtitle}
			{subtitle}
		{:else if ship.special || ship.notSold || ship.npcOnly}
			Not for sale
		{:else}
			{formatCredits(shipPrice(ship.id))}
		{/if}
	{/snippet}
</ShipCard>
