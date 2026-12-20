<script module lang="ts">
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type { StarSystem, SystemLight } from '$lib/types/orbitalVelocity';

	/** What's in the files, as the systems themselves change while editing. */
	const saved = $state<Record<string, SystemLight>>(
		Object.fromEntries(SYSTEMS.map(({ id, light }) => [id, light]))
	);
</script>

<script lang="ts">
	import { LIGHT_NUMBERS } from '$lib/data/orbitalVelocity/lighting';
	import { saveTuning } from './saveTuning';
	import TuneColor from './TuneColor.svelte';
	import TunePanel from './TunePanel.svelte';
	import TuneSlider from './TuneSlider.svelte';

	interface Props {
		system: StarSystem;
		/** Called when a control is let go, so the keys fly the ship again. */
		onrelease: () => void;
	}

	let { system, onrelease }: Props = $props();

	let light = $derived(system.light);
	let starless = $derived(
		!system.objects.some((each) => each.kind === 'planet' && each.surface.type === 'star')
	);
	let changed = $derived(JSON.stringify(light) !== JSON.stringify(saved[system.id]));

	/** Replaces the light in the system as well, where the game reads it. */
	function change(changes: Partial<SystemLight>) {
		light = { ...light, ...changes };
		system.light = light;
	}

	async function save() {
		const { id } = system;
		const sent = light;
		await saveTuning('lighting', { id, light: sent });
		saved[id] = sent;
	}
</script>

<TunePanel
	title="Edit lighting"
	noun="system"
	options={[system]}
	selected={system.id}
	onselect={onrelease}
	{changed}
	onsave={save}
	onreset={() => change($state.snapshot(saved[system.id]) as SystemLight)}
>
	<label class="check text-white">
		<input
			type="checkbox"
			class="check-input"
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
</TunePanel>
