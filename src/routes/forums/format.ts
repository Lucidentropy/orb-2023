import { BOARD, FORUM_BASE } from '$lib/data/forums/board';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The board's date format ('D M d, Y g:i a') in the board's timezone. */
export function boardDate(unix: number): string {
	const d = new Date((unix + BOARD.timezoneHours * 3600) * 1000);
	const h = d.getUTCHours();
	const min = String(d.getUTCMinutes()).padStart(2, '0');
	const day = String(d.getUTCDate()).padStart(2, '0');
	return `${DAYS[d.getUTCDay()]} ${MONTHS[d.getUTCMonth()]} ${day}, ${d.getUTCFullYear()} ${h % 12 || 12}:${min} ${h < 12 ? 'am' : 'pm'}`;
}

export const TIMEZONE_LABEL = `UTC ${BOARD.timezoneHours < 0 ? '-' : '+'} ${Math.abs(BOARD.timezoneHours)} hours`;

export const forumUrl = (id: number, start = 0) =>
	`${FORUM_BASE}/viewforum.php?f=${id}${start ? `&start=${start}` : ''}`;
export const topicUrl = (id: number, start = 0) =>
	`${FORUM_BASE}/viewtopic.php?t=${id}${start ? `&start=${start}` : ''}`;
export const postUrl = (id: number) => `${FORUM_BASE}/viewtopic.php?p=${id}#p${id}`;
export const profileUrl = (id: number) => `${FORUM_BASE}/memberlist.php?mode=viewprofile&u=${id}`;

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export type PageItem =
	| { kind: 'page'; page: number; start: number; current: boolean }
	| { kind: 'sep' }
	| { kind: 'dots' };

/** phpBB 3.0's generate_pagination: first page, a window around the current one, last page. */
export function pageItems(total: number, perPage: number, start: number): PageItem[] {
	const pages = Math.ceil(total / perPage);
	if (pages <= 1) return [];
	const on = Math.floor(start / perPage) + 1;
	const page = (n: number): PageItem => ({
		kind: 'page',
		page: n,
		start: (n - 1) * perPage,
		current: n === on
	});
	const items: PageItem[] = [page(1)];
	if (pages > 5) {
		const from = Math.min(Math.max(1, on - 4), pages - 5);
		const to = Math.max(Math.min(pages, on + 4), 6);
		items.push(from > 1 ? { kind: 'dots' } : { kind: 'sep' });
		for (let i = from + 1; i < to; i++) {
			items.push(page(i));
			if (i < to - 1) items.push({ kind: 'sep' });
		}
		items.push(to < pages ? { kind: 'dots' } : { kind: 'sep' });
	} else {
		items.push({ kind: 'sep' });
		for (let i = 2; i < pages; i++) items.push(page(i), { kind: 'sep' });
	}
	items.push(page(pages));
	return items;
}

/** phpBB 3.0's topic_generate_pagination: the short page list under a long topic's title. */
export function topicPageItems(replies: number, perPage: number): PageItem[] {
	const posts = replies + 1;
	if (posts <= perPage) return [];
	const pages = Math.ceil(posts / perPage);
	const items: PageItem[] = [];
	let n = 1;
	for (let j = 0; j < posts; j += perPage) {
		items.push({ kind: 'page', page: n, start: j, current: false });
		if (n === 1 && pages > 5) {
			items.push({ kind: 'dots' });
			n = pages - 3;
			j += (pages - 4) * perPage;
		} else if (n < pages) {
			items.push({ kind: 'sep' });
		}
		n++;
	}
	return items;
}

export function fileSize(bytes: number): string {
	if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(2)} MiB`;
	if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KiB`;
	return `${bytes} Bytes`;
}

/** Where links to pages the archive doesn't have (posting, search, login) point; clicking them does nothing. */
export const DEAD_LINK = '#';

export const userPostsUrl = (id: number, start = 0) =>
	`${FORUM_BASE}/search.php?author_id=${id}&sr=posts${start ? `&start=${start}` : ''}`;

export const CRUMB_SEP = ' » ';

export function memberListUrl(
	o: { firstChar?: string; sk?: string; sd?: string; start?: number } = {}
) {
	const q = new URLSearchParams();
	if (o.firstChar) q.set('first_char', o.firstChar);
	if (o.sk) q.set('sk', o.sk);
	if (o.sd) q.set('sd', o.sd);
	if (o.start) q.set('start', String(o.start));
	const query = q.toString();
	return `${FORUM_BASE}/memberlist.php${query ? `?${query}` : ''}`;
}

/** phpBB's shortened link text: long addresses keep their start and end around " ... ". */
export function shortUrl(url: string): string {
	const text = url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
	return text.length > 55 ? `${text.slice(0, 39)} ... ${text.slice(-10)}` : text;
}
