import { WOW_EDITIONS } from '$lib/data/wow/editions';
import type { WowEditionConfig, WowEnrichedMember, WowRosterMember } from '$lib/types/wow';

const SIX_MONTHS_MS = 6 * 30 * 24 * 60 * 60 * 1000;

export function isForeverRealm(realm?: string | null): boolean {
	return realm?.toLowerCase() === WOW_EDITIONS.forever.realmSlug;
}

export function editionForRealm(realm?: string | null): WowEditionConfig {
	return isForeverRealm(realm) ? WOW_EDITIONS.forever : WOW_EDITIONS.retail;
}

/** "Lucid Entropy" -> "lucid-entropy". Single names are only lowercased. */
export function characterSlug(name: string): string {
	return name.trim().toLowerCase().replace(/\s+/g, '-');
}

export function characterPath(realm: string, name: string, tab = 'gear'): string {
	return `/wow/char/${realm}/${isForeverRealm(realm) ? characterSlug(name) : name}/${tab}`;
}

export function armoryUrl(realm: string, name: string): string {
	return isForeverRealm(realm)
		? `https://worldofwarcraft.blizzard.com/en-us/forever/us/armory/character/${characterSlug(name)}`
		: `https://worldofwarcraft.blizzard.com/en-us/character/us/${realm}/${name}`;
}

export function formatRealmSlug(slug?: string): string {
	if (!slug) return '';
	return slug
		.toLowerCase()
		.split('-')
		.map((p) => p.charAt(0).toUpperCase() + p.slice(1))
		.join(' ');
}

/** "-Realm" for characters away from the guild's home realm, otherwise nothing. */
export function realmSuffix(realm?: string): string {
	if (isForeverRealm(realm) || realm?.toLowerCase() === WOW_EDITIONS.retail.realmSlug) return '';
	return realm ? `-${formatRealmSlug(realm)}` : '';
}

export function isRecentlyActive(member: WowEnrichedMember): boolean {
	if (member.active === false) return false;
	const ts = member.details?.last_login_timestamp;
	if (ts == null) return editionForRealm(member.character?.realm?.slug).showUnknownLogins;
	return Date.now() - ts <= SIX_MONTHS_MS;
}

export function sortRosterMembers(members: WowRosterMember[]) {
	return members.slice().sort((a, b) => {
		const rankA = Number(a?.rank ?? 999);
		const rankB = Number(b?.rank ?? 999);
		if (rankA !== rankB) return rankA - rankB;

		const levelA = Number(a?.character?.level ?? 0);
		const levelB = Number(b?.character?.level ?? 0);
		if (levelA !== levelB) return levelB - levelA;

		const nameA = String(a?.character?.name || '').toLowerCase();
		const nameB = String(b?.character?.name || '').toLowerCase();
		return nameA.localeCompare(nameB);
	});
}
