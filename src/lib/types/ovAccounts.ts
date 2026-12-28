import type { Flags, Role } from '$lib/types/auth';

/** An account as the Users window lists it, with only its Orbital Velocity flags. */
export interface OvAccount {
	id: string;
	displayName: string;
	role: Role;
	disabled: boolean;
	anonymous: boolean;
	flags: Flags;
}

/** One page of the accounts that match a search. */
export interface OvAccountPage {
	users: OvAccount[];
	total: number;
	page: number;
	pages: number;
}
