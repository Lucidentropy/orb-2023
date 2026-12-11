<PageMeta
	title={pageData.embed?.title ?? 'World of Warcraft'}
	description={pageData.embed?.description ?? 'World of Warcraft guild page for Orb.'}
	image={pageData.embed?.image}
	color={pageData.embed?.color}
	type={pageData.embed ? 'profile' : 'website'}
/>
<svelte:head>
	<link rel="preconnect" href="https://fonts.googleapis.com">
	<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700&display=swap" rel="stylesheet">
	<style>
	@keyframes spin {
		from { transform: rotate(0deg); }
		to   { transform: rotate(360deg); }
	}
	</style>
	<script>
		window.whTooltips = window.whTooltips || {
			colorLinks: true,
			iconizeLinks: true,
			renameLinks: false
		};
	</script>
</svelte:head>

<script lang="ts">
import PageMeta from '$lib/components/PageMeta.svelte';
import { onMount } from 'svelte';
import { pushState, replaceState } from '$app/navigation';
import { blur } from 'svelte/transition';

import type { WowActivityItem, WowEnrichedMember, WowApiResponse, WowNeighborhoodPlot, WowTaleboundResponse, WowCharacterTab as CharacterTab } from '$lib/types/wow';

import Container from '$lib/ThemeHandler.svelte';
import PageHeader from '$lib/components/PageHeader.svelte';
import { isAdmin, isAdminViewer } from '$lib/admin';
import { activityCharacter } from '$lib/wow/activity';
import { characterPath, characterSlug, editionForRealm, isForeverRealm } from '$lib/wow/characters';

import Roster from './panels/Roster.svelte';
import Cache from './panels/Cache.svelte';
import Activity from './panels/Activity.svelte';
import Neighborhood from './panels/Neighborhood.svelte';
import GuildStats from './panels/GuildStats.svelte';
import Talebound from './panels/Talebound.svelte';
import GuildHeader from './panels/GuildHeader.svelte';
import Character from './character/Character.svelte';

import type { PageData } from './$types';

let { data: pageData }: { data: PageData } = $props();

type PanelView = 'roster' | 'forever' | 'talebound' | 'character' | 'cache' | 'neighborhood' | 'guildstats';

const PANELS: { id: PanelView; name: string; url: string }[] = [
	{ id: 'roster',       name: 'Roster',      url: '/wow' },
	{ id: 'forever',      name: 'WoW: Forever', url: '/wow/forever' },
	{ id: 'talebound',    name: 'Talebound',    url: '/wow/talebound' },
	{ id: 'neighborhood', name: 'Neighborhood', url: '/wow/neighborhood' },
	{ id: 'guildstats',   name: 'Guild Stats',  url: '/wow/guildstats' },
	// { id: 'cache',        name: 'Cache',        url: '/wow/cache' },
];

const HIDDEN_PANELS = new Set<PanelView>(['character']);

let wowData = $state<WowApiResponse | null>(null);
let loading = $state(true);
let error = $state('');
let currentCharTab = $state<CharacterTab>('gear');
let panelView = $state<PanelView>('roster');
let selectedMember = $state<WowEnrichedMember | null>(null);

let foreverData = $state<WowApiResponse | null>(null);
let foreverError = $state('');
let foreverRequest: Promise<void> | null = null;

let taleboundData = $state<WowTaleboundResponse | null>(null);
let taleboundLoading = $state(false);
let taleboundError = $state('');

let neighborhoodData = $state<{ plots: WowNeighborhoodPlot[] } | null>(null);
let neighborhoodLoading = $state(false);
let neighborhoodError = $state('');

let admin = $state(false);
let refreshing = $state(false);
let refreshError = $state('');

onMount(() => {
	admin = isAdmin();
});

onMount(() => {
	const onPopState = () => {
		if (wowData) restoreFromUrl(wowData);
	};
	window.addEventListener('popstate', onPopState);
	return () => window.removeEventListener('popstate', onPopState);
});

onMount(() => {
	const handler = (e: PromiseRejectionEvent) => { e.preventDefault(); };
	window.addEventListener('unhandledrejection', handler);
	return () => window.removeEventListener('unhandledrejection', handler);
});

