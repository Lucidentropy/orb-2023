import { weeklyExtras } from '$lib/server/gtaWeeklyExtras';
import { removed_vehicles } from '$lib/data/gta/removed-vehicles.js';
import { dailyLocations } from '$lib/server/gtaDaily';
import { vehicles } from '$lib/data/gta/gta-db';
import { env } from '$env/dynamic/private';
import { cacheFetch, cacheGetStale } from '$lib/server/cacheHandler';

const HOUR = 3600000;
const TTL = 4 * HOUR;
let retryAfter = 0;

type Rotation = {
	meta: { generatedAt: string };
	dailySummary: {
		timeTrials?: { timeTrial: string; rcTimeTrial: string | null; hswTimeTrial: string | null };
		weeklyChallenge: string;
		dailyObjectives: Record<string, string>;
	};
	CASINO: { podiumVehicle: string };
	LS_CAR_MEET: {
		prizeRide: string;
		objective: string;
		testRides?: string[];
		premiumTestRide?: string | null;
	};
	salvageYard?: { mission: string; vehicle: string; claimable: boolean }[];
	LUXURY_AUTOS_SHOWROOM?: string[];
	VINEWOOD_CAR_CLUB?: string[] | null;
	gunVan?: Record<string, { name: string; discount: number | null; plusDiscount: number | null }[]>;
	missionBonuses: { missions: string[]; modifiers: { cash: string } }[];
	sales: Record<
		string,
		{ key: string; label: string; discount: number; value: number; memberOnly: boolean }[]
	>;
};

// The API timestamps snapshots but doesn't include the event's end date.
function nextReset(timestamp: number) {
	const reset = new Date(timestamp);
	reset.setUTCHours(10, 0, 0, 0);
	reset.setUTCDate(reset.getUTCDate() + ((4 - reset.getUTCDay() + 7) % 7));
	return reset.getTime() + (reset.getTime() <= timestamp ? 168 * HOUR : 0);
}

function normalize(data: Rotation, edition: string) {
	const generated = Date.parse(data.meta.generatedAt);
	const challenge = data.dailySummary.weeklyChallenge;
	if (!Number.isFinite(generated) || typeof challenge !== 'string' || !challenge.trim())
		throw new Error('Incomplete GTA rotation');

	return {
		edition,
		fetched: Date.now(),
		reset: nextReset(generated),
		salvage: data.salvageYard ?? [],
		showrooms: [
			{ title: 'LS Car Meet test rides', cars: data.LS_CAR_MEET?.testRides ?? [] },
			{
				title: 'Premium test ride',
				cars: data.LS_CAR_MEET?.premiumTestRide ? [data.LS_CAR_MEET.premiumTestRide] : []
			},
			{ title: 'Luxury Autos', cars: data.LUXURY_AUTOS_SHOWROOM ?? [] },
			{ title: 'Vinewood Car Club · GTA+', cars: data.VINEWOOD_CAR_CLUB ?? [] }
		].filter((s) => Array.isArray(s.cars) && s.cars.length),
		stock: Object.values(data.gunVan ?? {})
			.flat()
			.filter((item) => item?.name),

		challenge,
		trials: data.dailySummary.timeTrials ?? null,
		daily: data.dailySummary.dailyObjectives ?? {},
		podium: data.CASINO?.podiumVehicle,
		prize: data.LS_CAR_MEET?.prizeRide,
		objective: data.LS_CAR_MEET?.objective,
		bonuses: data.missionBonuses
			.filter((b) => b.missions.length && Number.parseFloat(b.modifiers?.cash) > 1)
			.map((b) => ({ cash: b.modifiers.cash, missions: [...new Set(b.missions)] })),
		sales: Object.entries(data.sales).flatMap(([category, items]) =>
			items.map(({ key, label, discount, value, memberOnly }) => ({
				business: !/^(VEHICLE|WEAPON)/.test(category),
				category:
					category.replaceAll('_', ' ') + (key.includes('TRADE_PRICE') ? ' · TRADE PRICE' : ''),
				label,
				discount,
				value,
				memberOnly
			}))
		)
	};
}

