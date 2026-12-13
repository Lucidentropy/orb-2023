import type { LegacyTribesListServer } from '$lib/types/tribes';

const BUDDY_KEY = 'tribes-buddy-list';
const FAVORITES_KEY = 'tribes-favorite-servers';
/** The game keeps sixteen past buddy searches (`$pref::buddyList0` to `15`). */
const BUDDY_LIMIT = 16;

export type BuddyList = { active: string; entries: string[] };

function read<T>(key: string, fallback: T): T {
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T) : fallback;
	} catch {
		return fallback;
	}
}

function write(key: string, value: unknown) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Storage can be full or blocked; the browser still works without it.
	}
}

export function loadBuddyList(): BuddyList {
	const list = read<BuddyList>(BUDDY_KEY, { active: '', entries: [] });
	return {
		active: typeof list.active === 'string' ? list.active : '',
		entries: Array.isArray(list.entries) ? list.entries.filter((e) => typeof e === 'string') : []
	};
}

/** Makes `search` the active buddy search and moves it to the top of the list, as `updateBuddyList()` does. */
export function useBuddy(list: BuddyList, search: string): BuddyList {
	const active = search.trim();
	if (!active) return saveBuddyList({ active: '', entries: list.entries });
	const entries = [active, ...list.entries.filter((e) => e !== active)].slice(0, BUDDY_LIMIT);
	return saveBuddyList({ active, entries });
}

export function removeBuddy(list: BuddyList, entry: string): BuddyList {
	return saveBuddyList({
		active: list.active === entry ? '' : list.active,
		entries: list.entries.filter((e) => e !== entry)
	});
}

function saveBuddyList(list: BuddyList) {
	write(BUDDY_KEY, list);
	return list;
}

/** Whether any player's name contains the buddy search, ignoring case. */
export function hasBuddy(server: LegacyTribesListServer, search: string) {
	if (!search) return false;
	const needle = search.toLowerCase();
	return (server.players ?? []).some((name) => name.toLowerCase().includes(needle));
}

/** Favorite servers by address, with their last known details so they stay listed while offline. */
export type FavoriteServers = Record<string, LegacyTribesListServer>;

export function loadFavorites(): FavoriteServers {
	const favorites = read<FavoriteServers>(FAVORITES_KEY, {});
	return favorites && typeof favorites === 'object' ? favorites : {};
}

export function toggleFavorite(favorites: FavoriteServers, server: LegacyTribesListServer) {
	const next = { ...favorites };
	if (next[server.address]) delete next[server.address];
	else next[server.address] = { ...server, players: [] };
	write(FAVORITES_KEY, next);
	return next;
}

/** Refreshes the saved details of favorites that answered, as the game rewrites GameServerList.cs. */
export function refreshFavorites(favorites: FavoriteServers, servers: LegacyTribesListServer[]) {
	const next = { ...favorites };
	for (const server of servers)
		if (next[server.address]) next[server.address] = { ...server, players: [] };
	write(FAVORITES_KEY, next);
	return next;
}
