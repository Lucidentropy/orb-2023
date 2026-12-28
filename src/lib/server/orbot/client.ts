import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import {
	ActivityType,
	Client,
	DiscordjsErrorCodes,
	Events,
	GatewayIntentBits,
	Options,
	PermissionFlagsBits,
	type Guild
} from 'discord.js';
import { DISCORD_GUILD_ID } from '$lib/site';
import type { DiscordNameStyle } from '$lib/types/discord';
import {
	claimLease,
	copyName,
	otherHolder,
	releaseLease,
	renewLease,
	thisCopy
} from '$lib/server/orbot/lease';
import {
	activityMessage,
	activityReaction,
	activityVoice,
	flushActivity,
	reactionCounts,
	trackActivity
} from '$lib/server/orbot/activity';
import type { OrbotContext } from '$lib/server/orbot/context';
import { syncFixes } from '$lib/server/orbot/fixes';
import { greetMember } from '$lib/server/orbot/greeting';
import {
	lfgChannelDeleted,
	lfgInteraction,
	lfgMemberLeft,
	lfgMessageDeleted,
	lfgVoiceUpdate,
	syncLfg
} from '$lib/server/orbot/lfg';
import { newsInteraction, syncNews } from '$lib/server/orbot/news';
import { reactivateReaction, syncReactivate } from '$lib/server/orbot/reactivate';
import { roomDeleted, roomsVoiceUpdate, syncRooms } from '$lib/server/orbot/rooms';
import type { OrbotLogEntry, OrbotState, OrbotStatus } from '$lib/types/orbot';

const READY_TIMEOUT_MS = 60 * 1000;
// Discord allows about 1000 logins a day, so a stuck button or restart loop can't use them up.
const START_GAP_MS = 15 * 1000;
const LOG_SIZE = 300;
const RECORD_MS = 15 * 60 * 1000;
const EVENT_TEXT_LIMIT = 2000;
// Gateway close codes: 4004 is a bad token, 4014 a privileged intent that isn't switched on in the developer portal.
const CLOSE_BAD_TOKEN = 4004;
const CLOSE_DISALLOWED_INTENTS = 4014;
const SNOWFLAKE = /^\d{17,20}$/;
const IMAGE_HASH = /^(a_)?[0-9a-f]{32}$/;
// After a failure that may be temporary (network, Discord outage), try again after these waits, then hourly.
const RETRY_MINUTES = [1, 5, 15, 30, 60];
// How often a running copy renews its claim on Orbot, and so how soon it notices another copy taking over.
const LEASE_RENEW_MS = 30 * 1000;

interface Runtime {
	client: Client | null;
	/** Bumped whenever a client is replaced, so events from an old one are ignored. */
	generation: number;
	state: OrbotState;
	privileged: boolean;
	membersLoaded: boolean;
	startedAt: Date | null;
	lastStartAt: number;
	lastError: { message: string; at: Date } | null;
	readyTimer: ReturnType<typeof setTimeout> | null;
	retryTimer: ReturnType<typeof setTimeout> | null;
	retries: number;
	leaseTimer: ReturnType<typeof setInterval> | null;
	recordingUntil: number | null;
	recordTimer: ReturnType<typeof setTimeout> | null;
	log: OrbotLogEntry[];
	queue: Promise<unknown>;
}

// Kept on globalThis so a dev reload doesn't open a second connection with the same token.
const store = globalThis as typeof globalThis & {
	orbot?: Runtime;
	orbotVoiceSince?: Map<string, number | null>;
	orbotHangouts?: Map<string, string>;
	orbotNameStyles?: Map<string, DiscordNameStyle>;
	orbotOwners?: Map<string, string>;
};
const bot = (store.orbot ??= {
	client: null,
	generation: 0,
	state: 'stopped',
	privileged: true,
	membersLoaded: false,
	startedAt: null,
	lastStartAt: 0,
	lastError: null,
	readyTimer: null,
	retryTimer: null,
	retries: 0,
	leaseTimer: null,
	recordingUntil: null,
	recordTimer: null,
	log: [],
	queue: Promise.resolve()
});

