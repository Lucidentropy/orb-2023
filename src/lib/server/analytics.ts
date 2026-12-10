import { analyticsPath } from '$lib/analyticsPath';
import { createHash, randomBytes } from 'node:crypto';
import { sql } from '$lib/server/db';
import { cacheGetStale, cacheSet } from '$lib/server/cacheHandler';
import { countryOf } from '$lib/server/geoip';
import type { HitInput } from '$lib/types/analytics';

const DAY_MS = 24 * 60 * 60 * 1000;
const BOT_UA = /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|curl|wget/i;
const LANGUAGE_TAG = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i;

let tableReady: Promise<void> | null = null;

/** Creates the page_hits table on first use, and adds columns added since. */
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
		await sql`ALTER TABLE page_hits ADD COLUMN IF NOT EXISTS language text`;
		await sql`ALTER TABLE page_hits ADD COLUMN IF NOT EXISTS entry boolean NOT NULL DEFAULT false`;
		await sql`ALTER TABLE page_hits ADD COLUMN IF NOT EXISTS is_returning boolean`;
		await sql`ALTER TABLE page_hits ADD COLUMN IF NOT EXISTS country text`;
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
		if (!analyticsPath(url.pathname) || url.host === host) return null;
		return (url.hostname.replace(/^www\./, '') + url.pathname).replace(/\/$/, '').slice(0, 300);
	} catch {
		return null;
	}
}

const languageNames = new Intl.DisplayNames(['en'], { type: 'language' });

/** "en-US" as "English (United States)". */
export function languageName(tag: string): string {
	try {
		return languageNames.of(tag) ?? tag;
	} catch {
		return tag;
	}
}

export async function recordHit(hit: HitInput): Promise<void> {
	const path = analyticsPath(hit.path);
	if (!path || BOT_UA.test(hit.userAgent)) return;
	const language = LANGUAGE_TAG.test(hit.language) ? hit.language.slice(0, 35) : null;
	try {
		await ensureAnalyticsTable();
		const day = new Date().toISOString().slice(0, 10);
		const visitor = createHash('sha256')
			.update(`${await dailySalt(day)}|${hit.ip}|${hit.userAgent}`)
			.digest('hex')
			.slice(0, 32);
		await sql`
			INSERT INTO page_hits (path, title, referrer, visitor, browser, os, screen, language, entry, is_returning, country)
			VALUES (
				${path.slice(0, 500)},
				${hit.title.slice(0, 200)},
				${cleanReferrer(hit.referrer, hit.host)},
				${visitor},
				${browserName(hit.userAgent)},
				${osName(hit.userAgent)},
				${screenSize(hit.width)},
				${language},
				${hit.entry},
				${hit.returning},
				${await countryOf(hit.ip)}
			)
		`;
	} catch (err) {
		console.error('[analytics] recordHit failed:', err);
	}
}
