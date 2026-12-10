import { ChannelType, PermissionFlagsBits, Routes, type Guild } from 'discord.js';
import { sql } from '$lib/server/db';
import type { OrbotContext } from '$lib/server/orbot/context';
import { activityGroup } from '$lib/data/admin/orbot';
import type { OrbotActivityReport, OrbotEmojiUsage } from '$lib/types/orbot';

const FLUSH_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
// A history scan reads back this far, and at most this many pages of 100 messages from one channel.
const SCAN_DAYS = 365;
const SCAN_PAGES = 200;
const SCANNED_CHANNELS = new Set([
	ChannelType.GuildText,
	ChannelType.GuildAnnouncement,
	ChannelType.GuildVoice,
	ChannelType.GuildStageVoice
]);
// Ordinary messages and replies. Others, such as "joined the server" notices, aren't someone talking.
const CHAT_MESSAGE_TYPES = new Set([0, 19]);
// Discord's epoch, for reading a message's time from its ID.
const DISCORD_EPOCH = 1420070400000n;

type Kind = 'message' | 'voice' | 'reaction';
type Seen = Partial<Record<Kind, number>>;

interface ActivityState {
	/** Activity seen since the last save, by user ID. */
	pending: Map<string, Seen>;
	timer: ReturnType<typeof setInterval> | null;
	sinceSaved: boolean;
	scan: { channelsDone: number; channelsTotal: number; messages: number; reactions: number } | null;
}

const store = globalThis as typeof globalThis & { orbotActivity?: ActivityState };
const activity = (store.orbotActivity ??= {
	pending: new Map(),
	timer: null,
	sinceSaved: false,
	scan: null
});

interface RawEmoji {
	id?: string | null;
	name?: string | null;
}

interface RawMessage {
	id: string;
	type?: number;
	timestamp: string;
	webhook_id?: string;
	author?: { id?: string; bot?: boolean };
	reactions?: { emoji: RawEmoji; count: number }[];
}

function errorText(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}

function iso(at: number | undefined): string | null {
	return at ? new Date(at).toISOString() : null;
}

/** How an emoji is stored: a custom emoji's ID, or the emoji itself. */
function emojiKey(emoji: RawEmoji | undefined): string | null {
	return emoji?.id || emoji?.name || null;
}

/** How an emoji goes in a reactions URL. */
function emojiParam(emoji: RawEmoji): string {
	return encodeURIComponent(emoji.id ? `${emoji.name}:${emoji.id}` : emoji.name!);
}

function postedAt(messageId: string): string {
	return new Date(Number((BigInt(messageId) >> 22n) + DISCORD_EPOCH)).toISOString();
}

function note(userId: string, kind: Kind, at = Date.now()) {
	const seen = activity.pending.get(userId) ?? {};
	if ((seen[kind] ?? 0) < at) seen[kind] = at;
	activity.pending.set(userId, seen);
}

/** Saves the activity seen since the last save. */
export async function flushActivity() {
	if (!activity.pending.size) return;
	const batch = [...activity.pending];
	activity.pending = new Map();
	try {
		await sql`
			INSERT INTO orbot_member_activity (user_id, last_message_at, last_voice_at, last_reaction_at)
			SELECT * FROM unnest(
				${batch.map(([id]) => id)}::text[],
				${batch.map(([, seen]) => iso(seen.message))}::timestamptz[],
				${batch.map(([, seen]) => iso(seen.voice))}::timestamptz[],
				${batch.map(([, seen]) => iso(seen.reaction))}::timestamptz[]
			)
			ON CONFLICT (user_id) DO UPDATE SET
				last_message_at = GREATEST(orbot_member_activity.last_message_at, EXCLUDED.last_message_at),
				last_voice_at = GREATEST(orbot_member_activity.last_voice_at, EXCLUDED.last_voice_at),
				last_reaction_at = GREATEST(orbot_member_activity.last_reaction_at, EXCLUDED.last_reaction_at)
		`;
		if (!activity.sinceSaved) {
			await sql`
				INSERT INTO orbot_settings (key, value) VALUES ('activity_since', ${new Date().toISOString()})
				ON CONFLICT (key) DO NOTHING
			`;
			activity.sinceSaved = true;
		}
	} catch (err) {
		for (const [id, seen] of batch)
			for (const [kind, at] of Object.entries(seen) as [Kind, number][]) note(id, kind, at);
		console.error('[orbot] saving member activity failed:', errorText(err));
	}
}

