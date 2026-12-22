import type { FactionId, PilotSave, ShipClassId, SystemObject } from '$lib/types/orbitalVelocity';
import type { HunterSquad } from './hunters';
import { portFaction } from './law';
import { techOf } from './prices';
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
 * Demanding tribute from a port, as in Escape Velocity: it sends its defenders out in waves, and
 * once they're all beaten it pays the pilot every day and never turns them away.
 */
export const TRIBUTE = {
	/** Credits a day for each tech level of the port. */
	perTech: 450,
	/** The lowest combat rating a port takes seriously. */
	rating: 3,
	/** Standing lost with whoever runs it, for demanding and for winning. */
	demand: -15,
	won: -25,
	/** Seconds between one wave going down and the next coming out. */
	between: 6,
	/** The least seconds a wave takes to beat, which the server holds a pilot to. */
	leastWave: 8,
	/** The most ports that pay one pilot. */
	most: 12
};

export const tributeOf = (port: SystemObject): number => techOf(port) * TRIBUTE.perTech;

/** What every port that pays a pilot comes to in a day. */
export const tributeDue = (dominated: string[]): number =>
	dominated.reduce((sum, id) => {
		const port = portNamed(id);
		return port ? sum + tributeOf(port) : sum;
	}, 0);

/** How many waves a port sends before it gives in. */
export const wavesOf = (port: SystemObject): number => 1 + Math.ceil(techOf(port) / 2);

/** Why a port won't hear a demand for tribute, or null if it will. */
export function cantDemand(
	port: SystemObject,
	{ dominated }: Pick<PilotSave, 'dominated'>,
	rating: number
): string | null {
	if (!port.landable || port.gateway) return 'There’s nobody there to pay';
	if (!portFaction(port)) return 'Nobody lives there to pay';
	if (dominated.includes(port.id)) return 'It already pays you';
	if (dominated.length >= TRIBUTE.most) return `No more than ${TRIBUTE.most} ports can pay you`;
	if (rating < TRIBUTE.rating) return 'They laugh, and close the channel';
	return null;
}

const WAVES: { lead: ShipClassId; wing: ShipClassId; count: [number, number] }[] = [
	{ lead: 'gunboat', wing: 'fighter', count: [1, 2] },
	{ lead: 'bailiff', wing: 'picket', count: [2, 2] },
	{ lead: 'corvette', wing: 'heavy-fighter', count: [2, 3] },
	{ lead: 'warden', wing: 'zenith', count: [2, 3] },
	{ lead: 'destroyer', wing: 'corvette', count: [1, 2] },
	{ lead: 'cruiser', wing: 'corvette', count: [2, 3] }
];

/** One wave of a port's defenders: heavier at better defended ports, and heavier as the waves go on. */
export function defendersOf(port: SystemObject, wave: number): HunterSquad {
	const strength = Math.min(WAVES.length - 1, Math.floor((techOf(port) - 1) / 2) + wave);
	const { lead, wing, count } = WAVES[strength];
	return {
		id: `defense-${port.id}-${wave}`,
		leader: { name: `${port.name} Defense`, ship: lead },
		wings: [{ ship: wing, count }],
		callsign: 'Guard'
	};
}

/** A squad a faction sends after a pilot it's hunting, like EV's reinforcement fleets. */
export function patrolSquad(faction: FactionId, rating: number): HunterSquad {
	const { lead, wing, count } = WAVES[Math.max(0, Math.min(WAVES.length - 1, rating - 2))];
	return {
		id: `patrol-${faction}`,
		leader: { name: 'Pursuit Lead', ship: lead },
		wings: [{ ship: wing, count }],
		callsign: 'Pursuit'
	};
}
