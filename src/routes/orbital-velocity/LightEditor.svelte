<script module lang="ts">
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type { AsteroidField, StarSystem, SystemLight } from '$lib/types/orbitalVelocity';

	type Counts = AsteroidField['counts'];
	const NO_ASTEROIDS: Counts = { large: 0, medium: 0, small: 0 };
	const countsOf = ({ asteroids }: StarSystem) => ({ ...(asteroids?.counts ?? NO_ASTEROIDS) });

	/** What's in the files, as the systems themselves change while editing. */
	const saved = $state<Record<string, { light: SystemLight; counts: Counts }>>(
		Object.fromEntries(
			SYSTEMS.map((system) => [system.id, { light: system.light, counts: countsOf(system) }])
		)
	);
</script>

<script lang="ts">
	import { ASTEROID_COUNTS } from '$lib/data/orbitalVelocity/asteroids';
	import { isSun } from '$lib/data/orbitalVelocity/phenomena';
	import { LIGHT_NUMBERS } from '$lib/data/orbitalVelocity/lighting';
	import { saveTuning } from './saveTuning';
	import TuneColor from './ui/TuneColor.svelte';
	import TunePanel from './ui/TunePanel.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		system: StarSystem;
		/** Called when a control is let go, so the keys fly the ship again. */
		onrelease: () => void;
		/** Called when the number of asteroids has changed. */
		onasteroids: () => void;
		/** Shown in the Codex rather than at the side of the game. */
		inline?: boolean;
	}

	let { system, onrelease, onasteroids, inline = false }: Props = $props();

	let light = $derived(system.light);
	let counts = $derived(countsOf(system));
	let starless = $derived(!system.objects.some(isSun));
	let changed = $derived(JSON.stringify({ light, counts }) !== JSON.stringify(saved[system.id]));
	const sizes = Object.entries(ASTEROID_COUNTS) as [
		keyof Counts,
		(typeof ASTEROID_COUNTS)['large']
	][];

	/** Earlier settings, for Undo, newest last. A slider's whole drag counts as one step. */
	let history = $state.raw<{ light: SystemLight; counts: Counts }[]>([]);
	let lastStep = 0;

	function remember() {
		const now = performance.now();
		if (now - lastStep > 600) history = [...history.slice(-49), $state.snapshot({ light, counts })];
		lastStep = now;
	}

	function undo() {
		const last = history.at(-1);
		if (!last) return;
		history = history.slice(0, -1);
		lastStep = 0;
		change(last.light, false);
		scatter(last.counts, false);
		onrelease();
	}

	/** Replaces the light in the system as well, where the game reads it. */
	function change(changes: Partial<SystemLight>, undoable = true) {
		if (undoable) remember();
		light = { ...light, ...changes };
		system.light = light;
	}

	/** Only scattered again once the slider is let go, as that takes a moment. */
	function scatter(next: Counts, undoable = true) {
		if (undoable && JSON.stringify(next) !== JSON.stringify(counts)) remember();
		counts = next;
		if (!system.asteroids) return;
		if (JSON.stringify(system.asteroids.counts) === JSON.stringify(next)) return;
		system.asteroids.counts = { ...next };
		onasteroids();
	}

	async function save() {
		const { id } = system;
		const sent = { light, counts };
		await saveTuning('lighting', { id, light, asteroids: counts });
		saved[id] = sent;
	}

	function reset() {
		const { light, counts } = $state.snapshot(saved[system.id]) as (typeof saved)[string];
		remember();
		lastStep = 0;
		change(light, false);
		scatter(counts, false);
	}
</script>

<TunePanel
	title="Light and rocks"
	noun="system"
	{inline}
	options={[system]}
	selected={system.id}
	onselect={onrelease}
	{changed}
	onsave={save}
	onreset={reset}
>
	<button class="game-btn-secondary self-start" disabled={!history.length} onclick={undo}
		>Undo ({history.length})</button
	>
	<label class="game-check text-white">
		<input
			type="checkbox"
			class="game-check-box"
			checked={light.global}
			onchange={(e) => {
				change({ global: e.currentTarget.checked });
				onrelease();
			}}
		/>
		Global light
	</label>
	<p class="m-0 text-orb-muted">
		{#if light.global}
			The same light falls on everything in the system, from one side.
		{:else if starless}
			Light only comes from stars, and this system has none, so everything is dark.
		{:else}
			Light only comes from the system's stars, in the color each gives to ships.
		{/if}
	</p>
	{#if light.global}
		<TuneColor
			id="light-color"
			label="Color"
			value={light.color}
			onchange={(color) => change({ color })}
			{onrelease}
		/>
		<TuneSlider
			id="light-angle"
			control={LIGHT_NUMBERS.angle}
			value={light.angle}
			onchange={(angle) => change({ angle })}
			{onrelease}
		/>
	{/if}
	<TuneSlider
		id="light-strength"
		control={LIGHT_NUMBERS.strength}
		value={light.strength}
		onchange={(strength) => change({ strength })}
		{onrelease}
	/>
	{#if system.asteroids}
		{#each sizes as [size, control] (size)}
			<TuneSlider
				id="asteroids-{size}"
				{control}
				value={counts[size]}
				onchange={(value) => {
					remember();
					counts = { ...counts, [size]: value };
				}}
				onrelease={() => {
					scatter(counts);
					onrelease();
				}}
			/>
		{/each}
	{/if}
</TunePanel>
