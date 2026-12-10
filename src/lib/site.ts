export const SITE_NAME = 'Clan Orb';
export const SITE_TITLE = 'Clan Orb | Online gaming community since 2000';
export const SITE_DESCRIPTION =
	'Orb is a multi-game online community founded in 2000. WoW guild roster, Tribes server browser, GTA Online crew info and thousands of member screenshots.';
export const SITE_IMAGE = '/images/orb-embed.png';
export const SITE_COLOR = '#66CCFF';
export const DISCORD_GUILD_ID = '259097331046023168';

/** Formats a page title as "Page | Clan Orb", or the site title when there is none. */
export function pageTitle(title?: string | null) {
	return title ? `${title} | ${SITE_NAME}` : SITE_TITLE;
}
