import type { FactionId, PilotSave, ShipClassId, SystemObject } from '$lib/types/orbitalVelocity';
import type { HunterSquad } from './hunters';
import { portFaction, RATINGS } from './law';
import { techOf } from './prices';
import { strengthOf } from './ships';
import { SYSTEMS } from './systems';

let ports: Map<string, SystemObject> | null = null;

/** A port anywhere, by its ID. */
export function portNamed(id: unknown): SystemObject | null {
	ports ??= new Map(
		SYSTEMS.flatMap(({ objects }) =>
			objects.filter(({ landable }) => landable).map((port) => [port.id, port] as const)
		)
	);
	return (typeof id === 'string' && ports.get(id)) || null;
}

/**
 * Demanding tribute from a station, as in Escape Velocity: it sends its defenders out in waves, and
 * once they're all beaten it pays the pilot every day, sells them ships for less and never turns
 * them away. It's meant for pilots who have most of the game behind them.
 */
export const TRIBUTE = {
	/** Credits a day for each tech level of the station, and for each point of strength of its defenders. */
	perTech: 400,
	perStrength: 15,
	/** The combat rating a station takes seriously, by its tech level from 1. */
	ratings: [6, 6, 7, 7, 8, 9, 10],
	/** Standing lost with whoever runs it, for demanding and for winning. */
	demand: -15,
	won: -25,
	/** Seconds between one wave going down and the next coming out. */
	between: 6,
	/** The least seconds a wave takes to beat, which the server holds a pilot to. */
	leastWave: 8,
	/** The most stations that pay one pilot. */
	most: 12
};

interface Wave {
	lead: ShipClassId;
	wings: { ship: ShipClassId; count: number }[];
}

/** What stations send out, weakest first. */
const DEFENDERS: Wave[] = [
	{ lead: 'corvette', wings: [{ ship: 'fighter', count: 3 }] },
	{ lead: 'corvette', wings: [{ ship: 'heavy-fighter', count: 4 }] },
	{ lead: 'warden', wings: [{ ship: 'gunboat', count: 4 }] },
	{ lead: 'destroyer', wings: [{ ship: 'corvette', count: 2 }] },
	{
		lead: 'destroyer',
		wings: [
			{ ship: 'warden', count: 2 },
			{ ship: 'heavy-fighter', count: 2 }
		]
	},
	{ lead: 'cruiser', wings: [{ ship: 'corvette', count: 3 }] },
	{
		lead: 'cruiser',
		wings: [
			{ ship: 'destroyer', count: 2 },
			{ ship: 'gunboat', count: 2 }
		]
	},
	{
		lead: 'battlecruiser',
		wings: [
			{ ship: 'destroyer', count: 2 },
			{ ship: 'warden', count: 2 }
		]
	},
	{ lead: 'battlecruiser', wings: [{ ship: 'cruiser', count: 2 }] }
];

/** The lowest tech level of a station whose last wave is led by a flagship. */
const FLAGSHIP_TECH = 5;
const FLAGSHIPS: Partial<Record<FactionId, ShipClassId>> = {
	blue: 'dreadnought',
	red: 'anvil',
	teal: 'crucible',
	white: 'mantle'
};

/** How many waves a station sends before it gives in. */
export const wavesOf = (port: SystemObject): number => 2 + Math.ceil((techOf(port) * 2) / 3);

/** Who comes out in one wave: heavier at high tech stations, and heavier as the waves go on. */
function waveOf(port: SystemObject, wave: number): Wave {
	const tech = techOf(port);
	const step = Math.min(DEFENDERS.length - 1, Math.floor(tech / 2) + wave);
	if (tech < FLAGSHIP_TECH || wave < wavesOf(port) - 1) return DEFENDERS[step];
	const faction = portFaction(port);
	return {
		lead: (faction && FLAGSHIPS[faction]) || 'nutcracker',
		wings: [{ ship: 'cruiser', count: 2 }]
	};
}

/** What a station's defenders are worth in a fight, all waves together. */
export function defenseOf(port: SystemObject): number {
	let strength = 0;
	for (let wave = 0; wave < wavesOf(port); wave++) {
		const { lead, wings } = waveOf(port, wave);
		strength += wings.reduce(
			(sum, { ship, count }) => sum + strengthOf(ship) * count,
			strengthOf(lead)
		);
	}
	return strength;
}

/** What a station pays a day: more the higher its tech, and the harder its defenders are to beat. */
export const tributeOf = (port: SystemObject): number =>
	Math.round((techOf(port) * TRIBUTE.perTech + defenseOf(port) * TRIBUTE.perStrength) / 100) * 100;

/** What every station that pays a pilot comes to in a day. */
export const tributeDue = (dominated: string[]): number =>
	dominated.reduce((sum, id) => {
		const port = portNamed(id);
		return port ? sum + tributeOf(port) : sum;
	}, 0);

/** The lowest combat rating a station takes seriously. */
export const tributeRating = (port: SystemObject): number => TRIBUTE.ratings[techOf(port) - 1];

/** Why a port won't hear a demand for tribute, or null if it will. */
export function cantDemand(
	port: SystemObject,
	{ dominated }: Pick<PilotSave, 'dominated'>,
	rating: number
): string | null {
	if (port.kind !== 'station') return 'Only stations can be made to pay';
	if (!port.landable || port.gateway) return 'There’s nobody there to pay';
	if (!portFaction(port)) return 'Nobody lives there to pay';
	if (dominated.includes(port.id)) return 'It already pays you';
	if (dominated.length >= TRIBUTE.most) return `No more than ${TRIBUTE.most} stations can pay you`;
	const needed = tributeRating(port);
	if (rating < needed)
		return `They laugh, and close the channel. It takes a combat rating of ${RATINGS[needed].name}`;
	return null;
}

export function defendersOf(port: SystemObject, wave: number): HunterSquad {
	const { lead, wings } = waveOf(port, wave);
	return {
		id: `defense-${port.id}-${wave}`,
		leader: { name: `${port.name} Defense`, ship: lead },
		wings: wings.map(({ ship, count }) => ({ ship, count: [count, count] })),
		callsign: 'Guard'
	};
}

const PATROLS: { lead: ShipClassId; wing: ShipClassId; count: [number, number] }[] = [
	{ lead: 'gunboat', wing: 'fighter', count: [1, 2] },
	{ lead: 'truncheon', wing: 'picket', count: [2, 2] },
	{ lead: 'corvette', wing: 'heavy-fighter', count: [2, 3] },
	{ lead: 'warden', wing: 'gunboat', count: [2, 3] },
	{ lead: 'destroyer', wing: 'corvette', count: [1, 2] },
	{ lead: 'cruiser', wing: 'corvette', count: [2, 3] }
];

/** A squad a faction sends after a pilot it's hunting, like EV's reinforcement fleets. */
export function patrolSquad(faction: FactionId, rating: number): HunterSquad {
	const { lead, wing, count } = PATROLS[Math.max(0, Math.min(PATROLS.length - 1, rating - 2))];
	return {
		id: `patrol-${faction}`,
		leader: { name: 'Pursuit Lead', ship: lead },
		wings: [{ ship: wing, count }],
		callsign: 'Pursuit'
	};
}
