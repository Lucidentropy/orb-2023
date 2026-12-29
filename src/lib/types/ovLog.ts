import type { ShipClassId } from './orbitalVelocity';

/** What an entry in a pilot's log is about. Each has an entry in `LOG_KINDS`. */
export type LogKind =
	| 'start'
	| 'begin'
	| 'jump'
	| 'land'
	| 'kill'
	| 'lost'
	| 'dark'
	| 'board'
	| 'rob'
	| 'capture'
	| 'hire'
	| 'escort-lost'
	| 'tribute'
	| 'done'
	| 'failed'
	| 'quit'
	| 'buy'
	| 'sell'
	| 'ship'
	| 'license'
	| 'survey'
	| 'fish'
	| 'fined'
	| 'jail'
	| 'free'
	| 'arena'
	| 'shark'
	| 'crew'
	| 'artifact'
	| 'stamp'
	| 'rating'
	| 'deed';

/** Something that happened to a pilot, kept as IDs and numbers. `lineOf` puts it into words. */
export interface LogEntry {
	day: number;
	what: LogKind;
	/** The ID of the system or port it happened at. */
	at?: string;
	/** A name, or the ID of whatever it's about. */
	name?: string;
	ship?: ShipClassId;
	/** How many times it happened, when that's more than once. */
	times?: number;
	tons?: number;
	credits?: number;
	/** It was the first time ever. */
	first?: true;
}

export type LogFilter = 'all' | 'trips' | 'fights' | 'work' | 'firsts';
