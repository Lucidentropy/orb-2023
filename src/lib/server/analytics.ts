import { createHash, randomBytes } from 'node:crypto';
import { sql } from '$lib/server/db';
import { cacheGetStale, cacheSet } from '$lib/server/cacheHandler';
import type {
	AnalyticsCount,
	AnalyticsDay,
	AnalyticsPage,
	AnalyticsStats,
	HitInput
} from '$lib/types/analytics';

const DAY_MS = 24 * 60 * 60 * 1000;
const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|curl|wget/i;

let tableReady: Promise<void> | null = null;

/** Creates the page_hits table on first use. */
export function ensureAnalyticsTable(): Promise<void> {
	tableReady ??= (async () => {
		await sql`
			CREATE TABLE IF NOT EXISTS page_hits (
				id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
				created_at timestamptz NOT NULL DEFAULT now(),
				path text NOT NULL,
				title text NOT NULL DEFAULT '',
				referrer text,
				visitor text NOT NULL,
				browser text NOT NULL,
				os text NOT NULL,
				screen text NOT NULL
			)
		`;
		await sql`CREATE INDEX IF NOT EXISTS page_hits_created_at_idx ON page_hits (created_at)`;
	})().catch((err) => {
		tableReady = null;
		throw err;
	});
	return tableReady;
}

// Visitors are counted with a hash of IP and user agent salted per UTC day, the way GoatCounter
// does it. Only the current day's salt is kept, so old hashes can't be traced back to an IP.
let salt: Promise<{ day: string; value: string }> | null = null;

async function dailySalt(day: string): Promise<string> {
	const current = await salt;
	if (current?.day === day) return current.value;
	salt = (async () => {
		const stored = await cacheGetStale<{ day: string; value: string }>('analytics', ['salt']);
		if (stored?.day === day) return stored;
		const fresh = { day, value: randomBytes(16).toString('hex') };
		await cacheSet('analytics', ['salt'], fresh, 2 * DAY_MS);
		return fresh;
	})();
	return (await salt).value;
}

function browserName(ua: string): string {
	if (/Edg(e|A|iOS)?\//.test(ua)) return 'Edge';
	if (/OPR\/|Opera/.test(ua)) return 'Opera';
	if (/SamsungBrowser/.test(ua)) return 'Samsung Internet';
	if (/Firefox\/|FxiOS/.test(ua)) return 'Firefox';
	if (/Chrome\/|CriOS/.test(ua)) return 'Chrome';
	if (/Version\/.*Safari\//.test(ua)) return 'Safari';
	return 'Other';
}

function osName(ua: string): string {
	if (/Windows/.test(ua)) return 'Windows';
	if (/iPhone|iPad|iPod/.test(ua)) return 'iOS';
	if (/Android/.test(ua)) return 'Android';
	if (/CrOS/.test(ua)) return 'ChromeOS';
	if (/Macintosh|Mac OS X/.test(ua)) return 'macOS';
	if (/Linux/.test(ua)) return 'Linux';
	return 'Other';
}

function screenSize(width: number): string {
	if (!width) return 'Unknown';
	if (width <= 415) return 'Phone';
	if (width <= 1024) return 'Tablet';
	if (width <= 1920) return 'Computer';
	return 'Large monitor';
}

/** The referrer as host and path, or null when there is none or it is this site. */
function cleanReferrer(referrer: string, host: string): string | null {
	try {
		const url = new URL(referrer);
		if (url.host === host) return null;
		return (url.hostname.replace(/^www\./, '') + url.pathname).replace(/\/$/, '').slice(0, 300);
	} catch {
		return null;
	}
}

export async function recordHit(hit: HitInput): Promise<void> {
	if (!hit.path.startsWith('/') || BOT_UA.test(hit.userAgent)) return;
	try {
		await ensureAnalyticsTable();
		const day = new Date().toISOString().slice(0, 10);
		const visitor = createHash('sha256')
			.update(`${await dailySalt(day)}|${hit.ip}|${hit.userAgent}`)
			.digest('hex')
			.slice(0, 32);
		await sql`
			INSERT INTO page_hits (path, title, referrer, visitor, browser, os, screen)
			VALUES (
				${hit.path.slice(0, 500)},
				${hit.title.slice(0, 200)},
				${cleanReferrer(hit.referrer, hit.host)},
				${visitor},
				${browserName(hit.userAgent)},
				${osName(hit.userAgent)},
				${screenSize(hit.width)}
			)
		`;
	} catch (err) {
		console.error('[analytics] recordHit failed:', err);
	}
}

type CountColumn = 'referrer' | 'browser' | 'os' | 'screen';

async function countBy(column: CountColumn, since: Date, limit: number): Promise<AnalyticsCount[]> {
	return sql<AnalyticsCount[]>`
		SELECT ${sql(column)} AS name, count(*)::int AS views, count(DISTINCT visitor)::int AS visitors
		FROM page_hits
		WHERE created_at >= ${since} AND ${sql(column)} IS NOT NULL
		GROUP BY 1
		ORDER BY visitors DESC, views DESC
		LIMIT ${limit}
	`;
}

export async function analyticsStats(days: number): Promise<AnalyticsStats> {
	await ensureAnalyticsTable();
	const today = new Date(new Date().toISOString().slice(0, 10));
	const since = new Date(today.getTime() - (days - 1) * DAY_MS);

	const [totals, dailyRows, pages, referrers, browsers, systems, screens] = await Promise.all([
		sql<{ views: number; visitors: number }[]>`
			SELECT count(*)::int AS views, count(DISTINCT visitor)::int AS visitors
			FROM page_hits WHERE created_at >= ${since}
		`,
		sql<AnalyticsDay[]>`
			SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
				count(*)::int AS views, count(DISTINCT visitor)::int AS visitors
			FROM page_hits WHERE created_at >= ${since}
			GROUP BY 1
		`,
		sql<AnalyticsPage[]>`
			SELECT path AS name, (array_agg(title ORDER BY created_at DESC))[1] AS title,
				count(*)::int AS views, count(DISTINCT visitor)::int AS visitors
			FROM page_hits WHERE created_at >= ${since}
			GROUP BY path
			ORDER BY views DESC
			LIMIT 50
		`,
		countBy('referrer', since, 25),
		countBy('browser', since, 10),
		countBy('os', since, 10),
		countBy('screen', since, 10)
	]);

	const byDay = new Map(dailyRows.map((row) => [row.day, row]));
	const daily = Array.from({ length: days }, (_, i) => {
		const day = new Date(since.getTime() + i * DAY_MS).toISOString().slice(0, 10);
		return byDay.get(day) ?? { day, views: 0, visitors: 0 };
	});

	return {
		days,
		views: totals[0].views,
		visitors: totals[0].visitors,
		daily: daily.map(({ day, views, visitors }) => ({ day, views, visitors })),
		pages: pages.map(({ name, title, views, visitors }) => ({ name, title, views, visitors })),
		referrers: [...referrers],
		browsers: [...browsers],
		systems: [...systems],
		screens: [...screens]
	};
}
