import {
	ActionRowBuilder,
	ButtonBuilder,
	ButtonStyle,
	ChannelType,
	EmbedBuilder,
	MessageFlags,
	PermissionFlagsBits,
	RESTJSONErrorCodes,
	StringSelectMenuBuilder,
	time,
	type ButtonInteraction,
	type ChatInputCommandInteraction,
	type Client,
	type Guild,
	type Interaction,
	type MessageCreateOptions,
	type StringSelectMenuInteraction,
	type TextChannel,
	type VoiceChannel,
	type VoiceState
} from 'discord.js';
import { LFG_DEFAULTS, LFG_GAMES, LFG_HOURS } from '$lib/data/admin/orbotLfg';
import type { OrbotContext } from '$lib/server/orbot/context';
import { holdsLease } from '$lib/server/orbot/lease';
import { optInRole, pingProblems, pingRole } from '$lib/server/orbot/lfgPings';
import {
	claimAsk,
	claimPing,
	createGroup,
	deleteExpired,
	deleteGroup,
	deleteGroupByMessage,
	deleteUnposted,
	extendGroup,
	findGroup,
	groupsOf,
	joinGroup,
	leaveGroup,
	loadLfg,
	openGroups,
	releasePing,
	saveAsk,
	saveLfg,
	setGroupMessage,
	swapPing,
	takeAsk,
	type LfgPosts,
	type LfgRow
} from '$lib/server/orbot/lfgStore';
import {
	createRoom,
	findRoom,
	forgetRoom,
	isLfgRoom,
	listRooms,
	moveToRoom,
	occupied,
	sweepRooms
} from '$lib/server/orbot/lfgRooms';
import type { LfgActivity, LfgGame, LfgSummary } from '$lib/types/orbotLfg';

const COMMAND = 'lfg';
const GROUP_ID = /^\d{1,18}$/;
const COLOR = 0x5865f2;
const GONE = 'That group is closed.';
// Time to come back, such as after a dropped connection, before an empty room ends its group.
const EMPTY_MS = 60 * 1000;
// Time for the first person to turn up.
const NO_SHOW_MS = 15 * 60 * 1000;
// How long before a waiting group closes its host is asked whether they're still looking.
const ASK_MS = 60 * 60 * 1000;
const RETRY_MS = 60 * 1000;
const NEEDS = [
	['View Channel', PermissionFlagsBits.ViewChannel],
	['Send Messages', PermissionFlagsBits.SendMessages],
	['Embed Links', PermissionFlagsBits.EmbedLinks],
	['Read Message History', PermissionFlagsBits.ReadMessageHistory]
] as const;
// Needed on the LFG channel's category, where the voice channels go.
const ROOM_NEEDS = [
	['Manage Channels', PermissionFlagsBits.ManageChannels],
	['Move Members', PermissionFlagsBits.MoveMembers],
	['Connect', PermissionFlagsBits.Connect]
] as const;

interface LfgState {
	channelId: string | null;
	boardId: string | null;
	/** The connection /lfg was last registered on. */
	registered: Client | null;
	/** Post and board updates run one at a time, so an older one can't land last. */
	queue: Promise<unknown>;
	/** Updates waiting their turn, by what they redraw. */
	waiting: Set<string>;
	/** Groups whose voice channel is being made. */
	starting: Set<string>;
	/** Checks on empty rooms, by channel ID. */
	timers: Map<string, ReturnType<typeof setTimeout>>;
	/** The next check on groups waiting for people. */
	waitTimer?: ReturnType<typeof setTimeout>;
}

const store = globalThis as typeof globalThis & { orbotLfg?: LfgState };
const lfg: LfgState = (store.orbotLfg ??= {
	channelId: null,
	boardId: null,
	registered: null,
	queue: Promise.resolve(),
	waiting: new Set(),
	starting: new Set(),
	timers: new Map()
});

interface Choice {
	game: LfgGame;
	activity: LfgActivity;
	size: number;
	/** How long the group stays open. */
	hours: number;
}

function errorText(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}

function missing(err: unknown): boolean {
	const code = (err as { code?: unknown })?.code;
	return code === RESTJSONErrorCodes.UnknownMessage || code === RESTJSONErrorCodes.UnknownChannel;
}

function textChannel(guild: Guild, id: string | null): TextChannel | null {
	const channel = id ? guild.channels.cache.get(id) : null;
	return channel?.type === ChannelType.GuildText ? channel : null;
}

