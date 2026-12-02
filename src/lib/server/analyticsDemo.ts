import { randomBytes } from 'node:crypto';
import { sql } from '$lib/server/db';
import { ensureAnalyticsTable } from '$lib/server/analytics';

// Fills page_hits_demo with a made-up year of visits, for previewing the dashboard in development.

const DAY_MS = 24 * 60 * 60 * 1000;

type Weighted<T> = [T, number][];

const TITLES: Record<string, string> = {
	'/': 'Clan Orb',
	'/wow': 'WoW | Clan Orb',
	'/wow?panel=forever': 'WoW | Clan Orb',
	'/wow/character/area-52/nyx': 'Nyx | Clan Orb',
	'/wow/character/area-52/vex': 'Vex | Clan Orb',
	'/wow/character/illidan/kael': 'Kael | Clan Orb',
	'/tribes': 'Tribes | Clan Orb',
	'/tribes?tab=downloads': 'Tribes | Clan Orb',
	'/gta': 'GTA Online | Clan Orb',
	'/gta/safe-codes': 'Safe Codes | Clan Orb',
	'/gta/vehicles': 'Vehicles | Clan Orb',
	'/freegames': 'Free Games | Clan Orb',
	'/gallery': 'Gallery | Clan Orb',
	'/gallery/deep-rock-galactic': 'Deep Rock Galactic | Clan Orb',
	'/gallery/kenshi': 'Kenshi | Clan Orb',
	'/about': 'About | Clan Orb',
	'/join': 'Join | Clan Orb',
	'/palia': 'Palia | Clan Orb',
	'/elite': 'Elite | Clan Orb',
	'/warframe': 'Warframe | Clan Orb'
};

const NEXT: Record<string, Weighted<string>> = {
	'/': [['/wow', 5], ['/tribes', 4], ['/gta', 3], ['/about', 2], ['/gallery', 2], ['/freegames', 2], ['/join', 1], ['/palia', 1]],
	'/wow': [['/wow/character/area-52/nyx', 4], ['/wow/character/area-52/vex', 3], ['/wow/character/illidan/kael', 2], ['/wow?panel=forever', 2], ['/', 1]],
	'/tribes': [['/tribes?tab=downloads', 5], ['/', 2], ['/about', 1]],
	'/gta': [['/gta/safe-codes', 5], ['/gta/vehicles', 3], ['/', 1]],
	'/gallery': [['/gallery/deep-rock-galactic', 3], ['/gallery/kenshi', 2], ['/', 1]],
	'/about': [['/join', 3], ['/', 2]]
};

const REFERRERS: Weighted<[string | null, string]> = [
	[[null, '/'], 30],
	[[null, '/wow'], 8],
	[['google.com', '/'], 12],
	[['google.com', '/tribes'], 8],
	[['google.com', '/gta/safe-codes'], 7],
	[['reddit.com/r/Tribes', '/tribes'], 7],
	[['discord.com/channels', '/'], 6],
	[['duckduckgo.com', '/tribes'], 3],
	[['bing.com', '/gta'], 3],
	[['tribesnext.com', '/tribes?tab=downloads'], 4],
	[['raider.io/guilds/us/area-52/orb', '/wow'], 3],
	[['youtube.com', '/freegames'], 2],
	[['steamcommunity.com/groups/orb', '/gallery'], 2],
	[['x.com', '/freegames'], 1]
];

const DEVICES: Weighted<[string, string, string]> = [
	[['Chrome', 'Windows', 'Computer'], 30],
	[['Chrome', 'Windows', 'Large monitor'], 12],
	[['Firefox', 'Windows', 'Computer'], 10],
	[['Edge', 'Windows', 'Computer'], 6],
	[['Safari', 'iOS', 'Phone'], 14],
	[['Chrome', 'Android', 'Phone'], 10],
	[['Samsung Internet', 'Android', 'Phone'], 2],
	[['Safari', 'macOS', 'Computer'], 5],
	[['Firefox', 'Linux', 'Large monitor'], 3],
	[['Safari', 'iOS', 'Tablet'], 3],
	[['Opera', 'Windows', 'Computer'], 1]
];

