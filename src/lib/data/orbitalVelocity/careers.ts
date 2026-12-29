import type { CareerId, ShipClass } from '$lib/types/orbitalVelocity';
import { specialtyTons } from './cargoGroups';
import { SHIP_RATINGS } from './shipCareers';
import { SHIPS } from './ships';

export interface CareerStat {
	label: string;
	unit?: string;
	value: (ship: ShipClass) => number;
	/** The least a ship needs to be any good at the career. */
	atLeast?: number;
}

export interface Career {
	id: CareerId;
	name: string;
	about: string;
	/** What a pilot spends their time on. */
	plays: string;
	/** What only its ships are good at. These are a draft, and most aren't in the game yet. */
	edge: string;
	/** Whether the edge is in the game, so players can read about it. */
	edgeBuilt?: true;
	/** The missions only it would get: kinds the game has, which any ship can still take, and ideas for new ones. */
	missions: { now: string[]; ideas: string[] };
	/** Where its money comes from, and what it goes to. */
	earn: string;
	spend: string;
	/** What its ships are compared by, the most important first. */
	stats: CareerStat[];
}

const cargo: CareerStat = { label: 'Cargo', unit: 't', value: ({ specs }) => specs.cargo };
const seats: CareerStat = { label: 'Seats', value: ({ specs }) => specs.passengers };
const jumps: CareerStat = { label: 'Jumps', value: ({ specs }) => specs.fuel };
const speed: CareerStat = { label: 'Speed', value: ({ stats }) => stats.maxSpeed };
const guns: CareerStat = { label: 'Guns', value: ({ specs }) => specs.guns };
const turrets: CareerStat = { label: 'Turrets', value: ({ specs }) => specs.turrets };
const shield: CareerStat = { label: 'Shield', value: ({ specs }) => specs.shield };
const hull: CareerStat = { label: 'Hull', value: ({ specs }) => specs.health };

/** The missions every ship would get, whatever its career. */
export const SHARED_MISSIONS = [
	'Deliveries',
	'Passenger trips',
	'Repair crews',
	'Bounties',
	'Surveys',
	'Salvage',
	'Searches',
	'Faction work',
	'Community goals',
	'Stories'
];