/** Every minute: counts everyone in voice (but not the AFK channel) as active, and saves what's been seen. */
export function trackActivity(context: () => OrbotContext | null) {
	if (activity.timer) clearInterval(activity.timer);
	activity.timer = setInterval(() => {
		const guild = context()?.guild;
		for (const state of guild?.voiceStates.cache.values() ?? [])
			if (state.channelId && state.channelId !== guild!.afkChannelId && !state.member?.user.bot)
				note(state.id, 'voice');
		void flushActivity();
	}, FLUSH_MS);
	activity.timer.unref?.();
}

/** Someone joined or left a voice channel other than the AFK one. */
export function activityVoice(userId: string, channelId: string, guild: Guild, bot: boolean) {
	if (!bot && channelId !== guild.afkChannelId) note(userId, 'voice');
}

/** Handles a raw MESSAGE_CREATE event from the Orb server. Only who posted and when are kept. */
export function activityMessage(data: Record<string, unknown>) {
	const message = data as unknown as RawMessage;
	if (message.webhook_id || message.author?.bot || typeof message.author?.id !== 'string') return;
	if (CHAT_MESSAGE_TYPES.has(message.type ?? 0)) note(message.author.id, 'message');
}

/** Handles a raw MESSAGE_REACTION_ADD event from the Orb server. */
export function activityReaction(data: Record<string, unknown>) {
	const member = data.member as { user?: { bot?: boolean } } | undefined;
	if (typeof data.user_id === 'string' && !member?.user?.bot) note(data.user_id, 'reaction');
}

/** Keeps the emoji totals current from raw reaction events. Discord's own counts include bots, so these do too. */
export async function reactionCounts(type: string, data: Record<string, unknown>) {
	const messageId = data.message_id;
	const channelId = data.channel_id;
	const emoji = data.emoji as RawEmoji | undefined;
	const key = emojiKey(emoji);
	if (typeof messageId !== 'string' || typeof channelId !== 'string') return;
	try {
		if (type === 'MESSAGE_REACTION_REMOVE_ALL')
			await sql`DELETE FROM orbot_message_reactions WHERE message_id = ${messageId}`;
		else if (!key) return;
		else if (type === 'MESSAGE_REACTION_REMOVE_EMOJI')
			await sql`DELETE FROM orbot_message_reactions WHERE message_id = ${messageId} AND emoji = ${key}`;
		else if (type === 'MESSAGE_REACTION_ADD')
			await sql`
				INSERT INTO orbot_message_reactions (message_id, channel_id, emoji, emoji_name, count, posted_at)
				VALUES (${messageId}, ${channelId}, ${key}, ${emoji?.name ?? key}, 1, ${postedAt(messageId)})
				ON CONFLICT (message_id, emoji) DO UPDATE SET count = orbot_message_reactions.count + 1
			`;
		else if (type === 'MESSAGE_REACTION_REMOVE') {
			await sql`
				UPDATE orbot_message_reactions SET count = count - 1
				WHERE message_id = ${messageId} AND emoji = ${key}
			`;
			await sql`
				DELETE FROM orbot_message_reactions
				WHERE message_id = ${messageId} AND emoji = ${key} AND count <= 0
			`;
		}
	} catch (err) {
		console.error('[orbot] saving a reaction count failed:', errorText(err));
	}
}

