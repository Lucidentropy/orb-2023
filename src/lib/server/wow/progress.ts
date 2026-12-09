// Achievements and dungeon/raid progress for one retail character.
import { fetchProfile } from './character';
import { region, locale, TTL, apiUrl, apiQuery, getAccessToken, cachedFetch, batchedMap, charBaseUrl, profileNs } from './blizzard';
import type {
	WowAchievementCategory,
	WowAchievementEntry,
	WowAchievementSummary,
	WowAchievementsResponse,
	WowBestKey,
	WowEncountersResponse,
	WowExpansionProgress,
	WowInstanceDifficulty,
	WowInstanceProgress,
	WowJournalExpansion,
	WowKeystoneSeasonResponse,
	WowMediaResponse,
	WowOwnCriterion,
	WowProgressData
} from '$lib/types/wow';

const JOURNAL_TTL = TTL.journal;
const CURRENT_SEASON = 'Current Season';
// A journal entry for the Mythic+ system itself, listed among the season's dungeons.
const NOT_INSTANCES = new Set(['Keystone Dungeons']);
const RECENT_COUNT = 8;
const ACHIEVEMENT_TTL = TTL.achievementData;
// Left out of the overall total, as the game does: neither can be completed.
const UNCOUNTED_CATEGORIES = new Set([81, 15234]);

// Easiest first, so the last entry with kills is the highest cleared.
const DIFFICULTY_ORDER = [
	'LEGACY_10_MAN',
	'LEGACY_25_MAN',
	'LFR',
	'NORMAL',
	'LEGACY_10_MAN_HEROIC',
	'LEGACY_25_MAN_HEROIC',
	'HEROIC',
	'MYTHIC',
	'MYTHIC_KEYSTONE'
];

interface StaticCategory {
	id: number;
	name: string;
	display_order?: number;
	is_guild_category?: boolean;
	subcategories?: { id: number; name: string }[];
	aggregates_by_faction?: Record<'alliance' | 'horde', { quantity: number; points: number }>;
}

/** Every character achievement category, with its sub-categories and how many achievements it holds. */
async function getAchievementCategories(accessToken: string) {
	const ns = apiQuery('static');
	const index = await cachedFetch<{ root_categories?: { id: number }[]; categories?: { id: number }[] }>(
		['journal', region, 'achievement-categories'],
		JOURNAL_TTL,
		`${apiUrl}/data/wow/achievement-category/index?${ns}`,
		accessToken
	);
	const ids = [...(index.root_categories ?? []), ...(index.categories ?? [])].map((c) => c.id);
	const categories = await batchedMap(
		ids,
		(id) =>
			cachedFetch<StaticCategory>(
				['journal', region, 'achievement-category', String(id)],
				JOURNAL_TTL,
				`${apiUrl}/data/wow/achievement-category/${id}?${ns}`,
				accessToken
			).catch(() => null),
		10
	);
	const byId = new Map(categories.filter((c): c is StaticCategory => !!c).map((c) => [c.id, c]));
	const roots = (index.root_categories ?? [])
		.map((c) => byId.get(c.id))
		.filter((c): c is StaticCategory => !!c && !c.is_guild_category)
		.sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
	return { roots, byId };
}

interface StaticCriterion {
	id: number;
	amount?: number;
	description?: string;
	achievement?: { id: number; name?: string };
	child_criteria?: StaticCriterion[];
}

/** The criteria the game lists under an achievement, skipping a lone wrapper such as Loremaster's. */
function listedCriteria(criteria?: StaticCriterion) {
	let children = criteria?.child_criteria ?? [];
	while (children.length === 1 && children[0].child_criteria?.length) {
		children = children[0].child_criteria;
	}
	return children
		.map((c) => ({
			id: c.id,
			name: c.description || c.achievement?.name || '',
			achievementId: c.achievement?.id ?? null
		}))
		.filter((c) => c.name);
}

