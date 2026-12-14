<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import { browser, dev } from '$app/environment';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { play, pause, fastForward, fastBackward } from 'svelte-awesome/icons';
	import { steamHeaderUrl } from '$lib/data/pogotron/steamApps';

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
		let missing = 0;
		let lastStatus = 0;

		for (const uri of entry.uris) {
			const controller = new AbortController();
			const timeout = setTimeout(() => controller.abort(), 6000);

			try {
				const res = await fetch(uri, { signal: controller.signal });
				if (res.status === 403 || res.status === 404) {
					missing++;
					lastStatus = res.status;
				}
				if (!res.ok) throw new Error('bad response');

				const blob = await res.blob();
				clearTimeout(timeout);

				if (videoEl.src.startsWith('blob:')) URL.revokeObjectURL(videoEl.src);
				videoEl.src = URL.createObjectURL(blob);
				videoEl.play();

				currentVideo = entry;
				errorCount = 0;

				return;
			} catch {
				clearTimeout(timeout);
			}
		}

		if (dev) console.warn(`bad video: ${entry.token} (${entry.domain})`);
		if (missing === entry.uris.length) reportMissing(entry, lastStatus);

		errorCount++;
		if (errorCount < ERROR_TOLERANCE) nextVideo();
	}

	const reported = new Set<string>();

	/** Tells the server every source for a clip is gone, once per clip per visit. */
	function reportMissing(entry: VideoEntry, status: number) {
		if (reported.has(entry.token)) return;
		reported.add(entry.token);
		fetch('/api/pogotron', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ domain: entry.domain, token: entry.token, status })
		}).catch(() => {});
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


	let menuOpen = $state(false);
	let nowPlayingEl = $state<HTMLDivElement | null>(null);
	let selectedGame = $state<string | null>(null);

	const gameCounts = $derived(
		[...videos.reduce((m, v) => m.set(v.game, (m.get(v.game) ?? 0) + 1), new Map<string, number>())]
			.sort(([a], [b]) => a.localeCompare(b))
	);

	const filteredVideos = $derived(selectedGame ? videos.filter((v) => v.game === selectedGame) : videos);

	function chooseGame(game: string | null) {
		menuOpen = false;
		if (game === selectedGame) return;
		selectedGame = game;

		const keepIndex = filteredVideos.findIndex((v) => v.token === currentVideo?.token);
		if (keepIndex >= 0) {
			videoIndex = keepIndex;
		} else {
			videoIndex = 0;
			errorCount = 0;
			loadVideo();
		}
	}

	onMount(async () => {
		const db: MediaSource[] = await fetch('/api/pogotron')
			.then((res) => (res.ok ? res.json() : []))
			.catch(() => []);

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

<svelte:window
	onpointerdown={(e) => {
		if (menuOpen && !nowPlayingEl?.contains(e.target as Node)) menuOpen = false;
	}}
/>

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

<div class="now-playing" class:dimmed data-home-ui bind:this={nowPlayingEl}>
	<div class="np-label">
		Now playing
		{#if filteredVideos.length}
			&middot; Ch {String(videoIndex + 1).padStart(2, '0')}
		{/if}
	</div>
	{#if menuOpen}
		<div class="game-menu" role="menu">
			<button
				type="button"
				role="menuitem"
				class="btn-link game-item"
				class:active={!selectedGame}
				onclick={() => chooseGame(null)}
			>
				<span>All games</span>
				<span class="text-orb-subtle">{videos.length}</span>
			</button>
			{#each gameCounts as [game, count] (game)}
				{@const art = steamHeaderUrl(game)}
				<button
					type="button"
					role="menuitem"
					class="btn-link game-item"
					class:active={selectedGame === game}
					style:--art={art ? `url(${art})` : undefined}
					onclick={() => chooseGame(game)}
				>
					<span>{game}</span>
					<span class="text-orb-subtle">{count}</span>
				</button>
			{/each}
		</div>
	{/if}
	<button
		type="button"
		class="btn-link np-game"
		title="Choose a game"
		aria-haspopup="menu"
		aria-expanded={menuOpen}
		onclick={() => (menuOpen = !menuOpen)}
	>
		{currentVideo?.game ?? 'Tuning in…'}<span class="np-caret">&#9652;</span>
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
		{#if onwatch}
			<button type="button" class="btn-link np-btn" title="Hide everything and just watch" onclick={onwatch}>
				Full Screen
			</button>
		{/if}
	</div>
</div>
</div>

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

	.game-menu {
		position: absolute;
		right: -1px;
		bottom: calc(100% + 0.4rem);
		width: 16rem;
		max-height: min(22rem, 60vh);
		overflow-y: auto;
		padding: 0.25rem;
		background: rgba(0, 0, 0, 0.9);
		border: 1px solid var(--orb-border-faint);
		box-shadow: var(--orb-glow-panel);
	}

	.game-item {
		position: relative;
		isolation: isolate;
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		width: 100%;
		padding: 0.35rem 0.5rem;
		font-size: 0.8rem;
		text-align: left;
		color: var(--orb-highlight);
		border: 1px solid transparent;
	}

	.game-item::after {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background:
			linear-gradient(to right, rgba(0, 0, 0, 0.9) 35%, rgba(0, 0, 0, 0.4)),
			var(--art, none) right center / 60% auto no-repeat;
		opacity: 0.6;
		transition: opacity 0.2s ease;
	}

	.game-item:hover,
	.game-item.active {
		color: #fff;
	}

	.game-item:hover::after {
		opacity: 1;
	}

	.game-item.active {
		border-color: var(--orb-border-strong);
	}

	.np-caret {
		font-size: 0.7em;
		color: var(--orb-muted);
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