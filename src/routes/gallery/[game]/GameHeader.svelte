<script lang="ts">
	// src/routes/gallery/[game]/GameHeader.svelte
	import { brokenImage } from '$lib/client/brokenImage';
	import SteamIcon from '$lib/components/SteamIcon.svelte';
	import type { GalleryGame, SteamGameArt, SteamGameInfo } from '$lib/types/steam';

	type Props = {
		game: GalleryGame | null;
		art: SteamGameArt | null;
		info: Promise<SteamGameInfo> | null;
		players: Promise<number | null> | null;
	};

	let { game, art, info, players }: Props = $props();

	let heroBroken = $state(false);
	let logoBroken = $state(false);

	const showHero = $derived(Boolean(art?.hero) && !heroBroken);
	const storeUrl = $derived(game ? `https://store.steampowered.com/app/${game.app_id}/` : '');
</script>

<orb-game-header class="mb-5 block">
	<orb-game-titlebar
		class="game-titlebar -mx-3 -mt-3 mb-4 flex flex-col gap-3 rounded-t-[10px] border-b p-5 shadow-[inset_0_0_10px_#000] sm:-mx-4 sm:-mt-4 md:-mx-6 md:-mt-6 md:flex-row md:items-center md:justify-between"
	>
		<h1
			class="m-0 flex min-w-0 items-center gap-3 rounded-none border-0 bg-none bg-transparent p-0 shadow-none"
		>
			<SteamIcon class="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
			<span class="min-w-0">{game?.name ?? 'All screenshots'}</span>
		</h1>

		{#if game}
			{#await info then details}
				{#if details?.found}
					<orb-game-facts
						class="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-orb-highlight/70 md:justify-end"
					>
						{#each details.genres.slice(0, 4) as genre (genre)}
							<span class="badge-neutral">{genre}</span>
						{/each}
						{#if details.developers.length && details.website}
							<a href={details.website} target="_blank" rel="noopener noreferrer"
								>{details.developers.join(', ')} ↗</a
							>
						{:else if details.developers.length}
							<span>{details.developers.join(', ')}</span>
						{/if}
						{#if details.releaseDate}
							<span>{details.releaseDate}</span>
						{/if}
					</orb-game-facts>
				{/if}
			{/await}
		{/if}
	</orb-game-titlebar>
	<a href="/gallery" class="btn-link font-mono text-xs uppercase tracking-wider">← All games</a>

	{#if game}
		{#if art?.hero && showHero}
			<orb-game-hero
				class="relative mt-2 block aspect-[3/1] w-full overflow-hidden rounded border border-border-faint bg-bg-deep"
			>
				<img
					src={art.hero}
					alt=""
					class="absolute inset-0 h-full w-full object-cover"
					use:brokenImage={() => (heroBroken = true)}
				/>
				<span class="hero-shade absolute inset-0" aria-hidden="true"></span>
				{#if art.logo && !logoBroken}
					<img
						src={art.logo}
						alt=""
						class="hero-logo absolute bottom-3 left-3 max-h-[55%] max-w-[45%] object-contain sm:bottom-5 sm:left-6"
						use:brokenImage={() => (logoBroken = true)}
					/>
				{/if}
				<a
					href={storeUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="hero-store absolute right-3 bottom-3 text-white opacity-80 transition-opacity hover:text-white hover:opacity-100 sm:right-5 sm:bottom-5"
					aria-label="{game.name} on the Steam store"
					title="Steam store page"
				>
					<SteamIcon class="h-7 w-7 sm:h-9 sm:w-9" />
				</a>
			</orb-game-hero>
		{/if}

		<orb-game-intro class="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
			<orb-game-about class="block min-w-0">
				{#await info then details}
					{#if details?.description}
						<p class="body-secondary mb-0 max-w-3xl">{details.description}</p>
					{/if}
				{/await}
				{#if !showHero}
					<a
						href={storeUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="mt-3 inline-flex items-center gap-1.5 text-sm"
					>
						<SteamIcon class="h-4 w-4 shrink-0" />
						<span>Steam store page ↗</span>
					</a>
				{/if}
			</orb-game-about>

			<orb-game-stats class="grid grid-cols-3 gap-2 md:w-80">
				<orb-game-stat
					class="flex flex-col gap-0.5 rounded-sm border border-border-faint bg-bg-deep/70 px-2.5 py-2"
				>
					<span class="font-mono text-[0.65rem] uppercase tracking-wider text-orb-highlight/55"
						>Orb shots</span
					>
					<span class="text-lg leading-6 text-white">{game.count.toLocaleString()}</span>
				</orb-game-stat>
				<orb-game-stat
					class="flex flex-col gap-0.5 rounded-sm border border-border-faint bg-bg-deep/70 px-2.5 py-2"
				>
					<span class="font-mono text-[0.65rem] uppercase tracking-wider text-orb-highlight/55"
						>Members</span
					>
					<span class="text-lg leading-6 text-white">{game.members}</span>
				</orb-game-stat>
				<orb-game-stat
					class="flex flex-col gap-0.5 rounded-sm border border-border-faint bg-bg-deep/70 px-2.5 py-2"
				>
					<span class="font-mono text-[0.65rem] uppercase tracking-wider text-orb-highlight/55"
						>Playing now</span
					>
					{#await players}
						<span class="text-lg leading-6 text-white opacity-40">…</span>
					{:then count}
						<span class="text-lg leading-6 text-white"
							>{count === null ? '—' : count.toLocaleString()}</span
						>
					{/await}
				</orb-game-stat>
			</orb-game-stats>
		</orb-game-intro>
	{:else}
		<p class="body-secondary mt-2 mb-0">
			Every screenshot Orb members have shared on Steam, newest first.
		</p>
	{/if}
</orb-game-header>

<style>
	/* Same look as the theme's page title bar, which only styles a bare h1. */
	.game-titlebar {
		border-bottom-color: #111;
		text-shadow: 1px 1px 1px #000;
		background:
			linear-gradient(0deg, var(--orb-highlight), var(--orb-highlight)),
			url('/images/layout/footer-bg.png') 50% 50% / 100% auto no-repeat,
			var(--orb-bg-deep);
		background-blend-mode: color, luminosity, normal;
	}

	.hero-shade {
		background:
			linear-gradient(to top, rgba(0, 0, 0, 0.7), transparent 55%),
			linear-gradient(to right, rgba(0, 0, 0, 0.35), transparent 50%);
	}

	.hero-logo {
		filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.6));
	}
</style>
