<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import { browser } from '$app/environment';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { play, pause, fastForward, fastBackward } from 'svelte-awesome/icons';

	type MediaSource = {
		game: string;
		domain: string;
		token: string;
	};

	type MediaResolved = {
		game: string;
		domain: string;
		token: string;
		uris: string[];
		src: string;
	};

	const mediaResolvers: Record<string, (token: string) => { uris: string[]; src: string }> = {
		reddit: (token) => ({
			uris: [
				`https://v.redd.it/${token}/DASH_720.mp4`,
				`https://v.redd.it/${token}/CMAF_720.mp4`,
				`https://v.redd.it/${token}/DASH_480.mp4`
			],
			src: `https://v.redd.it/${token}`
		}),
		imgur: (token) => ({
			uris: [`https://i.imgur.com/${token}.mp4`],
			src: `https://imgur.com/${token}`
		})
	};

	function resolveMedia(item: MediaSource): MediaResolved | null {
		const resolver = mediaResolvers[item.domain];
		if (!resolver) return null;

		const { uris, src } = resolver(item.token);

		return {
			...item,
			uris,
			src
		};
	}

	type VideoEntry = MediaResolved;

	let { dimmed = false, onwatch }: { dimmed?: boolean; onwatch?: () => void } = $props();

	let videoEl = $state<HTMLVideoElement | null>(null);
	let playing = $state(true);
	let currentVideo = $state<VideoEntry | null>(null);
	let errorCount = $state(0);
	let videos = $state<VideoEntry[]>([]);
	let videoIndex = $state(0);
	const ERROR_TOLERANCE = 10;

	function shuffle<T>(arr: T[]): T[] {
		const result = [...arr];
		for (let i = result.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[result[i], result[j]] = [result[j], result[i]];
		}
		return result;
	}	

	async function loadVideo() {
		if (!videoEl || filteredVideos.length === 0) return;

		const entry = filteredVideos[videoIndex];
		currentVideo = null;

		for (const uri of entry.uris) {
			const controller = new AbortController();
			const timeout = setTimeout(() => controller.abort(), 6000);

			try {
				const res = await fetch(uri, { signal: controller.signal });
				if (!res.ok) throw new Error('bad response');

				const blob = await res.blob();
				clearTimeout(timeout);

				videoEl.src = URL.createObjectURL(blob);
				videoEl.play();

				currentVideo = entry;
				activeToken = entry.token;
				errorCount = 0;

				return;
			} catch {
				clearTimeout(timeout);
			}
		}

		console.error(`bad video: ${entry.token} (${entry.domain})`);

		errorCount++;
		if (errorCount < ERROR_TOLERANCE) nextVideo();
	}

	export function nextVideo() {
		videoIndex = (videoIndex + 1) % filteredVideos.length;
		loadVideo();
	}

	export function prevVideo() {
		videoIndex = (videoIndex - 1 + filteredVideos.length) % filteredVideos.length;
		loadVideo();
	}

	export function togglePlay() {
		if (!videoEl) return;
		if (playing) videoEl.pause();
		else videoEl.play();
	}
	

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'ArrowRight') nextVideo();
		else if (e.key === 'ArrowLeft') prevVideo();
		else if (e.key === ' ') { e.preventDefault(); togglePlay(); }
	}

    const onVisibilityChange = () => {
        if (!videoEl) return;
        if (document.hidden) {
            videoEl.pause();
        } else if (playing) {
            videoEl.play();
        }
    };


	let drawerOpen = $state(false);
	let selectedGame = $state<string | null>(null);
	let activeToken = $state<string | null>(null);
		
	const uniqueGames = $derived(
		[...new Set(videos.map(v => v.game))].sort((a, b) => a.localeCompare(b))
	);

	const filteredVideos = $derived(
		selectedGame ? videos.filter(v => v.game === selectedGame) : videos
	);	


	function getThumbnail(item: MediaSource): string | null {
		switch (item.domain) {
			case 'reddit':
				return `https://v.redd.it/${item.token}/DASH_96.jpg`;
			case 'imgur':
				return `https://i.imgur.com/${item.token}s.jpg`;
			default:
				return null;
		}
	}

	function handleThumbError(e: Event) {
		const el = e.currentTarget as HTMLImageElement;
		el.style.display = 'none';
		const parent = el.parentElement;
		if (!parent) return;

		const fallback = document.createElement('div');
		fallback.className = 'w-28 h-18 flex items-center justify-center text-[10px] text-white/30 bg-black/40 border border-border-faint';
		fallback.textContent = 'Thumbnail Error';

		parent.appendChild(fallback);
	}	

	onMount(async () => {
		const mod = await import('$lib/data/videoPlayerDB.js');
		const data = mod as { videoDB?: MediaSource[]; default?: MediaSource[] };
		const db: MediaSource[] = data.videoDB ?? data.default ?? [];

		const resolved = db
			.map(resolveMedia)
			.filter((v): v is MediaResolved => v !== null);

		videos = shuffle(resolved);

		if (videoEl) {
			videoEl.addEventListener('play', () => (playing = true));
			videoEl.addEventListener('pause', () => (playing = false));
			videoEl.addEventListener('ended', nextVideo);
			window.addEventListener('keydown', handleKeydown);
            document.addEventListener('visibilitychange', onVisibilityChange);
			loadVideo();
		}
	});

    onDestroy(() => {
        if (browser) {
            window.removeEventListener('keydown', handleKeydown);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        }
    });
