import { sql } from '$lib/server/db';
import { AVATAR_OVERRIDES, BOARD, FORUM_BASE, GROUP_NAMES } from '$lib/data/forums/board';
import { renderPostText, renderSignature } from './bbcode';
import type {
	Crumb,
	ForumCategory,
	ForumPageData,
	ForumRow,
	ForumUserRef,
	IndexData,
	MemberListData,
	MemberSortKey,
	PollData,
	PostAuthor,
	PostRow,
	ProfileData,
	ProfileFieldValue,
	TopicPageData,
	TopicRow,
	UserPostsData
} from '$lib/types/forums';

type DbForum = {
	forum_id: number;
	parent_id: number;
	left_id: number;
	forum_name: string;
	forum_desc: string;
	forum_type: number;
	forum_link: string;
	forum_status: number;
	forum_posts: number;
	forum_topics: number;
	forum_last_post_id: number;
	forum_last_poster_id: number;
	forum_last_post_time: number;
	forum_last_poster_name: string;
	forum_last_poster_colour: string;
};

type DbUser = {
	user_id: number;
	user_type: number;
	group_id: number;
	username: string;
	user_colour: string;
	user_regdate: number;
	user_posts: number;
	user_rank: number;
	user_avatar: string;
	user_avatar_type: number;
	user_avatar_width: number;
	user_avatar_height: number;
	user_sig: string;
	user_sig_bbcode_uid: string;
	user_from: string;
	user_website: string;
	user_occ: string;
	user_interests: string;
	user_lastvisit: number;
	user_icq: string;
	user_aim: string;
	user_yim: string;
	user_msnm: string;
	user_jabber: string;
};

type ProfileField = { name: string; label: string; showOnPosts: boolean };

type DbTopic = {
	topic_id: number;
	forum_id: number;
	topic_title: string;
	topic_poster: number;
	topic_time: number;
	topic_views: number;
	topic_replies: number;
	topic_status: number;
	topic_type: number;
	topic_first_poster_name: string;
	topic_first_poster_colour: string;
	topic_last_post_id: number;
	topic_last_poster_id: number;
	topic_last_poster_name: string;
	topic_last_poster_colour: string;
	topic_last_post_time: number;
	topic_moved_id: number;
	topic_attachment: number;
	poll_title: string;
};

type Board = {
	forums: DbForum[];
	forumById: Map<number, DbForum>;
	users: Map<number, DbUser>;
	ranks: { rank_id: number; rank_title: string; rank_min: number; rank_special: number }[];
	groups: Map<number, { group_name: string }>;
	fields: ProfileField[];
	fieldData: Map<number, Record<string, string | null>>;
	memberships: Map<number, number[]>;
};

const ANONYMOUS = 1;
// When the dump was taken; profile averages are measured up to here rather than today.
const DUMP_TIME = 1369267200;
const RECENT_POSTS = 20;

let board: Promise<Board> | null = null;

/** The small tables, read once: the archive never changes while the server runs. */
function loadBoard(): Promise<Board> {
	board ??= (async () => {
		const [forums, users, ranks, groups, fields, fieldData, memberships] = await Promise.all([
			sql<DbForum[]>`SELECT * FROM phpbb_forums ORDER BY left_id`,
			sql<DbUser[]>`SELECT * FROM phpbb_users`,
			sql<Board['ranks']>`SELECT * FROM phpbb_ranks ORDER BY rank_min DESC`,
			sql<
				{ group_id: number; group_name: string }[]
			>`SELECT group_id, group_name FROM phpbb_groups`,
			sql<{ field_name: string; lang_name: string; field_show_profile: number }[]>`
				SELECT f.field_name, l.lang_name, f.field_show_profile
				FROM phpbb_profile_fields f JOIN phpbb_profile_lang l ON l.field_id = f.field_id
				WHERE f.field_active = 1 ORDER BY f.field_order`,
			sql<
				({ user_id: number } & Record<string, string | null>)[]
			>`SELECT * FROM phpbb_profile_fields_data`,
			sql<{ user_id: number; group_id: number }[]>`
				SELECT user_id, group_id FROM phpbb_user_group WHERE user_pending = 0 ORDER BY group_id`
		]);
		const groupsByUser = new Map<number, number[]>();
		for (const m of memberships)
			groupsByUser.set(m.user_id, [...(groupsByUser.get(m.user_id) ?? []), m.group_id]);
		return {
			forums,
			forumById: new Map(forums.map((f) => [f.forum_id, f])),
			users: new Map(users.map((u) => [u.user_id, u])),
			ranks,
			groups: new Map(groups.map((g) => [g.group_id, g])),
			fields: fields.map((f) => ({
				name: `pf_${f.field_name}`,
				label: f.lang_name,
				showOnPosts: f.field_show_profile === 1
			})),
			fieldData: new Map(fieldData.map((d) => [d.user_id, d])),
			memberships: groupsByUser
		};
	})().catch((err) => {
		board = null;
		throw err;
	});
	return board;
}

