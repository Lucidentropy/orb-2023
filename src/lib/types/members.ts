import type { Role } from '$lib/types/auth';

export type ProfileVisibility = 'public' | 'members' | 'private';

export interface ProfileSettings {
	games: string[];
	tribesName: string | null;
	gtaCrew: string | null;
	visibility: ProfileVisibility;
}

export interface MemberCharacter {
	realmSlug: string;
	realmName: string;
	slug: string;
	name: string;
	level: number;
	classId: number | null;
	raceId: number | null;
	faction: string | null;
	/** In the guild roster, so it has a character page on /wow. */
	inGuild: boolean;
}

export interface MemberSummary {
	handle: string;
	displayName: string;
	avatarUrl: string | null;
	role: Role;
	games: string[];
	memberSince: string;
}

export interface MemberProfile extends MemberSummary, Omit<ProfileSettings, 'games'> {
	battleTag: string | null;
	characters: MemberCharacter[];
}
