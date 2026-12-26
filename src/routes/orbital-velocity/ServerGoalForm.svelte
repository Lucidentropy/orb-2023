<script lang="ts">
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type { GoalStatus, WorldChange } from '$lib/types/ovServerStatus';
	import Toggle from './ui/Toggle.svelte';

	interface Props {
		/** The one that's being changed, or null for a new one. */
		goal: GoalStatus | null;
		/** Stations that have a goal already. */
		used: string[];
		busy: boolean;
		onsave: (change: WorldChange) => void;
		oncancel: () => void;
	}

	let { goal, used, busy, onsave, oncancel }: Props = $props();

	const stations = SYSTEMS.flatMap((system) =>
		system.objects.flatMap((port) =>
			port.kind === 'station' && port.landable
				? [{ id: port.id, label: `${system.name}: ${port.name}` }]
				: []
		)
	).toSorted((a, b) => a.label.localeCompare(b.label));

	const opened = (() => goal)();
	const start = opened?.project;
	let port = $state(start?.port ?? '');
	let title = $state(start?.title ?? '');
	let about = $state(start?.about ?? '');
	let supplies = $state((start?.supplies ?? []).join(', '));
	let closes = $state(start?.closes ?? false);
	let announce = $state(!opened);
	let needs = $state<number | null>(start?.needs ?? 10);
	let tons = $state<number | null>(start?.tons ?? 5);
	let bonus = $state<number | null>(start?.bonus ?? 800);
	let nearest = $state<number | null>(start?.nearest ?? 2);
	let reach = $state<number | null>(start?.reach ?? 2);

	const ready = $derived(!!port && !!title.trim() && !!about.trim() && !!supplies.trim());

	function save(event: SubmitEvent) {
		event.preventDefault();
		if (!ready || busy) return;
		onsave({
			do: 'goal',
			id: goal?.id ?? null,
			port,
			title,
			about,
			closes,
			needs: needs ?? 0,
			tons: tons ?? 0,
			bonus: bonus ?? 0,
			nearest: nearest ?? 0,
			reach: reach ?? 0,
			supplies: supplies.split(',').flatMap((one) => one.trim() || []),
			announce
		});
	}
</script>

<form class="flex flex-col gap-3 border border-border-faint p-3" onsubmit={save}>
	<label class="game-labelled">
		<span class="game-label">Station</span>
		<select class="game-field" bind:value={port} disabled={!!goal} required>
			<option value="" disabled>Pick a station</option>
			{#each stations as { id, label } (id)}
				<option value={id} disabled={id !== port && used.includes(id)}>{label}</option>
			{/each}
		</select>
	</label>
	<label class="game-labelled">
		<span class="game-label">Title on the mission board</span>
		<input
			class="game-field"
			maxlength="60"
			placeholder="Help rebuild the dock"
			bind:value={title}
			required
		/>
	</label>
	<label class="game-labelled">
		<span class="game-label">What it’s for</span>
		<textarea class="game-field min-h-20 resize-y" maxlength="400" bind:value={about} required
		></textarea>
		<span class="text-sm text-orb-subtle">
			How many deliveries it takes and what’s in this one are added after it.
		</span>
	</label>
	<label class="game-labelled">
		<span class="game-label">Supplies, with commas between them</span>
		<input
			class="game-field"
			placeholder="hull plating, air scrubbers"
			bind:value={supplies}
			required
		/>
	</label>
	<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
		<label class="game-labelled">
			<span class="game-label">Deliveries</span>
			<input class="game-field" type="number" min="1" max="1000" bind:value={needs} required />
		</label>
		<label class="game-labelled">
			<span class="game-label">Tons in each</span>
			<input class="game-field" type="number" min="1" max="500" bind:value={tons} required />
		</label>
		<label class="game-labelled">
			<span class="game-label">Extra pay (cr)</span>
			<input class="game-field" type="number" min="0" max="1000000" bind:value={bonus} required />
		</label>
		<label class="game-labelled">
			<span class="game-label">Jumps away, from</span>
			<input class="game-field" type="number" min="1" max="8" bind:value={nearest} required />
		</label>
		<label class="game-labelled">
			<span class="game-label">Up to</span>
			<input class="game-field" type="number" min="1" max="8" bind:value={reach} required />
		</label>
	</div>
	<Toggle
		kind="box"
		label="The station is a wreck until it’s finished"
		checked={closes}
		onchange={(checked) => (closes = checked)}
	/>
	{#if closes}
		<p class="m-0 text-sm text-orb-subtle">
			Nothing there is open until then, and that includes ships and equipment players left there.
		</p>
	{/if}
	<Toggle
		kind="box"
		label="Tell everyone who’s playing"
		checked={announce}
		onchange={(checked) => (announce = checked)}
	/>
	<div class="flex gap-2">
		<button class="game-btn-primary game-btn-small" type="submit" disabled={!ready || busy}>
			{goal ? 'Save' : 'Add goal'}
		</button>
		<button class="game-btn-secondary game-btn-small" type="button" onclick={oncancel}
			>Cancel</button
		>
	</div>
</form>