const colour = (c: string | null | undefined) => (c ? `#${c}` : '');

/** Who wrote something: a member, a guest by the name they gave, or an account deleted before 2009. */
function userRef(b: Board, id: number, guestName = '', fallbackColour = ''): ForumUserRef {
	if (id === ANONYMOUS) return { id: null, name: guestName || 'Guest', colour: '' };
	const user = b.users.get(id);
	if (!user) return { id: null, name: 'Former member', colour: '' };
	return { id, name: user.username, colour: colour(user.user_colour || fallbackColour) };
}

function avatarOf(user: DbUser): PostAuthor['avatar'] {
	const override = AVATAR_OVERRIDES[user.user_id];
	if (override) return override;
	const { user_avatar: avatar, user_avatar_type: type } = user;
	if (!avatar) return null;
	let url = '';
	if (type === 1) {
		const ext = avatar.split('.').pop();
		url = `${FORUM_BASE}/images/avatars/upload/${BOARD.avatarSalt}_${user.user_id}.${ext}`;
	} else if (type === 2 && /^https?:\/\//i.test(avatar)) {
		url = avatar;
	} else if (type === 3) {
		url = `${FORUM_BASE}/images/avatars/gallery/${avatar.split('/').map(encodeURIComponent).join('/')}`;
	}
	if (!url) return null;
	return { url, width: user.user_avatar_width, height: user.user_avatar_height };
}

function rankOf(b: Board, user: DbUser): string {
	if (user.user_rank) return b.ranks.find((r) => r.rank_id === user.user_rank)?.rank_title ?? '';
	return b.ranks.find((r) => !r.rank_special && r.rank_min <= user.user_posts)?.rank_title ?? '';
}

/** The custom profile fields a member filled in, such as In-game Alias and Steam ID. */
function fieldsOf(b: Board, userId: number, onPostsOnly: boolean): ProfileFieldValue[] {
	const data = b.fieldData.get(userId);
	if (!data) return [];
	return b.fields
		.filter((f) => (!onPostsOnly || f.showOnPosts) && data[f.name]?.trim())
		.map((f) => ({ label: f.label, html: renderPostText(String(data[f.name]).trim(), '') }));
}

function authorOf(b: Board, id: number, guestName: string): PostAuthor {
	const user = id === ANONYMOUS ? undefined : b.users.get(id);
	const ref = userRef(b, id, guestName);
	if (!user)
		return { ...ref, avatar: null, rank: '', posts: null, joined: null, from: '', fields: [] };
	return {
		...ref,
		avatar: avatarOf(user),
		rank: rankOf(b, user),
		posts: user.user_posts,
		joined: user.user_regdate,
		from: user.user_from,
		fields: fieldsOf(b, id, true)
	};
}

const signatures = new Map<number, string>();

function signatureOf(user: DbUser | undefined): string {
	if (!user?.user_sig) return '';
	let html = signatures.get(user.user_id);
	if (html === undefined) {
		html = renderSignature(user.user_sig, user.user_sig_bbcode_uid);
		signatures.set(user.user_id, html);
	}
	return html;
}

function crumbs(b: Board, forumId: number): Crumb[] {
	const trail: Crumb[] = [];
	for (let f = b.forumById.get(forumId); f; f = b.forumById.get(f.parent_id)) {
		trail.unshift({ id: f.forum_id, name: f.forum_name });
	}
	return trail;
}

