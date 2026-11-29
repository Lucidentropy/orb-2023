// routes/wow/+page.server.ts
// Link previews (Discord etc.) don't run scripts, so a character's tags are built here.
// /wow/char/<realm>/<name> links all redirect to /wow?char=<realm>/<name>/<tab>.
import type { PageServerLoad } from './$types';
import { region, TTL, getAccessToken, cachedFetch, charBaseUrl, profileNs } from '$lib/server/blizzard';
import { wowClassColor } from '$lib/client/wowData';
import type { WowMediaResponse } from '$lib/types/wow';

// A slow Battle.net shouldn't hold up the page; it just gets the guild's default tags.
const EMBED_TIMEOUT = 4000;

interface ProfileSummary {
    name: string;
    level: number;
    equipped_item_level?: number;
    race?: { name: string };
    character_class?: { id: number; name: string };
    active_spec?: { name: string };
    realm?: { name: string };
    guild?: { name: string };
}

async function characterEmbed(realm: string, name: string) {
    const token = await getAccessToken();
    const base = charBaseUrl(encodeURIComponent(realm), encodeURIComponent(name));
    // Same cache keys as /api/wow/character, so the two share results.
    const key = ['char', region, realm, name];

    const [profile, media] = await Promise.all([
        cachedFetch<ProfileSummary>([...key, 'profile'], TTL.character, `${base}?${profileNs()}`, token),
        cachedFetch<WowMediaResponse>([...key, 'media'], TTL.media, `${base}/character-media?${profileNs()}`, token)
            .catch(() => null)
    ]);

    const join = (parts: unknown[], separator: string) => parts.filter(Boolean).join(separator);

    return {
        title: join(
            [`${profile.name} - Level ${profile.level}`, profile.active_spec?.name, profile.character_class?.name],
            ' '
        ),
        description: join(
            [
                profile.race?.name,
                profile.equipped_item_level && `${profile.equipped_item_level} ilvl`,
                join([profile.guild && `<${profile.guild.name}>`, profile.realm?.name], ' ')
            ],
            ' · '
        ),
        image: media?.assets?.find((a) => a.key === 'avatar')?.value ?? null,
        color: wowClassColor(profile.character_class?.id)
    };
}

export const load: PageServerLoad = async ({ url }) => {
    const [realm, name] = (url.searchParams.get('char') ?? '').toLowerCase().split('/');
    if (!realm || !name) return { embed: null };

    const embed = await Promise.race([
        characterEmbed(realm, name),
        new Promise<null>((resolve) => setTimeout(resolve, EMBED_TIMEOUT, null))
    ]).catch(() => null);

    return { embed };
};
