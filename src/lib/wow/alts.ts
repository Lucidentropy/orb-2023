// Guesses which characters share an account by matching toy and pet counts. Retail only.
import type { WowEnrichedMember } from '$lib/types/wow';

const MIN_COLLECTION_COUNT = 5;

function collectionKey(member?: WowEnrichedMember | null): string | null {
	const toys = member?.toys;
	const pets = member?.pets;
	if (toys == null || pets == null) return null;
	if (toys < MIN_COLLECTION_COUNT || pets < MIN_COLLECTION_COUNT) return null;
	return `${toys}-${pets}`;
}

function compareMains(a: WowEnrichedMember, b: WowEnrichedMember): number {
	const level = (b.character?.level ?? 0) - (a.character?.level ?? 0);
	if (level) return level;
	const ilvl = (b.details?.equipped_item_level ?? -1) - (a.details?.equipped_item_level ?? -1);
	if (ilvl) return ilvl;
	return (b.achievementPoints ?? -1) - (a.achievementPoints ?? -1);
}

export function compareAlts(a: WowEnrichedMember, b: WowEnrichedMember): number {
	const level = (b.character?.level ?? 0) - (a.character?.level ?? 0);
	if (level) return level;
	return (a.character?.name ?? '').localeCompare(b.character?.name ?? '');
}

/** One group per presumed account, each with its main first. */
export function groupByAccount(members: WowEnrichedMember[]): WowEnrichedMember[][] {
	const buckets = new Map<string, WowEnrichedMember[]>();
	for (const member of members) {
		const key = collectionKey(member) ?? `solo-${member.character?.id}`;
		if (!buckets.has(key)) buckets.set(key, []);
		buckets.get(key)!.push(member);
	}
	return [...buckets.values()].map((group) => group.sort(compareMains));
}

export function detectMains(members: WowEnrichedMember[]): Set<number> {
	const ids = new Set<number>();
	for (const [main] of groupByAccount(members)) {
		const id = main.character?.id;
		if (id != null) ids.add(id);
	}
	return ids;
}

/** Maps each alt's id to the name of its main. */
export function altMainNames(groups: WowEnrichedMember[][]): Map<number, string> {
	const names = new Map<number, string>();
	for (const [main, ...alts] of groups) {
		const mainName = main.character?.name;
		if (!mainName) continue;
		for (const alt of alts) {
			const id = alt.character?.id;
			if (id != null) names.set(id, mainName);
		}
	}
	return names;
}

export function findAlts(
	member: WowEnrichedMember | null,
	members: WowEnrichedMember[]
): WowEnrichedMember[] {
	const key = collectionKey(member);
	if (!key) return [];
	return members
		.filter((m) => m.character?.id !== member?.character?.id && collectionKey(m) === key)
		.sort(compareAlts);
}

/** The member's main, or null when the member is the main. */
export function findMain(
	member: WowEnrichedMember | null,
	members: WowEnrichedMember[]
): WowEnrichedMember | null {
	const key = collectionKey(member);
	if (!key) return null;
	const [main] = members.filter((m) => collectionKey(m) === key).sort(compareMains);
	return main && main.character?.id !== member?.character?.id ? main : null;
}
