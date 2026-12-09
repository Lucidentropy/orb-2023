<script lang="ts">
	import { untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { isAdmin } from '$lib/admin';
	import { max_level } from '$lib/data/wow/editions';
	import { findAlts, findMain } from '$lib/wow/alts';
	import { armoryUrl, editionForRealm, formatRealmSlug, realmSuffix } from '$lib/wow/characters';
	import { wowClassName, wowRaceName, wowClassColor, wowRankName, wowRankIcon } from '$lib/wow/format';
	import type { WowCharacterData, WowEnrichedMember, WowProgressData, WowCharacterTab as CharacterTab } from '$lib/types/wow';

	import CharacterAchievements from './Character.achievements.svelte';
	import CharacterAlts from './Character.alts.svelte';
	import CharacterGear from './Character.gear.svelte';
	import CharacterCache from './Character.cache.svelte';
	import CharacterModel from './Character.model.svelte';
	import CharacterProgress from './Character.progress.svelte';
	import CharacterReputation from './Character.reputation.svelte';
	import CharacterSheet from './Character.sheet.svelte';
	import CharacterBars from './Character.bars.svelte';
	import CharacterTalents from './Character.talents.svelte';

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
	let activeTab = $state<CharacterTab>('gear');

	// These tabs take the whole viewer on wide screens, with the info panel out of the way.
	const wideTab = $derived(
		activeTab === 'talents' || activeTab === 'dungeons' || activeTab === 'achievements'
	);

	const tabs = $derived<{ id: CharacterTab; label: string; count?: () => number }[]>([
		{ id: 'gear', label: 'Gear' },
		...(features.progress
			? [
					{ id: 'talents' as const, label: 'Talents' },
					{ id: 'achievements' as const, label: 'Achievements' },
					{ id: 'dungeons' as const, label: 'Dungeons & Raids' }
				]
			: []),
		{ id: 'reputation', label: 'Reputation' },
		...(features.altDetection
			? [{ id: 'alts' as const, label: 'Alts', count: () => detectedAlts.length }]
			: []),
		...(admin ? [{ id: 'cache' as const, label: 'Cache' }] : [])
	]);

	function startingTab(): CharacterTab {
		if (initialTab === 'alts' && !features.altDetection) return 'gear';
		if (initialTab === 'cache' && !admin) return 'gear';
		if (['talents', 'achievements', 'dungeons'].includes(initialTab) && !features.progress) return 'gear';
		return initialTab;
	}

	let charData = $state<WowCharacterData | null>(null);
	let loading = $state(false);
	let error = $state('');
	let notFound = $state(false);
	let spiritHealerReady = $state(false);
	let retryCount = $state(0);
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
		if (!realm || !name || (activeTab !== 'achievements' && activeTab !== 'dungeons')) return;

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

	let loadoutCode = $state<string | null>(null);
	let copiedLoadout = $state(false);

	async function copyLoadout() {
		if (!loadoutCode) return;
		await navigator.clipboard.writeText(loadoutCode);
		copiedLoadout = true;
		setTimeout(() => (copiedLoadout = false), 1500);
	}

	const profile = $derived(charData?.profile ?? member?.details ?? null);
	const level = $derived(member?.character?.level ?? profile?.level);
	const hasGuildRank = $derived(member != null && member.rank >= 0);
	// Below max level the hex shows the character's level, since item level means little while levelling.
	const showsLevel = $derived(
		!(features.itemLevel && profile?.equipped_item_level) || (level ?? 0) < max_level
	);

	const mountCount = $derived(charData?.collections?.mounts?.total ?? member?.mounts ?? null);
	const petCount = $derived(member?.pets ?? null);
	const toyCount = $derived(member?.toys ?? null);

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
		{ label: 'Mounts', value: mountCount?.toLocaleString() },
		{ label: 'Pets', value: petCount?.toLocaleString() },
		{ label: 'Toys', value: toyCount?.toLocaleString() },
		...(features.decor ? [{ label: 'Decor', value: decorCount?.toLocaleString() }] : []),
		...(features.altDetection
			? [{ label: 'Alts', value: detectedAlts.length.toLocaleString() }]
			: [])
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
                <div class="absolute -inset-[40%] translate-y-[7%] pointer-events-none opacity-25" aria-hidden="true">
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
			{@const classId = member?.character?.playable_class?.id ?? profile?.playable_class?.id}
			{@const classCol = wowClassColor(classId)}
			<div class="stage relative flex flex-1 flex-col overflow-hidden bg-black" style="--class-color: {classCol};">
				{#if classId}
					<img
						src="/images/wow/character_bg_{classId}.webp"
						alt=""
						class="stage-bg absolute inset-0 h-full w-full object-cover object-center pointer-events-none"
					/>
				{/if}
				<div class="stage-shade absolute inset-0 pointer-events-none"></div>

				<div class="tabs relative z-20 items-center border-b border-border-faint/30 bg-black/50 px-5" role="tablist">
					<span class="mr-3 shrink-0 border-r border-border-faint/40 pr-4 text-sm font-bold" style="color: {classCol};">{member?.character?.name ?? '—'}</span>
					{#each tabs as tab (tab.id)}
						<button
							type="button"
							class="tab"
							role="tab"
							aria-selected={activeTab === tab.id}
							onclick={() => { activeTab = tab.id; onSelectTab?.(tab.id); }}
						>{tab.label}{#if tab.count?.()}&nbsp;<span class="text-orb-subtle">({tab.count()})</span>{/if}</button>
					{/each}
					{#if activeTab === 'talents' && loadoutCode}
						<div class="ml-auto flex shrink-0 items-center gap-2 pl-3">
							<button type="button" class="btn-ghost btn-sm" onclick={copyLoadout}>{copiedLoadout ? 'Copied' : 'Copy loadout code'}</button>
							<a
								href="https://www.wowhead.com/talent-calc/blizzard/{loadoutCode}"
								target="_blank"
								rel="noopener noreferrer"
								class="btn-ghost btn-sm no-underline">Wowhead ↗</a
							>
						</div>
					{/if}
				</div>

				<div class="relative grid flex-1 lg:grid-cols-[minmax(0,1fr)_var(--aside-w)]">
					<div class="min-w-0">
						<CharacterGear {charData} {edition} panel={activeTab === 'gear' ? undefined : tabPanel} panelWide={wideTab} />
					</div>

					<aside class="info relative z-10 order-first flex flex-col gap-5 border-border-faint/30 p-5 lg:order-none lg:border-l lg:p-6" class:tucked={wideTab}>
						<div class="space-y-1">
							{#if titleString}
								<p class="mb-0 truncate text-sm italic text-orb-muted">{titleString}</p>
							{/if}
							<p class="char-name mb-0 text-4xl font-bold leading-tight break-words" style="color: {classCol};">
								{member?.character?.name ?? '—'}{#if realmSuffix(memberRealm)}<span class="text-lg font-normal text-orb-subtle">{realmSuffix(memberRealm)}</span>{/if}
							</p>
							<p class="mb-0 flex flex-wrap items-center gap-x-1.5 text-sm text-orb-highlight">
								{#if features.altDetection && hasGuildRank}
									<span>
										{#if mainOf}
											Alt of <button type="button" class="btn-row font-medium hover:underline" style="color: {wowClassColor(mainOf.character?.playable_class?.id)};" onclick={() => onSelectMember?.(mainOf)}>{mainOf.character?.name}</button>
										{:else}
											Main
										{/if}
									</span>
									<span class="text-orb-subtle">·</span>
								{/if}
								<span>{wowRaceName(member?.character?.playable_race?.id ?? profile?.playable_race?.id)}</span>
								{#if hasGuildRank}
									<span class="text-orb-subtle">·</span>
									<!-- eslint-disable-next-line svelte/no-at-html-tags -->
									<span class="flex items-center gap-1">{@html wowRankIcon(member?.rank, 14, edition.rankIcons)}{wowRankName(member?.rank, edition.rankNames)}</span>
								{/if}
							</p>
						</div>

						<div class="flex items-center gap-4">
							<div class="ilvl-hex shrink-0" title={showsLevel ? 'Level' : 'Item level'}>
								<span class="flex flex-col items-center leading-none">
									<span class="hex-number text-2xl font-bold text-white tabular-nums">
										{showsLevel ? (level ?? '—') : profile?.equipped_item_level}
									</span>
									{#if showsLevel}
										<span class="hex-caption uppercase tracking-wider text-orb-muted">Level</span>
									{/if}
								</span>
							</div>
							<div class="min-w-0 flex-1">
								<CharacterBars statistics={charData?.statistics} />
							</div>
						</div>

						<p class="-mb-2 flex flex-wrap items-center gap-x-1.5 text-sm">
							<img src={`/images/wow/icon_class_${classId}.jpg`} alt="" class="h-4 w-4 rounded-sm" />
							{#if charData?.heroSpec && features.progress}
								<button
									type="button"
									class="hero-spec btn-row hover:underline"
									title="View talents"
									onclick={() => { activeTab = 'talents'; onSelectTab?.('talents'); }}
								>{charData.heroSpec}</button>
							{/if}
							<span style="color: {classCol};">
								{#if profile?.active_spec?.name}{profile.active_spec.name}{/if}
								{wowClassName(classId)}
							</span>
						</p>

						<CharacterSheet
							statistics={charData?.statistics}
							profile={charData?.profile}
							heroSpec={charData?.heroSpec}
							mastery={charData?.mastery}
						/>

						<dl class="mb-0 flex flex-wrap gap-x-5 gap-y-3 border-t border-border-faint/30 pt-4">
							{#each stats as stat (stat.label)}
								<div>
									<dt class="text-xs uppercase tracking-wider text-orb-subtle">{stat.label}</dt>
									<dd class="mb-0 text-sm font-semibold text-orb-highlight tabular-nums">{stat.value ?? '—'}</dd>
								</div>
							{/each}
						</dl>

						<div class="mt-auto flex items-end justify-between gap-3">
							{#if lastLogin}
								<p class="mb-0 text-xs text-orb-subtle leading-tight">
									<span class="uppercase tracking-wide">Last login</span><br />
									<span class="text-orb-muted">{lastLogin}</span>
								</p>
							{/if}
							{#if memberArmoryUrl}
								<a
									href={memberArmoryUrl}
									target="_blank"
									rel="noopener noreferrer"
									class="btn-ghost btn-sm ml-auto no-underline"
								>Armory ↗</a>
							{/if}
						</div>
					</aside>
				</div>
			</div>

			{#snippet tabPanel()}
				{#key activeTab}
				<div class="h-full" in:fade={{ duration: 250 }}>
				{#if activeTab === 'achievements' || activeTab === 'dungeons'}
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
				{:else if activeTab === 'talents'}
					<CharacterTalents realm={memberRealm} name={member?.character?.name?.toLowerCase() ?? ''} bind:loadoutCode />
				{:else if activeTab === 'reputation'}
					<CharacterReputation realm={memberRealm} name={member?.character?.slug ?? member?.character?.name ?? ''} />
				{:else if activeTab === 'alts'}
					<CharacterAlts {detectedAlts} {onSelectMember} />
				{:else if activeTab === 'cache' && admin}
					<CharacterCache {charData} member={member} onRefreshed={() => retryCount++} />
				{/if}
				</div>
				{/key}
			{/snippet}
		{/if}
	</div>
</section>

<style>
	.stage {
		--aside-w: 20rem;
	}

	@media (min-width: 80rem) {
		.stage {
			--aside-w: 23rem;
		}
	}

	.stage-bg {
		opacity: 0.45;
		filter: blur(10px) saturate(1.1);
		transform: scale(1.06);
	}

	.stage-shade {
		background:
			radial-gradient(ellipse 75% 75% at 50% 55%, transparent 0%, rgba(0, 0, 0, 0.55) 70%, rgba(0, 0, 0, 0.85) 100%),
			linear-gradient(135deg, color-mix(in srgb, var(--class-color) 18%, transparent) 0%, transparent 45%),
			linear-gradient(to top, rgba(0, 0, 0, 0.8) 0%, transparent 30%);
	}

	.info {
		transition:
			opacity 250ms ease,
			visibility 0s;
		background: linear-gradient(to right, rgba(0, 0, 0, 0.15) 0%, rgba(0, 0, 0, 0.55) 35%, rgba(0, 0, 0, 0.6) 100%);
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
	}

	/* The talents panel spans the whole viewer on wide screens, so the info panel steps aside */
	@media (min-width: 64rem) {
		.info.tucked {
			opacity: 0;
			visibility: hidden;
			transition:
				opacity 250ms ease,
				visibility 0s 250ms;
		}
	}

	.hero-spec {
		color: #f4c33f;
	}

	.char-name {
		text-shadow:
			0 2px 6px rgba(0, 0, 0, 0.9),
			0 0 24px color-mix(in srgb, var(--class-color) 35%, transparent);
	}

	/* Item level badge: a hexagon edged in the class color */
	.ilvl-hex {
		display: grid;
		place-items: center;
		width: 4.75rem;
		height: 5.25rem;
		clip-path: polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%);
		background: var(--class-color);
		position: relative;
	}

	.ilvl-hex::before {
		content: '';
		position: absolute;
		inset: 2px;
		clip-path: inherit;
		background:
			radial-gradient(circle at 50% 30%, color-mix(in srgb, var(--class-color) 45%, #000) 0%, #05070c 75%);
	}

	.ilvl-hex > span {
		position: relative;
	}

	.hex-number {
		text-shadow:
			0 2px 3px rgba(0, 0, 0, 0.9),
			0 0 8px rgba(0, 0, 0, 0.6);
	}

	/* A step below text-xs, the smallest size the site uses, as the hex leaves little room */
	.hex-caption {
		margin-top: 1px;
		font-size: 0.625rem;
	}
</style>
