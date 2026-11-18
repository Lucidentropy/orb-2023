// lib/server/cacheHandler.ts
import postgres from 'postgres';
import { DATABASE_URL } from '$env/static/private';

const sql = postgres(DATABASE_URL, { max: 10 });

function buildKey(service: string, keyParts: string[]): string {
    const safe = (v: string) => v.toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    return `${safe(service)}:${keyParts.map(safe).join('-')}`;
}

export async function getCachedJson<T>(
    service: string,
    keyParts: string[],
    maxAgeMs: number
): Promise<T | null> {
    try {
        const key = buildKey(service, keyParts);
        const rows = await sql<{ data: T; fetched_at: Date; ttl_ms: string }[]>`
            SELECT data, fetched_at, ttl_ms
            FROM wow_cache
            WHERE key = ${key}
            LIMIT 1
        `;

        if (rows.length === 0) return null;

        const { data, fetched_at, ttl_ms } = rows[0];
        const age = Date.now() - fetched_at.getTime();
        const ttl = Number(ttl_ms);

        if (age > Math.min(maxAgeMs, ttl)) return null;

        return data as T;
    } catch {
        return null;
    }
}

export async function getStaleJson<T>(
    service: string,
    keyParts: string[]
): Promise<T | null> {
    try {
        const key = buildKey(service, keyParts);
        const rows = await sql<{ data: T }[]>`
            SELECT data FROM wow_cache WHERE key = ${key} LIMIT 1
        `;
        return rows.length ? rows[0].data as T : null;
    } catch {
        return null;
    }
}

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export async function setCachedJson<T extends JsonValue>(
    service: string,
    keyParts: string[],
    data: T,
    ttlMs: number
): Promise<void> {
    try {
        const key = buildKey(service, keyParts);
        await sql`
            INSERT INTO wow_cache (key, data, fetched_at, ttl_ms)
            VALUES (${key}, ${sql.json(data)}, now(), ${ttlMs})
            ON CONFLICT (key) DO UPDATE
            SET data       = EXCLUDED.data,
                fetched_at = EXCLUDED.fetched_at,
                ttl_ms     = EXCLUDED.ttl_ms
        `;
    } catch (err) {
        console.error('[cache] setCachedJson failed:', err);
    }
}

export function cacheKeyFilename(keyParts: string[]): string {
    return `${keyParts.map(v => v.toLowerCase().replace(/[^a-z0-9-_]/g, '-')).join('-')}.json`;
}

export async function deleteCachedByPrefix(service: string, prefix: string[]): Promise<void> {
    try {
        const safe = (v: string) => v.toLowerCase().replace(/[^a-z0-9-_]/g, '-');
        const keyPrefix = `${safe(service)}:${prefix.map(safe).join('-')}`;
        await sql`DELETE FROM wow_cache WHERE key LIKE ${keyPrefix + '%'}`;
    } catch (err) {
        console.error('[cache] deleteCachedByPrefix failed:', err);
    }
}

export async function deleteCached(service: string, keyParts: string[]): Promise<void> {
    try {
        const key = buildKey(service, keyParts);
        await sql`DELETE FROM wow_cache WHERE key = ${key}`;
    } catch (err) {
        console.error('[cache] deleteCached failed:', err);
    }
}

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
        await sql`DELETE FROM json_cache WHERE key LIKE ${keyPrefix + '%'}`;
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