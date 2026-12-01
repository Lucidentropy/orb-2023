import type { AnalyticsCount, AnalyticsStats } from '$lib/types/analytics';

const DAY_MS = 24 * 60 * 60 * 1000;

const PAGES: [string, string, number][] = [
	['/', 'Clan Orb', 40],
	['/tribes', 'Tribes | Clan Orb', 28],
	['/wow', 'WoW | Clan Orb', 24],
	['/gta', 'GTA Online | Clan Orb', 15],
	['/freegames', 'Free Games | Clan Orb', 12],
	['/wow/character/area-52/nyx', 'Nyx | Clan Orb', 8],
	['/gallery', 'Gallery | Clan Orb', 6],
	['/about', 'About | Clan Orb', 5],
	['/gta/safe-codes', 'Safe Codes | Clan Orb', 4],
	['/tribes?tab=downloads', 'Tribes | Clan Orb', 3],
	['/palia', 'Palia | Clan Orb', 2],
	['/elite', 'Elite | Clan Orb', 1]
];

function spread(names: string[], total: number): AnalyticsCount[] {
	let left = total;
	return names.map((name, i) => {
		const visitors = i === names.length - 1 ? left : Math.round(left * (0.45 + Math.random() * 0.2));
		left -= visitors;
		return { name, visitors, views: Math.round(visitors * (1.3 + Math.random())) };
	});
}

/** Made-up stats for previewing the dashboard in development. */
export function demoStats(days: number): AnalyticsStats {
	const today = new Date(new Date().toISOString().slice(0, 10)).getTime();
	const daily = Array.from({ length: days }, (_, i) => {
		const date = new Date(today - (days - 1 - i) * DAY_MS);
		const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6 ? 1.4 : 1;
		const visitors = Math.round((25 + Math.random() * 30) * weekend);
		return { day: date.toISOString().slice(0, 10), visitors, views: Math.round(visitors * (2 + Math.random() * 1.5)) };
	});
	const views = daily.reduce((sum, d) => sum + d.views, 0);
	const visitors = Math.round(daily.reduce((sum, d) => sum + d.visitors, 0) * 0.7);
	const weight = PAGES.reduce((sum, p) => sum + p[2], 0);

	return {
		days,
		views,
		visitors,
		daily,
		pages: PAGES.map(([name, title, w]) => ({
			name,
			title,
			views: Math.round((views * w) / weight),
			visitors: Math.round((visitors * w * 0.8) / weight)
		})),
		referrers: spread(
			['google.com', 'reddit.com/r/Tribes', 'discord.com', 'tribesnext.com', 'duckduckgo.com', 'raider.io'],
			Math.round(visitors * 0.4)
		),
		browsers: spread(['Chrome', 'Firefox', 'Safari', 'Edge', 'Opera'], visitors),
		systems: spread(['Windows', 'iOS', 'Android', 'macOS', 'Linux'], visitors),
		screens: spread(['Computer', 'Phone', 'Large monitor', 'Tablet'], visitors)
	};
}
