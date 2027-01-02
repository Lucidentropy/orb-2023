import { spread } from './arcadianCards';

/** The categories on the Tests tab, which sorts them and their tests by name. */
export const SANDBOX_GROUPS = [
	'Careers',
	'Controller',
	'Fighting',
	'Flying',
	'In port',
	'Landing',
	'Story',
	'Tractor beams'
] as const;

export interface SandboxScenario {
	id: string;
	/** The category it goes in. */
	group: (typeof SANDBOX_GROUPS)[number];
	/** The submenu of the category it goes in, for categories that get long. Any name makes one. */
	subgroup?: string;
	label: string;
	/** What to do once it's set up. */
	about: string;
	/** Sandbox commands, in order. Before them the Sandbox is emptied and the pilot starts over, but keeps their ship. */
	commands: ({ do: string } & Record<string, unknown>)[];
}

const START = { x: 0, y: 0, angle: 0 };
const SHUTTLE = { do: 'player', ship: 'shuttle', ...START };

/** Lucan Vey's job with his Clipper, taken and that far along. */
const clipperJob = (taken: string) => [
	SHUTTLE,
	{ do: 'pilot', bits: ['errand', 'into-the-dark'] },
	{ do: 'mission', what: 'clipper-run', from: 'orb-station', taken },
	{ do: 'setting', law: true }
];

/** Every copy a deck can have of the maneuvers there are to find, and a deck with all of them. */
const MANEUVERS = { 'hold-steady': 3, 'into-clouds': 3, 'get-behind': 2 };
const MANEUVER_DECK = spread({
	...MANEUVERS,
	'heavy-laser': 1,
	'missile-swarm': 1,
	'emp-missile': 2,
	'fire-bomb': 2,
	'spare-cells': 2,
	'spare-shield': 2,
	'evasive-burn': 2
});

/** Ships that are blown up on the spot, for their wrecks and cargo. */
const wrecksOf = (...ships: [ship: string, bearing: number, distance: number][]) => [
	...ships.map(([ship, bearing, distance]) => ({
		do: 'spawn',
		ship,
		bearing,
		distance,
		faction: null,
		stance: 'idle'
	})),
	{ do: 'kill' }
];

const stationAt = (type: string, name: string, x: number) => ({
	do: 'add',
	view: false,
	things: [{ kind: 'station', type, name, x, y: 0 }]
});

