<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { factsOf, MISSION_KINDS, tagsOf } from '$lib/data/orbitalVelocity/missions';
	import { classTag } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { MissionOffer, ShipClassId } from '$lib/types/orbitalVelocity';
	import MissionRoute from './MissionRoute.svelte';

	interface Props {
		offer: MissionOffer;
		/** Who has the job, and what they look like. */
		name: string;
		look: string;
		day: number;
		/** What the pilot flies, to warn of ships that are too much for it. */
		own: ShipClassId;
		/** Why the pilot can't take it, if they can't. */
		why: string | null;
		onaccept: () => void;
		ondecline: () => void;
	}

	let { offer, name, look, day, own, why, onaccept, ondecline }: Props = $props();

	/** Facts that the route and the price already show. */
	const SHOWN = ['Destroy', 'Board', 'Pick up at', 'Goes to', 'Paid at', 'Pays'];
	/** Facts to hurry for, which stand out. Their tags aren't needed next to them. */
	const HURRY = ['Deadline', 'Time'];
	const HURRY_TAGS = ['Deadline', 'Timed'];

	let facts = $derived(
		factsOf(offer, day).filter(
			([label, value]) => !SHOWN.includes(label) && value !== 'No deadline'
		)
	);
	let warnings = $derived(
		tagsOf(offer, own).filter(({ label, warning }) => warning && !HURRY_TAGS.includes(label))
	);
</script>

<div class="grid md:min-h-0 md:grid-cols-[2fr_3fr]">
	<div class="flex flex-col gap-3 p-4 md:overflow-y-auto">
		<div>
			<h4 class="game-title game-title-small">{name}</h4>
			<p class="m-0 mt-1 text-orb-muted">{look}</p>
		</div>
		<p class="m-0 text-xl leading-snug text-white">{offer.description}</p>
	</div>
	<section class="facts m-0 flex flex-col gap-3 p-4 md:overflow-y-auto">
		<div class="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
			<div>
				<p class="game-label m-0">{MISSION_KINDS[offer.kind]} · {classTag(offer.sizeClass)}</p>
				<h4 class="game-text m-0 text-2xl leading-tight text-white">{offer.title}</h4>
			</div>
			{#if warnings.length}
				<div class="flex flex-wrap gap-2">
					{#each warnings as { label } (label)}
						<span class="game-tag game-tag-warning">{label}</span>
					{/each}
				</div>
			{/if}
		</div>
		<MissionRoute mission={offer} />
		{#if facts.length}
			<dl class="m-0 flex flex-wrap gap-2">
				{#each facts as [label, value] (label)}
					<div class="game-readout grow">
						<dt class="game-label">{label}</dt>
						<dd
							class={[
								'm-0 leading-tight',
								HURRY.includes(label) ? 'text-(--orb-warning)' : 'text-white'
							]}
						>
							{value}
						</dd>
					</div>
				{/each}
			</dl>
		{/if}
	</section>
</div>
<footer class="game-window-foot px-4 py-3">
	<div>
		<p class="game-label m-0">Pays</p>
		<p class="m-0 text-3xl leading-tight text-white tabular-nums">{formatCredits(offer.pay)}</p>
	</div>
	<div class="ml-auto flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
		{#if why}<p class="m-0 text-(--orb-warning)">{why}</p>{/if}
		<button class="game-btn-secondary" onclick={ondecline}>Not interested</button>
		<button class="game-btn-primary" disabled={!!why} onclick={onaccept}>Take the job</button>
	</div>
</footer>

<style>
	.facts {
		background: var(--game-bar);
	}
</style>