/** The nearest valid choice to what was picked, so a list that has since changed can't break an open form. */
function toChoice(gameId?: string, activityId?: string, size?: string, hours?: string): Choice {
	const game = LFG_GAMES.find((g) => g.id === gameId) ?? LFG_GAMES[0];
	const activity = game.activities.find((a) => a.id === activityId) ?? game.activities[0];
	const picked = Number(size);
	return {
		game,
		activity,
		size: activity.sizes.includes(picked) ? picked : activity.sizes[activity.sizes.length - 1],
		hours: LFG_HOURS.find((h) => h === Number(hours)) ?? LFG_DEFAULTS.hours
	};
}

function labels(group: LfgRow): { game: string; activity: string } {
	const game = LFG_GAMES.find((g) => g.id === group.game);
	return {
		game: game?.name ?? group.game,
		activity: game?.activities.find((a) => a.id === group.activity)?.name ?? group.activity
	};
}

function button(id: string, label: string, style: ButtonStyle, disabled = false) {
	return new ButtonBuilder()
		.setCustomId(`lfg:${id}`)
		.setLabel(label)
		.setStyle(style)
		.setDisabled(disabled);
}

function buttons(...list: ButtonBuilder[]) {
	return new ActionRowBuilder<ButtonBuilder>().addComponents(list);
}

function menu(id: string, options: { label: string; value: string; default: boolean }[]) {
	return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
		new StringSelectMenuBuilder().setCustomId(`lfg:${id}`).addOptions(options)
	);
}

/** The private form for starting a group. What's picked so far travels in the custom IDs. */
function startForm({ game, activity, size, hours }: Choice) {
	const picked = `${game.id}:${activity.id}:${size}:${hours}`;
	return {
		content: 'What do you want to run?',
		components: [
			menu(
				`game:${picked}`,
				LFG_GAMES.map((g) => ({ label: g.name, value: g.id, default: g === game }))
			),
			menu(
				`activity:${picked}`,
				game.activities.map((a) => ({ label: a.name, value: a.id, default: a === activity }))
			),
			menu(
				`size:${picked}`,
				activity.sizes.map((s) => ({
					label: `${s} players`,
					value: String(s),
					default: s === size
				}))
			),
			menu(
				`hours:${picked}`,
				LFG_HOURS.map((h) => ({
					label: `Open for ${h} hours`,
					value: String(h),
					default: h === hours
				}))
			),
			buttons(
				button(`post:${picked}`, 'Post group', ButtonStyle.Success),
				button('cancel', 'Cancel', ButtonStyle.Secondary)
			)
		]
	};
}

function groupPost(group: LfgRow, guild: Guild) {
	const { game, activity } = labels(group);
	const left = group.size - group.members.length;
	const full = left <= 0;
	const closes = group.roomId ? '' : `, closes ${time(group.closesAt, 'R')}`;
	const channel = textChannel(guild, group.channelId);
	const role = group.pingedAt && channel ? pingRole(guild, group.game, channel) : null;
	return {
		content: `${role ? `${role} ` : ''}<@${group.hostId}> is looking for a group.`,
		embeds: [
			new EmbedBuilder()
				.setColor(COLOR)
				.setTitle(`${activity} · ${group.members.length}/${group.size}`)
				.setDescription(
					`${game} · ${group.roomId ? 'started, ' : ''}${full ? 'full' : `${left} spot${left === 1 ? '' : 's'} left`}${closes}\n` +
						group.members.map((id, i) => `<@${id}>${i ? '' : ' (host)'}`).join(', ') +
						(group.roomId ? `\n<#${group.roomId}>` : '')
				)
		],
		components: [
			buttons(
				button(`join:${group.id}`, full ? 'Full' : 'Join', ButtonStyle.Success, full),
				button(`leave:${group.id}`, 'Leave', ButtonStyle.Secondary),
				button(`host:${group.id}`, 'Host options', ButtonStyle.Secondary)
			)
		]
	};
}

function boardPost(guildId: string, groups: LfgRow[]) {
	const lines = groups.map((group) => {
		const link = `https://discord.com/channels/${guildId}/${group.channelId}/${group.messageId}`;
		return `[${labels(group).activity}](${link}) · ${group.members.length}/${group.size} · <@${group.hostId}>`;
	});
	return {
		embeds: [
			new EmbedBuilder()
				.setColor(COLOR)
				.setTitle('Looking for group')
				.setDescription(lines.join('\n') || 'No groups right now.')
		],
		components: [
			buttons(
				button('start', 'Start a group', ButtonStyle.Primary),
				button('roles', 'Get pinged', ButtonStyle.Secondary)
			)
		]
	};
}

