<script lang="ts" module>
	/** Where the music was when the pilot last left a bar, so the next one carries on from there. */
	let left: { track: number; time: number } | null = null;
</script>

<script lang="ts">
	import { BAR_MURMUR, BAR_MUSIC } from '$lib/data/orbitalVelocity/barMusic';
	import { onMount } from 'svelte';
	import { startMurmur, type Murmur } from './barMurmur';

	interface Props {
		/** From 0 to 100. */
		volume: number;
		onvolume: (volume: number) => void;
		/** The same for the people in the bar. */
		crowd: number;
		oncrowd: (volume: number) => void;
	}

	let { volume, onvolume, crowd, oncrowd }: Props = $props();

	const { tracks, album, artist, license, href } = BAR_MUSIC;
	/** How loud 100 is. It's there to be talked over. */
	const LOUDEST = 0.5;
	/** The same for the people in the bar, whose recording is quieter than the music. */
	const LOUDEST_MURMUR = 0.7;

	let track = $state(left?.track ?? Math.floor(Math.random() * tracks.length));
	let playing = $state(false);
	/** Tracks in a row that wouldn't load. With all of them gone there's no player. */
	let missing = $state(0);
	let audio: HTMLAudioElement | null = null;
	let murmur: Murmur | null = null;

	function play(time = 0) {
		if (!audio) return;
		audio.src = tracks[track].src;
		audio.currentTime = time;
		resume();
	}

	function resume() {
		playing = true;
		murmur?.play();
		audio?.play().catch((error: DOMException) => {
			if (error.name !== 'NotAllowedError') return;
			playing = false;
			murmur?.pause();
		});
	}

	function toggle() {
		if (!playing) return resume();
		playing = false;
		audio?.pause();
		murmur?.pause();
	}

	function step(by: number) {
		track = (track + by + tracks.length) % tracks.length;
		play();
	}

	onMount(() => {
		const player = new Audio();
		audio = player;
		murmur = startMurmur(BAR_MURMUR, (crowd / 100) * LOUDEST_MURMUR);
		player.volume = (volume / 100) * LOUDEST;
		player.onended = () => step(1);
		player.onplaying = () => (missing = 0);
		player.onerror = () => {
			missing++;
			if (missing < tracks.length) step(1);
			else {
				playing = false;
				murmur?.pause();
			}
		};
		play(left?.time);
		return () => {
			left = { track, time: player.currentTime };
			player.onended = player.onerror = player.onplaying = null;
			player.pause();
			player.removeAttribute('src');
			player.load();
			audio = null;
			murmur?.dispose();
			murmur = null;
		};
	});

	$effect(() => {
		if (audio) audio.volume = (volume / 100) * LOUDEST;
	});

	$effect(() => {
		murmur?.setVolume((crowd / 100) * LOUDEST_MURMUR);
	});
</script>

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

{#if missing < tracks.length}
	<div class="flex items-center gap-2" role="group" aria-label="Music">
		<a
			class="game-text hidden text-right leading-tight sm:block"
			{href}
			target="_blank"
			rel="noopener"
			title="{album} by {artist}, {license}"
		>
			<span class="block text-white">{tracks[track].title}</span>
			<span class="block text-sm text-orb-muted">{artist}</span>
		</a>
		<button
			class="game-btn-secondary game-btn-icon game-btn-small"
			aria-label="Previous track"
			title="Previous track"
			onclick={() => step(-1)}
		>
			<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
				<path d="M2 2h2v12H2zM14 2v12L5 8z" />
			</svg>
		</button>
		<button
			class="game-btn-secondary game-btn-icon game-btn-small"
			aria-label={playing ? 'Pause sound' : 'Play sound'}
			title={playing ? 'Pause sound' : 'Play sound'}
			onclick={toggle}
		>
			<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
				<path d={playing ? 'M3 2h4v12H3zM9 2h4v12H9z' : 'M3 2v12l11-6z'} />
			</svg>
		</button>
		<button
			class="game-btn-secondary game-btn-icon game-btn-small"
			aria-label="Next track"
			title="Next track"
			onclick={() => step(1)}
		>
			<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
				<path d="M12 2h2v12h-2zM2 2v12l9-6z" />
			</svg>
		</button>
		<div class="hidden grid-cols-[auto_6rem] items-center gap-x-2 sm:grid">
			{@render level('Music', volume, onvolume)}
			{@render level('Crowd', crowd, oncrowd)}
		</div>
	</div>
{/if}

<style>
	.volume {
		accent-color: var(--orb-highlight);
	}
</style>