/** Maps the legacy `?char=` / `?panel=` redirect targets back to their path URLs. */
function canonicalPath(): string | null {
	const url = new URL(window.location.href);
	const panel = url.searchParams.get('panel');
	const char = url.searchParams.get('char');
	if (char) {
		const parts = char.split('/');
		const realm = parts[0] ?? '';
		const name = parts[1] ?? '';
		const tab = parts[2] ?? 'gear';
		if (realm && name) return `/wow/char/${realm}/${name}/${tab}`;
	} else if (panel) {
		const panelMap: Record<string, string> = {
			roster: '/wow',
			forever: '/wow/forever',
			talebound: '/wow/talebound',
			neighborhood: '/wow/neighborhood',
			guildstats: '/wow/guildstats',
			cache: '/wow/cache',
		};
		const target = panelMap[panel];
		if (target) return target;
	}
	return null;
}

onMount(async () => {
	if (!document.getElementById('wowhead-tooltip-script')) {
		const script = document.createElement('script');
		script.id = 'wowhead-tooltip-script';
		script.src = 'https://wow.zamimg.com/js/tooltips.js';
		script.async = true;
		document.head.appendChild(script);
	}

	try {
		const data = await fetchGuild('/api/wow');
		wowData = data;
		const path = canonicalPath();
		if (path) replaceState(path, {});
		restoreFromUrl(data);
	} catch (err: unknown) {
		error = err instanceof Error ? err.message : 'Unknown error loading guild data';
		console.error('[wow page]', err);
	} finally {
		loading = false;
	}
});

async function fetchGuild(url: string): Promise<WowApiResponse> {
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 30000);

	let response: Response;
	try {
		response = await fetch(url, { signal: controller.signal });
	} catch (err: unknown) {
		if (err instanceof Error && err.name === 'AbortError') {
			throw new Error('Request timed out — Battle.net may be unavailable');
		}
		throw new Error(`Network error: ${err instanceof Error ? err.message : 'Unknown'}`);
	} finally {
		clearTimeout(timeout);
	}

	let data: WowApiResponse;
	try {
		data = await response.json();
	} catch {
		throw new Error(`Server returned non-JSON response (status ${response.status})`);
	}

	if (!response.ok || data?.error) {
		throw new Error(data?.message || `API error (${response.status})`);
	}
	return data;
}

/** Fetches the Forever roster the first time it is needed; a failure can be retried. */
function loadForever() {
	if (foreverData) return Promise.resolve();
	foreverError = '';
	foreverRequest ??= fetchGuild('/api/wow?edition=forever')
		.then((data) => {
			foreverData = data;
			if (wowData) wowData = { ...wowData, activity: data.activity };
		})
		.catch((err: unknown) => {
			foreverError = err instanceof Error ? err.message : 'Unknown error';
			console.error('[wow page]', err);
		})
		.finally(() => {
			foreverRequest = null;
		});
	return foreverRequest;
}

/** Shows a URL without a page load, adding a history entry unless `push` is false. */
function setUrl(url: string, push = true) {
	if (url === window.location.pathname) return;
	if (push) pushState(url, {});
	else replaceState(url, {});
}

async function openPanel(view: PanelView, push = true) {
	panelView = view;

	if (view === 'roster') {
		selectedMember = null;
		setUrl('/wow', push);
		return;
	}

	const panel = PANELS.find(p => p.id === view);
	if (panel) setUrl(panel.url, push);

	if (view === 'forever') {
		selectedMember = null;
		await loadForever();
	}

	if (view === 'talebound') {
		if (taleboundData || taleboundLoading) return;
		taleboundLoading = true;
		taleboundError = '';
		try {
			const response = await fetch('/api/wow/talebound');
			const data = await response.json();
			if (!response.ok || data?.error) throw new Error(data?.message || 'Failed to load Talebound progress');
			taleboundData = data;
		} catch (err: unknown) {
			taleboundError = err instanceof Error ? err.message : 'Unknown error';
		} finally {
			taleboundLoading = false;
		}
	}

	if (view === 'neighborhood') {
		if (neighborhoodData || neighborhoodLoading) return;
		neighborhoodLoading = true;
		try {
			const response = await fetch('/api/wow/neighborhood');
			const data = await response.json();
			if (!response.ok || data?.error) throw new Error(data?.message || 'Failed to load neighborhood data');
			neighborhoodData = data;
		} catch (err: unknown) {
			neighborhoodError = err instanceof Error ? err.message : 'Unknown error';
		} finally {
			neighborhoodLoading = false;
		}
	}
}

