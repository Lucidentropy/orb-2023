// routes/api/steam/+server.ts
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getSteamGroup } from '$lib/server/steamGroup';

export const GET: RequestHandler = async () => {
    try {
        return json(await getSteamGroup());
    } catch (error: unknown) {
        return json(
            {
                error: true,
                message: error instanceof Error ? error.message : 'Unknown Steam API error'
            },
            { status: 500 }
        );
    }
};
