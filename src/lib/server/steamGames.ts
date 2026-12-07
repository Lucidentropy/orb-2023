// Store details, artwork and live player counts for games in the gallery.
import { cacheFetch, cacheGet, cacheSet } from '$lib/server/cacheHandler';
import type { SteamGameArt, SteamGameInfo } from '$lib/types/steam';
import { TTL, TIMEOUT } from '$lib/apiConfig';

const INFO_TTL_MS = TTL.steam.info;
const ART_TTL_MS = TTL.steam.art;
const PLAYERS_TTL_MS = TTL.steam.players;
const ART_BATCH_SIZE = 50;
const ASSET_HOST = 'https://shared.akamai.steamstatic.com/store_item_assets/';
const LEGACY_CDN = 'https://cdn.cloudflare.steamstatic.com/steam/apps';
const LOGO_TIMEOUT_MS = TIMEOUT.steamLogo;
const TIMEOUT_MS = TIMEOUT.steam;

type StoreItem = {
	id: number;
	success: number;
	release?: { steam_release_date?: number };
	assets?: {
		asset_url_format?: string;
		library_capsule?: string;
		library_hero?: string;
		small_capsule?: string;
	};
};

// Older games still answer at fixed file names; the store lists no art for delisted ones.
function legacyArt(appId: number): SteamGameArt {
	return {
		capsule: `${LEGACY_CDN}/${appId}/library_600x900.jpg`,
		hero: `${LEGACY_CDN}/${appId}/library_hero.jpg`,
		logo: `${LEGACY_CDN}/${appId}/logo.png`,
		small: `${LEGACY_CDN}/${appId}/capsule_sm_120.jpg`,
		released: null
	};
}

function artFromItem(appId: number, item: StoreItem | undefined): SteamGameArt {
	const format = item?.success === 1 ? item.assets?.asset_url_format : undefined;
	if (!format || !item?.assets) return legacyArt(appId);

	// Newer games keep art under hashed folders, which asset_url_format fills in.
	const url = (file?: string) => (file ? ASSET_HOST + format.replace('${FILENAME}', file) : null);
	// Once a game's library art moves to hashed folders, its fixed-name logo stops being updated.
	const heroIsHashed = Boolean(item.assets.library_hero?.includes('/'));
	return {
		capsule: url(item.assets.library_capsule),
		hero: url(item.assets.library_hero),
		logo: heroIsHashed ? null : `${LEGACY_CDN}/${appId}/logo.png`,
		small: url(item.assets.small_capsule),
		released: item.release?.steam_release_date ?? null
	};
}

async function fetchStoreItems(appIds: number[]): Promise<Map<number, StoreItem>> {
	const input = {
		ids: appIds.map((appid) => ({ appid })),
		context: { language: 'english', country_code: 'US' },
		data_request: { include_assets: true, include_release: true }
	};
	const res = await fetch(
		`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`,
		{ signal: AbortSignal.timeout(TIMEOUT_MS) }
	);
	if (!res.ok) throw new Error(`Steam GetItems ${res.status}`);
	const body = await res.json();
	const items: StoreItem[] = body?.response?.store_items ?? [];
	return new Map(items.map((item) => [item.id, item]));
}

/** Art URLs and release dates for each game, looked up from the store once and cached; new games are added as they appear. */
export async function getGameArt(appIds: number[]): Promise<Record<string, SteamGameArt>> {
	const known = (await cacheGet<Record<string, SteamGameArt>>('steam', ['store-items'])) ?? {};
	const missing = appIds.filter((id) => !known[id]);

	if (missing.length) {
		try {
			for (let i = 0; i < missing.length; i += ART_BATCH_SIZE) {
				const batch = missing.slice(i, i + ART_BATCH_SIZE);
				const items = await fetchStoreItems(batch);
				for (const id of batch) known[id] = artFromItem(id, items.get(id));
			}
			await cacheSet('steam', ['store-items'], known, ART_TTL_MS);
		} catch (err) {
			console.error('[steamGames] art lookup failed:', err);
		}
	}

	return Object.fromEntries(appIds.map((id) => [id, known[id] ?? legacyArt(id)]));
}

/**
 * The game's current library logo, or null when it can't be looked up.
 * Steam's web APIs don't list this file; steamcmd.net mirrors the Steam client's app info, which does.
 */
export async function getGameLogo(appId: number): Promise<string | null> {
	try {
		const logo = await cacheFetch('steam', ['logo', String(appId)], ART_TTL_MS, async () => {
			const res = await fetch(`https://api.steamcmd.net/v1/info/${appId}`, {
				signal: AbortSignal.timeout(LOGO_TIMEOUT_MS)
			});
			if (!res.ok) throw new Error(`steamcmd.net ${res.status} for ${appId}`);
			const body = await res.json();
			const file = body?.data?.[appId]?.common?.library_assets_full?.library_logo?.image?.english;
			// An empty string records that the game has no logo, so it isn't looked up again.
			return typeof file === 'string' ? `${ASSET_HOST}steam/apps/${appId}/${file}` : '';
		});
		return logo || null;
	} catch (err) {
		console.error('[steamGames] logo lookup failed:', err);
		return null;
	}
}

const NOT_FOUND: SteamGameInfo = {
	found: false,
	description: null,
	developers: [],
	genres: [],
	releaseDate: null,
	website: null,
	metacritic: null
};

/** Store page details; delisted games come back with found set to false. */
export async function getGameInfo(appId: number): Promise<SteamGameInfo> {
	try {
		return await cacheFetch('steam', ['app', String(appId)], INFO_TTL_MS, async () => {
			const res = await fetch(
				`https://store.steampowered.com/api/appdetails?appids=${appId}&l=english`,
				{ signal: AbortSignal.timeout(TIMEOUT_MS) }
			);
			if (!res.ok) throw new Error(`Steam appdetails ${res.status} for ${appId}`);
			const body = await res.json();
			const entry = body?.[appId];
			if (!entry?.success || !entry.data) return NOT_FOUND;

			const d = entry.data;
			return {
				found: true,
				description: d.short_description ? decodeEntities(d.short_description) : null,
				developers: d.developers ?? [],
				genres: (d.genres ?? []).map((g: { description: string }) => g.description),
				releaseDate: d.release_date?.date || null,
				website: d.website || null,
				metacritic: d.metacritic?.score ?? null
			};
		});
	} catch (err) {
		console.error('[steamGames] info failed:', err);
		return NOT_FOUND;
	}
}

export async function getPlayerCount(appId: number): Promise<number | null> {
	try {
		return await cacheFetch('steam', ['players', String(appId)], PLAYERS_TTL_MS, async () => {
			const res = await fetch(
				`https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${appId}`,
				{ signal: AbortSignal.timeout(TIMEOUT_MS) }
			);
			if (!res.ok) return null;
			const body = await res.json();
			return body?.response?.result === 1 ? Number(body.response.player_count) : null;
		});
	} catch {
		return null;
	}
}

function decodeEntities(text: string): string {
	return text
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;/g, "'")
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>');
}
