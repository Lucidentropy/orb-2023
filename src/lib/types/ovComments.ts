import type { PilotHelmet } from './orbitalVelocity';

/** What a pilot wrote under a page of the Codex. */
export interface CodexComment {
	id: string;
	/** The page it's under, as `section:entry`. */
	page: string;
	/** Null once their account is gone. */
	name: string | null;
	helmet: PilotHelmet | null;
	text: string;
	spoiler: boolean;
	at: string;
	/** Whoever asked wrote it. */
	mine: boolean;
}

export interface CodexCommentList {
	comments: CodexComment[];
	/** Whether there are older ones. */
	more: boolean;
}
