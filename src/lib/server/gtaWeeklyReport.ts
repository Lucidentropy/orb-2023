import { cacheFetch } from '$lib/server/cacheHandler';

const DAY = 86_400_000;
const HOUR = 3_600_000;
const TRACKER = 'https://www.gtabase.com/gta-online/weekly-update-bonuses-discounts';
const BULLETIN = 'https://rockstarintel.com/category/event-week/feed/';
const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const month = months.map((name) => name + '[a-z]*').join('|');
const range = new RegExp(
	`^\\s*(${month})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:[-–—]|to)\\s*(?:(${month})\\.?\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\b`,
	'i'
);

type Window = { opening: number; reset: number };
type Job = { mission: string; vehicle: string; claimable: boolean; plate?: string };
type Rotation = Window & {
	challenge: string;
	reward: number | null;
	fibFile: string;
	kortzTargets: string[];
	premiumRace: string;
	timeTrial: string;
	hswTimeTrial: string;
	salvage: Job[];
};
const active = (now: number, { opening, reset }: Window) => opening <= now && now < reset;

function windowFrom(text: string, reference: number) {
	const match = range.exec(text);
	if (!match) return null;
	const [, first, firstDay, last = first, lastDay] = match;
	const startMonth = months.indexOf(first.slice(0, 3).toLowerCase());
	const endMonth = months.indexOf(last.slice(0, 3).toLowerCase());
	const year = new Date(reference).getUTCFullYear();
	const openings = [year - 1, year, year + 1]
		.map((y) => Date.UTC(y, startMonth, Number(firstDay), 10))
		.filter((date) => new Date(date).getUTCMonth() === startMonth);
	openings.sort((a, b) => Math.abs(a - reference) - Math.abs(b - reference));
	const opening = openings[0];
	const endYear = new Date(opening).getUTCFullYear() + Number(endMonth < startMonth);
	const end = Date.UTC(endYear, endMonth, Number(lastDay), 10);
	const reset = end + DAY;
	return new Date(end).getUTCMonth() === endMonth && reset > opening && reset - opening <= 42 * DAY
		? { opening, reset }
		: null;
}

function text(html: string) {
	const entities: Record<string, string> = {
		amp: '&',
		apos: "'",
		quot: '"',
		nbsp: ' ',
		ndash: '–',
		mdash: '—',
		rsquo: '’',
		lsquo: '‘',
		ldquo: '“',
		rdquo: '”',
		ouml: 'ö',
		Ouml: 'Ö',
		uuml: 'ü',
		Uuml: 'Ü'
	};
	return html
		.replace(/<[^>]+>/g, ' ')
		.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
			if (!code.startsWith('#')) return entities[code] ?? entity;
			const hex = code[1].toLowerCase() === 'x';
			const value = Number.parseInt(code.slice(hex ? 2 : 1), hex ? 16 : 10);
			return value <= 0x10ffff ? String.fromCodePoint(value) : entity;
		})
		.replace(/\s+/g, ' ')
		.trim();
}

function lines(html: string, pattern = /<li\b[^>]*>([\s\S]*?)<\/li>/gi) {
	return [...html.matchAll(pattern)].map((match) => text(match[1])).filter(Boolean);
}

function sections(html: string) {
	const headings = [...html.matchAll(/<h[2-5]\b[^>]*>([\s\S]*?)<\/h[2-5]>/gi)];
	return headings.map((heading, i) => ({
		title: text(heading[1]).replace(/:$/, ''),
		body: html.slice(heading.index + heading[0].length, headings[i + 1]?.index)
	}));
}

function challenge(text: string) {
	const reward = text.match(/GTA\$\s*([\d,]+)/i);
	return {
		challenge: text
			.replace(/\s+(?:to (?:get|earn|receive)|for|[-–—→])?\s*GTA\$\s*[\d,]+\.?$/i, '')
			.trim(),
		reward: reward ? Number(reward[1].replaceAll(',', '')) : null
	};
}

function salvage(text: string): Job[] {
	return text.split(/\s*\|\s*/).flatMap((row) => {
		const match = row.match(/^([^:]+Robbery):\s*([^()]+?)(?:\s*\(([^)]+)\))?\.?$/i);
		if (!match) return [];
		const [, mission, vehicle, note = ''] = match;
		const plate = note.match(/(?:^|,\s*)([^,]+?) (?:license )?plate\b/i)?.[1];
		return [{ mission, vehicle: vehicle.trim(), claimable: /\bclaimable\b/i.test(note), plate }];
	});
}

function datedLine(line: string, period: Window) {
	const date = range.exec(line);
	const window = windowFrom(line, period.opening);
	if (!date || !window || window.opening < period.opening || window.reset > period.reset)
		return null;
	return { ...window, detail: line.slice(date[0].length).replace(/^\s*:\s*/, '') };
}

function bonusLine(line: string) {
	const match = line.match(/^(\d+(?:\.\d+)?)\s*[x×]\s*GTA\$[^:]*:\s*(.+)$/i);
	return match && Number(match[1]) > 1 ? [{ cash: match[1] + 'x', missions: [match[2]] }] : [];
}

