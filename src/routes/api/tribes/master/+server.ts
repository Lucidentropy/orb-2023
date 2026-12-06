// routes/api/tribes/master/+server.ts
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getTribesStatus, toLegacyMaster } from '$lib/server/tribes';

export const GET: RequestHandler = async () => {
    try {
        const status = await getTribesStatus();
        return json(toLegacyMaster(status));
    } catch (err) {
        return json(
            { error: true, message: err instanceof Error ? err.message : 'Master query failed' },
            { status: 502 }
        );
    }
};