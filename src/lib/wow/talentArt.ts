// Blizzard's API has no talent art, so these point at the in-game textures Wowhead hosts.
const ATLAS = 'https://wow.zamimg.com/images/wow/TextureAtlas/live';
const BACKGROUNDS = 'https://wow.zamimg.com/images/tools/dragonflight-talent-calc/blizzard';

// The two hosts name things differently: "Death Knight" is "death-knight" in a background
// and "deathknight" in a hero emblem, where "San'layn" is also "sanlayn".
const hyphenated = (s: string) =>
	s
		.toLowerCase()
		.replace(/[^a-z\s-]/g, '')
		.trim()
		.replace(/\s+/g, '-');
const squashed = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '');

/** The round emblem shown above a hero talent tree. */
export function heroEmblemUrl(className: string, heroName: string) {
	return `${ATLAS}/talents-heroclass-${squashed(className)}-${squashed(heroName)}.webp`;
}

/** The painted backdrop behind a spec's talent trees. */
export function talentBackgroundUrl(className: string, specName: string) {
	return `${BACKGROUNDS}/talentbg-${hyphenated(className)}-${hyphenated(specName)}.jpg`;
}
