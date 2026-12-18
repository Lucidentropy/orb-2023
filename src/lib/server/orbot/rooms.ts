import {
	ChannelType,
	OverwriteType,
	PermissionFlagsBits,
	RESTJSONErrorCodes,
	type Guild,
	type GuildMember,
	type OverwriteData,
	type VoiceChannel,
	type VoiceState
} from 'discord.js';
import { sql } from '$lib/server/db';
import type { OrbotContext } from '$lib/server/orbot/context';
import { holdsLease } from '$lib/server/orbot/lease';
import type { OrbotRooms } from '$lib/types/orbot';

const SNOWFLAKE = /^\d{17,20}$/;
// Joining the hub again this soon after a room was made waits, so hopping in and out can't spam Discord.
const COOLDOWN_MS = 10 * 1000;
const MAX_ROOMS = 50;
const MAX_WORDS = 500;
const DEFAULT_WORDS = ['Room'];

interface RoomsState {
	hubId: string | null;
	words: string[];
	/** Owner's user ID by room channel ID. */
	owners: Map<string, string>;
	/** Members whose room is being made, and rooms someone is being moved into. */
	busy: Set<string>;
	lastOpened: Map<string, number>;
}

const store = globalThis as typeof globalThis & { orbotRooms?: RoomsState };
const rooms = (store.orbotRooms ??= {
	hubId: null,
	words: DEFAULT_WORDS,
	owners: new Map(),
	busy: new Set(),
	lastOpened: new Map()
});

function errorText(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}

function hasCode(err: unknown, code: number): boolean {
	return (err as { code?: unknown })?.code === code;
}

function occupied(guild: Guild, channelId: string): boolean {
	return guild.voiceStates.cache.some((state) => state.channelId === channelId);
}

function hubChannel(guild: Guild): VoiceChannel | null {
	const hub = rooms.hubId ? guild.channels.cache.get(rooms.hubId) : null;
	return hub?.type === ChannelType.GuildVoice ? hub : null;
}

async function loadHub() {
	const [row] = await sql<{ value: string }[]>`
		SELECT value FROM orbot_settings WHERE key = 'rooms_hub'
	`;
	rooms.hubId = row && SNOWFLAKE.test(row.value) ? row.value : null;
	await loadWords();
}

async function loadWords() {
	const [row] = await sql<{ value: string }[]>`
		SELECT value FROM orbot_settings WHERE key = 'room_words'
	`;
	try {
		const words: unknown = row ? JSON.parse(row.value) : null;
		rooms.words =
			Array.isArray(words) && words.length && words.every((w) => typeof w === 'string')
				? words
				: DEFAULT_WORDS;
	} catch {
		rooms.words = DEFAULT_WORDS;
	}
}

async function saveWords(words: string[]) {
	await sql`
		INSERT INTO orbot_settings (key, value) VALUES ('room_words', ${JSON.stringify(words)})
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
	`;
	rooms.words = words;
}

/** The words custom rooms are named with, as in "Name's Tavern". */
export async function roomWords(): Promise<string[]> {
	await loadWords();
	return rooms.words;
}

/** Adds a room word. Returns why not when refused. */
export async function addRoomWord(word: string): Promise<string | null> {
	word = word.replace(/\s+/g, ' ').trim().slice(0, 40);
	if (!word) return 'Type a word first.';
	const words = await roomWords();
	if (words.some((w) => w.toLowerCase() === word.toLowerCase())) return `${word} is already there.`;
	if (words.length >= MAX_WORDS) return `There are already ${MAX_WORDS} words.`;
	await saveWords([...words, word]);
	return null;
}

/** Removes a room word. Returns why not when refused. */
export async function removeRoomWord(word: string): Promise<string | null> {
	const words = await roomWords();
	if (words.length <= 1) return 'Keep at least one word.';
	await saveWords(words.filter((w) => w !== word));
	return null;
}

function randomWord(): string {
	return rooms.words[Math.floor(Math.random() * rooms.words.length)] ?? 'Room';
}

/** Sets the channel that makes rooms, or turns rooms off with null. Returns why not when refused. */
export async function setRoomsHub(guild: Guild, id: string | null): Promise<string | null> {
	if (id === null) {
		await sql`DELETE FROM orbot_settings WHERE key = 'rooms_hub'`;
		rooms.hubId = null;
		return null;
	}
	const channel = guild.channels.cache.get(id);
	if (channel?.type !== ChannelType.GuildVoice || rooms.owners.has(id))
		return "That isn't a voice channel Orbot can use.";
	await sql`
		INSERT INTO orbot_settings (key, value) VALUES ('rooms_hub', ${id})
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
	`;
	rooms.hubId = id;
	return null;
}

