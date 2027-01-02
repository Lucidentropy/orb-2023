<script lang="ts">
	import { BAR_MURMUR } from '$lib/data/orbitalVelocity/barMusic';
	import { onMount } from 'svelte';
	import { startMurmur, type Murmur } from './barMurmur';
	import type { FlightMusic } from './flightMusic.svelte';
	import { isCalm } from './graphics';
	import Segmented from './ui/Segmented.svelte';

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

	const MODES = [
		{ id: 'radio', label: 'Radio', title: 'Every bar puts its own station on' },
		{ id: 'manual', label: 'Manual', title: 'Only what you pick plays, in bars too' },
		{ id: 'off', label: 'Off', title: 'No music, in other bars too, until you turn it on again' }
	] as const;

	const station = $derived(music.station);
	const track = $derived(music.track);
	const mode = $derived.by(() => {
		if (!music.playing) return 'off';
		return music.live ? 'radio' : 'manual';
	});
	const heard = $derived(music.status === 'Playing');
	const heading = $derived.by(() => {
		if (mode === 'off' && !music.offAir) return 'Radio off';
		if (!heard) return music.status;
		return music.live ? 'On the bar’s radio' : 'Playing your pick';
	});
	let murmur: Murmur | null = null;

	function pick(to: (typeof MODES)[number]['id']) {
		music.setLive(to === 'radio');
		if (music.playing === (to === 'off')) music.toggle();
	}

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

<div class="flex items-center gap-3" role="group" aria-label="Music">
	<div class="flex shrink-0 items-center border border-border-faint max-sm:flex-1 bg-black/50 pr-2">
		<button
			class="game-tile items-center! gap-3! border-0! bg-transparent! shrink-0 max-sm:flex-1 sm:max-md:w-auto! sm:py-0! md:w-60!"
			title="{track.title} · {track.artist}. Click to open the radio (Shift+M)"
			onclick={onradio}
		>
			<svg
				class="size-9 shrink-0 max-md:size-7"
				viewBox="0 0 24 24"
				fill="currentColor"
				aria-hidden="true"
			>
				<path fill-rule="evenodd" d={station.icon} />
			</svg>
			<span class="min-w-0 flex-1 text-left leading-tight max-md:sr-only">
				<span class="game-label flex items-center gap-2">
					{heading}
					{#if heard}
						<span class={['bars', isCalm() && 'calm']} aria-hidden="true"
							><i></i><i></i><i></i></span
						>
					{/if}
				</span>
				<span class="flex items-baseline gap-2 text-xl text-white">
					<span class="truncate">{station.name}</span>
					<span class="text-base text-orb-highlight tabular-nums">{station.dial}</span>
				</span>
				<span class="block truncate text-sm text-orb-muted">{track.title} · {track.artist}</span>
			</span>
		</button>
		<div class="modes flex shrink-0 flex-col gap-1">
			<Segmented label="What the radio plays" options={MODES} value={mode} onpick={pick} />
			<div class="flex h-(--game-control-small) items-center gap-1">
				{#if mode === 'manual'}
					<button
						class="game-btn-secondary game-btn-icon game-btn-small flex-1"
						aria-label="Previous track"
						title="Previous track"
						onclick={() => music.step(-1)}
					>
						<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
							<path d="M2 2h2v12H2zM14 2v12L5 8z" />
						</svg>
					</button>
					<button
						class="game-btn-secondary game-btn-icon game-btn-small flex-1"
						aria-label="Next track"
						title="Next track"
						onclick={() => music.step(1)}
					>
						<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
							<path d="M12 2h2v12h-2zM2 2v12l9-6z" />
						</svg>
					</button>
				{:else}
					<span class="w-full text-center text-sm text-orb-muted">
						{mode === 'radio' ? 'Live for everyone' : 'Off in every bar'}
					</span>
				{/if}
			</div>
		</div>
	</div>
	<div class="hidden grid-cols-[auto_5rem] items-center gap-x-2 lg:grid">
		{@render level('Music', volume, onvolume)}
		{@render level('Crowd', crowd, oncrowd)}
	</div>
</div>

<style>
	.volume {
		accent-color: var(--orb-highlight);
	}

	.modes :global(.game-segmented .game-btn-filter) {
		padding: 0 0.5rem;
	}

	.bars {
		display: inline-flex;
		height: 0.75em;
		align-items: flex-end;
		gap: 2px;
	}

	.bars i {
		width: 3px;
		height: 100%;
		background: var(--orb-highlight);
		transform-origin: bottom;
		animation: bar 0.9s ease-in-out infinite alternate;
	}

	.bars i:nth-child(2) {
		animation-duration: 0.6s;
	}

	.bars i:nth-child(3) {
		animation-duration: 0.75s;
	}

	.bars.calm i {
		animation: none;
	}

	@keyframes bar {
		from {
			transform: scaleY(0.25);
		}
	}
</style>
