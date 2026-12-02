import { sql } from '$lib/server/db';
import { ensureAnalyticsTable, languageName } from '$lib/server/analytics';
import { countryName } from '$lib/server/geoip';
import type {
	AnalyticsBucket,
	AnalyticsCount,
	AnalyticsDay,
	AnalyticsFlow,
	AnalyticsHit,
	AnalyticsLive,
	AnalyticsPage,
	AnalyticsRecords,
	AnalyticsStats,
	AnalyticsTotals
} from '$lib/types/analytics';

export type HitsTable = 'page_hits' | 'page_hits_demo';

interface Span {
	from: Date;
	to: Date;
}

interface VisitorRow {
	key: string;
	visitors: number;
	views: number;
	bounces: number;
	returning: number;
	known: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const SEARCH = /(^|\.)(google|bing|duckduckgo|yahoo|yandex|baidu|ecosia|startpage|kagi|qwant)\.|^search\.brave\./;
const SOCIAL =
	/(^|\.)(reddit|discord|discordapp|twitter|x|t|facebook|youtube|twitch|steamcommunity|bsky|instagram|tiktok)\.[a-z]+$/;
const DEPTHS = ['1', '2', '3', '4–5', '6–10', '11+'];

const within = (span: Span) => sql`created_at >= ${span.from} AND created_at < ${span.to}`;
const utcDay = (date: Date) => date.toISOString().slice(0, 10);

function rates(row: Omit<VisitorRow, 'key'>): Omit<AnalyticsTotals, 'views' | 'visitors' | 'returning' | 'known'> {
	return {
		pagesPerVisitor: row.visitors ? row.views / row.visitors : null,
		bounceRate: row.visitors ? row.bounces / row.visitors : null,
		returningRate: row.known ? row.returning / row.known : null
	};
}

function totals(rows: VisitorRow[]): AnalyticsTotals {
	const sum = (k: keyof Omit<VisitorRow, 'key'>) => rows.reduce((n, r) => n + r[k], 0);
	const row = {
		visitors: sum('visitors'),
		views: sum('views'),
		bounces: sum('bounces'),
		returning: sum('returning'),
		known: sum('known')
	};
	return { views: row.views, visitors: row.visitors, returning: row.returning, known: row.known, ...rates(row) };
}

/** Pageviews and visitors per bucket, keyed by to_char(created_at, format). */
function hitBuckets(table: HitsTable, span: Span, format: string) {
	return sql<{ key: string; views: number; visitors: number }[]>`
		SELECT to_char(created_at AT TIME ZONE 'UTC', ${format}) AS key,
			count(*)::int AS views, count(DISTINCT visitor)::int AS visitors
		FROM ${sql(table)} WHERE ${within(span)}
		GROUP BY 1
	`;
}

/** Visitors grouped by the bucket of their first hit, with how many pages each saw. */
function visitorBuckets(table: HitsTable, span: Span, format: string) {
	return sql<VisitorRow[]>`
		SELECT to_char(first_at AT TIME ZONE 'UTC', ${format}) AS key,
			count(*)::int AS visitors,
			sum(hits)::int AS views,
			count(*) FILTER (WHERE hits = 1)::int AS bounces,
			count(*) FILTER (WHERE is_returning)::int AS returning,
			count(*) FILTER (WHERE known)::int AS known
		FROM (
			SELECT visitor, min(created_at) AS first_at, count(*) AS hits,
				bool_and(is_returning) AS is_returning, bool_or(is_returning IS NOT NULL) AS known
			FROM ${sql(table)} WHERE ${within(span)}
			GROUP BY visitor
		) v
		GROUP BY 1
	`;
}

function countBy(
	table: HitsTable,
	column: 'referrer' | 'browser' | 'os' | 'screen' | 'language' | 'country',
	span: Span,
	limit: number
) {
	return sql<AnalyticsCount[]>`
		SELECT ${sql(column)} AS name, count(*)::int AS views, count(DISTINCT visitor)::int AS visitors
		FROM ${sql(table)}
		WHERE ${within(span)} AND ${sql(column)} IS NOT NULL
		GROUP BY 1
		ORDER BY visitors DESC, views DESC
		LIMIT ${limit}
	`;
}

function pages(table: HitsTable, span: Span, previous: Span) {
	return sql<AnalyticsPage[]>`
		SELECT c.path AS name, c.title, c.views, c.visitors, coalesce(p.views, 0)::int AS previous
		FROM (
			SELECT path, (array_agg(title ORDER BY created_at DESC))[1] AS title,
				count(*)::int AS views, count(DISTINCT visitor)::int AS visitors
			FROM ${sql(table)} WHERE ${within(span)}
			GROUP BY path
			ORDER BY views DESC
			LIMIT 50
		) c
		LEFT JOIN (
			SELECT path, count(*) AS views FROM ${sql(table)} WHERE ${within(previous)} GROUP BY path
		) p ON p.path = c.path
		ORDER BY c.views DESC
	`;
}

async function sections(table: HitsTable, span: Span): Promise<AnalyticsCount[]> {
	const rows = await sql<AnalyticsCount[]>`
		SELECT split_part(split_part(path, '?', 1), '/', 2) AS name,
			count(*)::int AS views, count(DISTINCT visitor)::int AS visitors
		FROM ${sql(table)} WHERE ${within(span)}
		GROUP BY 1
		ORDER BY views DESC
	`;
	const named = rows.map((r) => ({ ...r, name: r.name ? `/${r.name}` : 'Home' }));
	if (named.length <= 7) return named;
	const rest = named.slice(6);
	return [
		...named.slice(0, 6),
		{
			name: 'Other',
			views: rest.reduce((n, r) => n + r.views, 0),
			visitors: rest.reduce((n, r) => n + r.visitors, 0)
		}
	];
}

/** Where visits came from, by the referrer of the first page. */
async function sources(table: HitsTable, span: Span): Promise<AnalyticsCount[]> {
	const rows = await sql<{ host: string | null; views: number; visitors: number }[]>`
		SELECT split_part(referrer, '/', 1) AS host,
			count(*)::int AS views, count(DISTINCT visitor)::int AS visitors
		FROM ${sql(table)} WHERE ${within(span)} AND entry
		GROUP BY 1
	`;
	const kinds = new Map<string, AnalyticsCount>();
	for (const row of rows) {
		const name = !row.host
			? 'Direct'
			: SEARCH.test(row.host)
				? 'Search'
				: SOCIAL.test(row.host)
					? 'Social'
					: 'Other sites';
		const kind = kinds.get(name) ?? { name, views: 0, visitors: 0 };
		kind.views += row.views;
		kind.visitors += row.visitors;
		kinds.set(name, kind);
	}
	return [...kinds.values()].sort((a, b) => b.visitors - a.visitors);
}

function landing(table: HitsTable, span: Span) {
	return sql<AnalyticsCount[]>`
		SELECT path AS name, count(*)::int AS views, count(DISTINCT visitor)::int AS visitors
		FROM ${sql(table)} WHERE ${within(span)} AND entry
		GROUP BY path
		ORDER BY visitors DESC, views DESC
		LIMIT 10
	`;
}

function exits(table: HitsTable, span: Span) {
	return sql<AnalyticsCount[]>`
		SELECT name, count(*)::int AS views, count(*)::int AS visitors
		FROM (
			SELECT (array_agg(path ORDER BY created_at DESC))[1] AS name
			FROM ${sql(table)} WHERE ${within(span)}
			GROUP BY visitor
		) v
		GROUP BY 1
		ORDER BY visitors DESC
		LIMIT 10
	`;
}

/** The most common moves from one page to the next, leaving out reloads. */
function flows(table: HitsTable, span: Span) {
	return sql<AnalyticsFlow[]>`
		SELECT "from", "to", count(*)::int AS count
		FROM (
			SELECT path AS "from", lead(path) OVER (PARTITION BY visitor ORDER BY created_at) AS "to"
			FROM ${sql(table)} WHERE ${within(span)}
		) t
		WHERE "to" IS NOT NULL AND "to" <> "from"
		GROUP BY 1, 2
		ORDER BY count DESC
		LIMIT 10
	`;
}

async function depth(table: HitsTable, span: Span): Promise<AnalyticsCount[]> {
	const rows = await sql<AnalyticsCount[]>`
		SELECT CASE
				WHEN hits <= 3 THEN hits::text
				WHEN hits <= 5 THEN '4–5'
				WHEN hits <= 10 THEN '6–10'
				ELSE '11+'
			END AS name,
			count(*)::int AS visitors, sum(hits)::int AS views
		FROM (SELECT count(*) AS hits FROM ${sql(table)} WHERE ${within(span)} GROUP BY visitor) v
		GROUP BY 1
	`;
	const byName = new Map(rows.map((r) => [r.name, r]));
	return DEPTHS.map((name) => byName.get(name) ?? { name, views: 0, visitors: 0 });
}

async function week(table: HitsTable, span: Span): Promise<number[][]> {
	const rows = await sql<{ dow: number; hour: number; views: number }[]>`
		SELECT extract(isodow FROM created_at AT TIME ZONE 'UTC')::int AS dow,
			extract(hour FROM created_at AT TIME ZONE 'UTC')::int AS hour,
			count(*)::int AS views
		FROM ${sql(table)} WHERE ${within(span)}
		GROUP BY 1, 2
	`;
	const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
	for (const row of rows) grid[row.dow - 1][row.hour] = row.views;
	return grid;
}

async function records(table: HitsTable): Promise<AnalyticsRecords> {
	const [all, best] = await Promise.all([
		sql<{ views: number; visitors: number; days: number; since: Date | null }[]>`
			SELECT count(*)::int AS views, count(DISTINCT visitor)::int AS visitors,
				count(DISTINCT (created_at AT TIME ZONE 'UTC')::date)::int AS days,
				min(created_at) AS since
			FROM ${sql(table)}
		`,
		sql<{ day: string; views: number }[]>`
			SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, count(*)::int AS views
			FROM ${sql(table)}
			GROUP BY 1
			ORDER BY 2 DESC
			LIMIT 1
		`
	]);
	return {
		views: all[0].views,
		visitors: all[0].visitors,
		days: all[0].days,
		since: all[0].since ? utcDay(all[0].since) : null,
		bestDay: best[0] ? { day: best[0].day, views: best[0].views } : null
	};
}

const plain = (rows: readonly AnalyticsCount[]) =>
	rows.map(({ name, views, visitors }) => ({ name, views, visitors }));

/**
 * Stats from the start of the UTC day days - 1 ago until now (days = 1 is today), compared with
 * the same stretch of time just before it. 'all' covers everything since the first hit, with
 * nothing to compare with.
 */
export async function analyticsStats(
	range: number | 'all',
	table: HitsTable = 'page_hits'
): Promise<AnalyticsStats> {
	await ensureAnalyticsTable();
	const now = new Date();
	const today = new Date(utcDay(now));
	const all = range === 'all';
	let days = all ? 1 : range;
	if (all) {
		const [{ first }] = await sql<{ first: Date | null }[]>`SELECT min(created_at) AS first FROM ${sql(table)}`;
		if (first) days = Math.round((today.getTime() - new Date(utcDay(first)).getTime()) / DAY_MS) + 1;
	}
	const length = days * DAY_MS;
	const span = { from: new Date(today.getTime() - (days - 1) * DAY_MS), to: now };
	const previous = all
		? { from: span.from, to: span.from }
		: { from: new Date(span.from.getTime() - length), to: new Date(now.getTime() - length) };
	const yearSpan = { from: new Date(today.getTime() - 364 * DAY_MS), to: now };

	const unit = days === 1 ? 'hour' : days > 400 ? 'month' : 'day';
	const format = { hour: 'HH24', day: 'YYYY-MM-DD', month: 'YYYY-MM' }[unit];
	const keysFrom = (from: Date) => {
		if (unit === 'hour') return Array.from({ length: 24 }, (_, h) => String(h).padStart(2, '0'));
		if (unit === 'day') return Array.from({ length: days }, (_, i) => utcDay(new Date(from.getTime() + i * DAY_MS)));
		const keys: string[] = [];
		for (let m = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth())); m <= now; m.setUTCMonth(m.getUTCMonth() + 1)) {
			keys.push(utcDay(m).slice(0, 7));
		}
		return keys;
	};

	const [
		hits,
		previousHits,
		visitorRows,
		previousVisitorRows,
		yearRows,
		weekGrid,
		pageRows,
		sectionRows,
		sourceRows,
		referrers,
		landingRows,
		exitRows,
		flowRows,
		depthRows,
		browsers,
		systems,
		screens,
		languages,
		countries,
		allTime
	] = await Promise.all([
		hitBuckets(table, span, format),
		hitBuckets(table, previous, format),
		visitorBuckets(table, span, format),
		visitorBuckets(table, previous, format),
		hitBuckets(table, yearSpan, 'YYYY-MM-DD'),
		week(table, span),
		pages(table, span, previous),
		sections(table, span),
		sources(table, span),
		countBy(table, 'referrer', span, 10),
		landing(table, span),
		exits(table, span),
		flows(table, span),
		depth(table, span),
		countBy(table, 'browser', span, 8),
		countBy(table, 'os', span, 8),
		countBy(table, 'screen', span, 6),
		countBy(table, 'language', span, 10),
		countBy(table, 'country', span, 12),
		records(table)
	]);

	const byKey = <T extends { key: string }>(rows: readonly T[]) => new Map(rows.map((r) => [r.key, r]));
	const hitMap = byKey(hits);
	const previousHitMap = byKey(previousHits);
	const visitorMap = byKey(visitorRows);
	const previousKeys = keysFrom(previous.from);

	const timeline: AnalyticsBucket[] = keysFrom(span.from).map((key, i) => {
		const visitorRow = visitorMap.get(key);
		return {
			label: unit === 'hour' ? `${key}:00` : key,
			views: hitMap.get(key)?.views ?? 0,
			visitors: hitMap.get(key)?.visitors ?? 0,
			previousViews: previousHitMap.get(previousKeys[i])?.views ?? 0,
			previousVisitors: previousHitMap.get(previousKeys[i])?.visitors ?? 0,
			...(visitorRow
				? rates(visitorRow)
				: { pagesPerVisitor: null, bounceRate: null, returningRate: null })
		};
	});

	const yearMap = byKey(yearRows);
	const year: AnalyticsDay[] = Array.from({ length: 365 }, (_, i) => {
		const day = utcDay(new Date(yearSpan.from.getTime() + i * DAY_MS));
		return { day, views: yearMap.get(day)?.views ?? 0, visitors: yearMap.get(day)?.visitors ?? 0 };
	});

	return {
		days,
		all,
		unit,
		current: totals([...visitorRows]),
		previous: totals([...previousVisitorRows]),
		timeline,
		week: weekGrid,
		year,
		pages: pageRows.map(({ name, title, views, visitors, previous }) => ({
			name,
			title,
			views,
			visitors,
			previous
		})),
		sections: sectionRows,
		sources: sourceRows,
		referrers: plain(referrers),
		landing: plain(landingRows),
		exits: plain(exitRows),
		flows: flowRows.map(({ from, to, count }) => ({ from, to, count })),
		depth: depthRows,
		browsers: plain(browsers),
		systems: plain(systems),
		screens: plain(screens),
		languages: plain(languages).map((row) => ({ ...row, name: languageName(row.name) })),
		countries: plain(countries).map((row) => ({ ...row, name: countryName(row.name) })),
		records: allTime
	};
}

