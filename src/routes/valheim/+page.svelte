<PageMeta
	title="Valheim"
	description="Orb has beaten every boss in Valheim through the Deep North. Screenshots from members, over the game's start screen rebuilt from its own files."
	color="#d98a3a"
/>
<svelte:head>
	<link rel="preconnect" href="https://fonts.googleapis.com" />
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
	<link
		href="https://fonts.googleapis.com/css2?family=Averia+Serif+Libre:wght@400;700&family=Averia+Sans+Libre:wght@400;700&display=swap"
		rel="stylesheet"
	/>
</svelte:head>

<script lang="ts">
	import PageMeta from '$lib/components/PageMeta.svelte';
	import Container from '$lib/ThemeHandler.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import ValheimScene from './ValheimScene.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const galleryHref = $derived(data.gallerySlug ? `/gallery/${data.gallerySlug}` : '/gallery');

	let active = $state<number | null>(null);
	const shot = $derived(active === null ? null : data.screenshots[active]);

	function step(by: number) {
		if (active === null) return;
		const n = data.screenshots.length;
		active = (active + by + n) % n;
	}

	function onKeydown(e: KeyboardEvent) {
		if (active === null) return;
		if (e.key === 'ArrowLeft') step(-1);
		if (e.key === 'ArrowRight') step(1);
	}

	function shotDate(iso: string | null) {
		return iso
			? new Date(iso).toLocaleDateString('en-US', {
					year: 'numeric',
					month: 'short',
					day: 'numeric'
				})
			: '';
	}
</script>

<svelte:window onkeydown={onKeydown} />

<ValheimScene />

