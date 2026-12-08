import { Discord } from 'arctic';
import { env } from '$env/dynamic/private';

export interface DiscordProfile {
	id: string;
	username: string;
	globalName: string | null;
	avatarUrl: string | null;
	email: string | null;
	emailVerified: boolean;
}

/** The Discord OAuth client, or null when DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET aren't set. */
export function discordClient(origin: string): Discord | null {
	if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) return null;
	return new Discord(env.DISCORD_CLIENT_ID, env.DISCORD_CLIENT_SECRET, `${origin}/auth/discord/callback`);
}

export async function fetchDiscordProfile(accessToken: string): Promise<DiscordProfile> {
	const res = await fetch('https://discord.com/api/v10/users/@me', {
		headers: { Authorization: `Bearer ${accessToken}` },
		signal: AbortSignal.timeout(8000)
	});
	if (!res.ok) throw new Error(`Discord profile request failed: ${res.status}`);
	const data = (await res.json()) as {
		id: string;
		username: string;
		global_name?: string | null;
		avatar?: string | null;
		email?: string | null;
		verified?: boolean;
	};
	return {
		id: data.id,
		username: data.username,
		globalName: data.global_name ?? null,
		avatarUrl: data.avatar
			? `https://cdn.discordapp.com/avatars/${data.id}/${data.avatar}.png?size=128`
			: null,
		email: data.email ?? null,
		emailVerified: data.verified === true
	};
}
