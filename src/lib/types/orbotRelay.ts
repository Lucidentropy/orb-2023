export interface RelaySummary {
	/** The channel Claude can read and post in. Null when the relay is off. */
	channelId: string | null;
	/** Text channels it could be. Null while Orbot isn't online here. */
	channels: { id: string; name: string }[] | null;
	/** When the current key was made. Null when there isn't one. */
	keyMadeAt: string | null;
	/** Whether Discord lets Orbot see what messages say. Null while Orbot isn't online here. */
	canReadText: boolean | null;
	/** Permissions Orbot lacks in the channel. */
	missing: string[];
	/** The last change notes posted. */
	notes: { version: string; at: string } | null;
}

export interface RelayAttachment {
	name: string;
	type: string | null;
	size: number;
	url: string;
}

export interface RelayMessage {
	id: string;
	at: string;
	edited: boolean;
	author: { id: string; name: string; bot: boolean };
	text: string;
	/** The message this one answers. */
	replyTo: { id: string; author: string | null; text: string } | null;
	attachments: RelayAttachment[];
	embeds: { title: string | null; text: string | null; url: string | null }[];
	reactions: { emoji: string; count: number }[];
	/** The thread started from this message. */
	thread: { id: string; name: string; messages: number } | null;
	link: string;
}

export interface RelayHistory {
	channel: string;
	/** Oldest first. */
	messages: RelayMessage[];
	/** There are older messages in the time asked for than these. */
	more: boolean;
	canReadText: boolean;
}

/** What was posted: the first message, and how many it took. */
export interface RelayPosted {
	id: string;
	link: string;
	parts: number;
}

export type RelayRefusal = { refused: string; status: number };

/** An issue report whose sender was asked something. */
export interface Ticket {
	id: number;
	summary: string;
	reporter: string;
	status: string;
	/** When the last question went out. */
	askedAt: string;
}

/** What Orbot asked about a report and what its sender answered. */
export interface TicketConversation extends Omit<Ticket, 'askedAt'> {
	/** Oldest first. Orbot's are the questions. */
	messages: RelayMessage[];
}

export interface NewsSummary {
	readers: number;
	last: { at: string; finished: boolean } | null;
}
