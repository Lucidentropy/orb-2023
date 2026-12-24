import type { CountryId } from '$lib/types/orbitalVelocity';

/** The countries a pilot can say they're from. */
export const COUNTRIES: Record<CountryId, { name: string; flag: string }> = {
	us: { name: 'USA', flag: '/images/orbital-velocity/flags/us.svg' },
	mx: { name: 'Mexico', flag: '/images/orbital-velocity/flags/mx.svg' },
	ca: { name: 'Canada', flag: '/images/orbital-velocity/flags/ca.svg' },
	gb: { name: 'UK', flag: '/images/orbital-velocity/flags/gb.svg' }
};

export const COUNTRY_IDS = Object.keys(COUNTRIES) as CountryId[];

/** Seconds a flag takes to swing up, flies for, and takes to drop again. */
export const FLAG = { rises: 0.5, flies: 3.2, drops: 0.35 };
export const FLAG_SECONDS = FLAG.rises + FLAG.flies + FLAG.drops;

export const readCountry = (value: unknown): CountryId | null =>
	COUNTRY_IDS.find((id) => id === value) ?? null;
