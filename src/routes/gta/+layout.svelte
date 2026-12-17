<script lang="ts">
	// routes/gta/+layout.svelte
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { page } from '$app/state';
	import Container from '$lib/ThemeHandler.svelte';
	import Rockstarlogo from './Rockstarlogo.svelte';
	import Icon from 'svelte-awesome/components/Icon.svelte';
	import { faCamera } from '@fortawesome/free-solid-svg-icons';

	type NavCard = {
		href: string;
		label: string;
		available: boolean;
		allGames?: boolean;
	};

	const images = [
		'/images/gta/EntryScreen-GTAO-TextureFiles-BeachBum.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-Bikers.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-Casino.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-ChopChamberlainHills.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-DeniseChamberlainHills.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-FranklinChamberlainHills.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-FranklinVespucci.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-FranklinVinewoodHills.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-Heists.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-HighLife.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-Hipster.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-Lazlow.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-MichaelCityscape.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-MichaelDarnellBros.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-MichaelVengelico.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-Starlet.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-Steve.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-Tonya.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-TrevorONeils.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-TrevorPort.webp',
		'/images/gta/EntryScreen-GTAO-TextureFiles-TrevorYellowJackInn.webp',
		'/images/gta/GTAVI-JasonLucia.jpg',
		'/images/gta/GTAVI-Lucia.jpg',
		'/images/gta/GTAVI-ViceCity.jpg',
		'/images/gta/GTAVI-Rooftop.jpg',
		'/images/gta/GTAVI-LockAndLoad.jpg',
		'/images/gta/GTA3-Hero.jpg',
		'/images/gta/GTAVC-Hero.jpg',
		'/images/gta/GTASA-Hero.jpg',
		'/images/gta/GTA3DE-Hero.jpg',
		'/images/gta/GTAVCDE-Hero.jpg',
		'/images/gta/GTASADE-Hero.jpg'
	];

	const GTA_V_ICON =
		'https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/271590/1e72f87eb927fa1485e68aefaff23c7fd7178251.jpg';

	const navCards: NavCard[] = [
		{ href: '/gta',          label: 'Crew',              available: true },
		{ href: '/gta/weeklyupdates', label: 'Weekly Updates', available: true },
		{ href: '/gta/screenshots', label: 'Screenshots',     available: true, allGames: true },
		{ href: '/gta/vehicles', label: 'Vehicle Collection', available: true },
		{ href: '/gta/guides',   label: 'Reference Guides',   available: true },
	];

	let currentIndex = $state(0);
	let tx = $state('0%');
	let ty = $state('0%');
	let { children } = $props();

	function nextSlide() {
		let next: number;
		do {
			next = Math.floor(Math.random() * images.length);
		} while (next === currentIndex);
		currentIndex = next;
		const angle = Math.random() * 2 * Math.PI;
		tx = `${Math.cos(angle)}%`;
		ty = `${Math.sin(angle)}%`;
	}

	onMount(() => {
		nextSlide();
		const id = setInterval(nextSlide, 15000);
		return () => clearInterval(id);
	});
</script>

<svelte:head>
	<link rel="preload" href="/fonts/gta/anton-400.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href="/fonts/gta/barlow-condensed-500.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href="/fonts/gta/barlow-condensed-600.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
	<link rel="preload" href="/fonts/gta/barlow-condensed-700.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