async function restoreFromUrl(data: WowApiResponse) {
	const path = window.location.pathname;

	if (path === '/wow' || path === '/wow/') { openPanel('roster', false); return; }
	if (path.startsWith('/wow/forever')) { openPanel('forever', false); return; }
	if (path.startsWith('/wow/talebound')) { openPanel('talebound', false); return; }
	if (path.startsWith('/wow/neighborhood')) { openPanel('neighborhood', false); return; }
	if (path.startsWith('/wow/guildstats')) { panelView = 'guildstats'; return; }
	if (path.startsWith('/wow/cache')) { panelView = 'cache'; return; }

	const pathMatch = path.match(/^\/wow\/char\/([^/]+)\/([^/]+)\/(gear|talents|achievements|dungeons|progress|reputation|alts|cache)$/i);
	if (!pathMatch) return;

	const realm = decodeURIComponent(pathMatch[1]);
	const name = decodeURIComponent(pathMatch[2]);
	// The Dungeons & Raids tab used to be called Progress; old links land on it.
	const requested = pathMatch[3].toLowerCase();
	const tab = (requested === 'progress' ? 'dungeons' : requested) as CharacterTab;

	let roster = data;
	if (isForeverRealm(realm)) {
		panelView = 'forever';
		await loadForever();
		// Leave the visitor be if they have moved on while it loaded.
		if (panelView !== 'forever' || !foreverData) return;
		roster = foreverData;
	}

	const found = findCharacterMember(roster, realm, name);
	if (found) selectMember(found, tab, false);
}

function findCharacterMember(
	data: WowApiResponse,
	realm: string,
	name: string
): WowEnrichedMember | undefined {
	const realmSlug = realm.toLowerCase();
	const slug = characterSlug(name);
	const member = (data.roster?.members ?? []).find(
		(m: WowEnrichedMember) =>
			m.character?.realm?.slug?.toLowerCase() === realmSlug &&
			characterSlug(m.character?.name ?? '') === slug
	);
	if (member) return member;

	// Guild news can outlast a character's roster entry.
	for (const item of (data.activity?.activities ?? []) as WowActivityItem[]) {
		const actor = activityCharacter(item);
		if (
			!actor?.name ||
			actor.realm?.slug?.toLowerCase() !== realmSlug ||
			characterSlug(actor.name) !== slug
		) continue;
		return {
			character: { name: actor.name, realm: { slug: realmSlug } },
			rank: -1,
			active: false,
			details: null,
			achievementPoints: null,
			avatarUrl: null,
			insetUrl: null,
			mounts: null,
			pets: null,
			toys: null,
			decor: null,
			houses: null
		};
	}
}

function selectNewsCharacter(realm: string, name: string) {
	if (!wowData) return;
	const roster = editionForRealm(realm).id === 'forever' ? foreverData : wowData;
	const member = (roster && findCharacterMember(roster, realm, name)) ??
		findCharacterMember(wowData, realm, name);
	if (member) selectMember(member);
}

function showCharacterUrl(tab: CharacterTab, push = true) {
	const realm = selectedMember?.character?.realm?.slug;
	const name = selectedMember?.character?.name;
	if (realm && name) setUrl(characterPath(realm, name, tab), push);
}

function selectMember(member: WowEnrichedMember, tab: CharacterTab = 'gear', push = true) {
	selectedMember = member;
	panelView = 'character';
	currentCharTab = tab;
	showCharacterUrl(tab, push);
}

const showNews = $derived(
	panelView === 'roster' || panelView === 'forever' || panelView === 'talebound'
);

const selectedEdition = $derived(editionForRealm(selectedMember?.character?.realm?.slug).id);

const rosterMembers = $derived((wowData?.roster?.members ?? []) as WowEnrichedMember[]);

const rosterMap = $derived(
	Object.fromEntries(
		[...rosterMembers, ...(foreverData?.roster.members ?? [])].map((m) => {
			const key = `${m.character?.name?.toLowerCase()}-${m.character?.realm?.slug}`;
			return [key, { classId: m.character?.playable_class?.id }];
		})
	)
);

async function refreshRoster() {
	const response = await fetch('/api/wow?bust=true');
	const data = await response.json();
	if (!response.ok || data?.error) throw new Error(data?.message || 'Refresh failed');
	wowData = data;
}

async function refreshAll() {
	refreshing = true;
	refreshError = '';
	try {
		foreverData = await fetchGuild('/api/wow?edition=forever&bust=true');
		wowData = await fetchGuild('/api/wow?bust=true');
	} catch (err: unknown) {
		refreshError = err instanceof Error ? err.message : 'Refresh failed';
	} finally {
		refreshing = false;
	}
}
</script>

