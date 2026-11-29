<script lang="ts">
import { onMount } from 'svelte';
import { blur } from 'svelte/transition';

import type { WowEnrichedMember, WowApiResponse } from '$lib/types/wow';

import Container from '$lib/ThemeHandler.svelte';
import { isAdmin } from '$lib/admin';
import { characterPath, characterSlug, editionForRealm, isForeverRealm } from '$lib/wow/characters';

import Roster from './panels/Roster.svelte';
import Cache from './panels/Cache.svelte';
import Activity from './panels/Activity.svelte';
import Neighborhood from './panels/Neighborhood.svelte';
import GuildStats from './panels/GuildStats.svelte';
import GuildHeader from './panels/GuildHeader.svelte';
import Character from './character/Character.svelte';

import type { PageData } from './$types';

let { data: pageData }: { data: PageData } = $props();

type PanelView = 'roster' | 'forever' | 'character' | 'cache' | 'neighborhood' | 'guildstats';
type CharacterTab = 'gear' | 'alts' | 'cache';

const PANELS: { id: PanelView; name: string; url: string }[] = [
	{ id: 'roster',       name: 'Roster',      url: '/wow' },
	{ id: 'forever',      name: 'WoW: Forever', url: '/wow/forever' },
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

let neighborhoodData = $state<{ plots: unknown[] } | null>(null);
let neighborhoodLoading = $state(false);
let neighborhoodError = $state('');

let admin = $state(false);
let refreshing = $state(false);
let refreshError = $state('');

onMount(() => {
	admin = isAdmin();
});

onMount(() => {
	const handler = (e: PromiseRejectionEvent) => { e.preventDefault(); };
	window.addEventListener('unhandledrejection', handler);
	return () => window.removeEventListener('unhandledrejection', handler);
});

onMount(async () => {
	const url = new URL(window.location.href);
	const panel = url.searchParams.get('panel');
	const char = url.searchParams.get('char');
	if (char) {
		const parts = char.split('/');
		const realm = parts[0] ?? '';
		const name = parts[1] ?? '';
		const tab = parts[2] ?? 'gear';
		if (realm && name) window.history.replaceState({}, '', `/wow/char/${realm}/${name}/${tab}`);
	} else if (panel) {
		const panelMap: Record<string, string> = {
			roster: '/wow',
			forever: '/wow/forever',
			neighborhood: '/wow/neighborhood',
			guildstats: '/wow/guildstats',
			cache: '/wow/cache',
		};
		const target = panelMap[panel];
		if (target) window.history.replaceState({}, '', target);
	}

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

async function openPanel(view: PanelView) {
	panelView = view;

	if (view === 'roster') {
		selectedMember = null;
		window.history.replaceState({}, '', '/wow');
		return;
	}

	const panel = PANELS.find(p => p.id === view);
	if (panel) window.history.replaceState({}, '', panel.url);

	if (view === 'forever') {
		selectedMember = null;
		await loadForever();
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

	if (path.startsWith('/wow/forever')) { openPanel('forever'); return; }
	if (path.startsWith('/wow/neighborhood')) { openPanel('neighborhood'); return; }
	if (path.startsWith('/wow/guildstats')) { panelView = 'guildstats'; return; }
	if (path.startsWith('/wow/cache')) { panelView = 'cache'; return; }

	const pathMatch = path.match(/^\/wow\/char\/([^/]+)\/([^/]+)\/(gear|alts|cache)$/i);
	if (!pathMatch) return;

	const realm = decodeURIComponent(pathMatch[1]);
	const slug = characterSlug(decodeURIComponent(pathMatch[2]));
	const tab = pathMatch[3].toLowerCase() as CharacterTab;

	let roster = data;
	if (isForeverRealm(realm)) {
		panelView = 'forever';
		await loadForever();
		// Leave the visitor be if they have moved on while it loaded.
		if (panelView !== 'forever' || !foreverData) return;
		roster = foreverData;
	}

	const found = (roster?.roster?.members ?? []).find(
		(m: WowEnrichedMember) =>
			m.character?.realm?.slug?.toLowerCase() === realm.toLowerCase() &&
			characterSlug(m.character?.name ?? '') === slug
	);

	if (found) selectMember(found, tab);
}

function showCharacterUrl(tab: CharacterTab) {
	const realm = selectedMember?.character?.realm?.slug;
	const name = selectedMember?.character?.name;
	if (realm && name) window.history.replaceState({}, '', characterPath(realm, name, tab));
}

function selectMember(member: WowEnrichedMember, tab: CharacterTab = 'gear') {
	selectedMember = member;
	panelView = 'character';
	currentCharTab = tab;
	showCharacterUrl(tab);
}

const selectedEdition = $derived(editionForRealm(selectedMember?.character?.realm?.slug).id);

const rosterMembers = $derived((wowData?.roster?.members ?? []) as WowEnrichedMember[]);

const rosterMap = $derived(
	Object.fromEntries(
		rosterMembers.map((m) => {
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
		const [retail, forever] = await Promise.all([
			fetchGuild('/api/wow?bust=true'),
			fetchGuild('/api/wow?edition=forever&bust=true')
		]);
		wowData = retail;
		foreverData = forever;
	} catch (err: unknown) {
		refreshError = err instanceof Error ? err.message : 'Refresh failed';
	} finally {
		refreshing = false;
	}
}
</script>

<svelte:head>
	<title>Orb - World of Warcraft</title>
	{#if pageData.embed}
		<meta name="description" content={pageData.embed.description} />
		<meta property="og:site_name" content="Orb - World of Warcraft" />
		<meta property="og:type" content="profile" />
		<meta property="og:title" content={pageData.embed.title} />
		<meta property="og:description" content={pageData.embed.description} />
		<!-- "summary" keeps the image as a small square beside the text -->
		<meta name="twitter:card" content="summary" />
		<meta name="theme-color" content={pageData.embed.color} />
		{#if pageData.embed.image}
			<meta property="og:image" content={pageData.embed.image} />
		{/if}
	{:else}
		<meta name="description" content="World of Warcraft guild page for Orb." />
	{/if}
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

<Container>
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
			<h1>World of Warcraft</h1>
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
						class={`btn-ghost rounded border px-3 py-2 text-xs font-semibold uppercase tracking-wider transition
							${panelView === panel.id
								? 'border-white/70 bg-bg-deep/70 text-white'
								: 'border-border-faint/60 bg-bg-deep/40 text-orb-highlight hover:border-orb-highlight/60 hover:bg-bg-deep/70'}`}
						onclick={() => openPanel(panel.id)}
					>
						{panel.name}
					</button>
				{/each}
				{#if admin}
					<button
						type="button"
						class="btn-ghost ml-auto rounded border border-border-faint/60 bg-bg-deep/40 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-orb-highlight transition hover:border-orb-highlight/60 hover:bg-bg-deep/70 disabled:opacity-50"
						title={refreshError || 'Rebuild the retail and Forever rosters now'}
						disabled={refreshing}
						onclick={refreshAll}
					>
						{refreshing ? 'Refreshing...' : refreshError ? 'Refresh failed' : 'Refresh'}
					</button>
				{/if}
			</div>

			<div class="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-stretch">
				<div class="h-full">
					{#key panelView}
						<div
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

							{:else if panelView === 'character'}
								<Character
									member={selectedMember}
									allMembers={selectedEdition === 'retail'
										? rosterMembers.filter((m) => m.active !== false)
										: []}
									onSelectMember={selectMember}
									onSelectTab={(tab) => {
										currentCharTab = tab;
										showCharacterUrl(tab);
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
									onBack={() => openPanel('roster')}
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

				<div class="h-full">
					<Activity wowData={wowData} rosterMap={rosterMap} onSelectMember={selectMember}/>
				</div>
			</div>
		</div>
	{/if}
</Container>