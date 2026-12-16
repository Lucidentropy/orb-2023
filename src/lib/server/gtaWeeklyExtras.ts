import { cacheFetch } from '$lib/server/cacheHandler';

const HOUR = 3_600_000;
let retryAfter = 0;

async function read(url: string) {
	const response = await fetch(url, { signal: AbortSignal.timeout(4500) });
	if (!response.ok) throw new Error('Weekly article unavailable');
	return response.text();
}

function plain(html: string) {
	return html
		.replace(/<[^>]+>/g, ' ')
		.replace(/&(?:rsquo|#8217);/g, "'")
		.replace(/&amp;/g, '&')
		.replace(/\s+/g, ' ')
		.trim();
}

// The main API lists mission payouts but misses some freemode and business events.
// Require a known activity heading and an explicit payout phrase in that section.
function activities(html: string) {
	const names = [
		['business du hangar aérien', 'Hangar cargo sales'],
		['opérations des LSA', 'LSA Operations'],
		['sauts en parachute Junk Energy', 'Junk Energy Skydives'],
		['école de pilotage', 'Flight School medals']
	];
	return html.split(/<h[23]\b[^>]*>/i).flatMap((section) => {
		const [heading, body] = section.split(/<\/h[23]>/i);
		if (!body) return [];
		const title = plain(heading);
		const activity = names.find(
			([key]) => title.startsWith('Bonus de gains') && title.includes(key)
		);
		if (!activity) return [];
		const text = plain(body);
		const rates = [
			['2x', /deux fois plus (?:d'argent|de récompenses)|double des gains/i],
			['3x', /trois fois plus (?:d'argent|de récompenses)|triple des gains/i],
			['4x', /quatre fois plus (?:d'argent|de récompenses)|quadruple des récompenses/i]
		] as const;
		const matches = rates.filter(([, pattern]) => pattern.test(text));
		return matches.length === 1 ? [{ cash: matches[0][0], missions: [activity[1]] }] : [];
	});
}

export function weeklyExtras(opening: Date) {
	const day = opening.toISOString().slice(0, 10);
	const month = opening
		.toLocaleString('fr-FR', { month: 'long', timeZone: 'UTC' })
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '');
	const date = [opening.getUTCDate(), month, opening.getUTCFullYear()].join('-');
	return cacheFetch('gta', ['weekly-extras', 'v2', day], 12 * HOUR, async () => {
		if (Date.now() < retryAfter) throw new Error('Weekly article cooling down');
		retryAfter = Date.now() + HOUR / 2;
		const rss = await read('https://rockstaractu.com/feed/');
		// The order of "promos" and "bonus" changes. Only accept this reset's article.
		const url = ['promos-bonus', 'bonus-promos']
			.map((slug) => 'https://rockstaractu.com/gta-online-' + slug + '-semaine-' + date + '/')
			.find((link) => rss.includes('<link>' + link + '</link>'));
		if (!url) throw new Error('No matching weekly article');
		const html = await read(url);
		const list =
			html.match(/Premium Deluxe Motorsport\s*:\s*<\/strong>\s*<ul[^>]*>([\s\S]*?)<\/ul>/i)?.[1] ??
			'';
		const cars = Array.from(list.matchAll(/<li[^>]*>\s*<strong>([\s\S]*?)<\/strong>/gi), (m) =>
			plain(m[1])
		).filter((name) => name.length > 0 && name.length < 100);
		const bonuses = activities(html);
		if (!cars.length && !bonuses.length) throw new Error('Unrecognized weekly format');
		return { url, cars, bonuses };
	}).catch(() => null);
}
