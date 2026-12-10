// lib/server/cacheHandler.ts
import { sql } from '$lib/server/db';
import { runJob } from '$lib/server/jobs';
import type { JsonValue } from '$lib/types/generic';

function buildKey(service: string, keyParts: string[]): string {
    const safe = (v: string) => v.toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    return `${safe(service)}:${keyParts.map(safe).join('-')}`;
}

/** A LIKE pattern for keys starting with prefix, with "_" and "%" taken literally. */
function likePrefix(prefix: string): string {
    return prefix.replace(/[\\%_]/g, '\\$&') + '%';
}

// WoW data, stored in wow_cache.

export interface WowCacheEntry<T> {
    data: T;
    fetchedAt: Date;
    ttlMs: number;
}

// Keeps accented letters, so that names like "Zoë" and "Zoé" don't share a key. Parts are
// joined with ":", which never appears inside one, so "area-52" + "x" can't meet "area" + "52-x".
function wowKey(keyParts: string[]): string {
    return `wow:${keyParts.map(v => v.toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, '-')).join(':')}`;
}

/** The stored entry however old it is, or null if there is none. */
export async function wowCacheEntry<T>(keyParts: string[]): Promise<WowCacheEntry<T> | null> {
    try {
        const rows = await sql<{ data: T; fetched_at: Date; ttl_ms: string }[]>`
            SELECT data, fetched_at, ttl_ms FROM wow_cache WHERE key = ${wowKey(keyParts)} LIMIT 1
        `;
        if (!rows.length) return null;
        const { data, fetched_at, ttl_ms } = rows[0];
        return { data, fetchedAt: fetched_at, ttlMs: Number(ttl_ms) };
    } catch {
        return null;
    }
}

export async function wowCacheSet(keyParts: string[], data: object, ttlMs: number): Promise<void> {
    try {
        await sql`
            INSERT INTO wow_cache (key, data, fetched_at, ttl_ms)
            VALUES (${wowKey(keyParts)}, ${sql.json(data as JsonValue)}, now(), ${ttlMs})
            ON CONFLICT (key) DO UPDATE
            SET data       = EXCLUDED.data,
                fetched_at = EXCLUDED.fetched_at,
                ttl_ms     = EXCLUDED.ttl_ms
        `;
    } catch (err) {
        console.error('[cache] wowCacheSet failed:', err);
    }
}

const wowInFlight = new Map<string, Promise<unknown>>();

/**
 * Returns the cached value while isFresh allows, otherwise fetches and stores a new one.
 * A failed fetch falls back to the old value unless force is set.
 */
export async function wowCacheFetch<T extends object>(
    keyParts: string[],
    fetcher: () => Promise<T>,
    {
        ttlMs,
        isFresh = (entry: WowCacheEntry<T>) => Date.now() - entry.fetchedAt.getTime() <= entry.ttlMs,
        force = false
    }: { ttlMs: number; isFresh?: (entry: WowCacheEntry<T>) => boolean; force?: boolean }
): Promise<T> {
    const entry = await wowCacheEntry<T>(keyParts);
    if (!force && entry && isFresh(entry)) return entry.data;

    const flightKey = wowKey(keyParts);
    let pending = wowInFlight.get(flightKey) as Promise<T> | undefined;
    if (!pending) {
        pending = fetcher()
            .then(async (data) => {
                await wowCacheSet(keyParts, data, ttlMs);
                return data;
            })
            .finally(() => wowInFlight.delete(flightKey));
        wowInFlight.set(flightKey, pending);
    }

    try {
        return await pending;
    } catch (err) {
        if (force || !entry) throw err;
        console.error('[cache] fetch failed, serving stale data:', err);
        return entry.data;
    }
}

/**
 * When the newest entry whose key starts with prefix (and ends with the suffix part, if given)
 * was written, in ms since the epoch; 0 if there is none.
 */
export async function wowCacheLastWrite(prefix: string[], suffix?: string): Promise<number> {
    const end = suffix ? `:${suffix.toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, '-')}` : '';
    const pattern = likePrefix(wowKey(prefix)) + end.replace(/[\\%_]/g, '\\$&');
    try {
        const [row] = await sql<{ newest: Date | null }[]>`
            SELECT max(fetched_at) AS newest FROM wow_cache WHERE key LIKE ${pattern}
        `;
        return row?.newest?.getTime() ?? 0;
    } catch {
        return 0;
    }
}

/** Age and size of several entries; null for the ones not cached. */
export async function wowCacheInfo(keys: string[][]) {
    const wanted = keys.map(wowKey);
    const rows = await sql<{ key: string; fetched_at: Date; ttl_ms: string; size_bytes: number }[]>`
        SELECT key, fetched_at, ttl_ms, pg_column_size(data) as size_bytes
        FROM wow_cache
        WHERE key = ANY(${wanted})
    `;
    const byKey = new Map(rows.map(r => [r.key, r]));
    return wanted.map(key => {
        const row = byKey.get(key);
        return row
            ? { fetchedAt: row.fetched_at, ttlMs: Number(row.ttl_ms), sizeBytes: row.size_bytes }
            : null;
    });
}

