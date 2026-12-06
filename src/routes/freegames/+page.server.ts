// routes/freegames/+page.server.ts
import type { PageServerLoad } from './$types';
import { getGiveaways, giveawayToStoreGame } from '$lib/server/gamerPower';
import { getLootFeed, type LootFeed } from '$lib/server/lootScraper';
import { getEpicFreeGames, getGogFreeGames, getSteamFreeGames } from '$lib/server/storeFreeGames';
import type { Giveaway, StoreGame } from '$lib/types/freegames';

async function orEmpty<T>(name: string, promise: Promise<T[]>): Promise<T[]> {
	try {
		return await promise;
	} catch (err) {
		console.error(`[freegames] ${name} unavailable:`, err);
		return [];
	}
}

const normalize = (title: string) => title.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * One card per title across the given lists. The first copy wins, and later copies only fill in
 * what it lacks (an end date, a price, a claim count).
 */
function merge(...lists: StoreGame[][]): StoreGame[] {
	const byTitle = new Map<string, StoreGame>();
	for (const game of lists.flat()) {
		const key = normalize(game.title);
		const first = byTitle.get(key);
		if (!first) {
			byTitle.set(key, { ...game });
			continue;
		}
		first.endDate ??= game.endDate;
		first.worth ??= game.worth;
		first.users ??= game.users;
	}
	return [...byTitle.values()];
}

/** Drops games already listed in another section. */
const without = (games: StoreGame[], listed: StoreGame[]) => {
	const seen = new Set(listed.map((g) => normalize(g.title)));
	return games.filter((g) => !seen.has(normalize(g.title)));
};

/** GamerPower lists its own app and browser extension as giveaways. */
const isGamerPowerPromo = (g: Giveaway) => /gamerpower|giveaway alerts/i.test(g.title);

/** Keys handed out through Alienware Arena, which need an account and reward points. */
const isAlienware = (g: Giveaway) => /alienware/i.test(`${g.description} ${g.instructions}`);

/** Without a listed price it's usually a playtest, beta or promo code rather than a game to keep. */
const hasPrice = (g: StoreGame) => g.worth !== null;

/** Soonest-ending first; offers with no end date go last. */
const endTime = (g: StoreGame) => (g.endDate ? Date.parse(g.endDate) : Infinity);

const STORE_PLATFORMS = ['Epic Games Store', 'GOG', 'Steam', 'Itch.io'];

const loot = (feed: LootFeed, store: string) => orEmpty(`lootscraper ${feed}`, getLootFeed(feed, ['PC', store]));

export const load: PageServerLoad = async () => {
	const [epic, gog, steam, all, lsEpic, lsGog, lsSteam, lsSteamLoot, lsItch, lsAmazon, lsAmazonLoot] =
		await Promise.all([
			orEmpty('epic', getEpicFreeGames()),
			orEmpty('gog', getGogFreeGames()),
			orEmpty('steam', getSteamFreeGames()),
			orEmpty('gamerpower', getGiveaways()),
			loot('epic_game', 'Epic Games Store'),
			loot('gog_game', 'GOG'),
			loot('steam_game', 'Steam'),
			loot('steam_loot', 'Steam'),
			loot('itch_game', 'Itch.io'),
			loot('amazon_game', 'Amazon Luna'),
			loot('amazon_loot', 'Amazon Luna')
		]);

	const giveaways = all.filter((g) => !isGamerPowerPromo(g) && !isAlienware(g));
	const onStore = (name: string) =>
		giveaways.filter((g) => g.platforms.includes(name)).map(giveawayToStoreGame);

	const stores = {
		epic: merge(epic, onStore('Epic Games Store'), lsEpic).filter(hasPrice),
		gog: merge(gog, onStore('GOG'), lsGog).filter(hasPrice),
		steam: merge(steam, onStore('Steam'), lsSteam, lsSteamLoot).filter(hasPrice),
		itch: merge(onStore('Itch.io'), lsItch).filter(hasPrice)
	};
	const listed = Object.values(stores).flat();
	const amazon = without(merge(lsAmazon, lsAmazonLoot), listed)
		.filter(hasPrice)
		.sort((a, b) => endTime(a) - endTime(b));
	const other = without(
		merge(
			giveaways
				.filter((g) => !STORE_PLATFORMS.some((name) => g.platforms.includes(name)))
				.map(giveawayToStoreGame)
		),
		[...listed, ...amazon]
	).filter(hasPrice);

	return { ...stores, amazon, other };
};
