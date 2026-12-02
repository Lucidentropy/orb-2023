export type CommunityGame = {
	name: string;
	/** Games not sold on Steam use a local image instead. */
	steamAppId?: number;
	image?: string;
};

export type CommunityGameMedia = {
	name: string;
	image: string | null;
	logo: string | null;
};