/** The private message for picking which games to be pinged for. */
function rolesForm(guild: Guild, held: Set<string>) {
	const picks = LFG_GAMES.flatMap((game) => {
		const role = optInRole(guild, game);
		if (!role) return [];
		const on = held.has(role.id);
		return button(
			`role:${game.id}:${on ? 'off' : 'on'}`,
			`${on ? '✓ ' : ''}${role.name}`,
			on ? ButtonStyle.Success : ButtonStyle.Secondary
		);
	});
	return picks.length
		? { content: 'Pick what you want to be pinged for.', components: [buttons(...picks)] }
		: { content: "There's nothing to be pinged for yet.", components: [] };
}

async function removeMessage(guild: Guild, channelId: string, messageId: string | null) {
	if (!messageId) return;
	try {
		await textChannel(guild, channelId)?.messages.delete(messageId);
	} catch (err) {
		if (!missing(err)) throw err;
	}
}

async function removePosts(posts: LfgPosts, ctx: OrbotContext) {
	for (const id of [posts.messageId, posts.askId, posts.pingId]) {
		try {
			await removeMessage(ctx.guild, posts.channelId, id);
		} catch (err) {
			ctx.log('warn', `Couldn't remove an LFG post: ${errorText(err)}`);
		}
	}
}

/** Edits the board, or posts it again if it's gone. */
async function drawBoard(ctx: OrbotContext) {
	const { guild, live, log } = ctx;
	const channel = textChannel(guild, lfg.channelId);
	if (!channel || !live()) return;
	const post = boardPost(guild.id, await openGroups(guild.id));
	if (lfg.boardId) {
		try {
			return void (await channel.messages.edit(lfg.boardId, post));
		} catch (err) {
			if (!missing(err)) throw err;
		}
	}
	const sent = await channel.send(post);
	lfg.boardId = sent.id;
	await saveLfg({ channelId: lfg.channelId, boardId: sent.id });
	try {
		await channel.messages.pin(sent.id);
	} catch (err) {
		log('warn', `Couldn't pin the LFG board: ${errorText(err)}`);
	}
}

/** Edits a group's post. A group whose post was deleted by hand is closed. */
async function drawGroup(id: string, ctx: OrbotContext) {
	const group = await findGroup(ctx.guild.id, id);
	if (!group?.messageId || !ctx.live()) return;
	const channel = textChannel(ctx.guild, group.channelId);
	try {
		if (channel)
			return void (await channel.messages.edit(group.messageId, groupPost(group, ctx.guild)));
	} catch (err) {
		if (!missing(err)) throw err;
	}
	const posts = await deleteGroup(id);
	if (posts) await removePosts(posts, ctx);
	await sweepRooms(ctx);
}

/** Queues an update. One already waiting covers it, since each reads the group as it is when it runs. */
function queue(key: string, ctx: OrbotContext, draw: () => Promise<void>): Promise<unknown> {
	if (lfg.waiting.has(key)) return lfg.queue;
	lfg.waiting.add(key);
	lfg.queue = lfg.queue.then(async () => {
		lfg.waiting.delete(key);
		try {
			await draw();
		} catch (err) {
			ctx.log('warn', `Couldn't update an LFG post: ${errorText(err)}`);
		}
	});
	return lfg.queue;
}

function redraw(ctx: OrbotContext, groupId?: string): Promise<unknown> {
	if (groupId) void queue(groupId, ctx, () => drawGroup(groupId, ctx));
	return queue('board', ctx, () => drawBoard(ctx));
}

/** Cleans up after a group that was just deleted. */
async function closed(group: LfgRow, posts: LfgPosts, ctx: OrbotContext) {
	ctx.log('info', `LFG group closed: ${labels(group).activity}`);
	await removePosts(posts, ctx);
	void redraw(ctx);
	await sweepRooms(ctx);
}

/** Checks on a room after a wait, and closes its group if it's still empty then. */
function watchRoom(channelId: string, wait: number, ctx: OrbotContext) {
	clearTimeout(lfg.timers.get(channelId));
	const timer = setTimeout(() => {
		lfg.timers.delete(channelId);
		void endIfEmpty(channelId, ctx);
	}, wait);
	timer.unref?.();
	lfg.timers.set(channelId, timer);
}

async function endIfEmpty(channelId: string, ctx: OrbotContext) {
	try {
		if (!ctx.live() || occupied(ctx.guild, channelId) || !(await holdsLease())) return;
		const room = await findRoom(channelId);
		const group = room?.groupId ? await findGroup(ctx.guild.id, room.groupId) : null;
		if (occupied(ctx.guild, channelId)) return;
		const posts = group && (await deleteGroup(group.id));
		if (posts) await closed(group, posts, ctx);
		else await sweepRooms(ctx);
	} catch (err) {
		ctx.log('warn', `Couldn't check an LFG voice channel: ${errorText(err)}`);
	}
}

