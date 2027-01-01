import type { CareerId, ShipClass } from '$lib/types/orbitalVelocity';
import { leapOf } from '$lib/orbitalVelocity/leaps';
import { specialtyTons } from './cargoGroups';
import { MOST_SEATS } from './crew';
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
	/** How it goes, for those whose name doesn't say it. */
	about?: string;
	/** Who can take it, for missions that are in the game. The rest are ideas. */
	built?: 'class' | 'anyone';
}

export interface Career {
	id: CareerId;
	name: string;
	about: string;
	/** What a pilot spends their time on. */
	plays: string;
	/** What only its ships are good at. These are a draft, and most aren't in the game yet. */
	edge?: string;
	/** Whether the edge is in the game, so players can read about it. */
	edgeBuilt?: true;
	/** More bonuses it's meant to get, which aren't in the game. Only the Ship classes page shows them. */
	planned?: string[];
	/** Its own missions, by the tier of ship that can take them. Nobody has thought of any for tier 6. */
	missions: { open: ClassMission[]; high?: ClassMission[] };
	/** What a pilot would have to do to get the missions of tiers 4 and 5. A draft, not in the game. */
	access?: string;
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

/** The tiers of ship that share missions, and that a pilot gets access to together. */
export const MISSION_TIERS = [
	{ from: 1, to: 3 },
	{ from: 4, to: 5 },
	{ from: 6, to: 6 }
];

/** The ways to make a living, and what each asks of a ship. Every ship's own is in `shipCareers.ts`. */
export const CAREERS: Career[] = [
	{
		id: 'nomad',
		name: 'Nomad',
		about: 'Starter ships, and ships for pilots who only fly by their own rules',
		plays: 'You begin here, and try things out until you find a class you like.',
		edge: 'Hostile ships leave it alone, its tanks refill by themselves, and it costs very little to run or to lose. It also earns the golden version of every stamp, the Nomad stamp.',
		edgeBuilt: true,
		missions: {
			open: [{ name: 'Fishing orders' }, { name: 'Big fish orders' }]
		},
		stats: [cargo, seats, jumps, speed]
	},
	{
		id: 'miner',
		name: 'Miner',
		about: 'Ore mining and salvage',
		plays: 'You find a good spot and work it, or tow a wreck home.',
		edge: 'Pirates don’t hunt it or attack it unprovoked, because all it carries is rocks and scrap.',
		edgeBuilt: true,
		planned: [
			'Cracks the richest asteroids.',
			'Ore speculation: leave a load of rocks with a dealer, and much later there’s a chance they find something valuable in it.'
		],
		missions: {
			open: [{ name: 'Ore orders' }],
			high: [{ name: 'Clearing rocks' }]
		},
		access: 'Reputation with miners. Complete the miner colony liberation quest',
		stats: [
			{
				label: 'Haul',
				unit: 't',
				value: ({ specs }) =>
					['minerals', 'salvage', 'fish'].includes(specs.specialty)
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
		about: 'Cargo and goods',
		plays: 'You plan routes, watch prices and sell where they’re high.',
		edge: 'Can work for Tally Mercantile, which lets its staff through its freight gates for free.',
		edgeBuilt: true,
		planned: ['Sees prices several jumps away.'],
		missions: {
			open: [{ name: 'Cargo that changes', built: 'anyone' }],
			high: [{ name: 'Supply routes' }]
		},
		access: 'Reputation with merchants. Reopen a closed trade route',
		stats: [{ ...cargo, atLeast: 60 }, jumps, speed]
	},
	{
		id: 'freight-baron',
		name: 'Freight baron',
		about: 'Bulk freight and massive cargo',
		plays: 'You make a few huge hauls instead of many small ones.',
		edge: 'Takes contracts too big for any other class.',
		edgeBuilt: true,
		missions: {
			open: [
				{ name: 'Planetary resupply', built: 'class' },
				{ name: 'Station repairs', built: 'class' }
			],
			high: [{ name: 'New colonies', built: 'class' }]
		},
		access: 'Reputation with dockworkers. Save a starving colony',
		stats: [{ ...cargo, atLeast: 4000 }, jumps, speed, shield]
	},
	{
		id: 'passengers',
		name: 'Passenger pilot',
		about: 'Tourists and passenger travel',
		plays: 'You fly from port to port and stay out of fights.',
		edge: `Gets free fuel at every port, and has ${MOST_SEATS} crew seats whatever the ship’s size.`,
		edgeBuilt: true,
		planned: ['Carries VIPs, who tip for a calm trip.'],
		missions: {
			open: [{ name: 'VIP trips' }, { name: 'Sightseeing', built: 'anyone' }],
			high: [
				{
					name: 'Galaxy tours',
					about:
						'Take a large group to many planets, get tourism revenue at each one, then return home and try to make a profit over expenses'
				}
			]
		},
		access: 'Reputation with travelers. Get a famous guest home safely',
		stats: [{ ...seats, atLeast: 30 }, jumps, speed]
	},
	{
		id: 'explorer',
		name: 'Explorer',
		about: 'Science and deep space exploration',
		plays: 'You survey planets and find things far from home.',
		edge: 'Fills in the map two jumps out wherever it goes, with no map to buy. Maps show it a jump more.',
		edgeBuilt: true,
		planned: ['Picks up fainter signals and sells what it finds.'],
		missions: {
			open: [{ name: 'Signal hunts' }],
			high: [{ name: 'Deep space expeditions' }]
		},
		access: 'Reputation with surveyors. Follow a lost expedition’s trail',
		stats: [
			{ ...jumps, atLeast: 10 },
			speed,
			{ label: 'Upgrade space', unit: 't', value: ({ specs }) => specs.upgradeSpace }
		]
	},
	{
		id: 'freelancer',
		name: 'Freelancer',
		about: 'Special missions for special people',
		plays: 'You race the clock and dodge patrols.',
		edge: `Can’t be scanned, and goes ${LEAPS.freelancer} systems in one jump. The ${SHIPS.azimuth.name} goes ${leapOf(SHIPS.azimuth)}.`,
		edgeBuilt: true,
		missions: {
			open: [
				{ name: 'Timed deliveries', built: 'anyone' },
				{ name: 'Smuggling', built: 'anyone' }
			],
			high: [{ name: 'Blockade runs' }]
		},
		access: 'Reputation with smugglers. Get a wanted pilot past a blockade',
		stats: [{ ...speed, atLeast: 600 }, cargo, jumps, { label: 'Systems a jump', value: leapOf }]
	},
	{
		id: 'fighter-pilot',
		name: 'Fighter pilot',
		about: 'Kill often, die often',
		plays: 'They can’t go far, so you fight close to help.',
		edge: 'Gets energy back for each ship it disables.',
		edgeBuilt: true,
		missions: {
			open: [{ name: 'Station defense' }],
			high: [{ name: 'Carrier sorties' }]
		},
		access: 'Reputation with fighter wings. Beat a rival ace',
		stats: [{ ...speed, atLeast: 460 }, { ...guns, atLeast: 2 }, shield, hull]
	},
	{
		id: 'patrol-captain',
		name: 'Patrol captain',
		about: 'Police and military enforcement',
		plays: 'You fly patrols and fight pirates for the faction that pays.',
		edge: 'Scans ships for contraband, and takes a bribe from those that have some.',
		edgeBuilt: true,
		missions: {
			open: [{ name: 'Patrols', built: 'anyone' }, { name: 'Convoy guard' }],
			high: [{ name: 'Moving seized cargo' }]
		},
		access: 'Reputation with the patrols. Break up a pirate ring',
		stats: [{ ...speed, atLeast: 300 }, { ...jumps, atLeast: 5 }, turrets, shield, hull, cargo]
	},
	{
		id: 'commander',
		name: 'Commander',
		about: 'Large warships and heavy firepower',
		plays: 'You hold the line in large battles.',
		edge: 'Deals more damage the longer it’s in combat.',
		edgeBuilt: true,
		planned: ['Draws fire away from allies.'],
		missions: {
			open: [{ name: 'Strikes', built: 'anyone' }],
			high: [{ name: 'Fleet battles' }]
		},
		access: 'Reputation with the navy. Hold a station through a siege',
		stats: [{ ...turrets, atLeast: 4 }, { ...shield, atLeast: 700 }, hull, guns, speed]
	},
	{
		id: 'fleet-captain',
		name: 'Fleet captain',
		about: 'Fleet support and command',
		plays: 'You give the orders and your escorts do a lot of the shooting.',
		edge: 'Friendly ships near it get their shields back faster, and the fighters it loses are replaced while it flies.',
		edgeBuilt: true,
		planned: ['Leads far more escorts, and takes stations with them.', 'All its fighters and drones are better.'],
		missions: {
			open: [{ name: 'Blockades' }],
			high: [{ name: 'Station sieges' }, { name: 'Campaigns' }]
		},
		access: 'Reputation with the admirals. Win back a lost system',
		stats: [{ ...turrets, atLeast: 6 }, { ...shield, atLeast: 2200 }, hull, cargo, speed]
	}
];

export const careerNames = (ids: CareerId[]): string[] =>
	ids.map((id) => CAREERS.find((career) => career.id === id)!.name);

/** The regular ships built for a career, the best last. Its first stat decides between equal tiers. */
export const careerShips = ({ id, stats: [main] }: Career): ShipClass[] =>
	Object.values(SHIPS)
		.filter(({ career, launchedBy }) => career === id && !launchedBy)
		.sort((a, b) => tierOf(a) - tierOf(b) || main.value(a) - main.value(b));

/** Whether a ship has less of something than its career needs. */
export const fallsShort = ({ value, atLeast }: CareerStat, ship: ShipClass): boolean =>
	atLeast !== undefined && value(ship) < atLeast;
