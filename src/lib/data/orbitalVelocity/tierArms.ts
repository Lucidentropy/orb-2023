import type { FactionId, MountKind, OutfitId, ShipClass } from '$lib/types/orbitalVelocity';
import { temperamentOf, type TemperamentId } from './temperaments';

/** What ships of one tier come armed with, from the shipyard or flying for someone else. */
interface TierArms {
	/** The share of its gun hardpoints that are armed, and the most that are. */
	guns: [share: number, most: number];
	turrets: [share: number, most: number];
	/** What they're armed with. The first of each is what the shipyard fits. */
	gun: OutfitId[];
	turret: OutfitId[];
}

/** By tier, from 1. Basic ships come with hardly anything, and the weapons get better as ships go up. */
const TIERS: TierArms[] = [
	{ guns: [1, 1], turrets: [0, 0], gun: ['laser'], turret: ['laser-turret'] },
	{ guns: [0.5, 1], turrets: [0, 0], gun: ['laser', 'autocannon'], turret: ['laser-turret'] },
	{
		guns: [0.5, 2],
		turrets: [0.5, 1],
		gun: ['laser', 'autocannon', 'pulse-laser', 'furnace-cannon'],
		turret: ['laser-turret', 'autocannon-turret']
	},
	{
		guns: [0.6, 4],
		turrets: [0.5, 3],
		gun: [
			'pulse-laser',
			'autocannon',
			'scatter-gun',
			'rotary-cannon',
			'needler',
			'scrambler',
			'corroder',
			'furnace-cannon',
			'slag-gun'
		],
		turret: [
			'laser-turret',
			'autocannon-turret',
			'point-defense',
			'melter-turret',
			'furnace-turret'
		]
	},
	{
		guns: [0.8, 6],
		turrets: [0.75, 8],
		gun: [
			'heavy-laser',
			'mass-driver',
			'corroder',
			'tank-piercer',
			'disruptor',
			'rotary-cannon',
			'ion-cannon',
			'pulse-laser',
			'needler',
			'melter',
			'phase-cannon',
			'slag-gun'
		],
		turret: [
			'autocannon-turret',
			'beam-turret',
			'flak-turret',
			'melter-turret',
			'prism-turret',
			'furnace-turret'
		]
	},
	{
		guns: [1, Infinity],
		turrets: [1, Infinity],
		gun: [
			'plasma-cannon',
			'heavy-laser',
			'lance',
			'mass-driver',
			'phase-cannon',
			'longbow',
			'shadow-rail',
			'disruptor'
		],
		turret: [
			'beam-turret',
			'plasma-turret',
			'flak-turret',
			'ion-turret',
			'missile-turret',
			'prism-turret',
			'helix-turret',
			'phase-turret',
			'breach-turret'
		]
	},
	{
		guns: [1, Infinity],
		turrets: [1, Infinity],
		gun: ['lance', 'plasma-cannon', 'railgun', 'longbow', 'phase-cannon', 'shadow-rail'],
		turret: [
			'plasma-turret',
			'rail-turret',
			'beam-turret',
			'missile-turret',
			'helix-turret',
			'breach-turret',
			'phase-turret',
			'prism-turret',
			'tractor-turret',
			'shadow-turret'
		]
	}
];

/** How much more or less than its tier a ship carries, by what it's for. */
const ROLE: Record<TemperamentId, number> = {
	warship: 1.5,
	raider: 1.2,
	trader: 0.8,
	hauler: 0.6,
	civilian: 0.6
};

export function tierArms(ship: ShipClass): TierArms {
	return TIERS[Math.min(TIERS.length, Math.max(1, Math.round(ship.tier))) - 1];
}

/**
 * How many of a ship's hardpoints of each kind come armed, out of how many it has. Hardpoints come
 * in pairs, so an even number of them gets an even number armed, and never one side of a pair.
 */
export function armedCount(
	ship: ShipClass,
	mount: Exclude<MountKind, 'heavy'>,
	hardpoints: number,
	faction?: FactionId
): number {
	const [share, most] = tierArms(ship)[mount === 'gun' ? 'guns' : 'turrets'];
	if (!share || !hardpoints) return 0;
	const role = ROLE[temperamentOf(ship, faction).id];
	let count = Math.min(
		hardpoints,
		Math.ceil(hardpoints * Math.min(1, share * role)),
		Math.ceil(most * role)
	);
	if (hardpoints % 2 === 0 && count % 2) count += count > 1 ? -1 : 1;
	return count;
}