/** The ways to make a living, and what each asks of a ship. Every ship's own is in `shipCareers.ts`. */
export const CAREERS: Career[] = [
	{
		id: 'miner',
		name: 'Miner',
		about: 'Breaks up asteroids or fishes, and fills the hold with the catch',
		plays: 'You find a good spot and work it.',
		edge: 'Cracks the richest asteroids.',
		missions: { now: [], ideas: ['Ore orders', 'Fishing orders', 'Clearing rocks'] },
		earn: 'Ore, fish',
		spend: 'Lasers, scoops, rigs',
		stats: [
			{
				label: 'Haul',
				unit: 't',
				value: ({ specs }) =>
					specs.specialty === 'minerals' || specs.specialty === 'fish'
						? specialtyTons(specs)
						: specs.cargo,
				atLeast: 200
			},
			{ label: 'Mounts', value: ({ specs }) => specs.guns + specs.turrets, atLeast: 4 },
			hull
		]
	},
	{
		id: 'trader',
		name: 'Trader',
		about: 'Carries a lot of cargo at once',
		plays: 'You plan routes, watch prices and sell where they’re high.',
		edge: 'Sees prices several jumps away.',
		missions: { now: ['Cargo that changes'], ideas: ['Supply routes'] },
		earn: 'Buying low, selling high',
		spend: 'Goods, hold space',
		stats: [{ ...cargo, atLeast: 60 }, jumps, speed]
	},
	{
		id: 'freight-baron',
		name: 'Freight baron',
		about: 'Moves enough for a whole station in one trip',
		plays: 'You make a few huge hauls instead of many small ones.',
		edge: 'Takes contracts to repair whole stations.',
		missions: { now: [], ideas: ['Station repairs', 'Colony supplies'] },
		earn: 'Bulk goods, contracts',
		spend: 'Goods, escorts',
		stats: [{ ...cargo, atLeast: 900 }, jumps, speed, shield]
	},
	{
		id: 'passengers',
		name: 'Passenger pilot',
		about: 'Takes groups of people places',
		plays: 'You fly from port to port and stay out of fights.',
		edge: 'Carries VIPs, who tip for a calm trip.',
		missions: { now: ['Sightseeing'], ideas: ['VIP trips'] },
		earn: 'Fares, tips',
		spend: 'Cabins, licenses',
		stats: [{ ...seats, atLeast: 30 }, jumps, speed]
	},
	{
		id: 'explorer',
		name: 'Explorer',
		about: 'Goes a long way between ports',
		plays: 'You survey planets and find things far from home.',
		edge: 'Picks up fainter signals and sells what it finds.',
		missions: { now: [], ideas: ['Signal hunts'] },
		earn: 'Surveys, finds',
		spend: 'Probes, fuel',
		stats: [
			{ ...jumps, atLeast: 10 },
			speed,
			{ label: 'Upgrades', unit: 't', value: ({ specs }) => specs.upgradeSpace }
		]
	},
	{
		id: 'runner',
		name: 'Runner',
		about: 'Carries small loads in a hurry, legal or not',
		plays: 'You race the clock and dodge patrols.',
		edge: 'Too fast for a patrol to scan.',
		missions: { now: ['Timed deliveries'], ideas: ['Smuggling', 'Blockade runs'] },
		earn: 'Rush jobs, contraband',
		spend: 'Engines, fines',
		stats: [{ ...speed, atLeast: 600 }, cargo, jumps]
	},
	{
		id: 'fighter-pilot',
		name: 'Fighter pilot',
		about: 'Small, quick ships made for dogfights',
		plays: 'They can’t go far, so you fight close to help.',
		edge: 'Burns no fuel in its afterburner, and gets energy back for each ship it disables.',
		edgeBuilt: true,
		missions: { now: [], ideas: ['Carrier sorties', 'Station defense'] },
		earn: 'Pay for each kill',
		spend: 'Guns, repairs',
		stats: [{ ...speed, atLeast: 460 }, { ...guns, atLeast: 2 }, shield, hull]
	},
	{
		id: 'patrol-captain',
		name: 'Patrol captain',
		about: 'Keeps a system safe',
		plays: 'You fly patrols and fight pirates for the faction that pays.',
		edge: 'Stops and searches ships, and keeps a share of what it seizes.',
		missions: { now: ['Patrols'], ideas: ['Convoy guard', 'Moving seized cargo'] },
		earn: 'Faction pay, seized goods',
		spend: 'Scanners, armor',
		stats: [{ ...speed, atLeast: 300 }, { ...jumps, atLeast: 5 }, turrets, shield, hull, cargo]
	},
	{
		id: 'commander',
		name: 'Commander',
		about: 'Big warships that can take a beating',
		plays: 'You hold the line in large battles.',
		edge: 'Draws fire away from allies.',
		missions: { now: ['Strikes'], ideas: ['Fleet battles'] },
		earn: 'Strike missions',
		spend: 'Turrets, shields',
		stats: [{ ...turrets, atLeast: 4 }, { ...shield, atLeast: 700 }, hull, guns, speed]
	},
	{
		id: 'fleet-captain',
		name: 'Fleet captain',
		about: 'The ship a whole fleet gathers around',
		plays: 'You give the orders and your escorts do a lot of the shooting.',
		edge: 'Leads far more escorts, and takes stations with them.',
		missions: { now: [], ideas: ['Station sieges', 'Blockades', 'Campaigns'] },
		earn: 'Tribute, the biggest battles',
		spend: 'Escorts, licenses',
		stats: [{ ...turrets, atLeast: 6 }, { ...shield, atLeast: 2200 }, hull, cargo, speed]
	}
];

const ratingOf = ({ id }: ShipClass) => SHIP_RATINGS[id] ?? 0;

/** The regular ships built for a career, the best last. Its first stat decides between equal ratings. */
export const careerShips = ({ id, stats: [main] }: Career): ShipClass[] =>
	Object.values(SHIPS)
		.filter(({ career, launchedBy }) => career === id && !launchedBy)
		.sort((a, b) => ratingOf(a) - ratingOf(b) || main.value(a) - main.value(b));

/** Whether a ship has less of something than its career needs. */
export const fallsShort = ({ value, atLeast }: CareerStat, ship: ShipClass): boolean =>
	atLeast !== undefined && value(ship) < atLeast;

/** What a career needs, for labels: "Cargo 60+ t". */
export const careerNeeds = ({ stats }: Career): string =>
	stats
		.filter(({ atLeast }) => atLeast !== undefined)
		.map(
			({ label, unit, atLeast }) =>
				`${label} ${atLeast?.toLocaleString('en-US')}+${unit ? ` ${unit}` : ''}`
		)
		.join(', ');
