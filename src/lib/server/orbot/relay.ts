import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
	ApplicationFlags,
	ChannelType,
	PermissionFlagsBits,
	RESTJSONErrorCodes,
	Routes,
	type APIMessage,
	type APIThreadChannel,
	type AnyThreadChannel,
	type Client,
	type Guild,
	type Message,
	type TextChannel
} from 'discord.js';
import { MESSAGE_LIMIT } from '$lib/data/admin/orbotRelay';
import { VERSION } from '$lib/data/orbitalVelocity/version';
import { sql } from '$lib/server/db';
import type { OrbotContext } from '$lib/server/orbot/context';
import { holdsLease } from '$lib/server/orbot/lease';
import { splitMessage } from '$lib/server/orbot/splitMessage';
import type {
	RelayHistory,
	RelayMessage,
	RelayPosted,
	RelayRefusal,
	RelaySummary
} from '$lib/types/orbotRelay';

const KEY = /^orbot_[\w-]{43}$/;
const PAGE = 100;
const QUOTE_LENGTH = 120;
const MAX_PARTS = 10;
/** The most files Discord takes on one message. */
const MAX_PICTURES = 10;
const PICTURES = 'static/images/orbital-velocity/pictures';
const PICTURE = /^(ships|weapons|helmets|objects)\/[\w-]+$/;
const NEEDS = [
	['View Channel', PermissionFlagsBits.ViewChannel],
	['Read Message History', PermissionFlagsBits.ReadMessageHistory],
	['Send Messages', PermissionFlagsBits.SendMessages],
	['Attach Files', PermissionFlagsBits.AttachFiles]
] as const;
const CONTENT_FLAGS =
	ApplicationFlags.GatewayMessageContent | ApplicationFlags.GatewayMessageContentLimited;

interface Settings {
	channelId: string | null;
	keyHash: string | null;
	keyMadeAt: string | null;
}

type Target = TextChannel | AnyThreadChannel;

export interface HistoryQuery {
	/** The oldest time to go back to, in ms. */
	since: number;
	limit: number;
	/** Only messages older than this one. */
	before: string | null;
	thread: string | null;
}

/** The game's version on this copy of the site, without the word at the end. */
export const liveVersion = VERSION.split(' ')[0];

async function setting<T>(key: string): Promise<Partial<T>> {
	const [row] = await sql<{ value: string }[]>`
		SELECT value FROM orbot_settings WHERE key = ${key}
	`;
	return row ? JSON.parse(row.value) : {};
}

async function save(key: string, value: unknown) {
	await sql`
		INSERT INTO orbot_settings (key, value) VALUES (${key}, ${JSON.stringify(value)})
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
	`;
}

async function settings(): Promise<Settings> {
	const saved = await setting<Settings>('relay');
	return {
		channelId: saved.channelId ?? null,
		keyHash: saved.keyHash ?? null,
		keyMadeAt: saved.keyMadeAt ?? null
	};
}

function hash(key: string): string {
	return createHash('sha256').update(key).digest('hex');
}

function errorText(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}

function relayChannel(guild: Guild, id: string | null): TextChannel | null {
	const channel = id ? guild.channels.cache.get(id) : null;
	return channel?.type === ChannelType.GuildText ? channel : null;
}

function missingIn(guild: Guild, channel: TextChannel): string[] {
	const me = guild.members.me;
	const has = me && channel.permissionsFor(me);
	return NEEDS.filter(([, flag]) => !has?.has(flag)).map(([name]) => name);
}

/** Discord blanks the text and pictures of other people's messages without the Message Content intent. */
async function canReadText(client: Client): Promise<boolean> {
	const allowed = () => !!((client.application?.flags?.bitfield ?? 0) & CONTENT_FLAGS);
	if (!allowed()) await client.application?.fetch().catch(() => {});
	return allowed();
}

/** Sets the channel Claude can use, or turns the relay off with null. Returns why not when refused. */
export async function setRelayChannel(id: string | null, guild: Guild): Promise<string | null> {
	if (id) {
		const channel = relayChannel(guild, id);
		if (!channel) return "That isn't a text channel Orbot can use.";
		const lacks = missingIn(guild, channel);
		if (lacks.length) return `Orbot needs ${lacks.join(', ')} in #${channel.name}.`;
	}
	await save('relay', { ...(await settings()), channelId: id });
	return null;
}

/** Makes a new key, which replaces the old one. Only its hash is kept, so this is the one time it can be shown. */
export async function newRelayKey(): Promise<string> {
	const key = `orbot_${randomBytes(32).toString('base64url')}`;
	const keyMadeAt = new Date().toISOString();
	await save('relay', { ...(await settings()), keyHash: hash(key), keyMadeAt });
	return key;
}

