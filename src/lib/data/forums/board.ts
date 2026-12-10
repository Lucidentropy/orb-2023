// Board settings and totals from the phpBB config table in the 2013 dump, which the export leaves out.
export const BOARD = {
	postsPerPage: 15,
	topicsPerPage: 50,
	hotThreshold: 25,
	timezoneHours: -6,
	avatarSalt: '3ffdf12227c852c21bbfd2c85acbfd72',
	numPosts: 69901,
	numTopics: 6029,
	numUsers: 565,
	newestUserId: 2617,
	recordOnlineUsers: 116,
	recordOnlineDate: 1183000007
} as const;

export const FORUM_BASE = '/forums';

// Avatars whose saved image is gone, replaced with the member's earlier avatar kept on the old site.
export const AVATAR_OVERRIDES: Record<number, { url: string; width: number; height: number }> = {
	2: { url: `${FORUM_BASE}/site/tron-cycle.gif`, width: 150, height: 150 }
};
export const SMILIES_PATH = `${FORUM_BASE}/images/smilies`;
export const IMAGESET_PATH = `${FORUM_BASE}/styles/orbsilver/imageset`;
export const STYLESHEET = `${FORUM_BASE}/styles/orbsilver/stylesheet.css`;
export const SITE_IMAGES = `${FORUM_BASE}/site`;

// Default group names as phpBB's language file spelled them.
export const GROUP_NAMES: Record<string, string> = {
	GUESTS: 'Guests',
	REGISTERED: 'Registered users',
	REGISTERED_COPPA: 'Registered COPPA users',
	GLOBAL_MODERATORS: 'Global moderators',
	ADMINISTRATORS: 'Administrators',
	BOTS: 'Bots',
	NEWLY_REGISTERED: 'Newly registered users'
};

// Categories left off the index unless a visitor asks for them: Orb Private and Archives.
export const HIDDEN_CATEGORY_IDS = [38, 43];
