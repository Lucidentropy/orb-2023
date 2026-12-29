/** A language people speak besides Common. Each has an entry in `LANGUAGES`. */
export type LanguageId = 'signal' | 'shoal' | 'ledger' | 'registry' | 'relay' | 'gutter';

export interface Language {
	id: LanguageId;
	name: string;
	about: string;
	/** Where it comes from, for its page in the Codex. */
	background: string;
	/** What its words are put together from. */
	starts: string[];
	middles: string[];
	ends: string[];
}

/** What a faction's people speak: their own language, and how many of them have Common, as shares. */
export interface Speech {
	language: LanguageId;
	/** Those who speak it well, and those who get by. The rest don't. */
	fluent: number;
	some: number;
}

/** What someone speaks: their own language, and how well they speak Common. */
export interface Voice {
	language: LanguageId;
	common: 'fluent' | 'some' | 'none';
}

/** Some of what was said, and whether it's in words the pilot doesn't know. */
export interface Heard {
	text: string;
	foreign: boolean;
}