/** Saves one page of scanned messages' emoji totals, replacing what was stored for those messages. */
async function saveReactionCounts(channelId: string, messages: RawMessage[]) {
	const rows = messages.flatMap((message) =>
		(message.reactions ?? []).flatMap((reaction) => {
			const key = emojiKey(reaction.emoji);
			return key
				? [{ id: message.id, key, name: reaction.emoji.name ?? key, count: reaction.count }]
				: [];
		})
	);
	await sql.begin(async (tx) => {
		await tx`DELETE FROM orbot_message_reactions WHERE message_id = ANY(${messages.map((m) => m.id)}::text[])`;
		if (!rows.length) return;
		await tx`
			INSERT INTO orbot_message_reactions (message_id, channel_id, emoji, emoji_name, count, posted_at)
			SELECT * FROM unnest(
				${rows.map((row) => row.id)}::text[],
				${rows.map(() => channelId)}::text[],
				${rows.map((row) => row.key)}::text[],
				${rows.map((row) => row.name)}::text[],
				${rows.map((row) => row.count)}::int[],
				${rows.map((row) => postedAt(row.id))}::timestamptz[]
			)
		`;
	});
}

/** Records everyone who reacted to a scanned message as active when it was posted, the nearest time known. */
async function scanReactors(channelId: string, message: RawMessage, at: number, ctx: OrbotContext) {
	for (const reaction of message.reactions ?? []) {
		if (!reaction.emoji.name || !ctx.live()) continue;
		try {
			const users = (await ctx.guild.client.rest.get(
				Routes.channelMessageReaction(channelId, message.id, emojiParam(reaction.emoji)),
				{ query: new URLSearchParams({ limit: '100' }) }
			)) as { id: string; bot?: boolean }[];
			for (const user of users) if (!user.bot) note(user.id, 'reaction', at);
			activity.scan!.reactions++;
		} catch {
			// The message or emoji is gone.
		}
	}
}

async function scanChannel(channelId: string, from: number, ctx: OrbotContext) {
	const scan = activity.scan!;
	let before: string | undefined;
	for (let page = 0; page < SCAN_PAGES && ctx.live(); page++) {
		const query = new URLSearchParams({ limit: '100' });
		if (before) query.set('before', before);
		let messages: RawMessage[];
		try {
			messages = (await ctx.guild.client.rest.get(Routes.channelMessages(channelId), {
				query
			})) as RawMessage[];
		} catch {
			return;
		}
		for (const message of messages) {
			const at = Date.parse(message.timestamp);
			if (at < from) continue;
			const author = message.author?.id;
			if (author && !message.author?.bot && !message.webhook_id)
				if (CHAT_MESSAGE_TYPES.has(message.type ?? 0)) note(author, 'message', at);
			await scanReactors(channelId, message, at, ctx);
		}
		if (messages.length) await saveReactionCounts(channelId, messages);
		scan.messages += messages.length;
		const last = messages.at(-1);
		if (messages.length < 100 || !last || Date.parse(last.timestamp) < from) return;
		before = last.id;
	}
}

async function runScan(ctx: OrbotContext) {
	const { guild, live, log } = ctx;
	const scan = activity.scan!;
	const from = Date.now() - SCAN_DAYS * DAY_MS;
	const me = guild.members.me;
	const readable = (id: string | null | undefined) => {
		const channel = id ? guild.channels.cache.get(id) : null;
		return (
			!!me &&
			!!channel
				?.permissionsFor(me)
				?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory])
		);
	};
	try {
		const ids = guild.channels.cache
			.filter((channel) => SCANNED_CHANNELS.has(channel.type) && readable(channel.id))
			.map((channel) => channel.id);
		const active = (await guild.client.rest.get(Routes.guildActiveThreads(guild.id))) as {
			threads?: { id: string; parent_id?: string | null }[];
		};
		for (const thread of active.threads ?? []) if (readable(thread.parent_id)) ids.push(thread.id);
		scan.channelsTotal = ids.length;
		log('info', `Scanning a year of message history in ${ids.length} channels`);
		for (const id of ids) {
			if (!live()) return log('warn', 'History scan stopped: Orbot disconnected');
			await scanChannel(id, from, ctx);
			scan.channelsDone++;
		}
		await flushActivity();
		const result = { at: new Date().toISOString(), from: new Date(from).toISOString() };
		await sql`
			INSERT INTO orbot_settings (key, value) VALUES ('activity_scan', ${JSON.stringify(result)})
			ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
		`;
		log(
			'info',
			`History scan done: read ${scan.messages.toLocaleString()} messages and ${scan.reactions.toLocaleString()} reactions`
		);
	} catch (err) {
		log('warn', `History scan failed: ${errorText(err)}`);
	}
}

