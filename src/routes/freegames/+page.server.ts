// routes/freegames/+page.server.ts
import type { PageServerLoad } from './$types';
import { getGiveaways, giveawayToStoreGame } from '$lib/server/gamerPower';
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

/** The store's own list, plus GamerPower's giveaways for that store that the store didn't list. */
function withGiveaways(games: StoreGame[], giveaways: Giveaway[]): StoreGame[] {
	const seen = new Set(games.map((g) => normalize(g.title)));
	const extra = giveaways.map(giveawayToStoreGame).filter((g) => !seen.has(normalize(g.title)));
	return [...games, ...extra];
}

/** GamerPower lists its own app and browser extension as giveaways. */
const isGamerPowerPromo = (g: Giveaway) => /gamerpower|giveaway alerts/i.test(g.title);

/** Keys handed out through Alienware Arena, which need an account and reward points. */
const isAlienware = (g: Giveaway) => /alienware/i.test(`${g.description} ${g.instructions}`);

/** Without a listed price it's usually a playtest, beta or promo code rather than a game to keep. */
const hasPrice = (g: StoreGame) => g.worth !== null;

const STORE_PLATFORMS = ['Epic Games Store', 'GOG', 'Steam', 'Itch.io'];

export const load: PageServerLoad = async () => {
	const [epic, gog, steam, all] = await Promise.all([
		orEmpty('epic', getEpicFreeGames()),
		orEmpty('gog', getGogFreeGames()),
		orEmpty('steam', getSteamFreeGames()),
		orEmpty('gamerpower', getGiveaways())
	]);

	const giveaways = all.filter((g) => !isGamerPowerPromo(g) && !isAlienware(g));
	const onStore = (name: string) => giveaways.filter((g) => g.platforms.includes(name));
	const other = giveaways.filter((g) => !STORE_PLATFORMS.some((name) => g.platforms.includes(name)));

	return {
		epic: withGiveaways(epic, onStore('Epic Games Store')).filter(hasPrice),
		gog: withGiveaways(gog, onStore('GOG')).filter(hasPrice),
		steam: withGiveaways(steam, onStore('Steam')).filter(hasPrice),
		itch: onStore('Itch.io').map(giveawayToStoreGame).filter(hasPrice),
		other: other.map(giveawayToStoreGame).filter(hasPrice)
	};
};
