import { hashText } from '$lib/orbitalVelocity/random';
import type {
	BehaviorClass,
	BehaviorClassId,
	Leg,
	ShipClass,
	FactionId,
	ShipGroupId
} from '$lib/types/orbitalVelocity';
import { DOCKED_SECONDS, SHIP_GROUPS } from './traffic';

export const DOCK: Leg = { go: 'port', stay: DOCKED_SECONDS };
export const PATROL = { go: 'around', stops: [2, 5], within: [250, 1300] } satisfies Leg;

export const BEHAVIOR_CLASSES: Record<BehaviorClassId, BehaviorClass> = {
	merchant: {
		id: 'merchant',
		name: 'Merchant',
		description:
			'Runs small loads from port to port. Shoots back now and then, but would rather run.',
		temperament: 'trader',
		routine: [DOCK],
		helps: ['supply'],
		show: { ship: 'light-freighter', faction: 'gold' }
	},
	hauler: {
		id: 'hauler',
		name: 'Hauler',
		description: 'Brings big loads in to port. Slow to anger, and always runs.',
		temperament: 'hauler',
		routine: [DOCK],
		helps: ['supply'],
		show: { ship: 'heavy-freighter', faction: 'gold' }
	},
	smuggler: {
		id: 'smuggler',
		name: 'Smuggler',
		description:
			'Has something in the hold it would rather nobody saw, so it goes the long way around anyone who could scan it.',
		temperament: 'trader',
		routine: [DOCK],
		shuns: 850,
		show: { ship: 'blockade-runner', faction: 'gold' }
	},
	passenger: {
		id: 'passenger',
		name: 'Passenger ship',
		description: 'Takes people from port to port and stays out of trouble.',
		temperament: 'civilian',
		routine: [DOCK],
		helps: ['supply'],
		show: { ship: 'petrel', faction: 'gold' }
	},
	cruise: {
		id: 'cruise',
		name: 'Sightseeing cruise',
		description: 'Goes slowly past the bright side of planets and stars so everyone gets a look.',
		temperament: 'civilian',
		routine: [{ go: 'sights', stops: [2, 3], pace: 0.35 }, DOCK],
		show: { ship: 'liner', faction: 'gold' }
	},
	'port-service': {
		id: 'port-service',
		name: 'Port service',
		description: 'Works around a port and heads for it at once.',
		temperament: 'civilian',
		routine: [DOCK],
		helps: ['supply'],
		show: { ship: 'lighter', faction: 'gold' }
	},
	miner: {
		id: 'miner',
		name: 'Miner',
		description:
			'Drifts from rock to rock out in the asteroids, stopping to work, and then takes its ore to port.',
		temperament: 'trader',
		routine: [
			{
				go: 'around',
				rocks: true,
				stops: [4, 8],
				within: [900, 3200],
				hops: [150, 700],
				stay: [8, 22]
			},
			DOCK
		],
		helps: ['supply'],
		show: { ship: 'miner', faction: 'gold' }
	},
	salvager: {
		id: 'salvager',
		name: 'Salvager',
		description:
			'Turns up once a lot of ships have been blown apart and circles the edge of the fight, too shy to get into it. When it’s quiet, it cuts up some of the wrecks and tows others back to port. Once there’s nothing left for it, it wanders off and jumps out. It leaves alone what a pilot is working on.',
		temperament: 'trader',
		routine: [{ go: 'around', stops: [2, 4], within: [900, 3200], stay: [14, 28] }, DOCK],
		helps: ['supply'],
		show: { ship: 'magpie', faction: 'gold' }
	},
	survey: {
		id: 'survey',
		name: 'Survey ship',
		description:
			'Flies far out into deep space, stops to scan what is there with a ping, and moves on.',
		temperament: 'civilian',
		routine: [{ go: 'around', stops: [2, 4], within: [3200, 5600], stay: [14, 28] }, DOCK],
		pings: 'survey',
		helps: ['supply'],
		show: { ship: 'pathfinder', faction: 'gold' }
	},
	patrol: {
		id: 'patrol',
		name: 'Patrol',
		description:
			'Makes its rounds of the system, looks through holds, helps its own and never backs down.',
		temperament: 'warship',
		routine: [PATROL],
		helps: ['defend', 'supply'],
		show: { ship: 'corvette', faction: 'white' }
	},
	navy: {
		id: 'navy',
		name: 'Navy',
		description:
			'The big warships. They make their rounds in force and hold their ground to the end.',
		temperament: 'warship',
		routine: [PATROL],
		helps: ['defend'],
		show: { ship: 'cruiser', faction: 'white' }
	},
	raider: {
		id: 'raider',
		name: 'Raider',
		description:
			'Prowls around the system. Quick to anger, fights in packs and gets out when its hull runs low.',
		temperament: 'raider',
		routine: [PATROL],
		helps: ['defend'],
		show: { ship: 'heavy-fighter', faction: 'pirates' }
	},
	'bounty-hunter': {
		id: 'bounty-hunter',
		name: 'Bounty hunter',
		description:
			'The best there is. Works alone, gets behind its target, stays there, and never gives up.',
		temperament: 'raider',
		fights: { breaks: 0, patience: 90, temper: 0.3 },
		skill: 1.35,
		moves: 'stalk',
		routine: [PATROL],
		show: { ship: 'sextant', faction: 'pirates' }
	},
	rescue: {
		id: 'rescue',
		name: 'Rescue patrol',
		description:
			'Comes out to pilots who are far from everything, asks if they’re all right and shows them the way back.',
		temperament: 'warship',
		routine: [PATROL],
		helps: ['defend', 'supply'],
		seeks: true,
		show: { ship: 'picket', faction: 'white' }
	},
	guardian: {
		id: 'guardian',
		name: 'Guardian',
		description:
			'One of a few captains who turn up out of nowhere to protect a pilot under attack, and leave once it’s over.',
		temperament: 'warship',
		skill: 1.35,
		moves: 'stalk',
		routine: [PATROL],
		helps: ['defend'],
		seeks: true,
		show: { ship: 'corvette' }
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

/** The share of the ships smugglers fly that are smugglers, and of passenger ships that are out to see the sights. */
const SMUGGLERS = 0.5;
const CRUISES = 0.6;

/**
 * How a ship nobody is playing behaves unless it's told otherwise. Goes by its traffic groups, or by
 * its guns and cargo for ships that aren't in any. With its ID it can be one of those that only some
 * ships of a class are, and the same ship always is.
 */
export function behaviorOf(
	ship: ShipClass,
	faction?: FactionId | null,
	id?: string
): BehaviorClassId {
	if ((faction ?? ship.faction) === 'pirates') return 'raider';
	if (ship.escortOf) return 'craft';
	if (ship.portWorkboat) return 'port-service';
	const luck = id === undefined ? 1 : (hashText(`behavior:${id}`) % 100) / 100;
	if (ship.id in SHIP_GROUPS.smugglers.ships && luck < SMUGGLERS) return 'smuggler';
	const grouped = BY_GROUP.find(([id]) => ship.id in SHIP_GROUPS[id].ships);
	if (grouped) return grouped[1] === 'passenger' && luck < CRUISES ? 'cruise' : grouped[1];
	const { guns, turrets, cargo } = ship.specs;
	if (turrets >= 16) return 'navy';
	if (cargo >= 300) return 'hauler';
	if (guns + turrets >= 4 && cargo <= 160) return 'patrol';
	if (ship.stats.length < 75 && guns >= 2 && cargo <= 10) return 'patrol';
	return cargo >= 40 ? 'merchant' : 'passenger';
}
