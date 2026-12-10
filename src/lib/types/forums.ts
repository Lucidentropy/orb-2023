/** A post author or last poster as phpBB showed them: a profile link, a guest name, or a deleted account. */
export type ForumUserRef = {
	id: number | null;
	name: string;
	colour: string;
};

export type ForumRow = {
	id: number;
	name: string;
	desc: string;
	type: number;
	topics: number;
	posts: number;
	link: string;
	locked: boolean;
	subforums: { id: number; name: string }[];
	lastPost: { postId: number; time: number; user: ForumUserRef } | null;
};

export type ForumCategory = {
	id: number;
	name: string;
	forums: ForumRow[];
};

export type Crumb = { id: number; name: string };

export type BoardStats = {
	posts: number;
	topics: number;
	users: number;
	newest: ForumUserRef;
	recordUsers: number;
	recordDate: number;
};

export type IndexData = {
	categories: ForumCategory[];
	stats: BoardStats;
};

export type TopicRow = {
	id: number;
	title: string;
	type: number;
	locked: boolean;
	movedTo: number | null;
	replies: number;
	views: number;
	attachment: boolean;
	author: ForumUserRef;
	firstPostTime: number;
	lastPost: { postId: number; time: number; user: ForumUserRef };
};

export type ForumPageData = {
	forum: { id: number; name: string; desc: string; locked: boolean };
	crumbs: Crumb[];
	subforums: ForumCategory | null;
	announcements: TopicRow[];
	topics: TopicRow[];
	totalTopics: number;
	start: number;
	perPage: number;
};

export type PollData = {
	title: string;
	options: { id: number; text: string; votes: number }[];
	totalVotes: number;
};

export type PostAttachment = {
	url: string;
	name: string;
	comment: string;
	size: number;
	downloads: number;
	isImage: boolean;
};

/** A custom profile field (In-game Alias, Steam ID…), already rendered as phpBB stored it. */
export type ProfileFieldValue = { label: string; html: string };

export type PostAuthor = ForumUserRef & {
	avatar: { url: string; width: number; height: number } | null;
	rank: string;
	posts: number | null;
	joined: number | null;
	from: string;
	fields: ProfileFieldValue[];
};

export type PostRow = {
	id: number;
	time: number;
	subject: string;
	html: string;
	signature: string;
	author: PostAuthor;
	edited: { user: ForumUserRef; time: number; count: number; reason: string } | null;
	attachments: PostAttachment[];
};

export type TopicPageData = {
	topic: { id: number; title: string; locked: boolean; forumId: number; forumName: string };
	crumbs: Crumb[];
	poll: PollData | null;
	posts: PostRow[];
	totalPosts: number;
	start: number;
	perPage: number;
};

export type ProfileData = {
	user: PostAuthor & {
		groupName: string;
		groups: string[];
		occupation: string;
		interests: string;
		website: string;
		signature: string;
		lastVisit: number | null;
		contacts: { label: string; value: string }[];
	};
	postsPct: string;
	postsPerDay: string;
	activeForum: { id: number; name: string; posts: number; pct: string } | null;
	activeTopic: { id: number; title: string; posts: number; pct: string } | null;
	recentPosts: RecentPost[];
};

export type UserPostRow = {
	id: number;
	time: number;
	subject: string;
	html: string;
	topicId: number;
	topicTitle: string;
	forumId: number;
	forumName: string;
	replies: number;
	views: number;
};

export type UserPostsData = {
	author: ForumUserRef;
	posts: UserPostRow[];
	total: number;
	start: number;
	perPage: number;
};

export type RecentPost = {
	id: number;
	time: number;
	topicTitle: string;
	forumId: number;
	forumName: string;
};

/** phpBB's member list sort keys: username, location, joined, posts, website, rank. */
export type MemberSortKey = 'a' | 'b' | 'c' | 'd' | 'f' | 'm';

export type MemberRow = {
	user: ForumUserRef & { id: number };
	rank: string;
	posts: number;
	website: string;
	from: string;
	joined: number;
};

export type MemberListData = {
	members: MemberRow[];
	total: number;
	start: number;
	perPage: number;
	firstChar: string;
	sortKey: MemberSortKey;
	sortDir: 'a' | 'd';
};
