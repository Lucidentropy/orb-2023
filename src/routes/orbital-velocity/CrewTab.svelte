<script lang="ts">
	import {
		aboard,
		bonusAfter,
		bonusText,
		CREW,
		CREW_IDS,
		SEASONED,
		seatsOn
	} from '$lib/data/orbitalVelocity/crew';
	import type { CrewId, PilotHoldings, SavedShip } from '$lib/types/orbitalVelocity';
	import HelmetView from './ui/HelmetView.svelte';
	import Meter from './ui/Meter.svelte';

	interface Props {
		ship: SavedShip;
		holdings: PilotHoldings;
		/** Seats only change hands in port. */
		landed: boolean;
		onseat: (id: CrewId) => void;
		onrest: (id: CrewId) => void;
	}

	let { ship, holdings, landed, onseat, onrest }: Props = $props();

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
	<li class={['game-item m-0 flex items-center gap-3', on && 'game-item-on']}>
		<HelmetView {helmet} bare class="size-20 shrink-0" />
		<div class="flex min-w-0 flex-1 flex-col gap-1">
			<div class="flex flex-wrap items-baseline justify-between gap-x-3">
				<span class="game-text text-lg leading-tight text-white">{name}</span>
				<span class="text-sm text-orb-muted">{role}</span>
			</div>
			<div class="text-white">{bonusText(id, days)}</div>
			{#if truce}
				<div class="text-white">Pirates leave you alone</div>
			{/if}
			<div class="text-sm text-orb-muted">{about}</div>
			<Meter value={days} most={SEASONED} />
			<div class="flex items-center justify-between gap-3 text-sm text-orb-muted">
				<span class="tabular-nums">
					{bonusAfter(id, days) >= CREW[id].bonus.to
						? 'As good as they get'
						: `${days} of ${SEASONED} days in a seat, up to ${most(id)}`}
				</span>
				<button
					class="game-btn-secondary game-btn-small shrink-0"
					disabled={!landed || (!on && seated.length >= seats)}
					onclick={() => (on ? onrest(id) : onseat(id))}
				>
					{on ? 'Sit out' : 'Give a seat'}
				</button>
			</div>
		</div>
	</li>
{/snippet}

<div class="flex flex-col gap-6">
	<section class="m-0 flex flex-col gap-3">
		<h3 class="game-heading m-0">
			Aboard, {seated.length} of {seats}
			{seats === 1 ? 'seat' : 'seats'} taken
		</h3>
		<p class="m-0 text-sm text-orb-muted">
			Crew only help while they have a seat, and get better at it with every day they spend in one.
			Bigger ships have more seats, up to five. {landed
				? ''
				: 'Land somewhere to change who has a seat.'}
		</p>
		{#if seated.length}
			<ul class="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
				{#each seated as id (id)}
					{@render person(id, true)}
				{/each}
			</ul>
		{:else}
			<p class="m-0 text-orb-muted">
				{found.length ? 'Nobody has a seat.' : 'You haven’t found anyone yet.'}
			</p>
		{/if}
	</section>
	{#if resting.length}
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Sitting out, {resting.length}</h3>
			<ul class="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
				{#each resting as id (id)}
					{@render person(id, false)}
				{/each}
			</ul>
		</section>
	{/if}
	{#if missing.length}
		<section class="m-0 flex flex-col gap-3">
			<h3 class="game-heading m-0">Still out there, {missing.length} of {CREW_IDS.length}</h3>
			<ul class="m-0 grid list-none gap-2 p-0 md:grid-cols-2">
				{#each missing as id (id)}
					{@const { name, role, helmet, hint, truce } = CREW[id]}
					<li class="game-item m-0 flex items-center gap-3">
						<HelmetView
							{helmet}
							bare
							class="size-16 shrink-0 opacity-60 brightness-150 grayscale"
						/>
						<div class="flex min-w-0 flex-1 flex-col gap-1">
							<div class="flex flex-wrap items-baseline justify-between gap-x-3">
								<span class="leading-tight text-orb-highlight">{name}</span>
								<span class="text-sm text-orb-muted">{role}</span>
							</div>
							<div class="text-sm text-white">
								{bonusText(id, 0)}, growing to {most(id)}{truce ? '. Pirates leave you alone' : ''}
							</div>
							<div class="text-sm text-orb-muted">{hint}</div>
						</div>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</div>