async function remember(channelId: string, ownerId: string, ctx: OrbotContext) {
	try {
		await sql`INSERT INTO orbot_rooms (channel_id, owner_id) VALUES (${channelId}, ${ownerId}) ON CONFLICT DO NOTHING`;
	} catch (err) {
		ctx.log(
			'warn',
			`Couldn't save a custom room, so a restart may leave it behind: ${errorText(err)}`
		);
	}
}

async function forget(channelId: string, ctx: OrbotContext) {
	try {
		await sql`DELETE FROM orbot_rooms WHERE channel_id = ${channelId}`;
	} catch (err) {
		ctx.log('warn', `Couldn't forget a removed custom room: ${errorText(err)}`);
	}
}

/** Removes a room once nobody is left in it. */
async function closeIfEmpty(channelId: string, ctx: OrbotContext) {
	const owner = rooms.owners.get(channelId);
	if (!owner || rooms.busy.has(channelId) || occupied(ctx.guild, channelId)) return;
	rooms.owners.delete(channelId);
	const channel = ctx.guild.channels.cache.get(channelId);
	if (channel) {
		try {
			await channel.delete('Custom room is empty');
		} catch (err) {
			if (!hasCode(err, RESTJSONErrorCodes.UnknownChannel)) {
				// Kept, so the next reconnect tries again.
				rooms.owners.set(channelId, owner);
				ctx.log('warn', `Couldn't remove ${channel.name}: ${errorText(err)}`);
				return;
			}
		}
	}
	await forget(channelId, ctx);
}

/** The hub's category permissions, plus Manage Channel on the room for its owner. */
function roomOverwrites(hub: VoiceChannel, ownerId: string): OverwriteData[] {
	const overwrites = new Map<
		string,
		{ id: string; type: OverwriteType; allow: bigint; deny: bigint }
	>();
	for (const o of hub.parent?.permissionOverwrites.cache.values() ?? [])
		overwrites.set(o.id, {
			id: o.id,
			type: o.type,
			allow: o.allow.bitfield,
			deny: o.deny.bitfield
		});
	const own = overwrites.get(ownerId);
	overwrites.set(ownerId, {
		id: ownerId,
		type: OverwriteType.Member,
		allow: (own?.allow ?? 0n) | PermissionFlagsBits.ManageChannels,
		deny: (own?.deny ?? 0n) & ~PermissionFlagsBits.ManageChannels
	});
	return [...overwrites.values()];
}

async function createRoom(member: GuildMember, hub: VoiceChannel, ctx: OrbotContext) {
	const options = {
		name: `${member.displayName}'s ${randomWord()}`.slice(0, 100),
		type: ChannelType.GuildVoice as const,
		parent: hub.parentId,
		bitrate: hub.bitrate,
		reason: `Custom room for ${member.user.username}`
	};
	try {
		return await ctx.guild.channels.create({
			...options,
			permissionOverwrites: roomOverwrites(hub, member.id)
		});
	} catch (err) {
		if (!hasCode(err, RESTJSONErrorCodes.MissingPermissions)) throw err;
		// Discord only lets a bot set permissions it has itself. Without overwrites the room copies its category.
		ctx.log(
			'warn',
			"Couldn't copy the category's permissions to a custom room, so its owner can't edit it."
		);
		return ctx.guild.channels.create(options);
	}
}

async function moveInto(member: GuildMember, channel: VoiceChannel, ctx: OrbotContext) {
	try {
		await member.voice.setChannel(channel, 'Custom room');
	} catch (err) {
		if (hasCode(err, RESTJSONErrorCodes.TargetUserIsNotConnectedToVoice)) return;
		ctx.log('warn', `Couldn't move ${member.displayName} to ${channel.name}: ${errorText(err)}`);
	}
}

