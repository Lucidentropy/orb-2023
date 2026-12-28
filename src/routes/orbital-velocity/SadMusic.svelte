<script lang="ts">
	import { onDestroy } from 'svelte';

	interface Props {
		/** The volume of the flight music, 0 to 100, and whether that's muted. */
		volume: number;
		muted: boolean;
		/** Starts and stops, so that other music can wait for it. */
		onplaying: (playing: boolean) => void;
	}

	let { volume, muted, onplaying }: Props = $props();

	const SRC = '/audio/sad-music.mp3';
	/** How loud 100 is, the same as the flight music. */
	const LOUDEST = 0.5;
	const FADE_MS = 1000;
	const TICK_MS = 50;

	let audio = $state.raw<HTMLAudioElement | null>(null);

	function play() {
		const player = new Audio(SRC);
		audio = player;
		onplaying(true);
		player.onended = player.onerror = () => finish(player);
		player.play().catch(() => finish(player));
	}

	function finish(player: HTMLAudioElement) {
		player.onended = player.onerror = null;
		player.pause();
		player.removeAttribute('src');
		player.load();
		if (audio === player) audio = null;
		if (!audio) onplaying(false);
	}

	/** Fades it out, which goes on after the window is gone. */
	function stop() {
		const player = audio;
		if (!player) return;
		audio = null;
		const step = (player.volume * TICK_MS) / FADE_MS;
		const timer = setInterval(() => {
			if (player.volume > step && !player.paused) return void (player.volume -= step);
			clearInterval(timer);
			finish(player);
		}, TICK_MS);
	}

	$effect(() => {
		if (!audio) return;
		audio.volume = (volume / 100) * LOUDEST;
		audio.muted = muted;
	});

	onDestroy(stop);
</script>

<button
	class="game-btn-secondary"
	title="Chopin’s Prelude in E minor. Piano sounds: Salamander Grand Piano by Alexander Holm (CC BY 3.0)"
	onclick={() => (audio ? stop() : play())}
>
	{audio ? 'Stop sad music' : 'Play sad music'}
</button>