// When each occupied voice channel's call started, from Discord's start times (not in discord.js) or, failing
// that, when Orbot saw the channel fill. Null for calls already going when Orbot connected that Discord gave no time for.
const voiceSince = (store.orbotVoiceSince ??= new Map());

// The reaction GIF set on each voice channel, by its image hash. discord.js drops this field, so it's read
// from the raw channel data.
const hangouts = (store.orbotHangouts ??= new Map());

function readHangout(channel: Record<string, unknown>) {
	const hangout = channel.voice_hangout as { banner_hash?: string | null } | null | undefined;
	if (hangout?.banner_hash && IMAGE_HASH.test(hangout.banner_hash))
		hangouts.set(String(channel.id), hangout.banner_hash);
	else hangouts.delete(String(channel.id));
}

// Usernames of the owners of other servers Orbot is in, so an admin can tell who added it there.
const owners = (store.orbotOwners ??= new Map());

/** Looks up who owns another server Orbot is in: one request per server per connection. */
function lookUpOwner(guild: Guild) {
	if (owners.has(guild.id)) return;
	guild
		.fetchOwner()
		.then((owner) => owners.set(guild.id, owner.user.username))
		.catch(() => {});
}

// Members' Nitro display name styles by user ID. discord.js drops these, so they're read from the raw member data.
const nameStyles = (store.orbotNameStyles ??= new Map());

function smallNumber(value: unknown): value is number {
	return Number.isInteger(value) && (value as number) >= 0 && (value as number) < 1000;
}

function readNameStyle(user: Record<string, unknown> | undefined) {
	if (!user || typeof user.id !== 'string' || !('display_name_styles' in user)) return;
	const raw = user.display_name_styles as {
		font_id?: unknown;
		effect_id?: unknown;
		colors?: unknown;
	} | null;
	if (!raw || !smallNumber(raw.font_id) || !smallNumber(raw.effect_id))
		return void nameStyles.delete(user.id);
	const colors = (Array.isArray(raw.colors) ? raw.colors : [])
		.filter((c): c is number => Number.isInteger(c) && c >= 0 && c <= 0xffffff)
		.slice(0, 4);
	nameStyles.set(user.id, { font: raw.font_id, effect: raw.effect_id, colors });
}

/** Drops empty channels and marks occupied ones Orbot didn't see start, after connecting or reconnecting. */
function reconcileVoice(guild: Guild) {
	const occupied = new Set(
		[...guild.voiceStates.cache.values()].map((state) => state.channelId).filter(Boolean)
	);
	for (const id of voiceSince.keys()) if (!occupied.has(id)) voiceSince.delete(id);
	for (const id of occupied) if (id && !voiceSince.has(id)) voiceSince.set(id, null);
}

function token(): string | null {
	return env.ORBOT_TOKEN?.trim() || null;
}

/** The one server Orbot works in. Every other server it's added to is ignored. */
export function orbotGuildId(): string {
	const id = env.ORBOT_GUILD_ID?.trim();
	return id && SNOWFLAKE.test(id) ? id : DISCORD_GUILD_ID;
}

/** Starting with the site is for production only, so a dev server doesn't share the live bot's session. */
export function orbotAutostart(): boolean {
	return !dev && env.ORBOT_AUTOSTART === 'on' && !!token();
}

/** Keeps the token out of anything logged or shown, in case a library error ever quotes it. */
function redact(text: string, limit = 300): string {
	const secret = token();
	const clean = secret ? text.split(secret).join('[token]') : text;
	return clean.length > limit ? `${clean.slice(0, limit)}…` : clean;
}

function errorText(err: unknown): string {
	return redact(err instanceof Error ? err.message : String(err));
}

function log(level: OrbotLogEntry['level'], message: string) {
	const limit = level === 'event' ? EVENT_TEXT_LIMIT : 300;
	bot.log.unshift({ at: new Date().toISOString(), level, message: redact(message, limit) });
	bot.log.length = Math.min(bot.log.length, LOG_SIZE);
	if (level === 'warn' || level === 'error') console[level](`[orbot] ${redact(message)}`);
}

/** Runs start, stop and restart one at a time. */
function exclusive<T>(op: () => Promise<T>): Promise<T> {
	const run = bot.queue.then(op, op);
	bot.queue = run.catch(() => {});
	return run;
}

