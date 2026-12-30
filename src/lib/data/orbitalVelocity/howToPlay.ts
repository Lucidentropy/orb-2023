import { CREW_IDS } from './crew';
import { formatCredits, GOODS, MARKET, TRADE_GOODS } from './goods';
import { FLEET } from './hangar';
import { ESCORTS } from './hiredEscorts';
import { RATINGS, TRIBUTE_DISCOUNT } from './law';
import { MISSIONS } from './missions';
import { JUMP_FUEL } from './outfits';
import { RARE } from './rareGoods';
import { REGIONS } from './regions';
import { SHIPS } from './ships';
import { STAMP_JUMPS } from './stamps';
import { SYSTEMS } from './systems';
import { TRIBUTE } from './tribute';

export interface GuideSection {
	id: string;
	title: string;
	text: string[];
	/** Things to know, each with a short name. */
	points?: [name: string, about: string][];
	/** Numbers the points, for things done in order. */
	steps?: boolean;
	/** Shown after the points. */
	after?: string;
}

const { cargo, passengers } = SHIPS.shuttle.specs;

/** The How to Play page under Star guides. */
export const HOW_TO_PLAY: GuideSection[] = [
	{
		id: 'about',
		title: 'What this is',
		text: [
			'You’re the pilot of one small ship, seen from above. You fly between planets and stations, find work, buy a better ship when you can afford one, and decide what kind of pilot you want to be. You can haul freight, hunt pirates, become one, or go and look at strange stars.',
			'There’s no main quest and no way to win. You pick your own goals, and most of them come down to money, a better ship, or seeing what’s out there. Nothing you do locks you into one kind of work.',
			'It runs in the browser and other people are flying around in it too. It’s still in alpha, so things change often. Anyone can read these guides, but playing needs an account that has been given access.'
		]
	},
	{
		id: 'start',
		title: 'Your first few minutes',
		text: [
			`You start docked at Orb Station with a used Shuttlecraft and ${formatCredits(MARKET.startingCredits)}. The Shuttlecraft holds ${cargo} tons and ${passengers} passengers, and has a nav computer and an area map, but no guns.`
		],
		steps: true,
		points: [
			[
				'Take the coffee job',
				'The dockmaster offers you a delivery to Orb Prime, the planet right outside. It pays, and there’s nothing dangerous about it.'
			],
			[
				'Undock and fly there',
				'L undocks. Up speeds you up, and left and right turn you. Or click a spot, or double-click a planet or station, and the nav computer flies you there.'
			],
			[
				'Slow down early',
				'There’s no drag in space, so you keep drifting until you push the other way. Hold Down to turn around, then Up to brake. Black holes also pull on your ship a little when you’re close.'
			],
			[
				'Land',
				'Press L to ask the planet or station if you can land. It tells you if you’re not welcome, or if there’s something you should know first. Once you’re over it and going slowly, press L again. Or right-click it and pick Land.'
			],
			[
				'Get more work',
				'Look at Missions and Trade in the port. Take something that goes one jump away.'
			],
			[
				'Make a jump',
				'Press M, click a system on the map and choose Set course here. Fly well clear of any stars and planets, and press J.'
			]
		],
		after:
			'Landing at a port repairs your ship and fills its tanks for free. H lists every key, and right-clicking almost anything shows what you can do with it.'
	},
	{
		id: 'combat',
		title: 'Combat',
		text: [
			'Fights happen in real time while you fly. Your ship keeps its speed when it turns, so you can coast one way and shoot another. Ships have a shield that comes back by itself and a hull that mostly doesn’t.'
		],
		points: [
			[
				'Shooting',
				'Hold Space for guns and turrets. Guns fire where the ship points, and turrets aim by themselves. The number keys 1 to 4 use missiles, mines and anything else in those slots.'
			],
			[
				'Targeting',
				'Tab picks the closest ship, and N picks the closest one that’s after you. If you have no target, the first hostile ship to hit you becomes it. What you have targeted shows at the side with its shield and hull.'
			],
			[
				'Power, rounds and heat',
				'Energy weapons run on power that comes back after a few seconds. Heavy guns and launchers use rounds, which ports sell. Lasers and plasma also heat up the ship they hit, and a hot ship turns and reloads slower.'
			],
			[
				'Flying a fighter',
				'A fighter’s shield, guns and afterburner share one bar of energy. Everything you shoot comes off your shield, so pull away for a few seconds to fill it back up. Disabling a ship gives you half a bar back, and the afterburner doesn’t use fuel.'
			],
			[
				'Disabling and boarding',
				'A ship that runs out of hull loses its power before it breaks up. Stop shooting, pull up beside it slowly and press B to take its credits, cargo, fuel or equipment, or to try to capture the ship. Disabling torpedoes stop by themselves: they can’t break up a ship that has no power left.'
			],
			[
				'Getting out of it',
				'You can run, jump away, or hail an attacker with Y and pay them to stop. Pirates and ships with no faction can be paid off. Navies can’t.'
			],
			[
				'Losing',
				'If your ship is destroyed, you get it back at the last port you landed at. If that port has turned hostile, you can pick the nearest friendly one instead. Its insides work badly until you land. Getting it back costs a tenth of what a ship like it sells for, or whatever you have if that’s less, and any goods you had bought to trade are gone. You keep your equipment and your missions.'
			],
			[
				'Other people’s wars',
				'Governments that don’t get along fight each other, and send fleets to raid each other’s systems. They leave you out of it unless you keep hitting them.'
			]
		],
		after:
			'You can stay out of most fights. Around where you start, pirates only come to Hollow Crown, and the navy patrols there. Farther out they turn up now and then, and they’re all over the Gutter, where nobody is in charge. They stop picking fights with you while Sam the ex-pirate has a seat in your crew, if you can find him.'
	},
	{
		id: 'trading',
		title: 'Trading',
		text: [
			`There are ${TRADE_GOODS.length} goods, from water at around ${formatCredits(GOODS.water.base)} a ton to stimulants at around ${formatCredits(GOODS.stims.base)}. A port sells some cheap and pays well for others, and most ports deal in only part of the list. Buy where the price says low and sell where it says high.`
		],
		points: [
			[
				'What’s cheap where',
				'It follows from the place. Mines sell ore and refineries sell metals. The bigger differences are between systems and regions, so longer trips tend to pay more.'
			],
			[
				'Remembering prices',
				'The map keeps the last prices you saw at each port. Click a system and switch on Market prices to see them. In a bar, the Talk tab often mentions a good trade run nearby.'
			],
			[
				'Prices move',
				'They’re shared by everyone playing. Buying pushes a price up and selling pushes it down, and it settles back over a few hours. A small ship hardly moves it.'
			],
			[
				'Smuggling',
				'Small arms and stimulants are worth the most and are illegal in most places. A patrol that scans you takes them, fines you and thinks less of you. Once a faction thinks badly enough of you, its ports look through your hold when you land, and being caught there gets you locked up until you’ve worked it off or paid.'
			],
			[
				'Goods that don’t keep',
				`Fresh fruit spoils after ${GOODS.fruit.turns!.days} days in the hold. Young wine is ready after ${GOODS.wine.turns!.days} and sells for nearly twice as much, but turns to vinegar ${GOODS.vintage.turns!.days} days after that. A day is a jump. The status window says how long each has left.`
			],
			[
				'Rare goods',
				`A few ports sell something you can’t get anywhere else. There are only a few tons of it, shared by everyone playing, so it may be sold out when you get there. An empty shelf takes a day of real time to fill up again. It sells for more the farther you take it, up to ${RARE.farthest} jumps from where it’s from.`
			],
			[
				'Mining',
				'Fit an ore scoop, then break asteroids and fly close. What was in them drops out and gets pulled into your hold. Without a scoop you only get gravel. A mining laser makes it much quicker, and an ore pinger tells you which rocks are worth it. Ports only buy the rarer minerals, they never sell them, and the Shoals Cooperative in the Far Shoals pays best and likes you for it.'
			]
		]
	},
	{
		id: 'exploring',
		title: 'Exploring',
		text: [
			`There are ${SYSTEMS.length} systems in ${REGIONS.length} regions. The map only shows the ones you’ve been to and the ones next to them, so it fills in as you travel. The farther out you go, the more of them are empty, and the stranger the things you find there.`
		],
		points: [
			[
				'Fuel',
				`A jump takes ${JUMP_FUEL} fuel, and how many a full ship is good for depends on the ship. Your first one is good for ${SHIPS.shuttle.specs.fuel}, fighters for fewer and explorers for a lot more, and fuel tanks add to that. An empty ship slowly gathers enough for one more, so you can’t get stuck for good.`
			],
			[
				'The regions',
				'The Inner Run is where you start and has a bit of everything. Hallam Reach builds ships, the Cordon belongs to the navy, the Far Shoals are quiet and full of rocks, Farcall Space is where the scientists are, and Ostrander Farms grows the food. The Independents run themselves. The Gutter is pirates, and its few ports only take people they know, or who pay. Past all of that is the Border, which is mostly empty.'
			],
			[
				'The map',
				'Click a system to see who runs it, what its ports have and how far away it is. Clicking one that’s a single jump away also sets your course there, unless you have a longer one. For the rest, choose Set course here. To plot your own route, Shift-click the systems in order. The search finds systems and places by name, and typing something like shipyard lists the closest ones you know of. Key says what the colors and lines mean.'
			],
			[
				'Maps you can buy',
				'An area map fits in a slot and shows you everything within 2 jumps, wherever you are. Zone maps show 3, but only in their own part of space. They’re sold there, and some only to people that place thinks well of.'
			],
			[
				'Surveying planets',
				'Fit survey probes and press P to launch them at a planet. The first survey of each planet pays, and an Earth-like world pays the most.'
			],
			[
				'Gateways and wormholes',
				'These take you a long way in one go, and the map draws them as dotted lines. Hypergates are open to everyone. Freight, fleet and survey gates each need a license, which you can get at the Port authority once you’re known well enough. Some wormholes don’t come out in the same place twice.'
			],
			[
				'Looking around',
				'R sends out a radar ping that shows what’s near you. There are neutron stars, black holes and comets to find, and a few rare things that we’ll leave for you to run into.'
			],
			[
				'Hidden signals',
				'If your radar picks up a faint signal, ping to get an echo. It draws a ring on your radar, and the signal is somewhere on it. Ping from two more spots to pin it down, then fly over it. You might find credits, a flight recorder or an artifact to keep.'
			]
		]
	},
	{
		id: 'missions',
		title: 'Missions',
		text: [
			`Every port has a mission board, with work for each size of ship. You can have ${MISSIONS.most} missions at once, so it’s worth taking several that go the same way.`
		],
		points: [
			[
				'On the board',
				'Deliveries, passengers, sightseeing tours, repairs, planet surveys, bounties, and work for whichever faction runs the place.'
			],
			[
				'Jobs with a catch',
				'Some live cargo grows on the way and some ice melts, and you’re paid for what arrives. Volatile cargo pays well but blows up if your hull takes damage. Timed deliveries have a clock and pay less than half when it runs out. Scientists going to a survey pay more if nobody fights on the way.'
			],
			[
				'Sightseeing',
				'Tourists ride in your passenger seats, not your hold. Fly them close to each sight on their list, stay a few seconds, and bring them back. They tip well, but less if there’s a fight, your hull takes damage or the trip drags on.'
			],
			[
				'Patrols',
				'Some factions rent you a ship with a contraband scanner. Target ships in the system they name and stay close to each for a few seconds, until you find one with something illegal aboard. Navy ships don’t count. Then take the ship back for the pay. Your own ship waits for you.'
			],
			[
				'Towing',
				'Some missions want you to fetch a ship that has lost its engines. Fly up to it in the system it’s adrift in, slow down and attach a tow line, by right-clicking it or with B while it’s your target. Then bring it to the port. You’re slower and turn less quickly with it behind you, and it can’t defend itself. If you let go of the line, it waits where you left it.'
			],
			[
				'Searches',
				'Someone or something has gone missing, and nothing marks where. You get a clue about the next port, such as what kind of world it is and which part of the map it’s in. Land there to hear where to go next, usually several jumps away. Your missions keep the newest clue, and people in ports close by may have heard something. The last port pays.'
			],
			[
				'Elsewhere',
				'People in bars have jobs of their own. So do some ships that hail you, and some that you board.'
			],
			[
				'Deadlines',
				'These are in days, and one jump is one day. You can take as long as you like inside a system.'
			],
			[
				'Bounties',
				'You have to find and beat a ship or a group of them. The board warns you when they’re more than your ship can handle.'
			],
			[
				'Stories',
				'A few jobs in bars lead on to others. These are short, and some end with something you can’t buy, like a pass for certain wormholes.'
			]
		],
		after:
			'I opens your missions, with what each one wants next and a button to set a course for it. Faction work also makes that faction like you more, and giving up on it does the opposite.'
	},
	{
		id: 'else',
		title: 'Everything else',
		text: [
			'Between jobs, most of what you do is improve your ship and decide who your friends are.'
		],
		points: [
			[
				'Ships and outfits',
				`Shipyards sell everything from the Shuttlecraft to capital ships, and you can own ${FLEET.most} at once. Outfitters sell weapons, shields, tanks, scanners and so on, as long as they fit. Not every port sells the same things, and some of the biggest ones need a license.`
			],
			[
				'Escorts',
				`Hire pilots in bars or keep ships you’ve captured. Up to ${ESCORTS.most} can fly with you, and you can tell them to fight, stay close or wait. Pick the formation they fly in, and how strictly they keep to it, on the Escorts tab of your status. Strict ones hold their places in a fight too, and loose ones chase. Haulers, unarmed ships and anyone badly hurt keep behind you. Their holds are added to yours, but if you lose one, whatever no longer fits goes adrift. Pilots you’ve taken on for good and ships you’ve captured can be brought back for a fee at any port. Those on a contract can’t. Some missions have ships that follow you as well. They don’t take a place in your wing, and the mission fails if you lose one.`
			],
			[
				'Crew',
				`There are ${CREW_IDS.length} people out there who can join you for good, each with a bonus of their own, like faster reloading or better mission pay. Some drink in a certain bar, some turn up on missions, and some are hiding on ships you board. They need a seat to be of use, and get better the longer they have one. Small craft have one seat and capital ships have five. The Crew tab of your status says where to look.`
			],
			[
				'Mail',
				'People you’ve met or worked for sometimes write to you. You can read your letters at the Port authority of any port that takes mail, whichever one they were sent to. The map says which ports do.'
			],
			[
				'Notes',
				'Click a letter, something said in a bar or an answer to a hail in another language to write it down. It goes on the Notes tab of your status.'
			],
			[
				'Factions',
				'Each one remembers what you do to its ships, and its allies and enemies care too. Friends give you discounts, ranks and pay. If a faction dislikes you enough, its ports turn you away and its warships attack you.'
			],
			[
				'Piracy',
				'You can demand cargo from traders, or rob ships you’ve disabled. It pays, and lawful factions will hold it against you.'
			],
			[
				'Cargo in space',
				'Destroyed freighters leave crates behind, and so do you if you jettison cargo. Fly over a crate to pick it up. With a class A tractor beam you can target one and it’s pulled in to you. Class B is for ships instead, if they’re hostile or without power. No outfitter sells class B, but elite captains sometimes leave one behind. Warships and patrols may use theirs to hold you back in a fight, if your ship is smaller. Fly out of its reach, or wait a few seconds for it to let go. Other players see the same crates and can grab them first. After a while, big ships with a class A tractor beam pick up what’s left, and crates are gone after a couple of minutes anyway.'
			],
			[
				'Taking tribute',
				`Something for late in the game. Once your combat rating reaches ${RATINGS[TRIBUTE.ratings[0]].name}, you can hail a small station and demand money. High tech ones only listen to better ratings. It sends out its defense fleet in waves, and landing or losing power means starting over. Beat all of it and the station pays you every day and takes ${TRIBUTE_DISCOUNT * 100}% off its ships.`
			],
			[
				'Bars',
				'Rumors, pilots for hire, people with jobs, music, a dice game with a lot of rules, and Arcadian Stars.'
			],
			[
				'Arcadian Stars',
				'A turn-based card game of actions and reactions, about two ships shooting at each other, played in every bar. You can play the people there, or click another player who’s in the same bar to ask them for a game. The usual guns are always ready, and your cards are special moves on top. You start with a full deck, and cards you find are yours for good. More turn up on missions, in wrecks and with artifacts. A few captains have a card of their own, which you get by hailing them or beating them at a table, and each of those has a rule nobody else’s has. The Cards tab of your status shows what every card does and where to look for the ones you’re missing.'
			],
			[
				'The arena',
				'Orb Station lends you a ship to fight waves of others in, for points and credits. Yours stays in port, so there’s nothing to lose. Shields, ammunition and half of the hull damage are put right between waves, and clearing one quickly is worth more points.'
			],
			[
				'Your helmet',
				'It’s how other pilots see you. Some are there from the start and others are earned by things you do.'
			],
			[
				'Achievements and milestones',
				'Milestones add up as you play, like landing 200 times. Achievements are harder, like surviving 20 days without losing your ship. Each earns you a title to go by, and most earn you a helmet too. The Achievements tab of your status shows how far along you are, and you pick your title on its Pilot page.'
			],
			[
				'Stamps',
				`You get a stamp the first time you fly into a system with a kind of star you haven’t seen, and for landing at stations at least ${STAMP_JUMPS} jumps from Home. The Stamps tab of your status has the ones you’ve got, and hints for the rest.`
			],
			[
				'Captain’s log',
				'A diary of your trips, fights and firsts, by date. It writes itself as you play, and you can read it on the Captain’s log tab of your status.'
			]
		]
	},
	{
		id: 'people',
		title: 'Other players',
		text: [
			'Everyone is in the same galaxy. Players in your system show up as ships with their names over them, and U lists who’s online and where they are. You share the same markets and mission boards.',
			'Fights are shared too. You see other players’ fights in your system and can join in, and everyone who hits a ship gets the kill. Players can’t hurt each other or trade with each other.',
			'Elite ships are too much for one player, and each has an elite captain. The first is Admiral Merrow’s Dreadnought. It roams from system to system, the map shows it when it’s in a system you have on yours, and the captain’s name flashes there while someone is fighting it. Everyone who helps bring it down gets a mission that pays the whole bounty at a port nearby. It also leaves crates of special weapons behind, including a custom one. First to reach a crate gets it, and any outfitter can fit, store or sell what’s in it. You can play the rest of the game alone.'
		]
	}
];

