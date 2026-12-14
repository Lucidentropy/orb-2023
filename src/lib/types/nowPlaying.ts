/** Someone who started playing a game (Discord or Steam) or joined a Discord voice channel. */
export interface NowPlayingEvent {
	id: string;
	kind: 'game' | 'voice';
	name: string;
	/** The game, for a game event. */
	game: string | null;
}
