import { PermissionFlagsBits, type Guild, type Role, type TextChannel } from 'discord.js';
import { LFG_GAMES } from '$lib/data/admin/orbotLfg';
import type { LfgGame } from '$lib/types/orbotLfg';

function namedRole(guild: Guild, game: LfgGame): Role | null {
	return guild.roles.cache.find((role) => role.name === game.role) ?? null;
}

/** Whether a role gives nothing but pings. Anyone can take one with a button, so it mustn't come with permissions. */
function harmless(role: Role): boolean {
	return role.permissions.remove(role.guild.roles.everyone.permissions).bitfield === 0n;
}

/** A game's role, if Orbot can ping it in this channel. */
export function pingRole(guild: Guild, gameId: string, channel: TextChannel): Role | null {
	const game = LFG_GAMES.find((g) => g.id === gameId);
	const role = game ? namedRole(guild, game) : null;
	if (!role) return null;
	const me = guild.members.me;
	const anyRole = !!me && channel.permissionsFor(me).has(PermissionFlagsBits.MentionEveryone);
	return role.mentionable || anyRole ? role : null;
}

/** A game's role, if Orbot can hand it out. */
export function optInRole(guild: Guild, game: LfgGame): Role | null {
	const role = namedRole(guild, game);
	return role?.editable && harmless(role) ? role : null;
}

/** What has to be fixed on Discord before every game's pings work. */
export function pingProblems(guild: Guild, channel: TextChannel | null): string[] {
	return LFG_GAMES.flatMap((game) => {
		const role = namedRole(guild, game);
		if (!role)
			return `There's no role named ${game.role}, so ${game.name} groups don't ping anyone.`;
		const problems: string[] = [];
		if (channel && !pingRole(guild, game.id, channel))
			problems.push(
				`Orbot can't ping ${role.name}. Let anyone mention that role, or give Orbot Mention Everyone in #${channel.name}.`
			);
		if (!harmless(role))
			problems.push(
				`${role.name} gives permissions that @everyone doesn't have, so Orbot won't hand it out.`
			);
		else if (!role.editable)
			problems.push(
				`Orbot can't hand out ${role.name}. It needs Manage Roles, and its own role has to be above ${role.name}.`
			);
		return problems;
	});
}
