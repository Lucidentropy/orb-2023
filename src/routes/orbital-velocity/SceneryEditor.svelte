<script lang="ts">
	import { ASTEROID_COUNTS, ASTEROID_LAYER_AMOUNTS } from '$lib/data/orbitalVelocity/asteroids';
	import { ASTEROID_SETUPS, rocksFrom, setupOf } from '$lib/data/orbitalVelocity/asteroidSetups';
	import { DEFAULT_LIGHT, LIGHT_NUMBERS } from '$lib/data/orbitalVelocity/lighting';
	import { SEED } from '$lib/data/orbitalVelocity/lookTuning';
	import {
		NEBULA_COLORS,
		NEBULA_NUMBERS,
		SKY_NUMBERS,
		STARTING_NEBULA,
		STARTING_SKY
	} from '$lib/data/orbitalVelocity/skyTuning';
	import type {
		AsteroidField,
		AsteroidLayerId,
		AsteroidSetupId,
		AsteroidSize,
		LinearColor,
		SystemLight,
		SystemSky
	} from '$lib/types/orbitalVelocity';
	import TuneColor from './ui/TuneColor.svelte';
	import TuneChoice from './ui/TuneChoice.svelte';
	import TuneGroup from './ui/TuneGroup.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		sky: SystemSky;
		light: SystemLight;
		rocks: AsteroidField | null;
		onsky: (sky: SystemSky) => void;
		onlight: (light: SystemLight) => void;
		onrocks: (rocks: AsteroidField | null) => void;
	}

	let { sky, light, rocks, onsky, onlight, onrocks }: Props = $props();

	const EVEN = { back: 1, level: 1, front: 1 };

	const skyNumbers = Object.entries(SKY_NUMBERS) as [keyof typeof SKY_NUMBERS, typeof SEED][];
	const nebulaNumbers = Object.entries(NEBULA_NUMBERS) as [
		keyof typeof NEBULA_NUMBERS,
		typeof SEED
	][];
	const nebulaColors = Object.entries(NEBULA_COLORS) as [keyof typeof NEBULA_COLORS, string][];
	const counts = Object.entries(ASTEROID_COUNTS) as [AsteroidSize, typeof SEED][];
	const layers = Object.entries(ASTEROID_LAYER_AMOUNTS) as [AsteroidLayerId, typeof SEED][];

	const setups = Object.entries(ASTEROID_SETUPS).map(
		([id, { name }]): [AsteroidSetupId, string] => [id as AsteroidSetupId, name]
	);
	/** A white light has no hue to turn, so randomizing starts from this. */
	const TINTED: LinearColor = [1, 0.6, 0.6];

	const released = () => {};
	let setup = $derived(rocks && setupOf(rocks));
	let lastNebula = STARTING_NEBULA;
	let lastRocks: AsteroidField | null = null;

	function toggleNebula(on: boolean) {
		if (sky.nebula) lastNebula = sky.nebula;
		onsky({ ...sky, nebula: on ? lastNebula : null });
	}

	function toggleRocks(on: boolean) {
		if (rocks) lastRocks = rocks;
		onrocks(on ? (lastRocks ?? { seed: 1, ...rocksFrom('mixed', 'many') }) : null);
	}
</script>

<TuneGroup title="Sky">
	{#each skyNumbers as [key, control] (key)}
		<TuneSlider
			id="sky-{key}"
			{control}
			value={sky[key]}
			start={STARTING_SKY[key]}
			onchange={(value) => onsky({ ...sky, [key]: value })}
			onrelease={released}
		/>
	{/each}
	<TuneGroup title="Nebula" on={!!sky.nebula} ontoggle={toggleNebula}>
		{#if sky.nebula}
			{@const { nebula } = sky}
			{#each nebulaColors as [key, label] (key)}
				<TuneColor
					id="nebula-{key}"
					{label}
					value={nebula[key]}
					start={STARTING_NEBULA[key]}
					onchange={(color) => onsky({ ...sky, nebula: { ...nebula, [key]: color } })}
					onrelease={released}
				/>
			{/each}
			{#each nebulaNumbers as [key, control] (key)}
				<TuneSlider
					id="nebula-{key}"
					{control}
					value={nebula[key]}
					start={STARTING_NEBULA[key]}
					onchange={(value) => onsky({ ...sky, nebula: { ...nebula, [key]: value } })}
					onrelease={released}
				/>
			{/each}
		{/if}
	</TuneGroup>
</TuneGroup>

<TuneGroup title="Light">
	<TuneColor
		id="light-color"
		label="Color"
		value={light.color}
		start={TINTED}
		onchange={(color) => onlight({ ...light, color })}
		onrelease={released}
	/>
	{#each Object.entries(LIGHT_NUMBERS) as [key, control] (key)}
		<TuneSlider
			id="light-{key}"
			{control}
			value={light[key as keyof typeof LIGHT_NUMBERS]}
			start={key === 'strength' ? DEFAULT_LIGHT.strength : undefined}
			onchange={(value) => onlight({ ...light, [key]: value })}
			onrelease={released}
		/>
	{/each}
</TuneGroup>

<TuneGroup title="Asteroids" on={!!rocks} ontoggle={toggleRocks}>
	{#if rocks}
		{@const field = rocks}
		<p class="m-0 text-orb-muted">Zoom out to see more of them.</p>
		<TuneChoice
			id="rocks-kind"
			label="Kind"
			options={setups}
			value={setup}
			onchange={(id) => onrocks({ seed: field.seed, ...rocksFrom(id, 'many') })}
		/>
		<TuneSlider
			id="rocks-seed"
			control={SEED}
			value={field.seed}
			onchange={(seed) => onrocks({ ...field, seed })}
			onrelease={released}
		/>
		{#each counts as [key, control] (key)}
			<TuneSlider
				id="rocks-{key}"
				{control}
				value={field.counts[key]}
				start={field.counts[key]}
				onchange={(value) => onrocks({ ...field, counts: { ...field.counts, [key]: value } })}
				onrelease={released}
			/>
		{/each}
		{#each layers as [key, control] (key)}
			<TuneSlider
				id="rocks-{key}"
				{control}
				value={field.layers?.[key] ?? 1}
				start={field.layers?.[key] ?? 1}
				onchange={(value) =>
					onrocks({ ...field, layers: { ...EVEN, ...field.layers, [key]: value } })}
				onrelease={released}
			/>
		{/each}
	{/if}
</TuneGroup>