function waitCheck(wait: number, ctx: OrbotContext) {
	clearTimeout(lfg.waitTimer);
	lfg.waitTimer = setTimeout(() => void checkWaiting(ctx), wait);
	lfg.waitTimer.unref?.();
}

/** Closes groups that ran out of time, asks hosts whose time is nearly up, and sets the next check. */
async function checkWaiting(ctx: OrbotContext) {
	if (!lfg.channelId || !ctx.live()) return;
	try {
		if (!(await holdsLease())) return;
		for (const group of await openGroups(ctx.guild.id)) {
			if (group.roomId || lfg.starting.has(group.id)) continue;
			const left = group.closesAt.getTime() - Date.now();
			if (left <= 0) {
				const posts = await deleteExpired(group.id);
				if (posts) await closed(group, posts, ctx);
			} else if (left <= ASK_MS && !group.asked) await askHost(group, ctx);
		}
		const next = (await openGroups(ctx.guild.id))
			.filter((group) => !group.roomId)
			.map((group) => group.closesAt.getTime() - (group.asked ? 0 : ASK_MS));
		if (next.length) waitCheck(Math.max(Math.min(...next) - Date.now(), 5000), ctx);
	} catch (err) {
		ctx.log('warn', `Couldn't check waiting LFG groups: ${errorText(err)}`);
		waitCheck(RETRY_MS, ctx);
	}
}

/** Sends a message as a reply to a group's post. Returns its ID. */
async function replyToPost(group: LfgRow, message: MessageCreateOptions, ctx: OrbotContext) {
	const channel = textChannel(ctx.guild, group.channelId);
	if (!channel || !group.messageId) return null;
	const reply = { messageReference: group.messageId, failIfNotExists: false };
	return (await channel.send({ ...message, reply })).id;
}

async function askHost(group: LfgRow, ctx: OrbotContext) {
	if (!(await claimAsk(group.id))) return;
	try {
		const { activity } = labels(group);
		const sent = await replyToPost(
			group,
			{
				content: `<@${group.hostId}> still looking for ${activity}? It closes ${time(group.closesAt, 'R')}.`,
				components: [
					buttons(
						button(`keep:${group.id}`, 'Keep it open', ButtonStyle.Success),
						button(`done:${group.id}`, 'Close it', ButtonStyle.Secondary)
					)
				],
				allowedMentions: { users: [group.hostId] }
			},
			ctx
		);
		if (sent && !(await saveAsk(group.id, sent)))
			await removeMessage(ctx.guild, group.channelId, sent);
	} catch (err) {
		ctx.log('warn', `Couldn't ask an LFG host if they're still looking: ${errorText(err)}`);
	}
}

/** Removes the question to a group's host, or its repeat ping, once it no longer applies. */
async function withdraw(what: 'ask' | 'ping', group: LfgRow, ctx: OrbotContext) {
	try {
		const id = what === 'ask' ? await takeAsk(group.id) : (await swapPing(group.id, null)).old;
		await removeMessage(ctx.guild, group.channelId, id);
	} catch (err) {
		ctx.log('warn', `Couldn't remove an LFG post: ${errorText(err)}`);
	}
}

async function roomName(group: LfgRow, guild: Guild): Promise<string> {
	const { activity } = labels(group);
	const host = await guild.members.fetch(group.hostId).catch(() => null);
	return host ? `${host.displayName}'s ${activity}` : activity;
}

/**
 * Starts a group: makes its voice channel, moves in members who are in voice and pings the rest in the channel's own
 * chat. Returns false when the channel couldn't be made.
 */
async function begin(id: string, ctx: OrbotContext): Promise<boolean> {
	if (lfg.starting.has(id)) return true;
	lfg.starting.add(id);
	try {
		const group = await findGroup(ctx.guild.id, id);
		if (!group || group.roomId) return true;
		const category = textChannel(ctx.guild, group.channelId)?.parent ?? null;
		const room = await createRoom(id, await roomName(group, ctx.guild), category, ctx);
		if (!room) return true;
		ctx.log('info', `LFG group started: ${room.name}`);
		watchRoom(room.id, NO_SHOW_MS, ctx);
		// Read again, for anyone who joined while the channel was being made.
		const members = (await findGroup(ctx.guild.id, id))?.members ?? [];
		const away: string[] = [];
		for (const userId of members) if (!(await moveToRoom(userId, room.id, ctx))) away.push(userId);
		void redraw(ctx, id);
		if (away.length) await callIn(room, away, ctx);
		await withdraw('ask', group, ctx);
		return true;
	} catch (err) {
		ctx.log('warn', `Couldn't start an LFG group: ${errorText(err)}`);
		return false;
	} finally {
		lfg.starting.delete(id);
	}
}

