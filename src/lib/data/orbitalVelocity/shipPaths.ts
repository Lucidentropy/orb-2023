import type { ShipClassId } from '$lib/types/orbitalVelocity';
import { CARGO_GROUPS } from './cargoGroups';
import { MINED_ROOM } from './mining';
import { SHIPS } from './ships';

/** What a path's ships are compared by. */
export type PathFact = 'cargo' | 'passengers' | 'jumps' | 'speed' | 'guns' | 'armor';

export type ShipPathId =
	| 'miner'
	| 'trader'
	| 'bounty-hunter'
	| 'smuggler'
	| 'explorer'
	| 'passengers';

export interface ShipPath {
	id: ShipPathId;
	name: string;
	about: string;
	facts: PathFact[];
	/** The ships in the order to buy them, each with why it's worth having. */
	ships: [ship: ShipClassId, why: string][];
	/** Other ships to look at. */
	after: string;
}

const { shuttle, tanker, drover, chandler, longhaul, dreadnought, anvil, truncheon } = SHIPS;

/** Which ships suit a kind of work, for the Suggested paths part of How to Play. */
export const SHIP_PATHS: ShipPath[] = [
	{
		id: 'miner',
		name: 'Miner',
		about:
			'Break asteroids, scoop up what falls out and sell it. You need an ore scoop, which no ship comes with.',
		facts: ['cargo'],
		ships: [
			[
				'shuttle',
				'Too small for a scoop and a mining laser together. Take deliveries for now and save up.'
			],
			[
				'handcart',
				'The cheapest ship with room for a scoop, a mining laser and a decent load of ore.'
			],
			[
				'miner',
				`Comes with mining lasers and turrets, and has up to ${MINED_ROOM} times as much room for what comes out of rocks.`
			],
			[
				'magpie',
				'For wrecks rather than rocks. It comes with cutters, robot arms and a tractor beam, and it can tow a good-sized wreck home.'
			],
			[
				'grizzly',
				'Heavy mining lasers and a much bigger hold. It’s slow and its shields are thin, so hire an escort.'
			],
			[
				'wolverine',
				'Takes rocks and wrecks both, so nothing out there goes to waste. Scrap and ore share the same roomy hold.'
			],
			[
				'overburden',
				'Gets through the biggest rocks there are. It hardly turns, so let the turrets do the work.'
			]
		],
		after:
			'A bulk scoop is worth fitting on the last two. It pulls ore in from three times as far, so you don’t have to chase it.'
	},
	{
		id: 'trader',
		name: 'Trader',
		about:
			'Buy low, sell high, and take deliveries that go the same way. The more you can carry, the more each trip pays.',
		facts: ['cargo', 'jumps'],
		ships: [
			['shuttle', 'Enough for small deliveries, and for learning what sells where.'],
			['handcart', 'Not fast or tough, but it holds a lot for what it costs.'],
			['light-freighter', 'The first real freighter, with a couple of turrets for company.'],
			['moth', 'Twice the hold again, and it goes further before it needs fuel.'],
			['heavy-freighter', 'Slow to turn, so start braking early.'],
			['bulk-hauler', 'A hold this size moves prices by itself, so spread a load over a few ports.'],
			[
				'vise',
				'Holds more than twice as much, and three times that in ore and metals. It hardly turns, so start braking early.'
			],
			[
				'hinterland',
				'The biggest hold there is. Fill it with several goods, as a load of just one hardly earns anything.'
			]
		],
		after: `The ${tanker.name} makes ${tanker.specs.fuel} jumps on full tanks. The ${drover.name} gives up some room to be much faster, and the ${chandler.name} and ${longhaul.name} are armed for dangerous routes.`
	},
	{
		id: 'bounty-hunter',
		name: 'Bounty hunter',
		about:
			'Take bounties from mission boards and fight for a living. Bigger ships can take bigger bounties.',
		facts: ['guns', 'armor'],
		ships: [
			['shuttle', 'No guns, so leave the bounties alone and do deliveries first.'],
			['doorstop', 'Cheap, with two guns and thick armor. Good for pirates who fly alone.'],
			['gunboat', 'Tougher, with bombs that stun and a field that keeps your bounty from jumping away.'],
			['corvette', 'A small warship that can take on a group.'],
			['destroyer', 'Long guns up front and turrets for everything else.'],
			['cruiser', 'Turrets all over, so it doesn’t matter much which way it’s pointing.']
		],
		after: `Beyond that are the capital ships, like the ${dreadnought.name} and the ${anvil.name}. They cost at least sixteen million credits, and the ${dreadnought.name} needs a license.`
	},
	{
		id: 'smuggler',
		name: 'Smuggler',
		about:
			'Carry small arms and stimulants past patrols. They’re worth the most, and a patrol that scans you takes them, so speed matters more than room.',
		facts: ['speed', 'cargo'],
		ships: [
			['shuttle', 'Too slow to get away from a patrol. Stick to legal work for now.'],
			['courier', 'Faster, with a small hold that’s big enough for goods like these.'],
			['clipper', 'About as fast with twice the hold, and it can shoot back.'],
			[
				'blockade-runner',
				`Made for this. It has ${SHIPS['blockade-runner'].specs.specialtyRoom} times as much room for ${CARGO_GROUPS.contraband.name.toLowerCase()}.`
			]
		],
		after: `The ${truncheon.name} is faster still and well armed, but there’s hardly any room in it.`
	},
	{
		id: 'explorer',
		name: 'Explorer',
		about:
			'See what’s out there and get paid for surveying planets. Fit survey probes, and look for ships that go a long way on one tank.',
		facts: ['jumps', 'speed'],
		ships: [
			['shuttle', 'It has room for basic survey probes, so you can start with the planets nearby.'],
			['scout', 'Cheap and very fast, and most of what it carries is fuel.'],
			['parallax', 'Still quick, with space for better probes and a turret to cover its back.'],
			['nacre', 'Room for a fuel scoop next to the probes, and tough enough to be left alone.'],
			['pathfinder', 'Goes a long way out, with space for the best probes and plenty besides.'],
			['sounding', 'Goes further still, and is much harder to destroy.'],
			[
				'perennial',
				'Nothing else in the shipyards gets this far without stopping. It’s slow, so plan ahead.'
			]
		],
		after: 'A fuel scoop fills your tanks close to a star, which helps where there are no ports.'
	},
	{
		id: 'passengers',
		name: 'Passenger pilot',
		about:
			'Take people where they want to go. You don’t have to buy anything first, and groups pay by the head.',
		facts: ['passengers', 'jumps'],
		ships: [
			['shuttle', `It already seats ${shuttle.specs.passengers}, so you can start right away.`],
			['jitney', 'A stretched shuttle. Cabins from an outfitter make room for more.'],
			['transit', 'The quickest of these, with twice the seats and a gun on each wingtip.'],
			['petrel', 'Room for two or three groups at once, and still fairly quick.'],
			['excursion', 'A small cruise ship, and the biggest of these that needs no license.'],
			[
				'belvedere',
				'Two hulls full of cabins. It’s slow, but it takes several big groups at once.'
			],
			['liner', 'The biggest cruise ship there is, for the biggest groups there are.']
		],
		after: `The ${SHIPS.belvedere.name} and the ${SHIPS.liner.name} need a license, so look into that while you save up. More cabins fit in any of these.`
	}
];
