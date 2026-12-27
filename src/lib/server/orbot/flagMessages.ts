import { sql } from '$lib/server/db';
import { orbotContext } from '$lib/server/orbot/client';
import { closedToMessages } from '$lib/server/orbot/greeting';
import { holdsLease } from '$lib/server/orbot/lease';
import type { Flag } from '$lib/types/auth';

const MESSAGES: Partial<Record<Flag, string>> = {
	OV_ACCESS:
		'Your Orb account has been given alpha access to Orbital Velocity. https://clanorb.com/orbital-velocity',
	OV_TESTER:
		'Your Orb account has been given access to QA/Testing controls within Orbital Velocity.'
};

/**
 * Tells someone on Discord about a flag they were just given. Never throws.
 * Returns what happened, for the admin, or null for a flag that has no message.
 */
export async function sendFlagMessage(userId: string, flag: Flag): Promise<string | null> {
	const message = MESSAGES[flag];
	if (!message) return null;
	const ctx = orbotContext();
	try {
		const [account] = await sql<{ discordId: string }[]>`
			SELECT provider_user_id AS "discordId" FROM oauth_accounts
			WHERE user_id = ${userId} AND provider = 'discord'
		`;
		if (!account) return "They haven't linked Discord, so Orbot didn't message them.";
		// Another copy of the site may still be connected for a few seconds after taking over.
		if (!ctx || !(await holdsLease()) || !ctx.live())
			return "Orbot isn't running on this copy of the site, so they weren't messaged.";
		await ctx.guild.client.users.send(account.discordId, message);
		ctx.log('info', `Messaged ${account.discordId} about getting ${flag}`);
		return 'Orbot messaged them on Discord.';
	} catch (err) {
		if (closedToMessages(err))
			return "Orbot couldn't message them: they aren't in the Orb server or have direct messages off.";
		const reason = `Couldn't message someone about getting ${flag}: ${err instanceof Error ? err.message : String(err)}`;
		if (ctx) ctx.log('warn', reason);
		else console.warn(`[orbot] ${reason}`);
		return "Orbot couldn't message them on Discord.";
	}
}
