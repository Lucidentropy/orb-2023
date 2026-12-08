/** One account as the admin user page shows it. Dates are ISO strings. */
export interface AdminUserDetail {
	id: string;
	displayName: string;
	handle: string;
	email: string | null;
	emailVerified: boolean;
	hasPassword: boolean;
	role: import('$lib/types/auth').Role;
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
	game: string;
	domain: string;
	token: string;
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

/** One folder or file in the cache tree. Files carry the full `key` and their TTL. */
export interface CacheTreeNode {
	segment: string;
	entries: number;
	bytes: number;
	expired: number;
	fetchedAt: Date;
	key: string | null;
	ttlMs: number | null;
}
