import type { PageServerLoad } from './$types';
import { cacheFetch } from '$lib/server/cacheHandler';
import type { JsonValue } from '$lib/types/generic';
import type { GalNetArticle, StationData, FactionData } from '$lib/types/elite';
import { TTL, TIMEOUT } from '$lib/apiConfig';

const HOME_SYSTEM = 'Gende';
const HOME_STATION = 'Baliunas Hub';

const TTL_GALNET = TTL.elite.galnet;
const TTL_EDSM = TTL.elite.edsm;

async function getJson<T>(url: string): Promise<T> {
	const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT.elite) });
	if (!res.ok) throw new Error(`${url} failed: ${res.status}`);
	return res.json();
}

/** Cached for ttl, falling back to the last copy when the source is down. */
const cached = <T>(keyParts: string[], ttl: number, fetcher: () => Promise<T>) =>
	cacheFetch('elite', keyParts, ttl, () =>
		fetcher().then((data) => data as unknown as JsonValue)
	) as unknown as Promise<T>;

const fetchGalNet = () =>
	cached(['galnet', 'feed'], TTL_GALNET, async () => {
		const json = await getJson<{ data?: GalNetArticle[] }>(
			'https://cms.zaonce.net/en-GB/jsonapi/node/galnet_article?sort=-published_at&page[offset]=0&page[limit]=20'
		);
		return json.data ?? [];
	});

const fetchStation = () =>
	cached(['edsm', 'station', HOME_SYSTEM, HOME_STATION], TTL_EDSM, async () => {
		const json = await getJson<{ stations?: StationData[] }>(
			`https://www.edsm.net/api-system-v1/stations?systemName=${encodeURIComponent(HOME_SYSTEM)}`
		);
		return json.stations?.find((s) => s.name.toLowerCase() === HOME_STATION.toLowerCase()) ?? null;
	});

const fetchFactions = () =>
	cached(['edsm', 'factions', HOME_SYSTEM], TTL_EDSM, async () => {
		const json = await getJson<{ factions?: FactionData[] }>(
			`https://www.edsm.net/api-system-v1/factions?systemName=${encodeURIComponent(HOME_SYSTEM)}`
		);
		const factions: FactionData[] = (json.factions ?? []).sort((a, b) => b.influence - a.influence);

		const ts = json.factions?.[0]?.lastUpdate;
		const lastUpdate = ts
			? new Date(ts * 1000).toLocaleDateString('en-GB', {
					day: '2-digit',
					month: 'short',
					year: 'numeric',
					hour: '2-digit',
					minute: '2-digit'
				})
			: null;

		return { factions, lastUpdate };
	});

export const load: PageServerLoad = async () => {
	const [articles, stationData, factionsResult] = await Promise.allSettled([
		fetchGalNet(),
		fetchStation(),
		fetchFactions()
	]);

	return {
		layoutType: 'fullWidth',
		articles: articles.status === 'fulfilled' ? articles.value : [],
		stationData: stationData.status === 'fulfilled' ? stationData.value : null,
		factions: factionsResult.status === 'fulfilled' ? factionsResult.value.factions : [],
		factionsUpdated: factionsResult.status === 'fulfilled' ? factionsResult.value.lastUpdate : null
	};
};
