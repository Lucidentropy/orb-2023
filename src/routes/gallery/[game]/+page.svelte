<script lang="ts">
	// src/routes/gallery/[game]/+page.svelte
	import { onMount, tick, untrack } from 'svelte';
	import { afterNavigate, goto, preloadData, pushState, replaceState } from '$app/navigation';
	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import Container from '$lib/ThemeHandler.svelte';
	import ScreenshotViewer from '$lib/components/gallery/ScreenshotViewer.svelte';
	import { galleryFocus, readWheelScrolling, saveWheelScrolling } from '$lib/stores/galleryState';
	import { ALL_GAMES_SLUG } from '$lib/gallerySlug';
	import type { ViewerData } from '$lib/types/steam';
	import GameHeader from './GameHeader.svelte';

	let { data } = $props();

	type Shot = {
		steam_file_id: string;
		preview_url: string;
		app_name: string | null;
		app_id: number | null;
		title: string | null;
		steam_name: string | null;
		steam_id: string | null;
		file_created_at: string | null;
	};

	const PAGE_SIZE = 30;
	const WHEEL_COOLDOWN_MS = 150;

	const shots = $derived(data.screenshots as unknown as Shot[]);
	let steamMembers = $derived(data.steamMembers);

	const selectedApp = $derived(data.game ? String(data.game.app_id) : '');
	const selectedGame = $derived(data.game?.name ?? '');
	const basePath = $derived(`/gallery/${data.game?.slug ?? ALL_GAMES_SLUG}`);

	let selectedMember = $state('');
	let focusedShotId = $state('');
	let currentPage = $state(1);
	let shouldRestoreFocusedShot = $state(false);
	let wheelEnabled = $state(false);

	let wheelCooldown = false;

	function isGalleryRoute(): boolean {
		return browser && window.location.pathname === basePath;
	}

	function normalizeMemberParam(value: string | null): string {
		if (!value) return '';

		const exactId = shots.find(s => String(s.steam_id) === value);
		if (exactId) return value;

		const nameMatch = shots.find(s => s.steam_name === value && s.steam_id);
		return nameMatch?.steam_id ? String(nameMatch.steam_id) : '';
	}	

	function readUrl() {
		const search = browser ? window.location.search : '';
		const p = new URLSearchParams(search);
		const member = normalizeMemberParam(p.get('member'));

		return {
			member,
			page: Math.max(1, parseInt(p.get('p') ?? '1', 10))
		};
	}

	function syncStateFromUrl() {
		if (!isGalleryRoute()) return;

		const s = readUrl();

		selectedMember = s.member;
		currentPage = s.page;

		if (shouldRestoreFocusedShot) {
			restoreFocusFromSharedState();
			shouldRestoreFocusedShot = false;
		}
	}

	function buildUrl(memberOrName: string, p: number) {
		const u = new URLSearchParams();
		const member = normalizeMemberParam(memberOrName);

		if (member) {
			u.set('member', member);
		}

		if (p > 1) {
			u.set('p', String(p));
		}

		const qs = u.toString();
		return `${basePath}${qs ? '?' + qs : ''}`;
	}

	function galleryViewerUrl(shot: Shot): string {
		const u = new URLSearchParams();

		u.set('id', shot.steam_file_id);

		if (selectedApp) {
			u.set('app', selectedApp);
		}

		if (selectedMember) {
			u.set('member', selectedMember);
		}

		if (currentPage > 1) {
			u.set('p', String(currentPage));
		}

		return `/gallery/viewer?${u.toString()}`;
	}

	function applyFocusedShotPage(focusId: string): boolean {
		const index = filtered.findIndex(shot => shot.steam_file_id === focusId);

		if (index < 0) return false;

		focusedShotId = focusId;
		currentPage = Math.floor(index / PAGE_SIZE) + 1;

		return true;
	}

	function restoreFocusFromSharedState() {
		const focus = galleryFocus.readSnapshot();

		if (!focus) return;

		if (focus.app !== selectedApp || focus.member !== selectedMember) return;

		applyFocusedShotPage(focus.id);
	}	

	const filtered = $derived(
		selectedMember ? shots.filter(s => String(s.steam_id) === selectedMember) : shots
	);

	const members = $derived.by(() => {
		const map = new Map<string, { id: string; name: string; steam_id: string; count: number }>();

		for (const s of shots) {
			if (!s.steam_id || !s.steam_name) continue;

			const id = String(s.steam_id);

			if (!map.has(id)) {
				map.set(id, { id, name: s.steam_name, steam_id: id, count: 0 });
			}

			map.get(id)!.count++;
		}

		return [...map.values()].sort((a, b) => b.count - a.count);
	});

	const totalPages = $derived(Math.ceil(filtered.length / PAGE_SIZE));
	const paged = $derived(filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE));

	const pageNumbers = $derived.by(() => {
		const range: (number | '...')[] = [];

		for (let i = 1; i <= totalPages; i++) {
			if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
				range.push(i);
			} else if (range[range.length - 1] !== '...') {
				range.push('...');
			}
		}

		return range;
	});

	const shareImageUrl = $derived(paged[0]?.preview_url ?? '');
	const shareTitle = $derived(selectedGame ? `${selectedGame} Screenshots | Clan Orb` : 'Steam Image Gallery | Clan Orb');
	const shareDescription = $derived(
		selectedGame
			? `${filtered.length} ${selectedGame} screenshot${filtered.length === 1 ? '' : 's'} from Clan Orb.`
			: `${filtered.length} Steam screenshot${filtered.length === 1 ? '' : 's'} from Clan Orb.`
	);

	function avatarFor(steam_id: string | null): string | null {
		if (!steam_id) return null;
		return steamMembers.find(m => m.steamid === String(steam_id))?.avatarfull ?? null;
	}

	function filterTo(url: string) {
		return (e: MouseEvent) => {
			if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

			e.preventDefault();

			void goto(url, {
				noScroll: true,
				keepFocus: true
			});
		};
	}

	function setPage(p: number) {
		const clamped = Math.min(Math.max(1, p), Math.max(1, totalPages));
		if (clamped === currentPage) return;

		focusedShotId = '';
		shouldRestoreFocusedShot = false;

		void goto(buildUrl(selectedMember, clamped), {
			noScroll: true,
			keepFocus: true
		});
	}

	function jump(p: number) {
		return (e: MouseEvent) => {
			if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

			e.preventDefault();
			setPage(p);
		};
	}

	function handleWheel(e: WheelEvent) {
		if (!wheelEnabled) return;

		const target = e.target as HTMLElement;
		const isGalleryItem = Boolean(target.closest('.gallery-item'));

		if (!isGalleryItem && target.closest('button, a, select, input, textarea')) {
			return;
		}

		if (Math.abs(e.deltaY) < 8) return;

		if (
			(e.deltaY > 0 && currentPage >= totalPages) ||
			(e.deltaY < 0 && currentPage <= 1)
		) {
			return;
		}

		e.preventDefault();

		if (wheelCooldown) return;

		wheelCooldown = true;

		if (e.deltaY > 0) {
			setPage(currentPage + 1);
		} else {
			setPage(currentPage - 1);
		}

		setTimeout(() => {
			wheelCooldown = false;
		}, WHEEL_COOLDOWN_MS);
	}

	onMount(() => {
		wheelEnabled = readWheelScrolling();

		const onPop = () => {
			syncStateFromUrl();
		};

		const onPageShow = (event: PageTransitionEvent) => {
			const navEntry = performance.getEntriesByType('navigation')[0] as
				| PerformanceNavigationTiming
				| undefined;

			if (event.persisted || navEntry?.type === 'back_forward') {
				shouldRestoreFocusedShot = true;
				syncStateFromUrl();
			}
		};

		window.addEventListener('popstate', onPop);
		window.addEventListener('pageshow', onPageShow);

		syncStateFromUrl();

		return () => {
			window.removeEventListener('popstate', onPop);
			window.removeEventListener('pageshow', onPageShow);
		};
	});

	afterNavigate(() => {
		if (isGalleryRoute()) {
			syncStateFromUrl();
		}
	});

	/** Opens the viewer over the gallery; the viewer page itself still serves direct links. */
	async function openViewer(shot: Shot, e: MouseEvent) {
		if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
		e.preventDefault();

		const href = galleryViewerUrl(shot);
		const result = await preloadData(href);
		if (result.type === 'loaded' && result.status === 200) {
			pushState(href, { viewer: result.data as ViewerData });
		} else {
			void goto(href);
		}
	}

	let viewerRequest = 0;

	async function navigateViewer(url: string) {
		const request = ++viewerRequest;
		const result = await preloadData(url);
		if (request !== viewerRequest) return;
		if (result.type === 'loaded' && result.status === 200) {
			replaceState(url, { viewer: result.data as ViewerData });
		} else {
			window.location.href = url;
		}
	}

	let viewerWasOpen = false;

	$effect(() => {
		const open = Boolean(page.state.viewer);
		if (viewerWasOpen && !open) untrack(showLastViewedShot);
		viewerWasOpen = open;
	});

	/** After the viewer closes, moves to the page holding the last screenshot seen and marks it. */
	function showLastViewedShot() {
		const focus = galleryFocus.readSnapshot();
		if (!focus || focus.app !== selectedApp || focus.member !== selectedMember) return;

		const index = filtered.findIndex(s => s.steam_file_id === focus.id);
		if (index < 0) return;

		focusedShotId = focus.id;
		const targetPage = Math.floor(index / PAGE_SIZE) + 1;
		if (targetPage !== currentPage) {
			void goto(buildUrl(selectedMember, targetPage), { replaceState: true, noScroll: true, keepFocus: true });
		}
		void tick().then(() => {
			document.querySelector('.gallery-item-focused')?.scrollIntoView({ block: 'nearest' });
		});
	}

	function wheelPager(node: HTMLElement) {
		node.addEventListener('wheel', handleWheel, { passive: false });

		return {
			destroy() {
				node.removeEventListener('wheel', handleWheel);
			}
		};
	}