/** A forum's row for a forum list, with its subforums' counts and newest post folded in as phpBB did. */
function forumRow(b: Board, f: DbForum): ForumRow {
	const children = b.forums.filter((c) => c.parent_id === f.forum_id);
	const subtree = [
		f,
		...b.forums.filter((c) => crumbs(b, c.forum_id).some((x) => x.id === f.forum_id) && c !== f)
	];
	const newest = subtree.reduce(
		(a, c) => (c.forum_last_post_time > a.forum_last_post_time ? c : a),
		f
	);
	return {
		id: f.forum_id,
		name: f.forum_name,
		desc: f.forum_desc,
		type: f.forum_type,
		link: f.forum_link,
		locked: f.forum_status === 1,
		topics: subtree.reduce((n, c) => n + c.forum_topics, 0),
		posts: subtree.reduce((n, c) => n + c.forum_posts, 0),
		subforums: children.map((c) => ({ id: c.forum_id, name: c.forum_name })),
		lastPost: newest.forum_last_post_id
			? {
					postId: newest.forum_last_post_id,
					time: newest.forum_last_post_time,
					user: userRef(
						b,
						newest.forum_last_poster_id,
						newest.forum_last_poster_name,
						newest.forum_last_poster_colour
					)
				}
			: null
	};
}

export async function getIndex(): Promise<IndexData> {
	const b = await loadBoard();
	const categories: ForumCategory[] = b.forums
		.filter((f) => f.parent_id === 0)
		.map((cat) => ({
			id: cat.forum_type === 0 ? cat.forum_id : 0,
			name: cat.forum_type === 0 ? cat.forum_name : 'Forum',
			forums:
				cat.forum_type === 0
					? b.forums.filter((f) => f.parent_id === cat.forum_id).map((f) => forumRow(b, f))
					: [forumRow(b, cat)]
		}))
		.filter((cat) => cat.forums.length > 0);

	return {
		categories,
		stats: {
			posts: BOARD.numPosts,
			topics: BOARD.numTopics,
			users: BOARD.numUsers,
			newest: userRef(b, BOARD.newestUserId),
			recordUsers: BOARD.recordOnlineUsers,
			recordDate: BOARD.recordOnlineDate
		}
	};
}

function topicRow(b: Board, t: DbTopic): TopicRow {
	return {
		id: t.topic_id,
		title: t.topic_title,
		type: t.topic_type,
		locked: t.topic_status === 1,
		movedTo: t.topic_status === 2 ? t.topic_moved_id : null,
		replies: t.topic_replies,
		views: t.topic_views,
		attachment: !!t.topic_attachment,
		author: userRef(b, t.topic_poster, t.topic_first_poster_name, t.topic_first_poster_colour),
		firstPostTime: t.topic_time,
		lastPost: {
			postId: t.topic_last_post_id,
			time: t.topic_last_post_time,
			user: userRef(b, t.topic_last_poster_id, t.topic_last_poster_name, t.topic_last_poster_colour)
		}
	};
}

export async function getForum(forumId: number, start: number): Promise<ForumPageData | null> {
	const b = await loadBoard();
	const forum = b.forumById.get(forumId);
	if (!forum || forum.forum_type === 2) return null;

	const children = b.forums.filter((f) => f.parent_id === forumId);
	const perPage = BOARD.topicsPerPage;
	const [announcements, topics, [{ count }]] = await Promise.all([
		sql<DbTopic[]>`
			SELECT * FROM phpbb_topics
			WHERE (forum_id = ${forumId} AND topic_type = 2) OR topic_type = 3
			ORDER BY topic_type DESC, topic_last_post_time DESC`,
		sql<DbTopic[]>`
			SELECT * FROM phpbb_topics
			WHERE forum_id = ${forumId} AND topic_type IN (0, 1)
			ORDER BY topic_type DESC, topic_last_post_time DESC
			LIMIT ${perPage} OFFSET ${start}`,
		sql<
			{ count: number }[]
		>`SELECT count(*)::int AS count FROM phpbb_topics WHERE forum_id = ${forumId} AND topic_type IN (0, 1)`
	]);

	return {
		forum: {
			id: forumId,
			name: forum.forum_name,
			desc: forum.forum_desc,
			locked: forum.forum_status === 1
		},
		crumbs: crumbs(b, forumId),
		subforums: children.length
			? {
					id: forum.forum_type === 0 ? forumId : 0,
					name: forum.forum_type === 0 ? forum.forum_name : 'Forum',
					forums: children.map((f) => forumRow(b, f))
				}
			: null,
		announcements: announcements.map((t) => topicRow(b, t)),
		topics: topics.map((t) => topicRow(b, t)),
		totalTopics: count,
		start,
		perPage
	};
}

