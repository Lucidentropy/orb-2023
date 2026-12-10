// lib/server/wow/activity.ts
import { sql, type Query } from '$lib/server/db';
import { INTERVAL } from '$lib/apiConfig';
import { wowCacheEntry } from '$lib/server/cacheHandler';
import { WOW_EDITIONS } from '$lib/data/wow/editions';
import { activityTimestamp } from '$lib/wow/activity';
import { characterSlug } from '$lib/wow/characters';
import { region, TTL, getAccessToken, cachedFetch, guildUrl, apiQuery } from './blizzard';
import type { WowActivityItem, WowActivityResponse } from '$lib/types/wow';

const { realmSlug, guildSlug } = WOW_EDITIONS.retail;

const MIN_BUST_AGE = INTERVAL.wowMinActivityBust;

function eventKey(item: WowActivityItem): string {
    const ts = activityTimestamp(item) ?? 0;
    if (item.character_joined_guild) {
        const { edition, snapshot_date, character } = item.character_joined_guild;
        const identity = character.id == null ? characterSlug(character.name) : `id:${character.id}`;
        return `join:${edition}:${snapshot_date}:${character.realm.slug}:${identity}`;
    }
    if (item.character_achievement) {
        const c = item.character_achievement.character;
        return `ach:${ts}:${c?.name ?? ''}:${c?.realm?.slug ?? ''}:${item.character_achievement.achievement?.id ?? ''}`;
    }
    if (item.guild_achievement) {
        return `gach:${ts}:${item.guild_achievement.achievement?.id ?? ''}`;
    }
    if (item.encounter_completed) {
        return `enc:${ts}:${item.encounter_completed.encounter?.name ?? ''}`;
    }
    if (item.character_level_up) {
        const c = item.character_level_up.character;
        return `lvl:${ts}:${c?.name ?? ''}:${c?.realm?.slug ?? ''}:${item.character_level_up.level ?? ''}`;
    }
    if (item.item_looted) {
        const c = item.item_looted.character;
        return `loot:${ts}:${c?.name ?? ''}:${c?.realm?.slug ?? ''}:${item.item_looted.item?.name ?? ''}`;
    }
    return `misc:${ts}:${JSON.stringify(item).slice(0, 200)}`;
}

export async function persistActivity(activities: WowActivityItem[], query: Query = sql): Promise<number> {
    const items = activities.filter((item) => item && typeof item === 'object');
    if (!items.length) return 0;
    const timestamp = (item: WowActivityItem) => {
        const ts = activityTimestamp(item);
        return ts ? new Date(ts).toISOString() : null;
    };
    // Typed as text first: sent as jsonb, postgres.js would encode each string again.
    const result = await query`
        INSERT INTO wow_activity (event_key, event_ts, data)
        SELECT * FROM unnest(
            ${items.map(eventKey)}::text[],
            ${items.map(timestamp)}::timestamptz[],
            ${items.map((item) => JSON.stringify(item))}::text[]::jsonb[]
        )
        ON CONFLICT (event_key) DO NOTHING
    `;
    return result.count;
}

export async function getStoredActivity(limit = 200): Promise<WowActivityItem[]> {
    try {
        const rows = await sql<{ data: WowActivityItem }[]>`
            SELECT data FROM (
                SELECT data, event_ts FROM wow_activity WHERE event_key LIKE 'join:%'
                UNION ALL
                (SELECT data, event_ts FROM wow_activity WHERE event_key NOT LIKE 'join:%'
                 ORDER BY event_ts DESC NULLS LAST LIMIT ${limit})
            ) AS news
            ORDER BY event_ts DESC NULLS LAST
        `;
        return rows.map((r) => r.data);
    } catch (err) {
        console.error('[wowActivity] read failed:', err);
        return [];
    }
}

/** Stored guild news, after saving Blizzard's latest feed if the cached copy has expired. */
export async function refreshAndGetActivity(bust = false, immediate = false): Promise<WowActivityItem[]> {
    try {
        const key = ['activity', region, realmSlug, guildSlug];
        const entry = await wowCacheEntry(key);
        const age = entry ? Date.now() - entry.fetchedAt.getTime() : Infinity;
        // A fresh feed has already been saved, so there is nothing new to insert.
        if (!immediate && age <= TTL.activity && !(bust && age >= MIN_BUST_AGE)) return getStoredActivity();

        const accessToken = await getAccessToken();
        const data = await cachedFetch<WowActivityResponse>(
            key,
            TTL.activity,
            `${guildUrl('retail')}/activity?${apiQuery('profile')}`,
            accessToken, true
        );
        await persistActivity((data?.activities ?? []) as WowActivityItem[])
            .catch((err) => console.error('[wowActivity] insert failed:', err));
    } catch (err) {
        if (immediate) throw err;
        console.error('[wowActivity] refresh failed:', err);
    }
    return getStoredActivity();
}
