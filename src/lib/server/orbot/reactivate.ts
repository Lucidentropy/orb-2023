import {
	PermissionFlagsBits,
	RESTJSONErrorCodes,
	Routes,
	type Guild,
	type GuildMember,
	type Role
} from 'discord.js';
import { sql } from '$lib/server/db';
import type { OrbotContext } from '$lib/server/orbot/context';
import type { OrbotReactivate } from '$lib/types/orbot';

const SNOWFLAKE = /^\d{17,20}$/;
const THUMBS_UP = '👍';
const MESSAGE_LINK =
	/^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/channels\/(\d{17,20})\/(\d{17,20})\/(\d{17,20})\/?$/;
// A role that anyone can give themselves by reacting mustn't carry any of these.
const MODERATOR_PERMISSIONS =
	PermissionFlagsBits.Administrator |
	PermissionFlagsBits.ManageGuild |
	PermissionFlagsBits.ManageRoles |
	PermissionFlagsBits.ManageChannels |
	PermissionFlagsBits.ManageMessages |
	PermissionFlagsBits.ManageThreads |
	PermissionFlagsBits.ManageNicknames |
	PermissionFlagsBits.ManageWebhooks |
	PermissionFlagsBits.ManageGuildExpressions |
	PermissionFlagsBits.ManageEvents |
	PermissionFlagsBits.KickMembers |
	PermissionFlagsBits.BanMembers |
	PermissionFlagsBits.ModerateMembers |
	PermissionFlagsBits.MuteMembers |
	PermissionFlagsBits.DeafenMembers |
	PermissionFlagsBits.MoveMembers |
	PermissionFlagsBits.MentionEveryone |
	PermissionFlagsBits.ViewAuditLog;

interface Setup {
	channelId: string;
	messageId: string;
	roleId: string;
}

const store = globalThis as typeof globalThis & { orbotReactivate?: { setup: Setup | null } };
const reactivate = (store.orbotReactivate ??= { setup: null });

function errorText(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}

/** Why Discord refused to give a member the role, and whether trying again later could work. */
function refusalReason(member: GuildMember, role: Role): { text: string; retry: boolean } {
	const me = member.guild.members.me;
	if (!me?.permissions.has(PermissionFlagsBits.ManageRoles))
		return { text: 'Orbot needs Manage Roles.', retry: true };
	if (role.position >= me.roles.highest.position)
		return { text: `${role.name} is above Orbot's own role.`, retry: true };
	if (member.roles.highest.position >= me.roles.highest.position)
		return {
			text: `Their highest role (${member.roles.highest.name}) is above Orbot's, so Orbot can't change their roles.`,
			retry: false
		};
	return { text: 'Discord refused without saying why.', retry: true };
}

function isThumbsUp(emoji: { id?: string | null; name?: string | null } | undefined): boolean {
	return !!emoji && !emoji.id && !!emoji.name?.startsWith(THUMBS_UP);
}

async function loadSetup() {
	const [row] = await sql<{ value: string }[]>`
		SELECT value FROM orbot_settings WHERE key = 'reactivate'
	`;
	let setup: Partial<Setup> = {};
	try {
		setup = row ? JSON.parse(row.value) : {};
	} catch {
		setup = {};
	}
	reactivate.setup = [setup.channelId, setup.messageId, setup.roleId].every(
		(id) => typeof id === 'string' && SNOWFLAKE.test(id)
	)
		? (setup as Setup)
		: null;
}

/** Why Orbot can't hand out a role by reaction, or null if it can. */
function roleRefusal(guild: Guild, roleId: string): string | null {
	const role = guild.roles.cache.get(roleId);
	const top = guild.members.me?.roles.highest.position ?? 0;
	if (!role || role.managed || role.id === guild.id) return 'Choose a role Orbot can give.';
	if (role.position >= top)
		return `${role.name} is above Orbot's own role, so Orbot can't give it.`;
	if (role.permissions.any(MODERATOR_PERMISSIONS))
		return `${role.name} has moderator permissions, so it can't be given out by reaction.`;
	return null;
}

/**
 * Sets the message whose 👍 gives the role, from its Discord link, or turns this off with null. Returns why
 * not when refused.
 */
