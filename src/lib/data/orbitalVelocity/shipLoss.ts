import type {
	Attacker,
	DamageEntry,
	DeathReport,
	GameRules,
	PilotSave,
	ShipLoss
} from '$lib/types/orbitalVelocity';
import { isObject } from './lookTuning';
import { shipPrice } from './prices';
import { isNomad, NOMAD } from './shipCareers';
import { isShipClass } from './ships';

/** How well the internals work once a ship that lost power or was destroyed is back, 0 to 1. Only a port mends them. */
export const WRECKED_INTERNALS = 0.2;
/** The same for a pilot who left in an escape pod. */
export const POD_INTERNALS = 0.7;

export const internalsAfter = (pod: boolean) => (pod ? POD_INTERNALS : WRECKED_INTERNALS);

/** What losing a ship took: credits, and tons of trade goods. */
export type LossCost = Pick<ShipLoss, 'fee' | 'tons'>;

/** The share of what a ship like it costs that getting a destroyed one back takes. */
export const LOSS_SHARE = 0.1;

const lossShare = (shipClass: PilotSave['ship']['shipClass']): number =>
	LOSS_SHARE * (isNomad(shipClass) ? NOMAD.pays : 1);

/** What losing a ship takes from its pilot: a share of its price, as far as they can pay it, and the goods in its hold. A quest ship wasn't theirs to pay for. */
export function costOfLoss(
	{ credits, cargo, quest }: Pick<PilotSave, 'credits' | 'cargo'> & Partial<Pick<PilotSave, 'quest'>>,
	shipClass: PilotSave['ship']['shipClass'],
	{ freeLosses }: GameRules
): LossCost {
	if (freeLosses) return { fee: 0, tons: 0 };
	return {
		fee: quest ? 0 : Math.min(credits, Math.round(shipPrice(shipClass) * lossShare(shipClass))),
		tons: Object.values(cargo).reduce((sum, tons) => sum + (tons ?? 0), 0)
	};
}

/** The most sources of damage kept with a lost ship, and the longest any of their names can be. */
export const MOST_SOURCES = 12;
/** The most ships kept with it. */
export const MOST_SHIPS = 40;
const NAME_LENGTH = 80;

const amount = (value: unknown) =>
	typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
const text = (value: unknown) => (typeof value === 'string' ? value.slice(0, NAME_LENGTH) : '');

function readEntry(value: unknown): DamageEntry[] {
	if (!isObject(value) || !text(value.name)) return [];
	const { name, detail, shipClass, weapon, shield, hull } = value;
	return [
		{
			name: text(name),
			detail: text(detail),
			...(isShipClass(shipClass) && { shipClass }),
			weapon: text(weapon),
			shield: amount(shield),
			hull: amount(hull)
		}
	];
}

function readAttacker(value: unknown): Attacker[] {
	if (!isObject(value) || !isShipClass(value.shipClass)) return [];
	return [{ shipClass: value.shipClass, damage: amount(value.damage) }];
}

/** Reads what a pilot's game says destroyed their ship, which only they get to see. */
export function readDeathReport(value: unknown): DeathReport {
	const { killer, shield, hull, overkill, entries, dealt, ships } = isObject(value) ? value : {};
	return {
		killer: readEntry(killer)[0] ?? null,
		shield: amount(shield),
		hull: amount(hull),
		overkill: amount(overkill),
		entries: Array.isArray(entries) ? entries.slice(0, MOST_SOURCES).flatMap(readEntry) : [],
		dealt: amount(dealt),
		ships: Array.isArray(ships) ? ships.slice(0, MOST_SHIPS).flatMap(readAttacker) : []
	};
}

export function readShipLoss(value: unknown): ShipLoss | null {
	if (!isObject(value)) return null;
	const [x, y] = [value.x, value.y].map((at) =>
		typeof at === 'number' && Number.isFinite(at) ? at : 0
	);
	return {
		pod: value.pod === true,
		x,
		y,
		report: readDeathReport(value.report),
		fee: amount(value.fee),
		tons: amount(value.tons)
	};
}

export const readInternals = (value: unknown): number =>
	typeof value === 'number' && value >= 0 && value <= 1 ? value : 1;
