<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { browser } from '$app/environment';
	import { isAdmin } from '$lib/admin';
	import { analyticsPath } from '$lib/analyticsPath';
	import Nav from './Nav.svelte';
	import HeaderFx from './HeaderFx.svelte';
	import { activeTheme } from '$lib/stores/themeStore';
	import { themeFilters } from '$lib/data/themes/themes';

	/** Hides the art and nav, while the fonts and page counting in the head stay. */
	let { hidden = false }: { hidden?: boolean } = $props();

	const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(page.url.hostname);

	function countGoatCounterPageview(path: string, attempt = 0) {
		if (!browser || localHost || !analyticsPath(location.pathname)) return;

		if (window.goatcounter?.count) {
			window.goatcounter.count({
				path,
				title: document.title,
				referrer: document.referrer ? new URL(document.referrer).origin : ''
			});
			return;
		}

		if (attempt < 20) {
			window.setTimeout(() => countGoatCounterPageview(path, attempt + 1), 150);
		}
	}

	/** Whether this browser visited on an earlier day, or null when storage is blocked. */
	function visitedBefore(): boolean | null {
		try {
			const today = new Date().toISOString().slice(0, 10);
			const first = localStorage.getItem('orb-first-visit');
			if (!first) localStorage.setItem('orb-first-visit', today);
			return !!first && first !== today;
		} catch {
			return null;
		}
	}

	const returning = browser ? visitedBefore() : null;

	function recordPageview(path: string, firstLoad: boolean) {
		if (localHost || isAdmin()) return;
		const body = JSON.stringify({
			path,
			title: document.title,
			referrer: firstLoad ? document.referrer : '',
			width: window.screen.width,
			language: navigator.language,
			entry: firstLoad,
			returning
		});
		navigator.sendBeacon('/api/hit', new Blob([body], { type: 'application/json' }));
	}

	afterNavigate(({ from, to }) => {
		if (!to?.url) return;

		const path = analyticsPath(to.url.pathname);
		if (!path) return;
		countGoatCounterPageview(path);
		recordPageview(path, !from);
	});
</script>