/** Makes a room for someone who joined the hub and moves them into it, or back to the room they already have. */
async function openRoom(member: GuildMember, ctx: OrbotContext) {
	const { guild, live, log } = ctx;
	if (rooms.busy.has(member.id)) return;
	rooms.busy.add(member.id);
	try {
		const ownedId = [...rooms.owners].find(([, owner]) => owner === member.id)?.[0];
		const owned = ownedId ? guild.channels.cache.get(ownedId) : null;
		if (owned?.type === ChannelType.GuildVoice) return await moveInto(member, owned, ctx);

		const wait = (rooms.lastOpened.get(member.id) ?? 0) + COOLDOWN_MS - Date.now();
		if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
		const hub = hubChannel(guild);
		if (!live() || !hub || member.voice.channelId !== hub.id) return;
		if (rooms.owners.size >= MAX_ROOMS)
			return log(
				'warn',
				`Already ${MAX_ROOMS} custom rooms open; not making one for ${member.displayName}.`
			);
		// Another copy of the site may still be connected for a few seconds after taking over.
		if (!(await holdsLease())) return;

		rooms.lastOpened.set(member.id, Date.now());
		const room = await createRoom(member, hub, ctx);
		rooms.owners.set(room.id, member.id);
		rooms.busy.add(room.id);
		try {
			await remember(room.id, member.id, ctx);
			if (live()) await moveInto(member, room, ctx);
		} finally {
			rooms.busy.delete(room.id);
		}
		log('info', `Opened ${room.name}`);
		if (live()) await closeIfEmpty(room.id, ctx);
	} catch (err) {
		log('warn', `Couldn't open a custom room for ${member.displayName}: ${errorText(err)}`);
	} finally {
		rooms.busy.delete(member.id);
	}
}

/** Handles someone joining, leaving or moving between voice channels. */
export async function roomsVoiceUpdate(before: VoiceState, after: VoiceState, ctx: OrbotContext) {
	if (before.channelId && rooms.owners.has(before.channelId))
		await closeIfEmpty(before.channelId, ctx);
	const member = after.member;
	if (after.channelId && after.channelId === rooms.hubId && member && !member.user.bot)
		await openRoom(member, ctx);
}

/** Forgets a room someone deleted by hand. */
export async function roomDeleted(channelId: string, ctx: OrbotContext) {
	if (rooms.hubId === channelId) ctx.log('warn', 'The custom rooms hub channel was deleted.');
	if (!rooms.owners.delete(channelId)) return;
	await forget(channelId, ctx);
}

/**
 * After connecting or reconnecting: removes rooms that emptied while Orbot was away, and makes rooms for anyone
 * already waiting in the hub.
 */
export async function syncRooms(ctx: OrbotContext) {
	try {
		await loadHub();
		const rows = await sql<{ channelId: string; ownerId: string }[]>`
			SELECT channel_id AS "channelId", owner_id AS "ownerId" FROM orbot_rooms
		`;
		if (!ctx.live()) return;
		rooms.owners.clear();
		for (const row of rows) {
			if (ctx.guild.channels.cache.has(row.channelId)) rooms.owners.set(row.channelId, row.ownerId);
			else await forget(row.channelId, ctx);
		}
		for (const id of [...rooms.owners.keys()]) await closeIfEmpty(id, ctx);
		const waiting = ctx.guild.voiceStates.cache.filter(
			(state) => state.channelId === rooms.hubId && state.member && !state.member.user.bot
		);
		for (const state of waiting.values()) if (ctx.live()) await openRoom(state.member!, ctx);
	} catch (err) {
		ctx.log('warn', `Couldn't check custom rooms: ${errorText(err)}`);
	}
}

/** The hub, the channels that could be it, and the open rooms, from Orbot's cache. */
export function roomsSummary(guild: Guild): OrbotRooms {
	const me = guild.members.me;
	const hub = hubChannel(guild);
	const where = hub ? me?.permissionsIn(hub) : me?.permissions;
	return {
		hubId: rooms.hubId,
		channels: [...guild.channels.cache.values()]
			.filter(
				(c): c is VoiceChannel => c.type === ChannelType.GuildVoice && !rooms.owners.has(c.id)
			)
			.sort((a, b) => a.position - b.position)
			.map((c) => ({ id: c.id, name: c.name })),
		canManage: !!where?.has(PermissionFlagsBits.ManageChannels),
		canMove: !!where?.has(PermissionFlagsBits.MoveMembers),
		active: [...rooms.owners]
			.map(([id, owner]) => ({ channel: guild.channels.cache.get(id), owner }))
			.filter((room) => !!room.channel)
			.map(({ channel, owner }) => ({
				id: channel!.id,
				name: channel!.name,
				owner: guild.members.cache.get(owner)?.displayName ?? 'Unknown member',
				members: guild.voiceStates.cache.filter((s) => s.channelId === channel!.id).size,
				createdAt: channel!.createdAt?.toISOString() ?? new Date().toISOString()
			}))
	};
}