async function callIn(room: VoiceChannel, users: string[], ctx: OrbotContext) {
	try {
		await room.send({
			content: `${users.map((id) => `<@${id}>`).join(' ')} your group is starting. Click ${room} to join.`,
			allowedMentions: { users }
		});
	} catch (err) {
		ctx.log('warn', `Couldn't ping an LFG group: ${errorText(err)}`);
	}
}

/** Saves and posts a group. Returns what to tell its host. */
async function postGroup(choice: Choice, hostId: string, ctx: OrbotContext): Promise<string> {
	const { guild } = ctx;
	const channel = textChannel(guild, lfg.channelId);
	if (!channel) return 'LFG is off right now.';
	const group = await createGroup(guild.id, {
		channelId: channel.id,
		game: choice.game.id,
		activity: choice.activity.id,
		size: choice.size,
		hours: choice.hours,
		hostId
	});
	if (typeof group === 'string') return group;
	const role = pingRole(guild, group.game, channel);
	let pinged = false;
	try {
		const next = role ? await claimPing(guild.id, group, LFG_DEFAULTS.pingHours) : null;
		pinged = !!role && !next;
		const sent = await channel.send({
			...groupPost({ ...group, pingedAt: pinged ? new Date() : null }, guild),
			allowedMentions: { roles: role && pinged ? [role.id] : [] }
		});
		await setGroupMessage(group.id, sent.id);
		ctx.log('info', `LFG group posted: ${choice.activity.name}`);
		void redraw(ctx, group.id);
		void checkWaiting(ctx);
		const quiet = next
			? `\nIt didn't ping ${role}, since you did that recently. You can from Host options ${time(next, 'R')}.`
			: '';
		return `Your group is posted: ${sent.url}${quiet}`;
	} catch (err) {
		if (pinged) await releasePing(guild.id, group);
		await deleteGroup(group.id);
		throw err;
	}
}

async function joinReply(id: string, userId: string, ctx: OrbotContext): Promise<string> {
	const result = await joinGroup(ctx.guild.id, id, userId);
	if (result === 'joined') {
		const group = await findGroup(ctx.guild.id, id);
		if (group && group.members.length >= group.size) {
			if (!group.roomId) await begin(id, ctx);
			await withdraw('ping', group, ctx);
		}
		const roomId = (await findGroup(ctx.guild.id, id))?.roomId;
		void redraw(ctx, id);
		if (!roomId)
			return "You're in. Orbot pings you when the group starts, or moves you to its voice channel if you're already in voice.";
		return (await moveToRoom(userId, roomId, ctx))
			? `You're in. Orbot moved you to <#${roomId}>.`
			: `You're in. Click <#${roomId}> to join the others.`;
	}
	return {
		already: "You're already in this group.",
		full: 'This group is full.',
		gone: GONE
	}[result];
}

async function leaveReply(id: string, userId: string, ctx: OrbotContext): Promise<string> {
	const before = await findGroup(ctx.guild.id, id);
	const result = await leaveGroup(ctx.guild.id, id, userId);
	if (!before || result === 'gone') return GONE;
	if (result === 'absent') return "You aren't in this group.";
	if (result === 'left') {
		void redraw(ctx, id);
		// The new host gets asked instead.
		if (before.hostId === userId) {
			await withdraw('ask', before, ctx);
			void checkWaiting(ctx);
		}
	} else await closed(result.closed, result.closed, ctx);
	return 'You left the group.';
}

async function doneReply(id: string, userId: string, ctx: OrbotContext): Promise<string> {
	const group = await findGroup(ctx.guild.id, id);
	if (!group) return GONE;
	const posts = await deleteGroup(id, userId);
	if (!posts) return 'Only the host can do that.';
	await closed(group, posts, ctx);
	return 'Marked done.';
}

async function keepReply(id: string, userId: string, ctx: OrbotContext): Promise<string> {
	const group = await findGroup(ctx.guild.id, id);
	if (!group) return GONE;
	if (group.hostId !== userId) return 'Only the host can do that.';
	if (group.roomId) return 'This group has already started.';
	const closesAt = await extendGroup(id, userId);
	if (!closesAt) return GONE;
	await withdraw('ask', group, ctx);
	void redraw(ctx, id);
	void checkWaiting(ctx);
	return `Your group is open until ${time(closesAt, 'f')}.`;
}