/** Detaches the current client so its events are ignored from here on, and returns it for destroying. */
function retire(): Client | null {
	bot.generation++;
	if (bot.readyTimer) clearTimeout(bot.readyTimer);
	bot.readyTimer = null;
	bot.membersLoaded = false;
	const old = bot.client;
	bot.client = null;
	return old;
}

async function destroyClient(client: Client | null) {
	if (!client) return;
	try {
		await client.destroy();
	} catch (err) {
		console.error('[orbot] destroy failed:', errorText(err));
	}
}

function clearRetry() {
	if (bot.retryTimer) clearTimeout(bot.retryTimer);
	bot.retryTimer = null;
}

function scheduleRetry() {
	clearRetry();
	const minutes = RETRY_MINUTES[Math.min(bot.retries, RETRY_MINUTES.length - 1)];
	bot.retries++;
	log('info', `Trying again in ${minutes} min`);
	bot.retryTimer = setTimeout(
		() =>
			void exclusive(async () => {
				bot.retryTimer = null;
				if (bot.state === 'error' && token()) begin('retry');
			}),
		minutes * 60 * 1000
	);
	bot.retryTimer.unref?.();
}

function stopRenewing() {
	if (bot.leaseTimer) clearInterval(bot.leaseTimer);
	bot.leaseTimer = null;
}

function release() {
	stopRenewing();
	releaseLease().catch((err) => log('warn', `Couldn't release Orbot's claim: ${errorText(err)}`));
}

/** Renews this copy's claim while Orbot runs here, and takes it offline once another copy takes over. */
function keepClaim() {
	stopRenewing();
	bot.leaseTimer = setInterval(() => {
		renewLease()
			.then((held) => {
				if (held) return;
				return exclusive(async () => {
					if (!bot.leaseTimer || (await renewLease())) return;
					const other = await otherHolder().catch(() => null);
					await halt(
						other ? `Taken over by ${copyName(other)}` : 'Another copy of the site took over'
					);
				});
			})
			.catch((err) => log('warn', `Couldn't renew Orbot's claim: ${errorText(err)}`));
	}, LEASE_RENEW_MS);
	bot.leaseTimer.unref?.();
}

/** Claims Orbot for this copy of the site. Returns why not when another copy is running it. */
async function claim(takeOver: boolean): Promise<string | null> {
	try {
		const holder = await claimLease(takeOver);
		return holder
			? `Orbot is running on ${copyName(holder)}. Take over to run it here instead.`
			: null;
	} catch (err) {
		return `Couldn't check whether another copy of the site is running Orbot: ${errorText(err)}`;
	}
}

/** Takes the bot offline with an error. `retry` is for failures that may clear up on their own. */
async function fail(generation: number, message: string, retry = false) {
	if (generation !== bot.generation) return;
	const old = retire();
	bot.state = 'error';
	bot.lastError = { message, at: new Date() };
	log('error', message);
	if (retry) scheduleRetry();
	else release();
	await destroyClient(old);
}

/** Discord refused the privileged intents, so connect again without them rather than staying offline. */
async function retryWithoutPrivileged(generation: number) {
	if (generation !== bot.generation || !bot.privileged) return;
	const old = retire();
	log(
		'warn',
		'Server Members and Presence intents are off in the Discord developer portal. Connecting without them.'
	);
	const retired = bot.generation;
	await destroyClient(old);
	// A stop or start while the old client was closing has taken over.
	if (retired !== bot.generation) return;
	const secret = token();
	if (secret) void connect(secret, false);
	else bot.state = 'stopped';
}

function onClosed(generation: number, code: number) {
	if (code === CLOSE_DISALLOWED_INTENTS) return void retryWithoutPrivileged(generation);
	if (code === CLOSE_BAD_TOKEN)
		return void fail(generation, 'Discord rejected the bot token. Check ORBOT_TOKEN.');
	void fail(generation, `Discord closed the connection (code ${code}).`);
}

