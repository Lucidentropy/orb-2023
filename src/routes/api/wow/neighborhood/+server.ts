import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { wowNeighborhoodPlots } from '$lib/data/wow/neighborhood';

export const GET: RequestHandler = async () => {
    try {
        return json({
            plots: wowNeighborhoodPlots,
            meta: {
                fetchedAt: new Date().toISOString()
            }
        });
    } catch (error: unknown) {
        return json(
            {
                error: true,
                message: error instanceof Error ? error.message : 'Unknown error'
            },
            { status: 500 }
        );
    }
};