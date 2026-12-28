/** One account as the admin user page shows it. Dates are ISO strings. */
export interface AdminUserDetail {
	id: string;
	displayName: string;
	handle: string;
	email: string | null;
	emailVerified: boolean;
	hasPassword: boolean;
	role: import('$lib/types/auth').Role;
	flags: import('$lib/types/auth').Flags;
	anonymous: boolean;
	twoFactor: boolean;
	recoveryCodesLeft: number;
	createdAt: string;
	updatedAt: string;
	disabledAt: string | null;
	disabledReason: string | null;
	linked: { provider: import('$lib/types/auth').OAuthProvider; username: string | null; linkedAt: string }[];
	sessions: { id: string; createdAt: string; lastSeenAt: string; ip: string | null; userAgent: string | null }[];
	profile: import('$lib/types/members').ProfileSettings;
	characters: { name: string; realmName: string; level: number }[];
}

/** An earlier copy of someone's Orbital Velocity pilot. */
export interface PilotCopy {
	id: string;
	createdAt: string;
	/** What they had before another copy was put back. */
	replaced: boolean;
	/** When they sent it in from their browser, if they did. */
	sentAt: string | null;
	/** The name of the account it's from, if that was another one that no longer exists. */
	sentFrom: string | null;
	day: number;
	credits: number;
	ship: string;
	place: string;
	minutes: number;
}

/** One group of settings on the dashboard's API settings page. */
export interface ApiSettingGroup {
	id: string;
	label: string;
	about: string;
	unit: 'ms' | 'count';
	rows: { key: string; value: number }[];
}

/** One clip in the Pogotron video player. */
export interface PogotronClip {
	id: number;
	game: string;
	domain: string;
	token: string;
	createdAt: Date;
	/** When the clip left the rotation; null while it plays. */
	disabledDate: Date | null;
	disabledReason: 'auto' | 'admin' | null;
	/** The address its video last played from. */
	confirmedUrl: string | null;
}

/** One game in the Pogotron, with its clips in rotation and out of it. */
export interface PogotronGame {
	name: string;
	clips: number;
	disabled: number;
	steamAppId: number | null;
}

/** One row of the audit log. */
export interface AuditEntry {
	id: string;
	at: Date;
	action: string;
	actorId: string | null;
	actorName: string | null;
	targetId: string | null;
	targetName: string | null;
	ip: string | null;
	details: Record<string, unknown>;
}

export type CacheTable = 'wow_cache' | 'json_cache';

/** One run of a scheduled job. */
export interface JobRun {
	id: string;
	trigger: 'schedule' | 'manual';
	startedAt: Date;
	finishedAt: Date | null;
	ok: boolean | null;
	error: string | null;
	details: Record<string, unknown>;
}

/** A scheduled job and its recent runs, newest first. */
export interface JobSummary {
	id: string;
	label: string;
	about: string;
	schedule: string;
	runs: JobRun[];
}

/** One folder or stored row in the cache tree. */
export interface CacheTreeNode {
	path: string[];
	entries: number;
	bytes: number;
	entry: {
		key: string;
		expired: boolean;
		fetchedAt: string;
		ttlMs: number;
	} | null;
}

export type CacheSnapshotRow = NonNullable<CacheTreeNode['entry']> & { path: string[]; bytes: number };

export const CACHE_SORT_COLUMNS = ['name', 'items', 'size', 'ttl', 'expired', 'fetched'] as const;
export type CacheSortColumn = (typeof CACHE_SORT_COLUMNS)[number];
export type CacheSortDirection = 'asc' | 'desc';
