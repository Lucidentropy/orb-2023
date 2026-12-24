<script lang="ts">
	import { factsOf, tagsOf } from '$lib/data/orbitalVelocity/missions';
	import type { MissionOffer, ShipClassId } from '$lib/types/orbitalVelocity';
	import EntryDetails from './ui/EntryDetails.svelte';

	interface Props {
		offer: MissionOffer;
		day: number;
		/** What the pilot flies, to warn of ships that are too much for it. */
		own?: ShipClassId;
		/** Why the pilot can't take it, if they can't. */
		why: string | null;
		/** What the two buttons say. */
		accept?: string;
		decline?: string;
		onaccept: () => void;
		ondecline: () => void;
	}

	let {
		offer,
		day,
		own,
		why,
		accept = 'Take the job',
		decline = 'Not interested',
		onaccept,
		ondecline
	}: Props = $props();
</script>

<div class="flex flex-col items-start gap-3">
	<EntryDetails
		name={offer.title}
		tags={tagsOf(offer, own)}
		description={offer.description}
		facts={factsOf(offer, day)}
	/>
	<div class="flex flex-wrap gap-2">
		<button class="game-btn-primary" disabled={!!why} onclick={onaccept}>{accept}</button>
		<button class="game-btn-secondary" onclick={ondecline}>{decline}</button>
	</div>
	{#if why}<p class="m-0 text-orb-muted">{why}</p>{/if}
</div>
