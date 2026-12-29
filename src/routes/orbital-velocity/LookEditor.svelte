<script module lang="ts">
	import {
		restyleRings,
		RING_STYLES,
		ringStyleOf,
		type RingStyleId
	} from '$lib/data/orbitalVelocity/ringLooks';

	const startingRings = () => structuredClone(RING_STYLES.banded.look);
</script>

<script lang="ts">
	import {
		LOOK_CONTROLS,
		STARTING_CITIES,
		STARTING_MOONLETS,
		STARTING_SHELL,
		startingLook,
		SURFACE_TYPES,
		surfaceControls,
		type LookControls,
		type SurfaceType
	} from '$lib/data/orbitalVelocity/lookTuning';
	import { NO_FEATURES } from '$lib/data/orbitalVelocity/planets';
	import type { LinearColor, PlanetLook } from '$lib/types/orbitalVelocity';
	import TuneColor from './ui/TuneColor.svelte';
	import TuneChoice from './ui/TuneChoice.svelte';
	import TuneGroup from './ui/TuneGroup.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		look: PlanetLook;
		/** The look in the file, which parts switched back on return to. */
		saved: PlanetLook;
		onchange: (look: PlanetLook) => void;
		/** Called when a control is let go. */
		onrelease: () => void;
		fixedType?: boolean;
	}

	let { look, saved, onchange, onrelease, fixedType = false }: Props = $props();

	const RING_WIDTH = 0.1;

	const earthAir = () => startingLook('terran').atmosphere!;
	const RING_NAMES = Object.entries(RING_STYLES).map(([id, { name }]): [RingStyleId, string] => [
		id as RingStyleId,
		name
	]);

	let { surface, atmosphere, rings, cities, moonlets, features } = $derived(look);
	let start = $derived(startingLook(surface.type));
	let startingAir = $derived(start.atmosphere ?? earthAir());

	function setSurface(changes: object) {
		onchange({ ...look, surface: { ...surface, ...changes } });
	}

	function setAir(changes: object) {
		if (atmosphere) onchange({ ...look, atmosphere: { ...atmosphere, ...changes } });
	}

	function setClouds(changes: object) {
		if (atmosphere?.clouds) setAir({ clouds: { ...atmosphere.clouds, ...changes } });
	}

	function setShell(changes: object) {
		if (atmosphere?.shell) setAir({ shell: { ...atmosphere.shell, ...changes } });
	}

	function setCities(changes: object) {
		if (cities) onchange({ ...look, cities: { ...cities, ...changes } });
	}

	/** Moving one edge pushes the other along, so the rings never turn inside out. */
	function setRings(changes: Partial<NonNullable<PlanetLook['rings']>>) {
		if (!rings) return;
		const next = { ...rings, ...changes };
		const round = (value: number) => Number(value.toFixed(2));
		if (changes.inner !== undefined)
			next.outer = Math.max(next.outer, round(next.inner + RING_WIDTH));
		if (changes.outer !== undefined)
			next.inner = Math.min(next.inner, round(next.outer - RING_WIDTH));
		onchange({ ...look, rings: next });
	}

	const copy = <T,>(value: T): T => $state.snapshot(value) as T;

	function toggleAir(on: boolean) {
		onchange({ ...look, atmosphere: on ? copy(saved.atmosphere ?? earthAir()) : null });
	}

	function toggleClouds(on: boolean) {
		setAir({ clouds: on ? copy(saved.atmosphere?.clouds ?? earthAir().clouds) : null });
	}

	function toggleShell(on: boolean) {
		setAir({ shell: on ? copy(saved.atmosphere?.shell ?? STARTING_SHELL) : null });
	}

	function toggleCities(on: boolean) {
		onchange({ ...look, cities: on ? copy(saved.cities ?? STARTING_CITIES) : null });
	}

	function toggleRings(on: boolean) {
		onchange({ ...look, rings: on ? copy(saved.rings ?? startingRings()) : null });
	}

	/** Moving one edge pushes the other along, like the rings. */
	function setMoonlets(changes: Partial<NonNullable<PlanetLook['moonlets']>>) {
		if (!moonlets) return;
		const next = { ...moonlets, ...changes };
		const round = (value: number) => Number(value.toFixed(2));
		if (changes.inner !== undefined)
			next.outer = Math.max(next.outer, round(next.inner + RING_WIDTH));
		if (changes.outer !== undefined)
			next.inner = Math.min(next.inner, round(next.outer - RING_WIDTH));
		onchange({ ...look, moonlets: next });
	}

	function toggleMoonlets(on: boolean) {
		onchange({ ...look, moonlets: on ? copy(saved.moonlets ?? STARTING_MOONLETS) : null });
	}

	function setFeatures(changes: object) {
		if (features) onchange({ ...look, features: { ...features, ...changes } });
	}

	function toggleFeatures(on: boolean) {
		onchange({ ...look, features: on ? copy(saved.features ?? NO_FEATURES) : null });
	}
</script>

