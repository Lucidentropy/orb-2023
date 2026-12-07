// Single-character lookups for both retail and WoW Forever.
import {
	region,
	TTL,
	apiUrl,
	apiQuery,
	getAccessToken,
	cachedFetch,
	batchedMap,
	charBaseUrl,
	profileNs
} from './blizzard';
import { editionForRealm, isForeverRealm } from '$lib/wow/characters';
import { wowClassColor } from '$lib/wow/format';
import { HUNTER_CLASS_ID, WARLOCK_CLASS_ID, WARLOCK_DEMONS } from '$lib/data/wow/companions';
import { MASTERY_FALLBACKS, MASTERY_SPELLS } from '$lib/data/wow/statPriorities';
import type {
	WowCharacter,
	WowCollectionResponse,
	WowCompanion,
	WowEquipmentItem,
	WowEquipmentResponse,
	WowHunterPetsResponse,
	WowItemLook,
	WowMediaResponse,
	WowSpecializationsResponse,
	WowSpecMastery,
	WowStatistics
} from '$lib/types/wow';
import { TIMEOUT } from '$lib/apiConfig';

const ITEM_MEDIA_TTL = TTL.itemMedia;
const MASTERY_TTL = TTL.mastery;

// A slow Battle.net shouldn't hold up the page; it just gets the guild's default tags.
const EMBED_TIMEOUT = TIMEOUT.wow.characterEmbed;

const SLOT_ORDER = [
	'HEAD',
	'NECK',
	'SHOULDER',
	'BACK',
	'CHEST',
	'SHIRT',
	'TABARD',
	'WRIST',
	'HANDS',
	'WAIST',
	'LEGS',
	'FEET',
	'FINGER_1',
	'FINGER_2',
	'TRINKET_1',
	'TRINKET_2',
	'MAIN_HAND',
	'OFF_HAND',
	'RANGED'
];

interface HeroSpecResponse {
	active_specialization?: { id: number };
	specializations?: {
		specialization?: { id: number };
		loadouts?: { is_active?: boolean; selected_hero_talent_tree?: { name?: string } }[];
	}[];
}

/** The hero talent tree chosen in the active loadout. */
function activeHeroTree(response: HeroSpecResponse | null) {
	const spec = response?.specializations?.find(
		(s) => s.specialization?.id === response.active_specialization?.id
	);
	return spec?.loadouts?.find((l) => l.is_active)?.selected_hero_talent_tree?.name ?? null;
}

/** The talent tree holding the most points in the active build. */
function activeSpec(response: WowSpecializationsResponse | null) {
	const group = response?.specialization_groups?.find((g) => g.is_active);
	const points = (s: { talents?: { talent_rank?: number }[] }) =>
		s.talents?.reduce((sum, t) => sum + (t.talent_rank ?? 0), 0) ?? 0;
	const [top] = [...(group?.specializations ?? [])].sort((a, b) => points(b) - points(a));
	const name = top?.specialization_name ?? top?.specialization?.name;
	return name ? { name } : undefined;
}

/** The icon and quality of an item worn as a transmog, for showing it in place of the real one. */
async function itemLook(
	id: number,
	name: string | undefined,
	accessToken: string
): Promise<WowItemLook> {
	const [media, item] = await Promise.all([
		cachedFetch<WowMediaResponse>(
			['item-media', region, String(id)],
			ITEM_MEDIA_TTL,
			`${apiUrl}/data/wow/media/item/${id}?${apiQuery('static')}`,
			accessToken
		).catch(() => null),
		cachedFetch<{ name?: string; quality?: { type?: string } }>(
			['item', region, String(id)],
			ITEM_MEDIA_TTL,
			`${apiUrl}/data/wow/item/${id}?${apiQuery('static')}`,
			accessToken
		).catch(() => null)
	]);
	return {
		id,
		name: name ?? item?.name ?? 'Unknown item',
		quality: item?.quality?.type ?? null,
		iconUrl: media?.assets?.find((a) => a.key === 'icon')?.value ?? null
	};
}

