<script lang="ts">
	import { untrack } from 'svelte';
	import { isAdmin } from '$lib/admin';
	import { findAlts, findMain } from '$lib/wow/alts';
	import { armoryUrl, editionForRealm, formatRealmSlug, realmSuffix } from '$lib/wow/characters';
	import { wowClassName, wowRaceName, wowClassColor, wowRankName, wowRankIcon } from '$lib/wow/format';
	import type { WowCharacterData, WowEnrichedMember, WowProgressData } from '$lib/types/wow';

	import CharacterAchievements from './Character.achievements.svelte';
	import CharacterAlts from './Character.alts.svelte';
	import CharacterGear from './Character.gear.svelte';
	import CharacterCache from './Character.cache.svelte';
	import CharacterModel from './Character.model.svelte';
	import CharacterProgress from './Character.progress.svelte';

	type CharacterTab = 'gear' | 'achievements' | 'progress' | 'alts' | 'cache';

	const SPIRIT_HEALER_DISPLAY_ID = 5233;

	let {
		member = null,
		allMembers = [],
		onSelectMember,
		onSelectTab,
		initialTab = 'gear'
	}: {
		member: WowEnrichedMember | null;
		allMembers: WowEnrichedMember[];
		onSelectMember?: (member: WowEnrichedMember) => void;
		onSelectTab?: (tab: CharacterTab) => void;
		initialTab?: CharacterTab;
	} = $props();

	// The page only renders this panel in the browser, so this can be read once up front.
	const admin = isAdmin();

	const edition = $derived(editionForRealm(member?.character?.realm?.slug));
	const features = $derived(edition.features);

	const tabs = $derived<{ id: CharacterTab; label: string; count?: () => number }[]>([
		{ id: 'gear', label: 'Gear' },
		...(features.progress
			? [
					{ id: 'achievements' as const, label: 'Achievements' },
					{ id: 'progress' as const, label: 'Progress' }
				]
			: []),
		...(features.altDetection
			? [{ id: 'alts' as const, label: 'Alts', count: () => detectedAlts.length }]
			: []),
		...(admin ? [{ id: 'cache' as const, label: 'Cache' }] : [])
	]);

	function startingTab(): CharacterTab {
		if (initialTab === 'alts' && !features.altDetection) return 'gear';
		if (initialTab === 'cache' && !admin) return 'gear';
		if ((initialTab === 'achievements' || initialTab === 'progress') && !features.progress) return 'gear';
		return initialTab;
	}

	let charData = $state<WowCharacterData | null>(null);
	let loading = $state(false);
	let error = $state('');
	let notFound = $state(false);
	let spiritHealerReady = $state(false);
	let retryCount = $state(0);
	let activeTab = $state<CharacterTab>('gear');
	let lastMemberKey = '';

	$effect(() => {
		void retryCount;
		const realm = member?.character?.realm?.slug;
		const name = member?.character?.name?.toLowerCase();
		if (!realm || !name) return;

		const memberKey = `${realm}/${name}`;
		const memberChanged = memberKey !== lastMemberKey;
		if (!memberChanged && !retryCount) return;
		lastMemberKey = memberKey;

		charData = null;
		loading = true;
		error = '';
		notFound = false;
		// Untracked: a tab change mid-load would rerun this effect and abort the request.
		if (memberChanged) {
			untrack(() => {
				activeTab = startingTab();
				if (activeTab !== initialTab) onSelectTab?.(activeTab);
			});
		}

		const ctrl = new AbortController();

		void (async () => {
			try {
				const res = await fetch(
					`/api/wow/character?realm=${encodeURIComponent(realm)}&name=${encodeURIComponent(name)}`,
					{ signal: ctrl.signal }
				);

				let data: WowCharacterData & {
					notFound?: boolean;
					error?: boolean;
					message?: string;
				};
				try {
					data = await res.json();
				} catch {
					throw new Error(`Server error (${res.status}) — response was not JSON`);
				}

				if (data?.notFound) {
					notFound = true;
				} else if (!res.ok || data?.error) {
					throw new Error(data?.message || 'Failed to load character');
				} else {
					charData = data;
				}
			} catch (err: unknown) {
				if (err instanceof Error && err.name === 'AbortError') return;
				error = err instanceof Error ? err.message : 'Unknown error';
			} finally {
				loading = false;
			}
		})();

		return () => ctrl.abort();
	});

	let progressData = $state<WowProgressData | null>(null);
	let progressKey = $state('');
	let progressLoading = $state(false);
	let progressError = $state('');
	let progressRetry = $state(0);

	$effect(() => {
		void progressRetry;
		const realm = member?.character?.realm?.slug;
		const name = member?.character?.name?.toLowerCase();
		if (!realm || !name || (activeTab !== 'achievements' && activeTab !== 'progress')) return;

		const key = `${realm}/${name}`;
		if (untrack(() => progressKey) === key && !untrack(() => progressError)) return;
		progressKey = key;
		progressData = null;
		progressLoading = true;
		progressError = '';

		const ctrl = new AbortController();
		void (async () => {
			try {
				const res = await fetch(
					`/api/wow/character/progress?realm=${encodeURIComponent(realm)}&name=${encodeURIComponent(name)}`,
					{ signal: ctrl.signal }
				);
				const data = await res.json();
				if (!res.ok || data?.error) throw new Error(data?.message || 'Failed to load progress');
				progressData = data;
			} catch (err: unknown) {
				if (err instanceof Error && err.name === 'AbortError') {
					progressKey = '';
					return;
				}
				progressError = err instanceof Error ? err.message : 'Unknown error';
			} finally {
				progressLoading = false;
			}
		})();

		return () => ctrl.abort();
	});

	const avatarUrl = $derived(
		charData?.media?.assets?.find((a) => a.key === 'avatar')?.value ??
			member?.avatarUrl ??
			null
	);

	const mountCount = $derived(member?.mounts ?? null);
	const petCount = $derived(member?.pets ?? null);
	const toyCount = $derived(member?.toys ?? null);
	const profile = $derived(charData?.profile ?? member?.details ?? null);

	const titleString = $derived(
		profile?.active_title?.display_string?.replace('{name}', member?.character?.name ?? '') ?? null
	);

    const decorCount = $derived(charData?.collections?.decor?.total ?? null);

	const lastLogin = $derived(
		(() => {
			const ts = profile?.last_login_timestamp;
			if (!ts) return null;
			return new Date(ts).toLocaleDateString('en-US', {
				year: 'numeric',
				month: 'short',
				day: 'numeric'
			});
		})()
	);

	const detectedAlts = $derived(features.altDetection ? findAlts(member, allMembers) : []);
	const mainOf = $derived(features.altDetection ? findMain(member, allMembers) : null);

	const memberRealm = $derived(member?.character?.realm?.slug ?? '');
	const memberArmoryUrl = $derived(
		memberRealm && member?.character?.name ? armoryUrl(memberRealm, member.character.name) : null
	);

	const stats = $derived([
		...(features.achievementPoints
			? [
					{
						label: 'Achievements',
						value: (profile?.achievement_points ?? member?.achievementPoints)?.toLocaleString()
					}
				]
			: []),
		{ label: 'Mounts', value: mountCount },
		{ label: 'Pets', value: petCount },
		{ label: 'Toys', value: toyCount },
		...(features.decor ? [{ label: 'Decor', value: decorCount }] : [])
	]);
