export interface Release {
	version: string;
	/** Year, month and day. */
	date: string;
	changes: string[];
}

/** What changed in the game, newest first. */
export const CHANGELOG: Release[] = [
	{
		version: 'v0.004.85',
		date: '2027-01-01',
		changes: [
			'The Ships page in the Codex has a 3D lineup next to the cards, sorted by class or by size. Ships are at the size they fly at, and clicking one opens its page.',
			'On a ship’s page in the Codex you can drag the ship to turn it, see it with more or less on board, try other looks it can have with Randomize, and compare it to a person with Human Height.',
			'The Codex has a button next to the ✕ that makes it fill the screen.',
			'Every page of the Codex has an address of its own now, so you can link to it. On the Ships page that includes how they’re sorted and shown.',
			'New ship: the Wolverine, a tier 4 Hallam that mines and salvages. Bucket wheels at the front chew through rocks while robot arms pull wrecks apart, and Space turns it all on or off.',
			'The Breakwater has a command grid. Space pulls the view way out and puts a grid over space, where you see and can target every ship in the system that isn’t hiding, with its shield, hull and what it’s doing. The ship comes to a stop while it’s open. Keys 1 to 4 pick your orders: drop an artillery salvo on a spot, fire a broadside off one side, and send your drones or escorts after a ship or to guard a place. The wheel zooms out to the whole system, dragging moves the view and right-click turns the ship. Breakwaters flown by others fight the same way.',
			'Artillery shells do 2.5 times as much damage. They land where they were plotted, so a ship that turns away in time gets off free. Red circles show where hostile artillery will land, and fill up until it does.',
			'The Breakwater, Crucible, Anvil, Dreadnought and Spearhead have turrets where their fixed guns were, and the Breakwater has no secondary slots any more. Guns and launchers that no longer fit are in your storage at Orb Station.',
			'Arcadian Stars against another player: colors now say how each ship is placed. Red is where they have a target lock on you, green is where you’re in cover and take 30% less, and yellow is neither. A line over each round shows the same for their ship.',
			'You can play Arcadian Stars with anyone who’s in a port with a bar, wherever that is. The card game’s page lists them, and a challenge can be answered from any page of the port.',
			'When you ask another player for a game of Arcadian Stars, you pick whether you both use your own decks or starter decks.',
			'You can watch two players’ game of Arcadian Stars if one of them is in the same bar. Press Watch on the card game’s page, or click them in the room.',
			'Arcadian Stars battles have a new bar at the top, with both captains, their hull, the turn and what’s going on.',
			'Maneuvers in Arcadian Stars are cards now, and nothing stops the game to ask for one every third turn anymore. A maneuver changes the battle for both ships for three turns, or until someone plays another one. Close in and Pull away are always there, and Hold steady, Into the clouds and Get behind them are new cards to find for your deck. Other captains and players can use them too.',
			'Cyberpuck 2070 against another player is a lot smoother. Your own hits happen the moment your paddle touches the puck, and the other player’s paddle keeps up better.'
		]
	},
	{
		version: 'v0.004.84',
		date: '2026-12-31',
		changes: [
			'The story that starts in the bars at Home goes on. Once you’ve been paid for the job at Hollow Crown, look for Lucan Vey in a bar at Home again. He has more work, and a ship to lend you for it.',
			'Ships that aren’t in a fight fly smoothly now, even on a slow or uneven connection. They used to twitch or jump back when news from the server came late.',
			'The fuel gauge moved from your ship’s panel to the panel for your course, right below it. That panel no longer has a title, so your destination is at the top.',
			'When you arrive in a system, its name comes up in large letters, with the region it’s in underneath.',
			'Every ship can fly where you click now, so the nav computer is gone from the outfitter. Following ships, Match Speed and flying in to land with L work on every ship too.',
			'Options has a Click to fly switch. With it off, clicking only picks targets, and you can still send your ship places from the right-click menu.',
			'Clicking a planet or station flies to the spot you clicked as well as targeting it. Double-click to fly to the middle of it.',
			'Ships land on whatever part of a planet they reach first, and take off from there again. They used to all go for the middle. It’s the same when your own ship flies in by itself, and at stations, where ships stay a bit further in from the edge.',
			'The radio is live now: each station plays the same song at the same time for everyone, in bars too. Pause it and it picks up where the station is by then. Each bar still has a station of its own.',
			'In bars, the radio is easier to spot at the top. It shows which station is on, and clicking it opens the radio. You can switch between Radio, Manual and Off there. Off keeps it off in other bars too.',
			'The radio has a switch between Radio and Manual. It starts on Radio. Pick a station or a song yourself and it goes to Manual, which plays only what you pick, also when you walk into a bar. Switch back to Radio to hear what’s on right now.',
			'Ships can get properly dirty now, with streaks down the hull, grime in the seams, soot near the engines and chipped paint. How dirty varies from ship to ship, and workboats get the worst of it.',
			'You can change the keys now, and the buttons on a controller. Controls is a tab of Options: click a key, then press the one you want. Each action can have two, and hints around the game show the keys you picked.',
			'Options has tabs for Graphics, Sound, Game and Controls, and Reset only sets back the tab you’re on.',
			'New pilots get the keys for flying as a list, one to a line, instead of a paragraph.',
			'The Fighter class is rebuilt. There are eight ships now, each with its own job, and they’re a lot faster, with more energy that comes back quicker.',
			'Two new fighters: the Bobcat, a light interceptor with swing wings, and the Kraken, which has a cloak, a decoy and one gun that reaches very far.',
			'The Doorstop, Fighter, Sledge, Heavy fighter, Gunboat and Zenith have new looks that show what each one does.',
			'Fighters come with their own guns and abilities, and those can’t be changed. Space fires the guns, and keys 1 to 5 do things like drop bombs and mines, fire a burst all around you, shove everyone away or stop others from jumping. The outfitter and the Codex list what each ship has.',
			'Every fighter has rockets on 4, for a short burst of speed, and a portal on 5. Press it once to mark a spot and again to go back there. What you use up comes back after a while.',
			'If you have a fighter with other weapons on it, they’re in your hold now.',
			'Fighters turn and speed up more like each other now, and S or Down thrusts backwards instead of turning them around, so you can back away while you keep shooting. Dropping a bomb kicks you back a little.',
			'Bombs keep all of your ship’s speed when you drop them, as bullets and shells already did, so you can let one go and turn away while it flies on.',
			'Systems inside the nebulae on the map now have clouds of gas drifting around. You clear them as you fly through, and they’re back a few minutes later.',
			'There’s a gas scoop in the outfitter. Fit one and the gas you fly through goes into your hold. Hydrogen is in the outer parts of a nebula and xenon deeper in.',
			'Nine systems lie right inside a nebula, with lightning that rips right across, gas too dark to see through, or currents that push your ship around. The plasma in there is worth the most.',
			'Ships fade away in the thick gas in there. Your target stays picked and shows up again once you’re close. Ships that are after you can lose you too, until you fire or they get close.',
			'The Cloaking device and the Shroud only fit Freelancer, Fighter pilot, Patrol captain, Commander and Fleet captain class ships now. If you have one on another ship, it’s in your storage at Orb Station.',
			'Helmets are pixel art everywhere now, like the ones in bars.',
			'Mining lasers and mining turrets reach past your own escorts and fighters now, so those don’t get in the way or get hurt. Other ships still block them.',
			'Miner class ships don’t take guns anymore, only tools. Space turns mining mode on and off: the turrets find rocks by themselves, and the fixed lasers run when there’s a rock ahead. They all have a small built-in turret that fires by itself at ships that are after you. If you had guns on one, they’re in your storage at Orb Station.',
			'Other ships that carry guns next to mining tools get a mining mode tile too. Click it to mine. Space only fires the guns now.',
			'Rocks give Miner class ships ten times as much as before, and the Miner, Grizzly and Overburden hold 10 t of what only comes out of rocks, such as copper, titanium and gemstones, in 1 t of space, up from 3. Ore and metals still take what they did. Other ships get what they always did.',
			'The boxes at the bottom for your secondaries and abilities have a new look. They’re bigger, the key to press is much easier to see, and each box has a color of its own. Bombs and all the fighter abilities have new icons. When your ship loses power, the boxes go gray and glitch.',
			'The Report issue window lists the three players who’ve sent the most reports.',
			'Windows, menus and tips have a solid background and a heavier shadow, so what’s underneath doesn’t show through when they’re stacked.',
			'Headings and the open tab are gold in every window, and text is easier to read: names are blue, values are white and notes are gray.',
			'The Codex sorts ships by class now, in a row with a column for every tier, so you can see what to save up for next. The icons beside a class are its bonuses, and its name opens its page. You can still sort by size.',
			'The Codex knows where the rarer kinds of planets and stars are now. It used to say “Nowhere yet” for most of them.',
			'Planets, stars, stations and everything else in space have the same kind of card in the Codex as ships do, with what type each one is behind its picture. The Places page shows each system as its star with everything else in a line beside it.',
			'The Codex’s start page has a panel for each topic now, so you can see every page at once.',
			'Only the Puffin can fish now, and its gear is built in, so you don’t need a fishing rig. If you had one, it’s gone and you got your credits back. The Gone Fishing bonus is gone too.',
			'Pocket Change and No Big Deal are one Nomad bonus now, called Small Expenses. It does the same as the two did. Scenic Route is called Nomad Stamp now, and so are the golden stamps it gives you.',
			'Patrol captain class ships have a new bonus, Shakedown. They have a contraband scanner built in, and some civilian ships have contraband aboard. Scan one, hail it, and it pays you to forget what you saw. Each ship pays once.',
			'Commander class ships have a new bonus, Battle Hardened. You deal 5% more damage for every 10 seconds in combat, up to 50%. It’s gone 15 seconds after the last hit.',
			'Fleet captain class ships have two new bonuses. With Flagship, friendly ships near you get their shields back faster, other players included. With Fresh Wings, a fighter you lose is replaced after 45 seconds.',
			'On every other ship that carries fighters or drones, the ones you lose are gone until you land. They used to be replaced right away.',
			'What each class bonus does is explained in a sentence now, and the bonuses line up in the shipyard.',
			'The star map’s panel for a system is one list now: the star, its planets with their moons and stations under them, and the gates. Icons show what each port has. Click a port to see its prices, and a note to read all of it.',
			'Everything in the Codex has the same kind of card now, without boxes around them. Weapons show their kind of damage in its own color, and weapons and ship systems show the smallest size of ship that can fit them.',
			'The Codex’s Classes page has a part for every class now, with what it’s for, its bonuses, its ships and what they cost. Sizes shows a ship of each size at the same scale, the equipment that needs a bigger ship, and how close ships have to be to lock onto each other.',
			'Pages in the Codex have a new layout. The name is at the top left, with the pictures in a row under it, the main numbers in large type and the rest in groups. Comments are beside that, and a button at the top goes to them.',
			'Captains have their ship next to them in the Codex, in its own colors and in pixel art. Their pages say a lot more too: how they fight, where to find them, what they say, who they get along with and their card in Arcadian Stars. Beat them at cards and you can see their whole deck there.',
			'The Codex’s Ammunition page shows the missiles, torpedoes, mines and shells themselves now instead of icons, and most of them turn in 3D on their own page.',
			'New pilots get the mouse controls next to the keys for flying.',
			'After the coffee, the dockmaster has one more errand for new pilots, one jump away. Look for it in the bars in the Home system. If you’ve been flying for a while, you can take it too.',
			'Once that’s done, someone in a bar around there has a job that isn’t on any board.',
			'There’s one more person who can join your crew.'
		]
	},
	{
		version: 'v0.004.83',
		date: '2026-12-31',
		changes: [
			'Bars have a Cyberpuck 2070 table. Click the square table in the room to play. Flick the puck past the other paddle to score, off the side rails if you like. First to seven wins.',
			'There are nine opponents, from Dockbot, who’s there for practice, to Knuckle, and three difficulties. The puck is slower on Easy and your paddle is a little wider. On Hard the puck is faster. The list marks who you’ve beaten on each.',
			'You can also invite another player in the same bar to a game of Cyberpuck. Those games have their own Multiplayer difficulty, with the puck as slow as on Easy.'
		]
	},
	{
		version: 'v0.004.82',
		date: '2026-12-31',
		changes: [
			'New pilots start in a Shuttlecraft, Tide Hop, Foldwing or Clinker, picked at random. The It Still Runs achievement counts all four.',
			'Nomad class ships, such as the Shuttlecraft and the Puffin, have six bonuses that make them easy to live with. You can read them beside the radar, at the shipyard and in the Codex.',
			'Live and Let Live: pirates and warships of factions that are hostile to you leave Nomad ships alone, unless you start a fight. Ships that a mission or an encounter sends after you still come.',
			'Pocket Change: Nomad ships pay a fifth of the usual price for fuel and ammunition.',
			'No Big Deal: getting a destroyed Nomad ship back costs 2% of what it sells for, instead of 10%.',
			'Slow Refill: Nomad ships gather a jump of fuel every 50 seconds as they fly, until their tanks are full.',
			'Gone Fishing: in Nomad ships, the waits before a space fish bites are half as long, and you have 2.6 seconds to click instead of 1.3.',
			'Scenic Route: stamps have a gold version now, for going there in a Nomad ship. You still get the normal one in any ship. For stamps you already have, go back in a Nomad ship to get the gold one.',
			'Your name and the number of pilots in the system no longer show at the bottom left while you’re landed or in the menu. In flight, both are still in the panel under the radar.',
			'The bottom of the landing screen says how many people are online. Click it to see who and where they are. Cargo, passengers and ammo are stacked there now to make room.',
			'A ship’s own page in the Codex shows the same price as the shipyard. It used to leave out the weapons the ship comes with.',
			'When a port gives you a discount, the shipyard and outfitter show the original price crossed out under yours.',
			'Busy ports now have workboats going about their jobs: service barges, refuse scows, push tugs, dock loaders and more. They fly between a system’s ports all day, and no two look quite alike.',
			'The ship catalog has a Randomize button that shows other looks a ship can turn up with.',
			'Ships no longer offer to help with your shield while you’re cloaked, or while it recharges afterward.'
		]
	},
	{
		version: 'v0.004.81',
		date: '2026-12-30',
		changes: [
			'Three more small ships are in the Nomad class at tier 1, next to the Shuttlecraft. The Tide Hop takes 8 passengers and 9 t of cargo for 10,200 cr. The Foldwing takes 6 passengers and 8 t for 10,400 cr, and is the fastest of them. The Clinker takes 4 passengers and 11 t for 9,800 cr, has the most hull, and is the slowest. You’ll see other pilots flying them too.',
			'The Nutcracker is called the Blackjaw now, and it has a new look. It’s dark gray instead of green, with a smooth, curved shell and finer detail. It flies the same as before.',
			'Report an issue keeps what you typed when you close it, so you can go and check something first. The button says Continue report until you send it or press Discard. Reloading the page still clears it.',
			'Fly here and Fly there go all the way in one go. Over longer distances, the ship used to stop a little short and then fly the rest.',
			'Equipment sells back for what you paid for it. If you bought it with a discount, that’s what you get back, instead of the full price. What you found, or already had before this update, still sells for its full price.',
			'There are ten more kinds of anomalies to come across. They’re as rare as before, and still don’t do anything to you or your ship.'
		]
	},
	{
		version: 'v0.004.80',
		date: '2026-12-30',
		changes: [
			'Bars list the players who are in them at the top left, starting with you. An icon after a name says if they’re listening in, at the bartender, at the Space dice or at the card table.',
			'Who’s online says when someone is talking to a bartender.',
			'When you hail someone, friendly choices are green and hostile ones, such as demanding their cargo, are red. The rest are still blue.',
			'F1 opens the Codex, and closes it again.',
			'The Blockade runner is called the Valkyr now, and it has a new look. It’s darker and smoother, with gold cockpit glass around the nose, short guns on its sides, wings that angle down and open intakes on its four engines. It flies the same as before. You can read where it came from on its Background tab in the shipyard, or in the Codex.',
			'The game no longer crashes when you open Missions on the Status screen while two ships are following you for a mission.'
		]
	},
	{
		version: 'v0.004.79',
		date: '2026-12-30',
		changes: [
			'When you go through a gate with several ways out, the message at the bottom names the place you picked. It used to name the first one on the list.',
			'The Runner class is called Freelancer now, and its ships go two systems in one jump. The Azimuth goes three. It takes one day, and a jump of fuel for each system. They don’t go past a stop you added or a system your mission is in.',
			'Freelancer class ships have a new bonus, No Questions Asked: patrols and customs can’t scan them, whatever they carry.',
			'Passenger pilot class ships have a new bonus, Full Complement: they all have 5 crew seats, as many as the biggest ships, even the little Jitney. Their free fuel is called On the House now.',
			'Mission centers have smuggling jobs, at ports that don’t mind the goods. You bring contraband to a port where it’s illegal, for about twice what an honest delivery pays. Any ship can take one, but if a patrol scans you it takes the load and fines you, and the job is lost. Some have a deadline that only a ship that jumps two systems at a time is likely to make, and those pay the most.',
			'The Shuttlecraft you start in has a class now, called Nomad. The Puffin is in it too, at tier 2, instead of being a Miner ship.',
			'Explorer class ships fill in the map two jumps out wherever they go, with no Area map aboard. With a map, they see a jump further than other ships do.',
			'Fuel costs credits now. Buy it at a port with the Buy fuel button, or leave its checkbox ticked to fill up whenever you land and leave. The Ammo depot has a checkbox too, which fills your magazines whenever you land. It’s 50 cr a jump in the Shuttlecraft and a few thousand in the biggest ships. If you can’t pay, you still get enough for one jump. Passenger pilot class ships get it for free.',
			'Not everywhere has fuel. Ports do, but empty planets and stations waiting to be rebuilt don’t, so take enough with you when you go far out. The map shows who sells it, and you can search for fuel there.',
			'If you fly a Trader class ship and have a standing of +30 with Tally Mercantile, its Port authorities can hire you. Its freight gates let you through for free then, without the license, as long as you’re in a Trader ship.',
			'The Bailiff, the old patrol cutter, is gone, and the Chandler is called the Bailiff now. It’s a military transport, with room for 40 passengers instead of 16 and 260 t of cargo instead of 320. It’s a little faster, costs 1,042,000 cr instead of 962,000 and is tier 2. If you have an old Bailiff, it’s one of these now, with your equipment aboard.',
			'The Truncheon is the first Patrol captain ship now, at tier 1. It costs 680,000 cr instead of 1,072,000. It’s still the fastest of them, but it’s a bit slower than it was, with less shield and hull, less room for equipment, three secondaries instead of four and 6 jumps instead of 7.',
			'Patrol missions rent you a Truncheon now.',
			'The Zenith is the top Fighter pilot ship now, at tier 6. It’s as fast as ever and turns as wide as before, with 250 hull instead of 90, 330 energy instead of 155, more than twice the room for equipment, a fourth secondary and 4 jumps instead of 3. It costs 666,000 cr instead of 426,000.',
			'The Sledge is tier 3 now and costs 408,000 cr instead of 698,000. It’s still slow and tough for its price, but with less hull and energy than it had, less room for equipment and three secondaries instead of four. If yours has more on it than fits now, the rest is in storage.',
			'The Heavy fighter is tier 4 now. It and the Gunboat have a bit more hull, energy and room for equipment, and cost 50,000 cr more.',
			'Freight baron ships hold far more cargo and cost far more. The Caravan is the smallest, with 4,500 t for 8,448,000 cr, and the Hinterland the biggest, with 40,000 t for 90,866,000 cr. If you own one, it has the bigger hold already.',
			'Freight baron ships have contracts of their own at the Mission center: resupplying planets, repairing stations and building colonies. Other ships can’t take them. They pay by the size of the load, how far it goes and what the ship for it costs, from around 600,000 cr to well over 10,000,000.',
			'Buying or selling a lot of one good moves its price a fifth as much as before, for everyone.',
			'The market has a 1,000 t button when you fly a Freight baron ship.',
			'An escort adds at most 3,000 t to your hold, and a ship you board has at most 4,000 t aboard.',
			'Planets with no port have a view from the ground now when you land: craters, dunes, ice or whatever the planet is made of. They used to show a landing pad and buildings that weren’t there. Where there’s no air, the sky is black with the system’s nebula in it.',
			'The other planets of the system are in the sky when you’ve landed on one. Where there’s air, snow, sand or embers blow past, unless you have reduced motion on.',
			'In Firefox on Windows, landing on a planet shows the view from the ground too, instead of the planet from space. The first time on each type of planet it takes a few seconds, and you see the planet from space until then.',
			'Places with nothing on them are marked Desolate when you target them or land there. The Ammo depot is only at ports now, so you can’t fill up on ammunition in the middle of nowhere anymore.',
			'Destroyed ships leave a wreck now, which drifts around for about 12 minutes. With a salvage tool you can target it and cut it up for scrap, machinery, electronics and sometimes a weapon that’s still in one piece.',
			'There are three salvage tools at the outfitter: a cutter, a cutter turret and an arm. The arm has to get closer, but it’s faster and gentler, so more equipment comes out whole.',
			'Cutters slowly draw a wreck toward you while they’re on it. They pull harder the further off it is, and stop once it’s close enough for the arms. Heavy wrecks come slower.',
			'You can tow a wreck too, even one much bigger than your ship. Target it, get alongside and press B, then land somewhere that buys scrap.',
			'Old wrecks drift in some of the far systems. The map says which ones once you’ve been there or have a chart, and bartenders know about the closest.',
			'The Vulture is a new tier 2 Miner ship for salvage work, with robot arms that reach out and pull wrecks apart, cutters and a hold built for scrap: 5 t of it takes 1 t of space, so it holds up to 1,200 t. It costs 480,000 cr.',
			'On a ship with salvage tools and no guns, like the Vulture, Space turns the salvage gear on and off. The arms come out, the rollers and the belt run and amber lights go around while it’s on, and it takes apart any wreck you get close to, without targeting it first. The Vulture has a tractor turret too, which pulls in crates by itself while the gear is on. It leaves the pieces you’re cutting off alone, as those drift over to you anyway, unless one misses. Your top speed is a quarter lower with it on, so stow it between wrecks.',
			'New Caravans, Heavy freighters and Tankers come with a tractor turret in place of one of their gun turrets, as they turn too slowly to go after crates.',
			'When a lot of ships get destroyed in one place, salvage ships usually show up. They circle the edge of the fight, and once it’s quiet they cut up the wrecks or tow them away. When there’s nothing left for them, they wander off and jump out. They mostly stay away if you have salvage tools yourself.',
			'If you lose your ship with salvage ships around, they all go for your wreck.',
			'Miner class ships have a bonus called Undesired Cargo. Because your cargo is rocks and scrap, pirates don’t hunt you or attack you unprovoked. If you start a fight with them, they fight back, and pirates a mission or an encounter sends after you still come.',
			'Your ship’s class bonuses have icons next to the radar while you fly. Point at one to read exactly what it does, with the numbers. The ones without a name got one: On the Payroll for Trader ships, Heavy Lifting for Freight barons and Wayfinder for Explorers.',
			'Your ship’s panel has a Hold bar under Heat. It fills up as your hold does, and the number is how many tons of space you have left.',
			'You can play with a controller now, Xbox or PlayStation style. The left stick points your ship, the left trigger is thrust and the right trigger fires. On a controller without sticks, the D-pad flies instead. Turn off Directional controls in Options if you’d rather have left and right turn the ship. It works in the map, the menus and ports too, and what’s on screen names the buttons instead of the keys while you use it. Controls under Star guides has the full list.',
			'Your name, credits, the radio, FPS and latency share one panel at the bottom right now, instead of a box each. How many pilots are in the system is there too, next to your name instead of on the radar. While the radio plays, it shows the name of the song. You can still click each part.',
			'How to Play is a flight manual now, split into chapters you can page through. Many of them have a short demo with the game’s own ships, which you can pause or go through step by step.',
			'The system map, which opens when you click the radar, has names on everything it shows now: ships, crates, wrecks and messages as well as places. When it gets crowded, some names only show once you zoom in.',
			'Click anything on the system map, or its name, to target it. The mouse wheel zooms in and out, and once you’re zoomed in you can drag the map around. The menu for flying somewhere is on the right mouse button.',
			'The bottom right corner of the system map says how far across the system is, in light seconds (Ls).',
			'On the radar and the system map, ships are triangles that point where their nose does. Planets are circles, and stations and crates are squares. The line behind a moving ship is a trail of dots now, and the system map has it too.',
			'Outfitters sell a Threat analyzer. It colors ships on the radar and the system map: green for friends, blue for neutral, red for hostile and gray for ships without power. Friends are your escorts and ships of any faction you’re Friendly with or better. If you have a faction scanner too, these colors replace its own.',
			'The outfitter has a row of tabs across the top: Shop, Secondaries, Fit guns/turrets, Sensors, Equipment and Storage. They take the place of Fit your ship, and each one only shows the things that go there. You can still drag things on and off your ship, or right-click them. Your secondaries are in boxes over the ship.',
			'The Storage tab at the outfitter shows the ships and equipment you keep at that port, laid out like an inventory. What you have at other ports is grayed out below, under the name of the port it’s at.',
			'The two buttons in the radar’s corners have icons instead of letters. Point at one to see what it does. You can click the ping button now, as well as pressing R.',
			'At the shipyard, a ship’s class is in big, faint letters behind its picture, so it doesn’t look like the ship’s name.',
			'Ships you own have a tag on their cards at the shipyard: Docked for the one you’re in, Stored here for one you left at this yard and Stored for one at another yard.',
			'The Background tab at the shipyard is in sections you can fold. Who makes the ship starts folded, so click the maker’s name to read about them.',
			'The shipyard shows the bonuses of a ship’s class with their icons. Point at one to read what it does. The part about a ship’s size only lists what the size is good for now, with bars.',
			'When something you reported gets fixed, you get a letter from the Terran Federation with 5,000 cr inside, once the fix is in the game. Every report that gets fixed pays, but only once each. If several are fixed at once, one letter pays for all of them. Reports that were fixed before this update pay too. You can pick up the letter at any Port authority that takes mail. You need an account for it, but not Discord.',
			'Each class has a new page in the Codex, with its bonuses in full and its ships side by side. Click one to see it turn, with its numbers.',
			'Ships in the Codex’s lists look the way they do at the shipyard now, with their class, tier, size and price.',
			'Each ship’s page in the Codex has a new layout, with the ship turning at the right, its numbers grouped by what they’re for, and the comments beside them.',
			'Anyone can read the Codex now, without an account. Comments are still only for people who can play.',
			'The Codex explains what space fish are now, and why they come to your bobber. It’s under Space fishing.'
		]
	},
	{
		version: 'v0.004.78',
		date: '2026-12-29',
		changes: [
			'Names in space stand upright now, and planets, stations, moons and crates have the same kind as ships. Your target’s name is on the top edge of its box when there’s room for it.',
			'Right-click the target panel to clear your target.',
			'The radar gives more room to what’s close to you, so a fight nearby isn’t a clump of dots anymore. Moving ships have a tail that shows which way they’re going.',
			'The radar looks farther the faster you fly. Click the button in its bottom left corner to keep it close or wide instead. Hostile ships just past its edge show as an arrow.',
			'Mass and faction scanners work all the time now, without a ping. Pings still find cloaked ships, hidden signals and, with an ore pinger, ore.',
			'Right-click the Hyperspace panel to open the map, jump or cancel a jump.',
			'The outfitter lists every kind of equipment down the side, so turrets, secondaries and the rest are as easy to find as guns.',
			'What’s on your ship has its own page at the outfitter now, called Fit your ship. Drag things on, off and around your ship there, or right-click them to store, move or sell them.',
			'You can buy equipment to storage without picking a place for it, and fit it later. Storage is free.',
			'The outfitter shows what you’re looking at in use. Weapons are fired from a ship they’re the right size for, with the ship’s heat, power and ammo and the target’s shield and hull. Other equipment is shown at work. The Codex shows them the same way.',
			'At the outfitter, a model of the item turns on the right, with everything it changes and needs listed under it. Point at anything with a dotted underline for the details, such as what it does to your free space and who sells it.',
			'The outfitter shows how many you own of everything and where they are, so you don’t buy a second one by accident.',
			'Tractor beams come in two classes now. Class A is for crates and doesn’t slow ships down anymore, and the ones you already have are class A. More of the big, slow ships come with a class A turret, and the ones you meet use theirs to pick up crates that have been drifting for a while. Class B is new and pulls in ships, if they’re hostile or without power and weigh no more than twice what yours does. You can’t buy one, but elite captains sometimes leave one behind. Target one and press B, or right-click it and pick Pull it in. Many warships and some patrol ships have class B too, and hold smaller ships back with it in a fight. It lets go after a few seconds, or once you’re out of its reach.',
			'The Battlecruiser is the top Patrol captain ship now, above the Cruiser. It has the same stripes, light bar and bridge glass as the rest of them.',
			'The Nutcracker is a Commander class ship now, and the top one, above the Mantle. It flies and costs the same.',
			'The Zenith has a new look. Its drive lies flat in the middle like a sun, with cooling rays around the back and two long horns that reach forward to its guns. It flies and costs the same.',
			'The Jitney, Handcart, Parallax, Light freighter and Fighter have a lot more detail up close. They’re the same ships otherwise, and the Jitney kept its lights and color bands. The Parallax’s mirrors are polished gold now and flash when they catch the sun.',
			'Every ship in a class has a tier now, from 1 to 6, and the best one is always tier 6. It takes the place of a ship’s tech level, so a tier 3 ship is for sale at ports of tech 3 and up.',
			'The higher a ship’s tier, the less often you’ll see one flying around, most of all where the ports’ tech is lower than its tier.',
			'Ships of tier 1 to 3 don’t need a license anymore, whatever their size. Any yard that can build the Caravan sells it now, so its license is gone.',
			'The Career tab of the Status window is called Stats now, and your ranks are on the Skills page.',
			'The ships at a shipyard show their class and tier over their pictures. Each tier has its own color: gray, white, green, blue, purple and orange, from 1 to 6.'
		]
	},
	{
		version: 'v0.004.77',
		date: '2026-12-29',
		changes: [
			'There’s a new kind of mission, towing. Find a ship that has lost its engines, attach a tow line and bring it to port. You fly slower with it behind you, and the mission fails if it’s destroyed.',
			'Your status has a captain’s log now, a diary of your trips, fights and firsts that writes itself as you play. If you’ve played before, it starts from the next time you open the game.',
			'There’s a tip jar next to the bartender in every bar. Click it to buy everyone a round. One of the regulars tells you something useful in return, and they’ll greet you by name from then on.',
			'The market has two tabs now, Buy and Sell, so you can see what a port has for sale and what it takes off your hands. Sell starts with what’s in your hold.',
			'The shipyard and the Codex show how many crew seats a ship has, besides the pilot’s.',
			'Right-clicking in space shows everything under the pointer, each with its own options. You can reach a planet that’s behind your ship, or a ship that’s behind another one.',
			'The Scout’s seat is the right size for a person now. The rest of its glass cab has a desk of screens, a bunk, lockers and a bench with a telescope.',
			'Planets are a lot farther apart, and farther from their star. Most moons keep a bit more distance from their planet too.',
			'In 15 systems there’s a small station going around a moon, instead of around the moon’s planet.',
			'There’s a new outfit, the hyperspace computer, for 30,000 cr. When your course has more than one jump, it makes the next one as soon as you arrive, until you’re there. Fly by hand, click in space or press J to stop it. Your course stays set.',
			'The Status window’s menu has your ship right under your pilot. Achievements, artifacts, stamps and cards are together at the bottom, under Collections.',
			'The Status window has buttons for Options and Controls at the top right, next to the X.',
			'Everyone who plays during the alpha gets an Alpha tester label, and keeps it for good. It’s on your Pilot page.',
			'There’s a travelling merchant out there in a very odd ship. He could be in any system, and nobody knows which one is next. Hail him if you find him.',
			'The window for reporting an issue has a new look, and it asks for something different for a bug, an idea or a slow game. How often has N/A now, for ideas and anything else where that doesn’t apply.',
			'Right-click a planet, moon or station and pick Match Speed to stay right where you are next to it while it moves, so you can step away for a bit. It needs a nav computer. Fly by hand to stop.',
			'The glow behind a ship’s engines stays on the engines while the ship lands or takes off.',
			'Cargo and mining ships show how full they are. Yours fills up in five steps as you load it, and other players see it too. If a ship hands over its cargo, you’ll see its hold go empty. The ship catalog has a slider to see each one from empty to full.',
			'Cargo ships carry all kinds of things now: containers, tanks, crates, pipes, machines, rovers and more, so hardly any two look the same.',
			'The Longhaul has a new look, with seven big cargo bays along its back, a split nose, a taller bridge and two huge engines. Lights on the bay doors and the cargo along its sides show how full it is.',
			'The corners around your target glow, and flare up when their color changes: red when it turns hostile, gray without power, yellow when a mission is about it. Ships’ names have a new look too.',
			'The Codex opens with the latest comments from other pilots. Click one to go to its page.',
			'In the Planet Creator, every slider and color has its own button to randomize it, and so does every group, such as the rings or the atmosphere. The panel on the left is a bit wider too.',
			'Added d̸̹̜̈́i̵̡̛̎ͅs̴̻̤̈́s̶̩̈͝o̵̹̔͝ň̷̗̬̚a̵̗͒͝ṋ̶͖̋t̴̤̃ space.'
		]
	},
	{
		version: 'v0.004.76',
		date: '2026-12-28',
		changes: [
			'You can play Arcadian Stars against other players now. Click someone who’s in the same bar to ask them for a game. You both use your own deck, and nothing is at stake.',
			'There are two new Explorer class ships. The Parallax is a small telescope ship with a big gold mirror. The Perennial is a 900 m colony ship with six glasshouses and a town in a turning drum, and goes 22 jumps on a full tank. It costs 30,855,000 cr.',
			'Shipyards sell the Nacre again. It’s an Explorer class ship now, with a new look, and goes 14 jumps instead of 7. It costs a lot less, but it has less hull and shield and starts with lighter weapons.',
			'Explorers go up in even steps from the Scout to the Perennial, and the bigger ones share the same white and gold look. The Pathfinder has a bigger ring and a bit more hull and shield. The Sounding is larger, a little faster, has two more turrets and goes 18 jumps instead of 14.',
			'There’s a new Freight baron class ship, the Hinterland from Hallam Yards. It’s 1,170 m long and holds 5,000 t, or 15,000 t of food and textiles, more than anything else. It’s built to keep whole planets supplied, with open container holds, two big cranes and a line of landers that fly out through its split bow.',
			'Harrow Forge sells its first freighter, the Vise. It’s 590 m long and holds five enormous vaults between two jaws. It carries 3,700 t, or 11,100 t of ore and metals, which puts it between the Longhaul and the Hinterland.',
			'Freight barons go up in even steps from the Caravan to the Hinterland. The Caravan is smaller and costs 2,848,000 cr instead of 4,648,000. It carries 1,300 t, up from 900, with a bit less hull and shield. The Waybill, Hercules and Longhaul are bigger and cost more. The Waybill and Hercules are tougher, and the Hercules and Longhaul carry more. The Longhaul holds 2,800 t instead of 1,600.',
			'The Waybill’s specialty is food and textiles now, not machinery and electronics. Those made it earn more than freighters twice its size.',
			'The market shows how much profit or loss you’d make on what you’re selling, going by what you paid for it. Cargo you lose or throw out no longer counts toward what the rest cost you.',
			'Eight ports scattered around the map each sell a rare good that you can’t get anywhere else. There are only a few tons of each, shared by everyone, and it sells for more the farther you take it. Once it’s sold out, it takes a day to fill up again.',
			'The bartender’s label is always up now, so you can tell there’s someone to talk to.',
			'There are two new passenger ships: the Excursion, a small cruise ship with 260 seats, two pools and a turning wheel of cabins, and the Belvedere, which has 420 seats in two hulls with a park between them.',
			'The Jitney, Petrel and Liner are painted like the Transit now, in white with navy glass. The Liner has a longer nose with windows in it, and new engine pods.',
			'Passenger ships go up in steps from the Jitney to the Liner. The Liner has 5,000 seats instead of 400 and costs 30,142,000 cr, up from 842,000.',
			'Mission boards have trips and sightseeing tours for thousands of people at once, which only the Liner has room for.',
			'Passengers pay more. Each one adds up to 400 cr a jump instead of 140, and there are trips and tours for groups of 150 to 250, which fit the Excursion.',
			'The Overburden and the Battlecruiser are endgame ships now. The Overburden holds 2,000 t instead of 800, or 6,000 t of ore and metals, and costs 13,228,000 cr instead of 5,428,000. The Battlecruiser has 4,000 hull and 4,600 shield instead of 2,200 and 2,600, and costs 16,095,000 cr instead of 9,095,000. Both have more room for upgrades.',
			'The Chandler costs 962,000 cr instead of 1,462,000, the Azimuth 150,000 instead of 600,000 and the Anvil 18,318,000 instead of 22,318,000. The Breakwater went up from 30,623,000 to 33,623,000.',
			'Fighter pilot, Patrol captain and Fleet captain ships are rated 1 to 6 in order of price now. The Sledge is the top fighter.',
			'The Transit is a small passenger ship now. It seats 60 instead of 18 and costs 324,000 cr instead of 834,000, but it has less hull, shield and cargo space.',
			'The music button at ports is at the end of the bar at the bottom now, next to the button for going back or leaving.',
			'The arrow on the radar that points to your next system is green now, like your course on the map, so it’s easier to spot.',
			'Jobs with only one or two passengers no longer talk about them like a crowd when they’re done.',
			'The view starts almost twice as close to every ship. You can still zoom to a bit over twice as close from there, or 1.6 times farther out.'
		]
	},
	{
		version: 'v0.004.75',
		date: '2026-12-28',
		changes: [
			'You can sell space fish now. In some bars there’s someone who buys them, and Orb Station always has one. Others pay more, up to 120 cr a fish.',
			'Switches and checkboxes show whether they’re on or off again. The knob and the mark had gone missing, like on Let ships hail you.',
			'The Liner takes a lot more to bring down. Its hull went from 340 to 800 and its shield from 300 to 500, and the shield comes back faster.',
			'The view is right up close to the Onesie again, so everything around you looks huge.',
			'If the server can’t save your progress, a message tells you, also in flight. It keeps trying, and the message goes away once you’re saved.',
			'There are six more prison colonies, on planets all over the map. Where you end up depends on who arrests you, and each has work and trouble of its own. You can fly past most of them, but they don’t take visitors. The work you can do and the way to sneak out are different each time you’re locked up. Expect patrols, prison transports and a warning on the radio when you get there.',
			'You can collect stamps now. There’s one for each kind of star, for the first time you fly into a system that has it, and one for each station at least 7 jumps from Home, for landing there. They’re on the new Stamps tab of your status. Stars you’ve already seen count.',
			'The list of targets shows each ship as a plain shape from above, so you can tell them apart at a glance. Places have icons for what they are: planets, stars, stations, gates and the stranger things.',
			'Special captains have their names in a soft violet now, elite captains in pink and other players in teal, everywhere you see them: on their ships, in the target list, on the radar and the map, in messages and when you hail them.',
			'Now and then you run into something on your way: a ship that’s broken down, an escape pod, someone who’d like a race. You pick what to do about it, and it can go well or badly. Some choices need cargo, credits or the right person in your crew.',
			'Six more card sharks play Arcadian Stars, all of them a long way from Home, so there are fourteen now. Each has a captain card that does something no other card does, such as a ticking parcel that changes ships with every hit. Beating every card shark takes all fourteen.',
			'The Scout and the Azimuth look completely different, and neither looks like an airplane now. The Scout is a glass ball with fuel tanks and a big engine bolted to an open frame, and the Azimuth is a polished white cabin between two engine nacelles, with gold trim, a round door like a safe’s for the parcel, and gold coils in plain view behind bars. The Scout flies the same as before.',
			'The Scout costs 22,000 cr instead of 66,000, so you can start exploring sooner. It comes with two basic lasers and an empty launcher.',
			'The Courier is a proper delivery ship now, with a wide cab, a square hold and a row of parcel lockers down each side. The Jitney lost its luggage racks and has a skylight instead.',
			'The Clipper, the Transit and the Liner have new looks, after three ships from the first Escape Velocity. The Clipper is a silver jet with sickle wings, the Transit has big windows and wings that bend down, and the Liner has a smooth round nose, a big bridge, gold trim, four large pods and one enormous engine. The town under its glass roof is still there. They fly the same as before.',
			'The Azimuth has no guns or launchers anymore, as it’s a courier, and its top speed went from 780 to 1,050. It costs 600,000 cr instead of 158,000. If you had weapons on one, they’re in storage at Orb Station. Pirates and bounty hunters who flew it are in Fighters now.',
			'The Kestrel is a new ship. It has a bridge at the end of a long neck and three long wings at the back, and it’s from Burch Industries now. It’s more than twice as long, so it’s size B, and it holds 80 t instead of 12. It launches two fighters, and it has a second turret and a tougher hull and shield, but it’s a little slower, turns wider and costs a lot more. If you have one, your weapons are still on it.',
			'The Picket, the small fighter that carriers launch, is called the Windhover now and is redrawn to look like it belongs with the Kestrel, and you’ll find it under the Kestrel in the ship catalog. It’s a little faster and turns quicker too.',
			'While you’re aboard another ship, yours stays locked to it. If it drifts, you drift along, and you’re still beside it when you leave.',
			'The shipyard has more room for the ships. The pictures in the row are bigger, its shield, hull, guns, turrets, cargo and seats are on the large picture, and its background comes first, with the details under Specs.',
			'Purchase in the shipyard opens a window that shows what it costs to buy a ship and keep yours, or to replace yours.',
			'You can right-click a ship in the shipyard to buy it, replace yours with it, or switch to another ship you keep there.',
			'You can filter the shipyard by size.',
			'The outfitter is laid out like the shipyard now, with bigger pictures. The main numbers are on the large picture, your guns, turrets and secondaries are listed under their own headings, and your spare equipment is on a Storage tab. You can also filter by size.',
			'Before you buy something at the outfitter, you see each number on your ship before and after, in green if it gets better and red if it gets worse.',
			'Purchase in the outfitter opens a window where you pick the slot and see what it costs, what you get for the old one and what you have left. Right-clicking equipment or a slot works too.',
			'You ask before you land now. The first L asks the planet or station for clearance, and the next one lands you. It tells you beforehand if you’re not welcome, if warships there are after you, or if you’d be arrested for what’s in your hold. Land in the right-click and Q menus asks and lands in one go, unless there’s a warning.',
			'Radar pings and the ripples of jumping ships shouldn’t slow the game to a crawl in Firefox and Waterfox on Linux anymore.',
			'Right-click the target box to hail, land, follow and so on, the same as right-clicking the target itself.',
			'Ships in the star guides is called Ship catalog now. The arrows to the previous and next ship are on either side of the ship, and they go through the ships row by row, from left to right. The headings say which size the ships are, from A for small craft to F for supercapitals.',
			'The Overburden has a new front that looks like it eats rocks. Each arm is a row of tall spiked crushers that turn inward, with a ramp and a glowing grate between them where the drill used to be. The hold is longer too, but it carries the same as before and flies the same.',
			'Shipyards don’t sell the Lighter, the Nacre, the Bailiff, the Sextant or the Lancet anymore. Other pilots still fly them, and you can still capture one. If you have one already, it’s yours to keep.',
			'Ship classes A to F are called sizes now.',
			'The shipyard sorts ships by class, such as miner, trader or fighter pilot, and each ship shows its class with a tooltip about it.',
			'There are a few new places to stop far out on the edges of the map, a long way from anything else that’s open. They’re small and chrome, with a burger and a coffee cup on the roof and a landing field many times their size, and the coffee has free refills. They sell parts for the trip home and hold your mail, and each one has a stamp.',
			'The Controls window no longer opens by itself when you start the game. It’s in the menu, or press H.',
			'Fighters work differently, as a first test. Their shield, guns and afterburner all run on one bar of energy, so shooting wears your own shield down. The bar fills back up in about ten seconds once you stop shooting and getting hit, and disabling a ship gives you half of it back. The afterburner is built in and doesn’t use fuel. This goes for the Doorstop, Fighter, Heavy Fighter, Gunboat, Zenith and Sledge, whoever flies them. If you had an afterburner on one, it’s in storage.',
			'Bars look like bars now, in pixel art. You see the whole place from above, with its name in neon over the bar, and there are no more tabs. Everyone you can deal with sits at the long table with their helmet on, pilots for hire too, whose ship comes up as a hologram with its stats and prices. The card table, the dice room, the jukebox and the robot behind the bar can all be clicked, and there’s plenty more to poke at that’s different from bar to bar. Most of it does something when you click it. Each kind of bar has its own radio station, with colors to match.',
			'You can sit down with the robot behind the bar. Order one of four drinks, a different menu in every bar, ask who’s looking for a pilot, or ask what it has heard. It knows a few things about other bars nearby that are worth a trip.',
			'When you listen in at a bar, you stay in the room. What people say comes up over their heads, and what you’ve heard is on the table in front of you to go back to or write down.',
			'Other players in the same bar as you are in the room too, wearing their own helmets. Point at them to see what they’re up to.',
			'Every bar has its own name now. When you’re on a search, a clue can tell you what a bar plays on its radio instead of what it’s called. Hover over a system’s bar on the map to see its name and station.',
			'The Codex is a proper wiki now. It has a page for everything in the game, from ships and weapons to factions, goods and helmets, with links between them. How it works explains boarding, heat, jumps and so on with the real numbers, and every kind of mission. Places show up once you’ve been there.',
			'Pages in the Codex say what’s good and bad about things, with the numbers. Weapons and ship systems are shown at work, captains with their ship, and planets, stars and stations fill the page. The languages have some history to read.',
			'You can leave comments on Codex pages. If yours gives something away, tick This has spoilers and people have to click to read it.',
			'Your name is in a box over your credits now, and how many pilots are in the system is at the bottom of the radar, instead of at the bottom left. Click the number to see who’s online. The hyperspace box is a little shorter to make room.',
			'The Truncheon has a new look. It has the same shape with a lot more detail, in patrol gray with a blue and a red stripe and a light bar on its back. The small cockpit on top is gone, and the whole nose is glass now. It’s made for chasing: it’s faster and quicker to turn, its shield is stronger and comes back twice as fast, and it goes 7 jumps instead of 5. Its hull is thinner, though, and it costs 90,000 cr more.',
			'The Corvette, Chandler, Warden, Destroyer and Cruiser have patrol stripes, light bars and glass bridges to match the Truncheon, and the Cruiser is a Patrol captain ship now. The Corvette and the Destroyer are a little bigger, too.',
			'Each Patrol captain ship is good at something else now. The Corvette is quicker and has a tougher hull. The Chandler holds 320 t and goes 7 jumps. The Warden goes 11 jumps and has a strong shield that comes back fast, but less hull. The Destroyer has more hull and a little less shield, and goes 5 jumps. The Cruiser is a bit faster. The Corvette costs 50,000 cr more, the Chandler 100,000 and the Warden 200,000.',
			'Lefty the Dingo has a new helmet: a sleek fox in flame colors, with teeth that line up and two matching ears.'
		]
	},
	{
		version: 'v0.004.74',
		date: '2026-12-28',
		changes: [
			'The music player is a radio now, with eight stations. Each plays its own kind of music, has its own host, and broadcasts from a place you can visit. Scan plays all of them in random order. The radio remembers which station you had on, except one you picked in a bar.',
			'The radio is in the Q menu too, and in bars there’s a button for it beside the music controls.',
			'Bars don’t have music of their own anymore. They put Slow-Fi on your radio, and you can switch to any other station there. What you had on before comes back when you leave.',
			'The radio has 54 more songs, all by Kevin MacLeod. They’re on every station except Broadside and Orb Rebel Radio.',
			'The Q menu is shorter. Leave a message and Raise flag are under Social, and what your ship can do, such as jettisoning cargo or cloaking, is under Ship.',
			'You can open the Q menu with just the mouse. Right-click anywhere in space, on anything in it or on the radar, and pick Open radial menu.',
			'The card game in bars is called Arcadian Stars now. It used to be Arcadian Galaxy. Your cards, deck and record are the same.',
			'There’s a new launcher, the Disabling torpedo tube. Its torpedoes can take a ship’s power but never break it up, so you can board it afterward. It fits the same slots as other torpedo tubes, and you need the Ordnance license.',
			'Your browser’s Back button works inside the game now. It closes whatever is open, one step at a time, and doesn’t take you off the page in the middle of a flight. With nothing open it brings up the menu. On the title screen it leaves the page like before.',
			'Other ships have more of a life of their own. Sightseeing cruises go slowly past the bright side of planets and stars, miners stop at rock after rock, survey ships ping away far out in deep space, and patrols and raiders make their rounds instead of landing.',
			'Some traders go out of their way to keep clear of you. They may have a reason, and a contraband scanner would tell you what it is.',
			'Once you have a name for fighting, someone much better than the usual pirates may come for you in lawless space. They work alone, and they don’t give up easily.',
			'If your shield goes down in a fight, warships close by may join in on your side, as long as their faction has nothing against you. After a fight, or when you’re low on fuel, a passing ship may come over and help you out for free. The better a faction likes you, the likelier its ships are to help.',
			'Get lost far out in one of the systems of the Inner Run and a patrol boat may come and check on you. They can show you the way to the closest port, and spare you some fuel.',
			'A few captains have been known to turn up out of nowhere when a pilot is attacked. Nobody knows how they find out.',
			'Your browser keeps copies of your pilot now, one for each of the last three days you played. If you ever lose progress, you can send one in from Options, and an admin can put it back.',
			'You can click Start game right after the page opens. It no longer waits for the planet on the title screen, mostly in Firefox.',
			'When you report an issue, you can let Orbot message you on Discord about it. It can tell you when a fix is live.',
			'In the Planet Creator, Randomize can move every slider, color and switch now. Desert worlds can get craters, canyons and volcanoes, stars can get spots, discs and a second star, and an aurora isn’t always green.',
			'Planet Creator seeds are shorter after you use Randomize, 13 to 20 letters most of the time. Older seeds still open the same planets.',
			'Buttons are easier to tell from the blue text around them. They’re solid now, whatever you’ve picked is bright blue, and a lighter color slides across when you point at one.',
			'If you lose the connection for more than a few seconds, other ships fade out instead of hanging there without moving. They come back when the connection does. Your escorts and anyone fighting you stay.',
			'Now and then a card for Arcadian Stars floats out of an asteroid you break. A few of them are rare, and one can’t be found anywhere else. If you’re very lucky, it’s a helmet you can’t get any other way. Fly over it to pick it up.',
			'Your ship is right under the radar now, and its shield, hull, fuel, power and heat are all in that one box. The small ring in the corner of the radar fills up again after each ping.',
			'When you target a ship, you see it from above with its shield and hull, and which parts of its shield are wearing thin. The small arrow is the side you’re on. Below that is how much of a threat it is to your ship, and how fast it’s going.',
			'Target a port to see whether it lets you land, and if it sells ships or outfits.',
			'Speeds are in meters per second now, and distances in meters and kilometers.'
		]
	},
	{
		version: 'v0.004.73',
		date: '2026-12-27',
		changes: [
			'What other ships say shows at the bottom left now, so it no longer covers the space around your ship. On phones and in narrow windows it’s still in the middle.',
			'When a ship hails you, what it says stays on screen for as long as the ship waits, with the Answer hail button next to it. There’s no separate line about it at the top anymore. Ignore, below it, hides the hail.',
			'When a ship you’re talking to has a job for you, it’s in a yellow panel at the top now, above everything else you can say.',
			'Everything about missions is the same yellow now. On the map and in your mission list it used to be pink. Other players on the map are teal, like on the radar.',
			'When you land, messages about your missions are yellow too, so you can tell them from other news. So is someone asking to fly along with you.',
			'If you’d rather not be hailed at all, switch it off under Comms on the Ship page of your status (C). You can still hail other ships.',
			'You keep flying and shooting while you’re hailing someone, so you can try to pay off a pirate in the middle of a fight. When you’re in combat, the hail window shrinks and moves to the left, out of your ship’s way. It only has what helps in a fight then, such as paying them off, repairs or fuel. Jobs, language lessons and card games wait. A few seconds after the fight it’s back in the middle. The number keys pick what to say, Shift with a number fires that slot, and Y hangs up. If a fight breaks out while you talk, what you can say changes with it.',
			'You can try hailing stars and black holes. We’re not sure why you would.',
			'You can pick the formation your escorts fly in: Vee, Vanguard, Line, Column, Echelon or Ring. It’s under your wing on the Escorts tab of your status, along with their discipline, which is how strictly they keep to it. On Strict they circle around with you when you turn on the spot, on Steady they take their time, and on Loose they don’t mind. With None they have no places at all and just stay near you, closer the stricter they are.',
			'The Escorts tab has large buttons for their orders now: Engage, Form up (which used to be called Formation) and Hold here. Your wing is a list below them.',
			'Losing an escort isn’t always the end of them. If you took them on for good or captured their ship, they stay in your wing as disabled, and you can pay to bring them back while landed at a port. What they carried is still lost, and pilots on a contract don’t come back.',
			'Escorts fight smarter. One whose shield is gone and whose hull is low pulls back behind you until the shield is up again. They go for whoever just hit you before the closest enemy, and they tell you over the radio when they’re in trouble, pull back or take a ship down.',
			'Your escorts’ discipline counts in a fight as well. Strict ones hold their places and shoot what comes in range, steady ones only go for enemies close to you, and loose ones chase further, but not forever. Send them after a target (T) and they go however far it is.',
			'Big cargo ships come with a turret that breaks up rocks around them: the Heavy freighter, Tanker, Chandler, Drover, Hercules, Waybill, Caravan and Longhaul. Traders fire theirs by themselves, at what’s in their way first, and leave rocks alone that are too small to bother a ship that size. On a ship you buy, set it to Auto to have it do the same. Hold Space to shoot rocks of any size.',
			'Haulers and escorts without weapons no longer charge in. They keep to the far side of you from the enemy.',
			'Some missions come with ships that follow you until the job is done, on top of your own wing. They’re on the Escorts tab, above your escorts. Lose one, or leave one behind without power, and the mission is over.',
			'Somebody in a bar needs two Dreadnoughts taken back to the yard that built them. One of them is in pieces, and the pirates know.',
			'Mission boards have science ships that want company. Lead one to a few sights, wait while it takes its readings and bring it back.',
			'Now and then somebody headed your way asks to fly with you for a while.',
			'The fighters and drones that an escort of yours launches are on your side now. They used to attack you.',
			'Star systems are all wider now, typically by about half, so there’s more room before you reach the edge. Mostly, the bigger the star, the farther out you can fly. Where there’s no star at all, space goes on four times as far as it used to.',
			'Planets are much bigger, most of them about the size of Orb Prime, and stars are three times as big. Neutron stars, wormholes and most black holes are five times as big, but they pull on your ship and upset its instruments from about as far off as before. Everything is further apart to make room, and planets no longer pass over each other. You have to get further from most stars and planets before you can jump, mostly in small ships.',
			'There are far fewer asteroids close to stars and planets. They’re elsewhere in the system instead.',
			'When a ship runs into the edge of a system, yours or anyone else’s, a faint grid lights up there.',
			'Ships that lose power stop at the edge of the system instead of floating past it, and ships that run from you or keep their distance turn back before they get there.',
			'Enemies come closer to big ships now. Fighters used to turn away from a Dreadnought before most of its turrets, or even their own guns, could reach.',
			'Ships of very different sizes have a harder time making each other out. From two size classes apart, turrets and missiles need to be closer before they lock on, up to 40% closer between the smallest and the biggest ships, and other ships notice you from less far away. It works both ways, until one of you fires: that gives a ship away for 5 seconds. The box under the radar says when your target is hard to lock on to.',
			'Your ship is shown from above now, under the radar, with the eight zones of its shield around it. A zone that keeps getting hit turns amber, then orange, and hot zones cost you more shield. Once it’s red and broken, hits there go through to the hull until it cools down, so turn another side to whoever is shooting. Right-click the ship and pick Flip Direction if you’d rather see it with its nose down. The hyperspace box shows your route as a line, and the target box has new shield and hull gauges.',
			'When you’re far out, an arrow at the edge of the screen points back to the center of the system and says how far it is.',
			'When you jump, a big bar near the top of the screen fills up as the drive charges, with a lot of small readouts running around it. It says what the drive is doing, where you’re going and how many jumps come after that, and turns red if the jump is called off. If you’re too close to something to jump, it shows how far you still have to go. On phones it’s still a line of text.',
			'Hyperspace looks different. The view swings around behind your ship and you fly down a tunnel of light, until the next system shows through at the end. Jumps also take about the same time now, instead of being over at once when the next system was already loaded.',
			'The course and the distance to your target are no longer repeated at the bottom of the screen, since the boxes on the right have them. On phones they’re still there.',
			'Press J and a faint grid sweeps out around your ship. Where it bends and turns amber, you’re too close to something heavy to jump. It flashes red if the jump is called off.',
			'Every star keeps you from jumping when you’re close to it, and so do planets, from less far away. With nothing around, you can jump from anywhere.',
			'The biggest ships, class E and F, block jumps near them too.',
			'The planet on the title screen shows up sooner the first time you open the game, mostly on Windows.',
			'Landing on a planet no longer freezes Firefox on Windows. You see the planet from space there instead of the landing field. In other browsers on Windows, the landing field shows up sooner the first time.',
			'The glow on the loading screen keeps moving while the game loads, instead of stopping and starting, and its trail no longer flickers.',
			'The title screen has a few lines on what the game is and, if you don’t have access yet, where to ask for it.',
			'The window about your ship being destroyed has a new look. It shows the ship that got you, turning in space with the others that hit you behind it. The more damage a ship did, the bigger it is. There are also bars for how much each attacker took off your shield and hull. If the last hit did more than it had to, it says by how much, as overkill. And there’s a button for sad music.',
			'If your ship is destroyed and the port you’d go back to has turned hostile, you’re asked whether to go there anyway or to the nearest friendly port instead.',
			'When you get your ship back, your escorts go back into formation. Before, any you had sent after a ship kept at it, and its friends came for you all over again.',
			'Pilots who travel around, such as Lefty the Dingo, stay in a system until it’s time to go. Their ships used to leave halfway through, so you could turn up and find nobody. Talk in bars says where they’re off to next, once they’ve decided.',
			'Ships with a well-known pilot park next to a port, where you can see them, instead of going in.',
			'Lefty the Dingo always flies with two escorts now, Milo and Mochi, and the fighters that come out of the Jawbone are Wishbones.',
			'The music player has a Bar playlist now, with the eight songs that play in bars. They’re in All tracks too.',
			'Every page of your status (C) says what it’s for, in a line at the bottom. The date is at the top now, next to the X.',
			'Scroll over your ship on the Ship page of your status (C) to zoom in and out.',
			'When a page has nothing on it, such as Pilots for hire on a quiet day, the text saying so is larger and in the middle.',
			'With a nav computer you can follow other ships, players included. Right-click one and pick Follow, or use Target in the Q menu. Your ship flies in formation behind it and jumps when it jumps, from system to system, for as long as you have the fuel. Small ships are too hard to follow once they land. Fly by hand to stop. It works with a cloak on too, and the cloak stays on through the jumps, for as long as your fuel or shield lasts.',
			'The right-click menu on the map closes when you click somewhere else or drag the map.',
			'M and J work on the map after you set a course there. They used to do nothing until you clicked the map again.',
			'Clicking a system on the map that’s one jump away sets your course there, so you can click it and press J. If you have a course of two or more jumps, clicking only shows what’s there.',
			'Shift-click systems on the map to plot a course one at a time. Shift-click the last one to take it off again, an earlier one to end the course there, or the system you’re in to clear it.',
			'You can’t drag the map off into empty space anymore. It stops at the outermost systems you can see.',
			'The first time you open the map after taking on a mission, a yellow ring closes in on the system it sends you to. Its name stays yellow, with the arrow above it, until you’re done there. The map stays open for a second so you can see where it is.',
			'Missiles and torpedoes each turn at their own speed now, and the harder one hits, the wider it turns. Fighters get away from the hard-hitting ones more often, and big ships are hit about as often as before. Stilettos turn as hard as ever, snares a little harder, and hornets and swarms are still good against small ships.',
			'FPS and latency are in a row above your credits now, instead of a button at the top. Click it for more numbers, on your connection too. They’re also next to the Options window (O), so you can see what a setting does.',
			'If the game runs slowly the first time you play and Medium graphics don’t help, it tries Low as well before it goes back to High.',
			'If you’d like news about the game on Discord, switch it on under Discord in the options, and Orbot sends you a direct message now and then. You need Discord linked to your Orb account, and a button under each message stops them.'
		]
	},
	{
		version: 'v0.004.72',
		date: '2026-12-26',
		changes: [
			'The galaxy is a lot bigger. There are 221 systems now instead of 38, with Home still in the middle. Farcall Space, Ostrander Farms and the Independents are new regions, and past everything is the Border, which goes all the way around and is mostly empty. The odd things are out there.',
			'Many systems are named after real stars, and quite a few planets after places you might know from other games, films and books.',
			'Ports don’t all have everything anymore. Stations are where most shipyards and outfitters are, planets are better for trade, and some places are just somewhere to land.',
			'The map looks different. It shows whose space is whose, with nebulae, asteroid zones, black holes and other sights, and a Key that explains the colors and lines.',
			'Clicking a system on the map only shows what’s there now. To go there, use Set course here in its details.',
			'You can search the map (or press /) for a system, planet or station. Type something like shipyard or bar to list the closest ones you know of.',
			'The map loads outward from where you are, one jump at a time.',
			'When an elite ship is under attack, the map says where at the bottom. Click it to go there.',
			'A system’s details on the map show its services as icons, both for the whole system and for each port. Market prices are hidden until you switch them on, and it remembers what you picked.',
			'Freight, fleet and survey gates join far apart systems. Each takes a license or pass from Tally Mercantile, Bastion or Farcall, which their Port authority sells to pilots they trust. Smugglers’ tunnels take the Gutter pass.',
			'The Area map shows two jumps around you instead of one. Zone maps are new: they show three, but only in the region that sells them. They replace the faction charts.',
			'A few pirate ports let you land if pirates like you, or if you pay.',
			'Jobs depend more on where you are, such as patrols in the Cordon and surveys in Farcall Space, and now and then one takes you up to nine jumps away.',
			'The biggest shipyards sell the Dreadnought, the Anvil and the Crucible now. No shipyard did before.',
			'There are eight new things on the Space objects page: a planetary nebula, a two-lobed nebula, a dust pinwheel, a microquasar (a black hole with jets), a dusty star, twin stars, a nova star and a dimming star. You can find them out near the Border.',
			'You can make your own versions of them in the Planet Creator. Its Star tab has a list of types now, and new sliders for dust, a second star, novas and dimming.',
			'There’s a new kind of planet, the shattered planet, with a piece torn out of it and the rubble still floating around. It’s on the Space objects page and in the Planet Creator, where Special features can take a piece out of any planet.',
			'The view size in the corner of the menu is one icon now. Click it to pick Small, Screen or Full. The icon next to it does the same for Low, Medium and High graphics.'
		]
	},
	{
		version: 'v0.004.71',
		date: '2026-12-26',
		changes: [
			'There’s music for the flight now. Click Music above Credits, click the note beside Passengers in port or press Shift+M. The 22 game tracks from Webamp come first, starting with Corneria from Starfox. Pick a playlist or shuffle all 59 tracks.',
			'Your music pauses when you go into a bar and picks up where you left off when you come out. You can set its volume separately from the bar in Options.'
		]
	},
	{
		version: 'v0.004.70',
		date: '2026-12-26',
		changes: [
			'Pirates leave the systems around where you start alone now. The only one they still come to is Hollow Crown, and it’s full of navy patrols that go after them. Hunters that a mission warns you about can still turn up anywhere.',
			'Jobs from the systems around where you start don’t send you through the Gutter anymore.'
		]
	},
	{
		version: 'v0.004.69',
		date: '2026-12-26',
		changes: [
			'There’s a card game in every bar now, called Arcadian Galaxy. Two ships fight it out in turns: you and three crew each get an order, and then both sides fire. Captain, gunner, engineer and comms are each better at their own kinds of card. The usual guns, repairs and cover are always there, and your hand has stronger moves from your own deck. You start with a deck of 20.',
			'There are 78 cards to find, and they’re yours for good. They turn up on missions, in wrecks and with artifacts. The Cards page of your status (C) shows what each one does, and where to look for the ones you’re missing.',
			'19 captains have a card of their own, with a rule nobody else’s has. There’s only one of each. Hail them or beat them at the table to get it.',
			'Eight card sharks play at bars around the galaxy, and they’re a lot harder to beat than everyone else. Winning is the only way to get their cards, which are the strongest there are. They play that card themselves, and each has an ace up their sleeve, such as chaff that stops half of all torpedoes. One of them is Jim, on Earth, and Red Seven is always at the bar on Orb Prime.',
			'Hail a named pilot who plays and you can ask for a game. If there’s a bar around, they fly there and wait for you.',
			'If you lose the connection during a card game, it waits half an hour for you.',
			'The card game has a milestone and three achievements. Win 25 games for the Full Hand helmet, or ten in a row for the Broadside. Beating every card shark and finding every captain’s card each earn you a title.',
			'The list of who’s online (U) says what everyone’s up to in port, like browsing the shipyard or eavesdropping at the bar.',
			'The Planet Creator has buttons on each side of the type to go to the previous or next one.',
			'The game does less work while you’re landed. The stars behind the landing screen hold still, so your graphics card gets a break there.',
			'The radar and the rest of the column on the right are hidden while you’re landed.',
			'Landing on a planet goes straight to the view from the ground. It used to show the planet from space for a moment first.',
			'The game doesn’t stutter as much when new kinds of ships show up, in space or while you’re landed.',
			'The strip with your name and the Status and Menu buttons is as dark as the rest of the view when a window is open. It used to have a visible edge across it.',
			'In the Small view, the bar at the bottom of the landing screen and other windows is its normal height again, so the places to visit fit.',
			'The Shuttle is called the Shuttlecraft now. It’s the same size and flies the same, but it has a lot more on it: a cab you can see into, a roof rack, a sliding door, back doors, working lights and jets that fire when it turns.',
			'The Shuttlecraft doesn’t have a gun anymore. If yours had one fitted, it’s in storage at Orb Station. The easiest bounties and the first arena waves are other ships now.',
			'The loading bar is an orbit now. A white glow comes out from behind the game’s name, goes around the front of it and is done at the right end.',
			'The Here Kitty helmet is one of a kind now, so you can’t wear it anymore. If you had it on, you can pick another on the Pilot page of your status (C).',
			'If you fail a story mission, give it up or turn it down, it can come up again from your next landing. It used to be gone until you reloaded.',
			'Missions don’t send you to Bastion Relay anymore, as it only lets some pilots land.',
			'Cargo jobs for capital ships are never more than 700 t now, so there’s a ship that can carry them.',
			'Four shipmakers have new names, after the people behind the Escape Velocity games. Meridian Standard is Burch Industries, Corran Fleetworks is Cartwright Fleetworks, Tessaly Orbital is Atmos Orbital, and Nightjar Atelier is Ambrosia Tech, with a new logo.',
			'Burch Industries makes the Shuttlecraft, Scout, Courier and Light freighter now, and Ambrosia Tech makes the Clipper and Liner. Their engines burn in their new maker’s color. All four makers have new stories in the Codex.'
		]
	},
	{
		version: 'v0.004.68',
		date: '2026-12-26',
		changes: [
			'There’s a Planet Creator on the title screen, and you don’t need an account for it. Every slider and color is there for planets, stars, black holes, comets and more, along with the sky and asteroids around them. You can randomize all of it or just the colors, surface or effects, and undo. The seed has everything you changed in it, and so does the page’s address, so you can bookmark what you made or send it to someone. The sliders on the Space objects page moved there.',
			'Whatever a mission wants from you is yellow everywhere now. A planet to survey has a yellow name and brackets in space, on the radar and on the system map, like a port you’re sent to. Ships to destroy or board have yellow names, arrows at the edge of the screen and brackets on the radar.',
			'Supplies for a community goal only come from ports 2 jumps away now, so they aren’t on the boards next door anymore. You can carry one delivery at a time.',
			'The view size buttons on the title screen and in the menu have icons and match the rest of the game’s buttons.'
		]
	},
	{
		version: 'v0.004.67',
		date: '2026-12-25',
		changes: [
			'Jumping looks different for each size of ship. Bigger ships take longer to charge, and space ripples in front of the largest while they do. Every ship leaves a dent in space as it flashes out, and the bigger the ship, the bigger the dent. Every ship’s engines light up all the way, without any exhaust.',
			'Ships with retro thrusters don’t turn around to stop for a jump anymore.',
			'Getting ready to jump doesn’t keep you safe. You can be hit until your ship takes off, and so can everyone else.',
			'You can right-click anything in the target list (K) to hail it, board it, land there or fly there. Land and Dock are in the right-click menu without a nav computer too, for when you’re close enough.',
			'You can always tell where other players are. Their names are teal, an arrow at the edge of the screen shows how far away they are, and the radar has an arrow at its edge for anyone out of its reach. They’re always on the system map too.',
			'Ships in space show just their name, without their size.',
			'Ships that lose power slow to a stop within a screen or two instead of drifting off forever. Yours does too.',
			'You can go by a title, like “the Feared”. Every achievement and milestone earns you one, 45 in all, and what you’ve already done counts. Pick yours on the Pilot page of your status (C).',
			'If you have nothing targeted and a ship hits you, it becomes your target.',
			'The title screen shows how many players are online even if you’re not logged in.',
			'The FPS button at the top right shows your current FPS.',
			'When your credits change, the number rolls to the new amount and turns green for a moment if you gained some, or red if you lost some. That goes for everywhere they’re shown, and at a dice table it waits until the dice stop.',
			'When you land, news about your missions shows in the middle of the view, over the planet or station, and fades out after a while.',
			'The Puffin is a fishing boat now, with outriggers and a net on a drum. It’s built for space fish instead of water and chemicals, so 5 t of them takes 1 t of space, and up to 200 t fits: 2,000 fish.',
			'What your ship is built for always takes less space now, even with other things in the hold. On most ships 3 t of it takes 1 t. A full hold of it is as big as before, and hold extensions count too. Escorts have ordinary holds, so it goes in your own ship first. The market, the shipyard and your Cargo page show how it adds up.',
			'Missions that every pilot works on together, like rebuilding Tidewrack Depot, are called community goals now. They’re at the top of the board in green, with a bar that shows how many deliveries have come in.',
			'Some patrols carry a contraband scanner, which isn’t for sale, and some pirates carry a cargo scanner. Those pirates leave you alone while your hold is empty, except in pirate space. With a faction scanner, the target readout shows which ships have one.',
			'Mission boards have patrols. A faction rents you a Bailiff with a contraband scanner, and you scan ships in one of its systems until you find one with something illegal aboard. Your own ship waits for you, and you get it back when the mission is over. Leaving the game for more than 3 minutes calls it off.',
			'Mission boards have sightseeing tours. Tourists take up passenger seats instead of cargo space, and want to be flown past two or three sights and back. They tip, and complain, and the more they complain the less they tip. The biggest groups need a Petrel or a Liner.',
			'Some systems have a hidden signal. Ping (R) and an echo draws a ring on your radar for how far off it is. Echoes from three different spots pin it down. You can find credits, flight recorders with someone’s last words on them, and twelve artifacts to collect. The ones you have are on the new Artifacts page of your status (C).',
			'Orb Station has an arena. Pick one of three ships it lends you and fight one wave after another, while your own ship stays in port. You get points for each wave, more if you’re quick, and credits you keep even if you lose. The ten best scores are on the wall.',
			'You can get arrested. If you land with contraband at a port whose owners already think badly of you, they look through your hold, and you wake up at a prison colony where you can’t undock. Work off your sentence, pay the fine, or make some friends and find another way out. Your ship and everything else in it waits for you.',
			'Most large ships have two forward guns at most now and as many turrets as before, since they’re too slow to turn and aim. That’s the Battlecruiser, Mantle, Crucible, Dreadnought, Anvil, Spearhead and a few special ships. Guns that no longer fit go into your storage. Other captains keep the side of a ship like that to you instead of its nose, which lets the Breakwater use its artillery.',
			'If the server loses track of your ship, the game reconnects by itself. Before, you could go on flying while landings, deliveries and trades didn’t count. If the connection is gone, a notice says so.',
			'If the game is updated while you’re playing, a notice tells you there’s a new version and has a button to reload. Later puts it off.',
			'Your instruments go haywire near black holes and neutron stars. The closer you get to the middle, the more they bend, blur and fill with static. Anomalies do it for a moment too.',
			'A damaged ship loses its radar and scanners less often than before, and only for a second or two at a time.',
			'The star guides are easier to use on a phone. Ships and Space objects zoom with two fingers, and what they say about something no longer covers it up.',
			'You can zoom in much closer on the Ships page, close enough to see the smallest ones.',
			'A note stays in view while you scroll through your list of notes, and throwing one away goes on to the next.',
			'You can keep 100 notes instead of 40. When they’re full, a new one replaces the oldest, and you can pin the ones you want to keep.',
			'The list of notes shows the date you got each one and how many days ago that was.',
			'The map shows how many of your notes mention a system or one of its ports, letters and hails included. Click the system to read them.',
			'Black holes bend the light, so places near one aren’t where they seem. The map and the welcome message say so now. The radar has it right, and a nav computer can fly you there and land.',
			'Mission boards have searches: a ship’s cat, a missing captain, a stolen fiddle or a prize winner to find. They go on for many jumps and nothing is marked on the map. You get a clue about the next port, and landing there gets you another, until you find what you’re after and get paid.',
			'For testers, Change ship in the Q menu is the same screen as the shipyard now. It opens on the test ships, and every other ship is behind a button.',
			'Shipyards sort their ships by what they’re good for, with a button for each of the suggested paths: miner, trader, bounty hunter, smuggler, explorer and passenger pilot. Click the maker’s name over a ship to see everything they build.'
		]
	},
	{
		version: 'v0.004.66',
		date: '2026-12-24',
		changes: [
			'Fights are shared. If someone in your system is in a fight, you see the same ships, shots and damage they do, and you can join in. Everyone who hits a ship gets the kill. Players still can’t hurt each other.',
			'Elite ships roam the galaxy, each with an elite captain, and take two or more players to bring down. The first is Admiral Merrow’s Dreadnought. The map shows it when it’s in a system you have on it, and everyone who helps gets a mission that pays 900,000 credits at a port nearby. The captain’s name flashes on everyone’s map while someone is fighting the ship. It leaves you alone unless you shoot first.',
			'When an elite ship breaks up, it drops crates with special weapons in them, including a new custom edition. Fly over one to take it, then fit, store or sell it at an outfitter.',
			'Rival governments fight each other now, and send fleets to raid each other’s systems. They leave you out of it unless you keep hitting them.',
			'The Q menu always opens in the middle of the view. Cast line in it, and the Cast button on phones, wait for you to pick the spot.',
			'More of the right-click menu is in the Q menu too. Leave a message puts one where your ship is, and Target lets you pick a target from a list, hail or board it, land there or fly there.',
			'For testers, Change ship is under Tester in the Q menu now, while you’re flying. So is Give credits, which gives you 10,000 credits each time, Return to home system, which jumps you back to where new pilots start, and Reset factions, which puts your standing with every faction back to a new pilot’s.',
			'Landing looks different. You see the planet from its landing field with your ship on the pad, and every planet has its own view. Stations are shown up close.',
			'The places to visit in a port are grouped, and each has a number key. Missions are at the Mission center, and mail, licenses and pardons are together at the Port authority.',
			'The market is a commodities board now. Every price shows how far it is over or under the usual one, and the top of the board has the best thing to buy, the best to sell and what your cargo would bring.',
			'The Port authority keeps your record beside its licenses, with a scale of what whoever runs the port thinks of you, and letters have a page of their own to be read on.',
			'The Ammo depot shows your ship and a rack for each kind of ammunition, with what’s left and what’s missing.',
			'The tabs in a bar are large buttons now, and each says what’s there. Talking to someone shows what they say beside the job, with its route.',
			'Pilots for hire in a bar show what you’d get: their ship’s shield, hull and speed, the cargo it holds and the weapons it carries. The ship has its own place now, away from the pilot’s picture.',
			'Escorts carry cargo for you, hired or captured. Their holds are added to yours, so a freighter is worth having along. If you lose one, or its contract runs out, whatever no longer fits goes adrift, cheapest first. Small haulers cost more to hire than they did.',
			'Listening in at a bar looks different. You take a seat in the corner, what you overhear comes in speech bubbles from around the room, and what you write down goes in a notebook beside it.',
			'The Mission center shows the jobs for your class of ship first, and the other classes are behind a button. Each job has its route drawn out, and passengers are on the same board as the rest.',
			'When you hail or board a ship, everything you can ask for or take has a picture, says what comes of it and has a number key.',
			'You can only write down an answer to a hail if some of it is in a language you don’t know. Small talk you understood stays out of your notes.',
			'If a ship is changed and can’t hold everything you’d fitted, what doesn’t fit goes into your storage instead of disappearing. You get a message about it the next time you play.',
			'If the game starts while the market prices can’t be read, it reads them again a little later, so what everyone has traded isn’t lost.',
			'While you’re cloaked, hostile ships go for your escorts, or leave if there’s nobody else to fight. Your cloak drops when the ship loses power, and an echo doesn’t give you away while you’re cloaked.',
			'Your fighters and drones come home when you cloak or land.',
			'Capturing a ship you were sent after counts, the same as destroying it. Shooting down your own escort isn’t counted as a kill.',
			'Rockets and missiles you’ve fired stay fired when you go back to the title screen.',
			'You can’t jump while your shuttle is on its way down.',
			'The title screen loads faster, and big stations take less work to draw.',
			'Phones and tablets start on Low graphics. You can change that under Options.',
			'The game draws faster, most of all around planets, big ships and fleets. High looks the same as before.',
			'Low and Medium are lighter than they were. Planets and stars are drawn a little softer on both, and on Low ships don’t cast shadows on each other. Options has both as their own settings: Planet detail and Shadows of ships on each other.',
			'If the game runs slowly the first time you play, it moves the graphics down to Medium or Low and tells you. Once you change anything under Options it leaves them alone.',
			'Options has a checkbox to stop drawing when the window isn’t in focus. With it on, the game holds still while you’re in another window.',
			'Ships are closer to their real sizes next to a person. The Liner is a giant cruise ship now and needs a Heavy ship license, while the Kestrel counts as small craft. Human Height in the shipyard shows the difference.',
			'More kinds of ships turn up. Pilot boats and lighters work around ports, and flagships only come leading a fleet.',
			'Some navy ships belong to one faction. Bastion flies the Dreadnought, the Spearhead and the Breakwater, for example, and only shows up with them where it has ships. You can still buy them.',
			'The Cruiser has ten turrets instead of six. The Scout, Courier, Blockade runner and Battlecruiser are faster, and the Nacre and the Sounding carry fewer guns.',
			'The Battlecruiser, Mantle, Nutcracker, Crucible, Longhaul and Sounding no longer launch fighters. The Picket flies only from carriers, so shipyards don’t sell it.',
			'There are 46 more captains to run into, most of them rare, each in a ship you couldn’t meet before.',
			'There’s a new capital ship, the Anvil. It’s Harrow Forge’s answer to the Dreadnought: the same size, with more hull, less shield and fewer turrets. The Shoals Cooperative flies it, with Mortars for escorts.',
			'There are two bigger mining ships from Hallam Yards. The Grizzly is a medium one with a toothed bucket at the front, and the Overburden is a heavy one that holds a rock between two booms and grinds it up. Both come with mining lasers and turrets and carry their ore in open bins. They have thin shields and turn slowly, so bring a friend.',
			'How far a ship can jump on full tanks depends on the ship. Fighters manage 2 or 3 jumps, a Shuttle 4, a Scout 10 and a Pathfinder 16.',
			'Shops, the Port authority and people you pay off now need you to have the credits. Until now, buying something you couldn’t afford went through anyway. Ships and equipment you already own stay yours.',
			'Losing your ship costs something. Getting it back takes a tenth of what a ship like it sells for, or whatever you have if that’s less, and the goods you had bought to trade are gone. You keep your equipment and your missions.',
			'Clicking to fly needs a nav computer again, and Fade needs its own outfit. New pilots start with a nav computer and an area map in their Shuttle.',
			'The port a mission wants you at next has yellow brackets and a yellow name, and yellow brackets on the radar.',
			'L goes for the planet or station you’ve picked and no longer switches to a closer one. With a nav computer the ship flies there and lands.',
			'You come out of hyperspace at less than half the speed you used to.',
			'The Scout, Jitney, Handcart, Courier, Doorstop, Azimuth and Light freighter are cheaper, so your first few ships come sooner.',
			'Bounties, surveys and other jobs offered in the Inner Run no longer send you into the Gutter.',
			'You can say which country you’re from on the Pilot tab of your status: USA, Mexico, Canada or UK. Raise flag in the Q menu then puts its flag up at your cockpit for a few seconds, for everyone in the system to see. Nobody sees your country otherwise.',
			'There are achievements, for things that are hard to pull off, like surviving 20 days without losing your ship or destroying 30 pirates in a row. Milestones are separate and add up as you play. Both are on the new Achievements tab of your status. What you’ve done already counts toward milestones, and achievements start from zero.',
			'There are 20 new helmets. Three are there from the start: a pumpkin, a frog and a burger. Five are for milestones and twelve for achievements, among them a dragon, a teapot and a piggy bank. Helmets you’ve earned stay yours.',
			'Star guides has a Helmets page with every helmet and how to earn it. On the Helmet tab, the colors are under the helmet’s name, and Random helmet keeps the colors you’ve picked.',
			'Your combat rating no longer starts over every time you load the game.',
			'You can have a crew. There are 20 people to find, each with their own bonus, and they stay with you for good once they’ve joined. Small craft have one seat for them and capital ships have five. A bonus starts small and grows over 60 days in a seat. Sam the ex-pirate, for example, is hiding on a pirate ship that has lost power, and pirates leave you alone while he’s aboard. The new Crew tab of your status says where to look for everyone.',
			'You have a mailbox. You can read your mail at the Port authority of most stations and planets with people on them, and the map lists it with the other services. Letters come from people you’ve met or worked for, and the game tells you when there’s a new one.',
			'New pilots get a letter welcoming them to the alpha test, with 10,000 cr in it. It’s at the Port authority on Orb Station, where they start.',
			'How to Play has suggested paths: which ships to work toward if you want to be a miner, trader, bounty hunter, smuggler, explorer or passenger pilot, and what they cost.',
			'You can write down letters and what ships and ports tell you over a hail, the same way as talk in a bar. Click it, and it’s on the Notes tab of your status.',
			'Rockets, torpedoes and the bigger missiles are long and slim now, and the largest are a good deal smaller. They fly and hit the same as before.',
			'The sky glows toward the nearest star, so you can tell which way the sun is. It shows on Medium and High, wherever a system has fog.',
			'The shaded side of ships, stations and asteroids takes a little of the color of the system’s sky. A ship close to a planet is also lit from the planet’s side, in the planet’s color.',
			'The two jets of a neutron star swing together, as one beam through the star.',
			'The rays around stars and neutron stars are uneven and turn slowly, and every star has its own.',
			'Wormholes show the sky on the other side, with its own stars and gas, behind a thin ring of light.',
			'Supernova remnants are fainter, with thin wisps of gas in softer colors.',
			'There are more asteroids and more kinds of them: bare metal, copper and crystal, slabs, splinters, rocks stuck together, and some as big as a station. Many are two kinds of rock in one. Each system has its own sort of field, and a few are rocky all around you.',
			'With an ore scoop, what was in a rock falls out when you break it and gets pulled into your hold. Without one it’s all gravel. There’s a bulk scoop with a longer reach, and a heavy mining laser and turret.',
			'Seven minerals only come out of rocks, from copper at around 340 cr a ton to voidglass at around 6,500 cr. Ports buy them but never sell them. The Shoals Cooperative pays the most, and likes you better for every load.',
			'Some jobs on the mission board have a catch now. Live cargo grows on the way and ice melts, and you’re paid for what arrives. Volatile cargo blows up if your hull takes damage. Timed deliveries have a clock on screen and pay less than half when it runs out. Scientists going to a survey pay extra if there’s no fighting.',
			'Fresh fruit and young wine are new on the market. Fruit spoils after five days in the hold. Wine is worth nearly twice as much after eight, and is vinegar ten days later.',
			'You can’t land at a station or planet while it’s behind something bigger, like Orb Station on the far side of Orb Prime. Wait for it to come back around. With a nav computer the ship waits and lands by itself. Other ships line up beside the planet until they can land.',
			'Black holes pull on your ship a little when you fly close to them. Any ship can fly away again. Stars and planets no longer do.',
			'The windows for hailing, boarding and losing your ship are smaller. What you can say or ask is a list with the prices on the right, and everything you can take off a boarded ship is in one list.',
			'Windows come in three sizes now. Hails and other short ones are small, ports, Options and your status are medium, and the shipyard, outfitter, map and Codex take up the whole view.',
			'Stations are up to twice the size they were, with a lot more to see up close. They have moving parts too: trams, cranes, dishes, robot arms and small craft on their rounds.',
			'Freighters leave a lot more cargo behind when they blow up. Crates are turning cubes now, and you can target them, fly over them or pull them in with a tractor beam.',
			'Jettisoning a lot of cargo at once no longer loses some of it.',
			'Escape pods pour out of capital ships just before they blow up.',
			'Some of the cargo from a destroyed ship gets flung far out in all directions, so you have to chase it.',
			'Everyone in a system sees the same crates now, and whoever reaches one first gets it. You also see the ships other players destroy blow up.',
			'Demanding tribute is something for late in the game now, and only stations can be made to pay. If a planet was paying you, it has stopped. It takes a combat rating of Noted for the smallest stations and Dreaded for the best one. The defense fleets are a lot bigger, and you have to beat every wave without landing or losing power. In return stations pay 2,600 to 11,300 cr a day, more the higher their tech and the harder the fight, and take 15% off their ships for you. Their systems are purple on the map.',
			'Start game checks that your browser can run the game, and that the server is online and can save your progress. If something’s wrong it says what, and you can try again.',
			'When the server isn’t sending prices, the Trade screen says the market is offline. It opens again by itself.',
			'All the loading screens look the same now. The screen fades to black first, loads behind that, and fades back in when it’s ready, so you no longer see the title screen stutter.',
			'Other players are always bright teal on the radar, whatever you have fitted.',
			'When you jump into a system, you’re told which other players are already there.',
			'The Liner is drawn almost three times as big, to match its real size, with a slimmer hull and longer wings. The city under its glass roof has taller hotels, a theater, a fairground and people walking around.',
			'Every shipbuilder has its own logo and a history. You can read it on a ship’s Background tab in the shipyard, or under Makers in the Codex.',
			'The list of shipbuilders in the shipyard is a row of small logos now, so the ship has more room.',
			'You can click everything in the column on the right. Hyperspace opens the map, and right-clicking the radar lets you fly to that spot or target what’s there.',
			'Clicking the radar opens a map of the whole system with the names of its planets and stations and where you are. It holds still while you fly. You can click a spot on it to fly there or target what’s there. Ships show on it the way they do on your radar.',
			'Click the Target box or press K for a list of every ship, place and crate in the system, with how far away each one is. What a mission wants comes first, in yellow.',
			'Your credits are under your ship while you fly, and at the top right on every screen of a port.',
			'Options has a ring you can put around your own ship, for when it’s hard to find on screen.',
			'The crowd in bars has its own volume, apart from the music.',
			'When your target is out of view, an arrow at the edge of the screen points to it and says how far away it is.',
			'Rare captains and their ships turn up far less often, and so does Cap’n Hector.',
			'How close the view starts goes by the size of your ship, without a jump between small and mid-size ones. In any ship you can zoom to a bit over twice as close from there, or 1.6 times farther out.',
			'Every ship fits its picture in the shipyard. Wide ones were cut off, and some looked a lot smaller than others.',
			'You can click a station that’s behind a ship. The first click picks the smaller of the two, and clicking again picks the other.',
			'Fighters and drones no longer stay behind when you change ships, so the next ship doesn’t end up with extra ones.',
			'Ships flying by outside no longer cast shadows on the ship you’re looking at in the shipyard.',
			'Turrets and missiles go for ships and leave asteroids alone, so they no longer shoot at rocks in the middle of a fight. Mining turrets still find rocks by themselves, and any gun still breaks the rocks it hits.',
			'Choosing a color on the Helmet tab no longer lags. The small helmets change once you’ve chosen it.',
			'Click the number of players online on the title screen to see who’s playing and where they are.',
			'The planet on the title screen follows your graphics options, so Medium and Low take less work to draw there too.',
			'The Petrel is a passenger ship for everyone now, between the Jitney and the Liner. It seats 150, costs 260,000 cr instead of 780,000 and has a garden under a glass roof. It’s faster, but has no guns, one turret less and a smaller hold. If you own one, anything that no longer fits goes into your storage.',
			'In Space dice, the three dice that counted stay next to the result, each with what the table thinks it had to do with it. The dice are still there when you come back from another tab.',
			'You can tell which asteroids you can hit: they’re the bright, colorful ones. Rocks above and below you are dark and gray, and you can see your ship through the ones that pass over it.',
			'Ships stay sharp while they move. They used to go blurry and sharp again several times a second.',
			'The game opens faster. It gets your own ship ready first and the others as they turn up, instead of every ship there is.',
			'Ships on the title screen opens faster and stays sharp however far you zoom in. Click a ship to turn it in 3D. Top and Side are gone, since the ships on the sheet are pictures now.',
			'The rows of ships and weapons in the shipyard, the outfitter and the Codex show their pictures right away.',
			'The status window (C) has a new look. You and your ship are down the left side, with everything else grouped under them. The Pilot page is where you pick your helmet, colors and flag, and it shows you up close.',
			'Your ship turns on a stand in the status window, with its damage and numbers around it. Weapons are numbered on a picture of the ship, and cargo has a page of its own.',
			'Career has your combat rating, what you’ve earned and spent, and what you’ve done. Licenses and languages are on the Skills page.',
			'Options is easier to read. The settings are in groups, with graphics on the left and everything else on the right, and you can see every choice without opening a list.'
		]
	},
	{
		version: 'v0.004.65',
		date: '2026-12-24',
		changes: [
			'When your ship is destroyed, a window says what killed it and how much damage everyone did to it. Respawn brings the ship back at the last port you landed at, and the damage to its internals stays until you land, even if you leave the game in between.',
			'There’s a new outfit, an escape pod. When the ship is destroyed, you fly clear in a Dinghy that nobody can shoot at. The ship then comes back at the closest port that lets you land, with its internals at 70% instead of 20%.',
			'A fire that burns through the last of the hull leaves the ship without power, as a shot does.',
			'Cap’n Hector, who asked people to register in the original Escape Velocity, flies up now and then to ask you too. Registering is free, and then the asking stops.'
		]
	},
	{
		version: 'v0.004.64',
		date: '2026-12-23',
		changes: [
			'There are 25 helmets to earn, among them a shark, a traffic cone, a filing cabinet and a rubber duck. Most are for things you’ve done, like jumping 100 times or having your ship destroyed 10 times, and every faction has one for getting your standing with them as high as it goes. What you’ve done already counts, and a helmet you’ve earned stays yours.',
			'The Helmet tab shows them all in one grid. Point at a gray one to see how to earn it and how far along you are, or click it for a closer look.',
			'The Commodore, Lefty the Dingo, The Duchess, Station Manager Grint and Kenji Blaze have helmets that nobody else does.',
			'Helmets tell you who you’re talking to. Fighter pilots, boarding parties, freighter crews, miners and scientists each have a helmet made for their work, and pirates look like pirates.',
			'Anyone can wear those five from the start, and there’s one with cat ears and a bow.'
		]
	},
	{
		version: 'v0.004.63',
		date: '2026-12-23',
		changes: [
			'Ships heat up. Lasers heat them the most, and a hot ship reloads, recharges and turns slower. One that overheats gets no weapon power and can’t use its afterburner until it cools down. Other ships overheat too.',
			'There are four new outfits against heat: a heat sink, radiators, reflective plating, and a coolant flush that you set off with V.',
			'Weapons stop when they run out of power or ammo. Power that runs out stays out for 3 seconds, and weapons fire again once a quarter of it is back.',
			'You can’t jump without the fuel for it, and a cloak that burns fuel drops when the tank is empty. A ship without enough for a jump slowly gathers enough for one.',
			'When your ship is destroyed, whoever did it leaves and a tug brings the ship to the closest port that lets you land. Nobody goes for you for 20 seconds, unless you fire first. Ships you have a bounty on are there again the next time you come to the system.',
			'There are easier bounties for small craft, on a single shuttle. Jobs with ships that are more than yours can handle say so.',
			'Pressing J always starts the jump. The ship stops first and waits while the next system is plotted, so it can’t drift too close to the star to jump. Calling a jump off costs no fuel.',
			'The shipyard asks before it takes your ship in trade, and no longer opens on the Onesie.',
			'On a phone, nothing covers the map when it opens.'
		]
	},
	{
		version: 'v0.004.62',
		date: '2026-12-23',
		changes: [
			'Star guides has a new page, Outfitting, with everything a ship can be fitted with in one view. Point at a weapon to see it fire at something, or at a piece of equipment to see what it does. Click to keep it, and search to find things by name or by what they do.',
			'Generate poster on that page draws all of it on one sheet, every weapon caught as it fires.',
			'Some weapons’ descriptions say more plainly what they’re good for.'
		]
	},
	{
		version: 'v0.004.61',
		date: '2026-12-23',
		changes: ['There’s a heart next to the planet’s seed on the title screen, to like the planet.']
	},
	{
		version: 'v0.004.60',
		date: '2026-12-23',
		changes: [
			'Ships and Space objects, under Star guides on the title screen, are open to everyone, logged in or not.',
			'The menu has an arrow next to the view sizes that hides the site’s header, or brings it back.',
			'The circles on the title screen are centered on the planet.'
		]
	},
	{
		version: 'v0.004.59',
		date: '2026-12-23',
		changes: [
			'There are anomalies: super rare things to see that bend and twist space, and don’t do anything to you or your ship. Everyone in the system sees the same ones, so there may be witnesses.',
			'One of them is very large, lives in the fourth dimension and comes up for a swim now and then. It’s on the radar while it’s here.'
		]
	},
	{
		version: 'v0.004.58',
		date: '2026-12-23',
		changes: [
			'Pilots have a portrait: a helmet and shoulders in 3D that look around and can be turned by dragging. There are ten helmets, from Standard Issue to an old television, on the new Helmet tab of your ship status. Pick one or get a random one, and choose the colors of the helmet, trim, visor and suit.',
			'The list of who’s online shows everyone’s helmet. Until you pick yours, your name decides which one you have.',
			'Hail a ship or a port and you see who answers, in their seat with their helmet on. Those who fly for a faction wear its color, and every pilot with a name of their own has a helmet to go with it. So does the dockmaster who greets new pilots.',
			'Pilots for hire in bars are shown the same way, and they keep their helmet when they fly with you.'
		]
	},
	{
		version: 'v0.004.57',
		date: '2026-12-23',
		changes: [
			'The bar’s window is smaller, with text the size it is everywhere else, and the bar’s name stands out more.',
			'Talk in bars comes faster, with something new said every six seconds.',
			'The talk in every bar changes every half hour, for everyone at once, and the Talk tab says how long that is from now. Until then, what you’ve heard is still there when you come back. When there’s something new, you choose when to hear it.',
			'Space dice has fewer rules at a time. Each play has a name, and they’re applied in order. The room has more ways to react to a throw.',
			'More dice get thrown in after the first three: up to three of them, now and then ten, and sometimes more after that. Nobody will say why.',
			'Rarely, a die explodes, is beamed up by someone or falls into a portal. This affects your score.',
			'You can hear the other people in a bar under the music.'
		]
	},
	{
		version: 'v0.004.56',
		date: '2026-12-23',
		changes: [
			'Bars have a tab for the room, the talk, pilots for hire and Space dice, each on a large page of its own.',
			'There are five things to overhear at any bar. They come slowly, over the murmur, and take a minute to hear. The last one is usually the one worth waiting for. Once you’ve heard them all, they’re still there for you for two days.',
			'Some of the talk in bars is in other languages, and the last thing you hear nearly always is. The more of a language you know, the more of it you catch. Small talk fades once it’s said, if you can tell it’s small talk.',
			'Click anything useful you overhear in a bar to write it down. Your ship status has a Notes tab to read it back and set a course from, with how old each note is, and the map marks the systems your notes are about with a ✎.',
			'You can write down talk in languages you don’t know, though it may turn out to be about someone’s cat. Hail a ship whose crew speaks it and has some Common, and they’ll translate up to three of your notes. Each one teaches you some of the language.',
			'The Status, Codex and map windows open in front of a port instead of behind it.',
			'The Pilot tab lists the languages you’ve come across and how well you speak each one.',
			'Space dice: pick a stake, and three solid dice with eighteen raised symbols come rolling in over the official rules, which are different every time you walk in.',
			'Bars play music: Night Sky Lofi by HoliznaCC0. The player is at the top right of the bar, and the volume is in Options too.'
		]
	},
	{
		version: 'v0.004.55',
		date: '2026-12-23',
		changes: [
			'Taking off and undocking are only on a port’s main page, so you can’t leave by accident from the outfitter or anywhere else in it.'
		]
	},
	{
		version: 'v0.004.54',
		date: '2026-12-23',
		changes: [
			'You can name your ships. In a shipyard, click the name of one you own and type a new one. Other players see it when they target you.'
		]
	},
	{
		version: 'v0.004.53',
		date: '2026-12-23',
		changes: [
			'Fuel scoops fill much faster close to a star, and some stars are better for it than others. Target a star to see what kind it is and how good it is for scooping. Stars have rays on the radar.',
			'Ships you board have equipment aboard: weapons that can still be taken off, often damaged, and whatever is in their lockers. Take any of it that fits in your hold.',
			'Any port with an outfitter stores spare equipment for free. Take things off your ship there without selling them, and come back for them later. Spares can also ride along in your hold.',
			'Icons at the top right show what’s affecting your ship and how long it lasts, such as EMP, fire or a truce.',
			'Three new guns: the corroder eats through a bare hull, the tank piercer makes a ship leak fuel, and the disruptor makes shields lose more to every hit. Repairing the hull stops acid and leaks.',
			'Ion storms scramble your instruments now and then, and flying right over a star overheats your weapons.',
			'Factions have their own languages. Most ships speak good Common, but some speak only a little or none. Ask them for a translation and you pick up some of the language, and understand more of it each time.',
			'Once you know a little of a language, you can speak it to ships and ports in place of paying a bribe. It works more often the better you speak it. The Pilot tab shows what you know.'
		]
	},
	{
		version: 'v0.004.52',
		date: '2026-12-23',
		changes: [
			'The status window has a Pilot tab with your combat rating, ranks, licenses and record. Licenses are yours whichever ship you fly.',
			'Some missions earn you a license. The mission’s card says which.',
			'The Mail Corps has work in bars. Its second job earns a pass for its own wormholes, which link Rivet, Muster and Shoal.',
			'The Gutter pass keeps pirates from picking fights with you. It’s earned from a job in a bar.',
			'Buying a class D ship takes the new heavy ship license. The capital ship license covers classes D, E and F, and anything of tier 6 or 7. Ships you already own stay yours.',
			'The Caravan is Tally Mercantile’s own ship, sold only at its yards. Its license takes a standing of +50 with them.'
		]
	},
	{
		version: 'v0.004.51',
		date: '2026-12-23',
		changes: [
			'Ships have up to four slots for secondaries: missiles, rockets, torpedoes, mines, bombs and repair bots. Shuttles have none, starter ships one or two, and big ships four.',
			'Keys 1 to 4 use them, in place of X and Q. Boxes at the bottom of the view show what’s in each slot, how many are left and how far along it is with reloading. They can be clicked or tapped.',
			'How much a slot holds goes by the size of the ship. A Corvette carries 17 missiles and the Spearhead 270. Ports sell more.',
			'Repair bots are new. One circles your ship for a while and welds its hull and damaged systems.',
			'EMP mines are new. They drain the shield of whatever sets them off and scramble its systems.',
			'The outfitter shows your slots as numbered boxes. Pick one to see what goes in it, or pick something for sale and choose its slot. You can also move things between slots. Secondaries take no upgrade space.',
			'Ships with fighters or drones have a fifth box. 5 launches them, a tap calls them in close or sends them back out, and holding it docks them.',
			'Launchers used to go on gun and turret hardpoints. Those on your ships moved into the new slots, and any that didn’t fit were sold for what they cost.',
			'Other ships carry secondaries too, and some send out repair bots when they’re hurt.',
			'When a ship hails you, the message stays for a minute and a half, with an Answer hail button that opens the channel. The ship stops and waits for you meanwhile.'
		]
	},
	{
		version: 'v0.004.50',
		date: '2026-12-23',
		changes: [
			'Missiles, rockets, torpedoes, mines and bombs are 3D models. Each kind of missile has its own shape, they roll as they fly, and mines and bombs tumble.',
			'Explosions are balls of fire that cool and leave smoke, with smaller bursts going off around them. Shock rings lean at different angles, and heavy warheads throw glowing pieces.',
			'A missile, torpedo or mine that hits a shield breaks up on it: a small blast, and bits of casing tumbling back the way it came. Against a bare hull it goes off in full.',
			'Hits on shields and hulls throw soft sparks in place of hard spikes and lines.',
			'Once a ship’s shield is down, shots hit the hull’s real shape, so they can pass between twin booms or through a gap.',
			'Shots at another player’s ship reach the hull when that player’s shield is down.'
		]
	},
	{
		version: 'v0.004.49',
		date: '2026-12-23',
		changes: [
			'You can own up to five ships. At a shipyard, a second button buys a ship at full price and keeps the one you were flying, in place of trading it in.',
			'A ship you aren’t flying stays at the yard where you left it. Land there to fly it again, which leaves the other in its place, or to sell it.',
			'The shipyard has a list of your ships that shows where each one is and what it’s fitted with.',
			'Your cargo and passengers come with you when you change ships, so the other ship has to have room for them.',
			'Red arrows at the edges of the view point at every hostile ship that’s out of sight, with how far away it is. The one you have targeted has brackets around its arrow.',
			'Home has more traffic: mostly traders and passenger ships, with a patrol now and then.',
			'Named pilots and special ships turn up less often everywhere, and named pilots stay longer in a system before they move on.'
		]
	},
	{
		version: 'v0.004.48',
		date: '2026-12-22',
		changes: [
			'Factions no longer all keep the law the same way. Each has its own patience before it turns hostile, its own fines, and its own idea of how bad it is to disable, board or destroy its ships. Red is quick to anger and Gold fines smugglers hard.',
			'Warships and pirates weigh you up before they start a fight. Pirates leave ships alone that are much stronger than they are, and Blue will take on three times its strength. Escorts count toward yours, and a low shield counts against you.',
			'Pilots differ: some turn and speed up a little better than others in the same ship, and Blue’s are the best drilled.',
			'Blue and White warships jam some missiles without fitting a jammer.',
			'The chance of capturing a ship goes by the size of your crew against theirs. Drones and defense platforms have no crew and can’t be boarded.',
			'Unarmed ships add less to your combat rating than armed ones.',
			'The gates at Home and Sol are part of a network now, with new ones at Hallamgate and Gatehouse. Fly into one and pick where to come out.',
			'Three new wormholes, at Washer, Last Call and Edge of the Map, come out of one another, a different one each time.',
			'Torpedoes and cruise missiles take two or three hits to shoot down.',
			'New at the outfitter: the hold extension (15 t more cargo), the cloak relay (your cloak covers your escorts) and charts of each faction’s space.',
			'Pirates with a cloak use it to get away as well as to get close.',
			'Raids from a system’s enemies and visits from its allies’ navies turn up in traffic.',
			'Iron Bettina can always be found at Low Tide.',
			'The first station at Bastion only lets in pilots Blue is friendly with. Clearance can still be bought.',
			'New pilots start a little out of favor with Red and the pirates.',
			'The status window shows the date as well as the day.',
			'The Breakwater is rebuilt around its guns. Four artillery turrets stand in an armored citadel amidships, two facing each side, braced back to back through the keel. The island has moved aft to make room.',
			'The artillery battery is a class E turret that only the Breakwater can mount. It turns just a little, so the ship has to come about to aim it.',
			'The Breakwater launches drones of four kinds: the Lane drone with a gun, the Fender drone with point defense, the Spar drone with a long beam and the Mole drone with rocket racks.',
			'Its engines are five bells in an engine house inside the hull, and it brakes with dozens of small jets in place of a few big ones.',
			'Ships can have things going on while they sit still: the Breakwater’s radar arrays turn, its status boards change and its gantries throw welding sparks.'
		]
	},
	{
		version: 'v0.004.47',
		date: '2026-12-22',
		changes: [
			'The shipyard shows a ship’s numbers as bars cut into blocks, in groups: flight, protection, weapons and room. White blocks are what it has over your ship, and hollow ones what it has less.',
			'A ship’s class letter is next to its name and on every ship in the row.',
			'Background, beside Specs, has the full text about a ship, its maker and its class.',
			'The price is one large number, over a bar of how much of it you have.',
			'Ships in the showroom turn a little slower.',
			'Human Height in the shipyard opens where the ship was, and the rest of the shipyard stays in view.',
			'The turning ship in the shipyard and the weapons in the outfitter take much less work to draw, so both screens run smoother.',
			'The outfitter shows its numbers the same way as the shipyard: block bars for a weapon next to the one it would replace, bars and boxed numbers for what changes on your ship, how much upgrade space the item takes, and one large price over a bar of how much of it you can pay.'
		]
	},
	{
		version: 'v0.004.46',
		date: '2026-12-22',
		changes: [
			'Shipyards sell the Onesie, which is a spacesuit. It’s as big as one person, weighs 0.2 t and has 1 point of hull, with no shield, no hold and no guns. It costs 250 credits.',
			'The view starts much closer to a ship that small.',
			'Ships in the shipyard stand on the floor of the showroom. Human Height, in the corner, shows one next to a person, like on the Ships screen.',
			'Shipyards no longer sell the Dinghy.'
		]
	},
	{
		version: 'v0.004.45',
		date: '2026-12-22',
		changes: [
			'Every ship can fly by click for now, without a nav computer. Click a spot to fly there, or double-click a planet or station.',
			'Hold the mouse button down and your ship keeps flying toward the pointer. Let go to coast.'
		]
	},
	{
		version: 'v0.004.44',
		date: '2026-12-22',
		changes: [
			'Ship sizes have letters now, from class A for small craft to class F for supercapitals, and missions are sorted by the same classes.',
			'Mission boards open on the jobs for your ship’s class. You can look at the other classes too. Bigger ships can take smaller jobs, but a small ship can’t take one meant for a bigger class.',
			'Cargo, passengers, targets and pay go up with the class. Class A deliveries are 20 t at most, and class D ones go up to 1,500 t.',
			'Bounties for class C and up are on bigger ships, from destroyers to dreadnoughts with a fleet around them.',
			'Class F jobs are rare and only pay credits.',
			'Outfits have classes too, by the size of ship they’re made for. The outfitter shows them on everything for sale and everything on your ship. Scanners, maps, survey probes and the like are for any ship. A class doesn’t stop you from fitting something, if there’s room for it.',
			'People in bars offer work that suits the class of ship you fly. Surveys, stories and favors for other ships are open to any ship.'
		]
	},
	{
		version: 'v0.004.43',
		date: '2026-12-22',
		changes: [
			'New pilots start docked at Orb Station, where the dockmaster hands over a shuttle, 10,000 credits and a first delivery to Orb Prime.'
		]
	},
	{
		version: 'v0.004.42',
		date: '2026-12-22',
		changes: [
			'Shipyards are showrooms now. The ship you pick turns on a lit pad, much larger than before, with its maker’s name behind it. Drag it to look at it from other sides.',
			'The ships for sale are in a row under it, cheapest first. Scroll it with the mouse wheel, step through it with the left and right arrows, or show one maker at a time.',
			'A shipyard only shows the ships it has for sale that day.',
			'The bars also say how much more or less a ship has than yours.',
			'The floor under a ship has squares of 1, 10 or 100 meters and a person standing on it, so you can tell how big the ship is.',
			'Outfitters are showrooms too, with your own ship and its hardpoints beside what’s for sale. Weapons turn on the pad, and you can see how they compare to the one they’d replace.',
			'Before you buy anything, the outfitter shows which of your ship’s numbers it changes. It only shows what it sells that day, and equipment you already have.'
		]
	},
	{
		version: 'v0.004.41',
		date: '2026-12-22',
		changes: [
			'Passengers no longer take up the hold. Every ship has its own room for them, more on bigger ships and none on most fighters: 6 on the Shuttle, 24 on the Jitney and 400 on the Liner.',
			'Outfitters sell cabins in four sizes, for 4 to 200 more passengers.',
			'Passenger missions have their own tab on the mission board, and some groups are much bigger now, up to 250 people.',
			'Repair crews, rescued crews and prisoners travel as passengers too.',
			'Every ship has a specialty cargo, such as ore and metals on the Miner, and holds three times as much while there’s nothing else in the hold. The Miner takes 270 t that way instead of 90. The shipyard and the status window say what each ship’s specialty is.',
			'Prices move a third as much as before when you buy and sell, so filling one of the biggest holds still pays.'
		]
	},
	{
		version: 'v0.004.40',
		date: '2026-12-22',
		changes: [
			'R sends out a radar ping, a ring that spreads out from your ship and bends what’s behind it. Every ship can do it, once every 15 seconds. It shows cloaked ships for a few seconds, and mass and faction scanners now need one to tell you about the ships around you.',
			'Bigger ships have stronger pings. The Shuttle’s is short, and won’t find a cloaked ship unless it’s nearly on top of you.',
			'Pinging drops your cloak. Ships you hide from send out red pings to look for you, and if one passes over you close enough, everyone can see you for five seconds. The only other ships that ping are miners, looking for ore.',
			'Outfitters sell a ping amplifier, a ping capacitor and an ore pinger, which marks the rocks that have ore or metals in them.',
			'Sending your escorts after a target has moved from R to T.'
		]
	},
	{
		version: 'v0.004.39',
		date: '2026-12-22',
		changes: [
			'Clicking the pilot count at the bottom left, or pressing U, shows everyone online, what they fly and where they are.',
			'Every window is at least as tall as the status window, so they no longer change size so much from one to the next.'
		]
	},
	{
		version: 'v0.004.38',
		date: '2026-12-22',
		changes: [
			'Survey probes come in three grades. The launcher from before is now Survey probes Mk I, and outfitters also sell Mk II and Mk III. Each grade scans more of a big planet: a gas giant takes about four launches with Mk I, two or three with Mk II and one with Mk III. Small moons take one launch with any of them.',
			'Mk I probes scan a little less of a big planet than the launcher used to.'
		]
	},
	{
		version: 'v0.004.37',
		date: '2026-12-22',
		changes: [
			'The instruments on the right are larger, with the name of the system over the radar, squares for what’s on it, and static in some systems.',
			'Your own ship has a box under the target. It shows the ship from the side, and its parts change color as they get damaged. The ring around it is the shield, and a line under the name says what’s wrong at the moment.',
			'A target that has lost power turns gray, both its name and the corners around it.',
			'What just happened shows in a box at the top: a ship losing power, someone hailing or hunting you, a system going offline. Trouble is red and stays a little longer.',
			'What ships say on the radio shows at the bottom left with the speaker’s name, and named pilots have a drawing of their ship next to it.',
			'Named pilots say hello when you come near them.',
			'The status window (C) stays the same size on every tab. Its new Weapons tab has one switch that sets every turret to Manual or Auto, and each turret can still be set by itself.',
			'Ammunition is shown with small icons and three bars, with a line that says whether you need to resupply before another fight.',
			'Missions are a tab of the status window, and I still opens them. The Ship, System and Missions buttons under the game are gone.',
			'Survey probes now go in pairs: one curves in to where you aimed and the other comes down on the opposite side of the planet.'
		]
	},
	{
		version: 'v0.004.36',
		date: '2026-12-22',
		changes: [
			'Ships and outfits now have prices. Your old ship and what’s on it trade in for a quarter of their worth, and outfits can be sold back. While this is being tested, a shop still sells to you when you can’t afford it.',
			'Every port has a tech level from 1 to 7, shown on the port screen. Shipyards only build ships up to their level, and outfitters don’t stock everything.',
			'Ports have a Port office: your standing, rank and combat rating there, licenses for ordnance, heavy weapons and capital ships, and a pardon for a bad record at a price.',
			'Factions have allies and enemies who hear about what you do. At -50 with a faction its ports turn you away and its warships attack on sight, and lower still it sends ships after you. Good standing earns a rank, with a daily salary and a discount.',
			'A combat rating from Unproven to Dreaded, earned by destroying ships. Bigger ships count for much more.',
			'Arms and stims are new goods, illegal in most places. Patrols sometimes fly over to scan your hold, and getting caught means a fine and losing the cargo.',
			'Y hails the ship you have targeted, with more to say: buy fuel or repairs, demand its cargo, or pay an attacker to leave you alone for a while. With a planet or station targeted, Y hails the port: pay for clearance where you’d be refused, or demand tribute.',
			'Demanding tribute brings out the port’s defense fleet in waves. Beat them all and the port pays you every day. Ports only take the demand seriously from a rating of Capable.',
			'Boarding a ship without power lets you take its credits, cargo, fuel and ammunition, next to trying to capture it.',
			'Destroyed ships leave cargo drifting in crates, which go in the hold when you fly over them. Jettison in the status window puts your own cargo out, and an ore scoop gets ore from the rocks you break.',
			'Cloaking devices. F takes the ship out of sight until you press F again, fire, or with the cheaper one get hit. Some pirates have them too and show up right next to you. A cloak scanner shows cloaked ships as a faint outline.',
			'Missile jammers. Guided missiles follow heat, radar, engine wake or a ship’s power field, and a jammer for that kind shakes them off for a moment: flare launcher, radar jammer, wake masker, field damper, or a countermeasures suite against all four. Some ships carry them, and a faction scanner shows which.',
			'Pirates may come for you anywhere, more often during a raid, and a faction you fight in its own space calls in more ships. N targets the closest ship that’s after you.',
			'Events on the map now do something: prices of some goods move, ports close, patrols scan everyone, or the radar fills with static, which a signal filter clears up.',
			'Bars have news about travelling pilots, events and good prices nearby, and a dice table.',
			'New outfits besides: boarding crew for better odds of a capture, and a cargo scanner that shows what a ship is carrying.'
		]
	},
	{
		version: 'v0.004.35',
		date: '2026-12-22',
		changes: [
			'Planets can be surveyed. The outfitter sells a survey probe launcher: P launches probes at the planet under the pointer, and Send probe in a planet’s right-click menu launches them at the spot you clicked.',
			'Probes go in pairs. One curves in to where you aimed, and the other takes a wide arc around the planet and comes down on the opposite side.',
			'Each probe scans the ground around where it comes down, with blue scan lines spreading over the planet. Once 95% of it is covered the planet is surveyed. One pair does a small moon, and big planets take two or three.',
			'The far side of a planet is drawn as a dimmer band around it, so you can see what’s left to cover. Aiming just past the edge sends the first probe of the pair there.',
			'Survey data sells the first time you survey a planet, and what it pays depends on the kind of planet: earth-like worlds, water worlds and gas giants pay most, and rings add a quarter.',
			'A surveyed planet shows its type when targeted, and the Record tab counts how many of each type you’ve surveyed.',
			'Mission boards have survey jobs: fly to a planet up to three jumps away, survey it and come back to be paid.'
		]
	},
	{
		version: 'v0.004.34',
		date: '2026-12-22',
		changes: [
			'Many more missions. Mission boards now have passengers to carry, repair crews to fly out to broken equipment, bounties on named outlaws and work for the factions that pays mostly in standing with them, next to the deliveries.',
			'Time is counted in days, and every jump takes one. A mission with a deadline gives you so many days, and it fails if they run out.',
			'People in bars sometimes have work: riskier and better paid, and some of it has a named pilot come after you until you destroy them.',
			'Now and then a ship has a job for whoever hails it, and may call you on the radio to say so. Boarding a ship without power can turn up something too: a stranded crew to take home, the cargo it never delivered, or prisoners and stolen goods on a ship that attacked you.',
			'Bounties and strikes send you to a system where the ships you’re after turn up. Some missions want a ship boarded instead of destroyed.',
			'The first missions that lead on to others, starting with an engineer in a bar who needs a lift.',
			'A Missions window (I, or Missions under the game) lists up to ten missions with what to do next, how long is left and a button to set a course there. The map marks where each mission goes.',
			'Passengers show apart from freight, and take a ton of room each.',
			'Escorts. Some bars have pilots for hire, each with a ship of their own: on a contract for ten jumps, or for good at a much higher price. Up to six can fly with you. They keep formation behind you, fight whoever is fighting you, jump and land when you do, and are repaired in port.',
			'Boarding a ship without power now gives the choice of trying to capture it. The odds depend on how big your ship is next to theirs, and each crew can only be tried once. A captured ship flies with you as an escort for nothing.',
			'E changes your escorts’ orders between engage, stay in formation and hold where they are, and R sends them after the ship you have targeted. The Escorts tab in the status window (C) lists them with their shields and hull, and lets you let one go.',
			'An escort that loses power gets it back after half a minute. One that is destroyed, or left without power when you jump, is gone.'
		]
	},
	{
		version: 'v0.004.33',
		date: '2026-12-21',
		changes: [
			'Credits and trading. Every pilot has 10,000 credits to start with, and most ports now have a market dealing in some of ten goods, from water and ore up to medical supplies and luxury goods. Each port pays a low, medium or high price for each good, so buying where it’s cheap and selling where it’s wanted makes money.',
			'Prices move as people trade. Buying a lot of something pushes its price up for everyone, and selling a lot pushes it down, so a route worked too hard stops paying. Prices ease back over a few hours.',
			'Missions: the mission board in port has deliveries to take to other places, paid on arrival. Rush deliveries pay more but have a deadline, and cargo for a mission takes up space in your hold. You can give a mission up from the Yours tab.',
			'Every port has a bar. There’s nothing to do in one yet apart from look around.'
		]
	},
	{
		version: 'v0.004.32',
		date: '2026-12-21',
		changes: [
			'Ships can now be shot down. Once the shield is gone, hits wear down the hull and damage the engines, steering, weapons and shield generator, so a hurt ship flies, turns, fires and recharges slower. The Systems bar under your hull shows the part that’s worst off.',
			'Damaged ships smoke, spark and catch fire, more as they get worse.',
			'A ship with no hull left loses power and drifts, dark and turning over. You can board one by flying up to it slowly and pressing B, though for now all they do is say hi.',
			'Keep shooting a powerless ship and it breaks up: explosions all over, pieces coming off, then one last big blast that leaves wreckage drifting or nothing at all.',
			'Ships can’t be lost yet. If yours breaks up, it’s back as good as new 10 seconds later, and if it loses power and nobody shoots it for a while, the power comes back on.'
		]
	},
	{
		version: 'v0.004.31',
		date: '2026-12-21',
		changes: [
			'Ships you pick a fight with now leave their route and come after you. Fighters make passes and break away to come around again, gunships hold the distance their guns like, turret ships circle you, and ships with only launchers keep back.',
			'Traders, freighters and liners often run instead, with their turrets still firing. A trader that’s losing badly makes a run for it too.',
			'When you attack a ship, others of its faction close by may join in. Patrols and warships always do, traders now and then, and big freighters never. The station guns of that faction join in as well.',
			'Ships give up if you keep running for long enough. They go back to what they were doing, or jump out of the system.',
			'A stray shot or two gets you a complaint over the radio before anyone fires back, and it’s rarely said the same way twice. Ships also speak up when they lose their temper, come to help, run, or give up, and a ship you’re fighting has nothing nice to say when hailed.',
			'Ships fire each weapon when it makes sense: rapid fire in bursts at range, slow guns when they have a shot, missiles one after another rather than all at once, torpedoes only at ships big enough to follow, bombs at whatever is on their tail, and ion guns only while your shield is up.',
			'More ships carry a rocket pod, missiles, torpedoes or a bomb rack.'
		]
	},
	{
		version: 'v0.004.30',
		date: '2026-12-21',
		changes: [
			'The Caliper, Lancet, Moth and Waybill have new models. The Caliper is a proper warship with hooked jaws, the Lancet is built around one long rail gun, the Moth is grubbier and harder edged, and the Waybill has a big hauler’s cab in front and a pusher unit behind its containers.',
			'The Dinghy is now an inflatable life raft with a tent, grab lines, survival packs, air bottles and a small engine in a cage.',
			'The Caravan has landing pads and launch bays in place of its runways.',
			'The Liner has more decks, a taller glass roof and a wide, flat bridge facing forward.',
			'The Dreadnought and Heavy freighter have detailed undersides, the Destroyer has new gun turrets, and the Chandler has bigger engines.',
			'The Tanker and Hercules have new cabs, and the Petrel’s cockpit is much smaller, so all three look as big as they are.'
		]
	},
	{
		version: 'v0.004.29',
		date: '2026-12-21',
		changes: [
			'New at the outfitter: an inertialess drive. Your ship goes wherever it points, with no drifting, and brakes without turning around.',
			'Running start lets you jump at whatever speed you’re going, without stopping first. A fold coil halves the time it takes to charge a jump and the time in hyperspace.',
			'An area map fills in the systems one jump away, wherever you go. They show up half lit on the map until you visit them.',
			'Extra racking makes 15% more upgrade space, and at least 4 tons, so even the Shuttle has room for something interesting.'
		]
	},
	{
		version: 'v0.004.28',
		date: '2026-12-21',
		changes: [
			'The outfitter has about three times as many weapons. New guns include pulse and heavy lasers, a lance, ion and plasma cannons, an autocannon, a rotary cannon, a mass driver, a scatter gun and a railgun that goes straight through what it hits.',
			'New turrets: autocannon, beam, flak, ion, plasma, missile and railgun turrets. The point defense gun now shoots down missiles on their way in.',
			'New launchers: hammer rockets, stilettos made to catch fighters, swarm and deluge racks that let go a whole flight of missiles at once, heavy and EMP torpedoes, interceptors that go after incoming missiles, cluster bombs and mines.',
			'Ships with heavy hardpoints can fit rail, lance and mortar batteries besides the naval battery.',
			'New under Mining and tools: a mining laser and mining turret that cut rocks far faster than they hurt ships, breaching charges and a repulsor.',
			'Weapons now do one of five kinds of damage: energy, kinetic, explosive, thermal or EMP. Each is better against shields or hulls, and ion and EMP hits keep a shield from recharging for a while. Reactive armor and hardened circuits, under Shields and armor, take the edge off some of them.',
			'Every weapon has its own model on the ship, and its own shots, muzzle flash, trail and impact. Shields light up differently for each kind of damage, in a finer honeycomb, and a hit with the shield down throws sparks off the hull.',
			'Launchers are now fired with X, and Q picks which one. Space fires everything else. On a phone there is a Launch button.',
			'Every trader, patrol and raider is armed. Shoot one more than a little and it fires back, along with any friends close by, until you leave it alone for half a minute. Hostile ships are red on the radar, and the target display shows their shield and hull.',
			"Ships can't be destroyed yet, yours included, so a fight ends with someone at one point of hull."
		]
	},
	{
		version: 'v0.004.27',
		date: '2026-12-21',
		changes: [
			'Nearly every ship between the Shuttle and the Spearhead has new numbers that suit its size and its job: speed, turning, shield, hull, cargo, fuel, mass, outfit space, weapons and price.',
			'Cruisers and bigger are slower and turn wider, and most take a lot more of a beating. Fighters stay quick, and the Courier is now faster than the Shuttle.',
			'The Liner, Tanker, Heavy freighter and Hercules have room for a second gun, the Bailiff, Drover and Crucible for one more turret, and the Blockade runner has two guns instead of four.',
			'If you fly a ship whose number of guns changed, it may be back on its stock weapons.'
		]
	},
	{
		version: 'v0.004.26',
		date: '2026-12-21',
		changes: [
			'New at the outfitter, under Engines: inertia dampeners, which slowly bring your ship to a stop whenever you let off the thrust. They fit any ship with 4 tons to spare.'
		]
	},
	{
		version: 'v0.004.25',
		date: '2026-12-21',
		changes: [
			'The Spearhead has a new underside: open trenches of machinery and gun decks along its sides, a stepped keel with lit hangars and a reactor dome, and a long blade swept out under each side. Turn it over in Ships on the title screen to see it.',
			'All the windows and menus in the game now share one look.',
			'The radar, bars, hyperspace and target displays line up in one column of matching panels, and the shield and hull bars turn red when they run low.'
		]
	},
	{
		version: 'v0.004.24',
		date: '2026-12-20',
		changes: [
			'New on the title screen: Space objects, with one of every kind of planet, station, phenomenon and asteroid side by side. Drag or scroll to move along, and pick one to turn it and zoom in.',
			'Pick a planet or star there to change its colors, clouds, rings, cities and everything else about its look, or randomize all of it or only the colors. Changes last until you close the screen.'
		]
	},
	{
		version: 'v0.004.23',
		date: '2026-12-20',
		changes: [
			'Ships on the title screen is now a ship guide: every ship at the same scale on a measuring grid, grouped by class from small craft to supercapitals. Drag to move around and scroll to zoom, out to the whole fleet at once.',
			'Switch the ship guide between Top, Three-quarter and Side, and every ship turns to the new angle in 3D.'
		]
	},
	{
		version: 'v0.004.22',
		date: '2026-12-20',
		changes: [
			'New ship: the Longhaul, a long armed freighter with a curved bow, a gun deck down each side with room for 20 turrets, and rows of cargo pods slung underneath.'
		]
	},
	{
		version: 'v0.004.21',
		date: '2026-12-20',
		changes: [
			'New at the outfitter: the point defense gun, a tiny, fast turret for close range that goes for small rocks first.'
		]
	},
	{
		version: 'v0.004.20',
		date: '2026-12-20',
		changes: [
			'Pick a ship in Ships on the title screen and it turns in 3D, so you can see it from every side. Drag to turn it yourself, and use the mouse wheel to zoom.'
		]
	},
	{
		version: 'v0.004.19',
		date: '2026-12-20',
		changes: [
			'The mouse wheel zooms in on the planet on the title screen, towards the pointer. The menu makes way until you zoom back out.',
			'The planet gets sharper while you look at it up close.'
		]
	},
	{
		version: 'v0.004.17',
		date: '2026-12-20',
		changes: [
			'Much more detail on the larger ships: the Spearhead, dreadnought, battlecruiser, cruiser, bulk hauler, Old Bulwark and Far Threshold.',
			'New looks for the light freighter, with cargo pods along its keel, and the tanker.',
			'The heavy freighter carries honeycombs of sealed cargo cells and large pressure spheres, held under curved ribs.',
			'Large ships have shadows on their decks and brighter, ribbed engines.'
		]
	},
	{
		version: 'v0.004.16',
		date: '2026-12-20',
		changes: [
			'Ships on the title screen lines up every ship at its size in the game. Drag along the line, and pick one for a closer look and its numbers.',
			'A longer cruiser, and a smaller scout and Kestrel.'
		]
	},
	{
		version: 'v0.004.15',
		date: '2026-12-20',
		changes: [
			'Two new weapons: darts, which are very fast but not very accurate, and torpedoes, which are slow, heavy and only follow big things.',
			'Missiles leave smoke trails, and follow the ship you have targeted or a rock ahead of them.',
			'Capital ships flown by others stop beside a port and send a shuttle down, like yours does.',
			'Big ships pass underneath smaller ones, with a light haze over the largest.',
			'Rocks break much more easily when you hit them, and slow you down less.',
			'Calmer muzzle flashes and a brighter, steadier beam.',
			'A hyperspace box under your ship bars shows where you are headed and how many jumps are left.',
			'The radar and instruments come in three sizes, picked in the options.',
			'The title screen shows the seed of its planet. Type one in to see that planet again.',
			'The game has its own look for buttons, tabs and windows.'
		]
	},
	{
		version: 'v0.004.14',
		date: '2026-12-20',
		changes: [
			'Fuel: ships carry 400, a jump burns 100, and landing fills the tanks. For now you can still jump on an empty tank.',
			'Eight new outfits: fuel tanks, a fuel scoop, an engine tune-up, an overdrive, vectored thrusters, repair drones, a shield capacitor and a nav computer.',
			'Clicking in space to fly there now needs a nav computer.',
			'Ships come in size classes, from small to supercapital, shown on hails, targets and in the shipyard.',
			'Capital ships send a shuttle down to land instead of landing themselves, and use side thrusters when turning.',
			"Engine glow follows each ship maker's color.",
			'Outfits show up on the hull: scanners, shield emitters, plating and more.',
			'A more detailed Spearhead, with a new command tower, radar dishes and fighter bays.',
			'Softer muzzle flashes.',
			'View size is in the top right of the menu, and leaving the game asks first.',
			'Wider windows for help, options and the change log.'
		]
	},
	{
		version: 'v0.004.13',
		date: '2026-12-20',
		changes: [
			'Four new weapons, one of each kind: a particle beam, rockets, homing missiles and bombs that you drop behind you. Rockets, missiles and bombs blow up rocks around where they hit.',
			'Laser turrets light up everything around them when they fire.',
			'Upgrades are now outfitting, sorted into weapons and ship systems.',
			'The Codex is bigger and shows everything as boxes with pictures: ships and weapons in 3D, and planets turning as they look in their systems.',
			'The Codex has a map of the systems you have been to.',
			'Ship and System buttons at the bottom open the Codex on your ship and your system.',
			'The Spearhead, a huge arrowhead carrier and the largest ship yet.',
			'Big ships can zoom out much farther, so the whole ship fits on screen.'
		]
	},
	{
		version: 'v0.004.12',
		date: '2026-12-20',
		changes: [
			'A Codex, next to the menu button, listing every ship, maker, upgrade, system, place, phenomenon, faction and named pilot, with a turning 3D view of each ship.',
			'Ships are built by five makers, each with its own style.',
			'A sleeker, rounder blockade runner.',
			'A neutron star with one great swinging beam, jets that cool to red, and a bright shine.',
			'Stars shine with a soft starburst around them.',
			'Ships leaving the system go out with a flash and streaks of light.',
			'Gunfire lights up the area around the barrels.',
			'Chrome, carbon fiber, gold foil and ceramic tiles for hulls.',
			'Large ships come with retro thrusters, medium ships can fit them, and traders now brake with them instead of turning around.',
			'The radar is centered on your ship.',
			'You can zoom in closer on small ships.',
			'The title screen no longer stutters while it makes a new planet, and its planets sometimes have cities.'
		]
	},
	{
		version: 'v0.004.11',
		date: '2026-12-20',
		changes: [
			'Six more systems: Sol with all its planets, and five more, with a neutron star in one and a black hole in another.',
			'Gateways and wormholes that take you far away. The first one near Home leads to Sol.',
			'Some planets have cities, with lights on their dark side.',
			'Pick several systems on the map to plot a course through all of them.',
			'Press Y to hail a ship.',
			'Shields light up where something hits them.',
			'Retro thrusters for the largest ships, which brake without turning around.',
			'A bigger radar, with scanners that show how heavy ships are or who they fly for.',
			'A more detailed Cruiser, and rows of windows on the largest ships.',
			'Names of traders only show when you point at them or target them.',
			'The game runs a lot faster, with new options for smooth edges and ship detail.'
		]
	},
	{
		version: 'v0.004.10',
		date: '2026-12-20',
		changes: [
			'Eleven more ships, from the Miner and the Kestrel up to a Battlecruiser and a Dreadnought, and new designs for the older ones.',
			'Ships wear the markings of one of four factions.',
			'Fleets fly in formation, and military ones patrol. Now and then someone with a name and a ship of their own comes by.',
			'Hulls are made of plating, armor, painted bodywork or brushed metal, and cargo containers look like containers.',
			'Five new kinds of station, and debris around damaged ones.',
			'The mouse wheel zooms in and out.',
			'Shots leave the barrels of the guns you can see, with a flash.',
			'Ships brake earlier and come in slowly to dock.'
		]
	},
	{
		version: 'v0.004.9',
		date: '2026-12-20',
		changes: [
			'Traders fly between systems and stop at stations, each with its own colors and details.',
			'Hold Space to fire a laser, and wear rocks down until they break.',
			'Five bigger ships: Gunboat, Clipper, Corvette, Heavy freighter and Cruiser.',
			'An outfitter, with laser turrets, an afterburner (Z), a mass damper, shield boosters and hull plating.',
			'Bars for your shield, hull and afterburner, and a wireframe of your target, under the radar.',
			'Landing opens a screen with everything the port has to offer.',
			'Stars stretch into streaks as you jump, and heavier ships have to go further out first.',
			'Tab goes through the ships in the system first, starting with the closest.'
		]
	},
	{
		version: 'v0.004.8',
		date: '2026-12-19',
		changes: [
			'Click empty space to fly there, or double-click a planet or station to fly to it.',
			'Right-click for a menu of what you can do with a planet, station, ship or rock.',
			'Asteroids bounce off your ship, and break if you hit them hard enough. Heavier ships break them more easily.',
			'Planets cast shadows, and station lights glow brighter in the dark.',
			'An option to draw at half resolution, for more speed and bigger pixels.',
			'This change log.',
			'Double-click the planet on the title screen for a new one.',
			'The view size is now picked on the title screen: Small, Screen or Full.'
		]
	},
	{
		version: 'v0.004.7',
		date: '2026-12-19',
		changes: [
			'Your pilot is saved: the system you are in, where you are landed, and your ship.',
			'The next system loads while you fly, so jumps no longer stutter.',
			'A much bigger star, with solar flares and light that falls on ships.',
			'Planets can have a shell around their atmosphere.',
			'Asteroids break into smaller pieces.',
			'One look for every menu in the game.',
			'A random planet on the title screen.'
		]
	},
	{
		version: 'v0.004.6',
		date: '2026-12-19',
		changes: [
			'A title screen, and a menu on Esc.',
			'Graphics options, saved to your account.',
			'Planets and stations can orbit each other.',
			'Twinkling stars and drifting fog.',
			'Playing now takes a Clan Orb account.'
		]
	},
	{
		version: 'v0.004.5',
		date: '2026-12-19',
		changes: [
			'Runs smoother in a wide window.',
			'A small view, for playing inside the page.',
			'A frame rate graph and other performance numbers.'
		]
	},
	{
		version: 'v0.004.4',
		date: '2026-12-19',
		changes: [
			'Ashfall, a second system, and hyperspace jumps to get there.',
			'Landing on planets and docking at stations.',
			'Five ships to fly.',
			'Planets and stations in 3D, and engine trails and sparks.',
			'A loading bar, and a view that fills the page.'
		]
	},
	{
		version: 'First draft',
		date: '2026-12-11',
		changes: ['The home system, one ship, and other pilots flying around in it.']
	}
];
