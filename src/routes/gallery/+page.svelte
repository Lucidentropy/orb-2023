<script lang="ts">
	// src/routes/gallery/+page.svelte
	import { SvelteSet } from 'svelte/reactivity';
	import Container from '$lib/ThemeHandler.svelte';
	import SteamIcon from '$lib/components/SteamIcon.svelte';
	import { brokenImage } from '$lib/client/brokenImage';
	import { ALL_GAMES_SLUG } from '$lib/gallerySlug';
	import type { GalleryGame, SteamGameArt } from '$lib/types/steam';

	let { data } = $props();

	type Sort = 'count' | 'recent' | 'name';

	const START_ROWS = 3;
	const LIST_STEP = 30;
	const SORTS: { id: Sort; label: string; order: string }[] = [
		{ id: 'recent', label: 'Recent', order: 'newest screenshot first' },
		{ id: 'count', label: 'Most shots', order: 'most screenshots first' },
		{ id: 'name', label: 'A–Z', order: 'alphabetical' }
	];

	let query = $state('');
	let sort = $state<Sort>('recent');
	let rows = $state(START_ROWS);
	let listLimit = $state(LIST_STEP);
	let columns = $state(6);
	const brokenArt = new SvelteSet<number>();

	const games = $derived(data.games as (GalleryGame & { art: SteamGameArt })[]);

	const sorted = $derived.by(() => {
		const needle = query.trim().toLowerCase();
		const list = needle ? games.filter((g) => g.name.toLowerCase().includes(needle)) : [...games];

		if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
		if (sort === 'recent') list.sort((a, b) => (b.latest ?? '').localeCompare(a.latest ?? ''));

		return list;
	});

	const shelfSize = $derived(sort === 'name' ? sorted.length : rows * columns);
	const featured = $derived(sorted.slice(0, shelfSize));
	const others = $derived(sorted.slice(shelfSize));
	const listed = $derived(others.slice(0, listLimit));

	function chooseSort(next: Sort) {
		sort = next;
		rows = START_ROWS;
		listLimit = LIST_STEP;
	}

	/** Keeps columns in step with however many the responsive grid is showing. */
	function trackColumns(grid: HTMLElement) {
		const update = () => {
			const count = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length;
			if (count) columns = count;
		};
		const observer = new ResizeObserver(update);
		observer.observe(grid);
		update();

		return {
			destroy() {
				observer.disconnect();
			}
		};
	}

	function plural(n: number, word: string): string {
		return `${n.toLocaleString()} ${word}${n === 1 ? '' : 's'}`;
	}
</script>

<svelte:head>
	<title>Steam Screenshot Gallery | Clan Orb</title>
	<meta
		name="description"
		content="Browse {data.totals.shots.toLocaleString()} Steam screenshots from Orb members across {games.length} games."
	/>
	<meta property="og:title" content="Steam Screenshot Gallery | Clan Orb" />
	<meta
		property="og:description"
		content="Pick a game and browse what Orb members have been up to in it."
	/>
	<meta property="og:type" content="website" />
</svelte:head>

