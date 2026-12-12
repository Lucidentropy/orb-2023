/** Someone who started playing a game (Discord or Steam) or joined a Discord voice channel. */
export interface NowPlayingEvent {
	id: string;
	kind: 'game' | 'voice';
	name: string;
	/** The game, for a game event. */
	game: string | null;
	/** When every visitor shows it, in ms since the epoch on the server's clock. */
	showAt: number;
}

export interface NowPlayingFeed {
	/** The server's clock when this was sent, so browsers can line up with it. */
	now: number;
	events: NowPlayingEvent[];
}
