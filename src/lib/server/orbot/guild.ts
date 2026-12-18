import {
	ActivityType,
	ChannelType,
	PermissionFlagsBits,
	type GuildMember,
	type Role
} from 'discord.js';
import { createHmac, randomBytes } from 'node:crypto';
import { sql } from '$lib/server/db';
import {
	orbotGuild,
	orbotMembersComplete,
	orbotNameStyle,
	orbotPrivileged,
	orbotVoiceHangout,
	orbotVoiceSince
} from '$lib/server/orbot/client';
import { reactivateSummary } from '$lib/server/orbot/reactivate';
import { roomsSummary } from '$lib/server/orbot/rooms';
import type { DiscordData } from '$lib/types/discord';
import type { OrbotGuild, OrbotMember } from '$lib/types/orbot';

const TEXT_CHANNELS = new Set([
	ChannelType.GuildText,
	ChannelType.GuildAnnouncement,
	ChannelType.GuildForum
]);

// Signs member IDs for the public widget, so each member keeps the same key between polls without their Discord ID
// being shown. A new key each time the site starts.
const WIDGET_KEY = randomBytes(32);

function widgetId(userId: string): string {
	return createHmac('sha256', WIDGET_KEY).update(userId).digest('base64url').slice(0, 16);
}

function roleColor(role: Role): string | null {
	return role.color ? role.hexColor : null;
}

/** A summary of the Orb server from Orbot's cache. Makes no calls to Discord. */
export function orbotGuildSummary(): OrbotGuild | null {
	const guild = orbotGuild();
	if (!guild) return null;
	const me = guild.members.me;
	const top = me?.roles.highest.position ?? 0;
	const members = [...guild.members.cache.values()];
	const bots = members.filter((m) => m.user.bot).length;
	const presences = orbotPrivileged();
	const channels = [...guild.channels.cache.values()];

	const voice = channels
		.filter((c) => c.isVoiceBased())
		.sort((a, b) => a.position - b.position)
		.map((channel) => ({
			id: channel.id,
			name: channel.name,
			members: [...guild.voiceStates.cache.values()]
				.filter((state) => state.channelId === channel.id)
				.map((state) => ({
					id: state.id,
					name: state.member?.displayName ?? 'Unknown member',
					avatarUrl: state.member?.displayAvatarURL({ size: 64 }) ?? '',
					muted: !!state.mute,
					deafened: !!state.deaf,
					streaming: !!state.streaming
				}))
		}))
		.filter((channel) => channel.members.length);

	return {
		id: guild.id,
		name: guild.name,
		iconUrl: guild.iconURL({ size: 128 }),
		createdAt: guild.createdAt.toISOString(),
		memberCount: guild.memberCount,
		humans: guild.memberCount - bots,
		bots,
		online: presences
			? members.filter((m) => m.presence && m.presence.status !== 'offline').length
			: null,
		inVoice: voice.reduce((n, channel) => n + channel.members.length, 0),
		boostTier: guild.premiumTier,
		boosts: guild.premiumSubscriptionCount ?? 0,
		channels: {
			text: channels.filter((c) => TEXT_CHANNELS.has(c.type)).length,
			voice: channels.filter((c) => c.isVoiceBased()).length,
			categories: channels.filter((c) => c.type === ChannelType.GuildCategory).length
		},
		permissions: {
			administrator: !!me?.permissions.has(PermissionFlagsBits.Administrator),
			manageRoles: !!me?.permissions.has(PermissionFlagsBits.ManageRoles),
			manageChannels: !!me?.permissions.has(PermissionFlagsBits.ManageChannels),
			moveMembers: !!me?.permissions.has(PermissionFlagsBits.MoveMembers),
			viewChannels: !!me?.permissions.has(PermissionFlagsBits.ViewChannel),
			sendMessages: !!me?.permissions.has(PermissionFlagsBits.SendMessages),
			highestRolePosition: top
		},
		roles: [...guild.roles.cache.values()]
			.filter((role) => role.id !== guild.id)
			.sort((a, b) => b.position - a.position)
			.map((role) => ({
				id: role.id,
				name: role.name,
				color: roleColor(role),
				position: role.position,
				members: role.members.size,
				managed: role.managed,
				assignable: !role.managed && role.position < top
			})),
		voice,
		rooms: roomsSummary(guild),
		reactivate: reactivateSummary(guild),
		membersComplete: orbotMembersComplete()
	};
}

function activityName(member: GuildMember): string | null {
	const activity = member.presence?.activities.find((a) => a.type !== ActivityType.Custom);
	return activity?.name ?? null;
}

