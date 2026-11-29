// routes/api/wow/+server.ts
import { json } from '@sveltejs/kit';
import { dev } from '$app/environment';
import type { RequestHandler } from './$types';
import { getDailyRoster } from '$lib/server/wow/roster';
import { refreshAndGetActivity } from '$lib/server/wow/activity';

export const GET: RequestHandler = async ({ url }) => {
    try {
        const edition = url.searchParams.get('edition') === 'forever' ? 'forever' : 'retail';
        const bust = url.searchParams.get('bust') === 'true';
        // Only retail has a guild activity feed. Locally, a refresh skips the rebuild cooldown.
        const [data, activities] = await Promise.all([
            getDailyRoster(edition, bust, dev),
            edition === 'retail' ? refreshAndGetActivity(bust) : []
        ]);
        return json({ ...data, activity: { activities } });
    } catch (error: unknown) {
        return json(
            { error: true, message: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
};
