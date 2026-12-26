<script lang="ts">
	import { ASTEROID_COUNTS, ASTEROID_LAYER_AMOUNTS } from '$lib/data/orbitalVelocity/asteroids';
	import { ASTEROID_SETUPS, rocksFrom, setupOf } from '$lib/data/orbitalVelocity/asteroidSetups';
	import { LIGHT_NUMBERS } from '$lib/data/orbitalVelocity/lighting';
	import { SEED } from '$lib/data/orbitalVelocity/lookTuning';
	import {
		NEBULA_COLORS,
		NEBULA_NUMBERS,
		SKY_NUMBERS,
		STARTING_NEBULA
	} from '$lib/data/orbitalVelocity/skyTuning';
	import type {
		AsteroidField,
		AsteroidLayerId,
		AsteroidSetupId,
		AsteroidSize,
		SystemLight,
		SystemSky
	} from '$lib/types/orbitalVelocity';
	import TuneColor from './ui/TuneColor.svelte';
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

<h3 class="game-heading">Sky</h3>
{#each skyNumbers as [key, control] (key)}
	<TuneSlider
		id="sky-{key}"
		{control}
		value={sky[key]}
		onchange={(value) => onsky({ ...sky, [key]: value })}
		onrelease={released}
	/>
{/each}
<label class="game-check mt-2 game-rule text-white">
	<input
		type="checkbox"
		class="game-check-box"
		checked={!!sky.nebula}
		onchange={(e) => toggleNebula(e.currentTarget.checked)}
	/>
	Nebula
</label>
{#if sky.nebula}
	{@const { nebula } = sky}
	{#each nebulaColors as [key, label] (key)}
		<TuneColor
			id="nebula-{key}"
			{label}
			value={nebula[key]}
			onchange={(color) => onsky({ ...sky, nebula: { ...nebula, [key]: color } })}
			onrelease={released}
		/>
	{/each}
	{#each nebulaNumbers as [key, control] (key)}
		<TuneSlider
			id="nebula-{key}"
			{control}
			value={nebula[key]}
			onchange={(value) => onsky({ ...sky, nebula: { ...nebula, [key]: value } })}
			onrelease={released}
		/>
	{/each}
{/if}

<h3 class="game-heading mt-2">Light</h3>
<TuneColor
	id="light-color"
	label="Color"
	value={light.color}
	onchange={(color) => onlight({ ...light, color })}
	onrelease={released}
/>
{#each Object.entries(LIGHT_NUMBERS) as [key, control] (key)}
	<TuneSlider
		id="light-{key}"
		{control}
		value={light[key as keyof typeof LIGHT_NUMBERS]}
		onchange={(value) => onlight({ ...light, [key]: value })}
		onrelease={released}
	/>
{/each}

<label class="game-check mt-2 game-rule text-white">
	<input
		type="checkbox"
		class="game-check-box"
		checked={!!rocks}
		onchange={(e) => toggleRocks(e.currentTarget.checked)}
	/>
	Asteroids
</label>
{#if rocks}
	{@const field = rocks}
	<p class="m-0 text-orb-muted">Zoom out to see more of them.</p>
	<label class="game-row">
		<span class="text-orb-muted">Kind</span>
		<select
			class="game-field w-40"
			value={setup ?? ''}
			onchange={(e) =>
				onrocks({
					seed: field.seed,
					...rocksFrom(e.currentTarget.value as AsteroidSetupId, 'many')
				})}
		>
			{#if !setup}<option value="" disabled>Custom</option>{/if}
			{#each Object.entries(ASTEROID_SETUPS) as [id, { name }] (id)}
				<option value={id}>{name}</option>
			{/each}
		</select>
	</label>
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
			onchange={(value) => onrocks({ ...field, counts: { ...field.counts, [key]: value } })}
			onrelease={released}
		/>
	{/each}
	{#each layers as [key, control] (key)}
		<TuneSlider
			id="rocks-{key}"
			{control}
			value={field.layers?.[key] ?? 1}
			onchange={(value) =>
				onrocks({ ...field, layers: { ...EVEN, ...field.layers, [key]: value } })}
			onrelease={released}
		/>
	{/each}
{/if}
