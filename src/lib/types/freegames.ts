// src/lib/types/freegames.ts

/** A game a store is giving away right now. endDate is an ISO timestamp when the store gives one. */
export interface StoreGame {
	id: string;
	title: string;
	image: string;
	url: string;
	worth: string | null;
	endDate: string | null;
	dlc: boolean;
	platforms: string[];
	users: number | null;
	/** Steam's 460x215 header image rather than a 16:9 one. */
	steamHeader?: boolean;
}

/** One giveaway from the GamerPower API. Dates are "YYYY-MM-DD HH:MM:SS" or "N/A". */
export interface Giveaway {
	id: number;
	title: string;
	worth: string;
	thumbnail: string;
	image: string;
	description: string;
	instructions: string;
	open_giveaway_url: string;
	published_date: string;
	type: string;
	platforms: string;
	end_date: string;
	users: number;
	status: string;
	gamerpower_url: string;
	open_giveaway: string;
}