{#snippet numbers(
	part: string,
	controls: LookControls,
	values: object,
	starts: object,
	set: (changes: object) => void
)}
	{#each Object.entries(controls.numbers) as [key, control] (key)}
		<TuneSlider
			id="look-{part}-{key}"
			{control}
			value={(values as Record<string, number>)[key]}
			start={(starts as Record<string, number>)[key]}
			onchange={(value) => set({ [key]: value })}
			{onrelease}
		/>
	{/each}
{/snippet}

{#snippet colors(
	part: string,
	controls: LookControls,
	values: object,
	starts: object,
	set: (changes: object) => void
)}
	{#each Object.entries(controls.colors) as [key, label] (key)}
		<TuneColor
			id="look-{part}-{key}"
			{label}
			value={(values as Record<string, LinearColor>)[key]}
			start={(starts as Record<string, LinearColor>)[key]}
			onchange={(color) => set({ [key]: color })}
			{onrelease}
		/>
	{/each}
{/snippet}

{#if !fixedType}
	<label class="game-labelled">
		Type
		<select
			class="game-field"
			value={surface.type}
			onchange={(e) => {
				onchange(startingLook(e.currentTarget.value as SurfaceType));
				onrelease();
			}}
		>
			{#each SURFACE_TYPES as { type, name } (type)}
				<option value={type}>{name}</option>
			{/each}
		</select>
	</label>
{/if}

{#key surface.type}
	{@const controls = surfaceControls(surface.type)}
	<TuneGroup title="Surface">
		{@render colors('surface', controls, surface.colors, start.surface.colors, (changes) =>
			setSurface({ colors: { ...surface.colors, ...changes } })
		)}
		{@render numbers('surface', controls, surface, start.surface, setSurface)}
	</TuneGroup>
{/key}

{#if surface.type !== 'star'}
	<TuneGroup title="Atmosphere" on={!!atmosphere} ontoggle={toggleAir}>
		{#if atmosphere}
			{@render colors('air', LOOK_CONTROLS.atmosphere, atmosphere, startingAir, setAir)}
			{@render numbers('air', LOOK_CONTROLS.atmosphere, atmosphere, startingAir, setAir)}
			<TuneGroup title="Clouds" on={!!atmosphere.clouds} ontoggle={toggleClouds}>
				{#if atmosphere.clouds}
					{@const { clouds } = atmosphere}
					{@const starts = startingAir.clouds ?? earthAir().clouds!}
					{@render colors('clouds', LOOK_CONTROLS.clouds, clouds, starts, setClouds)}
					{@render numbers('clouds', LOOK_CONTROLS.clouds, clouds, starts, setClouds)}
				{/if}
			</TuneGroup>
			<TuneGroup
				title="Outer shell, above the clouds"
				on={!!atmosphere.shell}
				ontoggle={toggleShell}
			>
				{#if atmosphere.shell}
					{@const { shell } = atmosphere}
					{@render colors('shell', LOOK_CONTROLS.shell, shell, STARTING_SHELL, setShell)}
					{@render numbers('shell', LOOK_CONTROLS.shell, shell, STARTING_SHELL, setShell)}
				{/if}
			</TuneGroup>
		{/if}
	</TuneGroup>

	{#if surface.type !== 'gas'}
		<TuneGroup title="Cities" on={!!cities} ontoggle={toggleCities}>
			{#if cities}
				{@render colors('cities', LOOK_CONTROLS.cities, cities, STARTING_CITIES, setCities)}
				{@render numbers('cities', LOOK_CONTROLS.cities, cities, STARTING_CITIES, setCities)}
			{/if}
		</TuneGroup>
	{/if}

	<TuneGroup title="Rings" on={!!rings} ontoggle={toggleRings}>
		{#if rings}
			{@const ringColors = rings.colors}
			<TuneChoice
				id="look-rings-style"
				label="Style"
				options={RING_NAMES}
				value={ringStyleOf(rings)}
				onchange={(id) => {
					onchange({ ...look, rings: restyleRings(rings, id) });
					onrelease();
				}}
			/>
			{@render colors('rings', LOOK_CONTROLS.rings, ringColors, ringColors, (changes) =>
				setRings({ colors: { ...ringColors, ...changes } })
			)}
			{@render numbers('rings', LOOK_CONTROLS.rings, rings, rings, setRings)}
		{/if}
	</TuneGroup>

	<TuneGroup title="Rocks and wreckage in orbit" on={!!moonlets} ontoggle={toggleMoonlets}>
		{#if moonlets}
			{@const moonletColors = moonlets.colors}
			{@const starts = STARTING_MOONLETS}
			{@render colors('moonlets', LOOK_CONTROLS.moonlets, moonletColors, starts.colors, (changes) =>
				setMoonlets({ colors: { ...moonletColors, ...changes } })
			)}
			{@render numbers('moonlets', LOOK_CONTROLS.moonlets, moonlets, starts, setMoonlets)}
		{/if}
	</TuneGroup>

	<TuneGroup title="Special features" on={!!features} ontoggle={toggleFeatures}>
		{#if features}
			{@const featureColors = features.colors}
			{@const starts = NO_FEATURES}
			{@render colors('features', LOOK_CONTROLS.features, featureColors, starts.colors, (changes) =>
				setFeatures({ colors: { ...featureColors, ...changes } })
			)}
			{@render numbers('features', LOOK_CONTROLS.features, features, starts, setFeatures)}
		{/if}
	</TuneGroup>
{/if}
