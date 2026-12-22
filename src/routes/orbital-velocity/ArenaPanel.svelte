<script lang="ts" module>
	import {
		ARENA_ARRIVALS,
		ARENA_DEFAULTS,
		ARENA_KILLS,
		ARENA_LIMITS,
		ARENA_STANCES
	} from '$lib/data/orbitalVelocity/arena';
	import type { ArenaKill, ArenaSpawn } from '$lib/types/orbitalVelocity';
	import type { FrameSummary } from './frameStats';
	import type { Census } from './npcCombat';

	/** What the numbers at the bottom show. */
	export type ArenaNow = Census & FrameSummary & { particles: number };

	/** What was picked last, kept while the window is closed. */
	const picked = $state<ArenaSpawn>({ ...ARENA_DEFAULTS });
</script>

<script lang="ts">
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import Segmented from './ui/Segmented.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	/** The numbers with a button of their own. */
	const QUICK = [1, 2, 3, 5, 10, 15];

	interface Props {
		now: ArenaNow | null;
		onspawn: (spawn: ArenaSpawn) => void;
		onkill: (which: ArenaKill) => void;
		onchange: () => void;
		onrepair: () => void;
		onoutfit: () => void;
		onclose: () => void;
	}

	let { now, onspawn, onkill, onchange, onrepair, onoutfit, onclose }: Props = $props();

	const byName = Object.values(SHIPS).toSorted((a, b) => a.name.localeCompare(b.name));
	const groups = [
		{ label: 'Ships', ships: byName.filter(({ special }) => !special) },
		{ label: 'Special ships', ships: byName.filter(({ special }) => special) }
	];

	const ms = (time: number | null) => (time === null ? '–' : `${time.toFixed(1)} ms`);

	let numbers = $derived<[string, string | number][]>(
		now
			? [
					['Ships', now.attacking + now.allies + now.waiting + now.leaving + now.craft + now.down],
					['Spawned', now.spawned],
					['Destroyed', now.destroyed],
					['Attacking', now.attacking],
					['Allies', now.allies],
					['Waiting', now.waiting],
					['FPS', now.fps],
					['1% low', Math.round(now.low)],
					['Worst', ms(now.worst)],
					['Leaving', now.leaving],
					['Craft', now.craft],
					['No power', now.down],
					['GPU', ms(now.gpu)],
					['Script', ms(now.script)],
					['Shots', now.shots],
					['Particles', now.particles.toLocaleString('en-US')],
					['Draws', now.draws],
					['Triangles', now.triangles.toLocaleString('en-US')]
				]
			: []
	);

	const within = (value: number | null, low: number, high: number) =>
		Math.max(low, Math.min(high, Math.round(value ?? low)));

	function spawn(event: SubmitEvent) {
		event.preventDefault();
		picked.count = within(picked.count, 1, ARENA_LIMITS.count);
		onspawn({ ...picked });
	}
</script>

<div class="game-frame game-sidebar" role="region" aria-label="Arena">
	<div class="flex items-start justify-between gap-2">
		<h2 class="game-title game-title-small">Arena</h2>
		<button
			class="game-btn-secondary game-btn-icon"
			aria-label="Close"
			title="Close"
			onclick={onclose}>✕</button
		>
	</div>
	<div class="game-streak mb-3" aria-hidden="true"></div>
	<form class="flex min-h-0 grow flex-col gap-3 overflow-y-auto" onsubmit={spawn}>
		<div class="grid grid-cols-2 gap-3">
			<label class="game-labelled">
				<span class="game-label">Ship</span>
				<select class="game-field" bind:value={picked.ship}>
					{#each groups as { label, ships } (label)}
						<optgroup {label}>
							{#each ships as { id, name } (id)}
								<option value={id}>{name}</option>
							{/each}
						</optgroup>
					{/each}
				</select>
			</label>
			<label class="game-labelled">
				<span class="game-label">Faction</span>
				<select class="game-field" bind:value={picked.faction}>
					{#each Object.values(FACTIONS) as { id, name } (id)}
						<option value={id}>{name}</option>
					{/each}
					<option value={null}>None</option>
				</select>
			</label>
		</div>
		<div class="game-labelled">
			<span class="game-label">What they do</span>
			<Segmented
				label="What they do"
				options={ARENA_STANCES}
				value={picked.stance}
				onpick={(id) => (picked.stance = id)}
			/>
		</div>
		<TuneSlider
			id="arena-distance"
			control={{ label: 'Distance', min: 0, max: ARENA_LIMITS.distance, step: 50 }}
			value={picked.distance}
			onchange={(distance) => (picked.distance = within(distance, 0, ARENA_LIMITS.distance))}
			onrelease={() => {}}
		/>
		<div class="game-labelled" role="group" aria-label="Make">
			<span class="game-label">Make</span>
			<div class="flex gap-2">
				{#each QUICK as count (count)}
					<button
						class="game-btn-secondary min-w-0 flex-1 px-0 text-lg"
						type="button"
						aria-label="Make {count}"
						onclick={() => onspawn({ ...picked, count })}>{count}</button
					>
				{/each}
				<input
					class="game-field w-16"
					type="number"
					aria-label="How many"
					min="1"
					max={ARENA_LIMITS.count}
					bind:value={picked.count}
				/>
				<button class="game-btn-primary" type="submit">Make</button>
			</div>
			<Segmented
				label="How they arrive"
				options={ARENA_ARRIVALS}
				value={picked.arrival}
				onpick={(id) => (picked.arrival = id)}
			/>
		</div>
		<h3 class="game-heading mt-2 mb-0">Your ship</h3>
		<div class="grid grid-cols-3 gap-2">
			<button class="game-btn-secondary" type="button" onclick={onchange}>Change ship</button>
			<button class="game-btn-secondary" type="button" onclick={onrepair}>Repair ship</button>
			<button class="game-btn-secondary" type="button" onclick={onoutfit}>Outfit ship</button>
		</div>
		<h3 class="game-heading mt-2 mb-0">Kill</h3>
		<div class="grid grid-cols-3 gap-2">
			{#each ARENA_KILLS as { id, label, title } (id)}
				<button class="game-btn-danger" type="button" {title} onclick={() => onkill(id)}
					>{label}</button
				>
			{/each}
		</div>
		<dl class="mt-auto mb-0 grid grid-cols-3 gap-x-5 pt-2">
			{#each numbers as [label, value] (label)}
				<div class="flex items-baseline justify-between gap-2">
					<dt class="game-label">{label}</dt>
					<dd class="m-0 text-white tabular-nums">{value}</dd>
				</div>
			{/each}
		</dl>
	</form>
</div>