async function onReady(client: Client<true>, generation: number) {
	if (bot.readyTimer) clearTimeout(bot.readyTimer);
	bot.readyTimer = null;
	bot.state = 'online';
	bot.retries = 0;
	log('info', `Signed in as ${client.user.tag}`);

	const others = client.guilds.cache.filter((g) => g.id !== orbotGuildId());
	others.forEach(lookUpOwner);
	if (others.size)
		log(
			'warn',
			`Also in ${others.size} other server${others.size === 1 ? '' : 's'}, which Orbot ignores.`
		);

	const guild = client.guilds.cache.get(orbotGuildId());
	if (!guild) {
		log('error', "Orbot isn't in the Orb server. Invite it from the Discord developer portal.");
		return;
	}
	log('info', `Connected to ${guild.name}`);
	reconcileVoice(guild);
	syncFeatures({ guild, live: () => generation === bot.generation, log });
	if (guild.members.me?.permissions.has(PermissionFlagsBits.Administrator)) {
		log(
			'warn',
			'Orbot has Administrator in the Orb server. It only needs the permissions listed on this page.'
		);
	}
	if (!bot.privileged) return;
	try {
		await guild.members.fetch({ withPresences: true });
		if (generation !== bot.generation) return;
		bot.membersLoaded = true;
		log('info', `Loaded ${guild.members.cache.size} members`);
	} catch (err) {
		if (generation === bot.generation)
			log('warn', `Couldn't load the member list: ${errorText(err)}`);
	}
}

/** Catches up each feature on what happened while Orbot was away. */
function syncFeatures(ctx: OrbotContext) {
	void syncRooms(ctx);
	void syncReactivate(ctx);
	void syncLfg(ctx);
	syncNews(ctx);
	void syncFixes(ctx);
}