/** Where a post sits: its topic and the page offset that shows it. */
export async function findPost(postId: number): Promise<{ topicId: number; start: number } | null> {
	const [row] = await sql<{ topic_id: number; before: number }[]>`
		SELECT p.topic_id, (
			SELECT count(*)::int FROM phpbb_posts o
			WHERE o.topic_id = p.topic_id AND (o.post_time, o.post_id) < (p.post_time, p.post_id)
		) AS before
		FROM phpbb_posts p WHERE p.post_id = ${postId}`;
	if (!row) return null;
	return {
		topicId: row.topic_id,
		start: Math.floor(row.before / BOARD.postsPerPage) * BOARD.postsPerPage
	};
}

export async function getTopic(topicId: number, start: number): Promise<TopicPageData | null> {
	const b = await loadBoard();
	const [topic] = await sql<DbTopic[]>`SELECT * FROM phpbb_topics WHERE topic_id = ${topicId}`;
	if (!topic || topic.topic_status === 2) return null;

	const perPage = BOARD.postsPerPage;
	const [posts, [{ count }], options] = await Promise.all([
		sql<
			{
				post_id: number;
				poster_id: number;
				post_time: number;
				post_username: string;
				post_subject: string;
				post_text: string;
				bbcode_uid: string;
				enable_sig: number;
				post_attachment: number;
				post_edit_time: number;
				post_edit_reason: string;
				post_edit_user: number;
				post_edit_count: number;
			}[]
		>`
			SELECT post_id, poster_id, post_time, post_username, post_subject, post_text, bbcode_uid, enable_sig,
				post_attachment, post_edit_time, post_edit_reason, post_edit_user, post_edit_count
			FROM phpbb_posts WHERE topic_id = ${topicId}
			ORDER BY post_time, post_id
			LIMIT ${perPage} OFFSET ${start}`,
		sql<
			{ count: number }[]
		>`SELECT count(*)::int AS count FROM phpbb_posts WHERE topic_id = ${topicId}`,
		topic.poll_title
			? sql<{ poll_option_id: number; poll_option_text: string; poll_option_total: number }[]>`
				SELECT * FROM phpbb_poll_options WHERE topic_id = ${topicId} ORDER BY poll_option_id`
			: Promise.resolve([])
	]);

	const withFiles = posts.filter((p) => p.post_attachment).map((p) => p.post_id);
	const files = withFiles.length
		? await sql<
				{
					attach_id: number;
					post_msg_id: number;
					real_filename: string;
					attach_comment: string;
					filesize: number;
					download_count: number;
					mimetype: string;
				}[]
			>`SELECT * FROM phpbb_attachments WHERE post_msg_id IN ${sql(withFiles)} ORDER BY attach_id`
		: [];

	let poll: PollData | null = null;
	if (topic.poll_title) {
		poll = {
			title: renderPostText(topic.poll_title, ''),
			options: options.map((o) => ({
				id: o.poll_option_id,
				text: renderPostText(o.poll_option_text, ''),
				votes: o.poll_option_total
			})),
			totalVotes: options.reduce((n, o) => n + o.poll_option_total, 0)
		};
	}

	const rows: PostRow[] = posts.map((p) => {
		const user = p.poster_id === ANONYMOUS ? undefined : b.users.get(p.poster_id);
		return {
			id: p.post_id,
			time: p.post_time,
			subject: p.post_subject,
			html: renderPostText(p.post_text, p.bbcode_uid),
			signature: p.enable_sig ? signatureOf(user) : '',
			author: authorOf(b, p.poster_id, p.post_username),
			edited: p.post_edit_count
				? {
						user: userRef(b, p.post_edit_user || p.poster_id, p.post_username),
						time: p.post_edit_time,
						count: p.post_edit_count,
						reason: p.post_edit_reason
					}
				: null,
			attachments: files
				.filter((f) => f.post_msg_id === p.post_id)
				.map((f) => ({
					url: `${FORUM_BASE}/files/${f.attach_id}/${encodeURIComponent(f.real_filename)}`,
					name: f.real_filename,
					comment: f.attach_comment,
					size: f.filesize,
					downloads: f.download_count,
					isImage: f.mimetype.startsWith('image/')
				}))
		};
	});

	const forum = b.forumById.get(topic.forum_id);
	return {
		topic: {
			id: topicId,
			title: topic.topic_title,
			locked: topic.topic_status === 1,
			forumId: topic.forum_id,
			forumName: forum?.forum_name ?? ''
		},
		crumbs: crumbs(b, topic.forum_id),
		poll,
		posts: rows,
		totalPosts: count,
		start,
		perPage
	};
}

