import { CREW_IDS } from './crew';
import { formatCredits, GOODS, MARKET } from './goods';
import { FLEET } from './hangar';
import { ESCORTS } from './hiredEscorts';
import { FIRST_JOB } from './intro';
import { RATINGS, TRIBUTE_DISCOUNT } from './law';
import { MISSIONS } from './missions';
import { JUMP_FUEL } from './outfits';
import { RARE } from './rareGoods';
import { SHIPS, STARTING_SHIPS } from './ships';
import { STAMP_JUMPS } from './stamps';
import { TRIBUTE } from './tribute';

export type ManualScene =
	| 'overview'
	| 'sortie'
	| 'flight'
	| 'jump'
	| 'trade'
	| 'salvage'
	| 'combat'
	| 'survey';

export interface ManualStep {
	title: string;
	input?: string[];
	caption?: string;
	text: string;
}

export interface ManualChapter {
	id: string;
	index: string;
	title: string;
	intro: string;
	lesson?: { scene: ManualScene; title: string; steps: ManualStep[] };
	topics?: { title: string; items: ManualStep[] }[];
}

const { fuel } = SHIPS.shuttle.specs;
const starters = STARTING_SHIPS.map((id) => SHIPS[id]);
const starterNames = new Intl.ListFormat('en-US', { type: 'disjunction' }).format(
	starters.map(({ name }) => name)
);
const rangeOf = (counts: number[]) => `${Math.min(...counts)} to ${Math.max(...counts)}`;

