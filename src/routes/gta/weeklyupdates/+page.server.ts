import { hswTrial, weeklyExtras } from '$lib/server/gtaWeeklyExtras';
import { removed_vehicles } from '$lib/data/gta/removed-vehicles.js';
import { dailyLocations } from '$lib/server/gtaDaily';
import { vehicles } from '$lib/data/gta/gta-db';
import { weeklyReports } from '$lib/server/gtaWeeklyReport';
import { env } from '$env/dynamic/private';
import { cacheFetch, cacheGetStale } from '$lib/server/cacheHandler';
import type { PageServerLoad } from './$types';

const HOUR = 3600000;
const WEEK = 168 * HOUR;
const TTL = 4 * HOUR;
let retryAfter = 0;

type Rotation = {
	meta: { generatedAt: string };
	dailySummary?: {
		timeTrials?: { timeTrial: string; rcTimeTrial: string | null; hswTimeTrial: string | null };
		weeklyChallenge?: string;
		dailyObjectives?: Record<string, string>;
	};
	CASINO?: { podiumVehicle: string };
	LS_CAR_MEET?: {
		prizeRide: string;
		objective: string;
		testRides?: string[];
		premiumTestRide?: string | null;
	};
	salvageYard?: { mission: string; vehicle: string; claimable: boolean }[];
	LUXURY_AUTOS_SHOWROOM?: string[];
	VINEWOOD_CAR_CLUB?: string[] | null;
	gunVan?: Record<string, { name: string; discount: number | null; plusDiscount: number | null }[]>;
	missionBonuses?: { missions: string[]; modifiers: { cash: string } }[];
	sales?: Record<
		string,
		{ key: string; label: string; discount: number; value: number; memberOnly: boolean }[]
	>;
};

// The API timestamps snapshots but doesn't include the event's end date.
function nextReset(timestamp: number) {
	const reset = new Date(timestamp);
	reset.setUTCHours(10, 0, 0, 0);
	reset.setUTCDate(reset.getUTCDate() + ((4 - reset.getUTCDay() + 7) % 7));
	return reset.getTime() + (reset.getTime() <= timestamp ? WEEK : 0);
}

function normalize(data: Rotation, edition: string, reset: number) {
	const challenge = data.dailySummary?.weeklyChallenge?.trim() ?? '';
	const podium = data.CASINO?.podiumVehicle ?? '';
	const prize = data.LS_CAR_MEET?.prizeRide ?? '';
	const bonuses = (data.missionBonuses ?? [])
		.filter((b) => b.missions.length && Number.parseFloat(b.modifiers?.cash) > 1)
		.map((b) => ({
			cash: b.modifiers.cash,
			missions: [...new Set(b.missions)]
		}));
	const sales = Object.entries(data.sales ?? {}).flatMap(([category, items]) =>
		items.map(({ key, label, discount, value, memberOnly }) => ({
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
	);
	if (!challenge && !podium && !prize && !bonuses.length && !sales.length)
		throw new Error('Empty GTA rotation');

	return {
		edition,
		fetched: Date.now(),
		reset,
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
		trials: data.dailySummary?.timeTrials ?? null,
		daily: data.dailySummary?.dailyObjectives ?? {},
		podium,
		prize,
		objective: data.LS_CAR_MEET?.objective ?? '',
		bonuses,
		sales
	};
}

async function fetchRotation(opening: number, reset: number) {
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
				const data: Rotation = await response.json();
				const generated = Date.parse(data.meta.generatedAt);
				if (generated >= opening && generated < reset) return normalize(data, edition, reset);
			} catch {
				// A malformed success response should still allow the other platform to be tried.
			}
		} else if (response && [401, 403, 429].includes(response.status)) {
			break;
		}
	}
	throw new Error('No current GTA rotation');
}

