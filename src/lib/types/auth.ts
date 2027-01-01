import type { ProfileSettings } from '$lib/types/members';

export const ROLES = ['guest', 'member', 'officer', 'admin', 'owner'] as const;
export type Role = (typeof ROLES)[number];

/** Roles the site can give out. Owner is held by one account and only ever set in the database. */
export const ASSIGNABLE_ROLES = ROLES.filter((r): r is Exclude<Role, 'owner'> => r !== 'owner');

/** Whether `role` is `min` or higher. */
export function roleAtLeast(role: Role | null | undefined, min: Role): boolean {
	return !!role && ROLES.indexOf(role) >= ROLES.indexOf(min);
}

/**
 * `admin.view` opens the admin pages, `admin.manage` also runs their actions and `admin.personal`
 * shows emails and IPs on them, which are masked otherwise. `ov.*` are Orbital Velocity's: playing
 * it, testing bypasses, changing its texts, changing its numbers and its admin tools.
 */
export const PERMISSIONS = [
	'admin.view',
	'admin.manage',
	'admin.personal',
	'ov.play',
	'ov.test',
	'ov.text',
	'ov.tune',
	'ov.admin'
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
	guest: [],
	member: [],
	officer: [],
	admin: PERMISSIONS,
	owner: PERMISSIONS
};

interface FlagInfo {
	label: string;
	description: string;
	grants: readonly Permission[];
	/** Set by the site rather than given out, and false means something of its own. */
	states?: { unset: string; on: string; off: string };
	/** The player sees its label on their Pilot page. */
	shown?: true;
}

/** Flags an account can carry on top of its role. */
export const FLAGS = {
	ADMIN_VIEWER: {
		label: 'Admin viewer',
		description: 'Opens the admin pages, without running anything on them.',
		grants: ['admin.view']
	},
	OV_ADMIN: {
		label: 'OV admin',
		description: 'Orbital Velocity: everything a tester, tuner and editor can do, plus the admin tools.',
		grants: ['ov.play', 'ov.test', 'ov.text', 'ov.tune', 'ov.admin']
	},
	OV_TUNER: {
		label: 'OV tuner',
		description:
			'Orbital Velocity: plays it and can change its balance, such as prices and ship stats, and how ships look.',
		grants: ['ov.play', 'ov.tune']
	},
	OV_EDITOR: {
		label: 'OV editor',
		description: 'Orbital Velocity: plays it and can change names, descriptions and other texts in it.',
		grants: ['ov.play', 'ov.text']
	},
	OV_TESTER: {
		label: 'OV tester',
		description: 'Orbital Velocity: plays it before release, with free ship swaps and jumps.',
		grants: ['ov.play', 'ov.test']
	},
	OV_ACCESS: {
		label: 'OV access',
		description: 'Orbital Velocity: plays it before release, as any player would.',
		grants: ['ov.play']
	},
	OV_PLAYER: {
		label: 'OV player',
		description: 'Orbital Velocity: set when they start a pilot. Banned takes the game away from them.',
		grants: [],
		states: { unset: 'Never played', on: 'Has a pilot', off: 'Banned' }
	},
	OV_ALPHA: {
		label: 'Alpha tester',
		description:
			'Orbital Velocity: a label on their Pilot page, for good. Everyone who plays during the alpha gets it.',
		grants: [],
		states: { unset: 'Not yet', on: 'Has it', off: 'Taken away' },
		shown: true
	}
} as const satisfies Record<string, FlagInfo>;
export type Flag = keyof typeof FLAGS;
export const FLAG_NAMES = Object.keys(FLAGS) as Flag[];
/** The flags that are about Orbital Velocity. */
export const OV_FLAGS = FLAG_NAMES.filter((flag) => flag.startsWith('OV_'));

/** A missing flag is unset. Only flags with `states` use false. */
export type Flags = Partial<Record<Flag, boolean>>;

export function isFlag(value: unknown): value is Flag {
	return typeof value === 'string' && Object.hasOwn(FLAGS, value);
}

/** The known flags in a stored value, dropping anything else. */
export function readFlags(value: unknown): Flags {
	const flags: Flags = {};
	if (!value || typeof value !== 'object') return flags;
	for (const [name, on] of Object.entries(value))
		if (isFlag(name) && typeof on === 'boolean') flags[name] = on;
	return flags;
}

/** The flags an account carries that its player sees as labels. */
export const labelsOf = (flags: Flags): Flag[] =>
	FLAG_NAMES.filter((name) => flags[name] === true && 'shown' in FLAGS[name]);

/** Who a permission check is about: their role and flags. */
export type Grantee = { role: Role; flags: Flags } | null | undefined;

export function can(user: Grantee, permission: Permission): boolean {
	if (!user) return false;
	// A banned pilot loses the game whatever else they hold.
	if (permission.startsWith('ov.') && user.flags.OV_PLAYER === false) return false;
	if (ROLE_PERMISSIONS[user.role].includes(permission)) return true;
	return FLAG_NAMES.some(
		(name) => user.flags[name] === true && (FLAGS[name].grants as readonly Permission[]).includes(permission)
	);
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
	flags: Flags;
	/** A guest account with no way to sign in yet. */
	anonymous: boolean;
	/** Signing in also needs a code from an authenticator app. */
	twoFactor: boolean;
	/** Turned off by an admin: can't sign in, and existing sessions stop working. */
	disabled: boolean;
	createdAt: Date;
}

/** The part of a user every page can see, sent down with the root layout. */
export type PublicUser = Pick<User, 'id' | 'displayName' | 'avatarUrl' | 'role' | 'flags' | 'anonymous'>;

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
	flags: Flags;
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