/** The spec's mastery name and description, fetched once a week since it only changes with a patch. */
async function getSpecMastery(
	specId: number | undefined,
	accessToken: string
): Promise<WowSpecMastery | null> {
	const spellId = specId ? MASTERY_SPELLS[specId] : undefined;
	if (!spellId) return null;
	const spell = await cachedFetch<{ name?: string; description?: string }>(
		['static', region, 'spell', String(spellId)],
		MASTERY_TTL,
		`${apiUrl}/data/wow/spell/${spellId}?${apiQuery('static')}`,
		accessToken
	).catch(() => null);
	const fallback = MASTERY_FALLBACKS[spellId];
	const name = spell?.name ?? fallback?.name;
	if (!name) return null;
	return {
		name: name.replace(/^Mastery:\s*/, ''),
		description: spell?.description ?? fallback?.description ?? null
	};
}

/** The pet to show beside a hunter or warlock: the hunter's summoned pet, or the warlock spec's demon. */
async function getCompanion(
	classId: number | undefined,
	spec: string | undefined,
	pets: () => Promise<WowHunterPetsResponse | null>
): Promise<WowCompanion | null> {
	if (classId === WARLOCK_CLASS_ID) {
		const demon = spec ? WARLOCK_DEMONS[spec] : undefined;
		return demon ? { name: null, ...demon, guessed: true } : null;
	}
	if (classId !== HUNTER_CLASS_ID) return null;

	const list = (await pets())?.hunter_pets ?? [];
	const pet = list.find((p) => p.is_summoned) ?? list.find((p) => p.is_active);
	const displayId = pet?.creature_display?.id;
	return displayId
		? {
				name: pet.name ?? null,
				creature: pet.creature?.name ?? 'Pet',
				displayId,
				guessed: false
			}
		: null;
}

/** Profile summary. WoW Forever keeps the spec elsewhere, so it is merged in here. */
export async function fetchProfile<T extends object = WowCharacter>(
	realm: string,
	name: string,
	accessToken: string,
	bust = false
): Promise<T & { active_spec?: { name: string } }> {
	const key = ['char', region, realm, name];
	const base = charBaseUrl(realm, name);
	const ns = profileNs(realm);
	const forever = isForeverRealm(realm);

	const [profile, specializations] = await Promise.all([
		cachedFetch<T>([...key, 'profile'], TTL.character, `${base}?${ns}`, accessToken, bust),
		forever
			? cachedFetch<WowSpecializationsResponse>(
					[...key, 'specializations'],
					TTL.character,
					`${base}/specializations?${ns}`,
					accessToken,
					bust
				).catch(() => null)
			: null
	]);

	return forever ? { ...profile, active_spec: activeSpec(specializations) } : profile;
}

/**
 * Everything the character panel shows. Throws if the profile can't be loaded.
 * `bust` refetches the character's own data; item icons stay cached.
 */