async function weekly(opening: number, reset: number) {
	const key = ['weekly', 'pc-details-v2', String(reset)];
	if (opening !== reset - WEEK) key.push(String(opening));
	return cacheFetch('gta', key, TTL, async () => {
		if (Date.now() < retryAfter) throw new Error('GTA feed cooling down');
		try {
			return await fetchRotation(opening, reset);
		} catch (error) {
			// Keep the last good snapshot intact while limiting requests during outages.
			const now = Date.now();
			retryAfter = now + (now - opening < HOUR ? 2 * 60_000 : HOUR / 4);
			throw error;
		}
	}).catch(() =>
		cacheGetStale<ReturnType<typeof normalize>>('gta', ['weekly', 'pc-details-v2', String(opening)])
	);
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

function gunVanKey(label: string) {
	const key = vehicleKey(label).replace(/[^a-z0-9]/g, '');
	return key === 'elstricker' || key === 'elstricklermilitaryrifle' ? 'elstrickler' : key;
}

const fullVehicleNames = new Map<string, string>();
for (const { Manufacturer, Vehicle } of vehicles) {
	const key = vehicleKey(Vehicle);
	fullVehicleNames.set(key, fullVehicleNames.has(key) ? '' : Manufacturer + ' ' + Vehicle);
}

function vehicleName(name: string) {
	return fullVehicleNames.get(vehicleKey(name)) || name;
}

function bonusKey(name: string) {
	return vehicleKey(name)
		.replace(/[^a-z0-9]+/g, ' ')
		.trim();
}

const bonusNames = new Map([
	['pizza this', 'Pizza Deliveries'],
	['community series jobs', 'Community Series']
]);

function mergeBonuses(...sources: { cash: string; missions: string[] }[][]) {
	const missions = new Map<string, { name: string; cash: string }>();
	for (const [index, bonuses] of sources.entries()) {
		for (const { cash, missions: names } of bonuses) {
			for (const mission of names) {
				const alias = bonusNames.get(bonusKey(mission));
				const name = index === 0 ? mission : (alias ?? mission);
				const key = bonusKey(alias ?? mission);
				const prefix = key === 'snowball deathmatches' ? 'snowball fight' : key;
				if (
					[...missions.keys()].some(
						(existing) => existing === key || (index > 0 && existing.startsWith(prefix + ' '))
					)
				)
					continue;
				missions.set(key, { name, cash });
			}
		}
	}
	const groups = new Map<string, string[]>();
	for (const { cash, name } of missions.values()) {
		const rate = Number.parseFloat(cash) + 'x';
		if (!groups.has(rate)) groups.set(rate, []);
		groups.get(rate)?.push(name);
	}
	return [...groups].map(([cash, missions]) => ({ cash, missions }));
}

export const load: PageServerLoad = async ({ depends, setHeaders }) => {
	depends('gta:weeklyupdates');
	setHeaders({ 'cache-control': 'no-store' });
	const now = Date.now();
	const dailyRequest = dailyLocations();
	const [report, bulletin] = await weeklyReports(now);
	const rotation = report?.rotations.findLast(
		({ opening, reset }) => now >= opening && now < reset
	);
	const publishedWindow = rotation ?? bulletin ?? report;
	const reset = publishedWindow?.reset ?? nextReset(now);
	const opening = publishedWindow?.opening ?? reset - WEEK;
	const [snapshot, { courses: list, ...daily }, supplement] = await Promise.all([
		weekly(opening, reset),
		dailyRequest,
		weeklyExtras(new Date(report?.opening ?? opening))
	]);
	const current = !!publishedWindow || !!supplement || snapshot?.reset === reset;
	const week = current && snapshot?.reset !== reset ? null : snapshot;
	const rooms = (week?.showrooms ?? []).map((room) => ({ ...room }));
	const publishedCars = (type: RegExp) =>
		report?.showrooms
			.filter((car) => type.test(car.type))
			.map((car) => ({ name: vehicleName(car.name), price: null, hsw: false })) ?? [];
	const reportedRooms = [
		{
			title: 'Luxury Autos',
			cars: supplement?.luxury.length ? supplement.luxury : publishedCars(/Luxury Autos/i),
			capacity: 2
		},
		{
			title: 'Premium Deluxe Motorsport · Simeon',
			cars: supplement?.simeon.length
				? supplement.simeon
				: publishedCars(/Premium Deluxe Motorsport/i),
			capacity: 5
		},
		{
			title: 'LS Car Meet test rides',
			cars: supplement?.testRides.some((car) => !car.hsw)
				? supplement.testRides.filter((car) => !car.hsw)
				: publishedCars(/^Test Ride|^Test Track/i),
			capacity: 3
		},
		{
			title: 'Premium test ride',
			cars: supplement?.testRides.some((car) => car.hsw)
				? supplement.testRides.filter((car) => car.hsw)
				: publishedCars(/Premium Test Ride|Hao/i),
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
	const displayedOpening = new Date(current ? opening : (week?.reset ?? reset) - WEEK);
	const trials = [
		['Time trial', rotation?.timeTrial || week?.trials?.timeTrial, 'timeTrials'],
		['RC Bandito', week?.trials?.rcTimeTrial, 'RCBanditoTimeTrials'],
		['HSW', rotation?.hswTimeTrial || week?.trials?.hswTimeTrial, 'hswTimeTrials']
	].flatMap(([title, name, kind]) =>
		name ? [{ title, name, course: list.find((c) => c.kind === kind && c.name === name) }] : []
	);
	const displayedReset = current ? reset : week?.reset;
	if (
		displayedReset &&
		now < displayedReset &&
		!trials.some(
			(trial) => trial.title === 'HSW' && trial.course?.x != null && trial.course?.y != null
		)
	) {
		const courseName = rotation?.hswTimeTrial.split(' to ')[0] || week?.trials?.hswTimeTrial;
		const start = await hswTrial(new Date(opening), courseName);
		if (start) {
			const existing = trials.findIndex((trial) => trial.title === 'HSW');
			const trial = {
				title: 'HSW',
				name: rotation?.hswTimeTrial || start.name,
				course: { ...start, kind: 'hswTimeTrials', parTime: 0 }
			};
			if (existing === -1) trials.push(trial);
			else trials[existing] = trial;
		}
	}
	const sales = week?.sales.slice() ?? [];
	const offers = [
		...(report?.sales ?? []),
		...(bulletin?.discounts ?? []).map(({ label, discount }) => ({
			label,
			discount,
			category: models.has(vehicleKey(vehicleName(label))) ? 'VEHICLES' : 'UPGRADES',
			value: 0,
			memberOnly: false
		}))
	];
	for (const offer of offers) {
		const label = vehicleName(offer.label);
		const offerKey = vehicleKey(label);
		if (
			!sales.some(
				(sale) =>
					vehicleKey(vehicleName(sale.label)) === offerKey &&
					!sale.memberOnly &&
					!sale.category.includes('TRADE PRICE')
			)
		) {
			sales.push({ ...offer, label });
		}
	}
	const stock = new Map((week?.stock ?? []).map((item) => [gunVanKey(item.name), item]));
	for (const item of [...(report?.stock ?? []), ...(bulletin?.stock ?? [])]) {
		const key = gunVanKey(item.name);
		const live = stock.get(key);
		stock.set(key, {
			name: live?.name ?? item.name,
			discount: live?.discount ?? item.discount,
			plusDiscount: live?.plusDiscount ?? item.plusDiscount
		});
	}
	const podium = week?.podium || publishedCars(/Podium Vehicle/i)[0]?.name || '';
	const prize = week?.prize || publishedCars(/Prize Ride/i)[0]?.name || '';
	const scheduledRotations =
		report?.rotations.map((entry) => ({
			...entry,
			fibFile: entry.fibFile || (bulletin?.opening === entry.opening ? bulletin.fibFile : ''),
			salvage: entry.salvage.map((job) => ({ ...job, vehicle: vehicleName(job.vehicle) }))
		})) ?? [];
	return {
		stale: !report && !!week && now - week.fetched >= TTL,
		daily,
		now,
		trials,
		report: report && {
			title: report.title,
			opening: report.opening,
			reset: report.reset,
			highlights: report.highlights,
			url: report.url,
			rotations: scheduledRotations
		},
		bulletinUrl: bulletin?.url,
		fibFile: bulletin?.fibFile,
		week: displayedReset
			? {
					opening: displayedOpening.getTime(),
					reset: displayedReset,
					fetched: week?.fetched ?? now,
					challenge: rotation?.challenge || week?.challenge || '',
					daily: week?.daily ?? {},
					objective: week?.objective || bulletin?.prizeObjective || '',
					podium,
					prize,
					stock: [...stock.values()],
					extrasUrl: supplement?.url,
					bonuses: mergeBonuses(
						week?.bonuses ?? [],
						report?.bonuses ?? [],
						supplement?.bonuses ?? [],
						report?.bonuses.length ? [] : (bulletin?.bonuses ?? [])
					),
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
										livery:
											room.title === 'Premium Deluxe Motorsport · Simeon'
												? bulletin?.liveries.find(({ vehicle }) => vehicleKey(vehicle) === label)
														?.name
												: undefined,
										image: thumbnail(name),
										removed: models.get(label)?.removed
									};
								})
						})),

					podiumImage: thumbnail(podium),
					prizeImage: thumbnail(prize),
					business: sales.filter((s) => !/^(VEHICLE|WEAPON)/.test(s.category)),
					sales: sales
						.filter((s) => s.category.startsWith('VEHICLE'))
						.map((s) => ({ ...s, image: thumbnail(s.label) })),
					weaponSales: sales
						.filter((s) => s.category.startsWith('WEAPON'))
						.map((s) => ({ ...s, image: '' })),
					salvage: (rotation?.salvage.length ? rotation.salvage : (week?.salvage ?? [])).map(
						(job) => ({
							...job,
							vehicle: vehicleName(job.vehicle),
							plate: 'plate' in job && typeof job.plate === 'string' ? job.plate : undefined,
							image: thumbnail(vehicleName(job.vehicle)),
							listPrice: job.claimable
								? (vehicleInfo(vehicleName(job.vehicle))?.listPrice ?? null)
								: null
						})
					)
				}
			: null
	};
};
