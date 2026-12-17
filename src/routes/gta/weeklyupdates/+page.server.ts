import { hswTrial, weeklyExtras } from '$lib/server/gtaWeeklyExtras';
import { removed_vehicles } from '$lib/data/gta/removed-vehicles.js';
import { dailyLocations } from '$lib/server/gtaDaily';
import { vehicles } from '$lib/data/gta/gta-db';
import { env } from '$env/dynamic/private';
import { cacheFetch, cacheGetStale } from '$lib/server/cacheHandler';
import type { PageServerLoad } from './$types';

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
					category.replaceAll('_', ' ') +
					(key.includes('TRADE_PRICE') || key === 'VEHICLES_HEIST_LAMPADATI_CASCO'
						? ' · TRADE PRICE'
						: ''),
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
			try {
				const rotation = normalize(await response.json(), edition);
				if (rotation.reset > Date.now()) return rotation;
			} catch {
				// A malformed success response should still allow the other platform to be tried.
			}
		} else if (response && response.status < 500 && response.status !== 404) {
			break;
		}
	}
	throw new Error('No current GTA rotation');
}

async function weekly() {
	const reset = nextReset(Date.now());
	const week = await cacheFetch(
		'gta',
		['weekly', 'pc-details-v2', String(reset)],
		TTL,
		async () => {
			if (Date.now() < retryAfter) throw new Error('GTA feed cooling down');
			try {
				return await fetchRotation();
			} catch (error) {
				// Keep the last good snapshot intact while limiting requests during outages.
				const now = Date.now();
				const opening = reset - 168 * HOUR;
				retryAfter = now + (now - opening < HOUR ? 2 * 60_000 : HOUR / 4);
				throw error;
			}
		}
	).catch(() =>
		cacheGetStale<ReturnType<typeof normalize>>('gta', [
			'weekly',
			'pc-details-v2',
			String(reset - 168 * HOUR)
		])
	);

	return {
		week,
		stale: !!week && Date.now() - week.fetched >= TTL,
		expired: !!week && Date.now() >= week.reset
	};
}

function vehicleKey(label: string) {
	return label.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

const models = new Map(
	vehicles.map((v) => [
		vehicleKey(v.Manufacturer + ' ' + v.Vehicle),
		{
			model: v['Model IDs']?.split(',')[0],
			removed: removed_vehicles.includes(v.Vehicle),
			listPrice: Number(v.Cost?.replaceAll(',', '')) || null
		}
	])
);
// Rockstar's internal display name for the Benefactor Stirling GT.
const vehicleAliases = new Map([['benefactor feltzer classic', 'benefactor stirling gt']]);

function vehicleInfo(label: string) {
	const key = label && vehicleKey(label);
	return models.get(vehicleAliases.get(key) ?? key);
}

function thumbnail(label: string) {
	const model = vehicleInfo(label)?.model;
	return model && /^[a-z0-9_]+$/i.test(model)
		? 'https://docs-backend.fivem.net/vehicles/' + model + '.webp'
		: '';
}

export const load: PageServerLoad = async ({ depends, setHeaders }) => {
	depends('gta:weeklyupdates');
	setHeaders({ 'cache-control': 'no-store' });
	const opening = new Date(nextReset(Date.now()) - 168 * HOUR);
	const [rotation, { courses: list, ...daily }, extras] = await Promise.all([
		weekly(),
		dailyLocations(),
		weeklyExtras(opening)
	]);
	const week = rotation.week;
	const supplement = week?.reset === opening.getTime() + 168 * HOUR ? extras : null;
	const rooms = week?.showrooms.map((room) => ({ ...room })) ?? [];
	const reportedRooms = [
		{ title: 'Luxury Autos', cars: supplement?.luxury ?? [], capacity: 2 },
		{ title: 'Premium Deluxe Motorsport · Simeon', cars: supplement?.simeon ?? [], capacity: 5 },
		{
			title: 'LS Car Meet test rides',
			cars: supplement?.testRides.filter((car) => !car.hsw) ?? [],
			capacity: 3
		},
		{
			title: 'Premium test ride',
			cars: supplement?.testRides.filter((car) => car.hsw) ?? [],
			capacity: 1
		}
	];
	for (const { title, cars, capacity } of reportedRooms) {
		const room = rooms.find((candidate) => candidate.title === title);
		if (!cars.length) continue;
		if (!room) rooms.push({ title, cars: cars.map((car) => car.name) });
		else if (room.cars.length < capacity && cars.length >= capacity)
			room.cars = cars.map((car) => car.name);
	}
	// ISO week of the opening Thursday, even when the update continues into January.
	const displayedOpening = new Date((week?.reset ?? nextReset(Date.now())) - 168 * HOUR);
	const weekNumber =
		1 +
		Math.floor(
			(displayedOpening.getTime() - Date.UTC(displayedOpening.getUTCFullYear(), 0, 1)) /
				(168 * HOUR)
		);
	const trials = [
		['Time trial', week?.trials?.timeTrial, 'timeTrials'],
		['RC Bandito', week?.trials?.rcTimeTrial, 'RCBanditoTimeTrials'],
		['HSW', week?.trials?.hswTimeTrial, 'hswTimeTrials']
	].flatMap(([title, name, kind]) =>
		name ? [{ title, name, course: list.find((c) => c.kind === kind && c.name === name) }] : []
	);
	if (
		week &&
		!rotation.expired &&
		!trials.some(
			(trial) => trial.title === 'HSW' && trial.course?.x != null && trial.course?.y != null
		)
	) {
		const start = await hswTrial(opening, week.trials?.hswTimeTrial);
		if (start) {
			const existing = trials.findIndex((trial) => trial.title === 'HSW');
			const trial = {
				title: 'HSW',
				name: start.name,
				course: { ...start, kind: 'hswTimeTrials', parTime: 0 }
			};
			if (existing === -1) trials.push(trial);
			else trials[existing] = trial;
		}
	}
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
			showrooms: rooms
				.filter((room) => room.cars.length)
				.map((room) => ({
					title: room.title,
					cars: room.cars
						.filter((name) => typeof name === 'string')
						.map((name) => {
							const label = vehicleKey(name);
							const listing = reportedRooms
								.find(({ title }) => title === room.title)
								?.cars.find((car) => vehicleKey(car.name) === label);
							return {
								name,
								price: listing?.price ?? null,
								image: thumbnail(name),
								removed: models.get(label)?.removed
							};
						})
				})),

			podiumImage: thumbnail(week.podium),
			prizeImage: thumbnail(week.prize),
			business: sales.filter((s) => s.business),
			sales: sales.filter((s) => s.category.startsWith('VEHICLE')),
			weaponSales: sales.filter((s) => s.category.startsWith('WEAPON')),
			salvage: week.salvage.map((job) => ({
				...job,
				image: thumbnail(job.vehicle),
				listPrice: job.claimable ? (vehicleInfo(job.vehicle)?.listPrice ?? null) : null
			}))
		}
	};
};
