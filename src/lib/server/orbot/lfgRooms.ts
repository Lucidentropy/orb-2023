import {
	ChannelType,
	RESTJSONErrorCodes,
	type CategoryChannel,
	type Guild,
	type VoiceChannel
} from 'discord.js';
import { sql } from '$lib/server/db';
import type { OrbotContext } from '$lib/server/orbot/context';

export interface LfgRoom {
	channelId: string;
	/** Null once its group is closed. */
	groupId: string | null;
	createdAt: Date;
}

// Channels of every LFG room, so voice events elsewhere don't need the database.
const store = globalThis as typeof globalThis & { orbotLfgRooms?: Set<string> };
const known = (store.orbotLfgRooms ??= new Set());

function errorText(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}

function hasCode(err: unknown, code: number): boolean {
	return (err as { code?: unknown })?.code === code;
}

export function isLfgRoom(channelId: string | null): boolean {
	return !!channelId && known.has(channelId);
}

export function occupied(guild: Guild, channelId: string): boolean {
	return guild.voiceStates.cache.some((state) => state.channelId === channelId);
}

export async function listRooms(guildId: string): Promise<LfgRoom[]> {
	const rooms = await sql<LfgRoom[]>`
		SELECT channel_id AS "channelId", group_id::text AS "groupId", created_at AS "createdAt"
		FROM orbot_lfg_rooms WHERE guild_id = ${guildId}
	`;
	known.clear();
	for (const room of rooms) known.add(room.channelId);
	return rooms;
}

export async function findRoom(channelId: string): Promise<LfgRoom | null> {
	const [room] = await sql<LfgRoom[]>`
		SELECT channel_id AS "channelId", group_id::text AS "groupId", created_at AS "createdAt"
		FROM orbot_lfg_rooms WHERE channel_id = ${channelId}
	`;
	return room ?? null;
}

/** Makes a group's voice channel. Returns null when the group closed in the meantime. */
export async function createRoom(
	groupId: string,
	name: string,
	category: CategoryChannel | null,
	ctx: OrbotContext
): Promise<VoiceChannel | null> {
	const { guild } = ctx;
	// With no permissions of its own, the channel copies its category's.
	const channel = await guild.channels.create({
		name: name.slice(0, 100),
		type: ChannelType.GuildVoice,
		parent: category?.id,
		reason: 'LFG group started'
	});
	try {
		const saved = await sql`
			INSERT INTO orbot_lfg_rooms (channel_id, guild_id, group_id)
			SELECT ${channel.id}, ${guild.id}, id FROM orbot_lfg_groups WHERE id = ${groupId}::bigint
			RETURNING 1
		`;
		if (saved.length) {
			known.add(channel.id);
			return channel;
		}
	} catch (err) {
		await channel.delete('LFG group could not be saved').catch(() => {});
		throw err;
	}
	await channel.delete('LFG group closed');
	return null;
}

export async function forgetRoom(channelId: string) {
	known.delete(channelId);
	await sql`DELETE FROM orbot_lfg_rooms WHERE channel_id = ${channelId}`;
}

/** Deletes a room's channel. One that can't be deleted is kept, so the next reconnect tries again. */
export async function removeRoom(channelId: string, ctx: OrbotContext) {
	const channel = ctx.guild.channels.cache.get(channelId);
	try {
		await channel?.delete('LFG room is empty');
	} catch (err) {
		if (!hasCode(err, RESTJSONErrorCodes.UnknownChannel))
			return ctx.log('warn', `Couldn't remove an LFG voice channel: ${errorText(err)}`);
	}
	await forgetRoom(channelId);
}

/** Removes every empty room whose group is closed. */
export async function sweepRooms(ctx: OrbotContext) {
	for (const room of await listRooms(ctx.guild.id))
		if (!room.groupId && !occupied(ctx.guild, room.channelId))
			await removeRoom(room.channelId, ctx);
}

/** Moves someone into a room if they're in voice and not in another LFG group's room. Returns whether they're in it. */
export async function moveToRoom(
	userId: string,
	channelId: string,
	ctx: OrbotContext
): Promise<boolean> {
	const state = ctx.guild.voiceStates.cache.get(userId);
	if (state?.channelId === channelId) return true;
	if (!state?.channelId || isLfgRoom(state.channelId)) return false;
	try {
		await state.setChannel(channelId, 'LFG group started');
		return true;
	} catch (err) {
		if (!hasCode(err, RESTJSONErrorCodes.TargetUserIsNotConnectedToVoice))
			ctx.log('warn', `Couldn't move someone to their LFG voice channel: ${errorText(err)}`);
		return false;
	}
}
