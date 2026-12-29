<script lang="ts">
	import { BAR_MURMUR } from '$lib/data/orbitalVelocity/barMusic';
	import { onMount } from 'svelte';
	import { startMurmur, type Murmur } from './barMurmur';
	import type { FlightMusic } from './flightMusic.svelte';
	import { RADIAL_ICONS } from './radialMenu';

	interface Props {
		music: FlightMusic;
		/** From 0 to 100. */
		volume: number;
		onvolume: (volume: number) => void;
		/** The same for the people in the bar. */
		crowd: number;
		oncrowd: (volume: number) => void;
		/** Opens the whole radio. */
		onradio: () => void;
	}

	let { music, volume, onvolume, crowd, oncrowd, onradio }: Props = $props();

	/** How loud 100 is for the people in the bar, whose recording is quieter than the music. */
	const LOUDEST_MURMUR = 0.7;

	const track = $derived(music.track);
	let murmur: Murmur | null = null;

	onMount(() => {
		murmur = startMurmur(BAR_MURMUR, (crowd / 100) * LOUDEST_MURMUR);
		return () => {
			murmur?.dispose();
			murmur = null;
		};
	});

	$effect(() => {
		if (music.playing) murmur?.play();
		else murmur?.pause();
	});

	$effect(() => {
		murmur?.setVolume((crowd / 100) * LOUDEST_MURMUR);
	});
</script>

{#snippet playing()}
	<span class="block text-white">{track.title}</span>
	<span class="block text-sm text-orb-muted">{music.offAir ? music.status : track.artist}</span>
{/snippet}

{#snippet level(label: string, value: number, onchange: (volume: number) => void)}
	<label class="contents">
		<span class="game-label">{label}</span>
		<input
			class="volume w-full"
			type="range"
			min="0"
			max="100"
			step="5"
			{value}
			title="{label} volume"
			oninput={(event) => onchange(event.currentTarget.valueAsNumber)}
		/>
	</label>
{/snippet}

<div class="flex items-center gap-2" role="group" aria-label="Music">
	<div class="game-text hidden text-right leading-tight sm:block">
		<span class="block text-sm text-orb-highlight">{music.station.name} {music.station.dial}</span>
		{#if track.href}
			<a
				class="block no-underline! hover:underline!"
				href={track.href}
				target="_blank"
				rel="noopener noreferrer"
				title="{track.detail}, {track.source}, {track.license?.label}"
			>
				{@render playing()}
			</a>
		{:else}
			{@render playing()}
		{/if}
	</div>
	<button
		class="game-btn-secondary game-btn-icon game-btn-small"
		aria-label="Previous track"
		title="Previous track"
		onclick={() => music.step(-1)}
	>
		<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
			<path d="M2 2h2v12H2zM14 2v12L5 8z" />
		</svg>
	</button>
	<button
		class="game-btn-secondary game-btn-icon game-btn-small"
		aria-label={music.playing ? 'Pause sound' : 'Play sound'}
		title={music.playing ? 'Pause sound' : 'Play sound'}
		onclick={() => music.toggle()}
	>
		<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
			<path d={music.playing ? 'M3 2h4v12H3zM9 2h4v12H9z' : 'M3 2v12l11-6z'} />
		</svg>
	</button>
	<button
		class="game-btn-secondary game-btn-icon game-btn-small"
		aria-label="Next track"
		title="Next track"
		onclick={() => music.step(1)}
	>
		<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
			<path d="M12 2h2v12h-2zM2 2v12l9-6z" />
		</svg>
	</button>
	<button
		class="game-btn-secondary game-btn-icon game-btn-small"
		aria-label="Radio"
		title="Radio (Shift+M)"
		onclick={onradio}
	>
		<svg class="size-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
			<path d={RADIAL_ICONS.radio} fill-rule="evenodd" />
		</svg>
	</button>
	<div class="hidden grid-cols-[auto_6rem] items-center gap-x-2 sm:grid">
		{@render level('Music', volume, onvolume)}
		{@render level('Crowd', crowd, oncrowd)}
	</div>
</div>

<style>
	.volume {
		accent-color: var(--orb-highlight);
	}
</style>
