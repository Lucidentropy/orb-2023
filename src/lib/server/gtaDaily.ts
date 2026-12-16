import { cacheFetch } from '$lib/server/cacheHandler';
import { env } from '$env/dynamic/private';

const HOUR = 3600000;
const cooldown = new Map<string, number>();
const feeds = [
	['shipwreck', 'Shipwreck', 'shipwreck', 1],
	['gun-van', 'Gun Van', 'gunVans', 1],
	['hidden-caches', 'Underwater caches', 'hiddenCaches', 10],
	['ls-tags', 'LS Tags', 'lsTags', 5],
	['skydives', 'Junk Energy skydives', 'junkEnergySkydives', 10],
	['cayo-daily', 'Cayo Perico', 'cayo', 4]
] as const;

type Point = { x: number; y: number; z: number };
type Spot = { name: string; world?: Point; positionNumber?: number; target?: number[] };
type Feed = {
	status: string;
	dayStartsAtUtc: string;
	dayEndsAtUtc: string;
	items?: Spot[];
	locations?: Spot[];
	location?: Spot;
	categories?: Record<string, { stableIds: string[] }>;
};
type Entry = {
	name: string;
	parTime: number;
	startCoords?: Point;
	coords?: Point;
	group?: string;
	locations?: { coords: Point }[];
};
type Category = { id: string; data: Entry[] };

function guard(id: string) {
	if ((cooldown.get(id) ?? 0) > Date.now()) throw new Error('GTA feed cooling down');
	cooldown.set(id, Date.now() + HOUR / 4);
}

// Only store the pools used to resolve daily IDs, never treat an entire pool as active.
async function catalog() {
	return cacheFetch('gta', ['location-catalog-v2'], 168 * HOUR, async () => {
		const key = env.GTA_PAGE_API_KEY?.trim();
		if (!key) throw new Error('Missing GTA key');
		guard('catalog');
		const res = await fetch('https://thegta.page/api/gta/online/collectables', {
			headers: { Authorization: 'Bearer ' + key },
			signal: AbortSignal.timeout(5000)
		});
		if (!res.ok) throw new Error('Course list unavailable');
		const { categories }: { categories: Category[] } = await res.json();
		const entries = (id: string) => categories.find((c) => c.id === id)?.data ?? [];
		const courses = ['timeTrials', 'RCBanditoTimeTrials', 'hswTimeTrials'].flatMap((kind) =>
			entries(kind).map(({ name, parTime, startCoords, coords }) => {
				const point = startCoords ?? coords;
				return { kind, name, parTime, x: point?.x ?? null, y: point?.y ?? null };
			})
		);
		if (!courses.length) throw new Error('Missing trials');
		const points: Record<string, Point> = {};
		for (const key of ['shipwreck', 'lsTags', 'gunVans', 'buriedStashes']) {
			entries(key).forEach(({ coords }, i) => {
				if (coords) points[key + (i + 1)] = coords;
			});
		}
		for (const group of entries('treasureChests')) {
			group.locations?.forEach(({ coords }, i) => {
				if (group.group) points[group.group + (i + 1)] = coords;
			});
		}
		return { courses, points };
	}).catch(() => null);
}

function islandSpots(feed: Feed, points: Record<string, Point>): Spot[] {
	return Object.values(feed.categories ?? {})
		.flatMap((c) => c.stableIds)
		.map((id) => {
			const match = /^cayo-(?:treasure-chest-(land|underwater)|buried-stash)-(\d+)$/.exec(id);
			if (!match) throw new Error('Unknown island marker');
			const group = match[1] || 'buriedStashes';
			const label =
				group === 'land'
					? 'Land chest'
					: group === 'underwater'
						? 'Underwater chest'
						: 'Buried stash';
			return { name: label + ' #' + Number(match[2]), world: points[group + Number(match[2])] };
		});
}

export async function dailyLocations() {
	const day = new Date(Date.now() - 6 * HOUR).toISOString().slice(0, 10);
	const start = Date.parse(day + 'T06:00:00Z');
	const reference = catalog();
	const groups = await Promise.all(
		feeds.map(async ([id, title, pool, count]) => {
			const spots = await cacheFetch('gta', ['daily-map', id, day], 24 * HOUR, async () => {
				guard(id);
				const response = await fetch('https://gtadb.net/gta-online-map/api/' + id + '.php', {
					signal: AbortSignal.timeout(4000)
				});
				if (!response.ok) throw new Error('Daily feed unavailable');
				const feed: Feed = await response.json();
				const points = (await reference)?.points ?? {};
				const active =
					id === 'cayo-daily'
						? islandSpots(feed, points)
						: (feed.items ?? feed.locations ?? (feed.location ? [feed.location] : []));
				if (
					feed.status !== 'available' ||
					Date.parse(feed.dayStartsAtUtc) !== start ||
					Date.parse(feed.dayEndsAtUtc) !== start + 24 * HOUR ||
					active.length !== count
				)
					throw new Error('Incomplete daily feed');
				return active.map(({ name, world, positionNumber, target }) => {
					const pos = world ?? points[pool + positionNumber];
					if (!pos || ![pos.x, pos.y, pos.z].every(Number.isFinite))
						throw new Error('Missing coordinates');
					// Cross-check numbered pools against the GTADB map projection in case their ordering changes.
					if (
						target &&
						Math.hypot(target[0] - 3756 - pos.x * 0.658, target[1] - 2668 - pos.y * 0.658) > 20
					)
						throw new Error('Position mismatch');
					return { name, x: pos.x, y: pos.y, z: pos.z };
				});
			}).catch(() => []);
			return { title, id, spots };
		})
	);
	return { groups, reset: start + 24 * HOUR, courses: (await reference)?.courses ?? [] };
}
