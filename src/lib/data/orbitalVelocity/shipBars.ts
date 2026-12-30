import type { ShipClass } from '$lib/types/orbitalVelocity';
import { seatsOn } from './crew';
import { SHIPS } from './ships';

const degrees = (radians: number) => Math.round((radians * 180) / Math.PI);

const ROWS: { label: string; read: (ship: ShipClass) => number; unit?: string }[] = [
	{ label: 'Top speed', read: ({ stats }) => stats.maxSpeed, unit: ' m/s' },
	{ label: 'Acceleration', read: ({ stats }) => stats.acceleration, unit: ' m/s²' },
	{ label: 'Turning', read: ({ stats }) => degrees(stats.turnRate), unit: '°/s' },
	{ label: 'Shield', read: ({ specs }) => specs.shield },
	{ label: 'Hull', read: ({ specs }) => specs.health },
	{ label: 'Cargo', read: ({ specs }) => specs.cargo, unit: ' t' },
	{ label: 'Passengers', read: ({ specs }) => specs.passengers },
	{ label: 'Crew seats', read: ({ id }) => seatsOn(id) },
	{ label: 'Fuel', read: ({ specs }) => specs.fuel },
	{ label: 'Mass', read: ({ specs }) => specs.mass, unit: ' t' },
	{ label: 'Upgrade space', read: ({ specs }) => specs.upgradeSpace, unit: ' t' },
	{ label: 'Guns', read: ({ specs }) => specs.guns },
	{ label: 'Turrets', read: ({ specs }) => specs.turrets },
	{ label: 'Secondaries', read: ({ specs }) => specs.secondaries }
];

/** A ship's numbers for `StatBars`, each against the most any ship has. */
export const shipBars = (ship: ShipClass) =>
	ROWS.map(({ label, read, unit }) => ({
		label,
		value: read(ship),
		most: Math.max(...Object.values(SHIPS).map(read)),
		unit
	}));

/** What a ship has to do with hangar bays, in a few words. */
export const hangarBay = ({ flags }: ShipClass) =>
	flags.canHaveHangarBay ? 'Can carry fighters' : flags.fitsInHangarBay ? 'Fits in one' : 'No';
