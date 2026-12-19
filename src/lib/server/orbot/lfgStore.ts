import { sql, type Query } from '$lib/server/db';

/** A group's messages. */
export interface LfgPosts {
	channelId: string;
	messageId: string | null;
	/** Asks the host whether they're still looking. */
	askId: string | null;
	/** The latest repeat ping. */
	pingId: string | null;
}

/** An open group, as stored. */
export interface LfgRow extends LfgPosts {
	id: string;
	game: string;
	activity: string;
	size: number;
	hostId: string;
	/** How long it waits each time its host keeps it open. */
	hours: number;
	closesAt: Date;
	/** Its host has been asked whether they're still looking. */
	asked: boolean;
	pingedAt: Date | null;
	/** Its voice channel. Null until the group starts. */
	roomId: string | null;
	/** User IDs, host first, then in the order they joined. */
	members: string[];
}

export interface LfgSaved {
	channelId: string | null;
	boardId: string | null;
}

// Keeps the board within the length of one Discord message.
const MAX_GROUPS = 25;

const select = (db: Query) => db`
	SELECT g.id::text, g.channel_id AS "channelId", g.message_id AS "messageId", g.game, g.activity,
		g.size, g.host_id AS "hostId", g.hours, g.closes_at AS "closesAt", g.asked, g.ask_id AS "askId",
		g.pinged_at AS "pingedAt", g.ping_id AS "pingId",
		(SELECT r.channel_id FROM orbot_lfg_rooms r WHERE r.group_id = g.id) AS "roomId",
		ARRAY(
			SELECT m.user_id FROM orbot_lfg_members m WHERE m.group_id = g.id
			ORDER BY m.user_id = g.host_id DESC, m.joined_at, m.user_id
		) AS members
	FROM orbot_lfg_groups g
`;

export async function loadLfg(): Promise<LfgSaved> {
	const [row] = await sql<{ value: string }[]>`
		SELECT value FROM orbot_settings WHERE key = 'lfg'
	`;
	const saved = row ? (JSON.parse(row.value) as Partial<LfgSaved>) : {};
	return { channelId: saved.channelId ?? null, boardId: saved.boardId ?? null };
}

export async function saveLfg(saved: LfgSaved) {
	await sql`
		INSERT INTO orbot_settings (key, value) VALUES ('lfg', ${JSON.stringify(saved)})
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
	`;
}

/** A server's groups that have been posted, oldest first. */
export async function openGroups(guildId: string): Promise<LfgRow[]> {
	return sql<LfgRow[]>`
		${select(sql)} WHERE g.guild_id = ${guildId} AND g.message_id IS NOT NULL ORDER BY g.id
	`;
}

export async function findGroup(guildId: string, id: string): Promise<LfgRow | null> {
	const [row] = await sql<LfgRow[]>`
		${select(sql)} WHERE g.guild_id = ${guildId} AND g.id = ${id}::bigint
	`;
	return row ?? null;
}

/** Saves a new group with its host in it. Returns why not when refused. */
export async function createGroup(
	guildId: string,
	group: Pick<LfgRow, 'channelId' | 'game' | 'activity' | 'size' | 'hours' | 'hostId'>
): Promise<LfgRow | string> {
	return sql.begin(async (tx) => {
		await tx`SELECT pg_advisory_xact_lock(hashtext(${`orbot-lfg:${guildId}`}))`;
		const [{ count }] = await tx<{ count: number }[]>`
			SELECT count(*)::int FROM orbot_lfg_groups WHERE guild_id = ${guildId}
		`;
		if (count >= MAX_GROUPS)
			return `There are already ${MAX_GROUPS} groups open. Join one, or try again later.`;
		const [made] = await tx<{ id: string }[]>`
			INSERT INTO orbot_lfg_groups
				(guild_id, channel_id, game, activity, size, host_id, hours, closes_at)
			VALUES (
				${guildId}, ${group.channelId}, ${group.game}, ${group.activity}, ${group.size},
				${group.hostId}, ${group.hours}, now() + make_interval(hours => ${group.hours})
			)
			ON CONFLICT (guild_id, host_id) DO NOTHING
			RETURNING id::text
		`;
		if (!made) return 'You already have a group open. Mark it done before starting another.';
		await tx`INSERT INTO orbot_lfg_members (group_id, user_id) VALUES (${made.id}::bigint, ${group.hostId})`;
		const [row] = await tx<LfgRow[]>`${select(tx)} WHERE g.id = ${made.id}::bigint`;
		return row;
	});
}

export async function setGroupMessage(id: string, messageId: string) {
	await sql`UPDATE orbot_lfg_groups SET message_id = ${messageId} WHERE id = ${id}::bigint`;
}

