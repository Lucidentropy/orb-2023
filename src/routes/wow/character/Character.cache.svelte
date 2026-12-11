<script lang="ts">
    import { onMount } from 'svelte';
    import { isAdminViewer } from '$lib/admin';
    import { formatRealmSlug } from '$lib/wow/characters';
    import type { WowEnrichedMember, WowCharData, WowSectionCache } from '$lib/types/wow';

    let {
        charData,
        member,
        onRefreshed,
    }: {
        charData: WowCharData | null;
        member: WowEnrichedMember | null;
        onRefreshed?: () => void;
    } = $props();

    let refreshing = $state(false);
    let refreshError = $state('');

    async function refreshCharacter() {
        const realm = charData?.meta?.realm;
        const name  = charData?.meta?.name;
        if (!realm || !name) return;

        refreshing = true;
        refreshError = '';
        try {
            const res = await fetch(
                `/api/wow/character/refresh?realm=${encodeURIComponent(realm)}&name=${encodeURIComponent(name)}`,
                { method: 'POST' }
            );
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.message ?? 'Refresh failed');
            onRefreshed?.();
        } catch (err: unknown) {
            refreshError = err instanceof Error ? err.message : 'Unknown error';
        } finally {
            refreshing = false;
        }
    }

    const LABELS: Record<string, string> = {
        profile: 'Profile', specializations: 'Specs', equipment: 'Equipment', media: 'Media',
        mounts: 'Mounts', pets: 'Pets', toys: 'Toys',
        decor: 'Decor', achievements: 'Achievements', raids: 'Raids', dungeons: 'Dungeons',
        'mythic-keystone': 'Mythic+', 'mythic-keystone-season': 'Mythic+ Season', reputations: 'Reputation',
    };

    let sections = $state<WowSectionCache[]>([]);
    let loading = $state(true);
    let error = $state('');

    const realmName = $derived(
        member?.character?.realm?.name ?? (formatRealmSlug(charData?.meta?.realm) || '—')
    );

    onMount(async () => {
        const realm = charData?.meta?.realm;
        const name  = charData?.meta?.name;
        if (!realm || !name) { loading = false; error = 'Missing character info'; return; }

        try {
            const res = await fetch(`/api/wow/character/cache?realm=${encodeURIComponent(realm)}&name=${encodeURIComponent(name)}`);
            const data = await res.json();
            if (!res.ok || data.error) throw new Error(data.message ?? 'Failed');
            sections = data.sections;
        } catch (err: unknown) {
            error = err instanceof Error ? err.message : 'Unknown error';
        } finally {
            loading = false;
        }
    });

    function formatDate(ts: string | null) {
        if (!ts) return null;
        return new Date(ts).toLocaleString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric',
            hour: 'numeric', minute: '2-digit'
        });
    }

    function ageLabel(ts: string | null) {
        if (!ts) return null;
        const ms = Date.now() - new Date(ts).getTime();
        const mins = Math.floor(ms / 60000);
        if (mins < 60) return `${mins}m ago`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h ago`;
        return `${Math.floor(hrs / 24)}d ago`;
    }

    function timeUntil(ts: string | null) {
        if (!ts) return null;
        const ms = new Date(ts).getTime() - Date.now();
        if (ms <= 0) return 'expired';
        const mins = Math.floor(ms / 60000);
        if (mins < 60) return `${mins}m`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h`;
        return `${Math.floor(hrs / 24)}d`;
    }

    function formatBytes(bytes: number | null | undefined) {
        if (!bytes) return null;
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }
</script>

<div class="p-5 space-y-4">
    <div class="flex items-start justify-between">
        <div>
            <p class="section-label mb-1">Cache Status</p>
            <p class="mb-0 text-xs" style="color: var(--orb-highlight)">
                {member?.character?.name} — {realmName}
            </p>
        </div>
    </div>

    {#if loading}
        <div class="py-8 text-center text-xs uppercase tracking-widest" style="color: var(--orb-highlight)">Querying cache...</div>

    {:else if error}
        <div class="alert-danger text-xs">{error}</div>

    {:else}
        <div class="space-y-1">
            {#each sections as s (s.section)}
                <div class="flex items-center justify-between gap-4 rounded border border-border-faint/20 bg-black/20 px-4 py-3">
                    <span class="font-mono text-xs uppercase tracking-widest w-28 shrink-0" style="color: var(--orb-highlight)">
                        {LABELS[s.section] ?? s.section}
                    </span>

                    {#if s.fetchedAt}
                        <div class="flex-1 text-right">
                            <p class="mb-0 text-xs" style="color: var(--orb-highlight)">{formatDate(s.fetchedAt)}</p>
                            <p class="mb-0 text-[11px] text-white">{ageLabel(s.fetchedAt)}</p>
                        </div>
                        <div class="shrink-0 text-right w-16">
                            <p class="mb-0 text-xs font-mono" style="color: var(--background-400)">{formatBytes(s.sizeBytes)}</p>
                        </div>
                        <div class="shrink-0 text-right w-20">
                            {#if s.stale}
                                <span class="badge-warning">stale</span>
                            {:else}
                                <p class="mb-0 text-[10px]" style="color: var(--background-400)">expires</p>
                                <p class="mb-0 text-xs" style="color: var(--orb-success)">{timeUntil(s.expiresAt)}</p>
                            {/if}
                        </div>
                    {:else}
                        <div class="flex-1"></div>
                        <span class="text-xs italic" style="color: var(--background-500)">not cached</span>
                    {/if}
                </div>
            {/each}
        </div>
    {/if}

    <div class="flex flex-wrap items-center justify-end gap-3 pt-2">
        {#if refreshError}
            <p class="mb-0 text-xs text-danger-muted">{refreshError}</p>
        {/if}
        <button
            type="button"
            class="btn-ghost rounded border border-border-faint/60 bg-bg-deep/40 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-orb-highlight transition hover:border-orb-highlight/60 hover:bg-bg-deep/70 disabled:opacity-50"
            disabled={refreshing || !charData?.meta || isAdminViewer()}
            onclick={refreshCharacter}
        >
            {refreshing ? 'Refreshing...' : 'Refresh this character'}
        </button>
    </div>
</div>
