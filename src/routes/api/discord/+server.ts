// routes/api/discord/+server.ts
import { json } from '@sveltejs/kit';
import { discordData } from '$lib/server/discordWidget';

export async function GET() {
    try {
        return json(await discordData());
    } catch {
        return json({ error: true }, { status: 502 });
    }
}