/** Adds someone to a group, never past its size however many click at once. */
export async function joinGroup(
	guildId: string,
	id: string,
	userId: string
): Promise<'joined' | 'already' | 'full' | 'gone'> {
	return sql.begin(async (tx) => {
		const [group] = await tx<{ size: number }[]>`
			SELECT size FROM orbot_lfg_groups WHERE guild_id = ${guildId} AND id = ${id}::bigint FOR UPDATE
		`;
		if (!group) return 'gone';
		const members = await tx<{ userId: string }[]>`
			SELECT user_id AS "userId" FROM orbot_lfg_members WHERE group_id = ${id}::bigint
		`;
		if (members.some((m) => m.userId === userId)) return 'already';
		if (members.length >= group.size) return 'full';
		await tx`INSERT INTO orbot_lfg_members (group_id, user_id) VALUES (${id}::bigint, ${userId})`;
		return 'joined';
	});
}

/**
 * Takes someone out of a group. A host hands over to whoever joined first and isn't hosting another group; with
 * nobody to take over, the group is deleted and returned as closed.
 */
export async function leaveGroup(
	guildId: string,
	id: string,
	userId: string
): Promise<'left' | 'absent' | 'gone' | { closed: LfgRow }> {
	return sql.begin(async (tx) => {
		await tx`SELECT pg_advisory_xact_lock(hashtext(${`orbot-lfg:${guildId}`}))`;
		const [locked] = await tx`
			SELECT 1 FROM orbot_lfg_groups WHERE guild_id = ${guildId} AND id = ${id}::bigint FOR UPDATE
		`;
		if (!locked) return 'gone';
		const [group] = await tx<LfgRow[]>`${select(tx)} WHERE g.id = ${id}::bigint`;
		if (!group.members.includes(userId)) return 'absent';
		if (group.hostId === userId) {
			const [next] = await tx<{ userId: string }[]>`
				SELECT m.user_id AS "userId" FROM orbot_lfg_members m
				WHERE m.group_id = ${id}::bigint AND m.user_id <> ${userId} AND NOT EXISTS (
					SELECT 1 FROM orbot_lfg_groups o WHERE o.guild_id = ${guildId} AND o.host_id = m.user_id
				)
				ORDER BY m.joined_at, m.user_id LIMIT 1
			`;
			if (!next) {
				await tx`DELETE FROM orbot_lfg_groups WHERE id = ${id}::bigint`;
				return { closed: group };
			}
			await tx`UPDATE orbot_lfg_groups SET host_id = ${next.userId} WHERE id = ${id}::bigint`;
		}
		await tx`DELETE FROM orbot_lfg_members WHERE group_id = ${id}::bigint AND user_id = ${userId}`;
		return 'left';
	});
}

const posts = () => sql`
	channel_id AS "channelId", message_id AS "messageId", ask_id AS "askId", ping_id AS "pingId"
`;

/** Deletes a group. With a host given, only if they host it. Returns its messages, or null if it wasn't deleted. */
export async function deleteGroup(id: string, hostId?: string): Promise<LfgPosts | null> {
	const [row] = await sql<LfgPosts[]>`
		DELETE FROM orbot_lfg_groups
		WHERE id = ${id}::bigint AND (${hostId === undefined} OR host_id = ${hostId ?? ''})
		RETURNING ${posts()}
	`;
	return row ?? null;
}

/** Deletes a group that ran out of time before starting. Returns its messages, or null if it wasn't deleted. */
export async function deleteExpired(id: string): Promise<LfgPosts | null> {
	const [row] = await sql<LfgPosts[]>`
		DELETE FROM orbot_lfg_groups g
		WHERE id = ${id}::bigint AND closes_at <= now()
			AND NOT EXISTS (SELECT 1 FROM orbot_lfg_rooms r WHERE r.group_id = g.id)
		RETURNING ${posts()}
	`;
	return row ?? null;
}

/** Deletes the group a post belongs to. Returns its messages, or null if there wasn't one. */
export async function deleteGroupByMessage(messageId: string): Promise<LfgPosts | null> {
	const [row] = await sql<LfgPosts[]>`
		DELETE FROM orbot_lfg_groups WHERE message_id = ${messageId} RETURNING ${posts()}
	`;
	return row ?? null;
}

/** Keeps a group open for its full time again, counted from now. Returns when it closes, or null if it's gone. */
export async function extendGroup(id: string, hostId: string): Promise<Date | null> {
	const [row] = await sql<{ closesAt: Date }[]>`
		UPDATE orbot_lfg_groups SET closes_at = now() + make_interval(hours => hours)
		WHERE id = ${id}::bigint AND host_id = ${hostId}
		RETURNING closes_at AS "closesAt"
	`;
	return row?.closesAt ?? null;
}