const pct = (part: number, whole: number) =>
	`${(whole ? Math.min(100, (part / whole) * 100) : 0).toFixed(2)}%`;

export async function getProfile(userId: number): Promise<ProfileData | null> {
	const b = await loadBoard();
	const user = userId === ANONYMOUS ? undefined : b.users.get(userId);
	if (!user) return null;

	const [[forum], [topic], recent] = await Promise.all([
		sql<{ forum_id: number; posts: number }[]>`
			SELECT forum_id, count(*)::int AS posts FROM phpbb_posts WHERE poster_id = ${userId}
			GROUP BY forum_id ORDER BY posts DESC LIMIT 1`,
		sql<{ topic_id: number; topic_title: string; posts: number }[]>`
			SELECT p.topic_id, t.topic_title, count(*)::int AS posts
			FROM phpbb_posts p JOIN phpbb_topics t ON t.topic_id = p.topic_id
			WHERE p.poster_id = ${userId}
			GROUP BY p.topic_id, t.topic_title ORDER BY posts DESC LIMIT 1`,
		sql<
			{
				post_id: number;
				post_time: number;
				topic_title: string;
				forum_id: number;
			}[]
		>`
			SELECT p.post_id, p.post_time, t.topic_title, p.forum_id
			FROM phpbb_posts p JOIN phpbb_topics t ON t.topic_id = p.topic_id
			WHERE p.poster_id = ${userId}
			ORDER BY p.post_time DESC, p.post_id DESC LIMIT ${RECENT_POSTS}`
	]);

	const days = Math.max(1, Math.round((DUMP_TIME - user.user_regdate) / 86400));
	const groupName = (id: number) => {
		const name = b.groups.get(id)?.group_name ?? '';
		return GROUP_NAMES[name] ?? name;
	};
	const groupIds = b.memberships.get(userId) ?? [user.group_id];
	const contacts = [
		['AIM', user.user_aim],
		['WL/MSN', user.user_msnm],
		['YIM', user.user_yim],
		['ICQ', user.user_icq],
		['Jabber', user.user_jabber]
	]
		.filter(([, value]) => value?.trim())
		.map(([label, value]) => ({ label, value: value.trim() }));

	return {
		user: {
			...authorOf(b, userId, ''),
			groupName: groupName(user.group_id),
			groups: groupIds.map(groupName).filter(Boolean),
			occupation: user.user_occ,
			interests: user.user_interests,
			website: /^https?:\/\//i.test(user.user_website) ? user.user_website : '',
			signature: signatureOf(user),
			lastVisit: user.user_lastvisit || null,
			contacts,
			fields: fieldsOf(b, userId, false)
		},
		postsPct: pct(user.user_posts, BOARD.numPosts),
		postsPerDay: (user.user_posts / days).toFixed(2),
		activeForum: forum
			? {
					id: forum.forum_id,
					name: b.forumById.get(forum.forum_id)?.forum_name ?? '',
					posts: forum.posts,
					pct: pct(forum.posts, user.user_posts)
				}
			: null,
		activeTopic: topic
			? {
					id: topic.topic_id,
					title: topic.topic_title,
					posts: topic.posts,
					pct: pct(topic.posts, user.user_posts)
				}
			: null,
		recentPosts: recent.map((p) => ({
			id: p.post_id,
			time: p.post_time,
			topicTitle: p.topic_title,
			forumId: p.forum_id,
			forumName: b.forumById.get(p.forum_id)?.forum_name ?? ''
		}))
	};
}