async function fetchRotation() {
	const key = env.GTA_PAGE_API_KEY?.trim();
	if (!key) throw new Error('GTA feed unavailable');

	// The live service accepts Rockstar platform codes instead of the documented "pc".
	for (const [platform, edition] of [
		['pcrosalt', 'PC Enhanced'],
		['pcros', 'PC Legacy']
	]) {
		const response = await fetch('https://thegta.page/api/gta/online/' + platform + '/latest', {
			headers: { Authorization: 'Bearer ' + key },
			signal: AbortSignal.timeout(5000)
		}).catch(() => null);
		if (response?.ok) {
			const rotation = normalize(await response.json(), edition);
			if (rotation.reset > Date.now()) return rotation;
		} else if (response && response.status < 500 && response.status !== 404) {
			break;
		}
	}
	throw new Error('No current GTA rotation');
}

async function weekly() {
	const reset = nextReset(Date.now());
	const week = await cacheFetch('gta', ['weekly', 'pc-details', String(reset)], TTL, async () => {
		if (Date.now() < retryAfter) throw new Error('GTA feed cooling down');
		try {
			return await fetchRotation();
		} catch (error) {
			// Keep the last good snapshot intact while limiting requests during outages.
			retryAfter = Date.now() + HOUR / 4;
			throw error;
		}
	}).catch(() =>
		cacheGetStale<ReturnType<typeof normalize>>('gta', [
			'weekly',
			'pc-details',
			String(reset - 168 * HOUR)
		])
	);

	return {
		week,
		stale: !!week && Date.now() - week.fetched >= TTL,
		expired: !!week && Date.now() >= week.reset
	};
}

const models = new Map(
	vehicles.map((v) => [
		(v.Manufacturer + ' ' + v.Vehicle).toLowerCase(),
		{ model: v['Model IDs']?.split(',')[0], removed: removed_vehicles.includes(v.Vehicle) }
	])
);
function thumbnail(label: string) {
	const model = models.get(label?.toLowerCase())?.model;
	return model && /^[a-z0-9_]+$/i.test(model)
		? 'https://docs-backend.fivem.net/vehicles/' + model + '.webp'
		: '';
}

export async function load() {
	const [rotation, { courses: list, ...daily }, extras] = await Promise.all([
		weekly(),
		dailyLocations(),
		weeklyExtras(new Date(nextReset(Date.now()) - 168 * HOUR))
	]);
	const week = rotation.week;
	const supplement = rotation.expired ? null : extras;
	const rooms = [
		...(week?.showrooms ?? []),
		{ title: 'Premium Deluxe Motorsport · Simeon', cars: supplement?.cars ?? [] }
	];
	// ISO week of the opening Thursday, even when the update continues into January.
	const opening = new Date((week?.reset ?? nextReset(Date.now())) - 168 * HOUR);
	const weekNumber =
		1 + Math.floor((opening.getTime() - Date.UTC(opening.getUTCFullYear(), 0, 1)) / (168 * HOUR));
	const trials = [
		['Time trial', week?.trials?.timeTrial, 'timeTrials'],
		['RC Bandito', week?.trials?.rcTimeTrial, 'RCBanditoTimeTrials'],
		['HSW', week?.trials?.hswTimeTrial, 'hswTimeTrials']
	].flatMap(([title, name, kind]) =>
		name ? [{ title, name, course: list.find((c) => c.kind === kind && c.name === name) }] : []
	);
	const sales =
		week?.sales.map((s) => ({
			...s,
			image: s.category.startsWith('VEHICLE') ? thumbnail(s.label) : ''
		})) ?? [];
	return {
		...rotation,
		daily,
		now: Date.now(),
		trials,
		weekNumber,
		week: week && {
			...week,
			extrasUrl: supplement?.url,
			bonuses: [
				...week.bonuses
					.filter((b) => Number.parseFloat(b.cash) > 1)
					.map((b) => ({ cash: b.cash, missions: b.missions })),
				...(supplement?.bonuses ?? [])
			],
			showrooms: rooms.map((room) => ({
				title: room.title,
				cars: room.cars
					.filter((name) => typeof name === 'string')
					.map((name) => ({
						name,
						image: thumbnail(name),
						removed: models.get(name.toLowerCase())?.removed
					}))
			})),

			podiumImage: thumbnail(week.podium),
			prizeImage: thumbnail(week.prize),
			business: sales.filter((s) => s.business),
			sales: sales.filter((s) => !s.business),
			salvage: week.salvage.map((job) => ({ ...job, image: thumbnail(job.vehicle) }))
		}
	};
}