<Container>
	<orb-gallery-index-header class="mb-5 block">
		<h1 class="flex items-center gap-3">
			<SteamIcon class="h-6 w-6 shrink-0 sm:h-7 sm:w-7" />
			<span>Steam Screenshot Gallery</span>
		</h1>
		<p class="body-secondary mb-0">
			{plural(data.totals.shots, 'screenshot')} from {plural(data.totals.members, 'Orb member')} across
			{plural(games.length, 'game')}. Pick a game, or
			<a href="/gallery/{ALL_GAMES_SLUG}">browse everything</a>.
		</p>
	</orb-gallery-index-header>

	<orb-gallery-index-controls
		class="mb-5 flex flex-col gap-3 border-b border-border-faint pb-4 sm:flex-row sm:items-center"
	>
		<input
			type="search"
			bind:value={query}
			placeholder="Find a game"
			aria-label="Find a game"
			class="field-input sm:max-w-xs"
		/>
		<orb-sort-options
			class="flex items-center gap-1 font-mono text-xs uppercase tracking-wider"
			role="group"
			aria-label="Sort games"
		>
			{#each SORTS as option (option.id)}
				<button
					type="button"
					class="sort-btn {sort === option.id ? 'active' : ''}"
					aria-pressed={sort === option.id}
					onclick={() => chooseSort(option.id)}
				>
					{option.label}
				</button>
			{/each}
		</orb-sort-options>
	</orb-gallery-index-controls>

	{#if !featured.length && !others.length}
		<p class="body-secondary">No games match “{query}”.</p>
	{/if}

	{#if featured.length}
		<orb-game-shelf
			class="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7"
			use:trackColumns
		>
			{#each featured as game (game.app_id)}
				<a
					href="/gallery/{game.slug}"
					class="game-card group block no-underline hover:no-underline"
				>
					<orb-game-art
						class="relative block aspect-[2/3] overflow-hidden rounded-sm border border-border-faint bg-bg-deep"
					>
						{#if !game.art.capsule || brokenArt.has(game.app_id)}
							<span
								class="flex h-full items-center justify-center p-2 text-center font-mono text-xs uppercase tracking-wider text-orb-highlight/60"
							>
								{game.name}
							</span>
						{:else}
							<img
								src={game.art.capsule}
								alt=""
								loading="lazy"
								class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04] group-focus-visible:scale-[1.04]"
								use:brokenImage={() => brokenArt.add(game.app_id)}
							/>
						{/if}
						<span
							class="shot-count absolute top-1.5 right-1.5 rounded-sm px-1.5 py-0.5 font-mono text-[0.68rem] text-white"
							title={plural(game.count, 'screenshot')}
						>
							{game.count.toLocaleString()}
						</span>
					</orb-game-art>
					<span class="mt-1.5 block truncate text-sm text-orb-highlight group-hover:text-white"
						>{game.name}</span
					>
				</a>
			{/each}
		</orb-game-shelf>

		{#if others.length}
			<button type="button" class="show-more mt-4 w-full" onclick={() => rows++}>
				Show more games ▾
			</button>
		{/if}
	{/if}

	{#if others.length}
		<section class="mt-8">
			<p class="section-label">
				More games <span class="opacity-60">· {SORTS.find((o) => o.id === sort)?.order}</span>
			</p>
			<orb-game-list class="block gap-4 sm:columns-2 lg:columns-3">
				{#each listed as game (game.app_id)}
					<a
						href="/gallery/{game.slug}"
						class="game-row mb-1 flex break-inside-avoid items-center gap-2.5 rounded-sm px-2 py-1.5 no-underline hover:no-underline"
					>
						<img
							src={game.art.small}
							alt=""
							loading="lazy"
							class="h-[23px] w-[60px] shrink-0 rounded-sm bg-bg-deep object-cover"
						/>
						<span class="min-w-0 flex-1 truncate text-sm">{game.name}</span>
						<span class="shrink-0 font-mono text-[0.68rem] text-orb-highlight/40">{game.count}</span
						>
					</a>
				{/each}
			</orb-game-list>

			{#if others.length > listed.length}
				<button
					type="button"
					class="show-more mt-3 w-full"
					onclick={() => (listLimit += LIST_STEP)}
				>
					Show more · {others.length - listed.length} left ▾
				</button>
			{/if}
		</section>
	{/if}
</Container>

<style>
	.sort-btn {
		padding: 0.35rem 0.6rem;
		border: 1px solid transparent;
		border-radius: 0.2rem;
		background: transparent;
		box-shadow: none;
		text-shadow: none;
		color: color-mix(in srgb, var(--orb-highlight) 60%, transparent);
	}

	.sort-btn::before {
		display: none;
	}

	.sort-btn:hover {
		background: transparent;
		color: #fff;
	}

	.sort-btn.active {
		border-color: var(--orb-border-strong);
		color: #fff;
	}

	.show-more {
		display: block;
		text-align: center;
		padding: 0.65rem 1rem;
		border: 1px solid var(--orb-border);
		border-radius: 0.2rem;
		background: color-mix(in srgb, var(--orb-highlight) 6%, transparent);
		box-shadow: none;
		text-shadow: none;
		color: color-mix(in srgb, var(--orb-highlight) 85%, white);
		font-family: var(--font-mono);
		font-size: 0.8rem;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		transition:
			border-color 0.15s ease,
			background 0.15s ease,
			color 0.15s ease;
	}

	.show-more::before {
		display: none;
	}

	.show-more:hover {
		border-color: var(--orb-border-strong);
		background: color-mix(in srgb, var(--orb-highlight) 12%, transparent);
		color: #fff;
	}

	.shot-count {
		background: rgba(0, 0, 0, 0.65);
		box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12);
		text-shadow: 1px 1px 1px #000;
	}

	.game-card:focus-visible orb-game-art {
		outline: 1px solid var(--orb-border-strong);
		outline-offset: 2px;
	}

	.game-row {
		color: var(--orb-highlight);
		opacity: 0.7;
		transition:
			opacity 0.15s ease,
			background 0.15s ease;
	}

	.game-row:hover {
		color: #fff;
		opacity: 1;
		background: color-mix(in srgb, var(--orb-highlight) 7%, transparent);
	}
</style>
