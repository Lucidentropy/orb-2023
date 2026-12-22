<script lang="ts">
	import { formatCredits } from '$lib/data/orbitalVelocity/goods';
	import {
		factsOf,
		isLate,
		MISSION_KINDS,
		MISSIONS,
		nextStep,
		tagsOf,
		timeLeft
	} from '$lib/data/orbitalVelocity/missions';
	import type { Mission, StarSystem } from '$lib/types/orbitalVelocity';
	import EntryDetails from './ui/EntryDetails.svelte';
	import GameWindow from './ui/GameWindow.svelte';

	interface Props {
		missions: Mission[];
		day: number;
		current: StarSystem;
		/** Why the last thing asked of the server didn't go through. */
		refused: string;
		/** Sets a course to a system, and says whether there was a way there. */
		oncourse: (system: string) => void;
		onabandon: (id: string) => void;
		onclose: () => void;
	}

	let { missions, day, current, refused, oncourse, onabandon, onclose }: Props = $props();

	/** The ones with the least time left first, then as they were taken. */
	let sorted = $derived(
		[...missions].sort((a, b) => (a.deadline ?? Infinity) - (b.deadline ?? Infinity))
	);
	let pickedId = $state<string | null>(null);
	let picked = $derived(sorted.find(({ id }) => id === pickedId) ?? sorted[0] ?? null);
	let step = $derived(picked && nextStep(picked));
	/** Asked for twice, as it can't be undone. */
	let giving = $state<string | null>(null);

	function giveUp(id: string) {
		if (giving !== id) return void (giving = id);
		giving = null;
		onabandon(id);
	}
</script>

<GameWindow title="Missions" kicker="Day {day}" size="wide" {onclose}>
	{#if !sorted.length}
		<p class="m-0 text-orb-muted">
			No missions. Ports have a mission board, people in bars sometimes have work, and now and then
			a ship has a job for whoever hails it.
		</p>
	{:else}
		<div class="grid gap-4 md:grid-cols-[20rem_1fr]">
			<ul
				class="m-0 flex list-none flex-col gap-1.5 p-0 max-md:max-h-56 max-md:overflow-y-auto"
				aria-label="Your missions"
			>
				{#each sorted as mission (mission.id)}
					{@const late = isLate(mission, day)}
					{@const next = nextStep(mission)}
					<li class="m-0">
						<button
							class="game-tile"
							aria-pressed={mission.id === picked?.id}
							onclick={() => {
								pickedId = mission.id;
								giving = null;
							}}
						>
							<span class="min-w-0">
								<span class="game-text block text-lg leading-tight text-white">{mission.title}</span
								>
								<span class="block text-sm text-orb-muted">
									{MISSION_KINDS[mission.kind]} · {formatCredits(mission.pay)}{#if mission.deadline !== null}
										· <span class={late ? 'text-(--orb-danger)' : 'text-(--orb-warning)'}
											>{timeLeft(mission, day)}</span
										>{/if}
								</span>
								{#if next.system === current.id}
									<span class="block text-sm text-(--game-mission)">In this system</span>
								{/if}
							</span>
						</button>
					</li>
				{/each}
			</ul>
			{#if picked && step}
				<div class="flex flex-col items-start gap-3">
					<EntryDetails
						name={picked.title}
						tags={tagsOf(picked)}
						description={picked.description}
						facts={factsOf(picked, day)}
					>
						<p class="m-0 text-white">
							{isLate(picked, day)
								? 'This one ran out of time. It goes off your list the next time you land or jump.'
								: `Next: ${step.text}.`}
						</p>
					</EntryDetails>
					<div class="flex flex-wrap gap-2">
						{#if step.system && step.system !== current.id}
							<button class="game-btn-secondary" onclick={() => oncourse(step.system!)}>
								Set course there
							</button>
						{/if}
						{#if picked.canAbort}
							<button class="game-btn-danger" onclick={() => giveUp(picked.id)}>
								{giving === picked.id ? 'Really give it up?' : 'Give up this mission'}
							</button>
						{/if}
					</div>
					{#if giving === picked.id && picked.favor}
						<p class="m-0 text-orb-muted">Giving this one up costs standing with whoever it was for.</p>
					{/if}
				</div>
			{/if}
		</div>
	{/if}
	{#snippet status()}
		{#if refused}
			<span class="text-(--orb-warning)">{refused}</span>
		{:else}
			{missions.length} of {MISSIONS.most} missions · Every jump takes a day
		{/if}
	{/snippet}
</GameWindow>