/** The count an achievement tracks, which Blizzard sometimes nests in a lone child criterion. */
function countedAmount(criteria?: { amount?: number; child_criteria?: { amount?: number }[] }) {
	if (criteria?.amount) return criteria.amount;
	const children = criteria?.child_criteria ?? [];
	return children.length === 1 ? (children[0].amount ?? 0) : 0;
}

/** Ids of every criterion the character has finished, at any depth. */
function doneCriteria(criteria: WowOwnCriterion[] = []): number[] {
	return criteria.flatMap((c) => [
		...(c.is_completed ? [c.id] : []),
		...doneCriteria(c.child_criteria)
	]);
}

interface StaticAchievement {
	description?: string;
	points?: number;
	display_order?: number;
	criteria?: StaticCriterion & { amount?: number };
	requirements?: { faction?: { type?: string } };
	next_achievement?: { id: number };
	prerequisite_achievement?: { id: number };
	reward_description?: string;
	reward_item?: { id: number };
}

async function getAchievementDetails(id: number, accessToken: string) {
	const ns = apiQuery('static');
	const [achievement, media] = await Promise.all([
		cachedFetch<StaticAchievement>(
			['journal', region, 'achievement', String(id)],
			ACHIEVEMENT_TTL,
			`${apiUrl}/data/wow/achievement/${id}?${ns}`,
			accessToken
		).catch(() => null),
		cachedFetch<WowMediaResponse>(
			['journal', region, 'achievement-media', String(id)],
			ACHIEVEMENT_TTL,
			`${apiUrl}/data/wow/media/achievement/${id}?${ns}`,
			accessToken
		).catch(() => null)
	]);
	return {
		description: achievement?.description ?? '',
		points: achievement?.points ?? 0,
		icon: media?.assets?.find((a) => a.key === 'icon')?.value ?? null,
		goal: countedAmount(achievement?.criteria),
		faction: achievement?.requirements?.faction?.type?.toLowerCase() ?? null,
		order: achievement?.display_order ?? 0,
		next: achievement?.next_achievement?.id ?? null,
		previous: achievement?.prerequisite_achievement?.id ?? null,
		criteria: listedCriteria(achievement?.criteria),
		reward: achievement?.reward_description
			? { text: achievement.reward_description, itemId: achievement.reward_item?.id ?? null }
			: null
	};
}

async function summarizeAchievements(
	data: WowAchievementsResponse | null,
	faction: 'alliance' | 'horde',
	accessToken: string
): Promise<WowAchievementSummary | null> {
	if (!data) return null;

	const [{ roots, byId }, recent] = await Promise.all([
		getAchievementCategories(accessToken).catch(() => ({ roots: [], byId: new Map() })),
		batchedMap(
			(data.achievements ?? [])
				.filter((a) => a.completed_timestamp && a.achievement?.name)
				.sort((a, b) => (b.completed_timestamp ?? 0) - (a.completed_timestamp ?? 0))
				.slice(0, RECENT_COUNT),
			async (a) => {
				const { description, points, icon, reward } = await getAchievementDetails(a.id, accessToken);
				return { id: a.id, name: a.achievement!.name, completedAt: a.completed_timestamp!, description, points, icon, reward };
			},
			6
		)
	]);

	const earned = new Map(
		(data.category_progress ?? []).map((c) => [c.category?.id, { count: c.quantity ?? 0, points: c.points ?? 0 }])
	);
	const category = (c: StaticCategory | { id: number; name: string }): WowAchievementCategory => {
		const full = byId.get(c.id) as StaticCategory | undefined;
		return {
			id: c.id,
			name: c.name,
			earned: earned.get(c.id)?.count ?? 0,
			points: earned.get(c.id)?.points ?? 0,
			total: full?.aggregates_by_faction?.[faction]?.quantity ?? 0,
			children: (full?.subcategories ?? []).map(category)
		};
	};
	const categories = roots.map(category);
	const counted = categories.filter((c) => !UNCOUNTED_CATEGORIES.has(c.id) && c.total);

	return {
		earned: data.total_quantity ?? 0,
		points: data.total_points ?? 0,
		overall: {
			earned: counted.reduce((sum, c) => sum + c.earned, 0),
			total: counted.reduce((sum, c) => sum + c.total, 0)
		},
		categories,
		recent
	};
}