export async function setReactivate(
	guild: Guild,
	link: string | null,
	roleId: string
): Promise<string | null> {
	if (link === null) {
		await sql`DELETE FROM orbot_settings WHERE key = 'reactivate'`;
		reactivate.setup = null;
		return null;
	}
	const match = MESSAGE_LINK.exec(link);
	if (!match || match[1] !== guild.id)
		return "That isn't a link to a message in the Orb server. Use Copy Message Link in Discord.";
	const [, , channelId, messageId] = match;
	const refused = roleRefusal(guild, roleId);
	if (refused) return refused;
	try {
		await guild.client.rest.get(Routes.channelMessage(channelId, messageId));
	} catch {
		return "Orbot can't see that message. Check it can view the channel and read its history.";
	}
	const setup: Setup = { channelId, messageId, roleId };
	await sql`
		INSERT INTO orbot_settings (key, value) VALUES ('reactivate', ${JSON.stringify(setup)})
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
	`;
	reactivate.setup = setup;
	// Orbot's own 👍 gives people one to click.
	await guild.client.rest
		.put(Routes.channelMessageOwnReaction(channelId, messageId, encodeURIComponent(THUMBS_UP)))
		.catch(() => {});
	return null;
}

/**
 * Gives someone who reacted the role, then removes their reaction so the message keeps one 👍. Every outcome
 * goes to the activity log. A refusal that fixing Orbot's permissions would cure keeps the reaction, so the next
 * reconnect tries again.
 */
async function reactivateMember(userId: string, emoji: string, ctx: OrbotContext) {
	const setup = reactivate.setup;
	const { guild, log } = ctx;
	if (!setup || userId === guild.members.me?.id) return;
	try {
		const role = guild.roles.cache.get(setup.roleId);
		if (!role) return log('warn', "Reactivate: the role doesn't exist any more.");
		const member = await guild.members.fetch(userId).catch(() => null);
		if (member?.user.bot) return;
		if (!member) log('info', 'Reactivate: removed a 👍 from someone who has left the server');
		else if (member.roles.cache.has(role.id))
			log('info', `Reactivate: ${member.displayName} already has ${role.name}`);
		else {
			try {
				await member.roles.add(role, 'Reacted to the Reactivate message');
				log('info', `Reactivate: gave ${role.name} to ${member.displayName}`);
			} catch (err) {
				if ((err as { code?: unknown })?.code !== RESTJSONErrorCodes.MissingPermissions) throw err;
				const reason = refusalReason(member, role);
				log(
					'warn',
					`Reactivate: couldn't give ${role.name} to ${member.displayName}. ${reason.text}`
				);
				if (reason.retry) return;
			}
		}
		await guild.client.rest.delete(
			Routes.channelMessageUserReaction(
				setup.channelId,
				setup.messageId,
				encodeURIComponent(emoji),
				userId
			)
		);
	} catch (err) {
		log('warn', `Reactivate: couldn't handle a 👍: ${errorText(err)}`);
	}
}

/** Handles a raw MESSAGE_REACTION_ADD event from the Orb server. */
export async function reactivateReaction(data: Record<string, unknown>, ctx: OrbotContext) {
	const setup = reactivate.setup;
	const emoji = data.emoji as { id?: string | null; name?: string | null } | undefined;
	const member = data.member as { user?: { bot?: boolean } } | undefined;
	if (!setup || data.message_id !== setup.messageId || typeof data.user_id !== 'string') return;
	if (!isThumbsUp(emoji) || member?.user?.bot) return;
	await reactivateMember(data.user_id, emoji!.name!, ctx);
}

/** After connecting or reconnecting: handles 👍 reactions added while Orbot was away. */
export async function syncReactivate(ctx: OrbotContext) {
	try {
		await loadSetup();
		const setup = reactivate.setup;
		if (!setup || !ctx.live()) return;
		const rest = ctx.guild.client.rest;
		const message = (await rest.get(Routes.channelMessage(setup.channelId, setup.messageId))) as {
			reactions?: { emoji: { id: string | null; name: string | null } }[];
		};
		for (const { emoji } of message.reactions ?? []) {
			if (!isThumbsUp(emoji)) continue;
			const users = (await rest.get(
				Routes.channelMessageReaction(
					setup.channelId,
					setup.messageId,
					encodeURIComponent(emoji.name!)
				),
				{ query: new URLSearchParams({ limit: '100' }) }
			)) as { id: string; bot?: boolean }[];
			for (const user of users)
				if (!user.bot && ctx.live()) await reactivateMember(user.id, emoji.name!, ctx);
		}
	} catch (err) {
		ctx.log('warn', `Couldn't check the Reactivate message: ${errorText(err)}`);
	}
}

/** The message and role, for the admin page. */
export function reactivateSummary(guild: Guild): OrbotReactivate {
	const setup = reactivate.setup;
	return {
		link: setup
			? `https://discord.com/channels/${guild.id}/${setup.channelId}/${setup.messageId}`
			: null,
		roleId: setup?.roleId ?? null,
		channel: setup ? (guild.channels.cache.get(setup.channelId)?.name ?? null) : null
	};
}