/** Pings a group's role again with a new message, since editing one never pings. */
async function pingReply(id: string, userId: string, ctx: OrbotContext): Promise<string> {
	const { guild } = ctx;
	const group = await findGroup(guild.id, id);
	if (!group) return GONE;
	if (group.hostId !== userId) return 'Only the host can do that.';
	if (group.members.length >= group.size) return 'This group is full.';
	const channel = textChannel(guild, group.channelId);
	const role = channel && pingRole(guild, group.game, channel);
	if (!role) return "Orbot can't ping anyone for this game yet.";
	const next = await claimPing(guild.id, group, LFG_DEFAULTS.pingHours);
	if (next) return `You can ping again ${time(next, 'R')}.`;
	let sent: string | null;
	try {
		const content = `${role} <@${group.hostId}> is still looking for people for ${labels(group).activity}.`;
		sent = await replyToPost(group, { content, allowedMentions: { roles: [role.id] } }, ctx);
	} catch (err) {
		await releasePing(guild.id, group);
		throw err;
	}
	const { old, found } = await swapPing(id, sent);
	await removeMessage(guild, group.channelId, found ? old : sent);
	void redraw(ctx, id);
	return `Pinged ${role}.`;
}

async function beginReply(id: string, userId: string, ctx: OrbotContext): Promise<string> {
	const group = await findGroup(ctx.guild.id, id);
	if (!group) return GONE;
	if (group.hostId !== userId) return 'Only the host can do that.';
	if (!(await begin(id, ctx)))
		return "Orbot couldn't make the voice channel. Try again in a moment.";
	const roomId = (await findGroup(ctx.guild.id, id))?.roomId;
	return roomId ? `Started in <#${roomId}>.` : 'Starting.';
}

async function onStart(i: ChatInputCommandInteraction | ButtonInteraction) {
	await i.reply({ ...startForm(toChoice()), flags: MessageFlags.Ephemeral });
}

async function onMenu(i: StringSelectMenuInteraction) {
	const [, changed, game, activity, size, hours] = i.customId.split(':');
	const value = i.values[0];
	if (changed === 'game') await i.update(startForm(toChoice(value, '', '', hours)));
	else if (changed === 'activity') await i.update(startForm(toChoice(game, value, '', hours)));
	else if (changed === 'size') await i.update(startForm(toChoice(game, activity, value, hours)));
	else await i.update(startForm(toChoice(game, activity, size, value)));
}

/** Shows someone their ping roles, after giving or taking the one they clicked. */
async function onRole(i: ButtonInteraction, ctx: OrbotContext, gameId?: string, want?: string) {
	const { guild } = ctx;
	const member = await guild.members.fetch(i.user.id);
	const held = new Set(member.roles.cache.map((role) => role.id));
	const game = LFG_GAMES.find((g) => g.id === gameId);
	const role = game ? optInRole(guild, game) : null;
	if (role && want === 'on') {
		await member.roles.add(role, 'Picked LFG pings');
		held.add(role.id);
	} else if (role && want === 'off') {
		await member.roles.remove(role, 'Turned off LFG pings');
		held.delete(role.id);
	}
	await i.editReply(rolesForm(guild, held));
}

async function onButton(i: ButtonInteraction, ctx: OrbotContext) {
	const [, action, id, activity, size, hours] = i.customId.split(':');
	if (action === 'start') return onStart(i);
	if (action === 'cancel') return void (await i.update({ content: 'Cancelled.', components: [] }));

	// Discord drops an interaction left unanswered for three seconds, so it's answered before the database work.
	if (i.message.flags.has(MessageFlags.Ephemeral)) await i.deferUpdate();
	else await i.deferReply({ flags: MessageFlags.Ephemeral });

	if (action === 'post') {
		const content = await postGroup(toChoice(id, activity, size, hours), i.user.id, ctx);
		return void (await i.editReply({ content, components: [] }));
	}
	if (action === 'roles') return onRole(i, ctx);
	if (action === 'role') return onRole(i, ctx, id, activity);
	if (!GROUP_ID.test(id ?? '')) return void (await i.editReply({ content: GONE, components: [] }));
	if (action === 'host') {
		const group = await findGroup(ctx.guild.id, id);
		if (!group) return void (await i.editReply(GONE));
		if (group.hostId !== i.user.id)
			return void (await i.editReply(`Only <@${group.hostId}>, the host, can do that.`));
		return void (await i.editReply({
			content: 'Host options',
			components: [
				buttons(
					...(group.roomId
						? []
						: [
								button(`begin:${id}`, 'Start now', ButtonStyle.Success),
								button(`keep:${id}`, 'Keep open longer', ButtonStyle.Secondary)
							]),
					...(group.members.length < group.size
						? [button(`ping:${id}`, 'Ping again', ButtonStyle.Secondary)]
						: []),
					button(`done:${id}`, 'Done', ButtonStyle.Danger)
				)
			]
		}));
	}
	const reply = {
		join: joinReply,
		leave: leaveReply,
		begin: beginReply,
		keep: keepReply,
		ping: pingReply,
		done: doneReply
	}[action];
	const content = reply ? await reply(id, i.user.id, ctx) : GONE;
	await i.editReply({ content, components: [] });
}

