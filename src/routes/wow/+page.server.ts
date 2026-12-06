// routes/wow/+page.server.ts
// Link previews (Discord etc.) don't run scripts, so a character's tags are built here.
// /wow/char/<realm>/<name> links all redirect to /wow?char=<realm>/<name>/<tab>.
import type { PageServerLoad } from './$types';
import { getCharacterEmbed } from '$lib/server/wow/character';
import { characterSlug } from '$lib/wow/characters';
import { isKnownCharacter } from '$lib/server/wow/knownCharacters';

export const load: PageServerLoad = async ({ url }) => {
    const [realm, name] = (url.searchParams.get('char') ?? '').toLowerCase().split('/');
    if (!realm || !name) return { embed: null };
    if (!(await isKnownCharacter(realm, name).catch(() => false))) return { embed: null };

    return { embed: await getCharacterEmbed(realm, characterSlug(name)) };
};