export async function removeRelayKey() {
	await save('relay', { ...(await settings()), keyHash: null, keyMadeAt: null });
}

/** Whether a request's Authorization header carries the current key. */
export async function relayKeyValid(authorization: string | null): Promise<boolean> {
	const key = authorization?.match(/^Bearer (\S+)$/)?.[1] ?? '';
	if (!KEY.test(key)) return false;
	const { keyHash } = await settings();
	return !!keyHash && timingSafeEqual(Buffer.from(hash(key)), Buffer.from(keyHash));
}

export async function relaySummary(guild: Guild | null): Promise<RelaySummary> {
	const [{ channelId, keyMadeAt }, notes] = await Promise.all([
		settings(),
		setting<{ version: string; at: string }>('relay_notes')
	]);
	const channel = guild && relayChannel(guild, channelId);
	return {
		channelId,
		channels: guild
			? [...guild.channels.cache.values()]
					.filter((c): c is TextChannel => c.type === ChannelType.GuildText)
					.sort((a, b) => a.position - b.position)
					.map((c) => ({ id: c.id, name: c.name }))
			: null,
		keyMadeAt,
		canReadText: guild ? await canReadText(guild.client) : null,
		missing: guild && channel ? missingIn(guild, channel) : [],
		notes: notes.version && notes.at ? { version: notes.version, at: notes.at } : null
	};
}

/** The relay's channel, or a thread in it. Nothing else on the server can be reached. */
async function target(ctx: OrbotContext, thread: string | null): Promise<Target | RelayRefusal> {
	const { channelId } = await settings();
	if (!channelId)
		return { refused: 'The relay is off. Pick a channel on the Claude tab.', status: 409 };
	const channel = relayChannel(ctx.guild, channelId);
	if (!channel) return { refused: "The relay's channel is gone.", status: 409 };
	if (!thread) return channel;
	const found = await ctx.guild.channels.fetch(thread).catch(() => null);
	return found?.isThread() && found.parentId === channel.id
		? found
		: { refused: `No such thread in #${channel.name}.`, status: 404 };
}

function memberName(
	guild: Guild,
	user: { id: string; username: string; global_name?: string | null }
) {
	return guild.members.cache.get(user.id)?.displayName ?? user.global_name ?? user.username;
}

