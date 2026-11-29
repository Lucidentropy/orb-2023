// routes/api/wow/+server.ts
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDailyRoster } from '$lib/server/wow/roster';
import { refreshAndGetActivity } from '$lib/server/wow/activity';

export const GET: RequestHandler = async ({ url }) => {
    try {
        const edition = url.searchParams.get('edition') === 'forever' ? 'forever' : 'retail';
        const bust = url.searchParams.get('bust') === 'true';
        // Only retail has a guild activity feed.
        const [data, activities] = await Promise.all([
            getDailyRoster(edition, bust),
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
