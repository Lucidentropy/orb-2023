// Turns an equipped item from the Blizzard API into what the gear view shows.
import type {
	WowEditionConfig,
	WowItemEnchantment,
	WowItemSocket,
	WowSlotItem
} from '$lib/types/wow';

const QUALITY_IDS: Record<string, number> = {
	POOR: 0,
	COMMON: 1,
	UNCOMMON: 2,
	RARE: 3,
	EPIC: 4,
	LEGENDARY: 5,
	ARTIFACT: 6,
	HEIRLOOM: 7
};

const ENCHANT_SLOT_NAMES = [
	'Helm',
	'Shoulders',
	'Chest',
	'Ring',
	'Boots',
	'Bracers',
	'Cloak',
	'Gloves',
	'Legs',
	'Weapon',
	'Shield',
	'2H Weapon'
];

const permanentEnchant = (item: WowSlotItem) =>
	item?.enchantments?.find((e: WowItemEnchantment) => e.enchantment_slot?.type === 'PERMANENT');

export function itemEnchant(item: WowSlotItem): { text: string; id: number } | null {
	const enchant = permanentEnchant(item);
	if (!enchant?.display_string) return null;
	const text = enchant.display_string
		.replace(/^Enchanted:\s*/i, '')
		.replace(new RegExp(`^Enchant (${ENCHANT_SLOT_NAMES.join('|')}) - `, 'i'), '')
		.replace(/\|A:[^|]+\|a/g, '')
		.trim();
	return { text, id: enchant.enchantment_id ?? 0 };
}

export function itemGems(item: WowSlotItem) {
	return (item?.sockets ?? [])
		.filter((s: WowItemSocket) => s.item?.id)
		.map((s: WowItemSocket) => ({
			name: s.item?.name ?? '',
			iconUrl: s.iconUrl ?? '',
			displayString: s.display_string ?? ''
		}));
}

export function wowheadAttrs(
	item: WowSlotItem,
	equipped: WowSlotItem[],
	edition: WowEditionConfig
): { href: string; dataWowhead: string } {
	const id = item?.item?.id;
	const params: Record<string, string | number> = { item: id ?? 0 };
	const quality = item?.quality?.type;
	if (quality && QUALITY_IDS[quality] !== undefined) params.quality = QUALITY_IDS[quality];
	const ilvl = item?.level?.value;
	if (ilvl) params.ilvl = ilvl;
	const bonusList = (item?.bonus_list ?? []).filter(Boolean);
	if (bonusList.length) params.bonus = bonusList.join(':');
	const enchant = permanentEnchant(item);
	if (enchant?.enchantment_id) params.ench = enchant.enchantment_id;
	const gemIds = (item?.sockets ?? [])
		.map((s: WowItemSocket) => s.item?.id)
		.filter((gem): gem is number => gem != null);
	if (gemIds.length) params.gems = gemIds.join(':');
	const pieces = equipped.map((s) => s?.item?.id).filter((piece): piece is number => piece != null);
	if (pieces.length) params.pcs = pieces.join(':');
	if (edition.wowheadPath) params.domain = edition.id;
	return {
		href: `https://www.wowhead.com/${edition.wowheadPath}item=${id}`,
		dataWowhead: Object.entries(params)
			.map(([k, v]) => `${k}=${v}`)
			.join('&')
	};
}