export const FLIGHT_MANUAL: { title: string; chapters: ManualChapter[] }[] = [
	{
		title: 'Flight school',
		chapters: [
			{
				id: 'overview',
				index: 'Introduction',
				title: 'Life in Orbital Velocity',
				intro:
					'Orbital Velocity is an open-ended space trading and combat game you play in your browser. You captain one ship at a time in a shared galaxy. Take jobs, trade cargo, fight or explore, and put what you earn into your ship and crew.',
				lesson: {
					scene: 'overview',
					title: 'Choose what to fly and what to do',
					steps: [
						{
							title: 'Start small',
							caption: 'Shuttlecraft · Orb Station',
							text: 'Your first ship is unarmed, with room for a few passengers and a small load. Make your first delivery from Orb Station, then decide what you want to save up for.'
						},
						{
							title: 'Trade up',
							caption: 'Longhaul and Battlecruiser · Size D',
							text: 'Work up to a heavy freighter, warship or another hull that suits your work. Larger ships carry bigger loads or heavier guns, and turn and stop more slowly.'
						},
						{
							title: 'Deliver cargo',
							caption: 'Loaded freighter · Approaching port',
							text: 'Run deliveries from the mission board or buy your own freight where it’s cheap. Compare markets, then plan a run that pays for the space in your hold.'
						},
						{
							title: 'Raid a trader',
							caption: 'Pirate raid',
							text: 'Demand cargo over the radio, or disable a trader and board it. Patrols and ports remember who you rob, so piracy changes where you’re welcome.'
						},
						{
							title: 'Take a contract',
							caption: 'Escort · Damaged Cruiser',
							text: 'Escort damaged ships, answer distress calls, hunt bounties or follow leads from people in port. Check the assignment before taking your ship into a fight it can’t handle.'
						},
						{
							title: 'Explore',
							caption: 'Pathfinder · Neutron star',
							text: 'Chart new routes, survey planets and track faint signals. Out past the trade lanes, strange stars and wormholes can change how you fly.'
						}
					]
				},
				topics: [
					{
						title: 'What to expect',
						items: [
							{
								title: 'A pilot’s career',
								text: 'Fly and fight in real time, dock to trade and refit, then choose your next destination. Your contracts, faction standing and ships carry over between sessions.'
							},
							{
								title: 'A shared galaxy',
								text: 'Play solo or meet other pilots along the way. Players share markets and can team up against NPCs. The game is in alpha and currently requires an account with play access.'
							}
						]
					}
				]
			},
			{
				id: 'start',
				index: 'First flight',
				title: 'Your first flight',
				intro:
					'You start at Orb Station with a used ' +
					starterNames +
					', picked at random, and ' +
					formatCredits(MARKET.startingCredits) +
					". Take the dockmaster's coffee delivery to Orb Prime to learn the basics without leaving the Home system.",
				lesson: {
					scene: 'sortie',
					title: FIRST_JOB.title,
					steps: [
						{
							title: 'Leave Orb Station',
							input: ['L'],
							text: "Accept the dockmaster's job, then press L from the main port screen to undock."
						},
						{
							title: 'Fly to Orb Prime',
							input: ['Double-click'],
							text: 'Double-click the planet. Your ship flies there and slows down by itself, and the planet is your target.'
						},
						{
							title: 'Land and get paid',
							input: ['L', 'L'],
							text: 'Press L for clearance, then press L again when you’re close and moving slowly. The delivery completes when you land.'
						}
					]
				},
				topics: [
					{
						title: 'Starting equipment',
						items: [
							{
								title: 'Know your ship',
								text:
									'Your first ship carries ' +
									rangeOf(starters.map(({ specs }) => specs.cargo)) +
									' tons and ' +
									rangeOf(starters.map(({ specs }) => specs.passengers)) +
									' passengers, depending on which one you get. It has an area map. It starts unarmed.'
							}
						]
					},
					{
						title: 'After your first delivery',
						items: [
							{
								title: 'Find the next job',
								text: 'Open the Mission center and pick a delivery one jump away. Check its deadline, your free cargo space or seats, and whether the destination has a port.'
							}
						]
					}
				]
			},
			{
				id: 'flight',
				index: 'Flight & docking',
				title: 'Fly on momentum',
				intro:
					'Your nose and your direction of travel can point different ways. Plan your approach early, especially in a heavy ship.',
				lesson: {
					scene: 'flight',
					title: 'Approaching a station',
					steps: [
						{
							title: 'Power in',
							input: ['W'],
							caption: 'Under thrust',
							text: 'Build speed in clear space and line up your approach before you reach the port.'
						},
						{
							title: 'Keep your drift',
							caption: 'Coasting · Thrusters idle',
							text: 'The Shuttlecraft keeps drifting toward the station while it turns. That same maneuver lets you aim at a pursuer without flying back toward it.'
						},
						{
							title: 'Brake on approach',
							input: ['S', '↓'],
							caption: 'Braking thrust',
							text: 'Hold S or Down to turn against your drift, then thrust to slow down. With retro thrusters or an inertialess drive, S brakes directly. In a fighter, S thrusts backwards.'
						}
					]
				},
				topics: [
					{
						title: 'Flight tools',
						items: [
							{
								title: 'Click to fly',
								text: 'Click in space, or on a planet or station, to fly to that spot and stop. Hold the mouse button to keep flying toward it, then release to coast. Manual steering takes over. You can turn this off in Options.'
							},
							{
								title: 'Select a contact',
								input: ['Tab', 'K'],
								text: 'Click a ship, port or crate to select it. Tab cycles through nearby targets, and K opens the target list. Click the radar for a local system map, where you can click things or their names to select them, zoom with the mouse wheel and drag to look around.'
							},
							{
								title: 'Land or dock',
								input: ['L'],
								text: 'Target a planet or station, ask for clearance, then get close and slow down. Press L again to land. Right-click and choose Land to do it through the context menu. Landing at a port repairs your ship for free. Buy fuel there too, or tick its checkbox to have it done for you.'
							},
							{
								title: 'Change the view',
								text: 'Use the mouse wheel to zoom. The Chase camera button switches between the isometric view and a view behind your ship.'
							},
							{
								title: 'Use fitted equipment',
								input: ['Z', 'Q'],
								text: 'Hold Z for the afterburner if fitted. Q opens the action ring for things like jettisoning cargo, using equipment and giving escort orders.'
							}
						]
					}
				]
			},
			{
				id: 'jump',
				index: 'Map & hyperspace',
				title: 'Plan a hyperspace jump',
				intro:
					'The galaxy map is for routes between systems. The radar and local map are for finding your way around the system you’re already in.',
				lesson: {
					scene: 'jump',
					title: 'Your first jump from Home',
					steps: [
						{
							title: 'Plot a course',
							input: ['M'],
							text: 'Open the galaxy map, select a destination and choose Set course here. Shift-click systems in order to plot your own route.'
						},
						{
							title: 'Get clear',
							text: 'Fly away from nearby stars, planets and other sources of mass. Check the Hyperspace instrument for what’s still blocking the jump.'
						},
						{
							title: 'Engage hyperspace',
							input: ['J'],
							text: 'Press J once the route is clear and you have fuel. The jump drive slows you down, turns you toward the next system and takes you through.'
						}
					]
				},
				topics: [
					{
						title: 'Navigation notes',
						items: [
							{
								title: 'Fuel and time',
								text:
									'A standard jump uses ' +
									JUMP_FUEL +
									' fuel and advances the calendar one day. The Shuttlecraft can make ' +
									fuel +
									' jumps on a full tank, and like all Nomad ships it refills by itself as you fly. In other ships, an empty tank slowly gathers enough fuel for one jump.'
							},
							{
								title: 'Long routes',
								text: 'A hyperspace computer can make consecutive jumps automatically. Freelancer hulls can cross several links in one jump, spending fuel for each link but only one day. They still stop where you or your mission need to.'
							},
							{
								title: 'Read the map',
								text: 'Select a system to see its faction, ports and services. Search for a place by name or type a service like shipyard. Open Key to identify routes and symbols.'
							},
							{
								title: 'Gates and wormholes',
								text: 'Dotted lines show special links. Open hypergates are available to everyone. Restricted gates require a license, and some wormholes have an unpredictable exit.'
							},
							{
								title: 'Reveal more systems',
								text: 'Visiting systems uncovers their neighbors. An area map shows systems within two jumps, and zone maps cover more ground within their own region.'
							}
						]
					}
				]
			}
		]
	},
	{
		title: 'Making a living',
		chapters: [
			{
				id: 'missions',
				index: 'Missions',
				title: 'Find work in port',
				intro:
					'The Mission center lists jobs by ship size. You can take up to ' +
					MISSIONS.most +
					' at once. Stack jobs that share a route and leave room for everyone and everything you’ve agreed to carry.',
				topics: [
					{
						title: 'Working a job',
						items: [
							{
								title: 'Read the offer',
								text: 'Check the destination, pay, cargo or seats needed, and deadline before accepting. Bar patrons and hailed ships sometimes offer work of their own.'
							},
							{
								title: 'Track the objective',
								input: ['I'],
								text: 'Open Missions to see what each job needs next and set course for it. Standard deadlines count jumps as days. Jobs with a separate countdown show their own clock.'
							},
							{
								title: 'Finish the contract',
								text: 'Deliver cargo or passengers to the named port. For other jobs, complete the objective and follow the log to any required return port.'
							}
						]
					},
					{
						title: 'Common assignments',
						items: [
							{
								title: 'Freight and passengers',
								text: 'Live cargo can grow, ice can melt, volatile cargo can detonate if your hull is hit, and scientists may pay a bonus for a peaceful trip. Bring sightseers near each stop and return them to port.'
							},
							{
								title: 'Bounties and patrols',
								text: 'Read the threat rating before taking a bounty. On a contraband patrol, use the loaned ship’s scanner and stay close to each target long enough to finish the scan.'
							},
							{
								title: 'Surveys, searches and rescue',
								text: 'Launch probes for surveys. Follow port clues on a search. For a rescue tow, match the stranded ship’s speed, get alongside and press B to hook up.'
							},
							{
								title: 'Faction and story jobs',
								text: 'Faction work builds standing. Some leads in bars or on boarded ships open short chains with rewards you can’t buy.'
							}
						]
					}
				]
			},
			{
				id: 'trading',
				index: 'Markets & trade',
				title: 'Make a trade run',
				intro:
					'Every market carries a different mix of goods. Look for a port that sells a commodity at Low and another that buys it at High.',
				lesson: {
					scene: 'trade',
					title: 'Buy low, sell high',
					steps: [
						{
							title: 'Compare prices',
							input: ['M'],
							text: 'Select systems on the galaxy map and turn on Market prices to compare the last prices you saw. Bar rumors can point you to a run you haven’t tried.'
						},
						{
							title: 'Buy a load',
							text: 'Open Market at the cheap port and buy what fits, leaving room for any cargo you still need to pick up.'
						},
						{
							title: 'Sell at the destination',
							text: 'Land at the buying port and sell through its Market. A large shipment can move the price because markets are shared by all pilots.'
						}
					]
				},
				topics: [
					{
						title: 'Cargo notes',
						items: [
							{
								title: 'Read local supply',
								text: 'Mines sell ore, refineries sell metals, and new regions often have better price differences. Buying raises prices and selling lowers them. Prices gradually settle back.'
							},
							{
								title: 'Perishable cargo',
								text:
									'Fruit spoils after ' +
									GOODS.fruit.turns!.days +
									' jumps. Young wine matures after ' +
									GOODS.wine.turns!.days +
									' and eventually turns to vinegar. Check remaining time on the Cargo tab.'
							},
							{
								title: 'Rare goods',
								text:
									'Some ports sell goods unique to that port, in small shared quantities. Their value rises with distance up to ' +
									RARE.farthest +
									' jumps from the source.'
							},
							{
								title: 'Check legality',
								text: 'Small arms and stimulants are illegal in many ports. Patrol scans can cost you the load, credits and standing. See Factions & law before you risk a run.'
							}
						]
					}
				]
			},
			{
				id: 'salvage',
				index: 'Mining & salvage',
				title: 'Bring something back',
				intro:
					'Asteroid fields yield minerals. Destroyed ships and old wrecks can yield scrap, equipment and drifting cargo.',
				lesson: {
					scene: 'salvage',
					title: 'Working rocks and wrecks',
					steps: [
						{
							title: 'Break a rock',
							input: ['Space'],
							text: 'Fit an ore scoop and break asteroids. A mining laser does it faster, and an ore pinger can tell you which rocks are worth your time. Miner class ships get ten times as much out of a rock as others do. On those, Space turns mining mode on and off. While it’s on, the turrets find rocks by themselves and the fixed lasers cut whatever rock you point them at. On other ships with guns, click the mining mode tile instead. With no guns at all, hold Space.'
						},
						{
							title: 'Scoop the ore',
							text: 'Fly close to the fragments to pull them into your hold. Without a scoop you only get gravel. Sell the haul through a port market.'
						},
						{
							title: 'Cut or tow a wreck',
							input: ['Space', 'Tab', 'B'],
							text: 'You need a salvage cutter or arm to target a wreck. On a ship without guns, like the Vulture, Space turns the salvage gear on and off. Get close with it on and it takes the wreck apart, targeted or not. You’re slower with it on, so turn it off between wrecks. If you carry guns too, your tools start by themselves. To tow it in whole, match its drift, get alongside and press B if your ship can pull it.'
						}
					]
				},
				topics: [
					{
						title: 'Working in the field',
						items: [
							{
								title: 'Recover crates',
								text: 'Fly over a drifting crate to pick it up. With a class A tractor beam, target the crate to draw it in. Other pilots can collect the same crates, and abandoned cargo won’t last forever.'
							},
							{
								title: 'Sell the haul',
								text: 'Ports only buy the rarer minerals. The Shoals Cooperative in the Far Shoals is a good buyer. Land with a wreck in tow at a port that buys scrap to sell it.'
							},
							{
								title: 'Scoop gas',
								text: 'Systems inside the nebulae on the map have clouds of gas drifting around. Fit a gas scoop and fly through them to fill your hold. Without one you only clear a path. The gas is back a few minutes later.'
							},
							{
								title: 'Fly inside a nebula',
								text: 'A few systems with no one in them are right in the thick of it, with lightning, gas too dark to see through or currents that push you around. The gas in there is worth the most. If it glows and crackles in a line across you, get off that line.'
							},
							{
								title: 'Try fishing',
								input: ['X'],
								text: 'Fly a Puffin, which has the gear built in. Cast toward the pointer and click the bobber when it’s pulled. Look for fish buyers in port.'
							}
						]
					}
				]
			},
			{
				id: 'exploring',
				index: 'Surveys & signals',
				title: 'Explore off the trade lanes',
				intro:
					'Farther from the settled systems you’ll find strange stars, empty routes and signals worth investigating. Carry extra fuel and bring the tools for the work you want to do.',
				lesson: {
					scene: 'survey',
					title: 'Find a signal or survey a world',
					steps: [
						{
							title: 'Ping for an echo',
							input: ['R'],
							text: 'When radar picks up a faint signal, ping to get an echo ring. The signal lies somewhere on the ring.'
						},
						{
							title: 'Triangulate',
							input: ['R'],
							text: 'Move to two other spots and ping from each. Fly to the marked intersection to investigate the signal.'
						},
						{
							title: 'Launch survey probes',
							input: ['P'],
							text: 'With probes fitted, target or point at a planet and launch. The first survey of a world pays, with Earth-like worlds worth the most.'
						}
					]
				},
				topics: [
					{
						title: 'Exploration notes',
						items: [
							{
								title: 'Watch for hazards',
								text: 'Black holes pull your ship. Neutron stars, anomalies and other hazards can interfere with instruments. Allow room to turn and keep a route out.'
							},
							{
								title: 'Keep what you find',
								text: 'Hidden signals can turn up credits, flight recorders and artifacts. The Artifacts tab in Ship status shows your collection and hints at where to look for more.'
							},
							{
								title: 'Record discoveries',
								text:
									'Discovering a new kind of star and visiting stations at least ' +
									STAMP_JUMPS +
									' jumps from Home can earn stamps. In a Nomad class ship you also earn the golden version, the Nomad stamp. See Stamps and the Captain’s log in Ship status.'
							}
						]
					}
				]
			}
		]
	},
	{
		title: 'Ship & crew',
		chapters: [
			{
				id: 'combat',
				index: 'Combat & boarding',
				title: 'Fight, disengage or board',
				intro:
					'You can drift one way and shoot another. A shield recharges, but hull damage stays with you. Decide whether you want to destroy a ship before you keep firing at a disabled one.',
				lesson: {
					scene: 'combat',
					title: 'From contact to boarding range',
					steps: [
						{
							title: 'Pick the hostile',
							input: ['N', 'Tab'],
							text: 'Press N for the closest hostile, or Tab to cycle targets. The target instrument shows its shield and hull.'
						},
						{
							title: 'Fire your weapons',
							input: ['Space', '1–4'],
							text: 'Point fixed guns at the target and hold Space. Turrets aim for you. Use slots 1 through 4 for fitted missiles and other secondary equipment. Miner class ships have no guns, only a small defense turret that fires by itself. A Breakwater has only turrets, which fire by themselves. Space opens its command grid and brings the ship to a stop, and there slots 1 through 4 order artillery, a broadside, drones and escorts. When one fires artillery at you, red circles show where the shells will land.'
						},
						{
							title: 'Stop firing and board',
							input: ['B'],
							text: 'When the ship loses power, cease fire and match its drift. Get alongside and press B to board for fuel, credits, cargo, equipment or a chance to capture it.'
						}
					]
				},
				topics: [
					{
						title: 'Surviving the fight',
						items: [
							{
								title: 'Watch power, ammunition and heat',
								text: 'Energy weapons draw power. Launchers and some guns need rounds from the Ammo depot. Heat slows turning and reloading. V vents heat with a coolant flush fitted.'
							},
							{
								title: 'Fly fighters differently',
								text: 'Fighters share energy between weapons, shields and afterburners. Make a pass and pull away to recharge if you’re running low.'
							},
							{
								title: 'Learn your fighter’s keys',
								input: ['1–5'],
								text: 'Each fighter has its own fixed abilities on these keys, such as bombs, a cloak or a burst. On ships with bombs, tap 1 for a bomb and hold it for a mine. All of them have rockets on 4, and a portal on 5: press it once to mark a spot and again to come back to it.'
							},
							{
								title: 'Shots keep your speed',
								text: 'Bullets, shells and bombs carry on the way your ship was going when you fired. A bomb dropped at full speed keeps flying ahead, so turn away after you let it go.'
							},
							{
								title: 'Use your equipment',
								input: ['5', 'F'],
								text: 'Use 5 to launch or command carrier craft. F activates fitted stealth equipment. A class B tractor beam can pull a hostile or disabled ship within reach.'
							},
							{
								title: 'Break contact',
								input: ['Y', 'J'],
								text: 'Put distance between yourself and enemy guns, jump away when clear, or hail a pirate to see if they’ll take a payoff.'
							},
							{
								title: 'Recover from a loss',
								text: 'If your ship is destroyed, you can recover it at a port for a fee. You keep fitted equipment and active missions, and lose goods bought for trade.'
							}
						]
					}
				]
			},
			{
				id: 'fleet',
				index: 'Ships & crew',
				title: 'Build a ship for the job',
				intro:
					'Buy ships at a Shipyard and fit them in an Outfitter. Check capacity, hardpoints, fuel range and license requirements before spending. Ports carry different stock.',
				topics: [
					{
						title: 'Fitting and staffing',
						items: [
							{
								title: 'Fit and store equipment',
								text: 'The Outfitter has a tab for each part of your ship: secondaries, guns and turrets, sensors, and other equipment. Drag things on, off and between slots there. The Storage tab shows the ships and equipment you keep here and at other ports. In the shop, select an item to see it in use and compare what it changes before buying.'
							},
							{
								title: 'Keep a fleet',
								text:
									'You can own up to ' +
									FLEET.most +
									' ships. Store spare outfits, keep different hulls for different work, and check where your ships and stored equipment are before switching.'
							},
							{
								title: 'Hire escorts',
								input: ['E', 'T'],
								text:
									'Hire bar pilots or keep captured ships, up to ' +
									ESCORTS.most +
									' escorts. E cycles orders and T sends them after your target. Pick a formation in Ship status. Extras go adrift if you lose a ship whose hold you were using.'
							},
							{
								title: 'Recruit crew',
								text:
									'There are ' +
									CREW_IDS.length +
									' crew members to meet in bars, on missions and aboard ships. Seat them on the Crew tab to use their bonuses. Experience improves those bonuses over time.'
							},
							{
								title: 'Review your progress',
								input: ['C'],
								text: 'Ship status has your loadout, weapon slots, escort orders, standing, skills and licenses. The Shipyard shows a hull’s class and tier, and higher tiers are sold at ports with better tech.'
							}
						]
					}
				]
			},
			{
				id: 'law',
				index: 'Factions & law',
				title: 'Know who controls the port',
				intro:
					'Factions remember your work and what you do to their ships. Good standing can earn discounts, ranks, pay or access. Bad standing can get you turned away or attacked.',
				topics: [
					{
						title: 'Lawful and unlawful work',
						items: [
							{
								title: 'Talk first',
								input: ['Y'],
								text: 'Hail a selected ship, planet or station to see what it has to say. This can turn up work, a warning or a chance to bribe your way out of trouble.'
							},
							{
								title: 'Read local law',
								text: 'Patrols can scan and confiscate contraband, fine you and lower your standing, but they can’t scan Freelancer hulls. Landing with forbidden cargo can lead to prison. Port authority handles licenses and pardons where available.'
							},
							{
								title: 'Take up piracy',
								text: 'Demand cargo over the radio or rob ships you disable. Lawful factions will hold it against you, and allies and enemies may react too.'
							},
							{
								title: 'Demand tribute',
								text:
									'At ' +
									RATINGS[TRIBUTE.ratings[0]].name +
									' combat rating you can challenge smaller stations. Defeat the defense waves to receive daily tribute and a ' +
									TRIBUTE_DISCOUNT * 100 +
									'% ship discount there.'
							},
							{
								title: 'Listen and learn',
								text: 'You can learn faction languages from conversations. Click dialogue or mail to keep notes, and check Port authority for letters at ports with mail service.'
							}
						]
					}
				]
			}
		]
	},
	{
		title: 'The wider galaxy',
		chapters: [
			{
				id: 'people',
				index: 'Other pilots & port life',
				title: 'Share the galaxy',
				intro:
					'Markets, mission boards and NPC encounters are shared. Other players appear as named ships in your system. You can fight NPCs together and play cards against one another.',
				topics: [
					{
						title: 'Flying with other pilots',
						items: [
							{
								title: 'Find other players',
								input: ['U'],
								text: 'Open the pilot list to see who is online and where they are. Read message beacons in space or leave one from the right-click menu or the Q ring’s Social menu.'
							},
							{
								title: 'Join a shared fight',
								text: 'Help another pilot take down an NPC. Elite captains are designed for cooperation. Participants can claim the bounty, and special loot goes to whoever collects it first.'
							},
							{
								title: 'Watch for shared goals',
								text: 'Some ports and system events offer work the whole community can contribute to. Check what a port or mission is asking for when you arrive.'
							}
						]
					},
					{
						title: 'Between jobs',
						items: [
							{
								title: 'Visit the bar',
								text: 'Talk to the regulars for rumors, work and hires. Listen to the radio, play dice or challenge a patron or another player to Arcadian Stars, the turn-based card game. See Cards in Ship status for your collection.'
							},
							{
								title: 'Train in the arena',
								text: 'Orb Station lends you a ship for waves of combat. Earn points and credits while your own ship stays in port.'
							},
							{
								title: 'Make your pilot your own',
								text: 'Achievements and milestones earn titles and helmets. Equip them on the Pilot tab. The Captain’s log records trips, fights and firsts as you play.'
							}
						]
					}
				]
			},
			{
				id: 'reference',
				index: 'Quick reference',
				title: 'Quick reference',
				intro:
					'Orbital Velocity is an open-ended space trader. The Star guides menu also has a full Controls reference and illustrated catalogs for ships, equipment, space objects and helmets. Playing during alpha requires an account with access.',
				topics: [
					{
						title: 'Keys to learn first',
						items: [
							{
								title: 'Fly by hand',
								input: ['W', 'A', 'S', 'D'],
								text: 'Thrust, turn left, face against drift, or turn right. The arrow keys do the same.'
							},
							{
								title: 'Land or take off',
								input: ['L'],
								text: 'Ask for clearance and land when close and slow. On the main port screen, take off.'
							},
							{
								title: 'Travel between systems',
								input: ['M', 'J'],
								text: 'Plot a course on the map, then jump when clear.'
							},
							{
								title: 'Open flight references',
								input: ['H', 'C', 'I'],
								text: 'Open Controls, Ship status or Missions.'
							},
							{
								title: 'Play with a controller',
								text: 'Connect one and press a button on it. The left stick points the ship, the left trigger speeds it up and the right one fires. Controls lists the rest.'
							}
						]
					}
				]
			}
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
					'Start in a small shuttle, land, check the board, the market and the bar, and trade up. A jump takes a day and 100 fuel.'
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