function wire(client: Client, generation: number) {
	const live = () => generation === bot.generation;
	const isOrb = (guild: Guild) => guild.id === orbotGuildId();
	const context = (guild: Guild): OrbotContext => ({ guild, live, log });

	// Without an error listener, an emitted error would crash the whole site process.
	client.on(Events.Error, (err) =>
		live() ? log('error', errorText(err)) : console.error('[orbot]', errorText(err))
	);
	client.on(Events.Warn, (message) => live() && log('warn', message));
	client.on(
		Events.ShardError,
		(err) => live() && log('warn', `Connection error: ${errorText(err)}`)
	);
	client.once(Events.ClientReady, (ready) => {
		if (live()) onReady(ready, generation).catch((err) => log('error', errorText(err)));
	});
	client.on(Events.ShardReconnecting, () => {
		if (!live() || bot.state !== 'online') return;
		bot.state = 'reconnecting';
		log('warn', 'Connection dropped, reconnecting');
	});
	const reconnected = () => {
		if (!live() || bot.state !== 'reconnecting') return;
		bot.state = 'online';
		log('info', 'Reconnected');
		const guild = client.guilds.cache.get(orbotGuildId());
		if (!guild) return;
		reconcileVoice(guild);
		syncFeatures(context(guild));
	};
	client.on(Events.ShardResume, reconnected);
	client.on(Events.ShardReady, reconnected);
	client.on(Events.ShardDisconnect, (event) => live() && onClosed(generation, event.code));
	client.on(Events.Invalidated, () => void fail(generation, 'Discord ended the session.', true));
	client.on(Events.GuildCreate, (guild) => {
		if (!live() || isOrb(guild)) return;
		log('warn', `Added to another server (${guild.name}), which Orbot ignores.`);
		lookUpOwner(guild);
	});
	client.on(Events.GuildDelete, (guild) => {
		if (!live() || !isOrb(guild)) return;
		log(
			'error',
			guild.available
				? 'Removed from the Orb server.'
				: 'The Orb server is unavailable (Discord outage).'
		);
	});
	client.on(Events.VoiceStateUpdate, (before, after) => {
		if (!live() || !isOrb(after.guild) || before.channelId === after.channelId) return;
		if (
			before.channelId &&
			!after.guild.voiceStates.cache.some((s) => s.channelId === before.channelId)
		)
			voiceSince.delete(before.channelId);
		if (after.channelId && !voiceSince.has(after.channelId))
			voiceSince.set(after.channelId, Date.now());
		for (const state of [before, after])
			if (state.channelId)
				activityVoice(state.id, state.channelId, state.guild, !!state.member?.user.bot);
		void roomsVoiceUpdate(before, after, context(after.guild));
		void lfgVoiceUpdate(before, context(after.guild));
	});
	client.on(Events.ChannelDelete, (channel) => {
		if (!live() || channel.isDMBased() || !isOrb(channel.guild)) return;
		void roomDeleted(channel.id, context(channel.guild));
		void lfgChannelDeleted(channel.id, context(channel.guild));
	});
	// Voice channel fields discord.js doesn't expose: the call's start time and the channel's reaction GIF.
	client.on(Events.Raw, (packet: { t?: string | null; d?: Record<string, unknown> }) => {
		if (!live() || !packet.t || !packet.d) return;
		const data = packet.d;
		const orb =
			packet.t === 'GUILD_CREATE' ? data.id === orbotGuildId() : data.guild_id === orbotGuildId();
		if (orb && bot.recordingUntil) log('event', `${packet.t} ${JSON.stringify(data)}`);
		if (!orb) return;
		const users = (list: unknown) =>
			((list ?? []) as { user?: Record<string, unknown> }[]).map((m) => m?.user);
		if (packet.t === 'GUILD_CREATE') {
			hangouts.clear();
			voiceSince.clear();
			for (const channel of (data.channels ?? []) as Record<string, unknown>[]) {
				readHangout(channel);
				const start = channel.voice_start_time;
				if (typeof start === 'number' && start > 0)
					voiceSince.set(String(channel.id), start * 1000);
			}
			users(data.members).forEach(readNameStyle);
		} else if (packet.t === 'GUILD_MEMBERS_CHUNK') users(data.members).forEach(readNameStyle);
		else if (
			packet.t === 'GUILD_MEMBER_ADD' ||
			packet.t === 'GUILD_MEMBER_UPDATE' ||
			packet.t === 'PRESENCE_UPDATE'
		)
			readNameStyle(data.user as Record<string, unknown> | undefined);
		else if (packet.t === 'VOICE_STATE_UPDATE') users([data.member]).forEach(readNameStyle);
		else if (packet.t === 'CHANNEL_CREATE' || packet.t === 'CHANNEL_UPDATE') readHangout(data);
		else if (packet.t === 'CHANNEL_DELETE') hangouts.delete(String(data.id));
		else if (packet.t === 'MESSAGE_CREATE') activityMessage(data);
		else if (packet.t === 'MESSAGE_DELETE') {
			const guild = client.guilds.cache.get(orbotGuildId());
			if (guild) void lfgMessageDeleted(String(data.channel_id), String(data.id), context(guild));
		} else if (packet.t.startsWith('MESSAGE_REACTION_')) {
			void reactionCounts(packet.t, data);
			if (packet.t === 'MESSAGE_REACTION_ADD') {
				activityReaction(data);
				const guild = client.guilds.cache.get(orbotGuildId());
				if (guild) void reactivateReaction(data, context(guild));
			}
		} else if (packet.t === 'VOICE_CHANNEL_START_TIME_UPDATE') {
			const start = data.voice_start_time;
			if (typeof start === 'number') voiceSince.set(String(data.id), start * 1000);
			else voiceSince.delete(String(data.id));
		}
	});
	client.on(Events.GuildMemberAdd, (member) => {
		if (!live() || !isOrb(member.guild)) return;
		log('info', `${member.user.username} joined the server`);
		void greetMember(member, context(member.guild));
	});
	client.on(Events.GuildMemberRemove, (member) => {
		if (!live() || !isOrb(member.guild)) return;
		log('info', `${member.user.username} left the server`);
		void lfgMemberLeft(member.id, context(member.guild));
	});
	client.on(Events.InteractionCreate, (interaction) => {
		if (!live()) return;
		if (interaction.guildId) {
			if (interaction.guild && isOrb(interaction.guild))
				void lfgInteraction(interaction, context(interaction.guild));
			return;
		}
		const guild = client.guilds.cache.get(orbotGuildId());
		if (guild) void newsInteraction(interaction, context(guild));
	});
}