/** Handles /lfg and every LFG button and menu. */
export async function lfgInteraction(i: Interaction, ctx: OrbotContext) {
	const command = i.isChatInputCommand() && i.commandName === COMMAND;
	const component = (i.isButton() || i.isStringSelectMenu()) && i.customId.startsWith('lfg:');
	if (!command && !component) return;
	try {
		// Another copy of the site may still be connected for a few seconds after taking over.
		if (!(await holdsLease()) || !ctx.live()) return;
		if (!lfg.channelId)
			await i.reply({ content: 'LFG is off right now.', flags: MessageFlags.Ephemeral });
		else if (i.isButton()) await onButton(i, ctx);
		else if (i.isStringSelectMenu()) await onMenu(i);
		else if (i.isChatInputCommand()) await onStart(i);
	} catch (err) {
		ctx.log('warn', `LFG couldn't answer ${i.user.username}: ${errorText(err)}`);
		const content = 'Something went wrong. Try again in a moment.';
		try {
			if (i.deferred || i.replied) await i.editReply({ content, components: [] });
			else await i.reply({ content, flags: MessageFlags.Ephemeral });
		} catch {
			// Discord has stopped accepting answers to this one.
		}
	}
}

/** Closes a group whose post was deleted by hand, and puts a deleted board back. */
export async function lfgMessageDeleted(channelId: string, messageId: string, ctx: OrbotContext) {
	if (!lfg.channelId) return;
	try {
		const board = channelId === lfg.channelId && messageId === lfg.boardId;
		const posts = board ? null : await deleteGroupByMessage(messageId);
		if ((!board && !posts) || !(await holdsLease())) return;
		if (posts) await removePosts(posts, ctx);
		void redraw(ctx);
		await sweepRooms(ctx);
	} catch (err) {
		ctx.log('warn', `Couldn't handle a deleted LFG post: ${errorText(err)}`);
	}
}

/** Takes someone who left the server out of their groups. */
export async function lfgMemberLeft(userId: string, ctx: OrbotContext) {
	if (!lfg.channelId) return;
	try {
		if (!(await holdsLease())) return;
		for (const id of await groupsOf(ctx.guild.id, userId)) await leaveReply(id, userId, ctx);
	} catch (err) {
		ctx.log('warn', `Couldn't take a former member out of LFG: ${errorText(err)}`);
	}
}

/** Checks a room someone just left. Once its group is closed, it goes as soon as it's empty. */
export async function lfgVoiceUpdate(before: VoiceState, ctx: OrbotContext) {
	const channelId = before.channelId;
	if (!channelId || !isLfgRoom(channelId) || occupied(ctx.guild, channelId)) return;
	try {
		const room = await findRoom(channelId);
		if (room) watchRoom(channelId, room.groupId ? EMPTY_MS : 0, ctx);
	} catch (err) {
		ctx.log('warn', `Couldn't check an LFG voice channel: ${errorText(err)}`);
	}
}

/** Closes a group whose voice channel was deleted by hand. */
export async function lfgChannelDeleted(channelId: string, ctx: OrbotContext) {
	if (!isLfgRoom(channelId)) return;
	try {
		const room = await findRoom(channelId);
		if (!room || !(await holdsLease())) return;
		await forgetRoom(channelId);
		const group = room.groupId ? await findGroup(ctx.guild.id, room.groupId) : null;
		const posts = group && (await deleteGroup(group.id));
		if (posts) await closed(group, posts, ctx);
	} catch (err) {
		ctx.log('warn', `Couldn't handle a deleted LFG voice channel: ${errorText(err)}`);
	}
}

