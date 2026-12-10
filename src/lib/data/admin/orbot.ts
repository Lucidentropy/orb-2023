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
	{ id: 'server', label: 'Server' },
	{ id: 'roles', label: 'Roles' },
	{ id: 'members', label: 'Members' },
	{ id: 'activity', label: 'Activity' }
] as const;

export type OrbotTab = (typeof ORBOT_TABS)[number]['id'];
