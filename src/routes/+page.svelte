<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { onMount } from 'svelte';
	import { openDiscordModal } from '$lib/stores/discord.svelte';
	import Pogotron from '$lib/components/Pogotron.svelte';
	import SteamIcon from '$lib/components/SteamIcon.svelte';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { gift } from 'svelte-awesome/icons';
	import { featuredGames, otherGames } from '$lib/data/home/games';
	import { activeTheme } from '$lib/stores/themeStore';

	const IDLE_MS = 20000;
	// After Full screen is clicked, mouse movement is ignored this long so it isn't undone straight away.
	const WATCH_GRACE_MS = 3000;
	const WATCH_WAKE_DISTANCE = 80;
	const VIDEO_KEYS = new Set([' ', 'ArrowLeft', 'ArrowRight']);

	const cta =
		'intro-cta inline-flex items-center gap-2 border border-border-default bg-black/40 px-4 py-2 font-display text-xs sm:text-sm uppercase tracking-widest text-orb-highlight transition hover:border-border-strong hover:text-white hover:no-underline hover:shadow-glow-highlight';

	const ABOUT =
		'A multi-game community built around good times and good people. Sense of humor required.';

	let idle = $state(false);
	// The footer's usual height, so the overlay starts in place before it can be measured.
	let footerHeight = $state(50);

	let watching = false;
	let travelled = 0;
	let watchStarted = 0;
	let swallowClick = false;
	let idleTimer: ReturnType<typeof setTimeout> | undefined;
	let canHover = false;

	/** True while the visitor is pointing at or tabbed into the overlay, so it stays up. */
	function hasAttention() {
		return !!document.querySelector('[data-home-ui]:hover, [data-home-ui]:focus-within');
	}

	function scheduleIdle() {
		clearTimeout(idleTimer);
		if (!canHover) return;
		idleTimer = setTimeout(() => {
			if (hasAttention()) scheduleIdle();
			else idle = true;
		}, IDLE_MS);
	}

	function wake() {
		idle = false;
		watching = false;
		scheduleIdle();
	}

	function watch() {
		clearTimeout(idleTimer);
		(document.activeElement as HTMLElement | null)?.blur();
		idle = true;
		watching = true;
		travelled = 0;
		watchStarted = performance.now();
	}

	function onPointerMove(e: PointerEvent) {
		if (e.pointerType !== 'mouse') return;
		if (!idle) return scheduleIdle();
		// The Watch click leaves the cursor resting near the button, so small drifts shouldn't undo it.
		if (watching) {
			if (performance.now() - watchStarted < WATCH_GRACE_MS) return;
			travelled += Math.abs(e.movementX) + Math.abs(e.movementY);
			if (travelled < WATCH_WAKE_DISTANCE) return;
		}
		wake();
	}

	function onPointerDown(e: PointerEvent) {
		if (!idle) return scheduleIdle();
		if (e.pointerType !== 'mouse') swallowClick = true;
		wake();
	}

	function onClickCapture(e: MouseEvent) {
		if (!swallowClick) return;
		swallowClick = false;
		e.stopPropagation();
		e.preventDefault();
	}

	function onKeyDown(e: KeyboardEvent) {
		if (idle && VIDEO_KEYS.has(e.key)) return;
		wake();
	}

	onMount(() => {
		canHover = matchMedia('(hover: hover)').matches;
		document.body.classList.add('home-page');
		window.addEventListener('click', onClickCapture, true);

		const footer = document.querySelector('footer');
		const observer = new ResizeObserver(() => (footerHeight = footer?.offsetHeight ?? 0));
		if (footer) observer.observe(footer);

		scheduleIdle();

		return () => {
			clearTimeout(idleTimer);
			observer.disconnect();
			window.removeEventListener('click', onClickCapture, true);
			document.body.classList.remove('home-page', 'home-idle');
		};
	});

	$effect(() => {
		document.body.classList.toggle('home-idle', idle);
	});
</script>

<PageMeta />

<svelte:window onpointermove={onPointerMove} onpointerdown={onPointerDown} onkeydown={onKeyDown} />

<div
	class="fixed inset-0"
	style="--pogotron-controls-bottom: {footerHeight}px"
	data-theme={$activeTheme || undefined}