<Container className="valheim-page">
	<header class="hero">
		<h1>
			<img
				src="/images/valheim/ui/Valheim_DeepNorth_Logo.png"
				alt="Valheim: Deep North"
				width="1968"
				height="762"
			/>
		</h1>
		<nav class="menu" aria-label="Valheim links">
			<a
				href="https://store.steampowered.com/app/{data.appId}/Valheim/"
				target="_blank"
				rel="noopener noreferrer">Steam store</a
			>
			<a href="https://www.valheimgame.com/" target="_blank" rel="noopener noreferrer"
				>Official site</a
			>
			<a href="https://valheim.fandom.com/" target="_blank" rel="noopener noreferrer">Wiki</a>
		</nav>
		<p class="lede">Orb has beaten every boss in Valheim, all the way through the Deep North.</p>
		{#await data.players then players}
			{#if players}
				<p class="players">{players.toLocaleString('en-US')} playing on Steam right now</p>
			{/if}
		{/await}
	</header>

	<section class="vh-panel">
		<h2>Screenshots</h2>
		{#if data.screenshots.length}
			<p class="note">Taken by Orb members on Steam.</p>
			<ul class="shots">
				{#each data.screenshots as item, i (item.steam_file_id)}
					<li>
						<button type="button" class="shot" onclick={() => (active = i)}>
							<img src={item.preview_url} alt={item.title || 'Valheim screenshot'} loading="lazy" />
						</button>
						<span class="shot-meta">{item.steam_name ?? ''} · {shotDate(item.file_created_at)}</span
						>
					</li>
				{/each}
			</ul>
			<a class="vh-button" href={galleryHref}>All {data.shotCount} in the gallery</a>
		{:else}
			<p class="note">No Valheim screenshots from members yet.</p>
		{/if}
	</section>

	<Modal
		open={shot !== null}
		onclose={() => (active = null)}
		class="vh-lightbox max-w-6xl"
		closeButton={false}
	>
		{#if shot && active !== null}
			<div class="lightbox-bar">
				<span class="truncate"
					>{shot.title || `${shot.steam_name ?? ''} · ${shotDate(shot.file_created_at)}`}</span
				>
				<button type="button" class="vh-button vh-button-sm" onclick={() => (active = null)}
					>Close</button
				>
			</div>
			<img
				class="lightbox-image"
				src={shot.image_url ?? shot.preview_url}
				alt={shot.title || 'Valheim screenshot'}
			/>
			<div class="lightbox-bar">
				<button type="button" class="vh-button vh-button-sm" onclick={() => step(-1)}>Prev</button>
				<span class="lightbox-count">
					{active + 1} / {data.screenshots.length}
				</span>
				<button type="button" class="vh-button vh-button-sm" onclick={() => step(1)}>Next</button>
			</div>
		{/if}
	</Modal>

	<footer class="credit">
		The background scene uses models and textures from Valheim, which are the property of Iron Gate
		AB.
	</footer>
</Container>

<style>
	@font-face {
		font-family: 'Norse';
		src: url('/fonts/valheim/Norse.otf') format('opentype');
		font-display: swap;
	}

	:global(.valheim-page) {
		--orb-highlight: #e9dcc0;
		--orb-link: #f2b968;
		--orb-accent: #b8682a;
		--orb-border: rgba(214, 140, 60, 0.45);
		--orb-border-faint: rgba(214, 140, 60, 0.18);
		--vh-serif: 'Averia Serif Libre', Georgia, serif;
		--vh-sans: 'Averia Sans Libre', system-ui, sans-serif;
		--vh-menu: 'Norse', var(--vh-serif);
		font-family: var(--vh-sans);
		color: var(--orb-highlight);
	}

	.hero {
		display: flex;
		min-height: calc(100vh - 9rem);
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		gap: 0.75rem;
		padding: 0 0 3rem;
		text-align: center;
		text-shadow: 0 2px 6px rgb(0 0 0 / 0.85);
	}

	.hero h1 {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin: 0;
	}

	.hero h1 img {
		width: min(760px, 90vw);
		height: auto;
		filter: drop-shadow(0 6px 14px rgb(0 0 0 / 0.6));
	}

	.menu {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.35rem;
		margin-top: auto;
		padding-top: 1.1rem;
		width: min(460px, 90vw);
		background:
			url('/images/valheim/ui/BraidLineHorisontalMediumHalfR.png') right top / 50% 0.6rem no-repeat,
			url('/images/valheim/ui/BraidLineHorisontalMediumHalfR.png') left top / 50% 0.6rem no-repeat;
	}

	.menu a {
		font-family: var(--vh-menu);
		font-size: 1.75rem;
		letter-spacing: 0.02em;
		text-transform: uppercase;
		color: #f1ead8;
		text-decoration: none;
	}

	.menu a:hover,
	.menu a:focus-visible {
		color: #ffb347;
	}

	.lede {
		max-width: 34rem;
		font-family: var(--vh-serif);
		font-size: 1.125rem;
		line-height: 1.6;
	}

	.players {
		font-size: 0.875rem;
		color: #d8c7a4;
	}

	.vh-button {
		display: inline-flex;
		min-width: 9rem;
		align-items: center;
		justify-content: center;
		padding: 0.55rem 1.25rem;
		border: 8px solid transparent;
		border-image: url('/images/valheim/ui/button.png') 10 fill stretch;
		font-family: var(--vh-serif);
		font-weight: 700;
		color: #f3e2bf;
		text-decoration: none;
		text-shadow: 0 1px 2px #000;
	}

	.vh-button:hover,
	.vh-button:focus-visible {
		border-image-source: url('/images/valheim/ui/button_highlight.png');
		color: #ffd58f;
	}

	.vh-button:active {
		border-image-source: url('/images/valheim/ui/button_pressed.png');
	}

	.vh-panel {
		margin-bottom: 1.5rem;
		padding: 1.5rem;
		border: 12px solid transparent;
		border-image: url('/images/valheim/ui/panel_interior_bkg_128.png') 14 fill round;
		background: rgb(16 12 8 / 0.55);
		background-clip: padding-box;
	}

	.vh-panel h2 {
		margin: 0 0 0.25rem;
		padding-bottom: 0.6rem;
		background: url('/images/valheim/ui/BraidLineHorisontalMediumHalfR.png') left bottom no-repeat;
		font-family: var(--vh-serif);
		font-size: 1.5rem;
		color: #f6e7c6;
	}

	.note {
		margin-bottom: 1rem;
		color: #cdbb98;
	}

	.shots {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
		gap: 1rem;
		margin: 0 0 1.25rem;
		padding: 0;
		list-style: none;
	}

	.shot {
		display: block;
		width: 100%;
		padding: 0;
		background: #000;
		cursor: zoom-in;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		border: 2px solid rgb(176 112 52 / 0.7);
		border-radius: 0.25rem;
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.5);
	}

	.shot img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 0.3s ease;
	}

	.shot:hover img,
	.shot:focus-visible img {
		transform: scale(1.05);
	}

	.shot-meta {
		display: block;
		margin-top: 0.3rem;
		font-size: 0.75rem;
		color: #bfae8c;
	}

	.vh-button-sm {
		min-width: 5.5rem;
		padding: 0.25rem 0.75rem;
		font-size: 0.875rem;
	}

	button.vh-button {
		background: none;
		box-shadow: none;
	}

	:global(.vh-lightbox) {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: 0.75rem;
		border: 12px solid transparent;
		border-image: url('/images/valheim/ui/panel_interior_bkg_128.png') 14 fill round;
		background: rgb(16 12 8 / 0.92);
		font-family: var(--vh-sans);
		color: #e9dcc0;
	}

	.lightbox-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		font-family: var(--vh-serif);
	}

	.lightbox-image {
		width: 100%;
		max-height: 72vh;
		object-fit: contain;
		background: #000;
	}

	.lightbox-count {
		font-size: 0.875rem;
		color: #cdbb98;
		text-align: center;
	}

	.credit {
		padding: 1rem 0 2rem;
		text-align: center;
		font-size: 0.75rem;
		color: #cdbb98;
		text-shadow: 0 1px 3px #000;
	}
</style>