/** Difficulties with at least one kill, keyed by journal instance id. */
function killsByInstance(...responses: (WowEncountersResponse | null)[]) {
	const map = new Map<number, WowInstanceDifficulty[]>();
	for (const response of responses) {
		for (const exp of response?.expansions ?? []) {
			for (const inst of exp.instances ?? []) {
				const id = inst.instance?.id;
				if (!id) continue;
				const difficulties = (inst.modes ?? [])
					// Some dungeon modes come back with an empty difficulty; there is nothing to label them by.
					.filter((m) => m.difficulty?.type && (m.progress?.completed_count ?? 0) > 0)
					.map((m) => ({
						type: m.difficulty!.type,
						name: m.difficulty!.name,
						completed: m.progress?.completed_count ?? 0,
						total: m.progress?.total_count ?? 0,
						bosses: (m.progress?.encounters ?? []).map((e) => ({
							id: e.encounter?.id ?? 0,
							name: e.encounter?.name ?? '',
							kills: e.completed_count ?? 0
						}))
					}))
					.sort((a, b) => DIFFICULTY_ORDER.indexOf(a.type) - DIFFICULTY_ORDER.indexOf(b.type));
				map.set(id, difficulties);
			}
		}
	}
	return map;
}

interface JournalInstance {
	id: number;
	minimum_level?: number;
	description?: string;
	encounters?: { id: number; name: string }[];
	modes?: { mode: { type: string } }[];
}

/** Journal details for every listed instance: its bosses, difficulties and minimum level. */
async function getInstances(journal: WowJournalExpansion[], accessToken: string) {
	const ids = [...new Set(journal.flatMap((e) => [...(e.raids ?? []), ...(e.dungeons ?? [])].map((i) => i.id)))];
	const instances = await batchedMap(
		ids,
		(id) =>
			cachedFetch<JournalInstance>(
				['journal', region, 'instance', String(id)],
				JOURNAL_TTL,
				`${apiUrl}/data/wow/journal-instance/${id}?${apiQuery('static')}`,
				accessToken
			).catch(() => null),
		10
	);
	const found = instances.filter((i): i is JournalInstance => !!i);
	await Promise.all(found.map((i) => labelFactionEncounters(i, accessToken)));
	return new Map(found.map((i) => [i.id, i]));
}

/**
 * Some fights have an Alliance and a Horde version under the same name (Icecrown's
 * gunship battle). Only those get looked up, to add the faction to each name.
 */
async function labelFactionEncounters(instance: JournalInstance, accessToken: string) {
	const encounters = instance.encounters ?? [];
	const counts = new Map<string, number>();
	for (const e of encounters) counts.set(e.name, (counts.get(e.name) ?? 0) + 1);
	const twins = encounters.filter((e) => (counts.get(e.name) ?? 0) > 1);
	await Promise.all(
		twins.map(async (e) => {
			const details = await cachedFetch<{ faction?: { name?: string } }>(
				['journal', region, 'encounter', String(e.id)],
				JOURNAL_TTL,
				`${apiUrl}/data/wow/journal-encounter/${e.id}?${apiQuery('static')}`,
				accessToken
			).catch(() => null);
			if (details?.faction?.name) e.name = `${e.name} (${details.faction.name})`;
		})
	);
}

