import { max_level } from '$lib/data/wow/editions';
import { groupByAccount } from '$lib/wow/alts';
import { isRecentlyActive } from '$lib/wow/characters';
import type { WowEnrichedMember } from '$lib/types/wow';

export function guildHeaderStats(members: WowEnrichedMember[], total = members.length) {
	const active = members.filter(isRecentlyActive);
	const mains = groupByAccount(active).map(([main]) => main);
	const isMaxLevel = (m: WowEnrichedMember) => (m.character?.level ?? 0) >= max_level;
	const ilvls = mains
		.filter(isMaxLevel)
		.map((m) => m.details?.equipped_item_level ?? 0)
		.filter((ilvl) => ilvl > 0);

	return {
		total,
		activeMains: mains.length,
		activeCharacters: active.length,
		maxLevels: active.filter(isMaxLevel).length,
		highestIlvl: ilvls.length ? Math.max(...ilvls) : 0,
		averageIlvl: ilvls.length
			? Math.round((ilvls.reduce((sum, ilvl) => sum + ilvl, 0) / ilvls.length) * 10) / 10
			: 0
	};
}
