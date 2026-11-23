// routes/tribes/pcrpg/+page.server.ts
import type { PageServerLoad } from './$types';
import { cacheFetch } from '$lib/server/cacheHandler';
import { TRIBES_EMBEDS, queryServer, toLegacyDetail } from '$lib/server/tribes';

export const load: PageServerLoad = async () => {
    const { address } = TRIBES_EMBEDS.pcrpg;
    try {
        const server = await cacheFetch(
            'tribes',
            ['server', address],
            15_000,
            () => queryServer(address),
            false
        );
        return { hideChrome: true, server: toLegacyDetail(server) };
    } catch {
        return { hideChrome: true, server: null };
    }
};