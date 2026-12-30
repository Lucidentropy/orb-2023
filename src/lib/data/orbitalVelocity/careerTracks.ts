import type {
	CareerId,
	CareerReward,
	CareerTask,
	CareerTier,
	CareerTrack,
	FactionId
} from '$lib/types/orbitalVelocity';
import { FACTIONS } from './factions';
import { formatCredits } from './goods';
import { LICENSES } from './prices';
import { OPEN_TIERS } from './shipCareers';

/** The reputation each tier takes, from tier 1. */
export const TIER_REPUTATION = [0, 100, 300, 800, 2000, 5000];
/** Ships from this tier up are to be unlocked. Those before it are for sale to anyone, at any reputation. */
export const UNLOCKED_FROM = OPEN_TIERS + 1;
/** The careers whose pilots are known by their combat rating. */
export const FIGHTING_CAREERS: CareerId[] = [
	'fighter-pilot',
	'patrol-captain',
	'commander',
	'fleet-captain'
];

const standing = (faction: FactionId, level: number) =>
	`+${level} standing with ${FACTIONS[faction].name}`;
const license = (price: number) => `A license for ${formatCredits(price)}`;
const mission = (what: string) => `A mission: ${what}`;

interface Draft {
	/** What the pilot is called at tier 1 and at tier 6. */
	titles: [string, string];
	/** What the pay bonuses are for: "+5% pay for …". */
	pay: string;
	/** The missions that come with tiers 4, 5 and 6. */
	missions: [string, string, string];
	tasks: CareerTask[];
	/** What tiers 4, 5 and 6 take besides reputation. */
	needs: [string | null, string | null, string | null];
}

function track({ titles, pay, missions, tasks, needs }: Draft): CareerTrack {
	const planned = (...texts: string[]): CareerReward[] =>
		texts.map((text) => ({ text, planned: true }));
	const rewards = [
		planned(`Title: ${titles[0]}`),
		planned(`+5% pay for ${pay}`),
		planned('5% off this career’s ships'),
		planned(`New missions: ${missions[0]}`),
		planned(`+10% pay for ${pay}`, `Better missions: ${missions[1]}`),
		planned(`The best missions: ${missions[2]}`, `Title: ${titles[1]}`)
	];
	return {
		tasks,
		tiers: TIER_REPUTATION.map((reputation, i) => ({
			tier: i + 1,
			reputation,
			needs: needs[i + 1 - UNLOCKED_FROM] ?? null,
			rewards: rewards[i]
		}))
	};
}

