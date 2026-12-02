// src/lib/types/steam.ts
export type SteamMember = {
	steamid: string;
	personaname: string;
	profileurl: string;
	avatarfull: string;
	communityvisibilitystate?: number;
	profilestate?: number;
	personastate?: number;
	realname?: string;
	loccountrycode?: string;
	gameid?: string;
	gameextrainfo?: string;
	/** Account creation as a Unix timestamp; only present on public profiles. */
	timecreated?: number;
};

export type SteamGroup = {
	groupID: number;
	groupName: string;
	groupURL: string;
	headline: string;
	summary: string;
	avatarIcon: string;
	avatarMedium: string;
	avatarFull: string;
	memberCount: number;
	status: {
		membersInChat: number;
		membersInGame: number;
		membersOnline: number;
	};
	members: SteamMember[];
};

export type GalleryGame = {
	app_id: number;
	name: string;
	slug: string;
	count: number;
	members: number;
	latest: string | null;
};

export type SteamGameArt = {
	capsule: string | null;
	hero: string | null;
	logo: string | null;
	small: string | null;
	/** Steam release date as a Unix timestamp. */
	released: number | null;
};

export type SteamGameInfo = {
	found: boolean;
	description: string | null;
	developers: string[];
	genres: string[];
	releaseDate: string | null;
	website: string | null;
	metacritic: number | null;
};

export type ViewerShot = {
	steam_file_id: string;
	preview_url: string | null;
	image_url: string | null;
	app_name: string | null;
	app_id: string | null;
	steam_name: string | null;
	steam_id: string | null;
	file_created_at: string | null;
	title: string | null;
};

/** One screenshot plus its neighbours, as the viewer page loads it. */
export type ViewerData = {
	shot: ViewerShot | null;
	strip: ViewerShot[];
	stripStart: number | null;
	total: number | null;
	random: boolean;
	app: string;
	member: string;
	avatars: Record<string, string>;
};

export type SteamScreenshot = {
	steam_file_id: string;
	steam_id: string;
	app_id: number | null;
	app_name: string | null;
	title: string | null;
	preview_url: string | null;
	image_url: string | null;
	file_created_at: string | null;
};
