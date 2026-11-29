// src/routes/gallery/+page.server.ts
import { redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db';
import { findGame, listGalleryGames } from '$lib/server/gallery';
import { getGameArt } from '$lib/server/steamGames';
import { ALL_GAMES_SLUG, gameSlug } from '$lib/gallerySlug';
import type { PageServerLoad } from './$types';

// Games with this many screenshots or fewer are left off the index; their pages still work.
const HIDE_AT_OR_BELOW = 1;

export const load: PageServerLoad = async ({ url }) => {
    const games = await listGalleryGames();

    // Links from before the games index used query filters on /gallery.
    const app = url.searchParams.get('app') ?? url.searchParams.get('game');
    const member = url.searchParams.get('member');
    const page = url.searchParams.get('p');
    if (app || member || page) {
        const game = app ? findGame(games, /^\d+$/.test(app) ? app : gameSlug(app)) : null;
        const qs = new URLSearchParams();
        if (member) qs.set('member', member);
        if (page) qs.set('p', page);
        const query = qs.toString();
        redirect(301, `/gallery/${game?.slug ?? ALL_GAMES_SLUG}${query ? `?${query}` : ''}`);
    }

    const listed = games.filter(g => g.count > HIDE_AT_OR_BELOW);
    const art = await getGameArt(listed.map(g => g.app_id));

    const [totals] = await sql<{ shots: number; members: number }[]>`
        SELECT count(*)::int AS shots, count(DISTINCT steam_id)::int AS members
        FROM steam_screenshots
        WHERE preview_url IS NOT NULL
    `;

    return {
        games: listed.map(g => ({
            app_id: g.app_id,
            name: g.name,
            slug: g.slug,
            count: g.count,
            members: g.members,
            latest: g.latest,
            art: art[g.app_id]
        })),
        totals
    };
};