/** The wide banner image for each instance, as the in-game adventure guide shows. */
async function getInstanceTiles(ids: number[], accessToken: string) {
	const tiles = await batchedMap(
		ids,
		async (id) => {
			const media = await cachedFetch<WowMediaResponse>(
				['journal', region, 'instance-media', String(id)],
				ACHIEVEMENT_TTL,
				`${apiUrl}/data/wow/media/journal-instance/${id}?${apiQuery('static')}`,
				accessToken
			).catch(() => null);
			return [id, media?.assets?.find((a) => a.key === 'tile')?.value ?? null] as const;
		},
		10
	);
	return new Map(tiles);
}

/**
 * Blizzard only lists the bosses a character has killed, so partly cleared
 * difficulties get the rest from the journal with no kills.
 */
function withMissingBosses(kills: Map<number, WowInstanceDifficulty[]>, instances: Map<number, JournalInstance>) {
	for (const [id, diffs] of kills) {
		const encounters = instances.get(id)?.encounters;
		if (!encounters?.length) continue;
		for (const d of diffs) {
			if (d.completed >= d.total) continue;
			const killed = new Map(d.bosses.map((b) => [b.id, b.kills]));
			d.bosses = encounters.map((e) => ({ id: e.id, name: e.name, kills: killed.get(e.id) ?? 0 }));
		}
	}
	return kills;
}

/** Every expansion's dungeons and raids from the adventure journal, newest first. */
async function getJournal(accessToken: string): Promise<WowJournalExpansion[]> {
	const ns = apiQuery('static');
	const index = await cachedFetch<{ tiers?: { id: number; name: string }[] }>(
		['journal', region, 'expansion-index'],
		JOURNAL_TTL,
		`${apiUrl}/data/wow/journal-expansion/index?${ns}`,
		accessToken
	);
	const expansions = await batchedMap(
		index.tiers ?? [],
		(tier) =>
			cachedFetch<WowJournalExpansion>(
				['journal', region, 'expansion', String(tier.id)],
				JOURNAL_TTL,
				`${apiUrl}/data/wow/journal-expansion/${tier.id}?${ns}`,
				accessToken
			).catch(() => null),
		6
	);
	// The index isn't in release order. Higher ids are newer, apart from the
	// "Current Season" tier, which goes first.
	const rank = (e: WowJournalExpansion) => (e.name === CURRENT_SEASON ? Infinity : e.id);
	return expansions
		.filter((e): e is WowJournalExpansion => !!e)
		.sort((a, b) => rank(b) - rank(a));
}

async function getCurrentKeystoneSeason(accessToken: string): Promise<number | null> {
	const index = await cachedFetch<{ current_season?: { id: number } }>(
		['journal', region, 'keystone-season'],
		TTL.guild,
		`${apiUrl}/data/wow/mythic-keystone/season/index?namespace=dynamic-${region}&locale=${locale}`,
		accessToken
	);
	return index.current_season?.id ?? null;
}

/** This season's Mythic+ rating and best runs, or null if the character hasn't run keys in it. */
async function getKeystoneSeason(base: string, ns: string, key: string[], accessToken: string, bust: boolean) {
	const [profile, season] = await Promise.all([
		cachedFetch<{ seasons?: { id: number }[] }>(
			[...key, 'mythic-keystone'],
			TTL.character,
			`${base}/mythic-keystone-profile?${ns}`,
			accessToken,
			bust
		),
		getCurrentKeystoneSeason(accessToken)
	]);
	if (!season || !profile.seasons?.some((s) => s.id === season)) return null;
	const fetchSeason = (refetch: boolean) =>
		cachedFetch<WowKeystoneSeasonResponse>(
			[...key, 'mythic-keystone-season'],
			TTL.character,
			`${base}/mythic-keystone-profile/season/${season}?${ns}`,
			accessToken,
			refetch
		);
	// The cache key has no season id, so a copy from an earlier season is replaced.
	const data = await fetchSeason(bust);
	return data.season?.id === season ? data : fetchSeason(true);
}