/** Turns Discord's codes for people, channels, roles and custom emoji into their names. */
function readable(text: string, message: Pick<APIMessage, 'mentions'>, guild: Guild): string {
	const people = new Map(message.mentions?.map((user) => [user.id, memberName(guild, user)]));
	return text
		.replace(
			/<@!?(\d+)>/g,
			(_, id) => `@${people.get(id) ?? guild.members.cache.get(id)?.displayName ?? 'someone'}`
		)
		.replace(/<@&(\d+)>/g, (_, id) => `@${guild.roles.cache.get(id)?.name ?? 'role'}`)
		.replace(/<#(\d+)>/g, (_, id) => `#${guild.channels.cache.get(id)?.name ?? 'channel'}`)
		.replace(/<a?:(\w+):\d+>/g, ':$1:');
}

export function toRelayMessage(raw: APIMessage, guild: Guild): RelayMessage {
	// A forwarded message has no text of its own; what was forwarded is in its snapshots.
	const forwarded = (raw.message_snapshots ?? []).map((snapshot) => snapshot.message);
	const parts = [raw, ...forwarded];
	const answered = raw.referenced_message;
	const thread = raw.thread as APIThreadChannel | undefined;
	return {
		id: raw.id,
		at: raw.timestamp,
		edited: !!raw.edited_timestamp,
		author: {
			id: raw.author.id,
			name: memberName(guild, raw.author),
			bot: !!raw.author.bot
		},
		text: parts
			.map((part) => readable(part.content, part, guild))
			.filter(Boolean)
			.join('\n'),
		replyTo: answered
			? {
					id: answered.id,
					author: memberName(guild, answered.author),
					text: readable(answered.content, answered, guild).slice(0, QUOTE_LENGTH)
				}
			: null,
		attachments: parts
			.flatMap((part) => part.attachments)
			.map((a) => ({ name: a.filename, type: a.content_type ?? null, size: a.size, url: a.url })),
		embeds: parts
			.flatMap((part) => part.embeds)
			.map((e) => ({ title: e.title ?? null, text: e.description ?? null, url: e.url ?? null })),
		reactions: (raw.reactions ?? []).map((r) => ({ emoji: r.emoji.name ?? '?', count: r.count })),
		thread: thread
			? { id: thread.id, name: thread.name ?? '', messages: thread.message_count ?? 0 }
			: null,
		link: `https://discord.com/channels/${guild.id}/${raw.channel_id}/${raw.id}`
	};
}

/** Reads the relay's channel back to a time, newest messages first if there are more than the limit. */
export async function relayHistory(
	ctx: OrbotContext,
	{ since, limit, before, thread }: HistoryQuery
): Promise<RelayHistory | RelayRefusal> {
	const channel = await target(ctx, thread);
	if ('refused' in channel) return channel;
	const found: APIMessage[] = [];
	let cursor = before;
	let more = false;
	try {
		while (true) {
			const query = new URLSearchParams({ limit: String(PAGE) });
			if (cursor) query.set('before', cursor);
			const page = (await ctx.guild.client.rest.get(Routes.channelMessages(channel.id), {
				query
			})) as APIMessage[];
			const recent = page.filter((message) => Date.parse(message.timestamp) >= since);
			found.push(...recent);
			more = found.length > limit;
			if (more || recent.length < PAGE) break;
			cursor = page.at(-1)!.id;
		}
	} catch (err) {
		ctx.log('warn', `Couldn't read #${channel.name} for Claude: ${errorText(err)}`);
		return { refused: `Discord wouldn't give the messages: ${errorText(err)}`, status: 502 };
	}
	const messages = found
		.slice(0, limit)
		.reverse()
		.map((message) => toRelayMessage(message, ctx.guild));
	ctx.log('info', `Claude read ${messages.length} messages in #${channel.name}`);
	return {
		channel: channel.name,
		messages,
		more,
		canReadText: await canReadText(ctx.guild.client)
	};
}

/** Sends messages one after another. If one fails, the refusal's `rest` has those that didn't go out. */
async function sendParts(
	ctx: OrbotContext,
	parts: string[],
	{
		replyTo,
		thread,
		files = []
	}: { replyTo: string | null; thread: string | null; files?: string[] },
	poster: string
): Promise<RelayPosted | (RelayRefusal & { rest: string[] })> {
	const channel = await target(ctx, thread);
	if ('refused' in channel) return { ...channel, rest: parts };
	let first: { id: string; link: string } | null = null;
	for (const [i, content] of parts.entries()) {
		const rest = parts.slice(i);
		// Another copy of the site may still be connected for a few seconds after taking over.
		if (!(await holdsLease()) || !ctx.live())
			return {
				refused: 'Orbot is moving to another copy of the site. Try again.',
				status: 503,
				rest
			};
		try {
			const sent = await channel.send({
				content,
				allowedMentions: { parse: [], repliedUser: false },
				...(files.length && i === 0 ? { files } : {}),
				...(replyTo && i === 0
					? { reply: { messageReference: replyTo, failIfNotExists: true } }
					: {})
			});
			first ??= { id: sent.id, link: sent.url };
		} catch (err) {
			if (
				replyTo &&
				i === 0 &&
				(err as { code?: unknown }).code === RESTJSONErrorCodes.InvalidFormBodyOrContentType
			)
				return { refused: "The message to reply to isn't there.", status: 404, rest };
			ctx.log('warn', `Couldn't post in #${channel.name}: ${errorText(err)}`);
			return {
				refused: `Discord wouldn't take the message: ${errorText(err)}`,
				status: 502,
				rest
			};
		}
	}
	if (!first) return { refused: 'The message is empty.', status: 400, rest: [] };
	ctx.log('info', `${poster} posted in #${channel.name}`);
	return { ...first, parts: parts.length };
}

/** Splits text into messages, unless it would take too many. */
export function toParts(text: string): string[] | RelayRefusal {
	const parts = splitMessage(text.replace(/\r\n?/g, '\n'), MESSAGE_LIMIT);
	if (!parts.length) return { refused: 'The message is empty.', status: 400 };
	return parts.length > MAX_PARTS
		? {
				refused: `That would take ${parts.length} messages; ${MAX_PARTS} is the most.`,
				status: 400
			}
		: parts;
}

/** Posts in the relay's channel as Orbot, over several messages when it's long. Mentions never ping anyone. */
export async function relayPost(
	ctx: OrbotContext,
	{ text, replyTo, thread }: { text: string; replyTo: string | null; thread: string | null },
	poster = 'Claude'
): Promise<RelayPosted | RelayRefusal> {
	const parts = toParts(text);
	if ('refused' in parts) return parts;
	const posted = await sendParts(ctx, parts, { replyTo, thread }, poster);
	if (!('refused' in posted)) return posted;
	const { refused, status, rest } = posted;
	const done = parts.length - rest.length;
	return {
		refused: done
			? `Only ${done} of ${parts.length} messages were posted. ${refused}\nStill to post:\n\n${rest.join('\n')}`
			: refused,
		status
	};
}

/** One of Orbot's own posts. Those with buttons, such as the LFG board, belong to its other features. */
async function ownPost(
	ctx: OrbotContext,
	id: string,
	thread: string | null
): Promise<Message | RelayRefusal> {
	const channel = await target(ctx, thread);
	if ('refused' in channel) return channel;
	if (!(await holdsLease()) || !ctx.live())
		return { refused: 'Orbot is moving to another copy of the site. Try again.', status: 503 };
	try {
		const message: Message = await channel.messages.fetch(id);
		return message.author.id === ctx.guild.client.user.id && !message.components.length
			? message
			: { refused: "That isn't one of Orbot's posts for Claude.", status: 403 };
	} catch (err) {
		return (err as { code?: unknown }).code === RESTJSONErrorCodes.UnknownMessage
			? { refused: `No such message in #${channel.name}.`, status: 404 }
			: { refused: `Discord wouldn't give the message: ${errorText(err)}`, status: 502 };
	}
}

/** Replaces the text of one of Orbot's posts, or deletes it when `text` is null. An edit keeps its pictures. */
export async function relayChange(
	ctx: OrbotContext,
	{ id, thread, text }: { id: string; thread: string | null; text: string | null }
): Promise<{ id: string; link: string } | RelayRefusal> {
	const content = text?.replace(/\r\n?/g, '\n').trim();
	if (content === '') return { refused: 'The message is empty.', status: 400 };
	if (content && content.length > MESSAGE_LIMIT)
		return {
			refused: `One message holds ${MESSAGE_LIMIT} characters, and this is ${content.length}.`,
			status: 400
		};
	const message = await ownPost(ctx, id, thread);
	if ('refused' in message) return message;
	try {
		if (content) await message.edit({ content, allowedMentions: { parse: [] } });
		else await message.delete();
	} catch (err) {
		return { refused: `Discord wouldn't change the message: ${errorText(err)}`, status: 502 };
	}
	ctx.log('info', `Claude ${content ? 'edited' : 'deleted'} a post of its own`);
	return { id, link: message.url };
}

/** Finds the game's ready-made pictures by names such as `ships/scout`. */
function pictureFiles(names: string[]): string[] | RelayRefusal {
	if (names.length > MAX_PICTURES)
		return { refused: `${MAX_PICTURES} pictures is the most.`, status: 400 };
	const files = names.map((name) => `${PICTURES}/${name}.webp`);
	const missing = names.filter((name, i) => !PICTURE.test(name) || !existsSync(files[i]));
	return missing.length
		? { refused: `No such picture: ${missing.join(', ')}.`, status: 400 }
		: files;
}

/**
 * Posts a version's change notes, once, and only when this copy of the site runs that version.
 * Pictures go on the first message.
 */
export async function relayNotes(
	ctx: OrbotContext,
	version: string,
	text: string,
	pictures: string[] = []
): Promise<RelayPosted | RelayRefusal> {
	if (version !== liveVersion)
		return { refused: `The site is running v${liveVersion}, not v${version}.`, status: 409 };
	if (!text.trim()) return { refused: 'The notes are empty.', status: 400 };
	const last = await setting<{ version: string; rest: string[] }>('relay_notes');
	const unsent = last.version === version ? (last.rest ?? []) : null;
	if (unsent && !unsent.length)
		return { refused: `The notes for v${version} are already posted.`, status: 409 };
	const parts = unsent ?? toParts(`**Orbital Velocity v${version}**\n${text.trim()}`);
	if ('refused' in parts) return parts;
	const files = unsent ? [] : pictureFiles(pictures);
	if ('refused' in files) return files;
	const posted = await sendParts(ctx, parts, { replyTo: null, thread: null, files }, 'Claude');
	const at = new Date().toISOString();
	if (!('refused' in posted)) {
		await save('relay_notes', { version, at });
		return posted;
	}
	const { refused, status, rest } = posted;
	const partly = !!unsent || rest.length < parts.length;
	if (partly) await save('relay_notes', { version, at, rest });
	return {
		refused: partly
			? `Part of the notes is posted, with ${rest.length} more to go. ${refused}\nPost the notes again to send only the rest.`
			: refused,
		status
	};
}
