<script lang="ts">
	import {
		FRAME_LIMITS,
		HUD_SIZES,
		LEVELS,
		PIXEL_LIMITS,
		PLANET_DETAIL,
		PRESETS,
		SHIP_DETAIL,
		type LevelKey
	} from '$lib/data/orbitalVelocity/options';
	import type { GameOptions } from '$lib/types/orbitalVelocity';
	import GameWindow from './ui/GameWindow.svelte';
	import Segmented from './ui/Segmented.svelte';
	import Toggle from './ui/Toggle.svelte';
	import { deviceWantsCalm } from './graphics';
	import { startingOptions, type PlayerOptions } from './playerOptions.svelte';
	import TuneSlider from './ui/TuneSlider.svelte';

	interface Props {
		options: PlayerOptions;
		onrelease: () => void;
		onclose: () => void;
	}

	let { options, onrelease, onclose }: Props = $props();

	let current = $derived(options.current);

	const starting = startingOptions();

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
	key: 'pixelLimit' | 'shipDetail' | 'planetDetail' | 'frameLimit' | 'hudSize',
	label: string,
	choices: { value: number; label: string }[]
)}
	<label class="game-row">
		{label}
		<select
			class="game-field w-40"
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
	key:
		| 'pixelated'
		| 'smoothing'
		| 'shadows'
		| 'twinkle'
		| 'asteroids'
		| 'pauseUnfocused'
		| 'metrics'
		| 'ownRing'
		| 'autoLoad'
		| 'reducedMotion',
	label: string
)}
	<Toggle
		kind="switch"
		{label}
		checked={current[key] ?? deviceWantsCalm()}
		onchange={(checked) => options.change({ [key]: checked })}
	/>
{/snippet}

<GameWindow title="Options" {onclose}>
	<h3 class="game-heading">Graphics</h3>
	<div class="game-row">
		Quality
		<Segmented
			label="Graphics quality"
			options={PRESETS.map(({ name }) => ({ id: name, label: name }))}
			value={PRESETS.find(({ quality }) => isSet(quality))?.name ?? null}
			onpick={(name) => options.change(PRESETS.find((preset) => preset.name === name)!.quality)}
		/>
	</div>
	{@render flag('pixelated', 'Half resolution with big pixels, which runs faster')}
	{#if !current.pixelated}
		{@render level('resolution')}
		{@render choice('pixelLimit', 'Most pixels drawn', PIXEL_LIMITS)}
	{/if}
	{@render flag('smoothing', 'Smooth edges')}
	{@render choice('shipDetail', 'Ship detail', SHIP_DETAIL)}
	{@render choice('planetDetail', 'Planet detail', PLANET_DETAIL)}
	{@render flag('shadows', 'Shadows of ships on each other')}
	{@render choice('frameLimit', 'Frame rate limit', FRAME_LIMITS)}
	{@render flag('pauseUnfocused', "Stop drawing when the window isn't in focus")}
	{#if current.pauseUnfocused}
		<p class="m-0 text-orb-muted">
			The game holds still until you're back, the same as in a tab you can't see.
		</p>
	{/if}
	<h3 class="game-heading mt-2">Space</h3>
	{@render level('stars')}
	{@render level('nebula')}
	{@render level('fog')}
	{@render level('sparks')}
	{@render flag('twinkle', 'Twinkling stars')}
	{@render flag('asteroids', 'Asteroids')}
	<h3 class="game-heading mt-2">Sound</h3>
	{@render level('music')}
	{@render level('crowd')}
	<h3 class="game-heading mt-2">Display</h3>
	{@render choice('hudSize', 'Radar and instruments', HUD_SIZES)}
	{@render flag('ownRing', 'Ring around your own ship')}
	{@render flag('metrics', 'Performance numbers')}
	{@render flag('autoLoad', 'Load the game when the page opens')}
	{@render flag('reducedMotion', 'Reduced motion')}
	<p class="m-0 text-orb-muted">
		With reduced motion, the stars and fog hold still and jumps fade instead of streaking past. It
		matches your device's setting until you change it.
	</p>
	{#snippet status()}
		{#if options.failed}
			Couldn't save your last change
		{:else if options.signedIn}
			Changes are saved to your account
		{:else}
			Changes are saved in this browser. Sign in to keep them on your account
		{/if}
	{/snippet}
	{#snippet actions()}
		<button
			class="game-btn-secondary"
			disabled={isSet(starting)}
			onclick={() => options.change(starting)}>Reset</button
		>
	{/snippet}
</GameWindow>