/** What each career would reward, a draft that only the admin Careers page uses. */
export const CAREER_TRACKS: Record<CareerId, CareerTrack> = {
	nomad: track({
		titles: ['Newcomer', 'Nomad'],
		pay: 'fish and small deliveries',
		missions: ['fishing orders', 'big fish orders', 'the biggest fish orders'],
		tasks: [
			{ name: 'Sell 100 t of fish', points: 10 },
			{ name: 'Finish a delivery', points: 15 }
		],
		needs: [null, null, null]
	}),
	miner: track({
		titles: ['Rock hound', 'Master miner'],
		pay: 'ore',
		missions: ['ore orders', 'big ore orders', 'clearing whole rock fields'],
		tasks: [
			{ name: 'Sell 100 t of ore', points: 10 },
			{ name: 'Break up 10 rocks', points: 5 }
		],
		needs: [null, null, standing('teal', 50)]
	}),
	trader: track({
		titles: ['Peddler', 'Merchant prince'],
		pay: 'cargo deliveries',
		missions: ['supply routes', 'longer supply routes', 'supplying a whole region'],
		tasks: [
			{ name: 'Make 10,000 cr of profit on goods', points: 10 },
			{ name: 'Finish a delivery', points: 15 },
			{ name: 'Sell goods at a new port', points: 25 }
		],
		needs: [null, null, license(1_000_000)]
	}),
	'freight-baron': track({
		titles: ['Hauler', 'Freight baron'],
		pay: 'bulk deliveries',
		missions: ['bulk contracts', 'station repairs', 'supplying new colonies'],
		tasks: [
			{ name: 'Deliver 1,000 t', points: 20 },
			{ name: 'Deliver to a community goal', points: 40 }
		],
		needs: [null, standing('gold', 50), mission('supply a colony')]
	}),
	passengers: track({
		titles: ['Shuttle pilot', 'Cruise captain'],
		pay: 'fares',
		missions: ['VIP trips', 'long VIP trips', 'grand tours'],
		tasks: [
			{ name: 'Drop off passengers', points: 10 },
			{ name: 'Finish a sightseeing tour', points: 25 },
			{ name: 'Make a trip without a scratch', points: 15 }
		],
		needs: [null, standing('white', 50), license(5_000_000)]
	}),
	explorer: track({
		titles: ['Wanderer', 'Pathfinder'],
		pay: 'surveys',
		missions: ['signal hunts', 'surveys past the border', 'expeditions'],
		tasks: [
			{ name: 'Survey a planet', points: 15 },
			{ name: 'Find a signal', points: 20 },
			{ name: 'Visit a new system', points: 10 }
		],
		needs: [null, standing('rose', 50), mission('a long expedition')]
	}),
	freelancer: track({
		titles: ['Errand runner', 'Ghost'],
		pay: 'rush jobs',
		missions: ['smuggling jobs', 'blockade runs', 'jobs nobody else can make in time'],
		tasks: [
			{ name: 'Finish a timed delivery', points: 20 },
			{ name: 'Sell 10 t of contraband', points: 15 },
			{ name: 'Dodge a scan', points: 10 }
		],
		needs: [null, null, `The ${LICENSES['gutter-pass'].name}`]
	}),
	'fighter-pilot': track({
		titles: ['Rookie', 'Ace'],
		pay: 'bounties',
		missions: ['station defense', 'carrier sorties', 'duels with other aces'],
		tasks: [
			{ name: 'Disable a ship', points: 10 },
			{ name: 'Destroy a ship', points: 10 },
			{ name: 'Clear an arena wave', points: 5 }
		],
		needs: [null, standing('blue', 50), 'Clear 10 arena waves']
	}),
	'patrol-captain': track({
		titles: ['Deputy', 'Marshal'],
		pay: 'patrols',
		missions: ['convoy guard', 'moving seized cargo', 'clearing out pirate bases'],
		tasks: [
			{ name: 'Finish a patrol', points: 25 },
			{ name: 'Destroy a pirate', points: 10 },
			{ name: 'Seize contraband', points: 15 }
		],
		needs: [null, standing('blue', 50), standing('blue', 95)]
	}),
	commander: track({
		titles: ['Lieutenant', 'Commander'],
		pay: 'strikes',
		missions: ['strikes with a wing', 'fleet battles', 'major battles'],
		tasks: [
			{ name: 'Finish a strike', points: 30 },
			{ name: 'Destroy a warship', points: 20 },
			{ name: 'Finish a mission for a faction', points: 15 }
		],
		needs: [null, standing('white', 50), mission('a major battle')]
	}),
	'fleet-captain': track({
		titles: ['Flotilla leader', 'Admiral'],
		pay: 'battles and tribute',
		missions: ['blockades', 'station sieges', 'campaigns'],
		tasks: [
			{ name: 'Collect tribute', points: 10 },
			{ name: 'Take a station', points: 100 },
			{ name: 'Win a battle with escorts', points: 30 }
		],
		needs: [standing('blue', 50), standing('blue', 95), mission('lead a siege')]
	})
};

/** The highest tier reached, which takes every tier before it too. `met` has the tiers whose other condition is met. */
export function tierReached({ tiers }: CareerTrack, reputation: number, met: number[]): number {
	const next = tiers.find(
		({ tier, reputation: from, needs }) => reputation < from || (needs && !met.includes(tier))
	);
	return next ? next.tier - 1 : tiers.length;
}

/** How far a reputation is from the tier before to this one, 0 to 1. */
export function towardTier(tier: Pick<CareerTier, 'tier'>, reputation: number): number {
	const to = TIER_REPUTATION[tier.tier - 1];
	const from = TIER_REPUTATION[tier.tier - 2] ?? 0;
	return to ? Math.min(1, Math.max(0, (reputation - from) / (to - from))) : 1;
}