async function connect(secret: string, privileged: boolean) {
	const generation = ++bot.generation;
	bot.privileged = privileged;
	bot.state = 'starting';
	const intents = [
		GatewayIntentBits.Guilds,
		GatewayIntentBits.GuildVoiceStates,
		GatewayIntentBits.GuildMessageReactions,
		GatewayIntentBits.GuildMessages
	];
	if (privileged) intents.push(GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildPresences);

	const client = new Client({
		intents,
		// Nothing Orbot posts can ping @everyone, roles or users unless a feature opts in per message.
		allowedMentions: { parse: [], repliedUser: false },
		makeCache: Options.cacheWithLimits({
			...Options.DefaultMakeCacheSettings,
			MessageManager: 0,
			ReactionManager: 0
		}),
		presence: { activities: [{ name: 'clanorb.com', type: ActivityType.Watching }] }
	});
	bot.client = client;
	wire(client, generation);
	bot.readyTimer = setTimeout(
		() => void fail(generation, "Discord didn't confirm the connection within a minute.", true),
		READY_TIMEOUT_MS
	);
	bot.readyTimer.unref?.();

	try {
		await client.login(secret);
	} catch (err) {
		if (generation !== bot.generation) return;
		const code = (err as { code?: unknown }).code;
		if (privileged && /disallowed intents/i.test(errorText(err)))
			await retryWithoutPrivileged(generation);
		else if (code === DiscordjsErrorCodes.TokenInvalid)
			await fail(generation, 'Discord rejected the bot token. Check ORBOT_TOKEN.');
		else await fail(generation, `Couldn't connect: ${errorText(err)}`, true);
	}
}

function running(): boolean {
	return bot.state === 'starting' || bot.state === 'online' || bot.state === 'reconnecting';
}

function startRefusal(): string | null {
	if (!token()) return 'Set ORBOT_TOKEN in .env and restart the site first.';
	const wait = bot.lastStartAt + START_GAP_MS - Date.now();
	return wait > 0
		? `Orbot was started a moment ago. Try again in ${Math.ceil(wait / 1000)} seconds.`
		: null;
}

const START_MESSAGES = {
	autostart: 'Starting with the site',
	admin: 'Starting',
	retry: 'Trying again'
};

function begin(trigger: keyof typeof START_MESSAGES) {
	const secret = token();
	if (!secret) return;
	clearRetry();
	bot.lastStartAt = Date.now();
	bot.lastError = null;
	bot.startedAt = new Date();
	log('info', START_MESSAGES[trigger]);
	keepClaim();
	void connect(secret, true);
}

async function halt(reason: string) {
	const old = retire();
	clearRetry();
	stopRenewing();
	bot.retries = 0;
	bot.state = 'stopped';
	bot.startedAt = null;
	void flushActivity();
	log('info', reason);
	await destroyClient(old);
}

/**
 * Connects to Discord in the background. Returns a reason when it's refused, such as another copy of the site
 * running Orbot, which `takeOver` overrides.
 */
export function startOrbot(
	trigger: 'autostart' | 'admin',
	takeOver = false
): Promise<string | null> {
	return exclusive(async () => {
		if (running()) return 'Orbot is already running.';
		const refused = startRefusal() ?? (await claim(takeOver));
		if (refused) {
			if (trigger === 'autostart') log('warn', refused);
			return refused;
		}
		begin(trigger);
		return null;
	});
}

export function stopOrbot(reason = 'Stopped'): Promise<string | null> {
	return exclusive(async () => {
		if (!running() && bot.state !== 'error') return "Orbot isn't running.";
		await halt(reason);
		release();
		return null;
	});
}

export function restartOrbot(): Promise<string | null> {
	return exclusive(async () => {
		const refused = startRefusal() ?? (await claim(false));
		if (refused) return refused;
		if (running()) await halt('Restarting');
		begin('admin');
		return null;
	});
}

/** When the call in a voice channel started, if Orbot saw it start. */
export function orbotVoiceSince(channelId: string): number | null {
	return voiceSince.get(channelId) ?? null;
}

/** The reaction GIF's image address for a voice channel, without size or format, if one is set. */
export function orbotVoiceHangout(channelId: string): string | null {
	const hash = hangouts.get(channelId);
	// Discord's own client loads these without the "a_" animated prefix the hash carries.
	return hash
		? `https://cdn.discordapp.com/voice-hangouts/${orbotGuildId()}/${hash.replace(/^a_/, '')}`
		: null;
}

