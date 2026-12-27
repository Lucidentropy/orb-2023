import { RESTJSONErrorCodes, type GuildMember } from 'discord.js';
import { GREETING_LIMIT } from '$lib/data/admin/orbot';
import { sql } from '$lib/server/db';
import type { OrbotContext } from '$lib/server/orbot/context';
import { holdsLease } from '$lib/server/orbot/lease';
import type { OrbotGreeting } from '$lib/types/orbot';

// Lucid's Discord user ID, the only person test messages go to.
const TEST_USER_ID = '155609596935798784';

/** The message new members get, and whether it's on. Off until an admin sets it. */
export async function greeting(): Promise<OrbotGreeting> {
	const [row] = await sql<{ value: string }[]>`
		SELECT value FROM orbot_settings WHERE key = 'greeting'
	`;
	const saved = row ? (JSON.parse(row.value) as Partial<OrbotGreeting>) : {};
	return { on: saved.on === true, message: saved.message ?? '' };
}

function cleanMessage(text: string): string {
	// Browsers send line breaks as \r\n, which would count twice against Discord's limit.
	return text.replace(/\r\n?/g, '\n').trim();
}

function tooLong(message: string): string | null {
	return message.length > GREETING_LIMIT
		? `Discord messages can be ${GREETING_LIMIT.toLocaleString()} characters at most.`
		: null;
}

export function closedToMessages(err: unknown): boolean {
	const code = (err as { code?: unknown })?.code;
	return (
		code === RESTJSONErrorCodes.CannotSendMessagesToThisUser ||
		code === RESTJSONErrorCodes.CannotSendMessagesToThisUserDueToHavingNoMutualGuilds
	);
}

async function save({ on, message }: OrbotGreeting) {
	await sql`
		INSERT INTO orbot_settings (key, value) VALUES ('greeting', ${JSON.stringify({ on, message })})
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
	`;
}

/** Turns the greeting on or off. Returns why not when refused. */
export async function switchGreeting(on: boolean): Promise<string | null> {
	const { message } = await greeting();
	if (on && !message) return 'Save a message before turning the greeting on.';
	await save({ on, message });
	return null;
}

/** Saves the greeting's message. Returns why not when refused. */
export async function setGreetingMessage(text: string): Promise<string | null> {
	const message = cleanMessage(text);
	const refused = tooLong(message);
	if (refused) return refused;
	const { on } = await greeting();
	if (on && !message) return 'Turn the greeting off before clearing its message.';
	await save({ on, message });
	return null;
}

/** Sends a message to Lucid only, exactly as members would get it, without saving it. Returns why not when it couldn't. */
export async function sendTest(text: string, ctx: OrbotContext): Promise<string | null> {
	const message = cleanMessage(text);
	if (!message) return 'Write a message first.';
	const refused = tooLong(message);
	if (refused) return refused;
	try {
		await ctx.guild.client.users.send(TEST_USER_ID, message);
	} catch (err) {
		if (closedToMessages(err)) return "Lucid's Discord account doesn't accept messages from Orbot.";
		ctx.log(
			'warn',
			`Couldn't send the test message: ${err instanceof Error ? err.message : String(err)}`
		);
		return "Couldn't send the test message. The Activity tab has the reason.";
	}
	ctx.log('info', 'Sent Lucid a test message');
	return null;
}

/** Sends the greeting to someone who just joined, as a direct message. */
export async function greetMember(member: GuildMember, ctx: OrbotContext) {
	if (member.user.bot) return;
	const name = member.user.username;
	try {
		const { on, message } = await greeting();
		// Another copy of the site may still be connected for a few seconds after taking over.
		if (!on || !message || !(await holdsLease()) || !ctx.live()) return;
		await member.send(message);
		ctx.log('info', `Sent ${name} the greeting`);
	} catch (err) {
		if (closedToMessages(err))
			return ctx.log('info', `Couldn't greet ${name}: they don't accept direct messages`);
		ctx.log('warn', `Couldn't greet ${name}: ${err instanceof Error ? err.message : String(err)}`);
	}
}
