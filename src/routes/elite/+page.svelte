<PageMeta
	title="Elite Dangerous"
	description="Orb in Elite Dangerous: commanders, screenshots and squadron info."
/>
<svelte:head>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link href="https://fonts.googleapis.com/css2?family=Electrolize&display=swap" rel="stylesheet" />
</svelte:head>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import { gsap } from 'gsap';
	import { tick } from 'svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import LiveFeed from './LiveFeed.svelte';
	import OrbHomeSystem from './OrbHomeSystem.svelte';
	import HelpfulLinks from './HelpfulLinks.svelte';
	import Gallery from './Gallery.svelte';
	import ShipWireframe from './ShipWireframe.svelte';
	import type { PageData } from './$types';

	import './elite.css';

	type PanelId = 'galnet' | 'homebase' | 'links' | 'gallery';

	const { data }: { data: PageData } = $props();

	let activePanel: PanelId = $state('galnet');
	let panelWrap: HTMLDivElement;

	async function switchPanel(next: PanelId) {
		if (next === activePanel) return;
		await gsap.to(panelWrap, { opacity: 0, x: -8, duration: 0.12, ease: 'power2.in' });
		activePanel = next;
		await tick();
		gsap.fromTo(panelWrap, { opacity: 0, x: 8 }, { opacity: 1, x: 0, duration: 0.18, ease: 'power2.out' });
	}

	const tabs: { id: PanelId; label: string; icon: string }[] = [
		{ id: 'galnet', label: 'GalNet', icon: 'M4 6h16M4 12h16M4 18h10' },
		{ id: 'homebase', label: 'Home System', icon: 'M12 3l8 5v8l-8 5-8-5V8z M12 8v8 M8 10l8 4 M16 10l-8 4' },
		{ id: 'links', label: 'Links', icon: 'M9 15l6-6 M10 6l2-2a4 4 0 016 6l-2 2 M14 18l-2 2a4 4 0 01-6-6l2-2' },
		{ id: 'gallery', label: 'Gallery', icon: 'M4 5h16v14H4z M4 15l5-5 4 4 3-3 4 4' }
	];
</script>

<Container>
	<div class="ed-root mx-auto mt-2 max-w-[1392px] border border-(--ed-accent-faint) p-3 sm:p-5">
		<header class="flex flex-wrap items-end justify-between gap-3 border-b border-(--ed-accent) pb-3">
			<div class="flex items-center gap-3 sm:gap-4">
				<img src="/images/elite/squadron.svg" alt="" class="h-10 w-10 sm:h-12 sm:w-12" />
				<div>
					<div class="text-xl tracking-widest text-(--ed-accent) uppercase sm:text-2xl">
						Orb <span class="text-(--ed-accent-dim)">| Squadron</span>
					</div>
					<div class="text-xs tracking-[0.2em] text-(--ed-accent-dim) uppercase">
						"See you space cowboy..."
					</div>
				</div>
			</div>
			<div class="hidden text-right text-xs tracking-[0.15em] uppercase sm:block">
				<div class="text-sm text-white">Squadron ORB0</div>
				<div class="text-(--ed-accent-dim)">Clan Orb / Est. 2000</div>
			</div>
		</header>

		<div class="mt-4 flex flex-col gap-3 lg:flex-row lg:gap-4">
			<nav class="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:flex lg:w-56 lg:shrink-0 lg:flex-col">
				{#each tabs as tab (tab.id)}
					<button
						class="ed-btn nav-tile {activePanel === tab.id ? 'active' : ''}"
						onclick={() => switchPanel(tab.id)}
					>
						<svg viewBox="0 0 24 24" class="h-5 w-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.6">
							<path d={tab.icon} />
						</svg>
						<span class="whitespace-nowrap">{tab.label}</span>
					</button>
				{/each}
				<div class="hidden min-h-0 flex-1 lg:block">
					<ShipWireframe />
				</div>
			</nav>

			<div bind:this={panelWrap} class="min-w-0 flex-1 lg:h-[640px]">
				{#if activePanel === 'galnet'}
					<LiveFeed articles={data.articles ?? []} />
				{:else if activePanel === 'homebase'}
					<OrbHomeSystem
						stationData={data.stationData ?? null}
						factions={data.factions ?? []}
						factionsUpdated={data.factionsUpdated ?? null}
					/>
				{:else if activePanel === 'links'}
					<HelpfulLinks />
				{:else if activePanel === 'gallery'}
					<Gallery />
				{/if}
			</div>
		</div>
	</div>
</Container>

<style>
	.ed-root :global(.nav-tile) {
		justify-content: flex-start;
		padding: 0.6rem 0.7rem;
		letter-spacing: 0.06em;
	}
</style>
