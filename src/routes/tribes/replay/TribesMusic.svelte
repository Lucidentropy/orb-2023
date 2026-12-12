<script lang="ts" module>
	// When a playing player last closed, so the next map's player can pick up the music.
	let carryOn = -Infinity;
</script>

<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import Icon from 'svelte-awesome';
	import { faChevronLeft, faChevronRight, faMusic } from '@fortawesome/free-solid-svg-icons';

	const TRACKS = Array.from(
		{ length: 10 },
		(_, i) => `/audio/StarsiegeTribesSoundtrack/Starsiege${i ? i + 1 : ''}.mp3`
	);

	// The replay's sound setting, from 0 (off) to 1 (loud).
	// first: the soundtrack track (from 0) to start on, from the map's CD track.
	let { volume = 1, first = 0 }: { volume?: number; first?: number } = $props();

	let playing = $state(false);
	// svelte-ignore state_referenced_locally
	let track = $state(first);
	let audio: HTMLAudioElement | null = null;

	function play() {
		audio ??= new Audio();
		audio.volume = 0.35 * volume;
		audio.onended = () => step(1);
		audio.src = TRACKS[track];
		void audio.play().catch(() => (playing = false));
	}

	$effect(() => {
		const level = 0.35 * volume;
		if (audio) audio.volume = level;
	});

	/** Starts the music unless it is already playing. */
	export function start() {
		if (playing) return;
		playing = true;
		play();
	}

	function toggle() {
		playing = !playing;
		if (playing) play();
		else audio?.pause();
	}

	function step(by: number) {
		track = (track + by + TRACKS.length) % TRACKS.length;
		if (playing) play();
	}

	onMount(() => {
		if (performance.now() - carryOn < 2000) start();
		carryOn = -Infinity;
	});

	onDestroy(() => {
		carryOn = playing ? performance.now() : -Infinity;
		audio?.pause();
		audio = null;
	});
</script>

<div class="music">
	{#if playing}
		<button class="btn-ghost music-btn" aria-label="Previous track" onclick={() => step(-1)}
			><Icon data={faChevronLeft} scale={0.7} /></button
		>
		<span class="track" aria-label={`Track ${track + 1} of ${TRACKS.length}`}>{track + 1}</span>
		<button class="btn-ghost music-btn" aria-label="Next track" onclick={() => step(1)}
			><Icon data={faChevronRight} scale={0.7} /></button
		>
	{/if}
	<button
		class="btn-ghost music-btn"
		class:on={playing}
		aria-pressed={playing}
		aria-label={playing ? 'Stop music' : 'Play music'}
		title={playing ? 'Stop music' : 'Play music'}
		onclick={toggle}><Icon data={faMusic} scale={0.85} /></button
	>
</div>

<style>
	.music {
		position: absolute;
		top: 0.4rem;
		right: 0.5rem;
		z-index: 5;
		display: flex;
		align-items: center;
		gap: 0.1rem;
	}

	.music-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0.3rem;
		background: transparent;
		border: 0;
		color: rgb(255 255 255 / 45%);
		transition: color 150ms ease;
	}

	.music-btn:hover,
	.music-btn:focus-visible {
		color: #fff;
	}

	.music-btn.on {
		color: rgb(53 255 36 / 80%);
	}

	.track {
		min-width: 1rem;
		color: rgb(255 255 255 / 60%);
		font-size: 0.75rem;
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
</style>
