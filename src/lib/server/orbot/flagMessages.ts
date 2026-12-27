import {
	FLAG_MESSAGE_COOLDOWN_HOURS,
	FLAG_MESSAGE_DELAY_SECONDS,
	FLAG_MESSAGES
} from '$lib/data/admin/orbotFlagMessages';
import { sql } from '$lib/server/db';
import { orbotContext } from '$lib/server/orbot/client';
import { closedToMessages } from '$lib/server/orbot/greeting';
import { holdsLease } from '$lib/server/orbot/lease';
import { readFlags, type Flag } from '$lib/types/auth';

const COOLDOWN = `${FLAG_MESSAGE_COOLDOWN_HOURS} hours`;

const pending = new Map<string, ReturnType<typeof setTimeout>>();

function keyOf(userId: string, flag: Flag): string {
	return `flag_message:${userId}:${flag}`;
}

function errorText(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}

/** Their Discord ID, if it's linked, and whether they hold the flag and aren't banned from the game. */
async function recipient(userId: string, flag: Flag) {
	const [row] = await sql<{ discordId: string | null; flags: unknown }[]>`
		SELECT u.flags, o.provider_user_id AS "discordId"
		FROM users u
		LEFT JOIN oauth_accounts o ON o.user_id = u.id AND o.provider = 'discord'
		WHERE u.id = ${userId}
	`;
	const flags = readFlags(row?.flags);
	return {
		discordId: row?.discordId ?? null,
		holds: flags[flag] === true && flags.OV_PLAYER !== false
	};
}

/** Starts the cooldown. False when they already had this message within it. */
async function claim(key: string): Promise<boolean> {
	await sql`
		DELETE FROM orbot_settings
		WHERE starts_with(key, 'flag_message:') AND updated_at < now() - ${COOLDOWN}::interval
	`;
	const rows = await sql`
		INSERT INTO orbot_settings (key, value) VALUES (${key}, 'sent')
		ON CONFLICT (key) DO NOTHING
		RETURNING key
	`;
	return rows.length > 0;
}

async function send(userId: string, flag: Flag, message: string) {
	const key = keyOf(userId, flag);
	const ctx = orbotContext();
	let claimed = false;
	try {
		const { discordId, holds } = await recipient(userId, flag);
		if (!discordId || !holds) return;
		// Another copy of the site may still be connected for a few seconds after taking over.
		if (!ctx || !(await holdsLease()) || !ctx.live())
			return console.warn(`[orbot] Went offline before the ${flag} message was sent`);
		claimed = await claim(key);
		if (!claimed) return;
		await ctx.guild.client.users.send(discordId, message);
		ctx.log('info', `Messaged ${discordId} about getting ${flag}`);
	} catch (err) {
		if (claimed) await sql`DELETE FROM orbot_settings WHERE key = ${key}`.catch(() => {});
		const reason = closedToMessages(err)
			? "they aren't in the Orb server or have direct messages off"
			: errorText(err);
		const text = `Couldn't message someone about getting ${flag}: ${reason}`;
		if (ctx) ctx.log('warn', text);
		else console.warn(`[orbot] ${text}`);
	}
}

/**
 * Lines up the message for a flag someone was just given. It goes out after a short delay, if they still have the flag.
 * Returns what will happen, for the admin, or null for a flag that has no message. Never throws.
 */
export async function queueFlagMessage(userId: string, flag: Flag): Promise<string | null> {
	const message = FLAG_MESSAGES[flag];
	if (!message) return null;
	const key = keyOf(userId, flag);
	try {
		const { discordId, holds } = await recipient(userId, flag);
		if (!holds) return null;
		if (!discordId) return "They haven't linked Discord, so Orbot won't message them.";
		if (!orbotContext() || !(await holdsLease()))
			return "Orbot isn't running on this copy of the site, so they won't be messaged.";
		const recent = await sql`
			SELECT 1 FROM orbot_settings
			WHERE key = ${key} AND updated_at >= now() - ${COOLDOWN}::interval
		`;
		if (recent.length)
			return `Orbot messaged them about this in the last ${FLAG_MESSAGE_COOLDOWN_HOURS} hours, so it won't again.`;
	} catch (err) {
		console.warn(`[orbot] Couldn't line up the ${flag} message: ${errorText(err)}`);
		return "Orbot couldn't line up their Discord message.";
	}
	clearTimeout(pending.get(key));
	const timer = setTimeout(() => {
		pending.delete(key);
		void send(userId, flag, message);
	}, FLAG_MESSAGE_DELAY_SECONDS * 1000);
	pending.set(key, timer);
	return `Orbot will message them on Discord in ${FLAG_MESSAGE_DELAY_SECONDS} seconds, unless you turn it back off.`;
}

/** Drops a message that hasn't gone out yet. Returns whether there was one. */
export function cancelFlagMessage(userId: string, flag: Flag): boolean {
	const key = keyOf(userId, flag);
	clearTimeout(pending.get(key));
	return pending.delete(key);
}
