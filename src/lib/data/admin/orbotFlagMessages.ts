import type { Flag } from '$lib/types/auth';

/** What Orbot sends someone on Discord when an admin gives them a flag. Other flags send nothing. */
export const FLAG_MESSAGES: Partial<Record<Flag, string>> = {
	OV_ACCESS:
		'You now have OV Access. This means you can play the alpha of Orbital Velocity. https://clanorb.com/orbital-velocity',
	OV_TESTER:
		'You are now an OV Tester. This means you can use the testing tools in Orbital Velocity, which are purple, and report issues from inside the game. https://clanorb.com/orbital-velocity',
	OV_EDITOR:
		'You are now an OV Editor. This means you can change names, descriptions and other texts in Orbital Velocity. Open a page in the Codex, turn off As a player and press Edit. https://clanorb.com/orbital-velocity/codex',
	OV_TUNER:
		'You are now an OV Tuner. This means you can change prices, stats and ship looks in Orbital Velocity. Open a page in the Codex, turn off As a player and press Edit, or open Ship Studio from the title screen. https://clanorb.com/orbital-velocity'
};

/** How long an admin has to turn a flag back off before the message goes out. */
export const FLAG_MESSAGE_DELAY_SECONDS = 10;

/** How long before the same person can get the same message again. */
export const FLAG_MESSAGE_COOLDOWN_HOURS = 24;
