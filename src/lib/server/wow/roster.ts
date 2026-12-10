// lib/server/wow/roster.ts
// Builds the enriched guild roster for each edition and keeps one snapshot per day.
import { WOW_EDITIONS } from '$lib/data/wow/editions';
import { wowCacheEntry, wowCacheFetch } from '$lib/server/cacheHandler';
import { sql } from '$lib/server/db';
import { INTERVAL, BATCH } from '$lib/apiConfig';
import { detectMains } from '$lib/wow/alts';
import { characterSlug } from '$lib/wow/characters';
import {
    region,
    locale,
    TTL,
    apiQuery,
    getAccessToken,
    cachedFetch,
    batchedMap,
    charBaseUrl,
    profileNs,
    guildUrl
} from './blizzard';
import { fetchProfile } from './character';

import type {
    WowEdition,
    WowRosterMember,
    WowEnrichedMember,
    WowMediaResponse,
    WowCollectionResponse,
    WowGuildResponse,
    WowRosterResponse,
    WowApiResponse
} from '$lib/types/wow';

const MIN_LEVEL_MAIN = 80;
const CHARACTER_BATCH_SIZE = BATCH.wowCharacters;
const SNAPSHOT_TTL = TTL.rosterSnapshot;
const MIN_REBUILD_INTERVAL = INTERVAL.wowMinRosterRebuild;

/** Calendar date in the timezone the daily refresh follows. */
export function dayStamp(date = new Date()): string {
    return date.toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
}

// The highest member of each rank per realm, who also get their mounts counted.
function detectCollectionCandidates(members: WowEnrichedMember[]): Set<number> {
    const byRealm = new Map<string, WowEnrichedMember[]>();
    for (const m of members) {
        if ((m.character?.level ?? 0) < MIN_LEVEL_MAIN) continue;
        const key = m.character?.realm?.slug ?? 'unknown';
        if (!byRealm.has(key)) byRealm.set(key, []);
        byRealm.get(key)!.push(m);
    }
    const candidateIds = new Set<number>();
    for (const group of byRealm.values()) {
        group.sort((a, b) => {
            const rankDiff = (a.rank ?? 99) - (b.rank ?? 99);
            if (rankDiff !== 0) return rankDiff;
            const lvlDiff = (b.character?.level ?? 0) - (a.character?.level ?? 0);
            if (lvlDiff !== 0) return lvlDiff;
            return (b.details?.equipped_item_level ?? -1) - (a.details?.equipped_item_level ?? -1);
        });
        const seenRanks = new Set<number>();
        for (const m of group) {
            const rank = m.rank ?? 99;
            if (!seenRanks.has(rank)) {
                seenRanks.add(rank);
                const id = m.character?.id;
                if (id != null) candidateIds.add(id);
            }
        }
    }
    return candidateIds;
}

// Forever rosters carry no realm and give first and last names separately.
function normalizeMember(edition: WowEdition, member: WowRosterMember): WowRosterMember {
    if (edition !== 'forever') return member;
    const { character } = member;
    const name = [character.name, character.surname].filter(Boolean).join(' ');
    return {
        ...member,
        character: {
            ...character,
            name,
            slug: character.slug ?? characterSlug(name),
            realm: { slug: WOW_EDITIONS.forever.realmSlug, name: 'Forever' }
        }
    };
}

async function fetchGuildBase(edition: WowEdition, bust: boolean) {
    const accessToken = await getAccessToken();
    const { realmSlug, guildSlug } = WOW_EDITIONS[edition];
    const query = apiQuery('profile', edition);

    const [guild, roster] = await Promise.all([
        cachedFetch<WowGuildResponse>(
            ['guild', region, realmSlug, guildSlug],
            TTL.guild,
            `${guildUrl(edition)}?${query}`,
            accessToken,
            bust
        ),
        cachedFetch<WowRosterResponse>(
            ['roster', region, realmSlug, guildSlug],
            TTL.roster,
            `${guildUrl(edition)}/roster?${query}`,
            accessToken,
            bust
        )
    ]);

    const members = (roster.members ?? []).map((m) => normalizeMember(edition, m));
    return { accessToken, guild, members };
}

