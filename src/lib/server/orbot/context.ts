import type { Guild } from 'discord.js';

/** What an Orbot feature gets from the running client. */
export interface OrbotContext {
	guild: Guild;
	/** False once the client this came from has been replaced or stopped. */
	live: () => boolean;
	log: (level: 'info' | 'warn' | 'error', message: string) => void;
}
