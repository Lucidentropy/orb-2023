<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import { distanceOf, factsOf, MISSION_KINDS, tagsOf } from '$lib/data/orbitalVelocity/missions';
	import { classTag } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { MissionOffer } from '$lib/types/orbitalVelocity';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		offer: MissionOffer;
		day: number;
		/** Why the pilot can't take it, if they can't. */
		why: string | null;
		onaccept: () => void;
		ondecline: () => void;
	}

	let { offer, day, why, onaccept, ondecline }: Props = $props();

	const id = $props.id();

	/** Facts to hurry for, which stand out. Their tags aren't needed next to them. */
	const HURRY = ['Deadline', 'Time'];
	const HURRY_TAGS = ['Deadline', 'Timed'];

	let facts = $derived(
		factsOf(offer, day).filter(([label, value]) => label !== 'Pays' && value !== 'No deadline')
	);
	let warnings = $derived(
		tagsOf(offer).filter(({ label, warning }) => warning && !HURRY_TAGS.includes(label))
	);
</script>

<section class="offer flex shrink-0 flex-col" aria-labelledby={id}>
	<header class="flex items-center gap-3 px-4 pt-3">
		<StatusIcon icon="missions" class="size-9 text-(--game-mission)" />
		<div class="min-w-0">
			<p class="game-label m-0 text-(--game-mission)">
				Job offer · {MISSION_KINDS[offer.kind]} · {classTag(offer.sizeClass)} · {distanceOf(offer)}
			</p>
			<h3 {id} class="game-text text-2xl leading-tight text-white">{offer.title}</h3>
		</div>
	</header>
	<div class="flex flex-col gap-3 px-4 py-3">
		<p class="m-0 text-lg leading-snug text-white">{offer.description}</p>
		{#if warnings.length}
			<div class="flex flex-wrap gap-2">
				{#each warnings as { label } (label)}
					<span class="game-tag game-tag-warning">{label}</span>
				{/each}
			</div>
		{/if}
		{#if facts.length}
			<dl class="m-0 flex flex-wrap gap-x-6 gap-y-2">
				{#each facts as [label, value] (label)}
					<div>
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
	</div>
	<footer class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
		{#if offer.pay}
			<div>
				<p class="game-label m-0">Pays</p>
				<p class="m-0 text-2xl leading-tight text-white tabular-nums">{formatCredits(offer.pay)}</p>
			</div>
		{/if}
		<div class="ml-auto flex flex-wrap items-center justify-end gap-2">
			{#if why}<p class="m-0 text-(--orb-warning)">{why}</p>{/if}
			<button class="game-btn-secondary" onclick={ondecline}>Not interested</button>
			<button class="take game-btn-primary" disabled={!!why} onclick={onaccept}>
				Take the job
			</button>
		</div>
	</footer>
</section>

<style>
	.offer {
		border: 1px solid color-mix(in srgb, var(--game-mission) 45%, transparent);
		border-left: 4px solid var(--game-mission);
		background: color-mix(in srgb, var(--game-mission) 7%, transparent);
	}

	footer {
		border-top: 1px solid color-mix(in srgb, var(--game-mission) 25%, transparent);
	}

	.take {
		--orb-highlight: var(--game-mission);
		--orb-border-faint: color-mix(in srgb, var(--game-mission) 45%, transparent);
		--game-lit: color-mix(in srgb, var(--game-mission) 20%, transparent);
		--game-lit-strong: color-mix(in srgb, var(--game-mission) 34%, transparent);
	}
</style>