export async function getCharacterDetails(realm: string, name: string, bust = false) {
	const edition = editionForRealm(realm);
	const accessToken = await getAccessToken();
	const base = charBaseUrl(realm, name);
	const ns = profileNs(realm);
	const key = ['char', region, realm, name];

	const section = <T extends object>(id: string, ttl: number, path: string) =>
		cachedFetch<T>([...key, id], ttl, `${base}/${path}?${ns}`, accessToken, bust).catch(() => null);
	const collection = (id: string) =>
		section<WowCollectionResponse>(id, TTL.collections, `collections/${id}`);

	const [profile, media, equipment, statistics, specializations, mounts, pets, toys, decor] =
		await Promise.all([
			fetchProfile<WowCharacter & { character_class?: { id: number } }>(
				realm,
				name,
				accessToken,
				bust
			),
			section<WowMediaResponse>('media', TTL.media, 'character-media'),
			section<WowEquipmentResponse>('equipment', TTL.character, 'equipment'),
			section<WowStatistics>('statistics', TTL.character, 'statistics'),
			// Shares its cache entry with the talents tab.
			edition.features.progress
				? section<HeroSpecResponse>('specializations', TTL.character, 'specializations')
				: null,
			collection('mounts'),
			collection('pets'),
			collection('toys'),
			edition.features.decor ? collection('decor') : null
		]);

	// Retail only: WoW Forever has no hunter pet endpoint and its specs differ.
	const companion =
		edition.id === 'retail'
			? await getCompanion(
					profile.character_class?.id ?? profile.playable_class?.id,
					profile.active_spec?.name,
					() => section<WowHunterPetsResponse>('hunter-pets', TTL.character, 'hunter-pets')
				)
			: null;

	const mastery =
		edition.id === 'retail' ? await getSpecMastery(profile.active_spec?.id, accessToken) : null;

	// Item ids differ between editions, so Forever's icons are cached apart.
	const itemKey =
		edition.id === 'forever' ? ['item-media', region, 'forever'] : ['item-media', region];

	const slots: WowEquipmentItem[] = equipment?.equipped_items ?? [];
	const enrichedSlots = await batchedMap(
		slots,
		async (item: WowEquipmentItem) => {
			const itemId = item.item?.id;
			if (!itemId) return item;

			const itemMedia = await cachedFetch<WowMediaResponse>(
				[...itemKey, String(itemId)],
				ITEM_MEDIA_TTL,
				`${apiUrl}/data/wow/media/item/${itemId}?${apiQuery('static', edition.id)}`,
				accessToken
			).catch(() => null);

			const iconUrl = itemMedia?.assets?.find((a) => a.key === 'icon')?.value ?? null;
			const mog = item.transmog?.item;
			const look =
				edition.id === 'retail' && mog?.id && mog.id !== itemId
					? await itemLook(mog.id, mog.name, accessToken)
					: null;
			return { ...item, iconUrl, look };
		},
		10
	);

	const slotMap: Record<string, WowEquipmentItem> = {};
	for (const item of enrichedSlots) {
		const slotType = item.slot?.type;
		if (slotType) slotMap[slotType] = item;
	}

	return {
		profile,
		media,
		equipment: { slots: enrichedSlots, slotMap, slotOrder: SLOT_ORDER },
		statistics,
		heroSpec: activeHeroTree(specializations),
		mastery,
		companion,
		collections: {
			mounts: { total: mounts?.mounts?.length ?? 0 },
			pets: { total: pets?.pets?.length ?? 0 },
			toys: { total: toys?.toys?.length ?? 0 },
			decor: { total: decor?.decor_collected?.length ?? 0 }
		},
		meta: { realm, name, region, fetchedAt: new Date().toISOString() }
	};
}

interface ProfileSummary {
	name: string;
	surname?: string;
	level: number;
	equipped_item_level?: number;
	race?: { name: string };
	character_class?: { id: number; name: string };
	realm?: { name: string };
	guild?: { name: string };
}

async function buildEmbed(realm: string, name: string) {
	const accessToken = await getAccessToken();
	const [profile, media] = await Promise.all([
		fetchProfile<ProfileSummary>(realm, name, accessToken),
		cachedFetch<WowMediaResponse>(
			['char', region, realm, name, 'media'],
			TTL.media,
			`${charBaseUrl(realm, name)}/character-media?${profileNs(realm)}`,
			accessToken
		).catch(() => null)
	]);

	const join = (parts: unknown[], separator: string) => parts.filter(Boolean).join(separator);
	const fullName = join([profile.name, profile.surname], ' ');

	return {
		title: join(
			[
				`${fullName} - Level ${profile.level}`,
				profile.active_spec?.name,
				profile.character_class?.name
			],
			' '
		),
		description: join(
			[
				profile.race?.name,
				profile.equipped_item_level && `${profile.equipped_item_level} ilvl`,
				join(
					[
						profile.guild && `<${profile.guild.name}>`,
						isForeverRealm(realm) ? 'WoW Forever' : profile.realm?.name
					],
					' '
				)
			],
			' · '
		),
		image: media?.assets?.find((a) => a.key === 'avatar')?.value ?? null,
		color: wowClassColor(profile.character_class?.id)
	};
}

/** Link preview tags for a character, or null if they can't be had quickly. */
export function getCharacterEmbed(realm: string, name: string) {
	return Promise.race([
		buildEmbed(realm, name),
		new Promise<null>((resolve) => setTimeout(resolve, EMBED_TIMEOUT, null))
	]).catch(() => null);
}
