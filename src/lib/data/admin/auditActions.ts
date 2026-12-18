/** Every action the audit log records, with how the admin page labels it. */
export const AUDIT_ACTIONS = {
	sign_in: 'Signed in',
	sign_in_failed: 'Failed sign-in',
	two_step_failed: 'Wrong two-step code',
	sign_up: 'Made an account',
	password_changed: 'Changed password',
	password_reset: 'Reset password by email',
	password_link_sent: 'Asked for a password link',
	email_added: 'Added an email',
	two_step_on: 'Turned on two-step',
	two_step_off: 'Turned off two-step',
	recovery_codes_new: 'Made new recovery codes',
	provider_linked: 'Linked a sign-in',
	provider_unlinked: 'Unlinked a sign-in',
	account_deleted: 'Deleted their account',
	admin_role_changed: 'Changed role',
	admin_details_changed: 'Edited account details',
	admin_profile_changed: 'Edited profile',
	admin_provider_unlinked: 'Unlinked a sign-in',
	admin_two_step_reset: 'Reset two-step',
	admin_signed_out: 'Signed out devices',
	admin_disabled: 'Disabled account',
	admin_enabled: 'Enabled account',
	admin_deleted: 'Deleted account',
	admin_cache_cleared: 'Cleared cache',
	admin_job_run: 'Ran a job',
	admin_gta_crew_updated: 'Updated GTA crew',
	admin_pogotron_clip_added: 'Added a Pogotron clip',
	admin_pogotron_game_renamed: 'Renamed a Pogotron game',
	admin_pogotron_clip_removed: 'Removed a Pogotron clip',
	admin_pogotron_clip_disabled: 'Disabled a Pogotron clip',
	admin_pogotron_clip_enabled: 'Enabled a Pogotron clip',
	admin_orbot_started: 'Started Orbot',
	admin_orbot_stopped: 'Stopped Orbot',
	admin_orbot_restarted: 'Restarted Orbot',
	admin_orbot_recording: 'Recorded Orbot events',
	admin_orbot_left_server: 'Removed Orbot from a server',
	admin_orbot_taken_over: 'Moved Orbot to this copy of the site',
	admin_orbot_rooms_hub: 'Changed the custom rooms channel',
	admin_orbot_reactivate: 'Changed the Reactivate message',
	admin_orbot_history_scan: 'Scanned Discord message history'
} as const;

export type AuditAction = keyof typeof AUDIT_ACTIONS;

/** Actions an admin takes on someone else's account, as opposed to the account owner's own events. */
export const ADMIN_AUDIT_ACTIONS = Object.keys(AUDIT_ACTIONS).filter((a) => a.startsWith('admin_')) as AuditAction[];
