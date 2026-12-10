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
const STORY_CATEGORY_ID = 15628;
const TRAVELERS_FORTUNE_ID = 63818;
const FINALE = 'Finale';
// Bumped when the stored result changes shape, so an older row is rebuilt.
const STORED_VERSION = 4;
const DEFAULT_DUCAT_GOAL = 500_000;
const DIFFICULTY_PREFIXES: [string, WowTaleboundDifficulty][] = [
	['Heroic: ', 3],
	['Veteran: ', 2]
];

interface CachedCategory {
	achievements?: { id: number; name: string }[];
}

interface CachedAchievement {
	criteria?: {
		amount?: number;
		child_criteria?: { amount?: number; achievement?: { id: number } }[];
	};
}

const journalEntry = <T>(...parts: string[]) =>
	wowCacheEntry<T>(['journal', region, ...parts]).then((e) => e?.data ?? null);

/**
 * A category whose achievements come in Normal, "Veteran: " and "Heroic: " versions: the names
 * in the game's order, the Normal achievement for each, and what each achievement stands for.
 */
function tieredAchievements(category: CachedCategory | null) {
	const names: string[] = [];
	const normalIds: number[] = [];
	const byId = new Map<number, { index: number; difficulty: WowTaleboundDifficulty }>();
	for (const a of category?.achievements ?? []) {
		const [prefix, difficulty] = DIFFICULTY_PREFIXES.find(([p]) => a.name.startsWith(p)) ?? ['', 1];
		const name = a.name.slice(prefix.length);
		let index = names.indexOf(name);
		if (index === -1) index = names.push(name) - 1;
		if (difficulty === 1) normalIds[index] = a.id;
		byId.set(a.id, { index, difficulty });
	}
	return { names, normalIds, byId };
}

type Tiered = ReturnType<typeof tieredAchievements>;

/** "The Tale of the Court of Night" -> "The Court of Night". */
function storyName(tale: string) {
	const name = tale.replace(/^The Tale of /, '');
	return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * The stories, from the Levels achievements whose criteria are all boss kills (which leaves out
 * the one for finishing every story), with the bosses each one holds.
 */
async function findStories(tales: Tiered, bosses: Tiered) {
	const found = await Promise.all(
		tales.normalIds.map(async (id, tale) => {
			const achievement = await journalEntry<CachedAchievement>('achievement', String(id));
			const kills = (achievement?.criteria?.child_criteria ?? []).map(
				(c) => bosses.byId.get(c.achievement?.id ?? -1)?.index
			);
			if (!kills.length || kills.some((k) => k === undefined)) return null;
			return { tale, name: storyName(tales.names[tale]), bosses: kills as number[] };
		})
	);
	return found.filter((s) => !!s);
}

/** Highest difficulty reached for each entry of a tiered category. */
function bestDifficulties(tiered: Tiered, done: { id: number }[]) {
	const best = tiered.names.map(() => 0 as WowTaleboundDifficulty);
	for (const a of done) {
		const hit = tiered.byId.get(a.id);
		if (hit && hit.difficulty > best[hit.index]) best[hit.index] = hit.difficulty;
	}
	return best;
}

/** Ducats a Traveler's Fortune entry has counted, which Blizzard nests in a lone child criterion. */
function ducatsEarned(criteria?: CachedAchievement['criteria']) {
	return criteria?.child_criteria?.[0]?.amount ?? criteria?.amount ?? 0;
}

interface Layout {
	talebound: Set<number>;
	bosses: Tiered;
	tales: Tiered;
	/** Each story's bosses and Levels achievement; null when there is none. */
	columns: { name: string; bosses: number[]; tale: number | null }[];
	ducatGoal: number;
}

async function memberProgress(
	member: WowEnrichedMember,
	{ talebound, bosses, tales, columns, ducatGoal }: Layout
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

	const kills = bestDifficulties(bosses, done);
	const told = bestDifficulties(tales, done);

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
		stories: columns.map((c) => ({
			bosses: c.bosses.map((b) => kills[b]),
			finished: c.tale === null ? 0 : told[c.tale]
		}))
	};
}

async function buildProgress(): Promise<WowTaleboundResponse> {
	const [roster, fortune, ...categories] = await Promise.all([
		getLatestRoster('retail'),
		journalEntry<CachedAchievement>('achievement', String(TRAVELERS_FORTUNE_ID)),
		...CATEGORY_IDS.map((id) => journalEntry<CachedCategory>('achievement-category', String(id)))
	]);

	const talebound = new Set(categories.flatMap((c) => (c?.achievements ?? []).map((a) => a.id)));
	const bosses = tieredAchievements(categories[CATEGORY_IDS.indexOf(BOSS_CATEGORY_ID)]);
	const tales = tieredAchievements(categories[CATEGORY_IDS.indexOf(STORY_CATEGORY_ID)]);
	const stories = await findStories(tales, bosses);
	// The bosses outside every story, finished off by the Levels achievement that isn't a story.
	const inStory = new Set(stories.flatMap((s) => s.bosses));
	const finaleTale = tales.names.findIndex((_, i) => !stories.some((s) => s.tale === i));
	// The boss that achievement names itself, The Final Confrontation, comes after the others.
	const finaleKills = new Set(
		(
			(await journalEntry<CachedAchievement>('achievement', String(tales.normalIds[finaleTale])))
				?.criteria?.child_criteria ?? []
		).map((c) => bosses.byId.get(c.achievement?.id ?? -1)?.index)
	);
	const finaleBosses = bosses.names
		.map((_, i) => i)
		.filter((i) => !inStory.has(i))
		.sort((a, b) => Number(finaleKills.has(a)) - Number(finaleKills.has(b)));
	const layout: Layout = {
		talebound,
		bosses,
		tales,
		columns: [
			...stories.map((s) => ({ name: s.name, bosses: s.bosses, tale: s.tale })),
			...(finaleBosses.length
				? [{ name: FINALE, bosses: finaleBosses, tale: finaleTale === -1 ? null : finaleTale }]
				: [])
		],
		ducatGoal: ducatsEarned(fortune?.criteria) || DEFAULT_DUCAT_GOAL
	};

	const members = ((roster.roster?.members ?? []) as WowEnrichedMember[]).filter(
		(m) => m.active !== false
	);
	const mainIds = detectMains(members);
	const mains = members.filter((m) => mainIds.has(m.character?.id ?? -1));

	const progress = await Promise.all(mains.map((m) => memberProgress(m, layout)));

	return {
		stories: layout.columns.map((c) => ({
			name: c.name,
			bosses: c.bosses.map((b) => bosses.names[b]),
			finish: c.tale === null ? null : tales.names[c.tale]
		})),
		ducatGoal: layout.ducatGoal,
		members: progress.filter((p): p is WowTaleboundMember => !!p)
	};
}

interface StoredProgress {
	version: number;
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
		async () => ({ version: STORED_VERSION, asOf, progress: await buildProgress() }),
		{
			ttlMs: TTL.journal,
			isFresh: (entry) => entry.data.version === STORED_VERSION && entry.data.asOf >= asOf
		}
	);
	return stored.progress;
}