export async function getCharacterProgress(realm: string, name: string, bust = false): Promise<WowProgressData> {
	const accessToken = await getAccessToken();
	const base = charBaseUrl(realm, name);
	const ns = profileNs(realm);
	const key = ['char', region, realm, name];

	const section = <T extends object>(id: string, ttl: number, path: string) =>
		cachedFetch<T>([...key, id], ttl, `${base}/${path}?${ns}`, accessToken, bust).catch(() => null);

	const [achievementData, raids, dungeons, keystone, journal, profile] = await Promise.all([
		section<WowAchievementsResponse>('achievements', TTL.achievements, 'achievements'),
		section<WowEncountersResponse>('raids', TTL.character, 'encounters/raids'),
		section<WowEncountersResponse>('dungeons', TTL.character, 'encounters/dungeons'),
		getKeystoneSeason(base, ns, key, accessToken, bust).catch(() => null),
		getJournal(accessToken).catch(() => []),
		fetchProfile<{ faction?: { type?: string } }>(realm, name, accessToken).catch(() => null)
	]);

	const faction = profile?.faction?.type === 'HORDE' ? 'horde' : 'alliance';
	const [achievements, instances] = await Promise.all([
		summarizeAchievements(achievementData, faction, accessToken),
		getInstances(journal, accessToken)
	]);
	const tiles = await getInstanceTiles([...instances.keys()], accessToken);
	const kills = withMissingBosses(killsByInstance(raids, dungeons), instances);

	// Keystone runs use their own dungeon ids, so they are matched to journal instances by name.
	const bestKeys = new Map<string, WowBestKey>();
	for (const run of keystone?.best_runs ?? []) {
		const dungeonName = run.dungeon?.name?.toLowerCase();
		if (!dungeonName) continue;
		const timed = !!run.is_completed_within_time;
		const prev = bestKeys.get(dungeonName);
		if (!prev || run.keystone_level > prev.level || (run.keystone_level === prev.level && timed)) {
			bestKeys.set(dungeonName, {
				level: run.keystone_level,
				timed,
				duration: run.duration ?? null,
				completedAt: run.completed_timestamp ?? null,
				rating: run.mythic_rating?.rating ?? null,
				affixes: (run.keystone_affixes ?? []).map((a) => ({ id: a.id, name: a.name })),
				party: (run.members ?? []).map((m) => ({
					name: m.character?.name ?? 'Unknown',
					realm: m.character?.realm?.slug ?? null,
					spec: m.specialization?.name ?? null,
					itemLevel: m.equipped_item_level ?? null
				}))
			});
		}
	}

	const instance = (i: { id: number; name: string }): WowInstanceProgress => ({
		id: i.id,
		name: i.name,
		tile: tiles.get(i.id) ?? null,
		description: instances.get(i.id)?.description ?? null,
		bosses: (instances.get(i.id)?.encounters ?? []).map((e) => ({ id: e.id, name: e.name })),
		modes: (instances.get(i.id)?.modes ?? []).map((m) => m.mode.type),
		difficulties: kills.get(i.id) ?? [],
		...(bestKeys.has(i.name.toLowerCase()) ? { bestKey: bestKeys.get(i.name.toLowerCase()) } : {})
	});

	// World bosses are listed as a raid of their own, the only kind with no minimum level.
	const isInstance = (i: { id: number; name: string }) =>
		!NOT_INSTANCES.has(i.name) && (!instances.has(i.id) || !!instances.get(i.id)?.minimum_level);
	const modesOf = (list: { id: number }[]) => {
		const types = new Set(list.flatMap((i) => instances.get(i.id)?.modes?.map((m) => m.mode.type) ?? []));
		return DIFFICULTY_ORDER.filter((t) => types.has(t));
	};

	const expansions: WowExpansionProgress[] = journal
		.map((exp) => {
			const raidList = (exp.raids ?? []).filter(isInstance);
			const dungeonList = (exp.dungeons ?? []).filter(isInstance);
			return {
				id: exp.id,
				name: exp.name,
				raids: raidList.map(instance),
				dungeons: dungeonList.map(instance),
				raidModes: modesOf(raidList),
				dungeonModes: modesOf(dungeonList)
			};
		})
		.filter((exp) => exp.raids.length || exp.dungeons.length);

	const rating = keystone?.mythic_rating;
	const color = rating?.color
		? `rgb(${Math.round(rating.color.r)}, ${Math.round(rating.color.g)}, ${Math.round(rating.color.b)})`
		: null;

	return {
		achievements,
		expansions,
		mythicRating: rating?.rating ? { rating: Math.round(rating.rating), color } : null
	};
}

