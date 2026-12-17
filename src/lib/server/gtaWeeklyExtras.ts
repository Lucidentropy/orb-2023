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

function showroomListings(section: string) {
	const rows: { name: string; price: number | null; hsw: boolean }[] = [];
	let depth = 0;
	let start = 0;
	// Vehicle entries can contain their own lists of livery or platform notes.
	for (const tag of section.matchAll(/<\/?(?:ul|li)\b[^>]*>/gi)) {
		switch (tag[0].match(/^<\/?(?:ul|li)/i)?.[0].toLowerCase()) {
			case '<ul':
				depth++;
				break;
			case '</ul':
				if (--depth === 0) return rows;
				break;
			case '<li':
				if (depth === 1) start = tag.index + tag[0].length;
				break;
			case '</li': {
				if (depth !== 1) break;
				const row = section.slice(start, tag.index);
				const heading = row.trimStart().match(/^<strong>([\s\S]*?)<\/strong>/i);
				if (!heading) break;
				const name = plain(heading[1]);
				if (!name || name.length >= 100) break;
				const price = row
					.trimStart()
					.slice(heading[0].length)
					.match(/^\s*(?:&#8211;|&ndash;|–)\s*([\d,\s\u00a0]+)\s*GTA\$/i);
				rows.push({
					name,
					price: price ? Number(price[1].replace(/\D/g, '')) : null,
					hsw: /version améliorée PC/i.test(row)
				});
				break;
			}
		}
	}
	return [];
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
	return cacheFetch('gta', ['weekly-extras', 'v5', day], 12 * HOUR, async () => {
		if (Date.now() < retryAfter) throw new Error('Weekly article cooling down');
		retryAfter = Date.now() + 5 * 60_000;
		const rss = await read('https://rockstaractu.com/feed/');
		// The order of "promos" and "bonus" changes. Only accept this reset's article.
		const url = ['promos-bonus', 'bonus-promos']
			.map((slug) => 'https://rockstaractu.com/gta-online-' + slug + '-semaine-' + date + '/')
			.find((link) => rss.includes('<link>' + link + '</link>'));
		if (!url) throw new Error('No matching weekly article');
		const html = await read(url);
		const luxury = showroomListings(
			html.split(/Luxury Autos\s*:\s*<\/strong>\s*(?=<ul\b)/i)[1] ?? ''
		);
		const simeon = showroomListings(
			html.split(/Premium Deluxe Motorsport\s*:\s*<\/strong>\s*(?=<ul\b)/i)[1] ?? ''
		);
		const testRides = showroomListings(
			html.split(/Véhicules à tester au LS Car Meet/i)[1]?.split(/<h[23]\b/i)[0] ?? ''
		);
		const bonuses = activities(html);
		if (!simeon.length && !luxury.length && !testRides.length && !bonuses.length)
			throw new Error('Unrecognized weekly format');
		return { url, simeon, luxury, testRides, bonuses };
	}).catch(() => null);
}
