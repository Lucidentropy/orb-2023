import type { ProfileSettings } from '$lib/types/members';

export const ROLES = ['guest', 'member', 'officer', 'viewer', 'admin', 'owner'] as const;
export type Role = (typeof ROLES)[number];

/** Roles the site can give out. Owner is held by one account and only ever set in the database. */
export const ASSIGNABLE_ROLES = ROLES.filter((r): r is Exclude<Role, 'owner'> => r !== 'owner');

/** Whether `role` is `min` or higher. */
export function roleAtLeast(role: Role | null | undefined, min: Role): boolean {
	return !!role && ROLES.indexOf(role) >= ROLES.indexOf(min);
}

/**
 * `admin.view` opens the admin pages, `admin.manage` also runs their actions and `admin.personal`
 * shows emails and IPs on them, which are masked otherwise.
 */
export type Permission = 'admin.view' | 'admin.manage' | 'admin.personal';

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
	guest: [],
	member: [],
	officer: [],
	viewer: ['admin.view'],
	admin: ['admin.view', 'admin.manage', 'admin.personal'],
	owner: ['admin.view', 'admin.manage', 'admin.personal']
};

export function can(role: Role | null | undefined, permission: Permission): boolean {
	return !!role && ROLE_PERMISSIONS[role].includes(permission);
}

export type OAuthProvider = 'discord' | 'battlenet' | 'steam';

export interface User {
	handle: string;
	authVersion: number;
	id: string;
	displayName: string;
	avatarUrl: string | null;
	email: string | null;
	emailVerified: boolean;
	hasPassword: boolean;
	role: Role;
	/** A guest account with no way to sign in yet. */
	anonymous: boolean;
	/** Signing in also needs a code from an authenticator app. */
	twoFactor: boolean;
	/** Turned off by an admin: can't sign in, and existing sessions stop working. */
	disabled: boolean;
	createdAt: Date;
}

/** The part of a user every page can see, sent down with the root layout. */
export type PublicUser = Pick<User, 'id' | 'displayName' | 'avatarUrl' | 'role' | 'anonymous'>;

export interface Session {
	id: string;
	userId: string;
	createdAt: Date;
	lastSeenAt: Date;
	expiresAt: Date;
	ip: string | null;
	userAgent: string | null;
}

export interface LinkedAccount {
	provider: OAuthProvider;
	username: string | null;
	createdAt: Date;
}

/** Everything the account modal shows, sent as JSON. */
export interface AccountData {
	displayName: string;
	email: string | null;
	emailVerified: boolean;
	hasPassword: boolean;
	anonymous: boolean;
	role: Role;
	createdAt: string;
	discordEnabled: boolean;
	battleNetEnabled: boolean;
	steamEnabled: boolean;
	characterCount: number;
	handle: string;
	profile: ProfileSettings;
	twoFactor: boolean;
	recoveryCodesLeft: number;
	linked: { provider: OAuthProvider; username: string | null }[];
	sessions: {
		id: string;
		current: boolean;
		createdAt: string;
		lastSeenAt: string;
		ip: string | null;
		userAgent: string | null;
	}[];
}

export type EmailTokenPurpose = 'verify' | 'reset';

export interface DevMail {
	id: string;
	to: string;
	subject: string;
	text: string;
	html: string;
	sentAt: number;
}

/** A row in the admin users list. */
export interface AdminUserRow {
	id: string;
	displayName: string;
	avatarUrl: string | null;
	anonymous: boolean;
	email: string | null;
	emailVerified: boolean;
	role: Role;
	providers: string[];
	hasPassword: boolean;
	twoFactor: boolean;
	disabled: boolean;
	createdAt: Date;
	lastSeenAt: Date | null;
}

export const USER_SORTS = ['name', 'email', 'role', 'joined', 'seen'] as const;
export type UserSort = (typeof USER_SORTS)[number];

/** Headline counts above the admin user list. */
export interface UserCounts {
	total: number;
	newToday: number;
	newThisWeek: number;
	activeThisWeek: number;
	guests: number;
}
