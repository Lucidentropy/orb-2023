// routes/tribes/pcrpg/+page.server.ts
import type { PageServerLoad } from './$types';
import { cacheFetch } from '$lib/server/cacheHandler';
import { TRIBES_EMBEDS, queryServer, toLegacyDetail } from '$lib/server/tribes';
import { TTL } from '$lib/apiConfig';

export const load: PageServerLoad = async () => {
    const { address } = TRIBES_EMBEDS.pcrpg;
    try {
        const server = await cacheFetch(
            'tribes',
            ['server', address],
            TTL.tribes.server,
            () => queryServer(address),
            false
        );
        return { hideChrome: true, server: toLegacyDetail(server) };
    } catch {
        return { hideChrome: true, server: null };
    }
};