<Container className="gta6">
	<div class="gta-hero relative w-full overflow-hidden rounded-t h-[300px] md:h-[440px]">
		{#key currentIndex}
			<div
				class="slide absolute inset-0 bg-cover"
				style="--tx: {tx}; --ty: {ty}; background-image: url('{images[currentIndex]}'); background-position: center 20%;"
				in:fade={{ duration: 1000 }}
				out:fade={{ delay: 800, duration: 1000 }}
			></div>
		{/key}

		<div class="gta-hero-shade absolute inset-0 z-10"></div>

		<div class="absolute inset-0 z-20 flex flex-col items-center justify-end text-center gap-2 px-4 pb-8 md:pb-12">
			<Rockstarlogo class="w-12 h-12 md:w-14 md:h-14 drop-shadow-[0_0_12px_rgba(255,255,255,0.2)]" />
			<p class="font-mono text-xs uppercase tracking-[0.3em] text-white/70 mb-0">Grand Theft Auto · Clan Orb</p>
			<p class="gta-title text-6xl md:text-8xl leading-[0.9] mb-0">GTA Online</p>
			<p class="font-mono text-xs uppercase tracking-[0.2em] text-orb-highlight mb-0">Crew, weekly updates, vehicles and guides</p>
		</div>
	</div>

	<nav class="gta-tabs mb-8" aria-label="GTA sections">
		{#each navCards as card (card.href)}
			{#if card.available}
				<a href={card.href} class="gta-tab inline-flex items-center gap-2" aria-current={page.url.pathname === card.href ? 'page' : undefined}>
					{#if card.allGames}
						<Icon data={faCamera} class="gta-tab-icon" />
					{:else}
						<img class="gta-v-mark" src={GTA_V_ICON} alt="" width="32" height="32" />
					{/if}

					{card.label}
				</a>
			{:else}
				<span class="gta-tab gta-tab--soon" aria-disabled="true">{card.label} <span class="font-mono text-xs text-orb-subtle">soon</span></span>
			{/if}
		{/each}
	</nav>

	<div class="flex flex-col" data-page-slot="/gta">
		{@render children()}
	</div>
</Container>

<style>
	@font-face {
		font-family: 'Anton';
		font-style: normal;
		font-weight: 400;
		font-display: optional;
		src: url('/fonts/gta/anton-400.woff2') format('woff2');
	}
	@font-face {
		font-family: 'Barlow Condensed';
		font-style: normal;
		font-weight: 500;
		font-display: optional;
		src: url('/fonts/gta/barlow-condensed-500.woff2') format('woff2');
	}
	@font-face {
		font-family: 'Barlow Condensed';
		font-style: normal;
		font-weight: 600;
		font-display: optional;
		src: url('/fonts/gta/barlow-condensed-600.woff2') format('woff2');
	}
	@font-face {
		font-family: 'Barlow Condensed';
		font-style: normal;
		font-weight: 700;
		font-display: optional;
		src: url('/fonts/gta/barlow-condensed-700.woff2') format('woff2');
	}

	:global(.gta6) {
		--orb-highlight: #ffb3d1;
		--orb-accent: #c2306f;
		--orb-link: #ffc48a;
		--orb-warning: #ff9a3c;
		--orb-bg-deep: #160a2a;
		--orb-bg-mid: #2a1048;
		--orb-border: rgba(255, 90, 160, 0.4);
		--orb-border-strong: rgba(255, 90, 160, 0.8);
		--orb-border-faint: rgba(255, 90, 160, 0.16);
		--orb-gradient-panel: linear-gradient(170deg, #1d0b33 0%, #12081f 55%, #0a0614 100%);
		--orb-glow-highlight: 0 0 16px rgba(255, 90, 160, 0.35);
		--orb-glow-panel: 0 0 40px rgba(255, 90, 160, 0.18);
		--font-display: 'Barlow Condensed', 'Ropa Sans', sans-serif;
		--gta-pink: #ff4f9a;
		--gta-orange: #ff8a3d;
		--gta-violet: #7b3fe4;
		--gta-sunset: linear-gradient(90deg, var(--gta-violet), var(--gta-pink), var(--gta-orange));
	}
	:global(.gta6 h1, .gta6 h2, .gta6 h3) {
		font-family: var(--font-display);
		text-transform: uppercase;
		letter-spacing: 0.03em;
	}
	.gta-hero {
		margin: -0.75rem -0.75rem 0;
		width: calc(100% + 1.5rem);
	}
	@media (min-width: 640px) {
		.gta-hero { margin: -1.5rem -1.5rem 0; width: calc(100% + 3rem); }
	}
	@media (min-width: 768px) {
		.gta-hero { margin: -40px -40px 0; width: calc(100% + 80px); }
	}
	.gta-hero-shade {
		background:
			linear-gradient(to top, rgba(18, 8, 31, 0.98) 0%, rgba(40, 10, 60, 0.55) 45%, rgba(0, 0, 0, 0.05) 100%),
			linear-gradient(100deg, rgba(123, 63, 228, 0.35) 0%, rgba(255, 79, 154, 0.15) 50%, rgba(255, 138, 61, 0.25) 100%);
	}
	.gta-title {
		font-family: 'Anton', var(--font-display);
		text-transform: uppercase;
		background: linear-gradient(180deg, #ffd27a 0%, var(--gta-orange) 35%, var(--gta-pink) 70%, var(--gta-violet) 100%);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		filter: drop-shadow(0 2px 10px rgba(0, 0, 0, 0.8));
	}
	@keyframes zoom-pan {
		from { transform: scale(1) translate(0, 0); }
		to { transform: scale(1.15) translate(var(--tx), var(--ty)); }
	}
	.slide {
		animation: zoom-pan 15000ms ease-out forwards;
		will-change: transform;
	}
	.gta-tabs {
		display: flex;
		overflow-x: auto;
		white-space: nowrap;
		margin-left: -0.75rem;
		margin-right: -0.75rem;
		border-top: 3px solid transparent;
		border-image: var(--gta-sunset) 1;
		background: rgba(10, 6, 20, 0.9);
		font-family: var(--font-display);
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	@media (min-width: 640px) {
		.gta-tabs { margin-left: -1.5rem; margin-right: -1.5rem; }
	}
	@media (min-width: 768px) {
		.gta-tabs { margin-left: -40px; margin-right: -40px; justify-content: safe center; }
	}
	.gta-tab {
		padding: 0.75rem 1.1rem;
		color: #fff;
		font-size: 1.05rem;
		text-decoration: none;
		border-bottom: 3px solid transparent;
		transition: color 0.1s ease, border-color 0.1s ease;
	}
	a.gta-tab:hover {
		color: var(--gta-pink);
	}
	.gta-tab[aria-current='page'] {
		color: var(--gta-orange);
		border-bottom-color: var(--gta-pink);
	}
	/* Screen blending drops the black background baked into Steam's app icon. */
	.gta-v-mark {
		width: 1.5rem;
		height: 1.5rem;
		mix-blend-mode: screen;
		clip-path: inset(10%);
		flex-shrink: 0;
	}
	.gta-tab :global(.gta-tab-icon) {
		width: 1.25rem;
		height: 1.25rem;
		flex-shrink: 0;
	}
	.gta-tab--soon {
		color: rgba(255, 255, 255, 0.35);
		cursor: default;
	}
</style>
