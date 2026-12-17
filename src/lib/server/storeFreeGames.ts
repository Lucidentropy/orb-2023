// Games that Epic, GOG and Steam are giving away right now, each cached for 30 minutes.
import { cacheFetch } from '$lib/server/cacheHandler';
import type { StoreGame } from '$lib/types/freegames';
import type { JsonValue } from '$lib/types/generic';
import { TTL, TIMEOUT, USER_AGENT } from '$lib/apiConfig';

const CACHE_TTL_MS = TTL.freeGames;

const cached = (key: string, fetcher: () => Promise<StoreGame[]>, allowStale = true) =>
	cacheFetch('freegames', [key], CACHE_TTL_MS, () =>
		fetcher().then((list) => list as unknown as JsonValue),
		allowStale
	) as unknown as Promise<StoreGame[]>;

async function getJson<T>(url: string): Promise<T> {
	const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT }, signal: AbortSignal.timeout(TIMEOUT.freeGames) });
	if (!res.ok) throw new Error(`${url} failed: ${res.status}`);
	return res.json();
}

interface EpicElement {
	id: string;
	title: string;
	offerType: string;
	productSlug: string | null;
	offerMappings?: { pageSlug: string }[];
	catalogNs?: { mappings?: { pageSlug: string }[] };
	keyImages: { type: string; url: string }[];
	price?: { totalPrice: { discountPrice: number; originalPrice: number; fmtPrice: { originalPrice: string } } };
	promotions?: {
		promotionalOffers: {
			promotionalOffers: { startDate: string; endDate: string; discountSetting: { discountPercentage: number } }[];
		}[];
	} | null;
}

/** Epic's weekly free games: paid games with an active 100% off promotion. */
export const getEpicFreeGames = () =>
	cached('epic', async () => {
		const data = await getJson<{ data: { Catalog: { searchStore: { elements: EpicElement[] } } } }>(
			'https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US'
		);
		const now = Date.now();
		return data.data.Catalog.searchStore.elements.flatMap((e) => {
			const offer = e.promotions?.promotionalOffers[0]?.promotionalOffers.find(
				(o) => Date.parse(o.startDate) <= now && Date.parse(o.endDate) > now
			);
			const price = e.price?.totalPrice;
			// Epic's discountPercentage is the share of the price left to pay, so 0 means free.
			if (!offer || offer.discountSetting.discountPercentage !== 0 || !price?.originalPrice) return [];
			const slug = e.offerMappings?.[0]?.pageSlug ?? e.catalogNs?.mappings?.[0]?.pageSlug ?? e.productSlug;
			const image = e.keyImages.find((k) => k.type === 'OfferImageWide') ?? e.keyImages[0];
			return [
				{
					id: e.id,
					title: e.title,
					image: image?.url ?? '',
					url: slug ? `https://store.epicgames.com/en-US/p/${slug}` : 'https://store.epicgames.com/en-US/free-games',
					worth: price.fmtPrice.originalPrice,
					endDate: offer.endDate,
					dlc: e.offerType === 'ADD_ON',
					platforms: ['PC', 'Epic Games Store'],
					users: null
				}
			];
		});
	});

const GOG_QUERY = 'countryCode=US&locale=en-US&currencyCode=USD';

/** GOG's homepage giveaway. The section id changes, so it is looked up on the homepage first. */
export const getGogFreeGames = () =>
	cached('gog', async () => {
		const page = await getJson<{ sections: { sectionId: string; sectionType: string }[] }>(
			`https://sections.gog.com/v1/pages/2f?${GOG_QUERY}`
		);
		const section = page.sections.find((s) => s.sectionType === 'GIVEAWAY_SECTION');
		if (!section) return [];
		const data = await getJson<{
			properties?: {
				endDate: string;
				product: { id: string; title: string; slug: string; productType: string; coverHorizontal: string; price?: { base: string } };
			};
		}>(`https://sections.gog.com/v1/pages/2f/sections/${section.sectionId}?${GOG_QUERY}`);
		const giveaway = data.properties;
		if (!giveaway || Date.parse(giveaway.endDate) <= Date.now()) return [];
		const { product } = giveaway;
		return [
			{
				id: product.id,
				title: product.title,
				image: product.coverHorizontal,
				url: `https://www.gog.com/en/game/${product.slug}`,
				worth: product.price?.base ?? null,
				endDate: new Date(giveaway.endDate).toISOString(),
				dlc: product.productType === 'dlc',
				platforms: ['PC', 'GOG'],
				users: null
			}
		];
	});

