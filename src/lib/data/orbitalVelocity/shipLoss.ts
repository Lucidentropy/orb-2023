import type { DamageEntry, DeathReport, ShipLoss } from '$lib/types/orbitalVelocity';
import { isObject } from './lookTuning';

/** How well the internals work once a ship that lost power or was destroyed is back, 0 to 1. Only a port mends them. */
export const WRECKED_INTERNALS = 0.2;
/** The same for a pilot who left in an escape pod. */
export const POD_INTERNALS = 0.7;

export const internalsAfter = (pod: boolean) => (pod ? POD_INTERNALS : WRECKED_INTERNALS);

/** The most sources of damage kept with a lost ship, and the longest any of their names can be. */
export const MOST_SOURCES = 12;
const NAME_LENGTH = 80;

const amount = (value: unknown) =>
	typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
const text = (value: unknown) => (typeof value === 'string' ? value.slice(0, NAME_LENGTH) : '');

function readEntry(value: unknown): DamageEntry[] {
	if (!isObject(value) || !text(value.name)) return [];
	const { name, detail, weapon, shield, hull } = value;
	return [
		{
			name: text(name),
			detail: text(detail),
			weapon: text(weapon),
			shield: amount(shield),
			hull: amount(hull)
		}
	];
}

/** Reads what a pilot's game says destroyed their ship, which only they get to see. */
export function readDeathReport(value: unknown): DeathReport {
	const { killer, shield, hull, entries } = isObject(value) ? value : {};
	return {
		killer: readEntry(killer)[0] ?? null,
		shield: amount(shield),
		hull: amount(hull),
		entries: Array.isArray(entries) ? entries.slice(0, MOST_SOURCES).flatMap(readEntry) : []
	};
}

export function readShipLoss(value: unknown): ShipLoss | null {
	if (!isObject(value)) return null;
	const [x, y] = [value.x, value.y].map((at) =>
		typeof at === 'number' && Number.isFinite(at) ? at : 0
	);
	return { pod: value.pod === true, x, y, report: readDeathReport(value.report) };
}

export const readInternals = (value: unknown): number =>
	typeof value === 'number' && value >= 0 && value <= 1 ? value : 1;
