// lib/server/wow/blizzard.ts
import {
    BLIZZARD_CLIENT_ID,
    BLIZZARD_CLIENT_SECRET,
} from '$env/static/private';
import { wowCacheEntry, wowCacheSet } from '$lib/server/cacheHandler';
import { WOW_EDITIONS, WOW_LOCALE, WOW_REGION } from '$lib/data/wow/editions';
import { editionForRealm, isForeverRealm } from '$lib/wow/characters';
import type { WowEdition } from '$lib/types/wow';

export const region = WOW_REGION;
export const locale = WOW_LOCALE;

export const NEGATIVE_CACHE_TTL = 5 * 60 * 1000;
const TIMEOUT_MS = 10_000;

export const TTL = {
    guild: 24 * 60 * 60 * 1000,
    roster: 24 * 60 * 60 * 1000,
    activity: 15 * 60 * 1000,
    character: 6 * 60 * 60 * 1000,
    media: 7 * 24 * 60 * 60 * 1000,
    collections: 24 * 60 * 60 * 1000,
    achievements: 24 * 60 * 60 * 1000,
};

let tokenCache: { accessToken: string; expiresAt: number } | null = null;
let tokenRequest: Promise<string> | null = null;

export function getAccessToken(): Promise<string> {
    if (tokenCache && Date.now() < tokenCache.expiresAt) return Promise.resolve(tokenCache.accessToken);
    tokenRequest ??= requestToken().finally(() => (tokenRequest = null));
    return tokenRequest;
}

async function requestToken(): Promise<string> {
    const now = Date.now();
    if (!BLIZZARD_CLIENT_ID || !BLIZZARD_CLIENT_SECRET) {
        throw new Error('Missing Blizzard client credentials');
    }

    const credentials = Buffer.from(`${BLIZZARD_CLIENT_ID}:${BLIZZARD_CLIENT_SECRET}`).toString('base64');

    let tokenResponse: Response;
    try {
        tokenResponse = await fetch('https://oauth.battle.net/token', {
            method: 'POST',
            headers: {
                Authorization: `Basic ${credentials}`,
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({ grant_type: 'client_credentials' }),
            signal: AbortSignal.timeout(TIMEOUT_MS)
        });
    } catch {
        // Retry once on network failure
        await sleep(500);
        tokenResponse = await fetch('https://oauth.battle.net/token', {
            method: 'POST',
            headers: {
                Authorization: `Basic ${credentials}`,
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: new URLSearchParams({ grant_type: 'client_credentials' }),
            signal: AbortSignal.timeout(TIMEOUT_MS)
        });
    }
    const response = tokenResponse;

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`Blizzard token error: ${response.status} — ${text}`);
    }

    const data = await response.json();
    if (!data.access_token || !data.expires_in) {
        throw new Error('Blizzard token response missing access_token or expires_in');
    }

    tokenCache = {
        accessToken: data.access_token,
        expiresAt: now + (Number(data.expires_in) - 300) * 1000
    };

    return tokenCache.accessToken;
}

class BlizzardError extends Error {
    status: number;
    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

interface NegativeEntry {
    _negative?: boolean;
    reason?: string;
}

/** Retries network errors, rate limits and server errors up to three times. */
async function fetchWithRetry(url: string, accessToken: string): Promise<Response> {
    for (let attempt = 1; ; attempt++) {
        try {
            const response = await fetch(url, {
                headers: { Authorization: `Bearer ${accessToken}` },
                signal: AbortSignal.timeout(TIMEOUT_MS)
            });
            if ((response.status === 429 || response.status >= 500) && attempt < 3) {
                await sleep(1000 * attempt);
                continue;
            }
            return response;
        } catch (err) {
            if (attempt >= 3) throw err;
            await sleep(500 * attempt);
        }
    }
}

async function fetchAndStore<T>(keyParts: string[], ttlMs: number, url: string, accessToken: string): Promise<T> {
    const response = await fetchWithRetry(url, accessToken);
    if (!response.ok) {
        const text = await response.text();
        const msg = `Blizzard API error: ${response.status} ${url} — ${text}`;
        if (response.status === 404) {
            await wowCacheSet(keyParts, { _negative: true, reason: msg }, NEGATIVE_CACHE_TTL);
        }
        throw new BlizzardError(msg, response.status);
    }

    const data = await response.json();
    await wowCacheSet(keyParts, data, ttlMs);
    return data;
}

const inFlight = new Map<string, Promise<unknown>>();

/**
 * Cached Blizzard GET. Identical requests made at the same time share one fetch, and
 * a failed fetch other than a 404 falls back to the expired copy when there is one.
 */
export async function cachedFetch<T extends object = object>(
    keyParts: string[],
    ttlMs: number,
    url: string,
    accessToken: string,
    bust = false
): Promise<T> {
    const entry = await wowCacheEntry<T & NegativeEntry>(keyParts);
    if (!bust && entry && Date.now() - entry.fetchedAt.getTime() <= Math.min(ttlMs, entry.ttlMs)) {
        if (entry.data._negative) throw new Error(entry.data.reason ?? 'Cached failure');
        return entry.data;
    }

    const flightKey = JSON.stringify(keyParts);
    let pending = inFlight.get(flightKey) as Promise<T> | undefined;
    if (!pending) {
        pending = fetchAndStore<T>(keyParts, ttlMs, url, accessToken).finally(() =>
            inFlight.delete(flightKey)
        );
        inFlight.set(flightKey, pending);
    }

    try {
        return await pending;
    } catch (err) {
        const notFound = err instanceof BlizzardError && err.status === 404;
        if (notFound || !entry || entry.data._negative) throw err;
        console.warn(`[blizzard] serving expired ${keyParts.join('/')}:`, (err as Error).message);
        return entry.data;
    }
}

export async function batchedMap<T, R>(
    items: T[],
    fn: (item: T) => Promise<R>,
    batchSize: number
): Promise<R[]> {
    const results: R[] = [];
    for (let i = 0; i < items.length; i += batchSize) {
        results.push(...await Promise.all(items.slice(i, i + batchSize).map(fn)));
    }
    return results;
}

export const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

export const apiUrl = `https://${region}.api.blizzard.com`;

/** Query string for a profile or static request in the given edition. */
export function apiQuery(kind: 'profile' | 'static', edition: WowEdition = 'retail'): string {
    return `namespace=${kind}-${WOW_EDITIONS[edition].namespace}${region}&locale=${locale}`;
}

export function charBaseUrl(realm: string, name: string): string {
    // WoW Forever characters are addressed by name alone.
    const path = isForeverRealm(realm) ? [name] : [realm, name];
    // "." and ".." survive encoding and would move the request to another API path.
    if (path.some((p) => !p || p === '.' || p === '..')) {
        throw new BlizzardError(`Blizzard API error: 404 invalid character ${realm}/${name}`, 404);
    }
    return `${apiUrl}/profile/wow/character/${path.map(encodeURIComponent).join('/')}`;
}

export function profileNs(realm?: string): string {
    return apiQuery('profile', editionForRealm(realm).id);
}

export function guildUrl(edition: WowEdition): string {
    const { realmSlug, guildSlug } = WOW_EDITIONS[edition];
    const path = edition === 'forever' ? guildSlug : `${realmSlug}/${guildSlug}`;
    return `${apiUrl}/data/wow/guild/${path}`;
}