function gunVan(lines: string[]) {
	return lines.flatMap((line) => {
		const match = line.match(/^(Free|\d+% off)([^:]*):\s*(.+)$/i);
		if (!match) return [];
		const [, offer, audience, names] = match;
		const discount = /^free$/i.test(offer) ? 100 : Number.parseInt(offer);
		const member = /GTA\+/i.test(audience);
		return names.split(/,\s*|\s+&\s+/).map((name) => ({
			name: name.trim(),
			discount: member ? null : discount,
			plusDiscount: member ? discount : null
		}));
	});
}

export function parseWeeklyReport(html: string, now: number) {
	const article = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i)?.[1];
	if (!article) return null;
	const headings = sections(article);
	const header = text(article.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '');
	const datedHeader = header.match(/\(([a-z]+ \d{1,2}, \d{4})\)/i)?.[1];
	const reference = Date.parse(
		datedHeader
			? datedHeader + ' 12:00 UTC'
			: (article.match(/<time\b[^>]*datetime="([^"]+)"/i)?.[1] ?? '')
	);
	if (!Number.isFinite(reference)) return null;
	const title = datedHeader
		? (headings.find(({ title }) => /^GTA Online Weekly Update \(/i.test(title))?.title ?? header)
		: header;
	const period = windowFrom(title.split('(')[1] ?? '', reference);
	if (!period || !active(now, period)) return null;

	const body = (name: RegExp) => headings.find(({ title }) => name.test(title))?.body ?? '';
	const bonuses = lines(body(/^Other Bonuses$/i)).flatMap(bonusLine);
	const sales: {
		label: string;
		category: string;
		discount: number;
		value: number;
		memberOnly: boolean;
	}[] = [];
	const showrooms: { type: string; name: string }[] = [];
	for (const [, card] of article.matchAll(
		/<li\b[^>]*class="[^"]*\bgta-bonuses\b[^"]*"[^>]*>([\s\S]*?)<\/li>/gi
	)) {
		const name = text(card.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? '').replace(/^HSW\s+/, '');
		if (!name) continue;
		const field = (name: string) =>
			text(
				card.match(new RegExp('<div class="' + name + '"[^>]*>([\\s\\S]*?)</div>', 'i'))?.[1] ?? ''
			);
		const cash = field('bonus-multiplier cash').toLowerCase();
		if (/^\d+(?:\.\d+)?x$/.test(cash) && Number.parseFloat(cash) > 1)
			bonuses.push({ cash, missions: [name] });
		const offer = field('discounted-price');
		const discount = Number(offer.match(/-?(\d+)%/)?.[1] ?? (/^free\b/i.test(offer) ? 100 : 0));
		const type = field('item-type');
		if (type) showrooms.push({ type, name });
		else if (discount > 0 && discount <= 100) {
			sales.push({
				label: name,
				category: /\/vehicles\//i.test(card) ? 'VEHICLES' : 'UPGRADES',
				discount,
				value: Number(offer.match(/\$([\d,]+)/)?.[1].replaceAll(',', '') ?? 0),
				memberOnly: false
			});
		}
	}

	const weekly = body(/^Weekly Challenges?$/i);
	const challenges = lines(weekly, /<(?:li|p)\b[^>]*>([\s\S]*?)<\/(?:li|p)>/gi);
	const rotations = new Map<number, Rotation>();
	function rotation(window: Window) {
		let entry = rotations.get(window.opening);
		if (!entry) {
			entry = {
				opening: window.opening,
				reset: window.reset,
				challenge: '',
				reward: null,
				fibFile: '',
				kortzTargets: [],
				premiumRace: '',
				timeTrial: '',
				hswTimeTrial: '',
				salvage: []
			};
			rotations.set(window.opening, entry);
		}
		return entry;
	}
	for (const line of challenges) {
		const dated = datedLine(line, period);
		if (dated || challenges.length === 1)
			Object.assign(rotation(dated ?? period), challenge(dated?.detail ?? line));
	}
	for (const line of lines(body(/^Kortz Center Heist Primary Targets$/i))) {
		const dated = datedLine(line, period);
		rotation(dated ?? period).kortzTargets.push(
			...(dated?.detail ?? line)
				.split(/,\s*|\s+&\s+/)
				.map((name) => name.replace(/^[“"]|[”"]$/g, ''))
		);
	}
	for (const line of lines(body(/^Salvage Yard Robberies$/i))) {
		const dated = datedLine(line, period);
		const jobs = salvage(dated?.detail ?? line);
		if (jobs.length) rotation(dated ?? period).salvage.push(...jobs);
	}
	for (const [, block] of body(/^Premium Race.*Trials$/i).matchAll(
		/<li\b[^>]*>([\s\S]*?)<\/li>/gi
	)) {
		const [label, ...trials] = lines(block, /<p\b[^>]*>([\s\S]*?)<\/p>/gi);
		const name = /^HSW/i.test(label)
			? 'hswTimeTrial'
			: /^Time Trial/i.test(label)
				? 'timeTrial'
				: /^Premium Race/i.test(label)
					? 'premiumRace'
					: null;
		if (!name) continue;
		for (const line of trials) {
			const dated = datedLine(line.replace(/^[-–]\s*/, ''), period);
			if (dated || trials.length === 1) rotation(dated ?? period)[name] = dated?.detail ?? line;
		}
	}
	const highlights = lines(article.slice(0, article.indexOf(weekly))).filter((line) =>
		/^(?:Free\s+[^:]+:|Log in to receive|Rockstar Mailing List subscribers:)/i.test(line)
	);
	if (!bonuses.length && !sales.length && !showrooms.length && !rotations.size) return null;
	return {
		...period,
		title:
			title
				.replace(/^GTA Online Weekly Update\s*\([^)]*\)\s*[:,-]?\s*/i, '')
				.replace(/,?\s*Bonuses & Discounts\s*$/i, '')
				.trim() || 'Weekly update',
		url: TRACKER,
		bonuses,
		sales,
		showrooms,
		highlights: [...new Set(highlights)],
		stock: gunVan(lines(body(/^Gun Van (?:Primary )?Discounts$/i))),
		rotations: [...rotations.values()].sort((a, b) => a.opening - b.opening || a.reset - b.reset)
	};
}

