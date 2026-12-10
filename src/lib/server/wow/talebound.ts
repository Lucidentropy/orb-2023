// Guild progress in Talebound, read only from achievements already in the cache.
import { wowCacheEntry, wowCacheFetch, wowCacheLastWrite } from '$lib/server/cacheHandler';
import { WOW_EDITIONS } from '$lib/data/wow/editions';
import { region, TTL } from './blizzard';
import { getLatestRoster } from './roster';
import { detectMains } from '$lib/wow/alts';
import { characterSlug } from '$lib/wow/characters';
import type {
	WowAchievementsResponse,
	WowEnrichedMember,
	WowTaleboundDifficulty,
	WowTaleboundMember,
	WowTaleboundResponse
} from '$lib/types/wow';

// The Talebound category with its Bosses and Levels sub-categories, and the one under Expansion Features.
const CATEGORY_IDS = [15625, 15627, 15628, 15631];
const BOSS_CATEGORY_ID = 15627;
const TRAVELERS_FORTUNE_ID = 63818;
const DEFAULT_DUCAT_GOAL = 500_000;
const DIFFICULTY_PREFIXES: [string, WowTaleboundDifficulty][] = [
	['Heroic: ', 3],
	['Veteran: ', 2]
];

interface CachedCategory {
	achievements?: { id: number; name: string }[];
}

interface CachedAchievement {
	criteria?: { amount?: number; child_criteria?: { amount?: number }[] };
}

const journalEntry = <T>(...parts: string[]) =>
	wowCacheEntry<T>(['journal', region, ...parts]).then((e) => e?.data ?? null);

/** Boss names in the game's order, and the boss and difficulty each kill achievement stands for. */
function bossAchievements(category: CachedCategory | null) {
	const names: string[] = [];
	const byId = new Map<number, { boss: number; difficulty: WowTaleboundDifficulty }>();
	for (const a of category?.achievements ?? []) {
		const [prefix, difficulty] = DIFFICULTY_PREFIXES.find(([p]) => a.name.startsWith(p)) ?? ['', 1];
		const name = a.name.slice(prefix.length);
		let boss = names.indexOf(name);
		if (boss === -1) boss = names.push(name) - 1;
		byId.set(a.id, { boss, difficulty });
	}
	return { names, byId };
}

/** Ducats a Traveler's Fortune entry has counted, which Blizzard nests in a lone child criterion. */
function ducatsEarned(criteria?: CachedAchievement['criteria']) {
	return criteria?.child_criteria?.[0]?.amount ?? criteria?.amount ?? 0;
}

async function memberProgress(
	member: WowEnrichedMember,
	talebound: Set<number>,
	bosses: ReturnType<typeof bossAchievements>,
	ducatGoal: number
): Promise<WowTaleboundMember | null> {
	const name = member.character?.name;
	const realm = member.character?.realm?.slug;
	if (!name || !realm) return null;

	const entry = await wowCacheEntry<WowAchievementsResponse>([
		'char',
		region,
		realm,
		characterSlug(name),
		'achievements'
	]);
	const achievements = entry?.data?.achievements ?? [];
	const done = achievements.filter((a) => a.completed_timestamp && talebound.has(a.id));
	if (!done.length) return null;

	const kills = bosses.names.map(() => 0 as WowTaleboundDifficulty);
	for (const a of done) {
		const kill = bosses.byId.get(a.id);
		if (kill && kill.difficulty > kills[kill.boss]) kills[kill.boss] = kill.difficulty;
	}

	const fortune = achievements.find((a) => a.id === TRAVELERS_FORTUNE_ID);
	const ducats = fortune?.completed_timestamp
		? Math.max(ducatGoal, ducatsEarned(fortune.criteria))
		: ducatsEarned(fortune?.criteria);

	return {
		id: member.character?.id ?? 0,
		name,
		realm,
		avatarUrl: member.avatarUrl ?? null,
		ducats,
		earned: done.length,
		bosses: kills
	};
}

async function buildProgress(): Promise<WowTaleboundResponse> {
	const [roster, fortune, ...categories] = await Promise.all([
		getLatestRoster('retail'),
		journalEntry<CachedAchievement>('achievement', String(TRAVELERS_FORTUNE_ID)),
		...CATEGORY_IDS.map((id) => journalEntry<CachedCategory>('achievement-category', String(id)))
	]);

	const talebound = new Set(categories.flatMap((c) => (c?.achievements ?? []).map((a) => a.id)));
	const bosses = bossAchievements(categories[CATEGORY_IDS.indexOf(BOSS_CATEGORY_ID)]);
	const ducatGoal = ducatsEarned(fortune?.criteria) || DEFAULT_DUCAT_GOAL;

	const members = ((roster.roster?.members ?? []) as WowEnrichedMember[]).filter(
		(m) => m.active !== false
	);
	const mainIds = detectMains(members);
	const mains = members.filter((m) => mainIds.has(m.character?.id ?? -1));

	const progress = await Promise.all(
		mains.map((m) => memberProgress(m, talebound, bosses, ducatGoal))
	);

	return {
		bosses: bosses.names,
		ducatGoal,
		members: progress.filter((p): p is WowTaleboundMember => !!p)
	};
}

interface StoredProgress {
	/** The newest roster or achievements write this was built from. */
	asOf: number;
	progress: WowTaleboundResponse;
}

/** When the retail roster or any character's achievements were last written. */
async function lastSourceWrite() {
	const { realmSlug, guildSlug } = WOW_EDITIONS.retail;
	const times = await Promise.all([
		wowCacheLastWrite(['char', region], 'achievements'),
		wowCacheLastWrite(['daily-roster', region, realmSlug, guildSlug])
	]);
	return Math.max(...times);
}

/**
 * Every main with a Talebound achievement, using only what is already cached. The result is
 * kept in its own row and rebuilt only once the roster or someone's achievements are rewritten.
 */
export async function getTaleboundProgress(): Promise<WowTaleboundResponse> {
	const asOf = await lastSourceWrite();
	const stored = await wowCacheFetch<StoredProgress>(
		['talebound', region],
		async () => ({ asOf, progress: await buildProgress() }),
		{ ttlMs: TTL.journal, isFresh: (entry) => entry.data.asOf >= asOf }
	);
	return stored.progress;
}