/** Picks up rooms that emptied or were deleted while Orbot was away. */
async function syncRooms(ctx: OrbotContext) {
	for (const { channelId, groupId, createdAt } of await listRooms(ctx.guild.id)) {
		if (!ctx.guild.channels.cache.has(channelId)) await lfgChannelDeleted(channelId, ctx);
		else if (!occupied(ctx.guild, channelId)) {
			const left = groupId ? createdAt.getTime() + NO_SHOW_MS - Date.now() : 0;
			watchRoom(channelId, groupId ? Math.max(left, EMPTY_MS) : 0, ctx);
		}
	}
}

async function register(guild: Guild) {
	if (lfg.registered === guild.client) return;
	await guild.commands.create({ name: COMMAND, description: 'Start a group for others to join' });
	lfg.registered = guild.client;
}

async function unregister(guild: Guild) {
	const commands = await guild.commands.fetch();
	const ours = commands.find((c) => c.name === COMMAND);
	if (ours) await guild.commands.delete(ours.id);
	lfg.registered = null;
}

/** After connecting or reconnecting: brings the command, the board and every post up to date. */
export async function syncLfg(ctx: OrbotContext) {
	try {
		Object.assign(lfg, await loadLfg());
		if (!(await holdsLease()) || !ctx.live()) return;
		await syncRooms(ctx);
		if (!lfg.channelId) return;
		if (!textChannel(ctx.guild, lfg.channelId))
			return ctx.log('warn', 'The LFG channel is gone. Pick another on the LFG tab.');
		await register(ctx.guild);
		await deleteUnposted(ctx.guild.id);
		for (const group of await openGroups(ctx.guild.id)) void redraw(ctx, group.id);
		await queue('board', ctx, () => drawBoard(ctx));
		await checkWaiting(ctx);
	} catch (err) {
		ctx.log('warn', `Couldn't check LFG: ${errorText(err)}`);
	}
}

/** Closes every group and removes the board and the command. */
async function turnOff(ctx: OrbotContext) {
	const { channelId, boardId } = lfg;
	lfg.channelId = null;
	lfg.boardId = null;
	clearTimeout(lfg.waitTimer);
	await saveLfg({ channelId: null, boardId: null });
	await lfg.queue;
	for (const group of await openGroups(ctx.guild.id)) {
		const posts = await deleteGroup(group.id);
		if (posts) await removePosts(posts, ctx);
	}
	if (channelId) await removeMessage(ctx.guild, channelId, boardId);
	await sweepRooms(ctx);
	await unregister(ctx.guild);
}

/** Sets the channel LFG posts in, or turns LFG off with null. Returns why not when refused. */
export async function setLfgChannel(id: string | null, ctx: OrbotContext): Promise<string | null> {
	const { guild } = ctx;
	try {
		if (!id) {
			await turnOff(ctx);
			return null;
		}
		const channel = textChannel(guild, id);
		if (!channel) return "That isn't a text channel Orbot can use.";
		const me = guild.members.me;
		const lacks = NEEDS.filter(([, flag]) => !me || !channel.permissionsFor(me).has(flag));
		if (lacks.length)
			return `Orbot needs ${lacks.map(([name]) => name).join(', ')} in #${channel.name}.`;
		const where = channel.parent?.permissionsFor(me!) ?? me!.permissions;
		const roomLacks = ROOM_NEEDS.filter(([, flag]) => !where.has(flag));
		if (roomLacks.length)
			return `Orbot needs ${roomLacks.map(([name]) => name).join(', ')} ${channel.parent ? `in the ${channel.parent.name} category` : 'in the server'} to make voice channels.`;
		if (id === lfg.channelId) return null;
		const old = { channelId: lfg.channelId, boardId: lfg.boardId };
		await register(guild);
		lfg.channelId = id;
		lfg.boardId = null;
		await saveLfg({ channelId: id, boardId: null });
		if (old.channelId) await removeMessage(guild, old.channelId, old.boardId);
		await redraw(ctx);
		return null;
	} catch (err) {
		ctx.log('warn', `Couldn't change the LFG channel: ${errorText(err)}`);
		return "Couldn't finish changing the LFG channel. The Activity tab has the reason.";
	}
}

/** The LFG channel, and the channels it could be while Orbot is online. */
export async function lfgSummary(guild: Guild | null): Promise<LfgSummary> {
	const { channelId } = await loadLfg();
	return {
		channelId,
		channels: guild
			? [...guild.channels.cache.values()]
					.filter((c): c is TextChannel => c.type === ChannelType.GuildText)
					.sort((a, b) => a.position - b.position)
					.map((c) => ({ id: c.id, name: c.name }))
			: null,
		pingProblems: guild ? pingProblems(guild, textChannel(guild, channelId)) : []
	};
}