export function parseWeeklyBulletin(rss: string, now: number) {
	for (const [, item] of rss.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
		const title = text(item.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '');
		const date = Date.parse(item.match(/<pubDate>([^<]+)<\/pubDate>/i)?.[1] ?? '');
		const period = windowFrom(title.split('(').at(-1) ?? '', date);
		const url = item.match(/<link>(https:\/\/rockstarintel\.com\/[^<]+)<\/link>/i)?.[1];
		const content = item.match(
			/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>/i
		)?.[1];
		if (
			!/^GTA Online Event Week\b/i.test(title) ||
			!period ||
			!active(now, period) ||
			!content ||
			!url
		)
			continue;
		const headings = sections(content);
		const body = (title: RegExp) =>
			headings.find((heading) => title.test(heading.title))?.body ?? '';
		const fib = body(/^FIB Priority File$/i);
		const discounts = headings.flatMap(({ title, body }) => {
			const rate = title.match(/^(\d+)% off$/i);
			return rate ? lines(body).map((label) => ({ label, discount: Number(rate[1]) })) : [];
		});
		const bonuses = lines(body(/^Bonuses$/i)).flatMap((line) =>
			bonusLine(line.replace(/\s+on\s+/i, ': '))
		);
		const simeon = text(
			body(/^Premium Deluxe Motorsport$/i).match(/<strong>([\s\S]*?)<\/strong>/i)?.[1] ?? ''
		);
		const liveries = [
			...simeon.matchAll(/(?:^|,\s*|\s+&\s+)([^,()]+?)\s+\(([^()]+?) livery\)/gi)
		].map(([, vehicle, name]) => ({ vehicle: vehicle.trim(), name }));
		const stock = lines(body(/^Gun Van Contents$/i)).flatMap((line) => {
			const match = line.match(/^(.+?)\s+\((Free|\d+%)(?:,\s*GTA\+\s*(Free|\d+%))?\)/i);
			if (!match) return [];
			const discount = (offer: string) =>
				/^free$/i.test(offer) ? 100 : Number.parseInt(offer, 10);
			return [
				{
					name: match[1],
					discount: discount(match[2]),
					plusDiscount: match[3] ? discount(match[3]) : null
				}
			];
		});
		return {
			...period,
			url,
			bonuses,
			discounts,
			stock,
			liveries,
			fibFile: text(fib.match(/<strong>([\s\S]*?)<\/strong>/i)?.[1] ?? ''),
			prizeObjective:
				text(body(/^Prize Ride Challenge$/i).match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? '').match(
					/\b(place|finish)\b[^.]+?(?=\s+to unlock|\s+to win|\.)/i
				)?.[0] ?? ''
		};
	}
	return null;
}

const retryAfter = new Map<string, number>();
async function published<
	T extends ReturnType<typeof parseWeeklyReport> | ReturnType<typeof parseWeeklyBulletin>
>(url: string, now: number, parse: (html: string, now: number) => T) {
	const report = await cacheFetch(
		'gta',
		['weekly-public-v1', new URL(url).hostname],
		HOUR,
		async () => {
			if ((retryAfter.get(url) ?? 0) > now) throw new Error('Weekly source cooling down');
			retryAfter.set(url, now + 2 * 60_000);
			const response = await fetch(url, { signal: AbortSignal.timeout(4500) });
			if (!response.ok) throw new Error('Weekly source unavailable');
			const parsed = parse(await response.text(), now);
			if (!parsed) throw new Error('No active weekly report');
			return parsed;
		}
	).catch(() => null);
	return report && active(now, report) ? report : null;
}

export function weeklyReports(now: number) {
	return Promise.all([
		published(TRACKER, now, parseWeeklyReport),
		published(BULLETIN, now, parseWeeklyBulletin)
	]);
}