</script>

<div class="pogotron-root">
<div class="pogotron">
	<video bind:this={videoEl} muted playsinline class="video-bg" onclick={togglePlay}>
		<track kind="captions" />
	</video>

	{#if errorCount >= ERROR_TOLERANCE}
		<p class="error-notice">
			Video errors exceeded limit.
			<button type="button" class="btn-link" onclick={() => { errorCount = 0; nextVideo(); }}>Reset</button>
		</p>
	{/if}
</div>

<div class="now-playing" class:dimmed data-home-ui>
	<div class="np-label">
		Now playing
		{#if filteredVideos.length}
			&middot; Ch {String(videoIndex + 1).padStart(2, '0')}
		{/if}
	</div>
	<button
		type="button"
		class="btn-link np-game"
		title="Browse clips by game"
		onclick={() => (drawerOpen = !drawerOpen)}
	>
		{currentVideo?.game ?? 'Tuning in…'}
	</button>
	<div class="np-row">
		<button type="button" class="btn-icon ctrl-btn" onclick={prevVideo} title="Previous clip" aria-label="Previous clip">
			<Icon data={fastBackward} />
		</button>
		<button type="button" class="btn-icon ctrl-btn" onclick={togglePlay} title={playing ? 'Pause' : 'Play'} aria-label={playing ? 'Pause' : 'Play'}>
			<Icon data={playing ? pause : play} />
		</button>
		<button type="button" class="btn-icon ctrl-btn" onclick={nextVideo} title="Next clip" aria-label="Next clip">
			<Icon data={fastForward} />
		</button>
		<button type="button" class="btn-link np-btn np-guide" onclick={() => (drawerOpen = !drawerOpen)}>
			Guide
		</button>
		{#if onwatch}
			<button type="button" class="btn-link np-btn" title="Hide everything and just watch" onclick={onwatch}>
				Watch
			</button>
		{/if}
	</div>
</div>
</div>

{#if drawerOpen}
	<div
		style="bottom: var(--pogotron-controls-bottom, 0px)"
		class="fixed inset-x-0 z-30 bg-black/90 border-t border-border-faint p-4 max-h-[60vh] overflow-y-auto transition-opacity duration-500"
		class:opacity-0={dimmed}
		class:pointer-events-none={dimmed}
		data-home-ui
	>
		
		{#if !selectedGame}
			<!-- GAME LIST -->
			<div class="flex flex-wrap gap-4 justify-center">
				{#each uniqueGames as game (game)}
					<button
						type="button"
						class="btn-link text-xs uppercase tracking-wide px-2 py-1 border"
						class:border-border-default={selectedGame === game}
						class:text-white={selectedGame !== game}
						onclick={() => (selectedGame = game)}
					>
						{game}
					</button>
				{/each}
			</div>
		{:else}
			<!-- VIDEO THUMBNAILS -->
			<div class="flex flex-wrap gap-3 justify-center">
				{#each videos.filter(v => v.game === selectedGame) as v (v.token)}
					<button
						type="button"
						class="btn-link block border"
						class:border-border-default={activeToken === v.token}
						class:border-border-faint={activeToken !== v.token}
						onclick={() => {
							videoIndex = filteredVideos.findIndex(x => x.token === v.token);
							activeToken = v.token;
							loadVideo();
						}}
					>
						<img
							src={getThumbnail(v)}
							alt=""
							class="w-28 h-18 object-cover"
							onerror={handleThumbError}
						/>
					</button>
				{/each}
			</div>

			<div class="mt-4 flex justify-center gap-4">
				<button
					type="button"
					class="btn-link text-xs text-white/60 hover:text-white"
					onclick={() => {
						videoIndex = 0;
						drawerOpen = false;
						loadVideo();
					}}
				>
					Play {selectedGame}
				</button>

				<button
					type="button"
					class="btn-link text-xs text-white/40 hover:text-white"
					onclick={() => (selectedGame = null)}
				>
					Back
				</button>
			</div>
		{/if}

		<div class="mt-4 text-center">
			<button
				type="button"
				class="btn-link text-xs text-white/40 hover:text-white"
				onclick={() => {
					selectedGame = null;
					drawerOpen = false;
				}}
			>
				Close
			</button>
		</div>
	</div>
{/if}

<style>
	.pogotron {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
		background: #000;
		display: flex;
		flex-direction: column;
		mix-blend-mode:overlay;
	}

    .video-bg {
        flex: 1;
        width: 100%;
        min-height: 0;
        object-fit: cover;
        cursor: pointer;
        display: block;
    }

	.pogotron-root {
		position: relative;
		width: 100%;
		height: 100%;
	}

	.now-playing {
		position: absolute;
		right: 1.5rem;
		bottom: calc(var(--pogotron-controls-bottom, 0px) + 1.5rem);
		z-index: 20;
		min-width: 15rem;
		padding: 0.6rem 0.75rem 0.4rem;
		background: rgba(0, 0, 0, 0.75);
		border: 1px solid var(--orb-border-faint);
		box-shadow: var(--orb-glow-panel);
		transition: opacity 0.5s ease;
	}

	.now-playing.dimmed {
		opacity: 0;
		pointer-events: none;
	}

	.np-label {
		font-family: var(--font-display);
		font-size: 11px;
		letter-spacing: 0.2em;
		text-transform: uppercase;
		color: var(--orb-highlight);
	}

	.np-game {
		display: block;
		max-width: 16rem;
		font-family: var(--font-display);
		font-size: 1.1rem;
		color: #fff;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		text-align: left;
	}

	.np-row {
		display: flex;
		align-items: center;
		margin-top: 0.2rem;
		margin-left: -0.5rem;
	}

	.np-btn {
		margin-left: 0.5rem;
		padding: 0.15rem 0.45rem;
		border: 1px solid var(--orb-border-faint);
		font-family: var(--font-display);
		font-size: 11px;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		color: var(--orb-link);
	}

	.np-row .ctrl-btn + .np-btn {
		margin-left: auto;
	}

	.np-btn:hover {
		border-color: var(--orb-border-strong);
	}

	@media (max-width: 767px) {
		.now-playing {
			left: 1rem;
			right: 1rem;
			bottom: calc(var(--pogotron-controls-bottom, 0px) + 1rem);
			min-width: 0;
			display: flex;
			align-items: center;
			gap: 0.5rem;
			padding: 0.35rem 0.5rem;
		}

		.np-label {
			display: none;
		}

		.np-game {
			flex: 1;
			min-width: 0;
			font-size: 0.95rem;
		}

		.np-row {
			display: contents;
		}

		.np-row .ctrl-btn {
			order: -1;
		}

		.np-row .np-guide {
			display: none;
		}
	}

	.ctrl-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		background: none !important;
		border: none !important;
		box-shadow: none !important;
		color: var(--orb-highlight);
		padding: 0.25rem 0.5rem;
		cursor: pointer;
	}

	.ctrl-btn::before {
		display: none;
	}

	.ctrl-btn:hover {
		color: #fff;
	}

	.ctrl-btn:active {
		transform: none;
		box-shadow: none !important;
	}

	.error-notice {
		position: absolute;
		bottom: 3rem;
		left: 50%;
		transform: translateX(-50%);
		z-index: 3;
		text-align: center;
		font-size: 0.8rem;
		color: var(--orb-danger-muted);
		background: rgba(0, 0, 0, 0.7);
		padding: 0.4rem 1rem;
		border-radius: 0.25rem;
	}
</style>