</script>

<section class="space-y-4 h-full flex flex-col">
	<div class="overflow-hidden rounded border border-border-faint/60 bg-bg-deep/20 flex flex-col h-full">
		{#if loading}
			<div class="flex flex-col items-center justify-center gap-3 p-16 text-orb-highlight/40">
				<svg class="h-8 w-8 animate-spin" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
					<circle class="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
					<path class="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v2a6 6 0 00-6 6H4z"/>
				</svg>
				<span class="text-xs uppercase tracking-widest">Loading...</span>
			</div>

		{:else if error}
			<div class="flex flex-col items-center justify-center gap-4 p-12 text-center">
				<p class="mb-0 text-sm text-danger-muted">{error}</p>
				<button
					type="button"
					class="btn-primary text-xs"
					onclick={() => { error = ''; retryCount++; }}
				>Retry</button>
			</div>

        {:else if notFound}
            <div class="relative overflow-hidden flex flex-col items-center justify-center text-center flex-1 min-h-0 w-full h-full bg-black" style="min-height:700px;">
                {#if !spiritHealerReady}
                    <img
                        src="/images/wow/wow-spirit-healer-matthew-mckeown.jpg"
                        alt=""
                        class="absolute inset-0 w-full h-full object-cover object-center opacity-20"
                        style="mask-image: radial-gradient(ellipse 70% 70% at 50% 50%, black 30%, transparent 100%); -webkit-mask-image: radial-gradient(ellipse 70% 70% at 50% 50%, black 30%, transparent 100%);"
                    />
                {/if}
                <!-- Scenery only, so it never takes clicks or the scroll wheel -->
                <div class="absolute -inset-[40%] pointer-events-none opacity-25" aria-hidden="true">
                    <CharacterModel npcDisplayId={SPIRIT_HEALER_DISPLAY_ID} bind:ready={spiritHealerReady} />
                </div>
                <div class="absolute inset-0 bg-gradient-to-t from-bg-deep/90 via-transparent to-bg-deep/60"></div>

                <div class="relative z-10 flex flex-col items-center gap-3 px-8 py-12 align-middle justify-center">
                    <p class="mb-5 text-l font-bold uppercase tracking-[0.3em] text-white/60" style="text-shadow: 0 0 12px #000, 0 0 24px #000;">
                        Not Found
                    </p>

                    <p class="mb-0 text-base font-semibold text-white" style="color: {wowClassColor(member?.character?.playable_class?.id)}; text-shadow: 0 0 12px #000, 0 0 24px #000, 0 0 40px #000;">
                        {member?.character?.name ?? ''}{features.altDetection ? `-${formatRealmSlug(memberRealm)}` : ''}<br>
                        <span class="font-normal text-orb-highlight/50">
                            Level {member?.character?.level ?? '?'} {wowRaceName(member?.character?.playable_race?.id)} {wowClassName(member?.character?.playable_class?.id)}
                        </span>
                    </p>

                    <p class="mb-0 text-sm text-orb-highlight" style="text-shadow: 0 0 12px #000, 0 0 24px #000, 0 0 40px #000;">
                        We were unable to find this character on the Battle.net API.
                    </p>

                    <p class="mb-0 text-xs text-orb-highlight/80" style="text-shadow: 0 0 10px #000, 0 0 20px #000;">
                        It may no longer exist, there was an error fetching this character from battle.net,<br> or this character has not logged on in a very long time.
                    </p>

                    {#if memberArmoryUrl}
                        <a
                            href={memberArmoryUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="mt-2 text-xs text-orb-highlight/60 underline hover:text-white transition-colors"
                            style="text-shadow: 0 0 10px #000, 0 0 20px #000;"
                        >
                            Try to load on Battle.net anyways →
                        </a>
                    {/if}
                </div>
            </div>
		{:else}
			{@const classId = member?.character?.playable_class?.id}
			{@const classCol = wowClassColor(classId)}
			<div class="relative overflow-hidden" style="background: #000;">
				{#if classId}
					<img
						src="/images/wow/character_bg_{classId}.webp"
						alt=""
						class="absolute inset-0 w-full h-full object-cover object-center opacity-40 pointer-events-none"
						style="filter: blur(12px); transform: scale(1.08);"
					/>
				{/if}
				<div class="absolute inset-0" style="background: linear-gradient(135deg, {classCol}30 0%, transparent 55%), linear-gradient(to top, #000e 0%, transparent 65%), linear-gradient(to right, #000c 0%, transparent 75%);"></div>

				<div class="relative flex items-end gap-4 px-5 py-5" style="min-height: 120px; align-items: flex-end; text-shadow: 0 1px 4px rgba(0,0,0,0.9), 0 0 20px rgba(0,0,0,0.8);">
					{#if avatarUrl}
						<img
							src={avatarUrl}
							alt={member?.character?.name}
							class="h-[88px] w-[88px] flex-shrink-0 rounded border-2 border-border-faint/50 object-cover shadow-lg"
							onerror={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
						/>
					{/if}

					<div class="min-w-0 flex-1 space-y-1 pb-1">
						{#if titleString}
							<p class="mb-0 text-xs text-orb-highlight/50 italic truncate">{titleString}</p>
						{/if}

						<p class="mb-0 text-2xl font-bold leading-tight" style="color: {wowClassColor(member?.character?.playable_class?.id)}">
							{member?.character?.name ?? '—'}{#if realmSuffix(memberRealm)}<span class="text-base font-normal text-orb-highlight/40">{realmSuffix(memberRealm)}</span>{/if}
						</p>

						<p class="mb-0 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-orb-highlight/70">
							<span>Level {member?.character?.level ?? '—'}</span>
							<span class="text-orb-highlight/30">·</span>
							<span>{wowRaceName(member?.character?.playable_race?.id)}</span>
							<span class="text-orb-highlight/30">·</span>
							<img src={`/images/wow/icon_class_${member?.character?.playable_class?.id}.jpg`} alt="" class="h-4 w-4 rounded-sm" />
							{#if profile?.active_spec?.name}<span>{profile.active_spec.name}</span>{/if}
							<span>{wowClassName(member?.character?.playable_class?.id)}</span>
						</p>

						<p class="mb-0 flex items-center gap-2 flex-wrap">
							{#if profile?.equipped_item_level}
								<span class="text-lg font-bold leading-none" style="color: {classCol}; text-shadow: 0 0 12px {classCol}88;">{profile.equipped_item_level}<span class="text-xs font-normal text-orb-highlight/50 ml-0.5">ilvl</span></span>
								<span class="text-orb-highlight/20">·</span>
							{/if}
							<!-- eslint-disable-next-line svelte/no-at-html-tags -->
							<span class="text-xs text-orb-highlight/40 flex items-center gap-1">{@html wowRankIcon(member?.rank, 13, edition.rankIcons)}&nbsp;{wowRankName(member?.rank, edition.rankNames)}</span>
							{#if features.altDetection}
							<span class="text-orb-highlight/20">·</span>
							{#if mainOf}
								<span class="text-xs text-orb-highlight/40">Alt of <button type="button" class="btn-row font-medium hover:underline" style="color: {wowClassColor(mainOf.character?.playable_class?.id)}; text-shadow: none;" onclick={() => onSelectMember?.(mainOf)}>{mainOf.character?.name}</button></span>
							{:else}
								<span class="text-xs text-orb-highlight/40">Main</span>
							{/if}
							{/if}
						</p>
					</div>

					<div class="absolute top-4 right-4 flex flex-col items-end gap-1.5">
						{#if memberArmoryUrl}
							<a
								href={memberArmoryUrl}
								target="_blank"
								rel="noopener noreferrer"
								class="flex items-center gap-1.5 rounded border border-border-faint/40 bg-black/50 px-2 py-1 text-xs text-orb-highlight/70 no-underline hover:text-white hover:border-orb-highlight/60 transition-colors"
							>Armory ↗</a>
						{/if}
						{#if lastLogin}
							<span class="text-[10px] text-orb-highlight/35 bg-black/40 rounded px-1.5 py-0.5 flex flex-col items-end leading-tight">
								<span class="text-[9px] uppercase tracking-wide text-orb-highlight/25">Last Login</span>
								{lastLogin}
							</span>
						{/if}
					</div>
				</div>

				<div class="relative z-10 px-5 pt-1 pb-2">
					<div class="grid gap-2" style="grid-template-columns: repeat({stats.length}, minmax(0, 1fr)); text-shadow: 0 2px 6px rgba(0,0,0,1), 0 0 20px rgba(0,0,0,1);">
						{#each stats as stat (stat.label)}
							<div>
								<p class="field-label mb-0.5 text-[9px] uppercase tracking-[0.18em] text-orb-highlight/70">{stat.label}</p>
								<p class="mb-0 text-sm font-semibold leading-none text-orb-highlight">{stat.value ?? '—'}</p>
							</div>
						{/each}
					</div>
				</div>

                <div class="tabs relative border-t border-border-faint/30 px-5" role="tablist">
                    {#each tabs as tab (tab.id)}
                        <button
                            type="button"
                            class="tab"
                            role="tab"
                            aria-selected={activeTab === tab.id}
                            onclick={() => { activeTab = tab.id; onSelectTab?.(tab.id); }}
                        >{tab.label}{#if tab.count?.()}&nbsp;<span class="text-orb-subtle">({tab.count()})</span>{/if}</button>
                    {/each}
                </div>
			</div>

            {#if activeTab === 'gear'}
                <CharacterGear {charData} {classId} {edition} />
            {/if}

            {#if activeTab === 'achievements' || activeTab === 'progress'}
                {#if progressLoading}
                    <p class="p-5 mb-0 text-xs uppercase tracking-widest text-orb-subtle">Loading...</p>
                {:else if progressError}
                    <div class="flex flex-col items-start gap-3 p-5">
                        <p class="mb-0 text-sm text-danger-muted">{progressError}</p>
                        <button type="button" class="btn-primary text-xs" onclick={() => progressRetry++}>Retry</button>
                    </div>
                {:else if progressData}
                    {#if activeTab === 'achievements'}
                        <CharacterAchievements achievements={progressData.achievements} realm={memberRealm} name={member?.character?.name?.toLowerCase() ?? ''} />
                    {:else}
                        <CharacterProgress progress={progressData} />
                    {/if}
                {/if}
            {/if}

            {#if activeTab === 'alts'}
                <CharacterAlts {detectedAlts} {onSelectMember} />
            {/if}

            {#if activeTab === 'cache' && admin}
                <CharacterCache {charData} member={member} onRefreshed={() => retryCount++} />
            {/if}
		{/if}
	</div>
</section>