/** The buttons on the Sandbox's Tests tab. Each one sets up everything it takes to try a mechanic. */
export const SANDBOX_SCENARIOS: SandboxScenario[] = [
	{
		id: 'gas-scoop',
		group: 'Careers',
		subgroup: 'Mining & Salvage',
		label: 'Scoop gas clouds',
		about:
			'Clouds of xenon around your Light freighter, which has a gas scoop. Fly through them and the gas goes into the hold.',
		commands: [
			{ do: 'setting', clouds: { nebula: 'pelican', depth: 0.8 } },
			{ do: 'player', ship: 'light-freighter', ...START, outfits: ['gas-scoop'] }
		]
	},
	{
		id: 'gas-no-scoop',
		group: 'Careers',
		subgroup: 'Mining & Salvage',
		label: 'Gas clouds without a scoop',
		about:
			'The same clouds and Light freighter as in Scoop gas clouds, but with no scoop on it. See what kind of wake it leaves. Nothing goes into the hold.',
		commands: [
			{ do: 'setting', clouds: { nebula: 'pelican', depth: 0.8 } },
			{ do: 'player', ship: 'light-freighter', ...START, outfits: [] }
		]
	},
	{
		id: 'nebula-storm',
		group: 'Flying',
		subgroup: 'Inside a nebula',
		label: 'Lightning',
		about:
			'Lightning comes in bursts of up to four with quiet spells in between, and about half of it is aimed right at you. What flickers far below and far off does nothing. The gas glows and crackles along its path first. Get off that line or lose some shield. The plasma here is worth the most of all gas.',
		commands: [
			{ do: 'setting', clouds: { nebula: 'bruise', weather: 'storm' } },
			{ do: 'player', ship: 'light-freighter', ...START, outfits: ['gas-scoop'] }
		]
	},
	{
		id: 'nebula-rod',
		group: 'Flying',
		subgroup: 'Inside a nebula',
		label: 'Lightning rod',
		about:
			'The same storm, with a lightning rod on your Light freighter. Hold still and let it hit you: the bolt bends into the rod and does nothing, and a ton of fused nebula plasma goes into the hold, at most every 20 seconds.',
		commands: [
			{ do: 'setting', clouds: { nebula: 'bruise', weather: 'storm' } },
			{ do: 'player', ship: 'light-freighter', ...START, outfits: ['lightning-rod'] }
		]
	},
	{
		id: 'nebula-murk',
		group: 'Flying',
		subgroup: 'Inside a nebula',
		label: 'Dark gas',
		about:
			'You can’t see much past your own ship, the radar is mostly static, and two pirate Fighters are in here with you. What you clear stays clear for a while.',
		commands: [
			{ do: 'setting', clouds: { nebula: 'coalsack', weather: 'murk' } },
			{ do: 'player', ship: 'corvette', ...START },
			{ do: 'spawn', ship: 'fighter', count: 2, faction: 'pirates', stance: 'attack', bearing: 40, distance: 1600 }
		]
	},
	{
		id: 'nebula-gale',
		group: 'Flying',
		subgroup: 'Inside a nebula',
		label: 'Currents',
		about:
			'The gas streams past in gusts and takes your ship along. Let go of the controls to feel it, then try to fly straight.',
		commands: [
			{ do: 'setting', clouds: { nebula: 'helix', weather: 'gale' } },
			{ do: 'player', ship: 'light-freighter', ...START, outfits: ['gas-scoop'] }
		]
	},
	{
		id: 'gas-faint',
		group: 'Flying',
		subgroup: 'Inside a nebula',
		label: 'A hint of gas',
		about: 'The least of it: a few faint wisps here and there. Ships don’t hide in this.',
		commands: [
			{ do: 'setting', clouds: { nebula: 'pelican', amount: 0.2 } },
			{ do: 'player', ship: 'light-freighter', ...START, outfits: [] }
		]
	},
	{
		id: 'gas-thick',
		group: 'Flying',
		subgroup: 'Inside a nebula',
		label: 'Lose them in the gas',
		about:
			'As much gas as there can be, without any weather, and two pirate Fighters after you. Get away from them and they fade out, and they have to search for you too. Your target stays picked. Firing or a ping gives a ship away.',
		commands: [
			{ do: 'setting', clouds: { nebula: 'bruise', amount: 1 } },
			{ do: 'player', ship: 'corvette', ...START },
			{ do: 'spawn', ship: 'fighter', count: 2, faction: 'pirates', stance: 'attack', bearing: 40, distance: 700 }
		]
	},
	{
		id: 'strange-gas-null',
		group: 'Flying',
		subgroup: 'Strange gas',
		label: 'Gray and violet',
		about:
			'Gray gas, often dark, with lightning now and then. Something else is after you here too: wait for it, and see whether you can still make out its warning. Press it again for another mix.',
		commands: [
			{ do: 'setting', sector: 'null', clouds: { sector: 'null' } },
			{ do: 'player', ship: 'corvette', ...START }
		]
	},
	{
		id: 'strange-gas-barren',
		group: 'Flying',
		subgroup: 'Strange gas',
		label: 'Orange bands',
		about:
			'Torn orange bands that stream past. Overheat the ship to see the danger here. Press it again for another mix.',
		commands: [
			{ do: 'setting', sector: 'barren', clouds: { sector: 'barren' } },
			{ do: 'player', ship: 'corvette', ...START }
		]
	},
	{
		id: 'strange-gas-abyss',
		group: 'Flying',
		subgroup: 'Strange gas',
		label: 'Deep teal',
		about:
			'The thickest of it: dark, heavy gas that slowly pushes you around, and something in it that pulls. Press it again for another mix.',
		commands: [
			{ do: 'setting', sector: 'abyss', clouds: { sector: 'abyss' } },
			{ do: 'player', ship: 'corvette', ...START }
		]
	},
	{
		id: 'strange-gas-absent',
		group: 'Flying',
		subgroup: 'Strange gas',
		label: 'Pale blue',
		about:
			'Pale gas with patches of a color that doesn’t fit. Stop for a while and something catches up with you. Press it again for another mix.',
		commands: [
			{ do: 'setting', sector: 'absent', clouds: { sector: 'absent' } },
			{ do: 'player', ship: 'corvette', ...START }
		]
	},
	{
		id: 'strange-gas-void',
		group: 'Flying',
		subgroup: 'Strange gas',
		label: 'Dark islands',
		about:
			'Almost nothing, apart from a few dark islands. Watch what your lights show. Press it again for another mix.',
		commands: [
			{ do: 'setting', sector: 'void', clouds: { sector: 'void' } },
			{ do: 'player', ship: 'corvette', ...START }
		]
	},
	{
		id: 'strange-gas-forsaken',
		group: 'Flying',
		subgroup: 'Strange gas',
		label: 'Still and pink',
		about:
			'Dense, dark gas that hardly moves. Hold still when you’re told to. Press it again for another mix.',
		commands: [
			{ do: 'setting', sector: 'forsaken', clouds: { sector: 'forsaken' } },
			{ do: 'player', ship: 'corvette', ...START }
		]
	},
	{
		id: 'strange-gas-lacuna',
		group: 'Flying',
		subgroup: 'Strange gas',
		label: 'Broken gold',
		about:
			'Islands of gold gas with sharp edges between their colors, and short storms. A line that glows opens up. Press it again for another mix.',
		commands: [
			{ do: 'setting', sector: 'lacuna', clouds: { sector: 'lacuna' } },
			{ do: 'player', ship: 'corvette', ...START }
		]
	},
	{
		id: 'strange-gas-blank',
		group: 'Flying',
		subgroup: 'Strange gas',
		label: 'Almost white',
		about:
			'Pale gas in harsh light, with a few strong patches. The star flares now and then. Press it again for another mix.',
		commands: [
			{ do: 'setting', sector: 'blank', clouds: { sector: 'blank' } },
			{ do: 'add', view: false, things: [{ kind: 'planet', type: 'blueGiant', name: 'Star', radius: 420, x: -1900, y: 0 }] },
			{ do: 'player', ship: 'corvette', ...START }
		]
	},
	{
		id: 'dissonance-mild',
		group: 'Flying',
		subgroup: 'Strange gas',
		label: 'A settled system',
		about:
			'Your Light freighter is in the Null sector, in a system that people settled, beside the beacon that gives it its name, so everything is mild. The shield takes 50 minutes to drain, the radar has a little static and no ships that aren’t there, the gas is thin and calm, and lightning comes a third as often, for a quarter of the damage.',
		commands: [
			{ do: 'setting', sector: 'null', settled: true, clouds: { place: 'ds-8293' } },
			{ do: 'add', view: false, things: [{ kind: 'station', type: 'beacon', name: 'Kettle Beacon', description: 'An explorer hauled this in, switched it on and named the system Kettle.', x: 60, y: -330 }] },
			{ do: 'player', ship: 'light-freighter', ...START }
		]
	},
	{
		id: 'salvage-cut',
		group: 'Careers',
		subgroup: 'Mining & Salvage',
		label: 'Cut up wrecks',
		about:
			'Three ships blow up around your Vulture. Get close to a wreck and press Space to turn the salvage gear on. What comes off drifts to you. Space again stows the arms.',
		commands: [
			{ do: 'player', ship: 'magpie', ...START },
			...wrecksOf(['light-freighter', 20, 150], ['fighter', 90, 60], ['corvette', 160, 150])
		]
	},
	{
		id: 'salvage-tow',
		group: 'Careers',
		subgroup: 'Mining & Salvage',
		label: 'Tow a wreck to port',
		about:
			'A Corvette blows up beside your Vulture. Target the wreck, get alongside and press B to hook it on. Then land at the shipyard, which buys scrap.',
		commands: [
			stationAt('shipyard', 'Scrapyard', 1400),
			{ do: 'player', ship: 'magpie', ...START },
			...wrecksOf(['corvette', 90, 60])
		]
	},
	{
		id: 'salvagers',
		group: 'Careers',
		subgroup: 'Mining & Salvage',
		label: 'Salvage ships show up',
		about:
			'Five wrecks that nobody is working on. Salvage ships jump in within a minute or so, nine times out of ten, and wait nearby. Once the wrecks have been left alone for a while they cut them up or tow them to the shipyard.',
		commands: [
			stationAt('shipyard', 'Scrapyard', 1400),
			{ do: 'player', ship: 'shuttle', ...START },
			...wrecksOf(
				['light-freighter', 0, 500],
				['corvette', 72, 600],
				['light-freighter', 144, 500],
				['corvette', 216, 600],
				['light-freighter', 288, 500]
			)
		]
	},
	{
		id: 'tractor-crates',
		group: 'Tractor beams',
		label: 'Class A, for crates',
		about:
			'A Heavy freighter blows up and leaves its cargo drifting. Click a crate to target it, and the turret pulls it in.',
		commands: [
			{
				do: 'player',
				ship: 'light-freighter',
				mounts: ['laser', 'tractor-turret', null, null, null],
				...START
			},
			...wrecksOf(['heavy-freighter', 0, 350])
		]
	},
	{
		id: 'tractor-ships',
		group: 'Tractor beams',
		label: 'Class B, for ships',
		about:
			'A pirate Fighter comes at you from above, and a Shuttlecraft without power is on the right. Target one, get within reach and press B to pull it in. B again lets go.',
		commands: [
			{
				do: 'player',
				ship: 'corvette',
				mounts: [null, null, null, null, 'tractor-turret-b', null, null, null, null, null, null],
				...START
			},
			{
				do: 'add',
				view: false,
				things: [
					{ kind: 'ship', type: 'shuttle', name: 'Lost Shuttlecraft', derelict: true, x: 500, y: 0 }
				]
			},
			{ do: 'spawn', ship: 'fighter', faction: 'pirates', bearing: 0, distance: 900 }
		]
	},
	{
		id: 'salvagers-fight',
		group: 'Careers',
		subgroup: 'Mining & Salvage',
		label: 'Salvage ships around a fight',
		about:
			'Four wrecks, and a fight right next to them. The salvage ships that turn up circle around it, back off when it gets close, and move in once it’s over.',
		commands: [
			{ do: 'player', ship: 'battlecruiser', ...START },
			...wrecksOf(
				['light-freighter', 0, 500],
				['corvette', 90, 600],
				['light-freighter', 180, 500],
				['corvette', 270, 600]
			),
			{ do: 'spawn', ship: 'corvette', count: 3, faction: null, stance: 'ally', bearing: 180, distance: 300 },
			{ do: 'spawn', ship: 'corvette', count: 4, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1200 }
		]
	},
	{
		id: 'salvagers-yours',
		group: 'Careers',
		subgroup: 'Mining & Salvage',
		label: 'Lose your ship to salvagers',
		about:
			'Three salvage ships are on their way in, and a pirate destroyer is after your Shuttlecraft. Once it gets you, they all go for your wreck while you’re looking at the window about it.',
		commands: [
			{ do: 'player', ship: 'shuttle', ...START },
			{ do: 'class', what: 'salvager' },
			{ do: 'class', what: 'salvager' },
			{ do: 'class', what: 'salvager' },
			{ do: 'spawn', ship: 'destroyer', faction: 'pirates', stance: 'attack', bearing: 0, distance: 2500 }
		]
	},
	{
		id: 'mining-mode',
		group: 'Careers',
		subgroup: 'Mining & Salvage',
		label: 'Mining mode',
		about:
			'Your Miner is among the rocks with two escorts close by. Press Space to turn mining mode on: the turrets pick rocks by themselves, and the beams go past your escorts without hurting them. Space again turns it off. The Shuttlecraft beside you is neutral, and nothing should fire at it. A pirate Windhover is on its way, and the built-in turret fires at it whether mining mode is on or off.',
		commands: [
			{ do: 'pilot', escorts: [{ ship: 'courier' }, { ship: 'light-freighter' }] },
			{ do: 'player', ship: 'miner', ...START, outfits: ['cargo-scoop'] },
			{
				do: 'add',
				view: false,
				things: [
					{ kind: 'rock', type: 'stone', radius: 45, x: 0, y: -260 },
					{ kind: 'rock', type: 'metal', radius: 35, x: -230, y: -150 },
					{ kind: 'rock', type: 'copper', radius: 35, x: 240, y: -170 },
					{ kind: 'rock', type: 'stone', radius: 40, x: -260, y: 120 },
					{ kind: 'rock', type: 'rust', radius: 35, x: 60, y: 290 }
				]
			},
			{ do: 'spawn', ship: 'shuttle', faction: null, stance: 'idle', bearing: 90, distance: 200 },
			{ do: 'spawn', ship: 'picket', faction: 'pirates', stance: 'attack', bearing: 40, distance: 2600 }
		]
	},
	{
		id: 'mine-and-salvage',
		group: 'Careers',
		subgroup: 'Mining & Salvage',
		label: 'Mine and salvage at once',
		about:
			'Two ships blow up around your Wolverine, with rocks in between. Press Space to start everything up: the bucket wheels, the crusher and the belt run, and the arms reach out. The turrets pick rocks by themselves. Fly up to a wreck and the arms take it apart. Space again stows it all.',
		commands: [
			{ do: 'player', ship: 'wolverine', ...START, outfits: ['cargo-scoop'] },
			{
				do: 'add',
				view: false,
				things: [
					{ kind: 'rock', type: 'stone', radius: 50, x: 0, y: -420 },
					{ kind: 'rock', type: 'copper', radius: 40, x: -380, y: -200 },
					{ kind: 'rock', type: 'metal', radius: 40, x: 400, y: -160 },
					{ kind: 'rock', type: 'crystal', radius: 35, x: -330, y: 260 }
				]
			},
			...wrecksOf(['corvette', 55, 250], ['light-freighter', 130, 200])
		]
	},
	{
		id: 'undesired-cargo',
		group: 'Careers',
		subgroup: 'Mining & Salvage',
		label: 'Pirates leave Miners alone',
		about:
			'There’s a pirate raid on and four pirate Fighters around your Miner, and none of them come for you. Drop a breaching charge on one and they fight back. To compare, start this test over and switch to a Light freighter: they attack within half a minute or so.',
		commands: [
			{ do: 'setting', law: true, events: ['pirate-raid'] },
			{ do: 'player', ship: 'miner', ...START },
			{ do: 'spawn', ship: 'fighter', count: 4, faction: 'pirates', stance: 'idle', distance: 700 }
		]
	},
	{
		id: 'nomad-peace',
		group: 'Careers',
		subgroup: 'Nomad',
		label: 'Hostiles leave Nomads alone',
		about:
			'You’re hostile to Bastion, in its own space, with a pirate raid on. Two of its Corvettes and three pirate Fighters are around your Puffin, and none of them come for you. Keep shooting one and its side fights back, while the other side still leaves you alone. To compare, start this test over and switch to a Light freighter.',
		commands: [
			{ do: 'setting', law: true, faction: 'blue', events: ['pirate-raid'] },
			{ do: 'pilot', standing: { blue: -90 } },
			{ do: 'player', ship: 'puffin', ...START },
			{ do: 'spawn', ship: 'corvette', count: 2, faction: 'blue', stance: 'idle', bearing: 90, distance: 700 },
			{ do: 'spawn', ship: 'fighter', count: 3, faction: 'pirates', stance: 'idle', bearing: 270, distance: 700 }
		]
	},
	{
		id: 'explorer-dissonance',
		group: 'Careers',
		subgroup: 'Explorer',
		label: 'Resilient Sensors',
		about:
			'Your Nacre is in the Null sector of dissonant space, nearly out of fuel. Its shield takes 20 minutes to drain, a jump of fuel gathers in 20 seconds, the radar has little static and lightning comes half as often, for half the damage.',
		commands: [
			{ do: 'setting', sector: 'null' },
			{ do: 'player', ship: 'nacre', ...START },
			{ do: 'condition', fuel: 0.05 }
		]
	},
	{
		id: 'explorer-dissonance-others',
		group: 'Careers',
		subgroup: 'Explorer',
		label: 'The same without Resilient Sensors',
		about:
			'The same as Resilient Sensors, but in a Light freighter. Its shield drains in 5 minutes, a jump of fuel takes 45 seconds, and the radar is full of static and ships that aren’t there.',
		commands: [
			{ do: 'setting', sector: 'null' },
			{ do: 'player', ship: 'light-freighter', ...START },
			{ do: 'condition', fuel: 0.05 }
		]
	},
	{
		id: 'nomad-fuel',
		group: 'Careers',
		subgroup: 'Nomad',
		label: 'Fuel that refills itself',
		about:
			'Your Shuttlecraft is nearly out of fuel. Watch the tank fill up by itself, a jump every 50 seconds, or land at the station and buy the rest for 10 cr a jump.',
		commands: [
			{ do: 'setting', rules: { freeShops: false } },
			{ do: 'pilot', credits: 1000 },
			stationAt('spaceport', 'Fuel stop', 700),
			{ do: 'player', ship: 'shuttle', ...START, angle: 90 },
			{ do: 'condition', fuel: 0.05 }
		]
	},
	{
		id: 'nomad-loss',
		group: 'Careers',
		subgroup: 'Nomad',
		label: 'Lose a Nomad ship',
		about:
			'A destroyer is on its way to your Shuttlecraft, and you have 20,000 cr. Let it get you. The window says what the ship cost you, which is about 200 cr.',
		commands: [
			{ do: 'setting', rules: { freeLosses: false } },
			{ do: 'pilot', credits: 20000 },
			{ do: 'player', ship: 'shuttle', ...START },
			{ do: 'spawn', ship: 'destroyer', faction: 'pirates', stance: 'attack', bearing: 0, distance: 1500 }
		]
	},
	{
		id: 'nomad-fishing',
		group: 'Careers',
		subgroup: 'Nomad',
		label: 'Fishing in the Puffin',
		about:
			'Your Puffin has fishing gear built in. Press X to cast toward the pointer. Something bites within half a minute, and then you have 1.3 seconds to click the bobber. Switch to any other ship, and X says that only the Puffin can fish.',
		commands: [{ do: 'player', ship: 'puffin', ...START }]
	},
	{
		id: 'shakedown',
		group: 'Careers',
		subgroup: 'Patrol captain',
		label: 'Shakedown',
		about:
			'You fly a Corvette with no scanner fitted. The Light freighter ahead has contraband aboard. Target it and stay close for 4 seconds, then hail it and press 1 to take a bribe of 800 cr. It only pays once.',
		commands: [
			{ do: 'pilot', credits: 1000 },
			{ do: 'player', ship: 'corvette', ...START },
			{
				do: 'spawn',
				ship: 'light-freighter',
				faction: null,
				stance: 'idle',
				bearing: 0,
				distance: 250,
				illicit: true
			}
		]
	},
	{
		id: 'battle-hardened',
		group: 'Careers',
		subgroup: 'Commander',
		label: 'Battle Hardened',
		about:
			'You fly a Blackjaw, with a pirate Hinterland to fight that lasts a minute or so. The number on the Battle Hardened icon beside the radar goes up by 5% every 10 seconds while you keep hitting it or being hit, up to 50%. Stop for 15 seconds and it goes back to 0.',
		commands: [
			{ do: 'player', ship: 'nutcracker', ...START },
			{ do: 'spawn', ship: 'hinterland', faction: 'pirates', stance: 'idle', bearing: 0, distance: 500 }
		]
	},
	{
		id: 'flagship',
		group: 'Careers',
		subgroup: 'Fleet captain',
		label: 'Flagship',
		about:
			'You fly a Crucible with two Destroyers on your side, and a pirate one on the way. Target one of yours once it’s been hit, and its shield comes back faster while you’re within 1,500 pixels than when you fly off.',
		commands: [
			{ do: 'player', ship: 'crucible', ...START },
			{ do: 'spawn', ship: 'destroyer', stance: 'ally', faction: null, bearing: 0, distance: 400, count: 2 },
			{ do: 'spawn', ship: 'destroyer', faction: 'pirates', stance: 'attack', bearing: 0, distance: 1500 }
		]
	},
	{
		id: 'fresh-wings',
		group: 'Careers',
		subgroup: 'Fleet captain',
		label: 'Fresh Wings',
		about:
			'You fly a Dreadnought, and its fighters go after eight pirate Heavy fighters. Once one of yours is shot down, the tile for them counts down to the next one, which takes 45 seconds.',
		commands: [
			{ do: 'player', ship: 'dreadnought', ...START },
			{ do: 'spawn', ship: 'heavy-fighter', faction: 'pirates', stance: 'attack', bearing: 0, distance: 1200, count: 8 }
		]
	},
	{
		id: 'craft-lost',
		group: 'Careers',
		subgroup: 'Fleet captain',
		label: 'Lost drones on other ships',
		about:
			'You fly a Cruiser, which isn’t a Fleet captain ship, with three pirate Heavy fighters after you. Any of its drones that get shot down stay lost. Once one is gone, land at the station and take off again to have them all back.',
		commands: [
			stationAt('spaceport', 'Hangar stop', -700),
			{ do: 'player', ship: 'cruiser', ...START },
			{ do: 'spawn', ship: 'heavy-fighter', faction: 'pirates', stance: 'attack', bearing: 0, distance: 1200, count: 3 }
		]
	},
	{
		id: 'class-bonuses',
		group: 'Fighting',
		label: 'Class bonus icons',
		about:
			'You fly a Fighter, which has two class bonuses. Their icons are beside the radar and never run out. Point at one to read what it does. Disable the Shuttlecraft to see Kill Recharge fill your energy, and switch to a ship of another class to see its icons.',
		commands: [
			{ do: 'player', ship: 'fighter', ...START },
			{ do: 'spawn', ship: 'shuttle', faction: 'pirates', stance: 'idle', bearing: 0, distance: 400 }
		]
	},
	{
		id: 'fleet-command',
		group: 'Fighting',
		label: 'Command grid',
		about:
			'You command a Breakwater with two escorts, and pirates are coming in from both sides. Space opens the command grid, and so do keys 1 to 4, each with its own order. The ship comes to a stop while it’s open. Artillery (1): click inside a gold arc to drop a salvo on that spot, ahead of where a ship is going. Broadside (2): click a side once pirates are in its cone. Drones (3) and Escorts (4): click a pirate to attack it or empty space to guard it. Clicking your own ship with Drones launches them, calls them close or docks them. Drag to move the view, turn the wheel until the whole system shows, and right-click to turn the ship. The turrets fire by themselves at pirates, but never at the blue Shuttlecraft. Space or Esc goes back.',
		commands: [
			{ do: 'pilot', escorts: [{ ship: 'corvette' }, { ship: 'corvette' }] },
			{ do: 'player', ship: 'breakwater', ...START },
			{ do: 'spawn', ship: 'shuttle', faction: null, stance: 'idle', bearing: 30, distance: 1300 },
			{ do: 'spawn', ship: 'cruiser', faction: 'pirates', stance: 'attack', bearing: 90, distance: 4200 },
			{ do: 'spawn', ship: 'corvette', count: 2, faction: 'pirates', stance: 'attack', bearing: 110, distance: 3600 },
			{ do: 'spawn', ship: 'destroyer', faction: 'pirates', stance: 'attack', bearing: 270, distance: 4200 },
			{ do: 'spawn', ship: 'fighter', count: 4, faction: 'pirates', stance: 'attack', bearing: 250, distance: 3600 }
		]
	},
	{
		id: 'hostile-breakwater',
		group: 'Fighting',
		label: 'Fight a Breakwater',
		about:
			'You fly a Cruiser against a pirate Breakwater. From far off it stops and plots artillery ahead of where you’re going. Red circles show where the shells will land, and fill up until they do. A Cruiser at full speed is too slow to get out of one that’s right ahead of it, so keep changing course. Two salvos that hit finish a Cruiser. Up close it turns its side to you and fires a broadside, then needs 20 seconds for the next. Its drones come after you, and stay by it once you’re close or its shield is low.',
		commands: [
			{ do: 'pilot', escorts: [] },
			{ do: 'player', ship: 'cruiser', ...START },
			{ do: 'spawn', ship: 'breakwater', faction: 'pirates', stance: 'attack', bearing: 0, distance: 4200 }
		]
	},
	{
		id: 'tow-mission',
		group: 'Careers',
		subgroup: 'Mining & Salvage',
		label: 'Tow a stranded ship',
		about:
			'Land and take the towing job at the Mission center. Take off, fly up to the ship that’s adrift, press B to hook it up and bring it to the port it’s for.',
		commands: [
			{ do: 'mission', what: 'tow' },
			{ do: 'player', ship: 'magpie' }
		]
	},
	{
		id: 'bulk-contract',
		group: 'Careers',
		subgroup: 'Freight baron',
		label: 'Freight baron contract',
		about:
			'You fly a Hinterland, which is big enough for any of them. Land, take the contract at the Mission center and bring the load to the other port.',
		commands: [
			{ do: 'mission', what: 'bulk' },
			{ do: 'player', ship: 'hinterland' }
		]
	},
	{
		id: 'smuggling',
		group: 'Careers',
		subgroup: 'Freelancer',
		label: 'Smuggle past a blockade',
		about:
			'You fly a Valkyr, and every patrol here scans whoever comes close. Land, take the smuggling job at the Mission center and fly right past the Corvettes on the way to the other port. They get nothing. To compare, start this test over, switch to a Heavy freighter and do the same: once one has been next to you for a few seconds you’re fined and the job is lost.',
		commands: [
			{ do: 'mission', what: 'smuggling' },
			{ do: 'setting', law: true, events: ['blockade'] },
			{ do: 'player', ship: 'blockade-runner' },
			{ do: 'spawn', ship: 'corvette', count: 3, faction: 'white', stance: 'idle', bearing: 90, distance: 1100 }
		]
	},
	{
		id: 'fuel',
		group: 'In port',
		label: 'Pay for fuel',
		about:
			'Your Light freighter is nearly out of fuel and you have 20,000 cr. Land at the station. With the checkbox on the Buy fuel button ticked it fills up by itself, and without it you click to buy. The price comes off your credits either way.',
		commands: [
			{ do: 'setting', rules: { freeShops: false } },
			{ do: 'pilot', credits: 20000 },
			stationAt('spaceport', 'Fuel stop', 700),
			{ do: 'player', ship: 'light-freighter', ...START, angle: 90 },
			{ do: 'condition', fuel: 0.1 }
		]
	},
	{
		id: 'ammo',
		group: 'In port',
		label: 'Pay for ammunition',
		about:
			'Fire a few of your Corvette’s missiles with 1 and 2, then land. Tick the checkbox on the Ammo depot to fill up, and from then on it’s done whenever you land.',
		commands: [
			{ do: 'setting', rules: { freeShops: false } },
			{ do: 'pilot', credits: 20000 },
			stationAt('spaceport', 'Ammo stop', 700),
			{ do: 'player', ship: 'corvette', ...START, angle: 90 }
		]
	},
	{
		id: 'no-fuel',
		group: 'In port',
		label: 'Places without fuel',
		about:
			'Target the two stations and the one above has Fuel: None. Land there and there’s no Buy fuel button. The one on the right sells it.',
		commands: [
			{ do: 'setting', rules: { freeShops: false } },
			{ do: 'pilot', credits: 20000 },
			stationAt('spaceport', 'Fuel stop', 700),
			{
				do: 'add',
				view: false,
				things: [{ kind: 'station', type: 'habitat', name: 'Dry dock', fuel: 'no', x: 0, y: -700 }]
			},
			{ do: 'player', ship: 'light-freighter', ...START },
			{ do: 'condition', fuel: 0.4 }
		]
	},
	{
		id: 'controller',
		group: 'Controller',
		label: 'Fly with a controller',
		about:
			'Connect a controller and press any button on it. Point the ship with the left stick, thrust with the left trigger and fire with the right one. A pirate Fighter comes at you from above. Click the right stick to target it, and use the D-pad for the secondaries. Hold Y for the ring, point at something and let go. Then press A to land at the station and go through its windows with the D-pad, A and B.',
		commands: [
			stationAt('spaceport', 'Pad practice', 700),
			{ do: 'player', ship: 'corvette', ...START },
			{
				do: 'spawn',
				ship: 'fighter',
				bearing: 0,
				distance: 900,
				faction: 'pirates',
				stance: 'attack'
			}
		]
	},
	{
		id: 'system-map',
		group: 'Flying',
		label: 'Radar and system map',
		about:
			'You fly a Vulture, which sees wrecks, with planets, a station, traffic, pirates, wrecks and crates around you. Click the radar to open the map, click things on it or their names to target them, turn the mouse wheel to zoom and drag to move around. Admins have a box of sensors to simulate under it.',
		commands: [
			{
				do: 'add',
				view: false,
				things: [
					{ kind: 'planet', type: 'earthlike', name: 'Near planet', radius: 200, x: 1400, y: -700 },
					{ kind: 'planet', type: 'desert', name: 'Far planet', radius: 260, x: -3200, y: 2400 },
					{ kind: 'station', type: 'shipyard', name: 'Map station', x: -900, y: -900 }
				]
			},
			{ do: 'player', ship: 'magpie', ...START },
			{ do: 'pilot', standing: { gold: 35 } },
			...wrecksOf(['light-freighter', 100, 500], ['corvette', 200, 700]),
			{ do: 'spawn', ship: 'shuttle', count: 3, faction: null, stance: 'idle', bearing: 300, distance: 1000 },
			{ do: 'spawn', ship: 'heavy-freighter', faction: 'gold', stance: 'idle', bearing: 20, distance: 1500 },
			{ do: 'spawn', ship: 'light-freighter', faction: 'green', stance: 'idle', bearing: 60, distance: 1100 },
			{ do: 'spawn', ship: 'fighter', count: 2, faction: 'pirates', bearing: 180, distance: 2500 }
		]
	},
	{
		id: 'threat-analyzer',
		group: 'Flying',
		label: 'Threat analyzer',
		about:
			'You fly a Corvette with a Threat analyzer, and Tally Mercantile likes you. On the radar their Heavy freighter is green, the other traders are blue, the Lost Cause, which has no power, is gray and the pirates are red. Take the analyzer off under You to compare.',
		commands: [
			{ do: 'pilot', standing: { gold: 35 } },
			{ do: 'player', ship: 'corvette', outfits: ['threat-analyzer'], ...START },
			{
				do: 'add',
				view: false,
				things: [
					{ kind: 'ship', type: 'light-freighter', name: 'Lost Cause', derelict: true, x: -700, y: 500 }
				]
			},
			{ do: 'spawn', ship: 'heavy-freighter', faction: 'gold', stance: 'idle', bearing: 20, distance: 1200 },
			{ do: 'spawn', ship: 'light-freighter', faction: 'green', stance: 'idle', bearing: 80, distance: 900 },
			{ do: 'spawn', ship: 'shuttle', faction: null, stance: 'idle', bearing: 300, distance: 800 },
			{ do: 'spawn', ship: 'fighter', count: 2, faction: 'pirates', bearing: 180, distance: 2500 }
		]
	},
	{
		id: 'open-ground',
		group: 'Landing',
		label: 'Land on empty planets',
		about:
			'Five planets with no port, one of each type of ground, under a green nebula. Land on them to see each from the ground. The gray one beside you has no air, so the nebula fills its sky.',
		commands: [
			{
				do: 'setting',
				sky: {
					seed: 695,
					nebula: {
						brightness: 1,
						zoom: 1.6,
						softness: 0.4,
						cloud: [0.007, 0.03, 0.001],
						accent: [0.004, 0.03, 0.006],
						core: [0.11, 0.027, 0.005]
					}
				}
			},
			{
				do: 'add',
				view: false,
				things: ['crateredRock', 'earthlike', 'desert', 'ice', 'lava'].map((type, i) => ({
					kind: 'planet',
					type,
					landable: true,
					quiet: true,
					market: 'none',
					shipyard: false,
					outfitter: false,
					postOffice: false,
					radius: 90,
					x: 300 + (i % 3) * 400,
					y: i < 3 ? 0 : 400
				}))
			},
			{ do: 'player', ship: 'shuttle', ...START, angle: 90 }
		]
	},
	{
		id: 'random-ground',
		group: 'Landing',
		label: 'Land on generated planets',
		about:
			'Nine empty planets made from seeds, as the game makes its own: three earthlike, two desert, and one each of water, ice, lava and cratered rock. Land on them to see each from the ground, with the others and a ringed gas giant in its sky. Where there’s air, it carries snow, sand or embers.',
		commands: [
			{
				do: 'add',
				view: false,
				things: [
					['earthlike', 11],
					['earthlike', 24],
					['earthlike', 37],
					['desert', 5],
					['desert', 18],
					['waterWorld', 7],
					['ice', 3],
					['lava', 9],
					['crateredRock', 14]
				].map(([type, random], i) => ({
					kind: 'planet',
					type,
					random,
					landable: true,
					quiet: true,
					market: 'none',
					shipyard: false,
					outfitter: false,
					postOffice: false,
					radius: 90,
					x: 300 + (i % 3) * 400,
					y: Math.floor(i / 3) * 400
				}))
			},
			{
				do: 'add',
				view: false,
				things: [
					{ kind: 'planet', type: 'gasGiant', random: 21, look: { rings: {} }, x: 1900, y: 400 }
				]
			},
			{ do: 'player', ship: 'shuttle', ...START, angle: 90 }
		]
	},
	{
		id: 'land-anywhere',
		group: 'Landing',
		label: 'Land anywhere on a planet',
		about:
			'Two planets with ships coming and going, and no stations. Watch them land on the side they come from and take off from the same place. Land on either planet yourself, near the edge or in the middle: you take off from where you came down.',
		commands: [
			{
				do: 'add',
				view: false,
				things: [
					{ kind: 'planet', type: 'earthlike', random: 11, name: 'Near Shore', x: 700, y: 0 },
					{ kind: 'planet', type: 'desert', random: 5, name: 'Far Shore', x: 2600, y: 700 }
				]
			},
			{ do: 'setting', traffic: { most: 8, every: [2, 6] } },
			{ do: 'player', ship: 'shuttle', ...START, angle: 90 }
		]
	},
	{
		id: 'full-complement',
		group: 'Careers',
		subgroup: 'Passenger pilot',
		label: 'Full crew on a small ship',
		about:
			'You fly a Jitney, the smallest Passenger pilot ship, with five crew aboard and one sitting out. Open the Crew tab of the status window to see them all in their seats. Land at the shipyard to swap who sits where. To compare, switch to a Shuttlecraft, which only has a seat for the first of them.',
		commands: [
			{
				do: 'pilot',
				crew: {
					days: { hattie: 60, dill: 60, ada: 60, wes: 60, per: 60, milo: 10 },
					seats: ['hattie', 'dill', 'ada', 'wes', 'per'],
					tries: {},
					paid: {}
				}
			},
			stationAt('shipyard', 'Crew change', 700),
			{ do: 'player', ship: 'jitney', ...START, angle: 90 }
		]
	},
	{
		id: 'tally-staff',
		group: 'Careers',
		subgroup: 'Trader',
		label: 'Get hired by Tally',
		about:
			'You fly a Trader ship and Tally Mercantile likes you. Land, go to the Port authority’s Licenses and get the Tally staff pass for free. There’s no freight gate here to use it on.',
		commands: [
			{ do: 'setting', faction: 'gold' },
			{ do: 'pilot', standing: { gold: 35 } },
			{
				do: 'add',
				view: false,
				things: [
					{
						kind: 'station',
						type: 'shipyard',
						name: 'Tally office',
						postOffice: true,
						x: 700,
						y: 0
					}
				]
			},
			{ do: 'player', ship: 'handcart', ...START, angle: 90 }
		]
	},
	{
		id: 'bug-bounty',
		group: 'In port',
		label: 'Letter for fixed reports',
		about:
			'Two reports you sent have been fixed. Land, go to the Port authority and open the letter about them. It pays for both the first time you open it, and nothing after that.',
		commands: [
			{
				do: 'pilot',
				credits: 20000,
				mail: [
					{
						id: 'bounty-1',
						day: 1,
						read: false,
						reports: [
							{ id: 1, summary: 'My ship points the wrong way after a jump' },
							{ id: 2, summary: 'The coffee at Orb Station has no sound' }
						],
						each: 5000
					}
				]
			},
			{
				do: 'add',
				view: false,
				things: [
					{ kind: 'station', type: 'shipyard', name: 'Mail stop', postOffice: true, x: 700, y: 0 }
				]
			},
			{ do: 'player', ship: 'shuttle', ...START, angle: 90 }
		]
	},
	{
		id: 'resale',
		group: 'In port',
		label: 'Sell for what you paid',
		about:
			'Bastion likes you enough to take 12% off. Land, go to the outfitter, buy something to storage and sell it again. You get back exactly what you paid, however often you do it. The spare in your hold wasn’t bought, so it sells for its full price.',
		commands: [
			{ do: 'setting', faction: 'blue' },
			{ do: 'pilot', credits: 1000000, standing: { blue: 100 }, spares: [{ id: 'laser' }] },
			{
				do: 'add',
				view: false,
				things: [{ kind: 'station', type: 'shipyard', name: 'Bastion yard', x: 700, y: 0 }]
			},
			{ do: 'player', ship: 'corvette', ...START, angle: 90 }
		]
	},
	{
		id: 'puck-table',
		group: 'In port',
		label: 'Cyberpuck 2070',
		about:
			'Press Land to select Rail Nine and again to dock. Open Bar and click the square Cyberpuck 2070. Click the playfield to take control, then flick the puck to play Rook to seven.',
		commands: [
			stationAt('spaceport', 'Rail Nine', 700),
			{ do: 'player', ship: 'shuttle', ...START, x: 600, angle: 90 }
		]
	},
	{
		id: 'live-radio',
		group: 'In port',
		label: 'Live radio in bars',
		about:
			'Go to the bar at Static Row, then at the diner. Each has its own station on, in the middle of whatever’s playing. Then pick a station in the radio (Shift+M) and go to either bar again. Yours stays on until you switch back to Radio.',
		commands: [
			stationAt('spaceport', 'Static Row', 700),
			{
				do: 'add',
				view: false,
				things: [{ kind: 'station', type: 'diner', name: 'Side B', x: 0, y: 700 }]
			},
			{ do: 'player', ship: 'shuttle', ...START, angle: 90 }
		]
	},
	{
		id: 'bar-players',
		group: 'In port',
		label: 'Players in a bar',
		about:
			'Seven players come to whatever bar you’re in. Land, go to the bar and give them a moment. The list at the top left has you first, then them, with an icon for listening in, the bartender, dice and cards. It ends with how many more there are when they don’t all fit.',
		commands: [
			{
				do: 'add',
				view: false,
				things: [{ kind: 'station', type: 'shipyard', name: 'Full house', x: 700, y: 0 }]
			},
			{ do: 'player', ship: 'shuttle', ...START, angle: 90 },
			{ do: 'join', count: 7, doing: 'bar', x: 700, y: 300 }
		]
	},
	{
		id: 'card-duels',
		group: 'In port',
		label: 'Card games with players',
		about:
			'Three players come to whatever bar you’re in. Land, go to the card table in the bar and give them a moment. Two of them play each other, so press Watch, or click one in the room. Ask the third for a game and pick the decks. They say yes. Red rounds are where they have a target lock on you, in green ones you’re in cover, and the line over each round is the same for their ship.',
		commands: [
			{
				do: 'add',
				view: false,
				things: [{ kind: 'station', type: 'shipyard', name: 'Full table', x: 700, y: 0 }]
			},
			{ do: 'player', ship: 'shuttle', ...START, angle: 90 },
			{ do: 'join', count: 2, doing: 'duel', x: 700, y: 300 },
			{ do: 'join', count: 1, doing: 'cards', x: 700, y: -300 }
		]
	},
	{
		id: 'card-maneuvers',
		group: 'In port',
		label: 'Maneuver cards',
		about:
			'Land and go to the card table in the bar. Close in and Pull away are always next to End turn, and your own deck has Hold steady, Into the clouds and Get behind them. Play one and end the turn. It starts with the next one, shows under the turn at the top, and lasts for three. Play the regulars, or ask the player who comes in for a game with your own decks. A game that hasn’t had a turn can be forfeited for free, to get another hand.',
		commands: [
			{
				do: 'add',
				view: false,
				things: [{ kind: 'station', type: 'shipyard', name: 'Close quarters', x: 700, y: 0 }]
			},
			{ do: 'pilot', cards: { found: MANEUVERS, deck: MANEUVER_DECK, beaten: {} } },
			{ do: 'player', ship: 'shuttle', ...START, angle: 90 },
			{ do: 'join', count: 1, doing: 'cards', x: 700, y: -300 }
		]
	},
	{
		id: 'fighter-doorstop',
		group: 'Careers',
		subgroup: 'Fighter pilot',
		label: 'Doorstop: bombs, mines and a burst',
		about:
			'Tap 1 for a slow bomb and hold it for a mine. 2 throws a ring of bullets out all around you. 4 is a rocket and 5 a portal. Hold Space for the guns. Watch the energy bar, as everything but the burst, rockets and portal uses it.',
		commands: [
			{ do: 'player', ship: 'doorstop', ...START },
			{ do: 'spawn', ship: 'corvette', count: 1, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1400 },
			{ do: 'spawn', ship: 'fighter', count: 2, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1800 }
		]
	},
	{
		id: 'fighter-sledge',
		group: 'Careers',
		subgroup: 'Fighter pilot',
		label: 'Sledge: very fast bombs',
		about:
			'Tap 1 for a bomb that flies faster than any other, and hold it for a mine. 2 is the burst. It’s the slowest fighter, so let them come to you.',
		commands: [
			{ do: 'player', ship: 'sledge', ...START },
			{ do: 'spawn', ship: 'corvette', count: 2, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1600 },
			{ do: 'spawn', ship: 'fighter', count: 2, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1900 }
		]
	},
	{
		id: 'fighter-gunboat',
		group: 'Careers',
		subgroup: 'Fighter pilot',
		label: 'Gunboat: antiwarp and EMP bombs',
		about:
			'2 switches the antiwarp field on. While it runs, nobody near you can jump away, and your energy goes down. Tap 1 for a bomb that stuns, and hold it for a mine that does.',
		commands: [
			{ do: 'player', ship: 'gunboat', ...START },
			{ do: 'spawn', ship: 'fighter', count: 2, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1400 },
			{ do: 'spawn', ship: 'corvette', count: 1, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1700 }
		]
	},
	{
		id: 'fighter-heavy',
		group: 'Careers',
		subgroup: 'Fighter pilot',
		label: 'Heavy fighter: multi-fire and repel',
		about:
			'2 switches the guns between two bullets ahead and a fan of three. 3 throws ships and shots away from you, so wait until they’re close.',
		commands: [
			{ do: 'player', ship: 'heavy-fighter', ...START },
			{ do: 'spawn', ship: 'fighter', count: 4, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1400 }
		]
	},
	{
		id: 'fighter-zenith',
		group: 'Careers',
		subgroup: 'Fighter pilot',
		label: 'Zenith: multi-fire, faster',
		about:
			'The same keys as the Heavy fighter: 2 for the fan, 3 for the repel, 4 for a rocket, 5 for the portal.',
		commands: [
			{ do: 'player', ship: 'zenith', ...START },
			{ do: 'spawn', ship: 'fighter', count: 4, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1400 },
			{ do: 'spawn', ship: 'corvette', count: 1, faction: 'pirates', stance: 'attack', bearing: 0, distance: 2000 }
		]
	},
	{
		id: 'fighter-kraken',
		group: 'Careers',
		subgroup: 'Fighter pilot',
		label: 'Kraken: cloak and decoy',
		about:
			'2 hides you until you fire or run low on energy. 3 leaves a copy of your ship behind for them to chase. The one gun is fast and reaches far. 1 is an EMP bomb, or a mine if you hold it.',
		commands: [
			{ do: 'player', ship: 'kraken', ...START },
			{ do: 'spawn', ship: 'fighter', count: 2, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1600 },
			{ do: 'spawn', ship: 'corvette', count: 1, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1900 }
		]
	},
	{
		id: 'fighter-handling',
		group: 'Careers',
		subgroup: 'Fighter pilot',
		label: 'Handling: back up and shoot',
		about:
			'A lone Corvette comes at your Gunboat. Hold S to thrust backwards and keep shooting while you back away. Let go of everything to drift, and turn while you do. Each bomb on 1 kicks you back.',
		commands: [
			{ do: 'player', ship: 'gunboat', ...START },
			{ do: 'spawn', ship: 'corvette', count: 1, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1500 }
		]
	},
	{
		id: 'fighter-light',
		group: 'Careers',
		subgroup: 'Fighter pilot',
		label: 'Bobcat: rockets and a portal',
		about:
			'It has no bombs or special weapons. 4 is a burst of speed, and there are four of them. 5 marks a spot, and pressing it again within 90 seconds takes you back there.',
		commands: [
			{ do: 'player', ship: 'bobcat', ...START },
			{ do: 'spawn', ship: 'fighter', count: 3, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1400 }
		]
	},
	{
		id: 'fighter-fastest',
		group: 'Careers',
		subgroup: 'Fighter pilot',
		label: 'Fighter: the fastest',
		about:
			'The same keys as the Bobcat, in the fastest ship of the class. Try 4 at full speed, and get back with 5.',
		commands: [
			{ do: 'player', ship: 'fighter', ...START },
			{ do: 'spawn', ship: 'fighter', count: 3, faction: 'pirates', stance: 'attack', bearing: 0, distance: 1400 }
		]
	},
	{
		id: 'fighter-npcs',
		group: 'Careers',
		subgroup: 'Fighter pilot',
		label: 'Fighters against each other',
		about:
			'Two sides with every kind of fighter. Watch how they use bombs, bursts, fans and repels.',
		commands: [
			{ do: 'player', ship: 'kraken', x: 0, y: 1400, angle: 0 },
			{ do: 'spawn', ship: 'doorstop', faction: 'pirates', stance: 'attack', bearing: 20, distance: 1800 },
			{ do: 'spawn', ship: 'doorstop', faction: null, stance: 'ally', bearing: 340, distance: 900 },
			{ do: 'spawn', ship: 'sledge', faction: 'pirates', stance: 'attack', bearing: 20, distance: 1800 },
			{ do: 'spawn', ship: 'sledge', faction: null, stance: 'ally', bearing: 340, distance: 900 },
			{ do: 'spawn', ship: 'gunboat', faction: 'pirates', stance: 'attack', bearing: 20, distance: 1800 },
			{ do: 'spawn', ship: 'gunboat', faction: null, stance: 'ally', bearing: 340, distance: 900 },
			{ do: 'spawn', ship: 'heavy-fighter', faction: 'pirates', stance: 'attack', bearing: 20, distance: 1800 },
			{ do: 'spawn', ship: 'heavy-fighter', faction: null, stance: 'ally', bearing: 340, distance: 900 },
			{ do: 'spawn', ship: 'zenith', faction: 'pirates', stance: 'attack', bearing: 20, distance: 1800 },
			{ do: 'spawn', ship: 'zenith', faction: null, stance: 'ally', bearing: 340, distance: 900 },
			{ do: 'spawn', ship: 'kraken', faction: 'pirates', stance: 'attack', bearing: 20, distance: 1800 },
			{ do: 'spawn', ship: 'kraken', faction: null, stance: 'ally', bearing: 340, distance: 900 },
			{ do: 'spawn', ship: 'bobcat', faction: 'pirates', stance: 'attack', bearing: 20, distance: 1800 },
			{ do: 'spawn', ship: 'bobcat', faction: null, stance: 'ally', bearing: 340, distance: 900 },
			{ do: 'spawn', ship: 'fighter', faction: 'pirates', stance: 'attack', bearing: 20, distance: 1800 },
			{ do: 'spawn', ship: 'fighter', faction: null, stance: 'ally', bearing: 340, distance: 900 }
		]
	},
	{
		id: 'shots-momentum',
		group: 'Fighting',
		label: 'Shots keep your speed',
		about:
			'A Corvette with a bomb rack and an autocannon. Fly at the idle freighters at full speed, drop a bomb with 1 well before you reach them and turn away. The bomb carries on into them. Shoot sideways while you drift, and the shells drift along with you.',
		commands: [
			{ do: 'player', ship: 'corvette', mounts: ['autocannon', null, null, null, null, null, null, 'bomb-rack'], ...START },
			{ do: 'spawn', ship: 'light-freighter', count: 3, faction: 'pirates', stance: 'idle', bearing: 0, distance: 2600 }
		]
	},
	{
		id: 'story-errand',
		group: 'Story',
		label: '1. The errand',
		about:
			'Wilma is in the bar on Orb Station with a box for her sister. Take the job, then hail Low Ember Spaceport and land there.',
		commands: [SHUTTLE, { do: 'mission', what: 'errand', from: 'orb-station' }]
	},
	{
		id: 'story-stranger',
		group: 'Story',
		label: '2. The stranger’s job',
		about:
			'Lucan Vey is in the bar on Orb Station. Take his job, then right-click the black hole at Hollow Crown and pick Enter. Ping for the wreck around the one you come out of, give Dov a seat and go back to get paid.',
		commands: [SHUTTLE, { do: 'mission', what: 'into-the-dark', from: 'orb-station' }]
	},
	{
		id: 'story-wreck',
		group: 'Story',
		label: '3. The far side with the wreck',
		about:
			'You’re past the black hole, and a wreck is hidden near your ship. Ping from a few spots to find it, then fly over it. Once Dov is aboard, the black hole stays shut until he has a seat.',
		commands: [
			SHUTTLE,
			{ do: 'mission', what: 'into-the-dark', from: 'orb-station' },
			{ do: 'player', x: 6600, y: 1800, angle: 180 },
			{ do: 'signal', what: 'wreck' }
		]
	},
	{
		id: 'story-way-back',
		group: 'Story',
		label: '4. The way back with Dov seated',
		about:
			'Dov has a seat, so both black holes let you in, and each comes out of the other. Have him sit out, on the Crew tab of the Status window, and they don’t anymore. Somebody’s equipment is adrift out here too.',
		commands: [
			SHUTTLE,
			{
				do: 'pilot',
				bits: ['errand', 'into-the-dark'],
				crew: { days: { dov: 0 }, seats: ['dov'] }
			},
			{ do: 'mission', what: 'into-the-dark', from: 'orb-station' },
			{ do: 'player', x: 6600, y: 1800, angle: 180 }
		]
	},
	{
		id: 'story-equipment',
		group: 'Story',
		label: '5. Somebody’s equipment',
		about:
			'Something is adrift near your ship. Ping from a few spots to find it, and fly over it to pick it up. It comes with a mission, and needs no room in the hold.',
		commands: [
			SHUTTLE,
			{ do: 'pilot', bits: ['errand', 'into-the-dark'] },
			{ do: 'signal', what: 'equipment' }
		]
	},
	{
		id: 'story-tracker',
		group: 'Story',
		label: '6. Bring the equipment back',
		about:
			'Hail the ship next to you to get the equipment, then land at Tarazed Observatory and go to the bar. Somebody there has been looking for it.',
		commands: [SHUTTLE, { do: 'mission', what: 'farcall-part' }]
	},
	{
		id: 'story-science',
		group: 'Story',
		label: '7. Farcall’s first science mission',
		about:
			'Imke Solberg is in the bar on Tarazed Observatory. Take her ship to the black hole, stay close until it’s done, and bring it back.',
		commands: [SHUTTLE, { do: 'mission', what: 'farcall-science-1', from: 'partyline-observatory' }]
	},
	{
		id: 'story-clipper',
		group: 'Story',
		label: '8. The borrowed Clipper',
		about:
			'Lucan Vey is in the bar on Orb Station again. Take his job and his Clipper, take off, and let the patrols have their look. Then land at Muster Wheel.',
		commands: [
			SHUTTLE,
			{ do: 'pilot', bits: ['errand', 'into-the-dark'] },
			{ do: 'mission', what: 'clipper-run', from: 'orb-station' },
			{ do: 'setting', law: true }
		]
	},
	{
		id: 'story-crate',
		group: 'Story',
		label: '9. The crates, about to be opened',
		about:
			'You’re in Lucan’s Clipper with his crates aboard. Land at Muster Wheel, and pick one of the three things to do.',
		commands: clipperJob('start')
	},
	{
		id: 'story-clipper-back',
		group: 'Story',
		label: '10. Bringing the Clipper back',
		about:
			'You’ve said you’d fly it back. Land at Orb Station for the pay and your own ship. Lucan’s next jobs are the two buttons after this one.',
		commands: clipperJob('clipper-returned')
	},
	{
		id: 'story-vey-1',
		group: 'Story',
		label: '11. Lucan’s first job after it',
		about:
			'Lucan is in the bar on Orb Station with four tons of something, and this time it goes in your own ship.',
		commands: [
			SHUTTLE,
			{ do: 'pilot', bits: ['into-the-dark', 'clipper-run', 'clipper-returned'] },
			{ do: 'mission', what: 'vey-1', from: 'orb-station' }
		]
	},
	{
		id: 'story-vey-2',
		group: 'Story',
		label: '12. Lucan’s second job after it',
		about: 'Six tons this time. Land where it goes, and you get the Gutter pass.',
		commands: [
			SHUTTLE,
			{ do: 'pilot', bits: ['into-the-dark', 'clipper-run', 'clipper-returned', 'vey-1'] },
			{ do: 'mission', what: 'vey-2', from: 'orb-station' }
		]
	},
	{
		id: 'story-clipper-kept',
		group: 'Story',
		label: '13. Keeping the Clipper',
		about:
			'The Clipper is yours, and your shuttle is at Orb Station. Look at Your ships in a shipyard: the Clipper can’t be sold or traded in. Let 3 days pass for a letter, and 10 for a visitor.',
		commands: clipperJob('clipper-kept')
	},
	{
		id: 'story-hunter',
		group: 'Story',
		label: '14. Somebody wants it back',
		about:
			'You kept the Clipper 10 days ago. Casimir Bolt turns up about 12 seconds after you start. Beat him or get away, and he won’t be back.',
		commands: [
			{ do: 'player', ship: 'clipper', ...START },
			{
				do: 'pilot',
				day: 11,
				bits: ['into-the-dark', 'clipper-run', 'clipper-kept'],
				grudge: { since: 1 }
			}
		]
	},
	{
		id: 'story-clipper-reported',
		group: 'Story',
		label: '15. Reporting Lucan',
		about:
			'Bastion has the Clipper, and you’re back in your shuttle with the reward. The job that follows is the next button.',
		commands: clipperJob('clipper-reported')
	},
	{
		id: 'story-patrol',
		group: 'Story',
		label: '16. The first patrol',
		about:
			'Lieutenant Hart is in the bar on Muster Wheel. Take the Bailiff out, scan the ships around until one carries something illegal, and bring it back.',
		commands: [
			SHUTTLE,
			{ do: 'pilot', bits: ['into-the-dark', 'clipper-run', 'clipper-reported'] },
			{ do: 'mission', what: 'first-patrol', from: 'muster-station-1' },
			{ do: 'setting', law: true, traffic: { most: 8, every: [2, 6] } }
		]
	}
];
