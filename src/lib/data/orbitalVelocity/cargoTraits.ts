import type { CargoTrait, GoodId, PilotSave } from '$lib/types/orbitalVelocity';
import { GOODS } from './goods';

/** What some mission cargo does on the way. Shares are per day, of what's left. */
export const CARGO_TRAITS: Record<
	CargoTrait,
	{ label: string; about: string; warning?: boolean; daily?: number; limit?: number }
> = {
	breeds: {
		label: 'Breeds',
		about: 'Grows about 12% a day while there’s room, to twice as much. Pays by the ton',
		daily: 0.12,
		limit: 2
	},
	melts: {
		label: 'Melts',
		about: 'Loses about 10% a day. Pays for what’s left',
		daily: -0.1,
		limit: 0.2
	},
	volatile: {
		label: 'Volatile',
		about: 'Blows up if the hull takes any damage. The shield keeps it safe',
		warning: true
	}
};

/** The share of the ship's hull that volatile cargo takes with it. */
export const VOLATILE_BLAST = 0.5;

export const isTrait = (value: unknown): value is CargoTrait =>
	typeof value === 'string' && Object.hasOwn(CARGO_TRAITS, value);

/** Tons of a cargo after another day, starting from `start` when it came aboard. */
export function tonsNextDay(trait: CargoTrait, tons: number, start: number): number {
	const { daily = 0, limit = 1 } = CARGO_TRAITS[trait];
	if (daily > 0) return Math.max(tons, Math.min(Math.ceil(tons * (1 + daily)), start * limit));
	if (daily < 0) return Math.max(Math.floor(tons * (1 + daily)), Math.ceil(start * limit));
	return tons;
}

/** How old a good in the hold is on average once more of it that's fresh is added. */
export const mixedAge = (held: number, age: number, added: number): number =>
	held + added > 0 ? (held * age) / (held + added) : 0;

/** When a good in the hold turns into something else, in words, or null if it never does. */
export function turnsText(good: GoodId, ages: PilotSave['ages']): string | null {
	const { turns } = GOODS[good];
	if (!turns) return null;
	const left = Math.max(1, Math.ceil(turns.days - (ages[good] ?? 0)));
	return `${turns.label} in ${left === 1 ? '1 day' : `${left} days`}`;
}

/** Seconds as a clock: "4:05". */
export const clockText = (seconds: number): string =>
	`${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
