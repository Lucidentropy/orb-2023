<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import {
		cantTake,
		cargoText,
		factsOf,
		isLate,
		MISSION_KINDS,
		MISSIONS,
		nextStep,
		passengersAboard,
		tagsOf
	} from '$lib/data/orbitalVelocity/missions';
	import { passengerRoomOf } from '$lib/data/orbitalVelocity/outfits';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import { classLabel, SIZE_CLASSES, sizeClassOf } from '$lib/data/orbitalVelocity/sizeClasses';
	import type { Mission, MissionOffer, PilotSave, SizeClassId } from '$lib/types/orbitalVelocity';
	import EntryDetails from './ui/EntryDetails.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';

	interface Props {
		/** Null until the server has sent the board. */
		offers: MissionOffer[] | null;
		pilot: Pick<PilotSave, 'ship' | 'credits' | 'cargo' | 'missions' | 'spares' | 'day'>;
		onaccept: (id: string) => void;
		onabandon: (id: string) => void;
	}

	let { offers, pilot, onaccept, onabandon }: Props = $props();

	let tab = $state<'board' | 'passengers' | 'taken'>('board');
	let pickedId = $state<string | null>(null);

	let own = $derived(sizeClassOf(SHIPS[pilot.ship.shipClass]));
	/** The class whose jobs are showing, which is the ship's own until another is picked. */
	let chosen = $state<SizeClassId | null>(null);
	let shown = $derived(SIZE_CLASSES.find(({ id }) => id === chosen) ?? own);

	const suits = (offer: MissionOffer, id: SizeClassId) => !offer.sizeClass || offer.sizeClass === id;
	let posted = $derived((offers ?? []).filter((offer) => suits(offer, shown.id)));
	let fares = $derived(posted.filter(({ kind }) => kind === 'passengers'));
	let jobs = $derived(posted.filter(({ kind }) => kind !== 'passengers'));
	const countFor = (id: SizeClassId) =>
		(offers ?? []).filter(
			(offer) => suits(offer, id) && (offer.kind === 'passengers') === (tab === 'passengers')
		).length;
	let list = $derived<(MissionOffer | Mission)[]>(
		tab === 'taken' ? pilot.missions : tab === 'passengers' ? fares : jobs
	);
	let seats = $derived(passengerRoomOf(pilot.ship));
	let picked = $derived(list.find(({ id }) => id === pickedId) ?? list[0] ?? null);
	let mine = $derived(pilot.missions.find(({ id }) => id === picked?.id) ?? null);

	const late = (mission: MissionOffer | Mission) =>
		'deadline' in mission && isLate(mission, pilot.day);

	/** A mission in a line: what it carries or who it's after, and what it pays. */
	function summary(mission: MissionOffer): string {
		const what = mission.cargo
			? cargoText(mission.cargo)
			: mission.ships
				? mission.ships.name
				: MISSION_KINDS[mission.kind];
		return [MISSION_KINDS[mission.kind], what, formatCredits(mission.pay)]
			.filter((part, i, parts) => parts.indexOf(part) === i)
			.join(' · ');
	}

	let why = $derived(picked && tab !== 'taken' ? cantTake(pilot, picked) : null);
	const boardMinutes = Math.round(MISSIONS.boardMs / 60_000);
</script>

<div class="flex flex-col gap-3">
	<TuneTabs
		label="Missions"
		sticky={false}
		tabs={[
			['board', 'Jobs', jobs.length],
			['passengers', 'Passengers', fares.length],
			['taken', 'Yours', pilot.missions.length]
		]}
		bind:tab
	/>
	{#if tab !== 'taken' && offers}
		<div class="flex flex-wrap gap-1.5" role="group" aria-label="Class of ship">
			{#each SIZE_CLASSES as { id, letter, name } (id)}
				<button
					class="game-btn-secondary game-btn-small"
					aria-pressed={id === shown.id}
					title={name}
					onclick={() => (chosen = id)}
				>
					Class {letter}
					<span class="game-tab-count">{countFor(id)}</span>
				</button>
			{/each}
		</div>
		<p class="m-0 text-orb-muted">
			{classLabel(shown)}.
			{shown.id === own.id
				? 'That’s your ship’s class.'
				: shown.below < own.below
					? `Your ship is class ${own.letter}, so it can do these too, but they pay less.`
					: `Your ship is class ${own.letter}, which is too small for these.`}
			Jobs for any ship are in every class.
		</p>
	{/if}
	{#if tab === 'passengers'}
		<p class="m-0 text-orb-muted">
			{seats
				? `Your ship has ${passengersAboard(pilot)} of ${seats} passengers aboard. They don’t take up the hold.`
				: 'Your ship has no room for passengers. Outfitters sell cabins.'}
		</p>
	{/if}
	{#if tab !== 'taken' && !offers}
		<p class="m-0 text-orb-muted">Waiting for the mission board.</p>
	{:else if !list.length}
		<p class="m-0 text-orb-muted">
			{tab === 'taken'
				? "You haven't taken any missions."
				: tab === 'passengers'
					? `Nobody here needs a class ${shown.letter} ship for a ride right now. The board changes every ${boardMinutes} minutes.`
					: `Nothing on the board for class ${shown.letter}. It changes every ${boardMinutes} minutes. The bar may have work too.`}
		</p>
	{:else}
		<div class="grid gap-4 md:grid-cols-[20rem_1fr]">
			<ul
				class="m-0 flex list-none flex-col gap-1.5 p-0 max-md:max-h-56 max-md:overflow-y-auto"
				aria-label={tab === 'taken' ? 'Your missions' : 'Missions on offer'}
			>
				{#each list as mission (mission.id)}
					<li class="m-0">
						<button
							class="game-tile"
							aria-pressed={mission.id === picked?.id}
							onclick={() => (pickedId = mission.id)}
						>
							<span class="min-w-0">
								<span class="game-text block text-lg leading-tight text-white">{mission.title}</span
								>
								<span class="text-sm text-orb-muted">
									{summary(mission)}{late(mission) ? ' · Too late' : ''}
								</span>
							</span>
						</button>
					</li>
				{/each}
			</ul>
			{#if picked}
				<div class="flex flex-col items-start gap-3">
					<EntryDetails
						name={picked.title}
						tags={tagsOf(picked, pilot.ship.shipClass)}
						description={picked.description}
						facts={factsOf(picked, pilot.day)}
					/>
					{#if tab !== 'taken'}
						<button class="game-btn-primary" disabled={!!why} onclick={() => onaccept(picked.id)}>
							Take this mission
						</button>
						{#if why}<p class="m-0 text-orb-muted">{why}</p>{/if}
					{:else if mine}
						<p class="m-0 text-orb-muted">
							{late(mine)
								? 'This one ran out of time. It goes off your list the next time you land or jump.'
								: `Next: ${nextStep(mine).text}.`}
						</p>
						{#if mine.canAbort}
							<button class="game-btn-danger" onclick={() => onabandon(mine.id)}>
								Give up this mission
							</button>
						{/if}
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</div>