>
	<Pogotron dimmed={idle} onwatch={watch} />

	<div
		class="pointer-events-none absolute inset-0 z-10 transition-opacity duration-700"
		class:opacity-0={idle}
	>
		<div class="crt-overlay absolute inset-0"></div>
		<div
			class="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(0,0,0,0.85)_0%,transparent_30%,transparent_50%,rgba(0,0,0,0.9)_100%)]"
		></div>
		<div
			class="absolute inset-0 bg-[radial-gradient(ellipse_at_0%_100%,rgba(0,0,0,0.7)_0%,transparent_60%)]"
		></div>
	</div>

	<div
		class="pointer-events-none absolute inset-x-0 bottom-(--pogotron-controls-bottom) z-20 px-4 pb-20 transition-opacity duration-500 sm:px-6 md:pb-6"
		class:opacity-0={idle}
	>
		<div
			class="intro flex w-full max-w-2xl flex-col gap-3"
			class:pointer-events-auto={!idle}
			data-home-ui
		>
			<div
				class="intro-panel border-l-[3px] border-orb-highlight bg-black/75 px-6 py-5 shadow-panel"
			>
				<p class="m-0 font-display text-xs uppercase tracking-[0.25em] text-orb-highlight">
					Online since 2000
				</p>
				<h1 class="intro-title text-shadow-strong m-0 mt-1 text-5xl leading-none sm:text-6xl">
					Clan Orb
				</h1>
				<p class="intro-blurb mt-3 mb-0 text-sm text-orb-link/90 sm:text-base">{ABOUT}</p>

				<div class="mt-5 flex flex-wrap gap-2">
					<button type="button" class="btn-link {cta}" onclick={openDiscordModal}>
						<img src="/images/discord.svg" alt="" class="size-4" />
						Join our Discord
					</button>
					<a class={cta} href="/gallery">
						<SteamIcon class="size-4" />
						Member screenshots
					</a>
					<a class={cta} href="/freegames">
						<Icon data={gift} />
						Free games
					</a>
				</div>
			</div>

			<nav aria-label="Games">
				<ul class="m-0 grid list-none grid-cols-3 gap-2 p-0">
					{#each featuredGames as game (game.url)}
						<li>
							<a
								href={game.url}
								class="intro-tile group relative flex h-24 flex-col justify-end overflow-hidden border border-border-faint bg-black p-2 text-white hover:border-border-strong hover:text-white hover:no-underline sm:h-28 sm:p-3"
							>
								<img
									src={game.image}
									alt=""
									class="absolute inset-0 h-full w-full object-cover opacity-60 transition duration-300 group-hover:scale-105 group-hover:opacity-85"
								/>
								<span
									class="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"
								></span>
								<span
									class="intro-tile-name text-shadow-strong relative font-display text-sm leading-tight sm:text-lg"
								>
									{game.name}
								</span>
								<span class="intro-tile-blurb relative hidden text-[11px] text-orb-link/80 sm:block"
									>{game.blurb}</span
								>
							</a>
						</li>
					{/each}
				</ul>

				<ul
					class="m-0 mt-2 flex list-none flex-wrap items-center gap-x-4 gap-y-1 p-0 font-display text-sm uppercase tracking-widest"
				>
					{#each otherGames as game (game.url)}
						<li><a href={game.url} class="text-orb-link hover:text-white">{game.name}</a></li>
					{/each}
				</ul>
			</nav>
		</div>
	</div>
</div>

<style>
	.crt-overlay {
		background-image:
			repeating-linear-gradient(
				to bottom,
				rgba(0, 0, 0, 0.95) 0px,
				rgba(0, 0, 0, 0.95) 1px,
				transparent 2px,
				transparent 3px
			),
			radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.05), transparent 70%);
		mix-blend-mode: overlay;
		opacity: 0.35;
		animation: crt-flicker 2.5s infinite;
	}

	@keyframes crt-flicker {
		0% {
			opacity: 0.32;
		}
		50% {
			opacity: 0.38;
		}
		100% {
			opacity: 0.33;
		}
	}

	.text-shadow-strong {
		text-shadow:
			1px 1px 1px rgba(0, 0, 0, 1),
			0 2px 6px rgba(0, 0, 0, 0.9),
			0 0 12px rgba(0, 0, 0, 0.6);
	}

	/* --fluid is 14.4px at 1440x900 and shrinks with whichever of width or height is tighter. */
	@media (min-width: 768px) {
		.intro {
			--fluid: min(1vw, 1.6vh);
			max-width: clamp(22rem, calc(var(--fluid) * 46), 42rem);
		}

		.intro-panel {
			padding: clamp(0.6rem, calc(var(--fluid) * 1.4), 1.25rem)
				clamp(0.9rem, calc(var(--fluid) * 1.65), 1.5rem);
		}

		.intro-title {
			font-size: clamp(2rem, calc(var(--fluid) * 4.2), 3.75rem);
		}

		.intro-blurb {
			font-size: clamp(0.8rem, calc(var(--fluid) * 1.1), 1rem);
		}

		.intro :global(.intro-cta) {
			font-size: clamp(0.7rem, calc(var(--fluid) * 0.97), 0.875rem);
		}

		.intro-tile {
			height: clamp(4rem, calc(var(--fluid) * 7.8), 7rem);
		}

		.intro-tile-name {
			font-size: clamp(0.875rem, calc(var(--fluid) * 1.25), 1.125rem);
		}
	}

	@media (min-width: 768px) and (max-height: 760px) {
		.intro-tile-blurb {
			display: none;
		}
	}

	:global(body.home-page .app) {
		height: 100dvh;
		overflow: hidden;
		display: flex;
		flex-direction: column;
	}

	:global(body.home-page footer) {
		position: relative;
		z-index: 20;
		margin-top: 0;
	}

	:global(body.home-page header),
	:global(body.home-page footer) {
		transition: opacity 0.6s ease;
	}

	:global(body.home-page.home-idle header),
	:global(body.home-page.home-idle footer) {
		opacity: 0;
		pointer-events: none;
	}

	:global(body.home-page.home-idle),
	:global(body.home-page.home-idle *) {
		cursor: none;
	}
</style>
