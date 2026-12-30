import type { CareerId, ShipClass } from '$lib/types/orbitalVelocity';
import { leapOf } from '$lib/orbitalVelocity/leaps';
import { specialtyTons } from './cargoGroups';
import { LEAPS } from './shipCareers';
import { SHIPS, tierOf } from './ships';

export interface CareerStat {
	label: string;
	unit?: string;
	value: (ship: ShipClass) => number;
	/** The least a ship needs to be any good at the career. */
	atLeast?: number;
}

export interface ClassMission {
	name: string;
	/** Who can take it, for missions that are in the game. The rest are ideas. */
	built?: 'class' | 'anyone';
}

export interface Career {
	id: CareerId;
	name: string;
	about: string;
	/** What a pilot spends their time on. */
	plays: string;
	/** What only its ships are good at. These are a draft, and most aren't in the game yet. Nomads have none. */
	edge?: string;
	/** Whether the edge is in the game, so players can read about it. */
	edgeBuilt?: true;
	/** How its ships are built differently, for the Ship classes page. */
	passives?: { name: string; about: string }[];
	/** Its own missions, in two tiers. */
	missions: { tier1: ClassMission[]; tier2: ClassMission[] };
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
		id: 'nomad',
		name: 'Nomad',
		about: 'Small, simple ships that do a bit of everything',
		plays: 'You begin here, and try things out until you find a class you like.',
		missions: {
			tier1: [{ name: 'Fishing orders' }],
			tier2: [{ name: 'Big fish orders' }]
		},
		stats: [cargo, seats, jumps, speed]
	},
	{
		id: 'miner',
		name: 'Miner',
		about: 'Breaks up asteroids and old wrecks, and fills the hold with what’s in them',
		plays: 'You find a good spot and work it, or tow a wreck home.',
		edge: 'Cracks the richest asteroids.',
		missions: {
			tier1: [{ name: 'Ore orders' }],
			tier2: [{ name: 'Clearing rocks' }]
		},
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
		missions: {
			tier1: [{ name: 'Cargo that changes', built: 'anyone' }],
			tier2: [{ name: 'Supply routes' }]
		},
		stats: [{ ...cargo, atLeast: 60 }, jumps, speed]
	},
	{
		id: 'freight-baron',
		name: 'Freight baron',
		about: 'Moves enough for a whole station in one trip',
		plays: 'You make a few huge hauls instead of many small ones.',
		edge: 'Takes contracts too big for any other class.',
		edgeBuilt: true,
		missions: {
			tier1: [
				{ name: 'Planetary resupply', built: 'class' },
				{ name: 'Station repairs', built: 'class' }
			],
			tier2: [{ name: 'New colonies', built: 'class' }]
		},
		stats: [{ ...cargo, atLeast: 4000 }, jumps, speed, shield]
	},
	{
		id: 'passengers',
		name: 'Passenger pilot',
		about: 'Takes groups of people places',
		plays: 'You fly from port to port and stay out of fights.',
		edge: 'Carries VIPs, who tip for a calm trip.',
		missions: {
			tier1: [{ name: 'VIP trips' }, { name: 'Sightseeing', built: 'anyone' }],
			tier2: [{ name: 'Galaxy tours' }]
		},
		stats: [{ ...seats, atLeast: 30 }, jumps, speed]
	},
	{
		id: 'explorer',
		name: 'Explorer',
		about: 'Goes a long way between ports',
		plays: 'You survey planets and find things far from home.',
		edge: 'Picks up fainter signals and sells what it finds.',
		missions: {
			tier1: [{ name: 'Signal hunts' }],
			tier2: [{ name: 'Deep space expeditions' }]
		},
		stats: [
			{ ...jumps, atLeast: 10 },
			speed,
			{ label: 'Upgrades', unit: 't', value: ({ specs }) => specs.upgradeSpace }
		]
	},
	{
		id: 'freelancer',
		name: 'Freelancer',
		about: 'Carries small loads in a hurry, legal or not',
		plays: 'You race the clock and dodge patrols.',
		edge: `Goes ${LEAPS.freelancer} systems in one jump, and the ${SHIPS.azimuth.name} goes ${leapOf(SHIPS.azimuth)}.`,
		edgeBuilt: true,
		missions: {
			tier1: [{ name: 'Timed deliveries', built: 'anyone' }, { name: 'Smuggling' }],
			tier2: [{ name: 'Blockade runs' }]
		},
		stats: [{ ...speed, atLeast: 600 }, cargo, jumps, { label: 'Systems a jump', value: leapOf }]
	},
	{
		id: 'fighter-pilot',
		name: 'Fighter pilot',
		about: 'Small, quick ships made for dogfights',
		plays: 'They can’t go far, so you fight close to help.',
		edge: 'Burns no fuel in its afterburner, and gets energy back for each ship it disables.',
		edgeBuilt: true,
		passives: [
			{
				name: 'Trinity Engine',
				about:
					'Ships with this engine type share shield, afterburner, and weapon power. More damage for higher risk.'
			}
		],
		missions: {
			tier1: [{ name: 'Station defense' }],
			tier2: [{ name: 'Carrier sorties' }]
		},
		stats: [{ ...speed, atLeast: 460 }, { ...guns, atLeast: 2 }, shield, hull]
	},
	{
		id: 'patrol-captain',
		name: 'Patrol captain',
		about: 'Keeps a system safe',
		plays: 'You fly patrols and fight pirates for the faction that pays.',
		edge: 'Stops and searches ships, and keeps a share of what it seizes.',
		missions: {
			tier1: [{ name: 'Patrols', built: 'anyone' }, { name: 'Convoy guard' }],
			tier2: [{ name: 'Moving seized cargo' }]
		},
		stats: [{ ...speed, atLeast: 300 }, { ...jumps, atLeast: 5 }, turrets, shield, hull, cargo]
	},
	{
		id: 'commander',
		name: 'Commander',
		about: 'Big warships that can take a beating',
		plays: 'You hold the line in large battles.',
		edge: 'Draws fire away from allies.',
		missions: {
			tier1: [{ name: 'Strikes', built: 'anyone' }],
			tier2: [{ name: 'Fleet battles' }]
		},
		stats: [{ ...turrets, atLeast: 4 }, { ...shield, atLeast: 700 }, hull, guns, speed]
	},
	{
		id: 'fleet-captain',
		name: 'Fleet captain',
		about: 'The ship a whole fleet gathers around',
		plays: 'You give the orders and your escorts do a lot of the shooting.',
		edge: 'Leads far more escorts, and takes stations with them.',
		missions: {
			tier1: [{ name: 'Blockades' }],
			tier2: [{ name: 'Station sieges' }, { name: 'Campaigns' }]
		},
		stats: [{ ...turrets, atLeast: 6 }, { ...shield, atLeast: 2200 }, hull, cargo, speed]
	}
];

/** The regular ships built for a career, the best last. Its first stat decides between equal tiers. */
export const careerShips = ({ id, stats: [main] }: Career): ShipClass[] =>
	Object.values(SHIPS)
		.filter(({ career, launchedBy }) => career === id && !launchedBy)
		.sort((a, b) => tierOf(a) - tierOf(b) || main.value(a) - main.value(b));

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