/** A member's Nitro display name style, if they have one. */
export function orbotNameStyle(userId: string): DiscordNameStyle | null {
	return nameStyles.get(userId) ?? null;
}

/** Writes every gateway event from the Orb server to the log for up to 15 minutes, or stops doing so. */
export function setOrbotRecording(on: boolean) {
	if (bot.recordTimer) clearTimeout(bot.recordTimer);
	bot.recordTimer = null;
	if (!on) {
		if (bot.recordingUntil) log('info', 'Stopped recording events');
		bot.recordingUntil = null;
		return;
	}
	bot.recordingUntil = Date.now() + RECORD_MS;
	log('info', 'Recording every event for up to 15 minutes');
	bot.recordTimer = setTimeout(() => {
		bot.recordTimer = null;
		bot.recordingUntil = null;
		log('info', 'Stopped recording events after 15 minutes');
	}, RECORD_MS);
	bot.recordTimer.unref?.();
}

/** Leaves a server other than Orb's. Returns the server's name, or why it couldn't. */
export async function leaveOrbotGuild(id: string): Promise<{ left: string } | { refused: string }> {
	if (!SNOWFLAKE.test(id) || id === orbotGuildId())
		return { refused: "That isn't a server Orbot can leave." };
	const client = bot.client;
	const guild = bot.state === 'online' && client?.isReady() ? client.guilds.cache.get(id) : null;
	if (!guild) return { refused: "Orbot isn't online or isn't in that server any more." };
	try {
		await guild.leave();
	} catch (err) {
		return { refused: `Couldn't leave ${guild.name}: ${errorText(err)}` };
	}
	owners.delete(id);
	log('info', `Left ${guild.name}`);
	return { left: guild.name };
}

/** The Orb server, while Orbot is online and in it. */
export function orbotGuild(): Guild | null {
	if (bot.state !== 'online' && bot.state !== 'reconnecting') return null;
	return bot.client?.guilds.cache.get(orbotGuildId()) ?? null;
}

/** A context for work started outside a Discord event, such as an admin action. Null while Orbot is offline. */
export function orbotContext(): OrbotContext | null {
	const guild = orbotGuild();
	if (!guild) return null;
	const generation = bot.generation;
	return { guild, live: () => generation === bot.generation, log };
}

trackActivity(orbotContext);

/** Whether every member is cached, rather than only those Discord sends with the server. */
export function orbotMembersComplete(): boolean {
	return bot.membersLoaded;
}

/** Whether Discord granted the Server Members and Presence intents on this connection. */
export function orbotPrivileged(): boolean {
	return bot.privileged && running();
}

export function orbotStatus(): OrbotStatus {
	const client = bot.client;
	const user = client?.isReady() ? client.user : null;
	const ping = client?.isReady() ? client.ws.ping : -1;
	return {
		state: token() ? bot.state : 'unconfigured',
		here: thisCopy,
		configured: !!token(),
		autostart: orbotAutostart(),
		guildId: orbotGuildId(),
		bot: user
			? { id: user.id, tag: user.tag, avatarUrl: user.displayAvatarURL({ size: 128 }) }
			: null,
		ping: ping >= 0 ? ping : null,
		startedAt: bot.startedAt?.toISOString() ?? null,
		readyAt: client?.readyAt?.toISOString() ?? null,
		lastError: bot.lastError
			? { message: bot.lastError.message, at: bot.lastError.at.toISOString() }
			: null,
		intents: { members: orbotPrivileged(), presences: orbotPrivileged() },
		otherGuilds: user
			? client!.guilds.cache
					.filter((g) => g.id !== orbotGuildId())
					.map((g) => ({
						id: g.id,
						name: g.name,
						members: g.memberCount,
						ownerId: g.ownerId,
						owner: owners.get(g.id) ?? null,
						createdAt: g.createdAt.toISOString(),
						joinedAt: g.joinedAt?.toISOString() ?? null
					}))
			: [],
		recordingUntil: bot.recordingUntil ? new Date(bot.recordingUntil).toISOString() : null,
		log: bot.log
	};
}