// Everything else, stored in json_cache.

export async function cacheGet<T>(
    service: string,
    keyParts: string[],
    maxAgeMs?: number
): Promise<T | null> {
    try {
        const key = buildKey(service, keyParts);
        const rows = await sql<{ data: T; fetched_at: Date; ttl_ms: string }[]>`
            SELECT data, fetched_at, ttl_ms
            FROM json_cache
            WHERE key = ${key}
            LIMIT 1
        `;

        if (rows.length === 0) return null;

        const { data, fetched_at, ttl_ms } = rows[0];
        const ttl = maxAgeMs === undefined ? Number(ttl_ms) : Math.min(maxAgeMs, Number(ttl_ms));

        return Date.now() - fetched_at.getTime() > ttl ? null : data;
    } catch {
        return null;
    }
}

export async function cacheGetStale<T>(service: string, keyParts: string[]): Promise<T | null> {
    try {
        const key = buildKey(service, keyParts);
        const rows = await sql<{ data: T }[]>`
            SELECT data FROM json_cache WHERE key = ${key} LIMIT 1
        `;
        return rows.length ? rows[0].data : null;
    } catch {
        return null;
    }
}

export async function cacheSet<T extends JsonValue>(
    service: string,
    keyParts: string[],
    data: T,
    ttlMs: number
): Promise<void> {
    try {
        const key = buildKey(service, keyParts);
        await sql`
            INSERT INTO json_cache (key, data, fetched_at, ttl_ms)
            VALUES (${key}, ${sql.json(data)}, now(), ${ttlMs})
            ON CONFLICT (key) DO UPDATE
            SET data       = EXCLUDED.data,
                fetched_at = EXCLUDED.fetched_at,
                ttl_ms     = EXCLUDED.ttl_ms
        `;
    } catch (err) {
        console.error('[cache] cacheSet failed:', err);
    }
}

export async function cacheDelete(service: string, keyParts: string[]): Promise<void> {
    try {
        const key = buildKey(service, keyParts);
        await sql`DELETE FROM json_cache WHERE key = ${key}`;
    } catch (err) {
        console.error('[cache] cacheDelete failed:', err);
    }
}

export async function cacheDeleteByPrefix(service: string, prefix: string[]): Promise<void> {
    try {
        const keyPrefix = buildKey(service, prefix);
        await sql`DELETE FROM json_cache WHERE key LIKE ${likePrefix(keyPrefix)}`;
    } catch (err) {
        console.error('[cache] cacheDeleteByPrefix failed:', err);
    }
}

const inFlight = new Map<string, Promise<unknown>>();

export async function cacheFetch<T extends JsonValue>(
    service: string,
    keyParts: string[],
    ttlMs: number,
    fetcher: () => Promise<T>,
    allowStale = true
): Promise<T> {
    const cached = await cacheGet<T>(service, keyParts, ttlMs);
    if (cached !== null) return cached;

    const key = buildKey(service, keyParts);
    let pending = inFlight.get(key) as Promise<T> | undefined;
    if (!pending) {
        pending = fetcher()
            .then(async (data) => {
                await cacheSet(service, keyParts, data, ttlMs);
                return data;
            })
            .finally(() => inFlight.delete(key));
        inFlight.set(key, pending);
    }

    try {
        return await pending;
    } catch (err) {
        if (!allowStale) throw err;
        const stale = await cacheGetStale<T>(service, keyParts);
        if (stale !== null) return stale;
        throw err;
    }
}

const PURGE_INTERVAL = 24 * 60 * 60 * 1000;

const purgeStore = globalThis as typeof globalThis & { cachePurgeTimer?: NodeJS.Timeout };

/**
 * Deletes entries more than 30 days past their TTL, and remembered 404s after a day. Expired
 * entries are kept that long so a source that's down can still be covered by the old copy.
 */
export async function purgeExpiredCache(): Promise<{ wow: number; other: number }> {
    try {
        const [wow, other] = await Promise.all([
            sql`
                DELETE FROM wow_cache
                WHERE fetched_at + ttl_ms * interval '1 millisecond' < now() - interval '30 days'
                   OR (data ->> '_negative' = 'true' AND fetched_at < now() - interval '1 day')
            `,
            sql`
                DELETE FROM json_cache
                WHERE fetched_at + ttl_ms * interval '1 millisecond' < now() - interval '30 days'
            `
        ]);
        if (wow.count || other.count) {
            console.log(`[cache] purged ${wow.count} WoW and ${other.count} other expired entries`);
        }
        return { wow: wow.count, other: other.count };
    } catch (err) {
        console.error('[cache] purge failed:', err);
        throw err;
    }
}

export function startCachePurgeSchedule() {
    clearInterval(purgeStore.cachePurgeTimer);
    void runJob('cache-purge', purgeExpiredCache);
    purgeStore.cachePurgeTimer = setInterval(() => void runJob('cache-purge', purgeExpiredCache), PURGE_INTERVAL);
    purgeStore.cachePurgeTimer.unref();
}