</script>

<svelte:head>
	<title>{shareTitle}</title>
	<meta name="description" content={shareDescription} />

	<meta property="og:title" content={shareTitle} />
	<meta property="og:description" content={shareDescription} />
	<meta property="og:type" content="website" />

	{#if shareImageUrl}
		<meta property="og:image" content={shareImageUrl} />
		<meta name="twitter:card" content="summary_large_image" />
		<meta name="twitter:image" content={shareImageUrl} />
	{:else}
		<meta name="twitter:card" content="summary" />
	{/if}
</svelte:head>

{#snippet pagination()}
	{#if totalPages > 1}
		<orb-pagination class="block">
			<nav class="flex flex-wrap items-center justify-center gap-1" aria-label="Gallery pages">
				{#if currentPage > 1}
					<a href={buildUrl(selectedMember, currentPage - 1)}
						class="pagination-btn"
						onclick={jump(currentPage - 1)}
						aria-label="Previous page"
					>
						←
					</a>
				{/if}

				{#each pageNumbers as p, i (i)}
					{#if p === '...'}
						<span class="px-1 text-sm text-orb-highlight/30">…</span>
					{:else}
						<a href={buildUrl(selectedMember, p)}
							class="pagination-btn {p === currentPage ? 'active' : ''}"
							onclick={jump(p)}
							aria-current={p === currentPage ? 'page' : undefined}
						>
							{p}
						</a>
					{/if}
				{/each}

				{#if currentPage < totalPages}
					<a href={buildUrl(selectedMember, currentPage + 1)}
						class="pagination-btn"
						onclick={jump(currentPage + 1)}
						aria-label="Next page"
					>
						→
					</a>
				{/if}
			</nav>
		</orb-pagination>
	{/if}
{/snippet}

<Container>
	{#key data.game?.app_id}
		<GameHeader game={data.game} art={data.art} info={data.info} players={data.players} />
	{/key}

	<orb-gallery-main class="block min-w-0" use:wheelPager>
		<orb-gallery-summary class="mb-4 flex flex-col gap-3 border-b border-border-faint pb-3 sm:flex-row sm:items-end sm:justify-between">
			<orb-gallery-summary-text class="min-w-0 block">
				<h2 class="m-0 truncate rounded-none bg-transparent p-0 text-xl leading-tight tracking-wide sm:text-2xl">
					{selectedMember ? (members.find(m => m.id === selectedMember)?.name ?? 'Screenshots') : 'Screenshots'}
					<span class="ml-1 font-mono text-base text-orb-highlight/45 sm:text-lg">{filtered.length.toLocaleString()}</span>
				</h2>

				<p class="m-0 mt-1 shrink-0 font-mono text-xs uppercase tracking-wider text-orb-highlight/40">
					{#if totalPages > 1}
						Page {currentPage} of {totalPages}
					{/if}

					{#if selectedMember || currentPage > 1}
						{#if totalPages > 1}·{/if}
						<a href={buildUrl('', 1)}
							class="text-orb-link/70 no-underline transition hover:text-white hover:no-underline"
							onclick={filterTo(buildUrl('', 1))}
						>
							Reset filters
						</a>
					{/if}
				</p>
			</orb-gallery-summary-text>

			<orb-gallery-summary-pagination class="flex shrink-0 flex-col items-start gap-2 sm:items-end">
				<label class="gallery-check-label">
					<input
						type="checkbox"
						bind:checked={wheelEnabled}
						onchange={() => saveWheelScrolling(wheelEnabled)}
						class="gallery-check-input"
					/>
					<span>wheel scrolling</span>
				</label>
				{@render pagination()}
			</orb-gallery-summary-pagination>
		</orb-gallery-summary>

		{#if paged.length === 0}
			<orb-gallery-empty class="block rounded border border-border-faint/70 bg-black/20 p-6 text-center text-sm text-orb-highlight/50">
				<p>No screenshots found.</p>
			</orb-gallery-empty>
		{:else}
			<orb-gallery-grid class="grid grid-cols-2 content-start gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
			{#each paged as shot (shot.steam_file_id)}
				<a href={galleryViewerUrl(shot)}
					onclick={(e) => openViewer(shot, e)}
					class="gallery-item group relative block aspect-video overflow-hidden bg-black no-underline transition hover:no-underline focus-visible:outline focus-visible:outline-offset-2 focus-visible:outline-border-strong {focusedShotId === shot.steam_file_id ? 'gallery-item-focused' : ''}"
				>
					<img src={shot.preview_url}
						alt={shot.title ?? 'Screenshot'}
						loading="lazy"
						class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04] group-focus-visible:scale-[1.04]"
					/>
					{#if shot.app_name && !selectedGame}
						<span class="game-label pointer-events-none absolute bottom-1.5 left-1.5 right-1.5 z-10 translate-y-1.5 truncate px-2 py-1 text-xs text-white/70 opacity-0 transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
							{shot.app_name}
						</span>
					{/if}
				</a>
			{/each}
			{#each Array.from({ length: PAGE_SIZE - paged.length }, (_, i) => i) as i (`filler-${currentPage}-${i}`)}
				<span class="aspect-video invisible" aria-hidden="true"></span>
			{/each}
			</orb-gallery-grid>

			<orb-gallery-pagination-bottom class="mt-5 block sm:mt-6">
				{@render pagination()}
			</orb-gallery-pagination-bottom>
		{/if}
	</orb-gallery-main>

	<orb-contributors class="mt-6 block border-t border-border-faint pt-4 sm:mt-8" aria-label="Filter by member">
		<orb-filter-heading class="mb-2 flex items-center gap-3">
			<span class="field-label mb-0">Taken by</span>
			{#if selectedMember}
				<a href={buildUrl('', 1)}
					class="text-xs text-orb-highlight/35 no-underline transition hover:text-orb-highlight hover:no-underline"
					onclick={filterTo(buildUrl('', 1))}
				>
					× clear
				</a>
			{/if}
		</orb-filter-heading>

		<orb-contributor-list class="flex flex-wrap gap-1.5">
			<a href={buildUrl('', 1)}
				class="filter-item member-chip {!selectedMember ? 'active' : ''}"
				onclick={filterTo(buildUrl('', 1))}
			>
				<span>All members</span>
				<span class="font-mono text-[0.68rem] text-orb-highlight/40">{shots.length}</span>
			</a>

			{#each members as m (m.id)}
				{@const avatar = avatarFor(m.steam_id)}
				<a href={buildUrl(selectedMember === m.id ? '' : m.id, 1)}
					class="filter-item member-chip {selectedMember === m.id ? 'active' : ''}"
					onclick={filterTo(buildUrl(selectedMember === m.id ? '' : m.id, 1))}
				>
					{#if avatar}
						<img src={avatar} alt="" class="h-6 w-6 shrink-0 rounded-full object-cover" />
					{:else}
						<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-bg-800 font-mono text-xs text-orb-highlight">
							{m.name[0]}
						</span>
					{/if}
					<span class="max-w-[12rem] truncate">{m.name}</span>
					<span class="font-mono text-[0.68rem] text-orb-highlight/40">{m.count}</span>
				</a>
			{/each}
		</orb-contributor-list>
	</orb-contributors>
</Container>

{#if page.state.viewer}
	<ScreenshotViewer
		data={page.state.viewer}
		closeHref={buildUrl(selectedMember, currentPage)}
		onNavigate={navigateViewer}
		onClose={() => history.back()}
	/>
{/if}

<style>
	:root {
		--gallery-radius: 0.2rem;
		--gallery-filter-hover: color-mix(in srgb, var(--orb-highlight) 7%, transparent);
		--gallery-filter-active: color-mix(in srgb, var(--orb-highlight) 12%, transparent);
		--gallery-thumb-bg: color-mix(in srgb, var(--orb-bg-base) 88%, white 12%);
	}

	.filter-item {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		border-radius: var(--gallery-radius);
		padding: 0.375rem 0.5rem;
		color: var(--orb-highlight);
		font-size: 0.875rem;
		line-height: 1.25rem;
		text-decoration: none;
		opacity: 0.6;
		transition:
			opacity 0.15s ease,
			color 0.15s ease,
			background 0.15s ease;
	}

	.member-chip {
		border: 1px solid var(--orb-border-faint);
		padding: 0.25rem 0.6rem 0.25rem 0.3rem;
	}

	.filter-item:hover {
		color: #fff;
		background: var(--gallery-filter-hover);
		text-decoration: none;
		opacity: 1;
	}

	.filter-item.active {
		color: #fff;
		background: var(--gallery-filter-active);
		opacity: 1;
	}

	.gallery-item {
		background: var(--gallery-thumb-bg);
		border-radius: var(--gallery-radius);
	}

	.game-label {
		background: linear-gradient(to top, rgba(0, 0, 0, 0.72), rgba(0, 0, 0, 0.18));
		border-radius: var(--gallery-radius);
	}

	.pagination-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 2rem;
		height: 2rem;
		padding: 0 0.5rem;
		border: 1px solid var(--orb-border-faint);
		border-radius: var(--gallery-radius);
		background: transparent;
		box-shadow: none;
		color: var(--orb-highlight);
		font-size: 0.875rem;
		line-height: 1.25rem;
		text-decoration: none;
		text-shadow: none;
		transition:
			border-color 0.15s ease,
			color 0.15s ease;
	}

	.pagination-btn::before {
		display: none;
	}

	.pagination-btn:hover {
		border-color: var(--orb-border);
		background: transparent;
		box-shadow: none;
		color: #fff;
		text-decoration: none;
	}

	.pagination-btn.active {
		border-color: var(--orb-border-strong);
		color: #fff;
	}

	.gallery-item-focused {
		position: relative;
		z-index: 1;
		box-shadow:
			0 0 0 1px color-mix(in srgb, var(--orb-highlight) 85%, white),
			0 0 16px color-mix(in srgb, var(--orb-highlight) 45%, transparent),
			0 0 32px color-mix(in srgb, var(--orb-accent) 28%, transparent);
		transform: translateY(-1px);
	}

	.gallery-item-focused::after {
		content: '';
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			linear-gradient(
				110deg,
				transparent 0%,
				color-mix(in srgb, var(--orb-highlight) 12%, transparent) 42%,
				color-mix(in srgb, white 18%, transparent) 50%,
				color-mix(in srgb, var(--orb-highlight) 12%, transparent) 58%,
				transparent 100%
			);
		opacity: 0;
		animation: gallery-focus-sweep 1.25s ease-out 1;
	}

	.gallery-check-label {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		cursor: pointer;
		user-select: none;
		font-family: var(--font-mono);
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: color-mix(in srgb, var(--orb-highlight) 70%, white);
		transition: color 0.15s ease;
	}

	.gallery-check-label:hover {
		color: #fff;
	}

	.gallery-check-input {
		appearance: none;
		width: 0.875rem;
		height: 0.875rem;
		display: inline-grid;
		place-content: center;
		cursor: pointer;
		border: 1px solid color-mix(in srgb, var(--orb-highlight) 35%, var(--orb-border));
		border-radius: 0.15rem;
		background:
			linear-gradient(
				to bottom,
				color-mix(in srgb, var(--orb-bg-deep) 75%, black),
				color-mix(in srgb, var(--orb-bg-base) 88%, black)
			);
		box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.35);
		transition:
			border-color 0.15s ease,
			background 0.15s ease,
			box-shadow 0.15s ease;
	}

	.gallery-check-input::before {
		content: '';
		width: 0.45rem;
		height: 0.45rem;
		transform: scale(0);
		background: var(--orb-highlight);
		box-shadow: 0 0 8px color-mix(in srgb, var(--orb-highlight) 60%, transparent);
		transition: transform 0.12s ease;
	}

	.gallery-check-input:checked {
		border-color: color-mix(in srgb, var(--orb-highlight) 80%, white);
		background:
			linear-gradient(
				to bottom,
				color-mix(in srgb, var(--orb-highlight) 24%, var(--orb-bg-deep)),
				color-mix(in srgb, var(--orb-accent) 28%, var(--orb-bg-base))
			);
		box-shadow:
			inset 0 0 0 1px rgba(0, 0, 0, 0.45),
			0 0 10px color-mix(in srgb, var(--orb-highlight) 22%, transparent);
	}

	.gallery-check-input:checked::before {
		transform: scale(1);
	}

	.gallery-check-input:focus-visible {
		outline: 1px solid color-mix(in srgb, var(--orb-highlight) 85%, white);
		outline-offset: 2px;
	}	

	@keyframes gallery-focus-sweep {
		0% {
			opacity: 0;
			transform: translateX(-120%);
		}

		18% {
			opacity: 1;
		}

		100% {
			opacity: 0;
			transform: translateX(120%);
		}
	}
</style>