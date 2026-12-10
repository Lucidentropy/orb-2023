// routes/api/wow/+server.ts
import { json } from '@sveltejs/kit';
import { dev } from '$app/environment';
import type { RequestHandler } from './$types';
import { getDailyRoster } from '$lib/server/wow/roster';
import { getStoredActivity, refreshAndGetActivity } from '$lib/server/wow/activity';
import { isLocalRequest } from '$lib/server/adminAccess';

export const GET: RequestHandler = async (event) => {
    const { url } = event;
    try {
        const edition = url.searchParams.get('edition') === 'forever' ? 'forever' : 'retail';
        // Rebuilding the roster costs hundreds of Blizzard calls, so only the maintainer can ask.
        const bust = url.searchParams.get('bust') === 'true' && isLocalRequest(event);
        // Only retail polls Blizzard for news. Both rosters contribute to the stored feed.
        const data = await getDailyRoster(edition, bust, dev);
        const activities = await (edition === 'retail' ? refreshAndGetActivity(bust) : getStoredActivity());
        return json({ ...data, activity: { activities } });
    } catch (error: unknown) {
        return json(
            { error: true, message: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
};
