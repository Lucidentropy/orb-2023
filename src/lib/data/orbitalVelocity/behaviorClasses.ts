import type {
	BehaviorClass,
	BehaviorClassId,
	Leg,
	ShipClass,
	FactionId,
	ShipGroupId
} from '$lib/types/orbitalVelocity';
import { DOCKED_SECONDS, SHIP_GROUPS } from './traffic';

const DOCK: Leg = { go: 'port', stay: DOCKED_SECONDS };
export const PATROL = { go: 'around', stops: [2, 5], within: [250, 1300] } satisfies Leg;

export const BEHAVIOR_CLASSES: Record<BehaviorClassId, BehaviorClass> = {
	merchant: {
		id: 'merchant',
		name: 'Merchant',
		description:
			'Runs small loads from port to port. Shoots back now and then, but would rather run.',
		temperament: 'trader',
		routine: [DOCK]
	},
	hauler: {
		id: 'hauler',
		name: 'Hauler',
		description: 'Brings big loads in to port. Slow to anger, and always runs.',
		temperament: 'hauler',
		routine: [DOCK]
	},
	passenger: {
		id: 'passenger',
		name: 'Passenger ship',
		description: 'Takes people from port to port and stays out of trouble.',
		temperament: 'civilian',
		routine: [DOCK]
	},
	'port-service': {
		id: 'port-service',
		name: 'Port service',
		description: 'Works around a port and heads for it at once.',
		temperament: 'civilian',
		routine: [DOCK]
	},
	miner: {
		id: 'miner',
		name: 'Miner',
		description: 'Brings ore in to port. Fights for it if pushed.',
		temperament: 'trader',
		routine: [DOCK]
	},
	survey: {
		id: 'survey',
		name: 'Survey ship',
		description: 'Charts systems, stopping at a port on the way through.',
		temperament: 'civilian',
		routine: [DOCK]
	},
	patrol: {
		id: 'patrol',
		name: 'Patrol',
		description: 'Keeps the peace: looks through holds, helps its own and never backs down.',
		temperament: 'warship',
		routine: [DOCK]
	},
	navy: {
		id: 'navy',
		name: 'Navy',
		description: 'The big warships. They hold their ground to the end.',
		temperament: 'warship',
		routine: [DOCK]
	},
	raider: {
		id: 'raider',
		name: 'Raider',
		description: 'Quick to anger, fights in packs and gets out when its hull runs low.',
		temperament: 'raider',
		routine: [DOCK]
	},
	craft: {
		id: 'craft',
		name: 'Carrier craft',
		description: 'Flies for the ship it launched from and fights whatever that fights.',
		temperament: 'warship',
		routine: [DOCK]
	}
};

/** The class of the ships in each traffic group, the first that fits where a ship is in several. */
const BY_GROUP: [ShipGroupId, BehaviorClassId][] = [
	['military-patrols', 'patrol'],
	['capital-fleets', 'navy'],
	['attack-raiders', 'raider'],
	['traders-heavy', 'hauler'],
	['traders-light', 'merchant'],
	['miners', 'miner'],
	['smugglers', 'merchant'],
	['passengers', 'passenger'],
	['explorers', 'survey'],
	['port-services', 'port-service']
];

/**
 * How a ship nobody is playing behaves unless it's told otherwise. Goes by its traffic groups, or by
 * its guns and cargo for ships that aren't in any.
 */
export function behaviorOf(ship: ShipClass, faction?: FactionId | null): BehaviorClassId {
	if ((faction ?? ship.faction) === 'pirates') return 'raider';
	if (ship.escortOf) return 'craft';
	const grouped = BY_GROUP.find(([id]) => ship.id in SHIP_GROUPS[id].ships);
	if (grouped) return grouped[1];
	const { guns, turrets, cargo } = ship.specs;
	if (turrets >= 16) return 'navy';
	if (cargo >= 300) return 'hauler';
	if (guns + turrets >= 4 && cargo <= 160) return 'patrol';
	if (ship.stats.length < 75 && guns >= 2 && cargo <= 10) return 'patrol';
	return cargo >= 40 ? 'merchant' : 'passenger';
}
