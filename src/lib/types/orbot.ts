export type OrbotState =
	| 'unconfigured'
	| 'stopped'
	| 'starting'
	| 'online'
	| 'reconnecting'
	| 'error';

export interface OrbotLogEntry {
	at: string;
	level: 'info' | 'warn' | 'error' | 'event';
	message: string;
}

export interface OrbotStatus {
	state: OrbotState;
	/** A bot token is set in the environment. */
	configured: boolean;
	/** The bot starts with the site (ORBOT_AUTOSTART=on). */
	autostart: boolean;
	guildId: string;
	bot: { id: string; tag: string; avatarUrl: string } | null;
	/** Gateway heartbeat round trip in ms, when known. */
	ping: number | null;
	startedAt: string | null;
	readyAt: string | null;
	lastError: { message: string; at: string } | null;
	/** Which privileged intents Discord granted on this connection. */
	intents: { members: boolean; presences: boolean };
	/** Servers the bot is in other than Orb's. It ignores them. */
	otherGuilds: {
		id: string;
		name: string;
		members: number;
		ownerId: string;
		/** The owner's username, once Orbot has looked it up. */
		owner: string | null;
		createdAt: string;
		/** When Orbot was added to it. */
		joinedAt: string | null;
	}[];
	/** Every gateway event from the Orb server is being written to the log, until this time. */
	recordingUntil: string | null;
	log: OrbotLogEntry[];
}

export interface OrbotPermissions {
	administrator: boolean;
	manageRoles: boolean;
	viewChannels: boolean;
	sendMessages: boolean;
	/** Position of the bot's highest role; it can only assign roles below this. */
	highestRolePosition: number;
}

export interface OrbotRole {
	id: string;
	name: string;
	color: string | null;
	position: number;
	members: number;
	/** Managed by an integration (a bot's own role, server boosts), so it can't be assigned. */
	managed: boolean;
	/** Below the bot's highest role, so the bot could assign it. */
	assignable: boolean;
}

export interface OrbotVoiceChannel {
	id: string;
	name: string;
	members: {
		id: string;
		name: string;
		avatarUrl: string;
		muted: boolean;
		deafened: boolean;
		streaming: boolean;
	}[];
}

export interface OrbotMember {
	id: string;
	username: string;
	displayName: string;
	avatarUrl: string;
	bot: boolean;
	joinedAt: string | null;
	status: 'online' | 'idle' | 'dnd' | 'offline' | null;
	activity: string | null;
	roles: { id: string; name: string; color: string | null }[];
	siteUser: { id: string; displayName: string } | null;
}

export interface OrbotGuild {
	id: string;
	name: string;
	iconUrl: string | null;
	createdAt: string;
	memberCount: number;
	humans: number;
	bots: number;
	/** Null when the presence intent isn't granted. */
	online: number | null;
	inVoice: number;
	boostTier: number;
	boosts: number;
	channels: { text: number; voice: number; categories: number };
	permissions: OrbotPermissions;
	roles: OrbotRole[];
	voice: OrbotVoiceChannel[];
	/** Every member is cached, not just those Discord sent with the server. */
	membersComplete: boolean;
}
