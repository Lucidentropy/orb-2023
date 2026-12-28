import { setTimeout as sleep } from 'node:timers/promises';
import { ButtonStyle, ComponentType, MessageFlags, type Interaction } from 'discord.js';
import { sql } from '$lib/server/db';
import type { OrbotContext } from '$lib/server/orbot/context';
import { sendDirect } from '$lib/server/orbot/direct';
import { toParts } from '$lib/server/orbot/relay';
import type { NewsSummary, RelayRefusal } from '$lib/types/orbotRelay';

const STOP_ID = 'ov-news-stop';
/** Between readers, so a long list doesn't look like spam to Discord. */
const GAP_MS = 1500;
const MAX_FAILURES = 3;
const STOP_BUTTON = {
	type: ComponentType.ActionRow as const,
	components: [
		{
			type: ComponentType.Button as const,
			style: ButtonStyle.Secondary as const,
			customId: STOP_ID,
			label: 'Stop sending me news'
		}
	]
};

/** The newest connection, so news that's going out carries on over a reconnect. */
let latest: OrbotContext | null = null;
let delivering = false;

const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err));
const withHeading = (text: string) => toParts(`**Orbital Velocity news**\n${text}`);

/** Members who get the news: they asked for it, have Discord linked and aren't banned from the game. */
const readers = () => sql`
	orbot_news_readers r
	JOIN users u ON u.id = r.user_id AND u.flags->>'OV_PLAYER' IS DISTINCT FROM 'false'
	JOIN oauth_accounts o ON o.user_id = r.user_id AND o.provider = 'discord'
`;

/** Whether a member has Discord linked, and whether they asked for the news. */
export async function newsChoice(userId: string): Promise<{ linked: boolean; news: boolean }> {
	const [row] = await sql<{ linked: boolean; news: boolean }[]>`
		SELECT
			EXISTS (SELECT 1 FROM oauth_accounts WHERE user_id = ${userId} AND provider = 'discord') AS linked,
			EXISTS (SELECT 1 FROM orbot_news_readers WHERE user_id = ${userId}) AS news
	`;
	return row;
}

export async function chooseNews(userId: string, on: boolean) {
	if (on)
		await sql`
			INSERT INTO orbot_news_readers (user_id, last_news)
			VALUES (${userId}, (SELECT coalesce(max(id), 0) FROM orbot_news))
			ON CONFLICT (user_id) DO NOTHING
		`;
	else await sql`DELETE FROM orbot_news_readers WHERE user_id = ${userId}`;
}

export async function newsSummary(): Promise<NewsSummary> {
	const [[{ count }], [last]] = await Promise.all([
		sql<{ count: number }[]>`SELECT count(*)::int AS count FROM ${readers()}`,
		sql<{ at: string; finished: boolean }[]>`
			SELECT created_at AS at, finished_at IS NOT NULL AS finished
			FROM orbot_news ORDER BY id DESC LIMIT 1
		`
	]);
	return { readers: count, last: last ?? null };
}

/** The next reader, marked as having had this news before it's sent, so nobody ever gets it twice. */
async function nextReader(newsId: string) {
	const [reader] = await sql<{ userId: string; discordId: string }[]>`
		WITH next AS (
			SELECT r.user_id, o.provider_user_id AS discord_id FROM ${readers()}
			WHERE r.last_news < ${newsId}::bigint
			ORDER BY r.user_id LIMIT 1
		)
		UPDATE orbot_news_readers r SET last_news = ${newsId}::bigint
		FROM next WHERE r.user_id = next.user_id
		RETURNING r.user_id AS "userId", next.discord_id AS "discordId"
	`;
	return reader ?? null;
}

/** Sends one piece of news to everyone who hasn't had it. False when it had to stop before the end. */
async function deliverOne(news: { id: string; text: string }): Promise<boolean> {
	const parts = withHeading(news.text);
	if ('refused' in parts) return true;
	let sent = 0;
	let failures = 0;
	while (true) {
		const ctx = latest;
		if (!ctx?.live()) return false;
		const reader = await nextReader(news.id);
		if (!reader) {
			ctx.log('info', `The news went out to ${sent} ${sent === 1 ? 'person' : 'people'}`);
			return true;
		}
		const result = await sendDirect(ctx, reader.discordId, parts, [STOP_BUTTON]);
		if (!('refused' in result)) {
			sent++;
			failures = 0;
		} else if (result.status === 503) {
			if (!result.started)
				await sql`
					UPDATE orbot_news_readers SET last_news = ${news.id}::bigint - 1
					WHERE user_id = ${reader.userId}
				`;
			if (latest === ctx) return false;
		} else if (result.status === 502) {
			ctx.log('warn', `Couldn't send someone the news: ${result.refused}`);
			if (++failures === MAX_FAILURES) {
				ctx.log('error', 'Stopped sending the news. The rest goes out when Orbot next connects.');
				return false;
			}
		}
		await sleep(GAP_MS);
	}
}

async function deliver() {
	if (delivering) return;
	delivering = true;
	try {
		while (true) {
			const [news] = await sql<{ id: string; text: string }[]>`
				SELECT id::text, text FROM orbot_news WHERE finished_at IS NULL ORDER BY id LIMIT 1
			`;
			if (!news || !(await deliverOne(news))) return;
			await sql`UPDATE orbot_news SET finished_at = now() WHERE id = ${news.id}::bigint`;
		}
	} catch (err) {
		latest?.log('warn', `Couldn't send the news: ${errorText(err)}`);
	} finally {
		delivering = false;
	}
}

/** Carries on with news that was still going out when Orbot went offline. */
export function syncNews(ctx: OrbotContext) {
	latest = ctx;
	void deliver();
}

/** Starts sending news to everyone who asked for it. It goes out in the background. */
export async function sendNews(
	ctx: OrbotContext,
	text: string
): Promise<{ readers: number } | RelayRefusal> {
	const clean = text.replace(/\r\n?/g, '\n').trim();
	if (!clean) return { refused: 'The news is empty.', status: 400 };
	const parts = withHeading(clean);
	if ('refused' in parts) return parts;
	const { readers: count, last } = await newsSummary();
	if (!count) return { refused: 'Nobody has asked for the news yet.', status: 409 };
	if (last && !last.finished)
		return { refused: 'The news before this is still going out.', status: 409 };
	const [row] = await sql`
		INSERT INTO orbot_news (text)
		SELECT ${clean}::text
		WHERE ${clean}::text IS DISTINCT FROM (SELECT text FROM orbot_news ORDER BY id DESC LIMIT 1)
		RETURNING id
	`;
	if (!row) return { refused: 'That news has already gone out.', status: 409 };
	syncNews(ctx);
	return { readers: count };
}

/** Answers the button under the news that stops it. */
export async function newsInteraction(interaction: Interaction, ctx: OrbotContext) {
	if (!interaction.isButton() || interaction.customId !== STOP_ID) return;
	try {
		// Discord drops an interaction left unanswered for three seconds, so it's answered before the database work.
		await interaction.deferReply({ flags: MessageFlags.Ephemeral });
		await sql`
			DELETE FROM orbot_news_readers
			WHERE user_id IN (
				SELECT user_id FROM oauth_accounts
				WHERE provider = 'discord' AND provider_user_id = ${interaction.user.id}
			)
		`;
		await interaction.editReply(
			"Okay, no more news. You can turn it back on in Orbital Velocity's options."
		);
	} catch (err) {
		ctx.log('warn', `Couldn't stop someone's news: ${errorText(err)}`);
		await interaction
			.editReply("That didn't work. You can turn the news off in Orbital Velocity's options.")
			.catch(() => {});
	}
}
