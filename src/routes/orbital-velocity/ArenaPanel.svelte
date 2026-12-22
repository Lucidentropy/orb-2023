<script lang="ts" module>
	import { ARENA_DEFAULTS, ARENA_LIMITS, ARENA_STANCES } from '$lib/data/orbitalVelocity/arena';
	import type { ArenaSpawn } from '$lib/types/orbitalVelocity';

	/** What was picked last, kept while the window is closed. */
	const picked = $state<ArenaSpawn>({ ...ARENA_DEFAULTS });
</script>

<script lang="ts">
	import { FACTIONS } from '$lib/data/orbitalVelocity/factions';
	import { SHIPS } from '$lib/data/orbitalVelocity/ships';
	import Segmented from './ui/Segmented.svelte';

	interface Props {
		onspawn: (spawn: ArenaSpawn) => void;
		onkill: () => void;
		onoutfit: () => void;
		onclose: () => void;
	}

	let { onspawn, onkill, onoutfit, onclose }: Props = $props();

	const byName = Object.values(SHIPS).toSorted((a, b) => a.name.localeCompare(b.name));
	const groups = [
		{ label: 'Ships', ships: byName.filter(({ special }) => !special) },
		{ label: 'Special ships', ships: byName.filter(({ special }) => special) }
	];

	const within = (value: number | null, low: number, high: number) =>
		Math.max(low, Math.min(high, Math.round(value ?? low)));

	function spawn(event: SubmitEvent) {
		event.preventDefault();
		picked.count = within(picked.count, 1, ARENA_LIMITS.count);
		picked.distance = within(picked.distance, 0, ARENA_LIMITS.distance);
		onspawn({ ...picked });
	}
</script>

<div class="game-frame game-sidebar" role="region" aria-label="Arena">
	<div class="flex items-start justify-between gap-2">
		<h2 class="game-title game-title-small">Arena</h2>
		<button
			class="game-btn-secondary game-btn-icon"
			aria-label="Close"
			title="Close (Esc)"
			onclick={onclose}>✕</button
		>
	</div>
	<div class="game-streak mb-3" aria-hidden="true"></div>
	<form class="flex min-h-0 flex-col gap-3" onsubmit={spawn}>
		<div class="flex min-h-0 flex-col gap-3 overflow-y-auto">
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
			<div class="grid grid-cols-2 gap-3">
				<label class="game-labelled">
					<span class="game-label">How many</span>
					<input
						class="game-field"
						type="number"
						min="1"
						max={ARENA_LIMITS.count}
						bind:value={picked.count}
					/>
				</label>
				<label class="game-labelled">
					<span class="game-label">Distance</span>
					<input
						class="game-field"
						type="number"
						min="0"
						max={ARENA_LIMITS.distance}
						bind:value={picked.distance}
					/>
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
		</div>
		<div class="flex flex-wrap gap-2">
			<button class="game-btn-primary" type="submit">Spawn</button>
			<button class="game-btn-danger" type="button" onclick={onkill}>Kill all</button>
			<button class="game-btn-secondary" type="button" onclick={onoutfit}>Outfit ship</button>
		</div>
	</form>
</div>
