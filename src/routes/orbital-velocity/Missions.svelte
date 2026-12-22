<script lang="ts">
	import { formatCredits, GOODS } from '$lib/data/orbitalVelocity/goods';
	import { cantTake, MISSIONS, placeOf } from '$lib/data/orbitalVelocity/missions';
	import type { Mission, MissionOffer, PilotSave } from '$lib/types/orbitalVelocity';
	import EntryDetails from './ui/EntryDetails.svelte';
	import TuneTabs from './ui/TuneTabs.svelte';

	interface Props {
		/** Null until the server has sent the board. */
		offers: MissionOffer[] | null;
		pilot: Pick<PilotSave, 'ship' | 'credits' | 'cargo' | 'missions'>;
		/** The server's time, which deadlines are counted on. */
		serverNow: () => number;
		onaccept: (id: string) => void;
		onabandon: (id: string) => void;
	}

	let { offers, pilot, serverNow, onaccept, onabandon }: Props = $props();

	let tab = $state<'board' | 'taken'>('board');
	let pickedId = $state<string | null>(null);
	let now = $state(Date.now());
	$effect(() => {
		now = serverNow();
		const timer = setInterval(() => (now = serverNow()), 1000);
		return () => clearInterval(timer);
	});

	let list = $derived<(MissionOffer | Mission)[]>(
		tab === 'board' ? (offers ?? []) : pilot.missions
	);
	let picked = $derived(list.find(({ id }) => id === pickedId) ?? list[0] ?? null);

	const minutes = (ms: number) => {
		const total = Math.max(0, Math.ceil(ms / 60_000));
		return total === 1 ? '1 minute' : `${total} minutes`;
	};

	function whereTo(mission: MissionOffer): string {
		const place = placeOf(mission);
		if (!place) return 'Somewhere that is gone';
		return `${place.port.name}, ${place.system.name} system`;
	}

	function timeLeft(mission: MissionOffer | Mission): string {
		if ('deadline' in mission && mission.deadline !== null) {
			const left = mission.deadline - now;
			return left > 0 ? `${minutes(left)} left` : 'Too late';
		}
		return mission.limit === null ? 'None' : `${minutes(mission.limit)} once taken`;
	}

	const late = (mission: MissionOffer | Mission) =>
		'deadline' in mission && mission.deadline !== null && mission.deadline < now;

	let why = $derived(picked && tab === 'board' ? cantTake(pilot, picked) : null);
</script>

<div class="flex flex-col gap-3">
	<TuneTabs
		label="Missions"
		sticky={false}
		tabs={[
			['board', 'On offer', offers?.length ?? 0],
			['taken', 'Yours', pilot.missions.length]
		]}
		bind:tab
	/>
	{#if tab === 'board' && !offers}
		<p class="m-0 text-orb-muted">Waiting for the mission board.</p>
	{:else if !list.length}
		<p class="m-0 text-orb-muted">
			{tab === 'board'
				? `Nothing on the board. It changes every ${minutes(MISSIONS.boardMs)}.`
				: "You haven't taken any missions. The board's on the other tab."}
		</p>
	{:else}
		<div class="grid gap-4 md:grid-cols-[20rem_1fr]">
			<ul
				class="m-0 flex list-none flex-col gap-1.5 p-0 max-md:max-h-56 max-md:overflow-y-auto"
				aria-label={tab === 'board' ? 'Missions on offer' : 'Your missions'}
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
									{mission.tons} t · {formatCredits(mission.pay)}{late(mission)
										? ' · Too late'
										: ''}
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
						tags={[
							...(picked.limit !== null ? [{ label: 'Rush', warning: true }] : []),
							{
								label: picked.jumps
									? `${picked.jumps} ${picked.jumps === 1 ? 'jump' : 'jumps'}`
									: 'In system'
							}
						]}
						description={picked.description}
						facts={[
							['Deliver to', whereTo(picked)],
							['Cargo', `${picked.tons} t of ${GOODS[picked.good].name.toLowerCase()}`],
							['Pays', `${formatCredits(picked.pay)} on arrival`],
							['Deadline', timeLeft(picked)]
						]}
					/>
					{#if tab === 'board'}
						<button class="game-btn-primary" disabled={!!why} onclick={() => onaccept(picked.id)}>
							Take this mission
						</button>
						{#if why}<p class="m-0 text-orb-muted">{why}</p>{/if}
					{:else}
						<p class="m-0 text-orb-muted">
							{late(picked)
								? 'This one ran out of time. It goes off your list the next time you land.'
								: 'Land there with the cargo and the pay comes through.'}
						</p>
						<button class="game-btn-danger" onclick={() => onabandon(picked.id)}>
							Give up this mission
						</button>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
</div>
