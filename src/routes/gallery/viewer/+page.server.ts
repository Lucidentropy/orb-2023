// src/routes/gallery/viewer/+page.server.ts
import { sql } from '$lib/server/db';
import { getSteamGroup } from '$lib/server/steamGroup';
import type { PageServerLoad } from './$types';

// Screenshots sent on each side of the current one, so stepping through needs no round trip.
const STRIP_RADIUS = 15;

type ScreenshotRow = {
    steam_file_id: string;
    preview_url: string | null;
    image_url: string | null;
    app_name: string | null;
    app_id: number | string | null;
    steam_name: string | null;
    steam_id: string | null;
    file_created_at: Date | string | null;
    title: string | null;
};

type StripRow = ScreenshotRow & { pos: number; total: number };

function normalizeShot(row: ScreenshotRow) {
    return {
        steam_file_id: String(row.steam_file_id),
        preview_url: row.preview_url,
        image_url: row.image_url,
        app_name: row.app_name,
        app_id: row.app_id === null ? null : String(row.app_id),
        steam_name: row.steam_name,
        steam_id: row.steam_id === null ? null : String(row.steam_id),
        file_created_at: row.file_created_at ? new Date(row.file_created_at).toISOString() : null,
        title: row.title
    };
}

export const load: PageServerLoad = async ({ url, cookies }) => {
    const id = url.searchParams.get('id') ?? '';
    const appParam = url.searchParams.get('app') ?? '';
    const app = /^\d+$/.test(appParam) ? appParam : '';
    const memberParam = url.searchParams.get('member') ?? '';
    const member = /^\d+$/.test(memberParam) ? memberParam : '';
    const random = cookies.get('gallery_viewer_random') === '1';

    const empty = { shot: null, strip: [], stripStart: null, total: null, random, app, member, avatars: {} };
    if (!/^\d+$/.test(id)) return empty;

    const [current] = await sql<ScreenshotRow[]>`
        SELECT steam_file_id, preview_url, image_url, app_name, app_id, steam_name, steam_id, file_created_at, title
        FROM steam_screenshots
        WHERE steam_file_id = ${id}
        LIMIT 1
    `;
    if (!current) return empty;

    const appFilter = app ? sql`AND app_id = ${Number(app)}` : sql``;
    const memberFilter = member ? sql`AND steam_id = ${member}` : sql``;

    let strip: ScreenshotRow[];
    let stripStart: number | null = null;
    let total: number | null = null;

    if (random) {
        const picks = await sql<(ScreenshotRow & { total: number })[]>`
            SELECT steam_file_id, preview_url, image_url, app_name, app_id, steam_name, steam_id, file_created_at, title,
                (SELECT count(*)::int FROM steam_screenshots WHERE preview_url IS NOT NULL ${appFilter} ${memberFilter}) AS total
            FROM steam_screenshots
            WHERE preview_url IS NOT NULL AND steam_file_id <> ${id} ${appFilter} ${memberFilter}
            ORDER BY random()
            LIMIT 2
        `;
        // A random pick on either side, so Prev and Next both have somewhere to go.
        strip = [picks[1], current, picks[0]].filter((row): row is ScreenshotRow => Boolean(row));
        total = picks[0]?.total ?? null;
    } else {
        const rows = await sql<StripRow[]>`
            WITH filtered AS (
                SELECT steam_file_id, preview_url, image_url, app_name, app_id, steam_name, steam_id, file_created_at, title,
                    (ROW_NUMBER() OVER (ORDER BY file_created_at DESC NULLS LAST, steam_file_id DESC))::int AS pos,
                    (COUNT(*) OVER ())::int AS total
                FROM steam_screenshots
                WHERE preview_url IS NOT NULL ${appFilter} ${memberFilter}
            ),
            cur AS (SELECT pos FROM filtered WHERE steam_file_id = ${id})
            SELECT filtered.*
            FROM filtered, cur
            WHERE filtered.pos BETWEEN cur.pos - ${STRIP_RADIUS} AND cur.pos + ${STRIP_RADIUS}
            ORDER BY filtered.pos
        `;
        strip = rows.length ? rows : [current];
        stripStart = rows[0]?.pos ?? null;
        total = rows[0]?.total ?? null;
    }

    const group = await getSteamGroup().catch(() => null);
    const authors = new Set(strip.map(row => String(row.steam_id)));
    const avatars = Object.fromEntries(
        (group?.members ?? [])
            .filter(m => authors.has(m.steamid))
            .map(m => [m.steamid, m.avatarfull])
    );

    return {
        shot: normalizeShot(current),
        strip: strip.map(normalizeShot),
        stripStart,
        total,
        random,
        app,
        member,
        avatars
    };
};
