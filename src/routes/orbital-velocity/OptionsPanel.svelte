<script lang="ts">
	import {
		DEFAULT_OPTIONS,
		FRAME_LIMITS,
		LEVELS,
		PRESETS,
		SMOOTHING,
		type LevelKey
	} from '$lib/data/orbitalVelocity/options';
	import type { GameOptions } from '$lib/types/orbitalVelocity';
	import { deviceWantsCalm } from './graphics';
	import type { PlayerOptions } from './playerOptions.svelte';
	import TuneSlider from './TuneSlider.svelte';

	interface Props {
		options: PlayerOptions;
		onrelease: () => void;
		onclose: () => void;
	}

	let { options, onrelease, onclose }: Props = $props();

	let current = $derived(options.current);

	/** Whether the options already match these. */
	const isSet = (wanted: Partial<GameOptions>) =>
		Object.entries(wanted).every(([key, value]) => current[key as keyof GameOptions] === value);
</script>

{#snippet level(key: LevelKey)}
	<TuneSlider
		id="option-{key}"
		control={LEVELS[key]}
		value={current[key]}
		onchange={(value) => options.change({ [key]: value })}
		{onrelease}
	/>
{/snippet}

{#snippet choice(
	key: 'smoothing' | 'frameLimit',
	label: string,
	choices: { value: number; label: string }[]
)}
	<label class="flex items-center justify-between gap-2 text-orb-muted">
		{label}
		<select
			class="field-input w-32 px-2 py-1"
			value={current[key]}
			onchange={(e) => options.change({ [key]: Number(e.currentTarget.value) })}
		>
			{#each choices as { value, label } (value)}
				<option {value}>{label}</option>
			{/each}
		</select>
	</label>
{/snippet}

{#snippet flag(
	key: 'twinkle' | 'asteroids' | 'metrics' | 'autoLoad' | 'reducedMotion',
	label: string
)}
	<label class="check">
		<input
			type="checkbox"
			role="switch"
			class="switch-input"
			checked={current[key] ?? deviceWantsCalm()}
			onchange={(e) => options.change({ [key]: e.currentTarget.checked })}
		/>
		{label}
	</label>
{/snippet}

<section
	class="absolute top-2 left-2 m-0 flex max-h-[calc(100%-1rem)] w-96 max-w-[calc(100%-1rem)] flex-col gap-3 rounded border border-border-faint bg-black/80 p-4 text-sm scheme-dark"
	aria-labelledby="game-options-title"
>
	<h2 id="game-options-title" class="m-0 text-2xl">Options</h2>
	<div class="flex min-h-0 flex-col gap-3 overflow-y-auto pr-1">
		<div class="flex flex-wrap gap-2" role="group" aria-label="Graphics quality">
			{#each PRESETS as { name, quality } (name)}
				<button
					class="btn-filter"
					aria-pressed={isSet(quality)}
					onclick={() => options.change(quality)}>{name}</button
				>
			{/each}
		</div>
		{@render level('resolution')}
		{@render choice('smoothing', 'Edge smoothing', SMOOTHING)}
		{@render choice('frameLimit', 'Frame rate limit', FRAME_LIMITS)}
		{@render level('stars')}
		{@render level('nebula')}
		{@render level('fog')}
		{@render level('sparks')}
		{@render flag('twinkle', 'Twinkling stars')}
		{@render flag('asteroids', 'Asteroids')}
		{@render flag('metrics', 'Performance numbers')}
		{@render flag('autoLoad', 'Load the game when the page opens')}
		{@render flag('reducedMotion', 'Reduced motion')}
		<p class="m-0 text-orb-muted">
			With reduced motion, the stars and fog hold still and jumps fade instead of streaking past. It
			matches your device's setting until you change it.
		</p>
	</div>
	<div class="flex flex-wrap items-center gap-2">
		<button class="btn-secondary" onclick={onclose}>Close</button>
		<button
			class="btn-secondary"
			disabled={isSet(DEFAULT_OPTIONS)}
			onclick={() => options.change(DEFAULT_OPTIONS)}>Reset</button
		>
		<span class="w-full text-orb-muted" role="status">
			{#if options.failed}
				Couldn't save your last change
			{:else if options.signedIn}
				Changes are saved to your account
			{:else}
				Changes are saved in this browser. Sign in to keep them on your account
			{/if}
		</span>
	</div>
</section>
