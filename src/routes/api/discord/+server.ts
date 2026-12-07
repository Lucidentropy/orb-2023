// routes/api/discord/+server.ts
import { json } from '@sveltejs/kit';
import { cacheFetch } from '$lib/server/cacheHandler';
import type { JsonValue } from '$lib/types/generic';
import type { DiscordData } from '$lib/types/discord';
import { getGameIcons } from '$lib/server/discordGameIcons';
import { TTL, TIMEOUT } from '$lib/apiConfig';

const GUILD_ID = '259097331046023168';
// Matches how often the browser refreshes, so visitors share one request to Discord.
const TTL_MS = TTL.discordWidget;

async function fetchWidget(): Promise<DiscordData> {
    const res = await fetch(`https://discord.com/api/guilds/${GUILD_ID}/widget.json`, {
        signal: AbortSignal.timeout(TIMEOUT.discordWidget)
    });
    if (!res.ok) throw new Error(`widget ${res.status}`);
    const data = (await res.json()) as DiscordData;
    const gameNames = data.members.map((m) => m.game?.name).filter((n): n is string => Boolean(n));
    data.game_icons = await getGameIcons([...new Set(gameNames)]);
    return data;
}

export async function GET() {
    try {
        const data = await cacheFetch('discord', ['widget'], TTL_MS, () =>
            fetchWidget().then((d) => d as unknown as JsonValue)
        );
        return json(data);
    } catch {
        return json({ error: true }, { status: 502 });
    }
}
