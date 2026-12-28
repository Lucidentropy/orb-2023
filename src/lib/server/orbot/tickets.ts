import { escapeMarkdown, Routes, type APIMessage } from 'discord.js';
import { MESSAGE_LIMIT } from '$lib/data/admin/orbotRelay';
import { sql } from '$lib/server/db';
import type { OrbotContext } from '$lib/server/orbot/context';
import { sendDirect } from '$lib/server/orbot/direct';
import { toRelayMessage } from '$lib/server/orbot/relay';
import type { RelayRefusal, Ticket, TicketConversation } from '$lib/types/orbotRelay';

const PAGE = 100;
const MAX_PAGES = 5;
/** How long after a question something they write without replying to it still counts as an answer. */
const ANSWER_MS = 14 * 24 * 60 * 60 * 1000;
const SEEN = encodeURIComponent('✅');
const NO_REPORT = { refused: 'No such report.', status: 404 };

/** Open reports whose sender has been asked something, the latest question first. */
export async function askedTickets(): Promise<Ticket[]> {
	return sql<Ticket[]>`
		SELECT r.id, r.summary, r.reporter, r.status, max(q.sent_at) AS "askedAt"
		FROM game_reports r
		JOIN game_report_questions q ON q.report_id = r.id
		WHERE r.status = 'open'
		GROUP BY r.id
		ORDER BY max(q.sent_at) DESC
	`;
}

/** Sends whoever reported an issue a question about it, if they said Orbot may. */
export async function askReporter(
	ctx: OrbotContext,
	id: number,
	text: string
): Promise<{ id: number; reporter: string } | RelayRefusal> {
	const [report] = await sql<
		{ summary: string; reporter: string; mayMessage: boolean; discordId: string | null }[]
	>`
		SELECT r.summary, r.reporter, r.may_message AS "mayMessage", o.provider_user_id AS "discordId"
		FROM game_reports r
		LEFT JOIN oauth_accounts o ON o.user_id = r.user_id AND o.provider = 'discord'
		WHERE r.id = ${id}
	`;
	if (!report) return NO_REPORT;
	if (!report.mayMessage)
		return { refused: "They didn't say Orbot may message them about it.", status: 403 };
	if (!report.discordId) return { refused: "They don't have Discord linked.", status: 409 };
	const question = text.replace(/\r\n?/g, '\n').trim();
	if (!question) return { refused: 'The question is empty.', status: 400 };
	const content = [
		`**About your Orbital Velocity report #${id}:** ${escapeMarkdown(report.summary)}`,
		question,
		'-# You can answer right here, pictures included. Whoever works on the game reads it, and so does Claude, the AI that helps with it.'
	].join('\n\n');
	if (content.length > MESSAGE_LIMIT)
		return {
			refused: `That's ${content.length - MESSAGE_LIMIT} characters too long for one message.`,
			status: 400
		};
	const sent = await sendDirect(ctx, report.discordId, [content]);
	if ('refused' in sent) {
		ctx.log('warn', `Couldn't ask about report #${id}: ${sent.refused}`);
		return sent;
	}
	await sql`
		INSERT INTO game_report_questions (message_id, report_id, channel_id)
		VALUES (${sent.ids[0]}, ${id}, ${sent.channelId})
	`;
	ctx.log('info', `Claude asked ${report.reporter} about report #${id}`);
	return { id, reporter: report.reporter };
}

/** Everything in a direct message channel from a message on, oldest first. */
async function messagesFrom(
	ctx: OrbotContext,
	channelId: string,
	first: string
): Promise<APIMessage[]> {
	const found: APIMessage[] = [];
	let after = String(BigInt(first) - 1n);
	for (let i = 0; i < MAX_PAGES; i++) {
		const page = (await ctx.guild.client.rest.get(Routes.channelMessages(channelId), {
			query: new URLSearchParams({ limit: String(PAGE), after })
		})) as APIMessage[];
		found.push(...page.toReversed());
		if (page.length < PAGE) break;
		after = page[0].id;
	}
	return found;
}

/**
 * The questions about a report and what its sender answered. A message that replies to a question belongs to
 * that one, and any other to the last question before it. Nothing else they wrote to Orbot is included.
 */
export async function ticketConversation(
	ctx: OrbotContext,
	id: number
): Promise<TicketConversation | RelayRefusal> {
	const [report] = await sql<Omit<Ticket, 'askedAt'>[]>`
		SELECT id, summary, reporter, status FROM game_reports WHERE id = ${id}
	`;
	if (!report) return NO_REPORT;
	const questions = await sql<{ messageId: string; reportId: number; channelId: string }[]>`
		SELECT message_id AS "messageId", report_id AS "reportId", channel_id AS "channelId"
		FROM game_report_questions
		WHERE channel_id = (
			SELECT channel_id FROM game_report_questions WHERE report_id = ${id}
			ORDER BY sent_at DESC LIMIT 1
		)
		ORDER BY sent_at
	`;
	const first = questions.find(({ reportId }) => reportId === id);
	if (!first) return { ...report, messages: [] };
	const reportOf = new Map(questions.map(({ messageId, reportId }) => [messageId, reportId]));

	let all: APIMessage[];
	try {
		all = await messagesFrom(ctx, first.channelId, first.messageId);
	} catch (err) {
		const reason = err instanceof Error ? err.message : String(err);
		return { refused: `Discord wouldn't give the messages: ${reason}`, status: 502 };
	}
	let last: { report?: number; at: number } = { at: 0 };
	const ours = all.filter((message) => {
		const at = Date.parse(message.timestamp);
		if (reportOf.has(message.id)) last = { report: reportOf.get(message.id), at };
		else if (message.author.bot) return false;
		const repliedTo = reportOf.get(message.message_reference?.message_id ?? '');
		return (repliedTo ?? (at - last.at < ANSWER_MS ? last.report : undefined)) === id;
	});
	// A tick under each answer tells them it was read.
	for (const message of ours)
		if (!message.author.bot && !message.reactions?.some(({ me }) => me))
			await ctx.guild.client.rest
				.put(Routes.channelMessageOwnReaction(first.channelId, message.id, SEEN))
				.catch(() => {});
	return {
		...report,
		messages: ours.map((message) => ({
			...toRelayMessage(message, ctx.guild),
			link: `https://discord.com/channels/@me/${first.channelId}/${message.id}`
		}))
	};
}
