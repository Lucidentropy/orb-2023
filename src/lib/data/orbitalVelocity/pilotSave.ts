import type {
	GoodId,
	Mission,
	PilotSave,
	SavedShip,
	ShipClassId,
	ShipStats
} from '$lib/types/orbitalVelocity';
import { GOOD_IDS, isGood, MARKET } from './goods';
import { isObject } from './lookTuning';
import { placeOf } from './missions';
import { effectsOf, fuelCapacityOf, readFit, stockFit } from './outfits';
import { flownStats, isShipClass, SHIPS, STARTING_SHIP } from './ships';
import { findSystem, STARTING_SYSTEM } from './systems';

/** A ship straight from the shipyard. */
export function newShip(shipClass: ShipClassId): SavedShip {
	return { shipClass, stats: {}, ...stockFit(shipClass) };
}

export const NEW_PILOT: PilotSave = {
	system: STARTING_SYSTEM.id,
	landed: null,
	ship: newShip(STARTING_SHIP),
	credits: MARKET.startingCredits,
	cargo: {},
	missions: []
};

/** Reads a saved pilot. Anything missing, or no longer in the game, goes back to how pilots start. */
export function readPilotSave(value: unknown): PilotSave {
	if (!isObject(value)) return NEW_PILOT;
	const system = findSystem(value.system) ?? STARTING_SYSTEM;
	const port = system.objects.find(({ id, landable }) => landable && id === value.landed);
	const { credits } = value;
	return {
		system: system.id,
		landed: port?.id ?? null,
		ship: readShip(value.ship),
		credits:
			typeof credits === 'number' && Number.isFinite(credits)
				? Math.max(0, Math.round(credits))
				: NEW_PILOT.credits,
		cargo: readCargo(value.cargo),
		missions: Array.isArray(value.missions) ? value.missions.flatMap(readMission) : []
	};
}

const wholeTons = (value: unknown) =>
	typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : 0;

function readCargo(value: unknown): PilotSave['cargo'] {
	const cargo: PilotSave['cargo'] = {};
	if (!isObject(value)) return cargo;
	for (const id of GOOD_IDS) {
		const tons = wholeTons(value[id]);
		if (tons) cargo[id] = tons;
	}
	return cargo;
}

const texts = ['id', 'title', 'description', 'done'] as const;

/** A mission is kept as it was taken, as long as where it goes is still in the game. */
function readMission(value: unknown): Mission[] {
	if (!isObject(value) || !isObject(value.from) || !isObject(value.to)) return [];
	if (texts.some((key) => typeof value[key] !== 'string')) return [];
	const place = (v: Record<string, unknown>) =>
		typeof v.system === 'string' && typeof v.port === 'string'
			? { system: v.system, port: v.port }
			: null;
	const [from, to] = [place(value.from), place(value.to)];
	const tons = wholeTons(value.tons);
	const number = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
	const [pay, jumps] = [number(value.pay), number(value.jumps)];
	if (!from || !to || !tons || !isGood(value.good) || pay === null || jumps === null) return [];
	const mission: Mission = {
		...(Object.fromEntries(texts.map((key) => [key, value[key]])) as Record<
			(typeof texts)[number],
			string
		>),
		from,
		to,
		good: value.good as GoodId,
		tons,
		pay: Math.max(0, Math.round(pay)),
		jumps,
		limit: number(value.limit),
		deadline: number(value.deadline)
	};
	return placeOf(mission) ? [mission] : [];
}

function readShip(value: unknown): SavedShip {
	if (!isObject(value) || !isShipClass(value.shipClass)) return NEW_PILOT.ship;
	const given = isObject(value.stats) ? value.stats : {};
	const stats: SavedShip['stats'] = {};
	for (const key of ['maxSpeed', 'acceleration', 'turnRate'] as const) {
		const stat = given[key];
		if (typeof stat === 'number' && Number.isFinite(stat) && stat > 0) stats[key] = stat;
	}
	const fit = readFit(value.shipClass, value) ?? stockFit(value.shipClass);
	const ship: SavedShip = { shipClass: value.shipClass, stats, ...fit };
	const { fuel } = value;
	if (typeof fuel === 'number' && Number.isFinite(fuel))
		ship.fuel = Math.max(0, Math.min(fuelCapacityOf(ship), fuel));
	return ship;
}

/** What a pilot's ship can do: its class's stats, apart from those that are its own. */
export function statsOf(ship: SavedShip): ShipStats {
	const own = { ...SHIPS[ship.shipClass].stats, ...ship.stats };
	const { speed, acceleration, turning } = effectsOf(ship);
	return flownStats(SHIPS[ship.shipClass], {
		...own,
		maxSpeed: own.maxSpeed * (1 + speed),
		acceleration: own.acceleration * (1 + acceleration),
		turnRate: own.turnRate * (1 + turning)
	});
}
