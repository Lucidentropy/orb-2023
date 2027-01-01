<script lang="ts">
	import {
		aboard,
		bonusAfter,
		bonusText,
		CREW,
		CREW_IDS,
		MOST_SEATS,
		SEASONED,
		seatsOn
	} from '$lib/data/orbitalVelocity/crew';
	import type { CrewId, PilotHoldings, SavedShip } from '$lib/types/orbitalVelocity';
	import Blocks from './ui/Blocks.svelte';
	import HelmetView from './ui/HelmetView.svelte';
	import StatusIcon from './ui/StatusIcon.svelte';

	interface Props {
		ship: SavedShip;
		holdings: PilotHoldings;
		/** Seats only change hands in port, or where there's no port to go to. */
		landed: boolean;
		/** Someone who's needed in a seat right here. */
		needed?: CrewId | null;
		onseat: (id: CrewId) => void;
		onrest: (id: CrewId) => void;
	}

	let { ship, holdings, landed, needed = null, onseat, onrest }: Props = $props();

	const BLOCKS = 20;

	let crew = $derived(holdings.crew);
	let seats = $derived(seatsOn(ship.shipClass));
	let seated = $derived(aboard(crew, ship.shipClass));
	let found = $derived(CREW_IDS.filter((id) => id in crew.days));
	let resting = $derived(found.filter((id) => !seated.includes(id)));
	let missing = $derived(CREW_IDS.filter((id) => !(id in crew.days)));
	const daysOf = (id: CrewId) => crew.days[id] ?? 0;
	const most = (id: CrewId) => `${Math.round(CREW[id].bonus.to * 100)}%`;
</script>

{#snippet person(id: CrewId, on: boolean)}
	{@const { name, role, about, helmet, truce } = CREW[id]}
	{@const days = daysOf(id)}
	<li class={['game-item m-0 flex flex-col gap-2', on && 'game-item-on']} title={about}>
		<HelmetView {helmet} class="w-full max-w-36 self-center" />
		<div>
			<div class="game-text text-xl leading-tight text-white">{name}</div>
			<div class="text-sm text-orb-muted">{role}</div>
		</div>
		<div class="text-white">{bonusText(id, days)}</div>
		{#if truce}
			<div class="text-white">Pirates leave you alone</div>
		{/if}
		<div class="mt-auto flex flex-col gap-1 pt-1">
			<Blocks lit={Math.min(BLOCKS, Math.round((days / SEASONED) * BLOCKS))} of={BLOCKS} />
			<span class="text-sm text-orb-muted tabular-nums">
				{bonusAfter(id, days) >= CREW[id].bonus.to
					? 'As good as they get'
					: `Day ${days} of ${SEASONED}, up to ${most(id)}`}
			</span>
		</div>
		<button
			class={[on ? 'game-btn-secondary' : 'game-btn-primary', 'game-btn-small']}
			disabled={!landed || (!on && seated.length >= seats)}
			onclick={() => (on ? onrest(id) : onseat(id))}
		>
			{on ? 'Sit out' : 'Give a seat'}
		</button>
	</li>
{/snippet}

<div class="flex flex-col gap-6">
	{#if needed && needed in crew.days && !seated.includes(needed)}
		<div class="game-item game-item-on flex flex-wrap items-center justify-between gap-3">
			<p class="m-0 text-white">
				{CREW[needed].name} knows the way through the black hole, but needs a seat.
				{seated.length >= seats ? 'Have someone sit out first. They stay with you.' : ''}
			</p>
			<button
				class="game-btn-primary game-btn-small"
				disabled={seated.length >= seats}
				onclick={() => onseat(needed)}
			>
				Give {CREW[needed].name} a seat
			</button>
		</div>
	{/if}
	<section class="m-0 flex flex-col gap-3">
		<h3 class="game-heading m-0">
			Aboard, {seated.length} of {seats}
			{seats === 1 ? 'seat' : 'seats'} taken
		</h3>
		<ul class="people m-0 grid list-none gap-2 p-0">
			{#each seated as id (id)}
				{@render person(id, true)}
			{/each}
			{#each { length: Math.max(0, seats - seated.length) }, at (at)}
				<li
					class="m-0 flex min-h-60 flex-col items-center justify-center gap-2 border border-dashed border-border-faint text-orb-subtle"
				>
					<StatusIcon icon="passengers" class="size-12 opacity-50" />
					<span class="game-label">Empty seat</span>
				</li>
			{/each}
		</ul>
		<p class="m-0 text-sm text-orb-muted">
			Crew only help while they have a seat, and get better with every day in one. Bigger ships have
			more seats, and Passenger pilot class ships always have {MOST_SEATS}. {landed
				? ''
				: 'Land somewhere to change who has one.'}
		</p>
	</section>
	{#if resting.length}
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Sitting out, {resting.length}</h3>
			<ul class="people m-0 grid list-none gap-2 p-0">
				{#each resting as id (id)}
					{@render person(id, false)}
				{/each}
			</ul>
		</section>
	{/if}
	{#if missing.length}
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Still out there, {missing.length} of {CREW_IDS.length}</h3>
			<ul class="missing m-0 grid list-none gap-2 p-0">
				{#each missing as id (id)}
					{@const { name, role, helmet, hint, truce } = CREW[id]}
					<li class="game-item m-0 flex gap-3">
						<HelmetView
							{helmet}
							bare
							class="size-18 shrink-0 self-center opacity-60 brightness-150 grayscale"
						/>
						<div class="flex min-w-0 flex-1 flex-col gap-0.5">
							<div class="game-text text-lg leading-tight text-orb-highlight">{name}</div>
							<div class="text-sm text-orb-subtle">{role}</div>
							<div class="text-sm text-white">
								{bonusText(id, 0)}, up to {most(id)}{truce ? '. Pirates leave you alone' : ''}
							</div>
							<div class="text-sm text-orb-muted">{hint}</div>
						</div>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>

<style>
	.people {
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
	}

	.missing {
		grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
	}
</style>
