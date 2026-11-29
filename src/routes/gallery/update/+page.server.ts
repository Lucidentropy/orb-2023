// src/routes/gallery/update/+page.server.ts
import { sql } from '$lib/server/db';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
    const rows = await sql`
        SELECT steam_file_id
        FROM steam_screenshots
        WHERE fetched_at IS NULL
        ORDER BY created_at ASC
    `;
    return { unfetched: rows.map(r => String(r.steam_file_id)) };
};