/** A member's posts, newest first, as phpBB's "Search user's posts" listed them. */
export async function getUserPosts(userId: number, start: number): Promise<UserPostsData | null> {
	const b = await loadBoard();
	if (userId === ANONYMOUS || !b.users.has(userId)) return null;

	const perPage = BOARD.postsPerPage;
	const [posts, [{ count }]] = await Promise.all([
		sql<
			{
				post_id: number;
				post_time: number;
				post_subject: string;
				post_text: string;
				bbcode_uid: string;
				topic_id: number;
				forum_id: number;
				topic_title: string;
				topic_replies: number;
				topic_views: number;
			}[]
		>`
			SELECT p.post_id, p.post_time, p.post_subject, p.post_text, p.bbcode_uid, p.topic_id, p.forum_id,
				t.topic_title, t.topic_replies, t.topic_views
			FROM phpbb_posts p JOIN phpbb_topics t ON t.topic_id = p.topic_id
			WHERE p.poster_id = ${userId}
			ORDER BY p.post_time DESC, p.post_id DESC
			LIMIT ${perPage} OFFSET ${start}`,
		sql<
			{ count: number }[]
		>`SELECT count(*)::int AS count FROM phpbb_posts WHERE poster_id = ${userId}`
	]);

	return {
		author: userRef(b, userId),
		posts: posts.map((p) => ({
			id: p.post_id,
			time: p.post_time,
			subject: p.post_subject || p.topic_title,
			html: renderPostText(p.post_text, p.bbcode_uid),
			topicId: p.topic_id,
			topicTitle: p.topic_title,
			forumId: p.forum_id,
			forumName: b.forumById.get(p.forum_id)?.forum_name ?? '',
			replies: p.topic_replies,
			views: p.topic_views
		})),
		total: count,
		start,
		perPage
	};
}

const MEMBER_SORTS: Record<MemberSortKey, (u: DbUser, b: Board) => string | number> = {
	a: (u) => u.username.toLowerCase(),
	b: (u) => u.user_from.toLowerCase(),
	c: (u) => u.user_regdate,
	d: (u) => u.user_posts,
	f: (u) => u.user_website.toLowerCase(),
	m: (u, b) => rankOf(b, u).toLowerCase()
};

export const isMemberSortKey = (key: string): key is MemberSortKey => key in MEMBER_SORTS;

/** phpBB's member list for guests: active accounts, filtered by first letter, sorted by any column. */
export async function getMembers(
	firstChar: string,
	sortKey: MemberSortKey,
	sortDir: 'a' | 'd',
	start: number
): Promise<MemberListData> {
	const b = await loadBoard();
	const by = MEMBER_SORTS[sortKey];
	const matches = (name: string) => {
		const first = name.charAt(0).toLowerCase();
		if (firstChar === 'other') return !/[a-z]/.test(first);
		return !firstChar || first === firstChar;
	};
	const list = [...b.users.values()]
		.filter((u) => (u.user_type === 0 || u.user_type === 3) && matches(u.username))
		.sort((x, y) => {
			const [p, q] = [by(x, b), by(y, b)];
			const order = p < q ? -1 : p > q ? 1 : x.user_id - y.user_id;
			return sortDir === 'd' ? -order : order;
		});

	const perPage = BOARD.topicsPerPage;
	return {
		members: list.slice(start, start + perPage).map((u) => ({
			user: { ...userRef(b, u.user_id), id: u.user_id },
			rank: rankOf(b, u),
			posts: u.user_posts,
			website: /^https?:\/\//i.test(u.user_website) ? u.user_website : '',
			from: u.user_from,
			joined: u.user_regdate
		})),
		total: list.length,
		start,
		perPage,
		firstChar,
		sortKey,
		sortDir
	};
}