export async function analyticsLive(table: HitsTable = 'page_hits'): Promise<AnalyticsLive> {
	await ensureAnalyticsTable();
	const [active, minuteRows, recent] = await Promise.all([
		sql<{ count: number }[]>`
			SELECT count(DISTINCT visitor)::int AS count
			FROM ${sql(table)} WHERE created_at >= now() - interval '5 minutes'
		`,
		sql<{ ago: number; views: number }[]>`
			SELECT floor(extract(epoch FROM now() - created_at) / 60)::int AS ago, count(*)::int AS views
			FROM ${sql(table)} WHERE created_at >= now() - interval '30 minutes'
			GROUP BY 1
		`,
		sql<
			{
				created_at: Date;
				path: string;
				referrer: string | null;
				browser: string;
				os: string;
				screen: string;
				language: string | null;
				country: string | null;
				entry: boolean;
				is_returning: boolean | null;
			}[]
		>`
			SELECT created_at, path, referrer, browser, os, screen, language, country, entry, is_returning
			FROM ${sql(table)}
			ORDER BY created_at DESC
			LIMIT 12
		`
	]);

	const minutes = Array<number>(30).fill(0);
	for (const row of minuteRows) if (row.ago >= 0 && row.ago < 30) minutes[29 - row.ago] = row.views;

	return {
		active: active[0].count,
		minutes,
		recent: recent.map(
			(r): AnalyticsHit => ({
				at: r.created_at.toISOString(),
				path: r.path,
				referrer: r.referrer,
				browser: r.browser,
				os: r.os,
				screen: r.screen,
				language: r.language ? languageName(r.language) : null,
				country: r.country ? countryName(r.country) : null,
				entry: r.entry,
				returning: r.is_returning
			})
		)
	};
}
