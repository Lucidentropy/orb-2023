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

/** A copy of the site: production or a development machine. */
export interface OrbotCopy {
	host: string;
	dev: boolean;
}

/** Another copy of the site that is running Orbot. */
export interface OrbotHolder extends OrbotCopy {
	startedAt: string;
	/** When it last renewed its claim. */
	seenAt: string;
}

export interface OrbotStatus {
	state: OrbotState;
	/** The copy of the site serving this status. */
	here: OrbotCopy;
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
	manageChannels: boolean;
	moveMembers: boolean;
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

export interface OrbotRooms {
	/** The voice channel that makes a room for whoever joins it. Null when custom rooms are off. */
	hubId: string | null;
	/** Voice channels that can be the hub. */
	channels: { id: string; name: string }[];
	/** Whether Orbot can make rooms beside the hub, and move members into them. */
	canManage: boolean;
	canMove: boolean;
	active: { id: string; name: string; owner: string; members: number; createdAt: string }[];
}

export interface OrbotReactivate {
	/** The Discord link of the message whose 👍 gives the role. Null when Reactivate is off. */
	link: string | null;
	roleId: string | null;
	/** The name of the message's channel. */
	channel: string | null;
}

export interface OrbotGreeting {
	on: boolean;
	/** The direct message sent to new members, in Discord's markdown. */
	message: string;
}

export interface OrbotActivityMember {
	id: string;
	name: string;
	avatarUrl: string;
	/** The latest message, reaction or time in voice Orbot knows of. Null if it has never seen them. */
	lastActive: string | null;
	/** Which kind of activity lastActive is. */
	lastSource: 'message' | 'reaction' | 'voice' | null;
	joinedAt: string | null;
	/** Index into ACTIVITY_GROUPS, counting from when they joined if never seen. */
	group: number;
}

export interface OrbotEmojiUsage {
	/** A custom emoji's ID, or the emoji itself. */
	emoji: string;
	name: string;
	/** A custom emoji's image. */
	imageUrl: string | null;
	uses: number;
	/** How many messages it was used on. */
	messages: number;
}

export interface OrbotActivityReport {
	/** The Reactivate role's name. */
	role: string;
	total: number;
	/** When Orbot started recording activity as it happens. */
	trackingSince: string | null;
	/** The last finished history scan: when it ran, and how far back it read. */
	scanned: { at: string; from: string } | null;
	scanning: {
		channelsDone: number;
		channelsTotal: number;
		messages: number;
		reactions: number;
	} | null;
	members: OrbotActivityMember[];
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
	rooms: OrbotRooms;
	reactivate: OrbotReactivate;
	/** Every member is cached, not just those Discord sent with the server. */
	membersComplete: boolean;
}
