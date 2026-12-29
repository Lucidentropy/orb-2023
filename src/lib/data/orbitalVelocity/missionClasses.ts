import type { RegionKind, SizeClassId } from '$lib/types/orbitalVelocity';
import type { MissionSquadId } from './missionShips';

export type BoardKind = 'delivery' | 'passengers' | 'repair' | 'bounty' | 'service';

/** Ships a bounty or a patrol can be on, and what each adds to the pay and to standing. */
export interface SquadTier {
	squad: MissionSquadId;
	pay: number;
	favor: number;
}

/** The work a mission board has for one size class of ship, and what it pays. */
export interface ClassWork {
	/** How many offers a board has for the class, not counting jobs for any ship. */
	offers: [number, number];
	/** Pay: a fee, then so much per jump. Cargo and passengers add to it. */
	fee: number;
	perJump: number;
	/** Tons in a delivery. Loads near the low end are more common. */
	tons: [number, number];
	/** How many people travel together, and how common groups of that size are. */
	parties: { share: number; size: [number, number] }[];
	/** How many people a repair crew has. */
	crew: [number, number];
	/** Who a bounty can be on, easiest first. The harder ones come up less often. */
	squads: SquadTier[];
	/** Whether factions hand out dispatches, which a big ship isn't needed for. */
	dispatches: boolean;
	/** How often each kind turns up. Work for a faction is the only kind that pays in standing. */
	kinds: Record<BoardKind, number>;
}

/** What a region's boards have more or less of than usual, in times, and surveys on top. */
export const REGION_WORK: Record<
	RegionKind,
	{ kinds?: Partial<Record<BoardKind, number>>; surveys?: number }
> = {
	core: { kinds: { passengers: 1.5, bounty: 0.6 } },
	maker: { kinds: { delivery: 1.5, repair: 1.5, passengers: 0.6 } },
	military: { kinds: { service: 2.5, bounty: 1.5, passengers: 0.5, delivery: 0.7 } },
	frontier: { kinds: { repair: 2, bounty: 1.2 } },
	lawless: { kinds: { bounty: 2 } },
	science: { kinds: { service: 1.3, bounty: 0.5 }, surveys: 2 },
	farm: { kinds: { delivery: 2, passengers: 0.7, bounty: 0.7 } },
	free: { kinds: { bounty: 1.5, passengers: 1.2 } },
	border: { kinds: { repair: 1.5, bounty: 1.7, passengers: 0.7 }, surveys: 1 }
};

/** Farcall's survey offices, whose boards always have surveys, some of them a long way off. */
export const SURVEY_OFFICES = ['longlisten-observatory', 'secondharvest-observatory'];

/** Sized to the holds, cabins and guns that ships of each class have. */
export const CLASS_WORK: Record<SizeClassId, ClassWork> = {
	small: {
		offers: [3, 5],
		fee: 600,
		perJump: 1100,
		tons: [1, 20],
		parties: [
			{ share: 0.8, size: [1, 6] },
			{ share: 0.2, size: [8, 24] }
		],
		crew: [2, 6],
		squads: [
			{ squad: 'stray', pay: 1500, favor: 3 },
			{ squad: 'loner', pay: 2500, favor: 4 },
			{ squad: 'pair', pay: 5000, favor: 6 },
			{ squad: 'raiders', pay: 8500, favor: 8 }
		],
		dispatches: true,
		kinds: { delivery: 4, passengers: 2.2, repair: 0.9, bounty: 1.3, service: 1.4 }
	},
	light: {
		offers: [3, 4],
		fee: 1500,
		perJump: 2200,
		tons: [15, 100],
		parties: [
			{ share: 0.8, size: [4, 18] },
			{ share: 0.2, size: [20, 90] }
		],
		crew: [4, 9],
		squads: [
			{ squad: 'raiders', pay: 8500, favor: 8 },
			{ squad: 'gang', pay: 15000, favor: 10 },
			{ squad: 'crew', pay: 28000, favor: 14 }
		],
		dispatches: true,
		kinds: { delivery: 4, passengers: 2.2, repair: 0.9, bounty: 1.3, service: 1.4 }
	},
	medium: {
		offers: [2, 4],
		fee: 5000,
		perJump: 5000,
		tons: [80, 400],
		parties: [
			{ share: 0.65, size: [12, 45] },
			{ share: 0.2, size: [50, 80] },
			{ share: 0.15, size: [150, 250] }
		],
		crew: [10, 25],
		squads: [
			{ squad: 'crew', pay: 28000, favor: 14 },
			{ squad: 'company', pay: 60000, favor: 16 },
			{ squad: 'warband', pay: 95000, favor: 18 }
		],
		dispatches: false,
		kinds: { delivery: 4, passengers: 1.8, repair: 0.9, bounty: 1.6, service: 1.2 }
	},
	heavy: {
		offers: [2, 3],
		fee: 12000,
		perJump: 12000,
		tons: [400, 1500],
		parties: [
			{ share: 0.65, size: [40, 110] },
			{ share: 0.25, size: [120, 380] },
			{ share: 0.1, size: [1000, 4000] }
		],
		crew: [25, 45],
		squads: [
			{ squad: 'warband', pay: 95000, favor: 18 },
			{ squad: 'flotilla', pay: 220000, favor: 22 }
		],
		dispatches: false,
		kinds: { delivery: 3.5, passengers: 1, repair: 0.6, bounty: 2, service: 1.2 }
	},
	capital: {
		offers: [1, 2],
		fee: 35000,
		perJump: 30000,
		tons: [300, 700],
		parties: [{ share: 1, size: [90, 250] }],
		crew: [40, 90],
		squads: [
			{ squad: 'flotilla', pay: 220000, favor: 22 },
			{ squad: 'armada', pay: 550000, favor: 28 }
		],
		dispatches: false,
		kinds: { delivery: 2.5, passengers: 1.5, repair: 0.5, bounty: 2.5, service: 1.2 }
	},
	supercapital: {
		offers: [0, 1],
		fee: 100000,
		perJump: 80000,
		tons: [500, 900],
		parties: [{ share: 1, size: [200, 380] }],
		crew: [80, 150],
		squads: [
			{ squad: 'armada', pay: 550000, favor: 0 },
			{ squad: 'grand-fleet', pay: 1200000, favor: 0 }
		],
		dispatches: false,
		kinds: { delivery: 2, passengers: 1, repair: 0, bounty: 3, service: 0 }
	}
};