async function enrichRosterMembers(
    edition: WowEdition,
    allMembers: WowRosterMember[],
    accessToken: string
) {
    const { features, inactiveRanks, minActiveLevel, realmSlug } = WOW_EDITIONS[edition];

    const enriched = new Map<WowRosterMember, WowEnrichedMember>(
        allMembers.map((m) => [
            m,
            {
                ...m,
                active: (m.character?.level ?? 0) >= minActiveLevel && !inactiveRanks.includes(m.rank),
                details: null,
                achievementPoints: null,
                avatarUrl: null,
                insetUrl: null,
                mounts: null,
                pets: null,
                toys: null,
                decor: null,
                houses: null
            }
        ])
    );

    function characterFetcher(member: WowRosterMember) {
        const name = member.character.slug ?? characterSlug(member.character.name);
        const realm = member.character.realm?.slug ?? realmSlug;
        const base = charBaseUrl(realm, name);
        const ns = profileNs(realm);
        const section = <T extends object>(id: string, ttl: number, path: string) =>
            cachedFetch<T>(
                ['char', region, realm, name, id],
                ttl,
                `${base}/${path}?${ns}`,
                accessToken
            ).catch(() => null);
        return { realm, name, section };
    }

    await batchedMap(
        allMembers,
        async (member) => {
            const entry = enriched.get(member)!;
            if (!entry.active) {
                // Fetch only profile data for inactive characters with missing stats.
                const { character } = entry;
                if (
                    !character.active_spec?.name ||
                    !character.playable_race ||
                    !character.playable_class
                ) {
                    const realm = character.realm?.slug ?? realmSlug;
                    const name = character.slug ?? characterSlug(character.name);
                    const profile = await fetchProfile(realm, name, accessToken).catch(() => null);
                    if (profile) {
                        entry.character = {
                            ...character,
                            active_spec: character.active_spec?.name
                                ? character.active_spec
                                : profile.active_spec,
                            playable_race: character.playable_race ?? profile.playable_race,
                            playable_class: character.playable_class ?? profile.playable_class
                        };
                    }
                }
                return;
            }

            const { realm, name, section } = characterFetcher(member);
            const collection = (id: string) =>
                section<WowCollectionResponse>(id, TTL.collections, `collections/${id}`);

            const [pets, toys, profile, media, decor, houses] = await Promise.all([
                collection('pets'),
                collection('toys'),
                fetchProfile(realm, name, accessToken).catch(() => null),
                section<WowMediaResponse>('media', TTL.media, 'character-media'),
                features.decor ? collection('decor') : null,
                features.decor
                    ? section<WowCollectionResponse>('houses', TTL.collections, 'house/house-1')
                    : null
            ]);

            Object.assign(entry, {
                pets: pets?.pets?.length ?? null,
                toys: toys?.toys?.length ?? null,
                decor: decor?.decor_collected?.length ?? null,
                houses: houses?.houses ?? null,
                details: profile,
                achievementPoints: profile?.achievement_points ?? null,
                _ilvl: profile?.equipped_item_level ?? -1,
                avatarUrl: media?.assets?.find((a) => a.key === 'avatar')?.value ?? null,
                insetUrl: media?.assets?.find((a) => a.key === 'inset')?.value ?? null
            });
        },
        CHARACTER_BATCH_SIZE
    );

    // Mount lists are large, so retail only fetches them for likely mains.
    const activeMembers = allMembers.filter((member) => enriched.get(member)!.active);
    let mountMembers = activeMembers;
    if (features.altDetection) {
        const processed = activeMembers.map((member) => enriched.get(member)!);
        const ids = new Set([...detectCollectionCandidates(processed), ...detectMains(processed)]);
        mountMembers = activeMembers.filter((m) => ids.has(m.character?.id ?? 0));
    }

    await batchedMap(
        mountMembers,
        async (member) => {
            const mounts = await characterFetcher(member).section<WowCollectionResponse>(
                'mounts',
                TTL.collections,
                'collections/mounts'
            );
            enriched.get(member)!.mounts = mounts?.mounts?.length ?? null;
        },
        CHARACTER_BATCH_SIZE
    );

    return {
        eligible: activeMembers.length,
        members: [...enriched.values()]
    };
}

// `bust` refetches the guild and member list; each character's data keeps its own TTL.
async function buildRoster(edition: WowEdition, bust: boolean): Promise<WowApiResponse> {
    const { realmSlug, guildSlug } = WOW_EDITIONS[edition];
    const { accessToken, guild, members: allMembers } = await fetchGuildBase(edition, bust);
    const { eligible, members } = await enrichRosterMembers(edition, allMembers, accessToken);

    return {
        guild,
        activity: { activities: [] },
        roster: { total: allMembers.length, eligible, members },
        meta: {
            region,
            realm: realmSlug,
            guild: guildSlug,
            locale,
            fetchedAt: new Date().toISOString()
        }
    };
}

/** Saves the snapshot in wow_roster_daily, one row per edition per day, for long-term history. */
async function recordHistory(edition: WowEdition, snapshot: WowApiResponse): Promise<void> {
    try {
        // Typed as text first: sent as jsonb, postgres.js would encode the string again.
        await sql`
            INSERT INTO wow_roster_daily (snapshot_date, edition, data)
            VALUES (${dayStamp(new Date(snapshot.meta.fetchedAt))}, ${edition}, ${JSON.stringify(snapshot)}::text::jsonb)
            ON CONFLICT (snapshot_date, edition)
            DO UPDATE SET data = EXCLUDED.data, created_at = now()
        `;
    } catch (err) {
        console.error(`[wowRoster] ${edition} history write failed:`, err);
    }
}

function dailyKey(edition: WowEdition): string[] {
    const { realmSlug, guildSlug } = WOW_EDITIONS[edition];
    return ['daily-roster', region, realmSlug, guildSlug];
}

/** The newest saved snapshot however old it is, building one only if there is none yet. */
export async function getLatestRoster(edition: WowEdition): Promise<WowApiResponse> {
    const entry = await wowCacheEntry<WowApiResponse>(dailyKey(edition));
    return entry?.data ?? getDailyRoster(edition);
}

/**
 * Today's roster snapshot, built on the first request of the day. `force` rebuilds it,
 * unless the current one is only a few minutes old and `immediate` isn't set.
 */
export async function getDailyRoster(
    edition: WowEdition,
    force = false,
    immediate = false
): Promise<WowApiResponse> {
    const key = dailyKey(edition);
    if (force && !immediate) {
        const entry = await wowCacheEntry<WowApiResponse>(key);
        if (entry && Date.now() - entry.fetchedAt.getTime() < MIN_REBUILD_INTERVAL) force = false;
    }
    return wowCacheFetch(
        key,
        async () => {
            const snapshot = await buildRoster(edition, force);
            await recordHistory(edition, snapshot);
            return snapshot;
        },
        {
            ttlMs: SNAPSHOT_TTL,
            isFresh: (entry) => dayStamp(entry.fetchedAt) === dayStamp(),
            force
        }
    );
}
