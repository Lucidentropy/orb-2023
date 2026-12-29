import type { Flag } from '$lib/types/auth';

export interface GamePlayer {
	id: string;
	name: string;
	guest: boolean;
	/** What the game lets them do beyond playing, such as 'test', from their account's flags. */
	rights: string[];
	/** The labels on their Pilot page, from their account's flags. */
	labels?: Flag[];
	/** False while a player who dropped can still reconnect to their seat. */
	connected: boolean;
}

export interface GameRoomInfo {
	code: string;
	host: string | null;
	players: GamePlayer[];
	maxPlayers: number;
	public: boolean;
	status: string;
}

export interface GameRoomSummary {
	code: string;
	hostName: string | null;
	players: number;
	maxPlayers: number;
	status: string;
}

export type HubClientMessage =
	| { type: 'auth'; token: string }
	| { type: 'rooms' }
	| { type: 'create'; public?: boolean }
	| { type: 'join'; code: string }
	| { type: 'leave' }
	| { type: 'ping' }
	| { type: 'game'; data: unknown };

export type HubServerMessage =
	| { type: 'welcome'; you: { id: string; name: string; guest: boolean } }
	| { type: 'rooms'; rooms: GameRoomSummary[] }
	| { type: 'room'; room: GameRoomInfo }
	| { type: 'left'; reason: string }
	| { type: 'game'; data: unknown }
	| { type: 'error'; message: string }
	| { type: 'pong' };

/** WebSocket close codes the hub uses. A client shouldn't reconnect after the 4xxx ones. */
export const GameCloseCode = {
	Shutdown: 1012,
	AuthFailed: 4001,
	Replaced: 4002,
	TooManyMessages: 4003
} as const;

/** What the hub gives a game to run one room with. */
export interface GameRoomContext<S = unknown> {
	readonly code: string;
	readonly players: ReadonlyMap<string, GamePlayer>;
	readonly host: string | null;
	send(playerId: string, data: S): void;
	/** The same message to several players, written out only once. */
	sendAll(playerIds: Iterable<string>, data: S): void;
	broadcast(data: S, exceptId?: string): void;
	/** Shown next to the room in the lobby list, such as "Waiting for players" or "Round 3". */
	setStatus(status: string): void;
	kick(playerId: string, reason: string): void;
	/** Drops a player who has opened the game on another server, the way a second tab on this one does. */
	replaced(playerId: string): void;
	close(reason: string): void;
}

/** What a game does in one room. Every handler is optional. */
export interface GameRoomHandlers {
	/** Returns a reason to refuse the player, or null to let them in. */
	canJoin?(player: GamePlayer): string | null;
	join?(player: GamePlayer): void;
	leave?(player: GamePlayer): void;
	/** A seated player dropped or came back; check `player.connected`. */
	connection?(player: GamePlayer): void;
	message?(player: GamePlayer, data: unknown): void;
	tick?(dtMs: number): void;
	dispose?(): void;
}

export interface GameDefinition<S = unknown> {
	slug: string;
	maxPlayers: number;
	/** One room everyone joins straight away, with no lobbies. */
	shared?: boolean;
	allowGuests?: boolean;
	/** Calls `tick` this often while the room is open. */
	tickMs?: number;
	/** How long a dropped player keeps their seat. Defaults to 0 for shared rooms and 60s for lobbies. */
	reconnectGraceMs?: number;
	/** Defaults to 20. */
	maxMessagesPerSecond?: number;
	/** Defaults to 100. */
	maxRooms?: number;
	createRoom(room: GameRoomContext<S>): GameRoomHandlers;
}

/** An earlier copy of a member's saved game. */
export interface GameSaveCopy {
	id: string;
	createdAt: Date;
	/** It's what was there before an admin put another copy back. */
	replaced: boolean;
	/** When the player sent it in from their browser, if they did. */
	sentAt: Date | null;
	/** The name of the account it's from, if that was another one that no longer exists. */
	sentFrom: string | null;
	save: unknown;
}
