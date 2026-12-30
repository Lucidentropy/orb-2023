<script lang="ts" module>
	import {
		SPAWN_ARRIVALS,
		SPAWN_DEFAULTS,
		SPAWN_KILLS,
		SPAWN_LIMITS,
		SPAWN_STANCES
	} from '$lib/data/orbitalVelocity/spawning';
	import { SPECIAL_PILOTS } from '$lib/data/orbitalVelocity/specialPilots';
	import type {
		BehaviorClassId,
		ShipSpawn,
		ShownSandbox,
		SpawnKill
	} from '$lib/types/orbitalVelocity';

	/** What was picked last, kept while the window is closed. */
	const picked = $state<ShipSpawn>({ ...SPAWN_DEFAULTS });
	const person = $state({ id: SPECIAL_PILOTS[0].id });
	const behavior = $state<{ id: BehaviorClassId }>({ id: 'merchant' });
</script>

<script lang="ts">
	import { BEHAVIOR_CLASSES } from '$lib/data/orbitalVelocity/behaviorClasses';
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import Segmented from './ui/Segmented.svelte';
	import Toggle from './ui/Toggle.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	/** The numbers with a button of their own. */
	const QUICK = [1, 2, 3, 5, 10, 15];

	interface Props {
		scene: ShownSandbox | null;
		/** Changes the Sandbox, here and in every other game that's there. */
		onsend: (command: { do: string } & Record<string, unknown>) => void;
		onspawn: (spawn: ShipSpawn) => void;
		onkill: (which: SpawnKill) => void;
	}

	let { scene, onsend, onspawn, onkill }: Props = $props();

	const byName = Object.values(SHIPS).toSorted((a, b) => a.name.localeCompare(b.name));
	const groups = [
		{ label: 'Ships', ships: byName.filter(({ special }) => !special) },
		{ label: 'Special ships', ships: byName.filter(({ special }) => special) }
	];

	const within = (value: number | null, low: number, high: number) =>
		Math.max(low, Math.min(high, Math.round(value ?? low)));

	function spawn(event: SubmitEvent) {
		event.preventDefault();
		picked.count = within(picked.count, 1, SPAWN_LIMITS.count);
		onspawn({ ...picked });
	}

	const behaviors = Object.values(BEHAVIOR_CLASSES).filter(({ show }) => show);

	function bringClass() {
		const { id, moves, seeks, show } = BEHAVIOR_CLASSES[behavior.id];
		if (!moves || seeks || !show) return onsend({ do: 'class', what: id });
		const { ship, faction = null } = show;
		onspawn({ ...SPAWN_DEFAULTS, ship, faction, arrival: 'jump', behaviorClass: id });
	}

	const people = SPECIAL_PILOTS.toSorted((a, b) => a.name.localeCompare(b.name));
</script>

<form class="sandbox-section" onsubmit={spawn}>
	<h3 class="game-heading" id="sandbox-tool-spawn" tabindex="-1">Spawn ships</h3>
	<div class="grid grid-cols-2 gap-2">
		<select class="game-field" aria-label="Ship" bind:value={picked.ship}>
			{#each groups as { label, ships } (label)}
				<optgroup {label}>
					{#each ships as { id, name } (id)}
						<option value={id}>{name}</option>
					{/each}
				</optgroup>
			{/each}
		</select>
		<select class="game-field" aria-label="Faction" bind:value={picked.faction}>
			{#each Object.values(FACTIONS) as { id, name } (id)}
				<option value={id}>{name}</option>
			{/each}
			<option value={null}>No faction</option>
		</select>
	</div>
	<Segmented
		label="What they do"
		options={SPAWN_STANCES}
		value={picked.stance}
		onpick={(id) => (picked.stance = id)}
	/>
	<Segmented
		label="How they arrive"
		options={SPAWN_ARRIVALS}
		value={picked.arrival}
		onpick={(id) => (picked.arrival = id)}
	/>
	<TuneSlider
		id="sandbox-distance"
		control={{ label: 'Distance', min: 0, max: SPAWN_LIMITS.distance, step: 50 }}
		value={picked.distance}
		onchange={(distance) => (picked.distance = within(distance, 0, SPAWN_LIMITS.distance))}
		onrelease={() => {}}
	/>
	<div class="sandbox-actions sandbox-quantity" role="group" aria-label="Spawn quantity">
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
			max={SPAWN_LIMITS.count}
			bind:value={picked.count}
		/>
		<button class="game-btn-primary" type="submit">Make</button>
	</div>
</form>

<h3 class="game-heading mt-1 mb-0" id="sandbox-tool-captains" tabindex="-1">Captains</h3>
<div class="flex gap-2">
	<select class="game-field min-w-0 grow" aria-label="Captain" bind:value={person.id}>
		{#each people as { id, name, ship } (id)}
			<option value={id}>{name} · {SHIPS[ship].name}</option>
		{/each}
	</select>
	<button
		class="game-btn-secondary"
		type="button"
		title="This pilot jumps in with any escorts and goes about their business, as in the game"
		onclick={() => onsend({ do: 'visit', pilot: person.id })}>Bring in</button
	>
</div>

<h3 class="game-heading mt-1 mb-0" id="sandbox-tool-behavior" tabindex="-1">Behavior classes</h3>
<div class="flex gap-2">
	<select class="game-field min-w-0 grow" aria-label="Behavior class" bind:value={behavior.id}>
		{#each behaviors as { id, name } (id)}
			<option value={id}>{name}</option>
		{/each}
	</select>
	<button
		class="game-btn-secondary"
		type="button"
		title="One jumps in and goes about its business, as in the game"
		onclick={bringClass}>Bring in</button
	>
</div>
<p class="m-0 text-sm text-(--orb-subtle)">{BEHAVIOR_CLASSES[behavior.id].description}</p>

<h3 class="game-heading mt-1 mb-0" id="sandbox-tool-cleanup" tabindex="-1">Ship cleanup</h3>
<div class="grid grid-cols-3 gap-2">
	{#each SPAWN_KILLS as { id, label, title } (id)}
		<button class="game-btn-danger game-btn-small" type="button" {title} onclick={() => onkill(id)}
			>{label}</button
		>
	{/each}
</div>
<Toggle
	label="Raid by heavy hunters"
	kind="switch"
	checked={!!scene?.raid}
	onchange={(raid) => onsend({ do: 'setting', raid })}
/>
