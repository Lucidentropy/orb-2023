import { cacheFetch } from '$lib/server/cacheHandler';

const HOUR = 3_600_000;
let retryAfter = 0;
let hswRetryAfter = 0;

// RDO.GG's HSW subvariation indices, with start positions from GTAMap.
const hswCourses = [
	{ name: 'East Vinewood', x: 1153.9, y: -277.2 },
	{ name: 'Del Perro Beach', x: -1648.6, y: -954.2 },
	{ name: 'Sandy Shores', x: 1595.9, y: 3895.6 },
	{ name: 'Textile City', x: 457.1, y: -808.3 },
	{ name: 'Ron Alternates', x: 2344.9, y: 2641.1 },
	{ name: 'Terminal', x: 965.9, y: -3130.6 },
	{ name: 'Pacific Bluffs', x: -2298.7, y: 428.2 },
	{ name: 'North Chumash', x: -2007.3, y: 4509.9 }
];

export async function hswTrial(opening: Date, reported: string | null | undefined) {
	const known = hswCourses.find(
		(course) => course.name.toLowerCase() === reported?.trim().toLowerCase()
	);
	if (known) return known;
	const day = opening.toISOString().slice(0, 10);
	return cacheFetch('gta', ['hsw-rotation', day], 12 * HOUR, async () => {
		if (Date.now() < hswRetryAfter) throw new Error('HSW feed cooling down');
		hswRetryAfter = Date.now() + HOUR / 4;
		const origin = 'https://api.rdo.gg';
		const index = JSON.parse(await read(origin + '/tunables/gta/pcrosalt/all.json'));
		const url = index.latest?.url;
		if (
			index.latest?.date !== day ||
			typeof url !== 'string' ||
			!/^\/tunables\/gta\/pcrosalt\/[A-F0-9]{40}\.json$/i.test(url)
		) {
			throw new Error('Current HSW snapshot unavailable');
		}
		const snapshot = JSON.parse(await read(origin + url));
		const id = snapshot.contents?.tunables?.BASE_GLOBALS?.HSW_TIME_TRIAL_SUBVARIATION;
		if (id === -1) return null;
		const course = hswCourses[id];
		if (!Number.isInteger(id) || !course) throw new Error('Unknown HSW trial');
		return course;
	}).catch(() => null);
}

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

function showroomPrices(html: string) {
	const start = html.search(/(?:Luxury Autos|Premium Deluxe Motorsport)\s*:\s*<\/strong>/i);
	const finish = html.indexOf('Contrats disponibles dans la casse', start);
	const section = start < 0 ? '' : html.slice(start, finish > start ? finish : start + 30_000);
	const prices: Record<string, number> = {};
	for (const row of section.matchAll(
		/<li\b[^>]*>\s*<strong>((?:(?!<\/strong>)[\s\S])*)<\/strong>\s*(?:&#8211;|&ndash;|–)\s*([\d,\s\u00a0]+)\s*GTA\$/gi
	)) {
		const price = Number(row[2].replace(/\D/g, ''));
		if (price > 0) prices[plain(row[1]).toLowerCase()] = price;
	}
	return prices;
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
	// Older entries may contain the lineup without all of its parsed prices.
	return cacheFetch('gta', ['weekly-extras', 'v4', day], 12 * HOUR, async () => {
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
		return { url, cars, bonuses, prices: showroomPrices(html) };
	}).catch(() => null);
}
