// routes/api/discord/+server.ts
import { json } from '@sveltejs/kit';
import { cacheFetch } from '$lib/server/cacheHandler';
import type { JsonValue } from '$lib/types/generic';
import type { DiscordData } from '$lib/types/discord';
import { getGameIcons } from '$lib/server/discordGameIcons';
import { orbotGuild } from '$lib/server/orbot/client';
import { orbotWidget } from '$lib/server/orbot/guild';
import { TTL, TIMEOUT } from '$lib/apiConfig';
import { DISCORD_GUILD_ID as GUILD_ID } from '$lib/site';

// Matches how often the browser refreshes, so visitors share one request to Discord.
const TTL_MS = TTL.discordWidget;

// Orbot's view comes from memory, so it's rebuilt every few seconds and shared by everyone asking in between.
let liveMemo: { data: DiscordData; at: number } | null = null;

async function addGameIcons(data: DiscordData): Promise<DiscordData> {
    const gameNames = data.members.map((m) => m.game?.name).filter((n): n is string => Boolean(n));
    data.game_icons = await getGameIcons([...new Set(gameNames)]);
    return data;
}

async function fetchWidget(): Promise<DiscordData> {
    const res = await fetch(`https://discord.com/api/guilds/${GUILD_ID}/widget.json`, {
        signal: AbortSignal.timeout(TIMEOUT.discordWidget)
    });
    if (!res.ok) throw new Error(`widget ${res.status}`);
    return addGameIcons((await res.json()) as DiscordData);
}

async function liveData(): Promise<DiscordData | null> {
    if (liveMemo && Date.now() - liveMemo.at < TTL.discordLive) return liveMemo.data;
    const live = orbotWidget();
    if (!live) return null;
    liveMemo = { data: await addGameIcons(live), at: Date.now() };
    return liveMemo.data;
}

/** Orbot's live view when it's online with full member data, otherwise Discord's public widget. */
export async function GET() {
    const live = await liveData();
    if (live) return json(live);
    try {
        const data = await cacheFetch('discord', ['widget'], TTL_MS, () =>
            fetchWidget().then((d) => d as unknown as JsonValue)
        );
        const memberCount = orbotGuild()?.memberCount;
        return json(memberCount ? { ...(data as object), member_count: memberCount } : data);
    } catch {
        return json({ error: true }, { status: 502 });
    }
}
