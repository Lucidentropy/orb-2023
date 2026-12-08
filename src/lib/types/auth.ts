export const ROLES = ['guest', 'member', 'officer', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export type OAuthProvider = 'discord';

export interface User {
	id: string;
	displayName: string;
	avatarUrl: string | null;
	email: string | null;
	emailVerified: boolean;
	hasPassword: boolean;
	role: Role;
	createdAt: Date;
}

/** The part of a user every page can see, sent down with the root layout. */
export type PublicUser = Pick<User, 'id' | 'displayName' | 'avatarUrl' | 'role'>;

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

export type EmailTokenPurpose = 'verify' | 'reset';

export interface DevMail {
	id: string;
	to: string;
	subject: string;
	text: string;
	html: string;
	sentAt: number;
}