<Container className="wow-page">
	{#if loading}
		<div class="space-y-8 animate-pulse">
			<div class="relative overflow-hidden rounded border border-border-faint/60 bg-bg-deep/30 h-40"></div>

			<div class="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
				<div class="rounded border border-border-faint/60 bg-bg-deep/20 h-[680px]"></div>
				<div class="rounded border border-border-faint/60 bg-bg-deep/20 h-[680px]"></div>
			</div>

			<div class="pointer-events-none fixed inset-0 flex flex-col items-center justify-center gap-3 z-10">
				<svg class="h-10 w-10 text-orb-highlight/50" style="animation: spin 1.2s linear infinite;" viewBox="0 0 24 24" fill="none">
					<circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2" opacity="0.2"/>
					<path fill="currentColor" d="M4 12a8 8 0 018-8v2a6 6 0 00-6 6H4z" opacity="0.8"/>
				</svg>
				<p class="mb-0 text-xs font-bold uppercase tracking-widest text-orb-highlight/50">
					Querying Battle.net Armory data...
				</p>
			</div>
		</div>

	{:else if error}
		<div class="space-y-4">
			<PageHeader title="World of Warcraft" />
			<div class="rounded border border-red-500/40 bg-red-950/30 p-6 space-y-3">
				<div class="flex items-center gap-3">
					<span class="font-mono text-xl">⛔</span>
					<p class="font-semibold text-red-300 mb-0">Failed to load guild data</p>
				</div>
				<div class="rounded border border-red-500/20 bg-black/40 px-4 py-3 font-mono text-xs text-red-200/80 break-all whitespace-pre-wrap">
					{error}
				</div>
				<button
					type="button"
					class="btn-ghost rounded border border-border-faint/60 px-3 py-2 text-xs uppercase tracking-wider"
					onclick={() => { loading = true; error = ''; location.reload(); }}
				>
					Retry
				</button>
			</div>
		</div>

	{:else if wowData}
		<div class="space-y-8">
			<GuildHeader data={wowData} />

			<div class="flex flex-wrap gap-2 mb-0">
				{#each PANELS.filter(p => !HIDDEN_PANELS.has(p.id)) as panel (panel.id)}
					<button
						type="button"
						class="wow-btn"
						aria-pressed={panelView === panel.id}
						onclick={() => openPanel(panel.id)}
					>
						{panel.name}
					</button>
				{/each}
				{#if admin}
					<button
						type="button"
						class="wow-btn ml-auto"
						title={refreshError || 'Rebuild the retail and Forever rosters now'}
						disabled={refreshing || isAdminViewer()}
						onclick={refreshAll}
					>
						{refreshing ? 'Refreshing...' : refreshError ? 'Refresh failed' : 'Refresh'}
					</button>
				{/if}
			</div>

			<div class="grid grid-cols-1 gap-6 {showNews ? 'xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]' : ''}">
				<div class="h-full min-w-0">
					{#key panelView}
						<div
							class="h-full"
							in:blur={{ duration: 180, amount: 6, opacity: 0.2 }}
						>
							{#if panelView === 'roster'}
								<Roster
									guild={wowData?.guild}
									members={wowData?.roster?.members || []}
									realm={wowData?.meta?.realm || ''}
									onSelectMember={selectMember}
								/>

							{:else if panelView === 'forever'}
								{#if foreverData}
									<Roster
										edition="forever"
										guild={foreverData.guild}
										members={foreverData.roster?.members || []}
										realm={foreverData.meta?.realm || ''}
										onSelectMember={selectMember}
									/>
								{:else if foreverError}
									<div class="alert-danger">
										<span class="font-mono">⛔</span>
										<div>
											<p class="font-semibold">Failed to load the WoW: Forever roster.</p>
											<p class="opacity-80">{foreverError}</p>
										</div>
									</div>
								{:else}
									<div class="rounded border border-border-faint/60 bg-bg-deep/20 p-6">
										<p class="mb-0 text-sm uppercase tracking-wider text-orb-highlight/65">
											Loading WoW: Forever roster...
										</p>
									</div>
								{/if}

							{:else if panelView === 'talebound'}
								<Talebound
									data={taleboundData}
									loading={taleboundLoading}
									error={taleboundError}
									onSelectMember={(m) => {
										const member = wowData && findCharacterMember(wowData, m.realm, m.name);
										if (member) selectMember(member, 'achievements');
									}}
								/>

							{:else if panelView === 'character'}
								<Character
									member={selectedMember}
									allMembers={selectedEdition === 'retail'
										? rosterMembers.filter((m) => m.active !== false)
										: []}
									onSelectMember={selectMember}
									onSelectTab={(tab) => {
										currentCharTab = tab;
										showCharacterUrl(tab, false);
									}}
									initialTab={currentCharTab}
								/>

							{:else if panelView === 'cache'}
								<Cache
									fetchedAt={wowData?.meta?.fetchedAt ?? null}
									memberCount={rosterMembers.filter((m) => m.active !== false).length}
									onBack={() => openPanel('roster')}
									onRefresh={refreshRoster}
								/>

							{:else if panelView === 'neighborhood'}
								<Neighborhood
									plots={neighborhoodData?.plots || []}
									loading={neighborhoodLoading}
									error={neighborhoodError}
								/>
							{:else if panelView === 'guildstats'}
								<GuildStats
									members={wowData?.roster?.members || []}
									guild={wowData?.guild}
									onSelectMember={selectMember}
								/>
							{/if}
						</div>
					{/key}
				</div>

				{#if showNews}
					<!-- On wide screens the roster sets the row height and the news scrolls within it -->
					<div class="relative min-h-[480px]">
						<div class="xl:absolute xl:inset-0">
							<Activity {wowData} {rosterMap} onSelectCharacter={selectNewsCharacter} />
						</div>
					</div>
				{/if}
			</div>
		</div>
	{/if}
</Container>
<style>
	:global(.wow-page :not(.tabs)) {
		scrollbar-width: auto;
		scrollbar-color: color-mix(in srgb, var(--orb-highlight) 45%, transparent) rgba(0, 0, 0, 0.35);
	}

	:global(.wow-page :not(.tabs)::-webkit-scrollbar) {
		width: 12px;
		height: 12px;
	}

	:global(.wow-page :not(.tabs)::-webkit-scrollbar-thumb) {
		background-color: color-mix(in srgb, var(--orb-highlight) 45%, transparent);
		border-radius: 2px;
	}

	:global(.wow-page :not(.tabs)::-webkit-scrollbar-track) {
		background-color: rgba(0, 0, 0, 0.35);
	}

	.wow-btn {
		justify-content: center;
		min-width: 7.5rem;
		padding: 0.55rem 1.1rem;
		border: 1px solid #000;
		border-radius: 3px;
		background:
			linear-gradient(to bottom, rgba(255, 255, 255, 0.18), transparent 45%),
			linear-gradient(to bottom, #2a64a8 0%, #163f72 50%, #0c2649 100%);
		box-shadow:
			inset 0 0 0 1px var(--orb-border),
			inset 0 0 0 2px #04101f,
			inset 0 -6px 10px rgba(0, 0, 0, 0.35),
			0 1px 2px rgba(0, 0, 0, 0.8);
		color: #fff;
		font-size: 0.8rem;
		font-weight: 600;
		letter-spacing: 0.03em;
		text-shadow:
			1px 1px 0 #000,
			0 0 2px #000;
	}

	.wow-btn:hover {
		color: #fff;
		border-color: #000;
		background:
			linear-gradient(to bottom, rgba(255, 255, 255, 0.28), transparent 45%),
			linear-gradient(to bottom, #3576c2 0%, #1c4d88 50%, #0f2e57 100%);
		box-shadow:
			inset 0 0 0 1px var(--orb-border-strong),
			inset 0 0 0 2px #04101f,
			inset 0 -6px 10px rgba(0, 0, 0, 0.3),
			0 0 8px rgba(102, 204, 255, 0.35);
	}

	.wow-btn:active {
		background:
			linear-gradient(to bottom, rgba(0, 0, 0, 0.25), transparent 50%),
			linear-gradient(to bottom, #12365f 0%, #163f72 60%, #1c4d88 100%);
	}

	.wow-btn[aria-pressed='true'] {
		color: #fff;
		background:
			linear-gradient(to bottom, rgba(255, 255, 255, 0.22), transparent 45%),
			linear-gradient(to bottom, #1d4f8c 0%, #10325e 50%, #081c38 100%);
		box-shadow:
			inset 0 0 0 1px var(--orb-highlight),
			inset 0 0 0 2px #04101f,
			inset 0 0 12px rgba(102, 204, 255, 0.35),
			var(--orb-glow-highlight);
	}

	.wow-btn:disabled {
		opacity: 0.6;
	}
</style>