const LANGUAGES: Weighted<string> = [
	['en-US', 50],
	['en-GB', 14],
	['de-DE', 7],
	['en-CA', 5],
	['en-AU', 4],
	['pt-BR', 4],
	['fr-FR', 3],
	['nl-NL', 2],
	['sv-SE', 2],
	['es-ES', 2],
	['pl-PL', 1]
];

const ELSEWHERE: Weighted<string> = [
	['IE', 3],
	['NZ', 3],
	['MX', 2],
	['NO', 2],
	['FI', 2],
	['JP', 1],
	['DK', 1],
	['CH', 1]
];

// Visits by UTC hour: a European evening bump and a bigger American one around 01:00.
const HOURS = [9, 8, 6, 4, 3, 2, 1, 1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 6, 6, 6, 6, 7, 8];

function pick<T>(items: Weighted<T>): T {
	let roll = Math.random() * items.reduce((n, [, w]) => n + w, 0);
	for (const [item, weight] of items) {
		roll -= weight;
		if (roll <= 0) return item;
	}
	return items[items.length - 1][0];
}

function visit(start: Date) {
	const [referrer, entryPath] = pick(REFERRERS);
	const [browser, os, screen] = pick(DEVICES);
	const visitor = randomBytes(16).toString('hex');
	const language = pick(LANGUAGES);
	const country = Math.random() < 0.1 ? pick(ELSEWHERE) : language.slice(3);
	const returning = Math.random() < 0.35;
	const rows = [];
	let path = entryPath;
	let at = start.getTime();
	for (let i = 0; i < 15; i++) {
		rows.push({
			created_at: new Date(at),
			path,
			title: TITLES[path] ?? 'Clan Orb',
			referrer: i === 0 ? referrer : null,
			visitor,
			browser,
			os,
			screen,
			language,
			country,
			entry: i === 0,
			is_returning: returning
		});
		if (Math.random() > (i === 0 ? 0.6 : 0.55)) break;
		path = pick(NEXT[path.split('?')[0]] ?? NEXT['/']);
		at += 15_000 + Math.random() * 180_000;
		if (at > Date.now()) break;
	}
	return rows;
}

function year() {
	const rows = [];
	const today = new Date(new Date().toISOString().slice(0, 10)).getTime();
	const spikes = new Set(Array.from({ length: 6 }, () => Math.floor(Math.random() * 365)));
	for (let d = 364; d >= 0; d--) {
		const day = today - d * DAY_MS;
		const weekday = new Date(day).getUTCDay();
		const growth = 0.6 + ((364 - d) / 364) * 0.8;
		const weekend = weekday === 0 || weekday === 6 ? 1.35 : 1;
		const spike = spikes.has(d) ? 2.5 + Math.random() * 2 : 1;
		const visitors = Math.round(30 * growth * weekend * spike * (0.75 + Math.random() * 0.5));
		for (let v = 0; v < visitors; v++) {
			const hour = pick(HOURS.map((weight, h): [number, number] => [h, weight]));
			const start = new Date(day + hour * 3_600_000 + Math.random() * 3_600_000);
			if (start.getTime() <= Date.now()) rows.push(...visit(start));
		}
	}
	return rows;
}

let seeded: Promise<void> | null = null;

/** Creates and fills page_hits_demo the first time it is needed. */
export function ensureDemoHits(): Promise<void> {
	seeded ??= (async () => {
		await ensureAnalyticsTable();
		await sql`CREATE TABLE IF NOT EXISTS page_hits_demo (LIKE page_hits INCLUDING ALL)`;
		const [{ count }] = await sql<{ count: number }[]>`SELECT count(*)::int AS count FROM page_hits_demo`;
		if (count) return;
		const rows = year();
		for (let i = 0; i < rows.length; i += 2000) {
			await sql`INSERT INTO page_hits_demo ${sql(rows.slice(i, i + 2000))}`;
		}
	})().catch((err) => {
		seeded = null;
		throw err;
	});
	return seeded;
}

/** Adds a visit happening right now, so the live view has something to show. */
export async function addLiveDemoHit(): Promise<void> {
	await ensureDemoHits();
	const rows = visit(new Date(Date.now() - Math.random() * 60_000)).slice(0, 1);
	await sql`INSERT INTO page_hits_demo ${sql(rows)}`;
}
