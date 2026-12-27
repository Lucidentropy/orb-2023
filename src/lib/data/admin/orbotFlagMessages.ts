import type { Flag } from '$lib/types/auth';

/** What Orbot sends someone on Discord when an admin gives them a flag. Other flags send nothing. */
export const FLAG_MESSAGES: Partial<Record<Flag, string>> = {
	OV_ACCESS:
		'Your Orb account has been given alpha access to Orbital Velocity. https://clanorb.com/orbital-velocity',
	OV_TESTER:
		'Your Orb account has been given access to QA/Testing controls within Orbital Velocity.'
};

/** How long an admin has to turn a flag back off before the message goes out. */
export const FLAG_MESSAGE_DELAY_SECONDS = 10;

/** How long before the same person can get the same message again. */
export const FLAG_MESSAGE_COOLDOWN_HOURS = 24;