/** Steam's free-to-keep promotions: a single search for paid items discounted to free. */
export const getSteamFreeGames = () =>
	cached('steam-offers', async () => {
		const data = await getJson<{ results_html: string }>(
			'https://store.steampowered.com/search/results/?query&start=0&count=50&maxprice=free&specials=1&infinite=1&cc=us&l=english'
		);
		const rows = data.results_html.split('<a href=').slice(1).flatMap((row) => {
			const href = decodeEntities(row.match(/^"([^"]+)"/)?.[1] ?? '');
			if (!URL.canParse(href, STEAM_STORE)) return [];
			const offer = new URL(href, STEAM_STORE);
			if (offer.origin !== STEAM_STORE || offer.username || offer.password) return [];
			const [, kind, id] = offer.pathname.match(/^\/(app|sub|bundle)\/(\d+)(?:\/|$)/) ?? [];
			const title = row.match(/<span class="title">([^<]*)/)?.[1];
			const worth = row.match(/discount_original_price">([^<]*)/)?.[1]?.trim();
			const finalPrice = row.match(/discount_final_price">([^<]*)/)?.[1]?.trim();
			// Steam's "free" search can include paid apps that are part of a free package.
			if (!id || !title || !worth || !/^(?:\$0\.00|free)$/i.test(finalPrice ?? '')) return [];
			const capsule = row.match(/<img\s+src="([^"]+)"/)?.[1];
			offer.searchParams.delete('snr');
			return [{ id, kind, title, worth, url: offer.href, capsule }];
		});
		const appIds = rows.filter((row) => row.kind === 'app').map((row) => Number(row.id));
		const items = appIds.length ? await getSteamItems(appIds) : new Map<number, SteamItem>();
		return rows.map(({ id, kind, title, worth, url, capsule }) => {
			const isApp = kind === 'app';
			const item = isApp ? items.get(Number(id)) : undefined;
			const format = item?.assets?.asset_url_format;
			const header = item?.assets?.header;
			return {
				id: isApp ? id : `steam-${kind}-${id}`,
				title: decodeEntities(title),
				image:
					isApp
						? format && header
							? STEAM_ASSETS + format.replace('${FILENAME}', header)
							: `${STEAM_ASSETS}steam/apps/${id}/header.jpg`
						: decodeEntities(capsule ?? ''),
				url,
				worth,
				endDate: null,
				dlc: item?.type === STEAM_DLC_TYPE,
				platforms: ['PC', 'Steam'],
				users: null,
				steamHeader: isApp
			};
		});
	}, false);

const STEAM_ASSETS = 'https://shared.akamai.steamstatic.com/store_item_assets/';
const STEAM_STORE = 'https://store.steampowered.com';
const STEAM_DLC_TYPE = 4;

interface SteamItem {
	id: number;
	type?: number;
	assets?: { asset_url_format?: string; header?: string };
}

/** Item type and art paths; newer apps keep their header image in a hashed folder. */
async function getSteamItems(appIds: number[]): Promise<Map<number, SteamItem>> {
	const input = {
		ids: appIds.map((appid) => ({ appid })),
		context: { language: 'english', country_code: 'US' },
		data_request: { include_assets: true }
	};
	try {
		const data = await getJson<{ response?: { store_items?: SteamItem[] } }>(
			`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(JSON.stringify(input))}`
		);
		return new Map((data.response?.store_items ?? []).map((i) => [i.id, i]));
	} catch (err) {
		console.error('[freegames] steam item lookup failed:', err);
		return new Map();
	}
}

const decodeEntities = (value: string) =>
	value.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