/** Marks a group's host as asked. Returns false if they already were. */
export async function claimAsk(id: string): Promise<boolean> {
	const rows = await sql`
		UPDATE orbot_lfg_groups SET asked = true WHERE id = ${id}::bigint AND NOT asked RETURNING 1
	`;
	return rows.length > 0;
}

/** Saves the message asking a host. Returns false when the question no longer applies. */
export async function saveAsk(id: string, messageId: string): Promise<boolean> {
	const rows = await sql`
		UPDATE orbot_lfg_groups g SET ask_id = ${messageId}
		WHERE id = ${id}::bigint AND asked
			AND NOT EXISTS (SELECT 1 FROM orbot_lfg_rooms r WHERE r.group_id = g.id)
		RETURNING 1
	`;
	return rows.length > 0;
}

/** Withdraws the question to a group's host, so it can be asked again later. Returns its message ID. */
export async function takeAsk(id: string): Promise<string | null> {
	const [row] = await sql<{ askId: string | null }[]>`
		WITH old AS (SELECT id, ask_id FROM orbot_lfg_groups WHERE id = ${id}::bigint FOR UPDATE)
		UPDATE orbot_lfg_groups g SET asked = false, ask_id = NULL FROM old WHERE g.id = old.id
		RETURNING old.ask_id AS "askId"
	`;
	return row?.askId ?? null;
}

/** Swaps a group's repeat ping for another, or none. Returns the old message's ID, and whether the group still exists. */
export async function swapPing(
	id: string,
	messageId: string | null
): Promise<{ old: string | null; found: boolean }> {
	const [row] = await sql<{ pingId: string | null }[]>`
		WITH old AS (SELECT id, ping_id FROM orbot_lfg_groups WHERE id = ${id}::bigint FOR UPDATE)
		UPDATE orbot_lfg_groups g SET ping_id = ${messageId} FROM old WHERE g.id = old.id
		RETURNING old.ping_id AS "pingId"
	`;
	return { old: row?.pingId ?? null, found: !!row };
}

type Pinger = Pick<LfgRow, 'id' | 'game' | 'hostId'>;

/**
 * Takes a group's turn to ping its game's role. Both the group and its host have to wait between pings. Returns when
 * they can ping next if it's too soon, or null when the turn is theirs.
 */
export async function claimPing(
	guildId: string,
	{ id, game, hostId }: Pinger,
	waitHours: number
): Promise<Date | null> {
	return sql.begin(async (tx) => {
		await tx`SELECT pg_advisory_xact_lock(hashtext(${`orbot-lfg:${guildId}`}))`;
		const [last] = await tx<{ next: Date | null; wait: boolean | null }[]>`
			SELECT max(at) + make_interval(hours => ${waitHours}) AS next,
				max(at) + make_interval(hours => ${waitHours}) > now() AS wait
			FROM (
				SELECT pinged_at AS at FROM orbot_lfg_groups WHERE id = ${id}::bigint
				UNION ALL
				SELECT pinged_at FROM orbot_lfg_pings
				WHERE guild_id = ${guildId} AND user_id = ${hostId} AND game = ${game}
			) pings
		`;
		if (last.wait) return last.next;
		await tx`UPDATE orbot_lfg_groups SET pinged_at = now() WHERE id = ${id}::bigint`;
		await tx`
			INSERT INTO orbot_lfg_pings (guild_id, user_id, game) VALUES (${guildId}, ${hostId}, ${game})
			ON CONFLICT (guild_id, user_id, game) DO UPDATE SET pinged_at = now()
		`;
		return null;
	});
}

/** Gives back a turn whose ping couldn't be sent. */
export async function releasePing(guildId: string, { id, game, hostId }: Pinger) {
	await sql`UPDATE orbot_lfg_groups SET pinged_at = NULL WHERE id = ${id}::bigint`;
	await sql`
		DELETE FROM orbot_lfg_pings
		WHERE guild_id = ${guildId} AND user_id = ${hostId} AND game = ${game}
	`;
}

/** Deletes groups whose post never got sent, such as when the site stopped halfway. */
export async function deleteUnposted(guildId: string) {
	await sql`
		DELETE FROM orbot_lfg_groups
		WHERE guild_id = ${guildId} AND message_id IS NULL AND created_at < now() - interval '1 minute'
	`;
}

/** The IDs of every group someone is in. */
export async function groupsOf(guildId: string, userId: string): Promise<string[]> {
	const rows = await sql<{ id: string }[]>`
		SELECT g.id::text FROM orbot_lfg_groups g JOIN orbot_lfg_members m ON m.group_id = g.id
		WHERE g.guild_id = ${guildId} AND m.user_id = ${userId}
	`;
	return rows.map((row) => row.id);
}
