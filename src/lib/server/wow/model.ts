// lib/server/wow/model.ts
// Turns a character's Blizzard appearance into the ids the Wowhead model viewer understands.
import { wowCacheEntry, wowCacheSet } from '$lib/server/cacheHandler';
import { region, locale, TTL, cachedFetch, charBaseUrl, profileNs } from './blizzard';
import { TIMEOUT } from '$lib/apiConfig';

const STATIC_TTL = TTL.model;

// Guild, Renowned and Illustrious Guild Tabards. The game paints the guild's emblem on these,
// which the viewer can't, so they'd show as a blank white tabard; the model goes without instead.
const GUILD_TABARDS = new Set([5976, 69209, 69210]);

// Blizzard inventory type -> viewer slot. Jewelry and trinkets have no model.
const INVENTORY_SLOT: Record<string, number> = {
    HEAD: 1, SHOULDER: 3, BODY: 4, CHEST: 5, WAIST: 6, LEGS: 7, FEET: 8, WRIST: 9, HAND: 10,
    WEAPON: 13, SHIELD: 14, RANGED: 15, CLOAK: 16, TWOHWEAPON: 17, TABARD: 19, ROBE: 20,
    WEAPONMAINHAND: 21, WEAPONOFFHAND: 22, HOLDABLE: 23, RANGEDRIGHT: 26
};

interface AppearanceSummary {
    playable_race: { id: number };
    gender: { type: string };
    items?: { id: number; slot: { type: string }; item_appearance_modifier_id?: number }[];
    customizations?: { option: { id: number }; choice: { id: number } }[];
}

interface ItemResponse {
    inventory_type?: { type: string };
    appearances?: { id: number }[];
}

interface ItemAppearanceResponse {
    item_display_info_id?: number;
}

export interface WowModelData {
    race: number;
    gender: number;
    customizations: { optionId: number; choiceId: number }[];
    items: [slot: number, displayId: number][];
}

// Blizzard doesn't say which of an item's appearances belongs to a modifier (normal,
// heroic, mythic...), so that link comes from the ItemModifiedAppearance table on wago.tools.
async function appearanceIdFor(itemId: number, modifierId: number): Promise<number | null> {
    const key = ['item-modified-appearance', String(itemId)];
    const entry = await wowCacheEntry<Record<string, number>>(key);
    let byModifier =
        entry && Date.now() - entry.fetchedAt.getTime() <= STATIC_TTL ? entry.data : null;

    if (!byModifier) {
        const res = await fetch(
            `https://wago.tools/db2/ItemModifiedAppearance/csv?filter%5BItemID%5D=exact%3A${itemId}`,
            { signal: AbortSignal.timeout(TIMEOUT.wow.wagoTools) }
        );
        if (!res.ok) throw new Error(`wago.tools error: ${res.status}`);

        const [header, ...rows] = (await res.text()).trim().split(/\r?\n/).map((l) => l.split(','));
        const modifierCol = header.indexOf('ItemAppearanceModifierID');
        const appearanceCol = header.indexOf('ItemAppearanceID');
        if (modifierCol < 0 || appearanceCol < 0) throw new Error('Unexpected wago.tools response');

        byModifier = {};
        for (const row of rows) byModifier[row[modifierCol]] = Number(row[appearanceCol]);
        await wowCacheSet(key, byModifier, STATIC_TTL);
    }

    return byModifier[modifierId] ?? byModifier[0] ?? null;
}

async function resolveItem(
    itemId: number,
    modifierId: number,
    characterSlot: string,
    accessToken: string
): Promise<[number, number] | null> {
    const base = `https://${region}.api.blizzard.com/data/wow`;
    const ns = `namespace=static-${region}&locale=${locale}`;

    const item = await cachedFetch<ItemResponse>(
        ['item', region, String(itemId)], STATIC_TTL, `${base}/item/${itemId}?${ns}`, accessToken
    );

    let slot = INVENTORY_SLOT[item.inventory_type?.type ?? ''];
    if (!slot) return null;
    // Weapons are placed by the hand holding them, not by what kind of weapon they are.
    if (slot === 13 || slot === 17 || slot === 21 || slot === 22) {
        slot = characterSlot === 'OFF_HAND' ? 22 : 21;
    }

    const appearanceId =
        (await appearanceIdFor(itemId, modifierId).catch((e: Error) => {
            console.warn(`[wowModel] item ${itemId}: ${e.message}`);
            return null;
        })) ?? item.appearances?.[0]?.id;
    if (!appearanceId) return null;

    const appearance = await cachedFetch<ItemAppearanceResponse>(
        ['item-appearance', region, String(appearanceId)],
        STATIC_TTL,
        `${base}/item-appearance/${appearanceId}?${ns}`,
        accessToken
    ).catch(() => null);

    // Blizzard has no entry for some newer appearances; the game's own table still does.
    const displayId =
        appearance?.item_display_info_id ??
        (await displayIdFromWago(appearanceId).catch((e: Error) => {
            console.warn(`[wowModel] appearance ${appearanceId}: ${e.message}`);
            return null;
        }));

    return displayId ? [slot, displayId] : null;
}

/** An appearance's display id from the ItemAppearance table on wago.tools. */
async function displayIdFromWago(appearanceId: number): Promise<number | null> {
    const key = ['item-appearance-display', String(appearanceId)];
    const entry = await wowCacheEntry<{ displayId: number | null }>(key);
    if (entry && Date.now() - entry.fetchedAt.getTime() <= STATIC_TTL) return entry.data.displayId;

    const res = await fetch(
        `https://wago.tools/db2/ItemAppearance/csv?filter%5BID%5D=exact%3A${appearanceId}`,
        { signal: AbortSignal.timeout(TIMEOUT.wow.wagoTools) }
    );
    if (!res.ok) throw new Error(`wago.tools error: ${res.status}`);

    const [header, row] = (await res.text()).trim().split(/\r?\n/).map((l) => l.split(','));
    const col = header.indexOf('ItemDisplayInfoID');
    if (col < 0) throw new Error('Unexpected wago.tools response');
    const displayId = row ? Number(row[col]) || null : null;
    await wowCacheSet(key, { displayId }, STATIC_TTL);
    return displayId;
}

/** `bust` refetches the character's appearance; the item lookups stay cached. */
export async function getModelData(
    realm: string,
    name: string,
    accessToken: string,
    bust = false
): Promise<WowModelData> {
    const summary = await cachedFetch<AppearanceSummary>(
        ['char', region, realm, name, 'appearance'],
        TTL.character,
        `${charBaseUrl(realm, name)}/appearance?${profileNs()}`,
        accessToken,
        bust
    );

    // The appearance summary already reports the transmogged item where there is one.
    const items = await Promise.all(
        (summary.items ?? []).filter((i) => !GUILD_TABARDS.has(i.id)).map((i) =>
            resolveItem(i.id, i.item_appearance_modifier_id ?? 0, i.slot.type, accessToken)
                // One unknown item shouldn't cost the whole model.
                .catch(() => null)
        )
    );

    return {
        race: summary.playable_race.id,
        gender: summary.gender.type === 'FEMALE' ? 1 : 0,
        customizations: (summary.customizations ?? []).map((c) => ({
            optionId: c.option.id,
            choiceId: c.choice.id
        })),
        items: items.filter((i) => i !== null)
    };
}
