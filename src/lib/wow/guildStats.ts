import { ROLE_COLOR, WOW_CLASSES } from '$lib/data/wow/classes';
import { max_level } from '$lib/data/wow/editions';
import type { WowEnrichedMember } from '$lib/types/wow';
import { compareAlts, groupByAccount } from './alts';
import { formatRealmSlug, isRecentlyActive, realmSuffix } from './characters';
import { wowClassColor, wowClassName, wowRaceName } from './format';

export const ROLE_NAMES = ['Tank', 'Healer', 'DPS', 'Unknown role'] as const;
export type GuildStatsFacet = 'role' | 'class' | 'race' | 'spec';

export interface GuildStatsOption {
	id: string;
	label: string;
	color: string;
	classId?: number;
}

export interface GuildStatsFilters {
	activeOnly: boolean;
	maxLevelOnly: boolean;
	hideUnknownSpec: boolean;
	facets: Record<GuildStatsFacet, string>;
}

export function guildAge(foundedAt: number, now: number): string {
	const start = new Date(foundedAt);
	const end = new Date(Math.max(now, foundedAt));
	let months =
		(end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth();

	function anniversary(offset: number) {
		const year = start.getUTCFullYear();
		const month = start.getUTCMonth() + offset;
		const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
		const date = new Date(start);
		date.setUTCFullYear(year, month, Math.min(start.getUTCDate(), lastDay));
		return date.getTime();
	}

	if (anniversary(months) > end.getTime()) months--;
	const seconds = Math.floor((end.getTime() - anniversary(months)) / 1000);
	const parts = [
		[Math.floor(months / 12), 'year'],
		[months % 12, 'month'],
		[Math.floor(seconds / 86400), 'day'],
		[Math.floor(seconds / 3600) % 24, 'hour'],
		[Math.floor(seconds / 60) % 60, 'minute'],
		[seconds % 60, 'second']
	] as const;
	return parts.map(([count, unit]) => `${count} ${unit}${count === 1 ? '' : 's'}`).join(', ');
}

export function guildStatsMembers(members: WowEnrichedMember[]) {
	return members
		.map((member) => {
			const { character, details } = member;
			const classId = character?.playable_class?.id ?? details?.playable_class?.id;
			const name = character?.name || 'Unknown character';
			const characterRealm = character?.realm ?? details?.realm;
			const realm = realmSuffix(characterRealm?.slug)
				? characterRealm?.name || formatRealmSlug(characterRealm?.slug)
				: '';
			const className = wowClassName(classId);
			const classColor = wowClassColor(classId);
			const race = wowRaceName(character?.playable_race?.id ?? details?.playable_race?.id);
			const specName = details?.active_spec?.name?.trim() || character?.active_spec?.name?.trim();
			const specialization = WOW_CLASSES[classId ?? 0]?.specs.find(
				(spec) => spec.name.toLowerCase() === specName?.toLowerCase()
			);
			const role = specialization?.role ?? 'Unknown role';
			const spec = specialization?.name ?? (specName || 'Unknown spec');
			const facets: Record<GuildStatsFacet, GuildStatsOption> = {
				role: { id: role, label: role, color: ROLE_COLOR[role] ?? 'var(--stats-muted)' },
				class: { id: String(classId ?? 'unknown'), label: className, color: classColor, classId },
				race: { id: race, label: race, color: 'var(--orb-highlight)' },
				spec: specName
					? { id: `${classId ?? 'unknown'}:${spec}`, label: spec, color: classColor, classId }
					: { id: 'unknown', label: spec, color: 'var(--stats-muted)' }
			};
			return {
				member,
				name,
				realm,
				facets,
				active: isRecentlyActive(member),
				level: character?.level ?? details?.level ?? 0
			};
		})
		.sort(
			(a, b) =>
				b.level - a.level ||
				(b.member.details?.equipped_item_level ?? 0) -
					(a.member.details?.equipped_item_level ?? 0) ||
				a.name.localeCompare(b.name)
		);
}

export type GuildStatsMember = ReturnType<typeof guildStatsMembers>[number];

export function groupGuildStatsMembers(matching: GuildStatsMember[], groupAlts: boolean) {
	if (!groupAlts) return matching.map((main) => ({ main, alts: [] }));
	const entries = new Map(matching.map((entry) => [entry.member, entry]));
	return groupByAccount(matching.map((entry) => entry.member)).map(([main, ...alts]) => ({
		main: entries.get(main)!,
		alts: alts.sort(compareAlts).map((alt) => entries.get(alt)!)
	}));
}

export function filterGuildStats(
	members: GuildStatsMember[],
	filters: GuildStatsFilters,
	groupAlts: boolean
) {
	type Count = GuildStatsOption & { count: number };
	const pools: Record<GuildStatsFacet, GuildStatsMember[]> = {
		role: [],
		class: [],
		race: [],
		spec: []
	};
	const facets = Object.keys(pools) as GuildStatsFacet[];
	const matching: GuildStatsMember[] = [];
	for (const entry of members) {
		if (filters.activeOnly && !entry.active) continue;
		if (filters.maxLevelOnly && entry.level < max_level) continue;
		if (filters.hideUnknownSpec && entry.facets.spec.id === 'unknown') continue;

		const mismatched = facets.filter(
			(facet) => filters.facets[facet] && filters.facets[facet] !== entry.facets[facet].id
		);
		if (mismatched.length > 1) continue;
		if (!mismatched.length) matching.push(entry);
		// A chart keeps its own alternatives available when its filter is selected.
		for (const facet of mismatched.length ? mismatched : facets) {
			pools[facet].push(entry);
		}
	}

	function countFacet(facet: GuildStatsFacet): Count[] {
		const selected = filters.facets[facet];
		const entries = groupAlts
			? groupGuildStatsMembers(pools[facet], true).map(({ main, alts }) => {
					// Keep a matching alt in the selected category when its main is in another.
					if (!selected || main.facets[facet].id === selected) return main;
					return alts.find((alt) => alt.facets[facet].id === selected) ?? main;
				})
			: pools[facet];
		const counts = new Map<string, Count>();
		for (const entry of entries) {
			const option = entry.facets[facet];
			const count = counts.get(option.id);
			if (count) count.count++;
			else counts.set(option.id, { ...option, count: 1 });
		}
		return [...counts.values()];
	}

	const rank = (a: Count, b: Count) => b.count - a.count || a.label.localeCompare(b.label);
	return {
		matching,
		role: countFacet('role'),
		class: countFacet('class').sort(rank),
		race: countFacet('race').sort(rank),
		spec: countFacet('spec').sort(rank)
	};
}
