import { cacheFetch } from '$lib/server/cacheHandler';
import { TTL, TIMEOUT } from '$lib/apiConfig';

const DETECTABLE_URL = 'https://discord.com/api/v9/applications/detectable';
const TTL_MS = TTL.discordGameIcons;

interface DetectableApp {
	id: string;
	name: string;
	aliases?: string[];
	icon_hash?: string | null;
}

type IconMap = Record<string, string>;

let memo: { map: IconMap; at: number } | null = null;

/** Lowercased game name or alias → "appId/iconHash", built from Discord's detectable games list. */
async function getIconMap(): Promise<IconMap> {
	if (memo && Date.now() - memo.at < TTL_MS) return memo.map;
	const map = await cacheFetch<IconMap>('discord', ['game-icons'], TTL_MS, async () => {
		const res = await fetch(DETECTABLE_URL, { signal: AbortSignal.timeout(TIMEOUT.discordGameIcons) });
		if (!res.ok) throw new Error(`detectable ${res.status}`);
		const apps = (await res.json()) as DetectableApp[];
		const out: IconMap = {};
		for (const app of apps) {
			if (!app.icon_hash) continue;
			const value = `${app.id}/${app.icon_hash}`;
			for (const name of [app.name, ...(app.aliases ?? [])]) {
				const key = name.toLowerCase();
				if (!(key in out)) out[key] = value;
			}
		}
		return out;
	});
	memo = { map, at: Date.now() };
	return map;
}

/** Returns a 32px Discord CDN icon URL for each game name that has one. */
export async function getGameIcons(names: string[]): Promise<Record<string, string>> {
	let map: IconMap;
	try {
		map = await getIconMap();
	} catch {
		return {};
	}
	const icons: Record<string, string> = {};
	for (const name of names) {
		const hit = map[name.toLowerCase()];
		if (hit) icons[name] = `https://cdn.discordapp.com/app-icons/${hit}.png?size=32`;
	}
	return icons;
}
