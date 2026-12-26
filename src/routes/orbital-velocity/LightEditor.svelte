<script module lang="ts">
	import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
	import type { RockSettings, StarSystem, SystemLight } from '$lib/types/orbitalVelocity';

	type Rocks = Required<RockSettings>;
	type Settings = { light: SystemLight; gravity: number; rocks: Rocks | null };
	const rocksOf = ({ asteroids }: StarSystem): Rocks | null =>
		asteroids && {
			counts: { ...asteroids.counts },
			layers: { back: 1, level: 1, front: 1, ...asteroids.layers },
			materials: { ...asteroids.materials }
		};

	/** What's in the files, as the systems themselves change while editing. */
	const saved = $state<Record<string, Settings>>(
		Object.fromEntries(
			SYSTEMS.map((system) => [
				system.id,
				{ light: system.light, gravity: system.gravity ?? 0, rocks: rocksOf(system) }
			])
		)
	);
</script>

<script lang="ts">
	import { ASTEROID_COUNTS, ASTEROID_LAYER_AMOUNTS } from '$lib/data/orbitalVelocity/asteroids';
	import { ASTEROID_SETUPS, rocksFrom, setupOf } from '$lib/data/orbitalVelocity/asteroidSetups';
	import type { AsteroidSetupId } from '$lib/types/orbitalVelocity';
	import type { NumberControl } from '$lib/data/orbitalVelocity/tuning';
	import { isSun } from '$lib/data/orbitalVelocity/phenomena';
	import { LIGHT_NUMBERS } from '$lib/data/orbitalVelocity/lighting';
	import { GRAVITY } from '$lib/orbitalVelocity/gravity';
	import { saveTuning } from './saveTuning';
	import TuneColor from './ui/TuneColor.svelte';
	import TunePanel from './ui/TunePanel.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		system: StarSystem;
		/** Called when a control is let go, so the keys fly the ship again. */
		onrelease: () => void;
		/** Called when the asteroids have changed. */
		onasteroids: () => void;
		/** Shown in the Codex rather than at the side of the game. */
		inline?: boolean;
	}

	let { system, onrelease, onasteroids, inline = false }: Props = $props();

	let light = $derived(system.light);
	let gravity = $derived(system.gravity ?? 0);
	let rocks = $derived(rocksOf(system));
	let setup = $derived(rocks && setupOf(rocks));
	let starless = $derived(!system.objects.some(isSun));
	let changed = $derived(
		JSON.stringify({ light, gravity, rocks }) !== JSON.stringify(saved[system.id])
	);
	const sliders: { part: 'counts' | 'layers'; id: string; control: NumberControl }[] = [
		...Object.entries(ASTEROID_COUNTS).map(([id, control]) => ({
			part: 'counts' as const,
			id,
			control
		})),
		...Object.entries(ASTEROID_LAYER_AMOUNTS).map(([id, control]) => ({
			part: 'layers' as const,
			id,
			control
		}))
	];
	const valueOf = (from: Rocks, part: 'counts' | 'layers', id: string) =>
		(from[part] as Record<string, number>)[id];

	/** Earlier settings, for Undo, newest last. A slider's whole drag counts as one step. */
	let history = $state.raw<Settings[]>([]);
	let lastStep = 0;

	function remember() {
		const now = performance.now();
		if (now - lastStep > 600)
			history = [...history.slice(-49), $state.snapshot({ light, gravity, rocks })];
		lastStep = now;
	}

	function undo() {
		const last = history.at(-1);
		if (!last) return;
		history = history.slice(0, -1);
		lastStep = 0;
		change(last.light, false);
		pull(last.gravity, false);
		scatter(last.rocks, false);
		onrelease();
	}

	/** Replaces the light in the system as well, where the game reads it. */
	function change(changes: Partial<SystemLight>, undoable = true) {
		if (undoable) remember();
		light = { ...light, ...changes };
		system.light = light;
	}

	function pull(next: number, undoable = true) {
		if (undoable) remember();
		gravity = next;
		system.gravity = next;
	}

	/** Only scattered again once the slider is let go, as that takes a moment. */
	function scatter(next: Rocks | null, undoable = true) {
		if (undoable && JSON.stringify(next) !== JSON.stringify(rocks)) remember();
		if (!system.asteroids || !next) return;
		const same = JSON.stringify(rocksOf(system)) === JSON.stringify(next);
		rocks = next;
		if (same) return;
		Object.assign(system.asteroids, $state.snapshot(next));
		onasteroids();
	}

	async function save() {
		const { id } = system;
		const sent = { light, gravity, rocks };
		await saveTuning('lighting', { id, light, gravity, asteroids: rocks });
		saved[id] = sent;
	}

	function reset() {
		const { light, gravity, rocks } = $state.snapshot(saved[system.id]) as Settings;
		remember();
		lastStep = 0;
		change(light, false);
		pull(gravity, false);
		scatter(rocks, false);
	}
</script>

<TunePanel
	title="Light, gravity and rocks"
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
	<TuneSlider
		id="system-gravity"
		control={GRAVITY}
		value={gravity}
		note="Black holes always pull"
		onchange={(next) => pull(next)}
		{onrelease}
	/>
	{#if rocks}
		<label class="flex flex-col gap-1 text-white">
			Asteroids
			<select
				class="game-field"
				value={setup ?? ''}
				onchange={(e) => {
					const picked = e.currentTarget.value;
					if (picked) scatter(rocksFrom(picked as AsteroidSetupId, 'many') as Rocks);
					onrelease();
				}}
			>
				{#if !setup}<option value="">Its own</option>{/if}
				{#each Object.entries(ASTEROID_SETUPS) as [id, { name }] (id)}
					<option value={id}>{name}</option>
				{/each}
			</select>
		</label>
		{#each sliders as { part, id, control } (id)}
			<TuneSlider
				id="asteroids-{id}"
				{control}
				value={valueOf(rocks, part, id)}
				onchange={(value) => {
					if (!rocks) return;
					remember();
					rocks = { ...rocks, [part]: { ...rocks[part], [id]: value } };
				}}
				onrelease={() => {
					scatter(rocks);
					onrelease();
				}}
			/>
		{/each}
	{/if}
</TunePanel>