/** Starts reading a year of message history in the background. Returns why not when refused. */
export function scanHistory(ctx: OrbotContext): string | null {
	if (activity.scan) return 'A history scan is already running.';
	activity.scan = { channelsDone: 0, channelsTotal: 0, messages: 0, reactions: 0 };
	void runScan(ctx).finally(() => (activity.scan = null));
	return null;
}

function parseScan(value: string | undefined): { at: string; from: string } | null {
	try {
		const scan = value ? JSON.parse(value) : null;
		return typeof scan?.at === 'string' && typeof scan?.from === 'string' ? scan : null;
	} catch {
		return null;
	}
}

/**
 * Members with the role, quietest first, grouped by time since they were last active. Someone never seen counts
 * from when they joined, so a newcomer isn't inactive straight away.
 */
export async function activityReport(
	guild: Guild,
	roleId: string
): Promise<OrbotActivityReport | null> {
	const role = guild.roles.cache.get(roleId);
	if (!role) return null;
	const rows = await sql<
		{ userId: string; message: Date | null; voice: Date | null; reaction: Date | null }[]
	>`
		SELECT user_id AS "userId", last_message_at AS message, last_voice_at AS voice,
			last_reaction_at AS reaction
		FROM orbot_member_activity
	`;
	const settings = await sql<{ key: string; value: string }[]>`
		SELECT key, value FROM orbot_settings WHERE key IN ('activity_since', 'activity_scan')
	`;
	const seen = new Map<string, Seen>();
	for (const row of rows)
		seen.set(row.userId, {
			message: row.message?.getTime(),
			voice: row.voice?.getTime(),
			reaction: row.reaction?.getTime()
		});
	for (const [id, pending] of activity.pending) {
		const saved = seen.get(id) ?? {};
		for (const kind of ['message', 'voice', 'reaction'] as const)
			saved[kind] = Math.max(saved[kind] ?? 0, pending[kind] ?? 0) || undefined;
		seen.set(id, saved);
	}

	const now = Date.now();
	const lastActive = (id: string) => {
		const s = seen.get(id) ?? {};
		return Math.max(s.message ?? 0, s.voice ?? 0, s.reaction ?? 0) || null;
	};
	const lastSource = (id: string) => {
		const s = seen.get(id) ?? {};
		const kinds = (['message', 'reaction', 'voice'] as const).filter((kind) => s[kind]);
		return kinds.length ? kinds.reduce((a, b) => (s[b]! > s[a]! ? b : a)) : null;
	};
	const since = (id: string, joined: number | null) => lastActive(id) ?? joined ?? 0;
	const members = [...role.members.values()]
		.filter((member) => !member.user.bot)
		.sort((a, b) => since(a.id, a.joinedTimestamp) - since(b.id, b.joinedTimestamp))
		.map((member) => ({
			id: member.id,
			name: member.displayName,
			avatarUrl: member.displayAvatarURL({ size: 64 }),
			lastActive: iso(lastActive(member.id) ?? undefined),
			lastSource: lastSource(member.id),
			joinedAt: member.joinedAt?.toISOString() ?? null,
			group: activityGroup(now - since(member.id, member.joinedTimestamp))
		}));

	return {
		role: role.name,
		total: members.length,
		trackingSince: settings.find((row) => row.key === 'activity_since')?.value ?? null,
		scanned: parseScan(settings.find((row) => row.key === 'activity_scan')?.value),
		scanning: activity.scan ? { ...activity.scan } : null,
		members
	};
}

/** The most used reaction emoji, from the stored totals. */
export async function topReactions(limit: number): Promise<OrbotEmojiUsage[]> {
	const rows = await sql<{ emoji: string; name: string; uses: number; messages: number }[]>`
		SELECT emoji, max(emoji_name) AS name, sum(count)::int AS uses, count(*)::int AS messages
		FROM orbot_message_reactions
		GROUP BY emoji
		ORDER BY uses DESC
		LIMIT ${limit}
	`;
	return rows.map((row) => ({
		...row,
		imageUrl: /^\d{17,20}$/.test(row.emoji)
			? `https://cdn.discordapp.com/emojis/${row.emoji}.webp?size=48`
			: null
	}));
}
