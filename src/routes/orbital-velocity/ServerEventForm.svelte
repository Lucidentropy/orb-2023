<script lang="ts">
	import { EVENT_EFFECTS } from '$lib/data/orbitalVelocity/conditions';
	import { EVENT_KINDS } from '$lib/data/orbitalVelocity/systemEvents';
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type { SystemEventId } from '$lib/types/orbitalVelocity';
	import type { EventStatus, WorldChange } from '$lib/types/ovServerStatus';
	import Segmented from './ui/Segmented.svelte';
	import Toggle from './ui/Toggle.svelte';

	interface Props {
		/** The one that's being changed, or null for a new one. */
		event: EventStatus | null;
		/** The server's time in ms. */
		now: number;
		busy: boolean;
		onsave: (change: WorldChange) => void;
		oncancel: () => void;
	}

	let { event, now, busy, onsave, oncancel }: Props = $props();

	const HOUR = 3600_000;
	const kinds = Object.entries(EVENT_KINDS) as [
		SystemEventId,
		(typeof EVENT_KINDS)[SystemEventId]
	][];
	const systems = SYSTEMS.filter(({ traffic }) => !!traffic).toSorted((a, b) =>
		a.name.localeCompare(b.name)
	);

	/** The browser's own time, as a date field has it. */
	const fieldTime = (ms: number) =>
		new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

	const opened = (() => ({ event, now }))();
	const running = !!opened.event && opened.event.start <= opened.now;

	let kind = $state<SystemEventId>(opened.event?.kind ?? 'festival');
	let system = $state(opened.event?.system ?? '');
	let begins = $state<'now' | 'later'>(opened.event && !running ? 'later' : 'now');
	let start = $state(fieldTime(opened.event?.start ?? opened.now + HOUR));
	let hours = $state<number | null>(
		opened.event
			? Math.max(
					0.1,
					Math.round(((opened.event.end - Math.max(opened.event.start, opened.now)) / HOUR) * 10) /
						10
				)
			: 3
	);
	let announce = $state(!opened.event);

	function save(submitted: SubmitEvent) {
		submitted.preventDefault();
		if (!system || !hours || busy) return;
		const later = begins === 'later' ? new Date(start).getTime() : null;
		const from = running ? opened.event!.start : later;
		onsave({
			do: 'event',
			id: opened.event?.id ?? null,
			kind,
			system,
			start: from,
			end: Math.round(Math.max(later ?? now, now) + hours * HOUR),
			announce
		});
	}
</script>

<form class="flex flex-col gap-3 border border-border-faint p-3" onsubmit={save}>
	<div class="grid gap-3 sm:grid-cols-2">
		<label class="game-labelled">
			<span class="game-label">Event</span>
			<select class="game-field" bind:value={kind}>
				{#each kinds as [id, { name }] (id)}<option value={id}>{name}</option>{/each}
			</select>
		</label>
		<label class="game-labelled">
			<span class="game-label">System</span>
			<select class="game-field" bind:value={system} required>
				<option value="" disabled>Pick a system</option>
				{#each systems as { id, name } (id)}<option value={id}>{name}</option>{/each}
			</select>
		</label>
	</div>
	<p class="m-0 text-sm text-orb-subtle">
		{EVENT_KINDS[kind].description}
		{#if EVENT_EFFECTS[kind].closed}Nobody can land there until it’s over.{/if}
	</p>
	<div class="flex flex-wrap items-end gap-3">
		{#if !running}
			<div class="game-labelled">
				<span class="game-label">Begins</span>
				<Segmented
					label="Begins"
					options={[
						{ id: 'now', label: 'Now' },
						{ id: 'later', label: 'Later' }
					]}
					value={begins}
					onpick={(id) => (begins = id)}
				/>
			</div>
			{#if begins === 'later'}
				<label class="game-labelled">
					<span class="game-label">At, your time</span>
					<input class="game-field" type="datetime-local" bind:value={start} required />
				</label>
			{/if}
		{/if}
		<label class="game-labelled w-28">
			<span class="game-label">{running ? 'Hours left' : 'Hours'}</span>
			<input
				class="game-field"
				type="number"
				min="0.1"
				max="72"
				step="0.1"
				bind:value={hours}
				required
			/>
		</label>
	</div>
	<Toggle
		kind="box"
		label={begins === 'later'
			? 'Tell everyone who’s playing when it begins'
			: 'Tell everyone who’s playing'}
		checked={announce}
		onchange={(checked) => (announce = checked)}
	/>
	<div class="flex gap-2">
		<button
			class="game-btn-primary game-btn-small"
			type="submit"
			disabled={!system || !hours || busy}
		>
			{event ? 'Save' : 'Add event'}
		</button>
		<button class="game-btn-secondary game-btn-small" type="button" onclick={oncancel}
			>Cancel</button
		>
	</div>
</form>
