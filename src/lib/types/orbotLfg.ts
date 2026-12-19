export interface LfgActivity {
	id: string;
	name: string;
	/** Group sizes the host can pick, host included. */
	sizes: number[];
}

export interface LfgGame {
	id: string;
	name: string;
	/** The role that gets pinged when a group is posted. */
	role: string;
	activities: LfgActivity[];
}

export interface LfgSummary {
	/** The channel LFG posts in. Null when it's off. */
	channelId: string | null;
	/** Text channels it could be. Null while Orbot is offline. */
	channels: { id: string; name: string }[] | null;
	/** What keeps role pings from working. Empty while Orbot is offline. */
	pingProblems: string[];
}

export interface LfgSettings {
	/** A board plus a post per group, or everything on the board. */
	layout: 'posts' | 'board';
	/** When a group's voice channel is made. */
	room: 'full' | 'posted';
	/** Moves members already in voice into the group's channel. */
	move: boolean;
	/** How long a group stays open unless its host picks otherwise. */
	hours: number;
	/** The least time between two pings for the same group. */
	pingHours: number;
}

export interface LfgGroup {
	id: number;
	game: LfgGame;
	activity: string;
	size: number;
	/** The host is always first. */
	members: string[];
	/** How long it stays open each time. */
	hours: number;
	/** Hours on the preview's clock. */
	closesAt: number;
	pingedAt: number;
	/** The host has been asked whether they're still looking. */
	asked: boolean;
	/** Its voice channel exists. */
	room: boolean;
	/** It filled or its host started it. */
	started: boolean;
	/** Its host marked it done, so only the voice channel is left. */
	done: boolean;
}