function toMember(member: GuildMember, presences: boolean): Omit<OrbotMember, 'siteUser'> {
	const status = member.presence?.status;
	return {
		id: member.id,
		username: member.user.username,
		displayName: member.displayName,
		avatarUrl: member.displayAvatarURL({ size: 64 }),
		bot: member.user.bot,
		joinedAt: member.joinedAt?.toISOString() ?? null,
		status: presences ? (status === 'invisible' || !status ? 'offline' : status) : null,
		activity: presences ? activityName(member) : null,
		roles: member.roles.cache
			.filter((role) => role.id !== member.guild.id)
			.sort((a, b) => b.position - a.position)
			.map((role) => ({ id: role.id, name: role.name, color: roleColor(role) }))
	};
}

/** One page of cached members, newest to join first, with the site account each has linked. */
export async function orbotMembers(options: {
	search: string;
	page: number;
	pageSize: number;
}): Promise<{ members: OrbotMember[]; total: number }> {
	const guild = orbotGuild();
	if (!guild) return { members: [], total: 0 };
	const search = options.search.toLowerCase();
	const matches = [...guild.members.cache.values()]
		.filter(
			(m) =>
				!search ||
				m.user.username.toLowerCase().includes(search) ||
				m.displayName.toLowerCase().includes(search)
		)
		.sort((a, b) => (b.joinedTimestamp ?? 0) - (a.joinedTimestamp ?? 0));
	const pageMembers = matches.slice(
		(options.page - 1) * options.pageSize,
		options.page * options.pageSize
	);

	const linked = new Map<string, { id: string; displayName: string }>();
	if (pageMembers.length) {
		const rows = await sql<{ discordId: string; id: string; displayName: string }[]>`
			SELECT o.provider_user_id AS "discordId", u.id::text, u.display_name AS "displayName"
			FROM oauth_accounts o JOIN users u ON u.id = o.user_id
			WHERE o.provider = 'discord' AND o.provider_user_id = ANY(${pageMembers.map((m) => m.id)}::text[])
		`;
		for (const row of rows) linked.set(row.discordId, { id: row.id, displayName: row.displayName });
	}

	const presences = orbotPrivileged();
	return {
		members: pageMembers.map((m) => ({
			...toMember(m, presences),
			siteUser: linked.get(m.id) ?? null
		})),
		total: matches.length
	};
}

const PUBLIC_VOICE = PermissionFlagsBits.ViewChannel | PermissionFlagsBits.Connect;

/**
 * The public Discord widget's data, built from Orbot's cache with the same limits as Discord's own
 * widget: only voice channels everyone can join, only members who show as online, and no user IDs.
 */
export function orbotWidget(): DiscordData | null {
	const guild = orbotGuild();
	if (!guild || !orbotPrivileged() || !orbotMembersComplete()) return null;
	const everyone = guild.roles.everyone;

	const channels = [...guild.channels.cache.values()]
		.filter((c) => c.isVoiceBased())
		.filter((c) => c.id !== guild.afkChannelId && c.permissionsFor(everyone).has(PUBLIC_VOICE))
		.sort((a, b) => a.position - b.position);
	const channelIds = new Set(channels.map((c) => c.id));

	const online = [...guild.members.cache.values()]
		.filter(
			(m) => m.presence && m.presence.status !== 'offline' && m.presence.status !== 'invisible'
		)
		.sort((a, b) => a.displayName.localeCompare(b.displayName));

	return {
		id: guild.id,
		name: guild.name,
		instant_invite: null,
		presence_count: online.length,
		member_count: guild.memberCount,
		live: true,
		channels: channels.map((c, position) => {
			const since = orbotVoiceSince(c.id);
			return {
				id: c.id,
				name: c.name,
				position,
				active_since: since ? new Date(since).toISOString() : null,
				hangout_url: orbotVoiceHangout(c.id)
			};
		}),
		members: online.map((m) => {
			const voice = m.voice.channelId && channelIds.has(m.voice.channelId) ? m.voice : null;
			const playing = m.presence?.activities.filter((a) => a.type === ActivityType.Playing) ?? [];
			// A game can show up twice (detected and rich presence); only one may carry a start time.
			const game = playing.find((a) => a.timestamps?.start) ?? playing[0];
			return {
				id: widgetId(m.id),
				username: m.displayName,
				avatar_url: m.displayAvatarURL({ size: 64 }),
				status: m.presence?.status ?? 'online',
				channel_id: voice?.channelId ?? null,
				self_mute: !!voice?.mute,
				self_deaf: !!voice?.deaf,
				self_video: !!voice?.selfVideo,
				streaming: !!voice?.streaming,
				game: game
					? { name: game.name, started_at: game.timestamps?.start?.toISOString() ?? null }
					: null,
				name_style: orbotNameStyle(m.id)
			};
		})
	};
}
