const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** How long each cached outbound response stays fresh, in ms. */
export const TTL = {
	discordWidget: 15 * SECOND,
	discordLive: 3 * SECOND,
	discordGameIcons: DAY,
	elite: { galnet: 2 * HOUR, edsm: HOUR },
	freeGames: 30 * MINUTE,
	gamerPower: 30 * MINUTE,
	lootScraper: 30 * MINUTE,
	steam: {
		info: 7 * DAY,
		art: 7 * DAY,
		players: 10 * MINUTE,
		groupRoster: DAY,
		groupLive: 10 * MINUTE,
		groupPlaying: MINUTE,
		memberScreenshots: 6 * HOUR
	},
	tribes: { status: 30 * SECOND, server: 15 * SECOND },
	warframe: MINUTE,
	wow: {
		negative: 5 * MINUTE,
		guild: DAY,
		roster: DAY,
		rosterSnapshot: DAY,
		activity: 15 * MINUTE,
		character: 6 * HOUR,
		media: 7 * DAY,
		collections: DAY,
		achievements: DAY,
		achievementData: 30 * DAY,
		journal: 7 * DAY,
		itemMedia: 30 * DAY,
		mastery: 7 * DAY,
		model: 30 * DAY,
		talentLayout: 7 * DAY,
		spellMedia: 30 * DAY,
		talentBlurb: 30 * DAY
	}
};

/** How long each outbound request may take before it's abandoned, in ms. */
export const TIMEOUT = {
	discordWidget: 5 * SECOND,
	discordGameIcons: 10 * SECOND,
	elite: 8 * SECOND,
	freeGames: 8 * SECOND,
	gamerPower: 8 * SECOND,
	lootScraper: 8 * SECOND,
	galleryDownload: 15 * SECOND,
	steam: 8 * SECOND,
	steamLogo: 4 * SECOND,
	steamScreenshots: 10 * SECOND,
	tribes: { master: 3 * SECOND, server: 2 * SECOND },
	warframe: 8 * SECOND,
	wow: {
		blizzard: 10 * SECOND,
		wagoTools: 8 * SECOND,
		modelViewer: 15 * SECOND,
		characterEmbed: 4 * SECOND
	}
};

/** How often server background jobs run, and the shortest gap allowed between forced refreshes, in ms. */
export const INTERVAL = {
	steamScreenshotSync: HOUR,
	wowScheduleCheck: MINUTE,
	wowMinRosterRebuild: 10 * MINUTE,
	wowMinActivityBust: MINUTE
};

/** How often the browser polls the site's own API, in ms. Keep these at or above the matching TTL. */
export const POLL = {
	discordWidget: TTL.discordWidget,
	discordLive: TTL.discordLive,
	nowPlaying: 10 * SECOND,
	warframe: TTL.warframe
};

/** How many items are requested per page or batch. */
export const BATCH = {
	steamScreenshotsPage: 100,
	wowCharacters: 10
};

export const USER_AGENT = 'clanorb.com';