export interface Comparison {
	title: string;
	points: [name: string, about: string][];
}

/** What's the same as in Escape Velocity and what isn't. */
export const ESCAPE_VELOCITY: { intro: string[]; groups: Comparison[] } = {
	intro: [
		'Escape Velocity was a series of space trading and combat games by Ambrosia Software, starting on the Mac in 1996. If you’ve played one, you already know how most of this works. This is a fan’s take on the same idea with its own ships, places and people. It isn’t a remake or a port, though there are a few nods to those games.'
	],
	groups: [
		{
			title: 'The same',
			points: [
				[
					'Flying',
					'Top-down, with momentum. Down turns you against the way you’re drifting, and you have to get clear of stars, planets and the very biggest ships to jump.'
				],
				[
					'The loop',
					'Start in a Shuttlecraft, land, check the board, the market and the bar, and trade up. A jump takes a day and 100 fuel.'
				],
				[
					'Prices and shops',
					'Goods are at low, medium or high, ports have tech levels, and your old ship trades in for a quarter of its worth.'
				],
				[
					'Law and piracy',
					'Legal records, combat ratings, scans, bribes, boarding, capturing, hired escorts and demanding tribute from stations.'
				]
			]
		},
		{
			title: 'Different',
			points: [
				[
					'3D',
					'Ships, stations and planets are 3D models that lean and turn, but you still fly on a flat plane.'
				],
				['Other people', 'It’s online, so the market and the space around you are shared.'],
				[
					'Fighting',
					'Shields wear thin where they’re hit, parts of a ship get damaged, weapons cause heat, and missiles can be jammed.'
				],
				[
					'Extra things',
					'Keeping more than one ship, surveying planets, radar pings, faction languages, a crew with names, achievements, and helmets.'
				]
			]
		},
		{
			title: 'Not here',
			points: [
				[
					'The big storylines',
					'There’s no long campaign for each government, only a few short chains of missions.'
				],
				['Plug-ins', 'There’s no way to add your own ships or missions.'],
				['Strict play', 'Losing your ship never ends your pilot’s career.']
			]
		}
	]
};

/** How much there is of each part of a 4X game. */
export const FOUR_X: { intro: string; points: [name: string, about: string][]; after: string } = {
	intro:
		'Not really. In a 4X game you run an empire, and here you fly one ship. Some of the same ideas show up at that scale.',
	points: [
		[
			'Explore',
			'Yes. The map starts mostly hidden, and there are things to find and get paid for.'
		],
		[
			'Expand',
			`A little. Up to ${TRIBUTE.most} stations can pay you tribute, but you don’t govern them. You can’t build stations, settle planets or claim space.`
		],
		[
			'Exploit',
			'Some. You can trade, mine and collect money from stations. There’s no production, research or supply chain to manage.'
		],
		[
			'Exterminate',
			'Only ship to ship. You can make enemies of a whole faction, but you can’t wipe one out, and its borders don’t move.'
		]
	],
	after:
		'If you’re after something like Stellaris or Master of Orion, this isn’t it. It’s closer to being one of the little ships in the background.'
};