<svelte:head>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Merriweather:wght@400;700&family=Noto+Sans:wght@400;700&family=Ropa+Sans:ital@0;1&display=swap"
		rel="stylesheet"
	/>
	<link rel="icon" href="/favicon.ico" sizes="any" />
	{#if !localHost}
		<script>
			window.goatcounter = {
				no_onload: true,
				endpoint: 'https://clanorb.goatcounter.com/count'
			};
		</script>
	{/if}
	{#if !analyticsPath(page.url.pathname)}
		<meta name="referrer" content="no-referrer" />
	{:else if !localHost}
		<script async src="https://gc.zgo.at/count.js"></script>
	{/if}
</svelte:head>

<header class="relative z-20" {hidden}>
	<div
		class="header-art relative flex bg-[#02080f] h-36 w-screen items-center justify-center overflow-hidden md:h-48"
		style:filter={themeFilters[$activeTheme] ?? null}
	>
		<div class="header-bg absolute top-0" aria-hidden="true"></div>
		<div class="header-vignette absolute inset-0" aria-hidden="true"></div>
		<HeaderFx />
		<!-- <div class="absolute right-3 top-3 flex items-center gap-2 md:right-5 md:top-4 md:gap-3">
			<div class="group relative">
				<button
					type="button"
					aria-label="Discord"
					class="btn-icon flex h-9 w-9 items-center justify-center rounded border border-border-faint bg-black/40 p-0 text-orb-highlight transition-colors hover:border-border-default hover:text-white"
				>
					<svg viewBox="0 0 640 512" class="h-4 w-4 fill-current" aria-hidden="true">
						<path d="M524.5 69.8a1.5 1.5 0 0 0-.8-.7A485.1 485.1 0 0 0 404.1 32a1.8 1.8 0 0 0-1.9.9 337.5 337.5 0 0 0-14.9 30.6 447.8 447.8 0 0 0-134.4 0 309.5 309.5 0 0 0-15.1-30.6 1.9 1.9 0 0 0-1.9-.9A483.7 483.7 0 0 0 116.1 69.1a1.7 1.7 0 0 0-.8.7C39.1 183.7 18.2 294.7 28.4 404.4a2 2 0 0 0 .8 1.4A487.7 487.7 0 0 0 176 479.9a1.9 1.9 0 0 0 2.1-.7A348.2 348.2 0 0 0 208.1 430.4a1.86 1.86 0 0 0-1-2.6 321.2 321.2 0 0 1-45.9-21.9 1.9 1.9 0 0 1-.2-3.1c3.1-2.3 6.2-4.7 9.1-7.1a1.8 1.8 0 0 1 1.9-.3c96.2 43.9 200.4 43.9 295.5 0a1.8 1.8 0 0 1 1.9.2c2.9 2.4 6 4.9 9.1 7.2a1.9 1.9 0 0 1-.2 3.1 301.4 301.4 0 0 1-45.9 21.8 1.9 1.9 0 0 0-1 2.6 391.1 391.1 0 0 0 30 48.8 1.9 1.9 0 0 0 2.1.7A486 486 0 0 0 610.7 405.7a1.9 1.9 0 0 0 .8-1.4C623.7 277.6 590.9 167.5 524.5 69.8zM222.5 337.6c-28.97 0-52.8-26.6-52.8-59.2S193.1 219.1 222.5 219.1c29.67 0 53.3 26.8 52.8 59.2C275.3 311 251.9 337.6 222.5 337.6zm195.4 0c-28.97 0-52.8-26.6-52.8-59.2S388.4 219.1 417.9 219.1c29.67 0 53.3 26.8 52.8 59.2C470.7 311 447.5 337.6 417.9 337.6z" />
					</svg>
				</button>

				<div class="invisible absolute right-0 top-full z-30 mt-2 w-56 rounded border border-border-faint bg-black/90 p-3 text-left opacity-0 shadow-panel transition-all duration-200 group-hover:visible group-hover:opacity-100">
					<p class="field-label">Discord</p>
					<p class="mb-0 text-sm text-orb-highlight/50">Live activity will appear here.</p>
				</div>
			</div>
		</div> -->

		<a href="/" class="orb-link relative z-10 mt-4 rounded-full md:mx-8">
			<span class="orb-halo absolute -inset-3 rounded-full" aria-hidden="true"></span>
			<img
				src="/images/layout/neworbdemo.jpg"
				alt="Clan Orb"
				class="relative m-0 max-h-[120px] rounded-full shadow-[0_0_30px_10px_#000] md:max-h-[170px]"
			/>
			<span class="orb-glint absolute inset-0 rounded-full" aria-hidden="true"></span>
		</a>
	</div>

	<Nav />
</header>

<style>
	.header-bg {
		left: 50%;
		height: 100%;
		aspect-ratio: 1600 / 139;
		translate: -50% 0;
		background: url('/images/layout/header.png') center / 100% 100% no-repeat;
		mask: linear-gradient(to right, transparent, #000 12%, #000 88%, transparent);
		animation: bg-breathe 14s ease-in-out infinite alternate;
	}

	.header-art {
		transition: filter 0.6s ease;
	}

	.header-vignette {
		background:
			radial-gradient(ellipse 18% 70% at 50% 55%, rgb(40 140 255 / 0.18), transparent 70%),
			linear-gradient(to bottom, transparent 70%, rgb(0 0 0 / 0.55));
	}

	.orb-halo {
		background: conic-gradient(
			from 0deg,
			transparent 0deg,
			rgb(90 190 255 / 0.55) 40deg,
			transparent 90deg,
			transparent 180deg,
			rgb(90 190 255 / 0.4) 220deg,
			transparent 270deg
		);
		filter: blur(6px);
		mask: radial-gradient(circle, transparent 62%, #000 66%, #000 70%, transparent 74%);
		animation: halo-spin 12s linear infinite;
	}

	.orb-glint {
		background: linear-gradient(
			115deg,
			transparent 35%,
			rgb(255 255 255 / 0.22) 48%,
			transparent 60%
		);
		background-size: 300% 100%;
		background-position: 150% 0;
		mix-blend-mode: screen;
		pointer-events: none;
	}

	.orb-link:hover .orb-glint {
		animation: glint 0.9s ease-out;
	}

	.orb-link img {
		filter: hue-rotate(-20deg) saturate(0.85);
		transition:
			box-shadow 0.4s,
			filter 0.4s;
	}

	.orb-link:hover img {
		filter: none;
		box-shadow:
			0 0 30px 10px #000,
			0 0 40px 6px rgb(60 170 255 / 0.45);
	}

	@keyframes halo-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@keyframes glint {
		from {
			background-position: 150% 0;
		}
		to {
			background-position: -50% 0;
		}
	}

	@keyframes bg-breathe {
		from {
			filter: brightness(0.95) saturate(1);
		}
		to {
			filter: brightness(1.1) saturate(1.15);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.header-bg,
		.orb-halo {
			animation: none;
		}
	}
</style>