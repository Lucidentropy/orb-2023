// src/routes/gallery/[game]/+page.server.ts
import { error, redirect } from '@sveltejs/kit';
import { sql } from '$lib/server/db';
import { findGame, listGalleryGames } from '$lib/server/gallery';
import { getSteamGroup } from '$lib/server/steamGroup';
import { getGameArt, getGameInfo, getGameLogo, getPlayerCount } from '$lib/server/steamGames';
import { ALL_GAMES_SLUG } from '$lib/gallerySlug';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
    const slug = params.game.toLowerCase();
    const games = await listGalleryGames();
    const match = slug === ALL_GAMES_SLUG ? null : findGame(games, slug);

    if (slug !== ALL_GAMES_SLUG && !match) error(404, 'No screenshots for that game yet');
    if (match && match.slug !== params.game) redirect(301, `/gallery/${match.slug}${url.search}`);

    const appFilter = match ? sql`AND app_id = ${match.app_id}` : sql``;

    const [screenshots, steamData, storeArt, logo] = await Promise.all([
        sql`
            SELECT steam_file_id, preview_url, app_name, app_id, title, steam_name, steam_id, file_created_at
            FROM steam_screenshots
            WHERE preview_url IS NOT NULL ${appFilter}
            ORDER BY file_created_at DESC NULLS LAST
        `,
        getSteamGroup().catch(err => {
            console.error('[gallery] Steam group unavailable:', err);
            return null;
        }),
        match ? getGameArt([match.app_id]).then(found => found[match.app_id]) : null,
        match ? getGameLogo(match.app_id) : null
    ]);

    const art = storeArt ? { ...storeArt, logo: logo ?? storeArt.logo } : null;

    const game = match
        ? { app_id: match.app_id, name: match.name, slug: match.slug, count: match.count, members: match.members, latest: match.latest }
        : null;

    return {
        game,
        art,
        screenshots,
        steamMembers: steamData?.members ?? [],
        info: match ? getGameInfo(match.app_id) : null,
        players: match ? getPlayerCount(match.app_id) : null
    };
};
