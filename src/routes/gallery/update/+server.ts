// src/routes/gallery/update/+server.ts
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { sql } from '$lib/server/db';

const MAX_IDS = 50;

export const POST: RequestHandler = async ({ request }) => {
    const { ids } = await request.json();
    if (!Array.isArray(ids) || ids.length > MAX_IDS) {
        return json({ error: `Send an array of up to ${MAX_IDS} ids` }, { status: 400 });
    }
    const results = [];

    for (const id of ids) {
        const clean = String(id).trim();

        if (!/^\d+$/.test(clean)) {
            results.push({ id: clean, inserted: false, error: 'invalid — not a numeric ID' });
            continue;
        }

        try {
            const rows = await sql`
                INSERT INTO steam_screenshots (steam_file_id)
                VALUES (${BigInt(clean)})
                ON CONFLICT (steam_file_id) DO NOTHING
                RETURNING steam_file_id
            `;
            results.push({ id: clean, inserted: rows.length > 0 });
        } catch (e: unknown) {
            results.push({ id: clean, inserted: false, error: e instanceof Error ? e.message : 'unknown error' });
        }
    }

    return json({ results });
};