/** The achievements directly in a category for one character, earned or not, in the game's order. */
export async function getCategoryAchievements(
	realm: string,
	name: string,
	categoryId: number
): Promise<WowAchievementEntry[]> {
	const accessToken = await getAccessToken();
	const category = await cachedFetch<{ achievements?: { id: number; name: string }[] }>(
		['journal', region, 'achievement-category', String(categoryId)],
		JOURNAL_TTL,
		`${apiUrl}/data/wow/achievement-category/${categoryId}?${apiQuery('static')}`,
		accessToken
	);
	return characterEntries(realm, name, category.achievements ?? [], accessToken);
}

const SEARCH_LIMIT = 40;

/** Achievements whose name holds the query, from Blizzard's full list, with the character's progress. */
export async function searchAchievements(
	realm: string,
	name: string,
	query: string
): Promise<WowAchievementEntry[]> {
	const accessToken = await getAccessToken();
	const index = await cachedFetch<{ achievements?: { id: number; name: string }[] }>(
		['journal', region, 'achievement-index'],
		JOURNAL_TTL,
		`${apiUrl}/data/wow/achievement/index?${apiQuery('static')}`,
		accessToken
	);
	const q = query.toLowerCase();
	const matches = (index.achievements ?? [])
		.filter((a) => a.name.toLowerCase().includes(q))
		.slice(0, SEARCH_LIMIT);
	return characterEntries(realm, name, matches, accessToken);
}

/** Turns achievement ids into list entries, with the character's progress on each. */
async function characterEntries(
	realm: string,
	name: string,
	achievements: { id: number; name: string }[],
	accessToken: string
): Promise<WowAchievementEntry[]> {
	const key = ['char', region, realm, name];
	const [data, profile] = await Promise.all([
		cachedFetch<WowAchievementsResponse>(
			[...key, 'achievements'],
			TTL.achievements,
			`${charBaseUrl(realm, name)}/achievements?${profileNs(realm)}`,
			accessToken
		).catch(() => null),
		fetchProfile<{ faction?: { type?: string } }>(realm, name, accessToken).catch(() => null)
	]);
	const faction = profile?.faction?.type?.toLowerCase();
	const mine = new Map((data?.achievements ?? []).map((a) => [a.id, a]));

	const entries = await batchedMap(
		achievements,
		async (a) => {
			const details = await getAchievementDetails(a.id, accessToken);
			const own = mine.get(a.id);
			return {
				entry: {
					id: a.id,
					name: a.name,
					description: details.description,
					points: details.points,
					icon: details.icon,
					completedAt: own?.completed_timestamp ?? null,
					progress:
						!own?.completed_timestamp && details.goal > 1
							? { amount: countedAmount(own?.criteria), goal: details.goal }
							: null,
					criteriaDone: doneCriteria(own?.criteria?.child_criteria),
					criteria: details.criteria.length > 1 ? details.criteria : undefined,
					next: details.next,
					previous: details.previous,
					reward: details.reward
				},
				order: details.order,
				faction: details.faction
			};
		},
		10
	);

	return entries
		.filter((e) => !e.faction || !faction || e.faction === faction || e.entry.completedAt)
		.sort((a, b) => a.order - b.order)
		.map((e) => e.entry);
}
