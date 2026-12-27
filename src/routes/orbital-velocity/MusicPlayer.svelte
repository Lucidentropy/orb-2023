<script lang="ts">
	import { PLAYLISTS } from '$lib/data/orbitalVelocity/flightMusic';
	import type { FlightMusic } from './flightMusic.svelte';
	import GameWindow from './ui/GameWindow.svelte';
	import Segmented from './ui/Segmented.svelte';

	interface Props {
		music: FlightMusic;
		volume: number;
		onvolume: (level: number) => void;
		onclose: () => void;
	}

	let { music, volume, onvolume, onclose }: Props = $props();
	let bodyHeight = $state(0);
	const track = $derived(music.track);
	const time = (seconds: number) =>
		`${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

	const elapsed = $derived(time(music.elapsed));
	const length = $derived(music.duration ? time(music.duration) : track.length);
	const playLabel = $derived(music.playing ? 'Pause' : 'Play');
	const muteLabel = $derived(music.muted ? 'Unmute' : 'Mute');

	// Seven segments, clockwise from the top with the middle bar last.
	const segments = [
		'M2 1h10',
		'M13 2v10',
		'M13 14v10',
		'M2 25h10',
		'M1 14v10',
		'M1 2v10',
		'M2 13h10'
	];
	const digits = [
		'012345',
		'12',
		'01346',
		'01236',
		'1256',
		'02356',
		'023456',
		'012',
		'0123456',
		'012356'
	];

	/** Scroll just the playlist when the current row is out of view. */
	function reveal(row: HTMLButtonElement) {
		const list = row.parentElement;
		if (!list) return;
		const bottom = row.offsetTop + row.offsetHeight;
		if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
		else if (bottom > list.scrollTop + list.clientHeight)
			list.scrollTop = bottom - list.clientHeight;
	}
</script>

<GameWindow title="Flight music" size="small" flush {onclose}>
	<div
		bind:clientHeight={bodyHeight}
		class="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-4 sm:px-5"
	>
		<div
			class="game-well grid shrink-0 grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 px-3 py-2 sm:grid-cols-[auto_1fr_auto] sm:gap-x-4"
		>
			<div class="flex flex-col items-center gap-1 border-r border-border-faint pr-3 sm:pr-4">
				<span class="game-label">{music.status}</span>
				<span class="sr-only">{elapsed} elapsed</span>
				<svg
					class="w-20"
					viewBox="0 0 76 26"
					stroke="currentColor"
					stroke-width="2"
					aria-hidden="true"
				>
					{#each elapsed.padStart(5, '0').split('') as digit, index (index)}
						{#if digit === ':'}
							<path d="M38 7v3M38 16v3" />
						{:else}
							<g transform="translate({index * 18 - (index > 2 ? 10 : 0)} 0)">
								{#each segments as d, segment (segment)}
									<path {d} opacity={digits[Number(digit)].includes(String(segment)) ? 1 : 0.12} />
								{/each}
							</g>
						{/if}
					{/each}
				</svg>
			</div>
			<div class="game-text min-w-0 leading-tight wrap-anywhere" aria-live="polite">
				<div class="text-xl text-white">{track.title}</div>
				<div class="mt-1 text-orb-muted max-sm:text-sm">{track.artist} · {track.detail}</div>
			</div>
			<div class="col-span-full flex gap-x-3 text-sm sm:col-auto sm:flex-col sm:items-end">
				{#if track.license}
					<a href={track.href} target="_blank" rel="noopener noreferrer">{track.source}</a>
					<a href={track.license.href} target="_blank" rel="noopener noreferrer">
						{track.license.label}
					</a>
				{:else}
					<span class="game-label">{track.source}</span>
				{/if}
			</div>
		</div>
		<!-- Pin the controls only when there's also room for a playlist row. -->
		<div
			class="top-0 z-10 shrink-0 bg-(--game-panel) pb-3"
			class:sticky={bodyHeight >= 160}
			role="group"
			aria-label="Playback"
		>
			<div class="game-text flex items-center gap-3 tabular-nums">
				<input
					class="seek"
					type="range"
					aria-label="Seek"
					aria-valuetext="{elapsed} of {length}"
					style:--filled={music.duration ? music.elapsed / music.duration : 0}
					min="0"
					max={music.duration || 1}
					step="0.1"
					disabled={!music.duration}
					value={music.elapsed}
					oninput={(event) => music.seek(event.currentTarget.valueAsNumber)}
				/>
				<span>{length}</span>
			</div>
			<div class="flex items-center justify-between gap-3">
				<div class="flex items-center gap-1">
					<button
						class="game-btn-secondary game-btn-icon"
						aria-label="Previous track"
						title="Previous track"
						onclick={() => music.step(-1)}
					>
						<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
							<path d="M2 2h2v12H2zM14 2v12L5 8z" />
						</svg>
					</button>
					<button
						class="game-btn-primary w-24 max-sm:w-12"
						aria-label={playLabel}
						title={playLabel}
						onclick={() => music.toggle()}
					>
						<svg class="size-4 shrink-0" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
							<path d={music.playing ? 'M3 2h4v12H3zM9 2h4v12H9z' : 'M3 2v12l11-6z'} />
						</svg>
						<span class="max-sm:hidden">{playLabel}</span>
					</button>
					<button
						class="game-btn-secondary game-btn-icon"
						aria-label="Next track"
						title="Next track"
						onclick={() => music.step(1)}
					>
						<svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
							<path d="M12 2h2v12h-2zM2 2v12l9-6z" />
						</svg>
					</button>
				</div>
				<div class="flex min-w-0 flex-1 items-center gap-2 sm:max-w-60">
					<button
						class="game-btn-secondary game-btn-icon"
						aria-label={muteLabel}
						title={muteLabel}
						aria-pressed={music.muted}
						onclick={() => music.mute()}
					>
						<svg
							class="size-5"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							aria-hidden="true"
						>
							<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />
							{#if music.muted || !volume}
								<path d="m16 9 6 6m0-6-6 6" />
							{:else}
								<path d="M15 8q4 4 0 8M18 5q7 7 0 14" />
							{/if}
						</svg>
					</button>
					<input
						type="range"
						min="0"
						max="100"
						step="5"
						style:--filled={volume / 100}
						value={volume}
						aria-label="Flight music volume"
						aria-valuetext="{volume}%"
						oninput={(event) => {
							if (music.muted) music.mute();
							onvolume(event.currentTarget.valueAsNumber);
						}}
					/>
					<span class="game-text w-10 shrink-0 text-right tabular-nums max-[360px]:sr-only"
						>{volume}%</span
					>
				</div>
			</div>
		</div>
		{#if music.problem}
			<p class="game-error shrink-0 pb-3" role="alert">{music.problem}</p>
		{:else if music.inBar}
			<p class="shrink-0 pb-3 text-orb-muted">
				The bar has its own music. Flight music {music.playing
					? 'will resume when you leave.'
					: 'is paused.'}
			</p>
		{/if}
		<div
			class="flex shrink-0 flex-wrap items-center gap-2 border-t border-border-faint py-2 sm:gap-4 sm:py-3"
		>
			<label class="flex min-w-32 flex-1 items-center gap-3">
				<span class="game-label max-sm:sr-only">Playlist</span>
				<select
					class="game-field min-w-0 max-w-40"
					aria-label="Playlist"
					value={music.playlist}
					onchange={(event) => music.choosePlaylist(Number(event.currentTarget.value))}
				>
					{#each PLAYLISTS as playlist, index (playlist.name)}
						<option value={index}>{playlist.name} ({playlist.tracks.length})</option>
					{/each}
				</select>
			</label>
			<button
				class="game-btn-secondary game-btn-small"
				title="Shuffle"
				aria-label="Shuffle"
				aria-pressed={music.shuffled}
				onclick={() => music.shuffle()}
			>
				<svg
					class="size-4"
					viewBox="0 0 20 20"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					aria-hidden="true"
				>
					<path d="M1 5h2c6 0 7 10 13 10h2m-4-4 4 4-4 4M1 15h2c6 0 7-10 13-10h2m-4-4 4 4-4 4" />
				</svg>
				<span class="max-sm:hidden">Shuffle</span>
			</button>
			<select class="game-field w-auto sm:hidden" aria-label="Repeat" bind:value={music.repeat}>
				<option value="off">Repeat off</option>
				<option value="all">Repeat all</option>
				<option value="one">Repeat one</option>
			</select>
			<div class="hidden items-center gap-2 sm:flex">
				<span class="game-label">Repeat</span>
				<Segmented
					label="Repeat"
					options={[
						{ id: 'off', label: 'Off' },
						{ id: 'all', label: 'All' },
						{ id: 'one', label: 'One' }
					] as const}
					value={music.repeat}
					onpick={(mode) => (music.repeat = mode)}
				/>
			</div>
		</div>
		<div
			class="relative flex min-h-14 flex-col gap-1 overflow-y-auto sm:min-h-24"
			role="group"
			aria-label="Playlist"
		>
			{#each music.tracks as song, index (song.src)}
				{@const current = index === music.index}
				<button
					class="game-tile shrink-0"
					aria-current={current}
					{@attach current ? reveal : undefined}
					onclick={() => (current ? music.toggle() : music.select(index))}
				>
					<span class="w-5 shrink-0 text-center tabular-nums" aria-hidden="true">
						{current && music.playing && !music.inBar ? '▶' : String(index + 1).padStart(2, '0')}
					</span>
					<span class="grid min-w-0 flex-1 items-baseline gap-x-3 sm:grid-cols-[1.3fr_1fr]">
						<span class="truncate text-white">{song.title}</span>
						<span class="truncate text-sm text-orb-muted">{song.artist}</span>
					</span>
					<span class="tabular-nums">{song.length}</span>
				</button>
			{/each}
		</div>
	</div>
</GameWindow>

<style>
	input[type='range'] {
		--thumb: 0.5rem;
		flex: 1;
		min-width: 0;
		color: var(--orb-highlight);
		height: var(--game-control-small);
		appearance: none;
		background:
			linear-gradient(var(--game-on), var(--game-on)) no-repeat left center /
				calc(var(--filled) * (100% - var(--thumb)) + var(--thumb) / 2) 4px,
			linear-gradient(var(--orb-border), var(--orb-border)) no-repeat center / 100% 4px;
		cursor: pointer;
	}

	input.seek {
		--thumb: 1.25rem;
		height: var(--game-control);
	}

	input:disabled {
		opacity: 0.45;
		cursor: default;
	}

	input::-webkit-slider-thumb {
		width: var(--thumb);
		height: 0.875rem;
		appearance: none;
		background: currentColor;
	}

	input::-moz-range-thumb {
		width: var(--thumb);
		height: 0.875rem;
		border: 0;
		border-radius: 0;
		background: currentColor;
	}

	input:enabled:is(:hover, :focus-visible) {
		color: white;
	}
</style>
