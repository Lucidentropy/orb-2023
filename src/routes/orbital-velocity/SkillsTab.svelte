<script lang="ts">
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import {
		LANGUAGE_IDS,
		LANGUAGES,
		LEARNING,
		SPEECH,
		skillName
	} from '$lib/data/orbitalVelocity/languages';
	import { LICENSES } from '$lib/data/orbitalVelocity/prices';
	import type { License, LicenseId, PilotHoldings } from '$lib/types/orbitalVelocity';
	import type { LanguageId } from '$lib/types/ovLanguages';
	import Blocks from './ui/Blocks.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		holdings: PilotHoldings;
	}

	let { holdings }: Props = $props();

	const BLOCKS = 20;
	const licenses = Object.entries(LICENSES) as [LicenseId, License][];

	function whereFrom({ price, from }: License): string {
		if (price === null) return 'Earned from a mission';
		return from
			? `${FACTIONS[from.faction].name}, from +${from.standing}`
			: 'Sold at Port authorities';
	}

	const speakers = (language: LanguageId) =>
		Object.values(FACTIONS)
			.filter(({ id }) => SPEECH[id].language === language)
			.map(({ name }) => name)
			.join(' and ');

	/** The languages the pilot has come across, the ones they speak best first. */
	let met = $derived(
		LANGUAGE_IDS.flatMap((id) => {
			const skill = holdings.languages[id];
			return skill === undefined ? [] : [{ id, skill }];
		}).sort((a, b) => b.skill - a.skill)
	);
</script>

<div class="flex flex-col gap-6">
	<section class="m-0 flex flex-col gap-3">
		<h3 class="game-heading m-0">
			Licenses, {holdings.licenses.length} of {licenses.length}
		</h3>
		<ul class="cards m-0 grid list-none gap-2 p-0">
			{#each licenses as [id, license] (id)}
				{@const held = holdings.licenses.includes(id)}
				<li class={['game-item m-0 flex gap-3', held && 'game-item-on']}>
					<StatusIcon
						icon={held ? 'skills' : 'lock'}
						class={['mt-0.5 size-8', held ? 'text-white' : 'text-orb-subtle']}
					/>
					<div class="flex min-w-0 flex-1 flex-col gap-1">
						<div
							class={['game-text text-lg leading-tight', held ? 'text-white' : 'text-orb-muted']}
						>
							{license.name}
						</div>
						<div class={['text-sm', held ? 'text-orb-highlight' : 'text-orb-muted']}>
							{license.about}
						</div>
						{#if !held}
							<div class="game-label mt-auto pt-1">{whereFrom(license)}</div>
						{/if}
					</div>
				</li>
			{/each}
		</ul>
	</section>

	<section class="m-0 flex flex-col gap-3">
		<h3 class="game-heading m-0">Languages, {met.length} of {LANGUAGE_IDS.length} heard</h3>
		{#if met.length}
			<ul class="cards m-0 grid list-none gap-2 p-0">
				{#each met as { id, skill } (id)}
					<li class={['game-item m-0 flex flex-col gap-2', skill > 0 && 'game-item-on']}>
						<div class="flex items-end justify-between gap-3">
							<div>
								<div class="game-text text-lg leading-tight text-white">{LANGUAGES[id].name}</div>
								<div class="text-sm text-orb-muted">{speakers(id)}</div>
							</div>
							<div class="game-text text-2xl leading-none text-white tabular-nums">{skill}%</div>
						</div>
						<Blocks lit={Math.ceil((skill / LEARNING.most) * BLOCKS)} of={BLOCKS} />
						<div class="text-sm text-orb-highlight">
							{skill ? skillName(skill) : 'Only heard it'}
						</div>
						<div class="text-sm text-orb-muted">{LANGUAGES[id].about}</div>
					</li>
				{/each}
			</ul>
		{/if}
		<p class="m-0 text-sm text-orb-muted">
			{met.length
				? `Hail a ship and ask its crew to teach you more. From ${LEARNING.speaks}% you can try to win people over in their language.`
				: 'You speak Common, and so do most people. Hail a few ships, or listen in at a bar, to come across others.'}
		</p>
	</section>
</div>

<style>
	.cards {
		grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr));
	}
</style>
