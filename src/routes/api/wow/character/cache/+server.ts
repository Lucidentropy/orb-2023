import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { wowCacheInfo } from '$lib/server/cacheHandler';
import { region } from '$lib/server/wow/blizzard';
import { characterSlug, isForeverRealm } from '$lib/wow/characters';

const SECTIONS = ['profile', 'equipment', 'media', 'mounts', 'pets', 'toys', 'decor', 'achievements', 'raids', 'dungeons', 'mythic-keystone', 'mythic-keystone-season', 'reputations'];
const FOREVER_SECTIONS = ['profile', 'specializations', 'equipment', 'media', 'mounts', 'pets', 'toys', 'reputations'];

export const GET: RequestHandler = async ({ url }) => {
    const realm = url.searchParams.get('realm')?.toLowerCase();
    const name = url.searchParams.get('name');

    if (!realm || !name) {
        return json({ error: true, message: 'Missing realm or name' }, { status: 400 });
    }

    const ids = isForeverRealm(realm) ? FOREVER_SECTIONS : SECTIONS;
    let entries: Awaited<ReturnType<typeof wowCacheInfo>>;
    try {
        entries = await wowCacheInfo(ids.map(s => ['char', region, realm, characterSlug(name), s]));
    } catch (err) {
        console.error('[wow cache]', err);
        return json({ error: true, message: 'Cache unavailable' }, { status: 503 });
    }

    const sections = ids.map((s, i) => {
        const entry = entries[i];
        if (!entry) return { section: s, fetchedAt: null, expiresAt: null, stale: true };

        const expires = entry.fetchedAt.getTime() + entry.ttlMs;
        return {
            section: s,
            fetchedAt: entry.fetchedAt.toISOString(),
            expiresAt: new Date(expires).toISOString(),
            stale: Date.now() > expires,
            sizeBytes: entry.sizeBytes
        };
    });

    return json({ realm, name, sections });
};
