import type { ShipClass, SizeClassId, SystemObject } from '$lib/types/orbitalVelocity';

/**
 * How big a kind of ship is, and what that means in the game. A ship's class follows from its real
 * length in `shipMeters.ts`, not from how big it's drawn. New sizes go at the end.
 */
export interface SizeClass {
	id: SizeClassId;
	/** What it goes by on mission boards, from A for the smallest. */
	letter: string;
	name: string;
	/** Ships shorter than this in meters, and at least as long as the class before, are in it. */
	below: number;
	/** Whether it lands itself, or sends a shuttle down and stays where it is. */
	lands: 'itself' | 'shuttle';
	/** How far from a place it can start landing, as a share of its own length past the usual reach. */
	landingReach: number;
	/** About how many thrusters a design of this size should have pointing to each side. */
	sideThrusters: number;
	jump: {
		chargeSeconds: number;
		ripplesAhead: boolean;
		/** Whether its ships are heavy enough to keep others close to them from jumping. */
		blocksOthers: boolean;
	};
	/** What the class is for, for the Codex. */
	description: string;
}

export const SIZE_CLASSES: SizeClass[] = [
	{
		id: 'small',
		letter: 'A',
		name: 'Small craft',
		below: 30,
		lands: 'itself',
		landingReach: 0,
		sideThrusters: 0,
		jump: { chargeSeconds: 1.4, ripplesAhead: false, blocksOthers: false },
		description:
			'Shuttles, scouts and fighters. One or two people, quick to turn, and gone in a hit or two.'
	},
	{
		id: 'light',
		letter: 'B',
		name: 'Light',
		below: 70,
		lands: 'itself',
		landingReach: 0,
		sideThrusters: 0,
		jump: { chargeSeconds: 1.4, ripplesAhead: false, blocksOthers: false },
		description: 'Small crewed ships: light freighters, corvettes and fast couriers.'
	},
	{
		id: 'medium',
		letter: 'C',
		name: 'Medium',
		below: 250,
		lands: 'itself',
		landingReach: 0,
		sideThrusters: 1,
		jump: { chargeSeconds: 1.8, ripplesAhead: false, blocksOthers: false },
		description:
			'Freighters, frigates, destroyers and cruisers. Crews of dozens, with retro thrusters.'
	},
	{
		id: 'heavy',
		letter: 'D',
		name: 'Heavy',
		below: 600,
		lands: 'shuttle',
		landingReach: 1,
		sideThrusters: 2,
		jump: { chargeSeconds: 2.4, ripplesAhead: true, blocksOthers: false },
		description:
			'Cruise liners, bulk haulers and battlecruisers: slow to turn, and too big for docks, so they send a shuttle down.'
	},
	{
		id: 'capital',
		letter: 'E',
		name: 'Capital',
		below: 1400,
		lands: 'shuttle',
		landingReach: 1,
		sideThrusters: 4,
		jump: { chargeSeconds: 3.6, ripplesAhead: true, blocksOthers: true },
		description:
			'The centerpiece of a fleet. Too big for docks, so it stays out and sends a shuttle down.'
	},
	{
		id: 'supercapital',
		letter: 'F',
		name: 'Supercapital',
		below: Infinity,
		lands: 'shuttle',
		landingReach: 1,
		sideThrusters: 6,
		jump: { chargeSeconds: 5, ripplesAhead: true, blocksOthers: true },
		description: 'Rare flagships the size of small stations. Most systems only ever see one pass.'
	}
];

/** How long a big ship's shuttle takes to go down or come back up. */
export const SHUTTLE_SECONDS = 2.4;

/** The lengths of the ships in a class, for labels: "30 to 70 m". */
export function classRange({ below }: SizeClass): string {
	const from = SIZE_CLASSES[SIZE_CLASSES.findIndex((other) => other.below === below) - 1]?.below;
	if (!from) return `Under ${below} m`;
	if (below === Infinity) return `${from.toLocaleString('en-US')} m and up`;
	return `${from.toLocaleString('en-US')} to ${below.toLocaleString('en-US')} m`;
}

/** The class of a ship, from its real length. */
export function sizeClassOf({ meters }: Pick<ShipClass, 'meters'>): SizeClass {
	return SIZE_CLASSES.find(({ below }) => meters < below) ?? SIZE_CLASSES.at(-1)!;
}

/** A class with its letter, for labels: "Size A · Small craft". */
export const classLabel = ({ letter, name }: SizeClass) => `Size ${letter} · ${name}`;

export const sizeClassById = (id: SizeClassId) => SIZE_CLASSES.find((other) => other.id === id)!;

/** The label of a class, or of something that's for ships of any size. */
export const classTag = (id: SizeClassId | null) =>
	id ? classLabel(sizeClassById(id)) : 'Any ship';

/** The same without the class's name, for where there's little room. */
export const shortClassTag = (id: SizeClassId | null) =>
	id ? `Size ${sizeClassById(id).letter}` : 'Any ship';

/** Whether a ship is big enough for work meant for a class. */
export const bigEnough = (ship: Pick<ShipClass, 'meters'>, id: SizeClassId) =>
	SIZE_CLASSES.indexOf(sizeClassOf(ship)) >= SIZE_CLASSES.indexOf(sizeClassById(id));

const SIGHT = [1, 1, 0.9, 0.8, 0.7, 0.6];

export const sightAcross = (one: SizeClass, other: SizeClass): number =>
	SIGHT[Math.abs(SIZE_CLASSES.indexOf(one) - SIZE_CLASSES.indexOf(other))];

export const sightBetween = (
	one: Pick<ShipClass, 'meters'>,
	other: Pick<ShipClass, 'meters'>
): number => sightAcross(sizeClassOf(one), sizeClassOf(other));

/** Whether a ship is too big to land, and sends its shuttle down instead. */
export const sendsShuttle = (ship: Pick<ShipClass, 'meters'>) =>
	sizeClassOf(ship).lands === 'shuttle';

/** How far past a port's edge, as a share of its length, a ship that sends a shuttle stops. */
const STAND_OFF = 0.75;

/** How far out ships set down, as a share of a place's radius. Stations are mostly gaps near their edge. */
const LANDING_AREA = { planet: 0.9, station: 0.6, phenomenon: 0 };

/**
 * How far from the middle of a port a ship stops to land there: as soon as all of it is over the
 * port, or well clear if it sends a shuttle. Gateways are entered through the middle.
 */
export function landingRoom(
	ship: Pick<ShipClass, 'stats' | 'meters'>,
	port: Pick<SystemObject, 'kind' | 'radius' | 'gateway'>
): number {
	const { length } = ship.stats;
	if (sendsShuttle(ship)) return port.radius + length * STAND_OFF;
	if (port.gateway) return 0;
	return Math.max(0, port.radius * LANDING_AREA[port.kind] - length / 2);
}
