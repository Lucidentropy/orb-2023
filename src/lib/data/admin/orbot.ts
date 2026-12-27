import type { OrbotState } from '$lib/types/orbot';

export const ORBOT_STATES: Record<OrbotState, { label: string; tone: string }> = {
	unconfigured: { label: 'Not set up', tone: 'text-orb-muted' },
	stopped: { label: 'Offline', tone: 'text-orb-muted' },
	starting: { label: 'Connecting', tone: 'text-warning' },
	online: { label: 'Online', tone: 'text-success' },
	reconnecting: { label: 'Reconnecting', tone: 'text-warning' },
	error: { label: 'Error', tone: 'text-danger' }
};

export const ORBOT_TABS = [
	{ id: 'overview', label: 'Overview' },
	{ id: 'server', label: 'Server', needsServer: true },
	{ id: 'roles', label: 'Roles', needsServer: true },
	{ id: 'members', label: 'Members', needsServer: true },
	{ id: 'activity', label: 'Activity' },
	// Features Orbot adds to the server, rather than views of it.
	{ id: 'custom-vc', label: 'Custom VC', plugin: true, needsServer: true },
	{ id: 'reactivate', label: 'Reactivate', plugin: true, needsServer: true },
	{ id: 'greeting', label: 'Greeting', plugin: true },
	{ id: 'lfg', label: 'LFG', plugin: true },
	{ id: 'claude', label: 'Claude', plugin: true }
] as const;

/** The longest message Discord lets a bot send. */
export const GREETING_LIMIT = 2000;

/** Groups on the Reactivate tab by time since a member was last active, quietest first. Each runs until the next. */
export const ACTIVITY_GROUPS = [
	{ label: 'Inactive 1 year+', days: 365 },
	{ label: 'Inactive 6 months', days: 180 },
	{ label: 'Inactive 3 months', days: 90 },
	{ label: 'Inactive 2 months', days: 60 },
	{ label: 'Inactive 1 month', days: 30 },
	{ label: 'Active this month', days: 0 }
] as const;

/** The ACTIVITY_GROUPS index for a member last active this many milliseconds ago. */
export function activityGroup(idleMs: number): number {
	const days = idleMs / (24 * 60 * 60 * 1000);
	return ACTIVITY_GROUPS.findIndex((group) => days >= group.days);
}

export type OrbotTab = (typeof ORBOT_TABS)[number]['id'];
