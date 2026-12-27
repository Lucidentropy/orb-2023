<script lang="ts">
	import { CAPTAIN_CARD_IDS, cardsOf } from '$lib/data/orbitalVelocity/arcadian';
	import {
		CARD_GAME,
		CARD_IDS,
		CARDS,
		isPerson,
		mostOf
	} from '$lib/data/orbitalVelocity/arcadianCards';
	import type { PilotHoldings } from '$lib/types/orbitalVelocity';
	import GalaxyCard from './ui/GalaxyCard.svelte';
	import MissingCard from './ui/MissingCard.svelte';
	import Segmented from './ui/Segmented.svelte';

	interface Props {
		holdings: Pick<PilotHoldings, 'cards' | 'crew'>;
	}

	let { holdings }: Props = $props();

	const SETS = [
		{
			name: 'Captains',
			about: 'Each belongs to one pilot and bends the rules in its own way.',
			ids: CAPTAIN_CARD_IDS
		},
		{
			name: 'Crew',
			about: 'They bring their card along when they join your crew.',
			ids: CARD_IDS.filter((id) => CARDS[id].crew && !CARDS[id].captain)
		},
		{
			name: 'Ship’s orders',
			about:
				'Bigger guns, better cover and tricks. They turn up in wrecks, with your pay and at card tables.',
			ids: CARD_IDS.filter((id) => !isPerson(id))
		}
	];

	let show = $state<'all' | 'found' | 'missing'>('all');
	let owned = $derived(cardsOf(holdings));
</script>

<div class="flex flex-col gap-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<p class="m-0 max-w-prose flex-1 basis-72 text-orb-highlight">
			Cards from the {CARD_GAME} card game, which is played in every bar. Once you find a card, it’s
			yours for good. Point at one you’re missing to see where to look.
		</p>
		<Segmented
			label="Cards to show"
			options={[
				{ id: 'all', label: 'All' },
				{ id: 'found', label: 'Found' },
				{ id: 'missing', label: 'Missing' }
			]}
			value={show}
			onpick={(id) => (show = id)}
		/>
	</div>
	{#each SETS as { name, about, ids } (name)}
		{@const held = ids.filter((id) => owned[id])}
		{@const missing = ids.filter((id) => !owned[id])}
		{@const shown = show === 'found' ? held : show === 'missing' ? missing : [...held, ...missing]}
		<section class="m-0 flex flex-col gap-3">
			<div class="flex items-end gap-4">
				<div class="game-title">
					{held.length}<span class="ml-1.5 text-xl text-orb-subtle">/ {ids.length}</span>
				</div>
				<div class="min-w-0 flex-1">
					<h3 class="game-heading m-0">{name}</h3>
					<p class="m-0 text-sm text-orb-muted">{about}</p>
				</div>
			</div>
			{#if shown.length}
				<ul
					class="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3 p-0"
					aria-label={name}
				>
					{#each shown as id (id)}
						<li class="m-0">
							{#if owned[id]}
								<div class="h-52"><GalaxyCard {id} /></div>
							{:else}
								<MissingCard {id} />
							{/if}
							{#if owned[id] && mostOf(id) > 1}
								<p class="m-0 pt-1 text-sm text-orb-muted tabular-nums">
									{owned[id]} of {mostOf(id)}
								</p>
							{/if}
						</li>
					{/each}
				</ul>
			{:else}
				<p class="m-0 text-white">
					{show === 'missing' ? 'You have them all.' : 'None yet.'}
				</p>
			{/if}
		</section>
	{/each}
</div>
