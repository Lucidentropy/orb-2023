# Orbital Velocity and the game hub

Orbital Velocity is a space trader inspired by Escape Velocity, played in the browser at `/orbital-velocity`. It's also the first game on the site's **game hub**, the shared realtime layer meant to carry future multiplayer games (lobby games such as Gartic Phone, Wordle or Cards Against Humanity style).

Keep this file current: decisions, open ideas and gotchas go here so each new chat starts from the same page.

## Status

- **Done:** game hub, home system with one planet and a ring station, flight, other players' ships shown live, reverse-thrust key, 3D ships, generated 3D asteroids and a planet (no collisions), targeting, and landing on planets and docking at stations, a shipyard and an outfitter at Orb Station, 21 ships with faction markings, lasers that break rocks, an afterburner, shield and hull bars, wireframes of what is targeted, traders that nobody plays, hailing them, a map with chained courses, gateways between far apart systems, and eight systems to visit: Home, Ashfall (a placeholder planet and fifteen test stations), Sol, and five that are mostly made up from a seed, one with a neutron star and one with a black hole.
- **Hidden for now:** the nav link has `localOnly: true` (shown grey, only on localhost), and `hooks.server.ts` returns 404 for `/orbital-velocity` and `/api/games` unless the request is a local dev one (`isLocalhostRequest`). To go public, drop `localOnly` and remove `/api/games` from `LOCAL_PATHS` in `src/lib/server/adminAccess.ts`.
- **Not started:** trading, credits (ships and outfits are free for now), fuel, ships being destroyed, anything players can do to each other.

## Decisions

| Decision | Why |
| --- | --- |
| Identity is the site account; starting needs one | Uses the existing auth and `/api/games/token`. The hub can still give guests an account automatically, but the title screen asks for a login first. That's only checked in the browser. |
| One Node process, socket attached from the init hook | No new pm2 process or server config. Caddy passes WebSocket upgrades through as is. Expected load is 4–10 players, maybe 10+. |
| One hub for every game | Token checks, rooms, limits and heartbeats are written once; each game only writes its own logic. |
| Orbital Velocity is a relay for now | Clients fly their own ship and the server checks and passes on positions. No server physics until there's interaction (combat, collisions). Only the traders are flown by the server. |
| Other ships drawn 150 ms in the past | Blending between real updates removes rubberbanding. Revisit when ships can interact, since everyone appears slightly behind. |
| No database state yet | Positions live in memory; a restart just reconnects everyone. |
| 3D models in raw WebGL 2, no library | Matches the site's other scenes and adds no dependency. |
| Models lean 35°, positions stay flat | Gives an angled, EV-like view of models while one unit is still one pixel in every direction, so flight and the network code don't change. |
| Sky and asteroids belong to a system | `StarSystem` holds both, and `SpaceBackdrop` and `AsteroidRenderer` are given them, so a new system only needs its own settings. Either the nebula or the asteroids can be `null`. |
| Jumping follows EV Nova | Systems have a map position and links to others. Ships jump from about 1000 px from the middle (`JUMP_DISTANCE`, the same as Nova's), more or less by mass, slow down first, and leave in the direction the other system has on the map. |
| One room, filtered by system | The hub room stays shared, and the server sends each player only the ships in their own system. Nothing about the hub changes as systems are added. |
| One list of objects per system | `StarSystem.objects` holds everything in a system (usually 0 to 6), each with an `id`, a `kind`, a place and a size, like EV's stellar objects (`spöb`). New kinds join the `SystemObject` union and get their own renderer, which picks out its kind. The IDs are for saved data later, such as where a player is docked. |
| Systems pick from shared asteroid types | Like EV Nova, where `sÿst` sets how many asteroids and which types (size and material) and `röid` describes each type once. Ours sets a count per size and a share per material. |
| Asteroids come from a seed | Everyone sees the same field without sending any of it. Spin follows the wall clock, so it matches closely between players. |

## How it fits together

| Piece | File |
| --- | --- |
| Hub: sockets, auth, rooms, limits | `src/lib/server/games/hub.ts` |
| Registered games | `src/lib/server/games/registry.ts` |
| Orbital Velocity server logic | `src/lib/server/games/orbitalVelocity.ts` |
| Protocol and game-definition types | `src/lib/types/games.ts`, `src/lib/types/orbitalVelocity.ts` |
| Browser helper for any game page | `src/lib/client/gameSocket.ts` |
| Page, canvas and ship playback | `src/routes/orbital-velocity/` |
| Every system, and finding one by ID | `src/lib/data/orbitalVelocity/systems/index.ts` |
| One system (map position, links, objects, sky, asteroids) | `src/lib/data/orbitalVelocity/systems/<id>.ts` |
| Map | `src/routes/orbital-velocity/SystemMap.svelte` |
| Flying a jump: stop, turn, launch, hyperspace, arrive | `src/lib/orbitalVelocity/jump.ts` |
| Hyperspace effect and the light behind jumping ships | `src/routes/orbital-velocity/hyperspace.ts` |
| Everything drawn for one system | `src/routes/orbital-velocity/systemScene.ts` |
| System radius, jump distance, and the star layers and colors shared by every system | `src/lib/data/orbitalVelocity/space.ts` |
| Nebula and star drawing | `src/routes/orbital-velocity/spaceBackdrop.ts` |
| The one WebGL canvas that everything is drawn on | `src/routes/orbital-velocity/stage.ts` |
| Neutron stars, black holes, wormholes and other things that aren't solid | `src/lib/data/orbitalVelocity/phenomena.ts`, `src/routes/orbital-velocity/phenomenonRenderer.ts`, `phenomenonShaders.ts`, `PhenomenonEditor.svelte` |
| Systems made from a seed, and which there are | `generate.ts` and `random.ts` in `src/lib/data/orbitalVelocity/systems/` |
| Radar | `src/routes/orbital-velocity/radar.ts` |
| Hailing: the window, and what ships say | `src/routes/orbital-velocity/HailWindow.svelte`, `src/lib/data/orbitalVelocity/hails.ts` |
| Shield glow | `src/routes/orbital-velocity/shield.ts` |
| Ship classes (model, tier, description) and accent colors | `src/lib/data/orbitalVelocity/ships.ts` |
| Ship stats, written by the tuning panel | `src/lib/data/orbitalVelocity/shipStats.json` |
| Ship exhaust, written by the tuning panel | `src/lib/data/orbitalVelocity/shipExhaust.json` |
| Ship colors and details, specs (health, shield, cargo) and flags, written by the tuning panel | `shipLooks.json`, `shipSpecs.json` and `shipFlags.json` in `src/lib/data/orbitalVelocity/` |
| Everything that can be tuned about a ship, and its limits | `src/lib/data/orbitalVelocity/shipTuning.ts` |
| A system's object properties, written by the system editor | `src/lib/data/orbitalVelocity/systems/<id>.json` |
| Which object properties can be edited, and their limits | `src/lib/data/orbitalVelocity/objectTuning.ts` |
| Orbits: where objects are at any time, and their limits | `src/lib/data/orbitalVelocity/orbits.ts` |
| Orbit controls in the Edit objects panel | `src/routes/orbital-velocity/OrbitEditor.svelte` |
| System editor and its save endpoint | `src/routes/orbital-velocity/SystemEditor.svelte`, `src/routes/api/orbital-velocity/objects/+server.ts` |
| Panel and slider both editors use | `src/routes/orbital-velocity/TunePanel.svelte`, `TuneSlider.svelte` |
| Tuning panel and its save endpoint | `src/routes/orbital-velocity/ShipTuner.svelte`, `src/routes/api/orbital-velocity/ships/+server.ts` |
| Version shown in the game | `src/lib/data/orbitalVelocity/version.ts` |
| Change log on the title screen | `src/lib/data/orbitalVelocity/changelog.ts` |
| Right-click menu in space | `src/routes/orbital-velocity/SpaceMenu.svelte` |
| Flying to a place or an object by itself | `src/lib/orbitalVelocity/autopilot.ts` |
| Flight rules the server shares: moving, landing range, turning | `src/lib/orbitalVelocity/flight.ts` |
| Traders: flying them, and how many each system gets | `src/lib/server/games/orbitalVelocityTraffic.ts`, `src/lib/data/orbitalVelocity/traffic.ts` |
| Ship designs | `smallShips.ts`, `traderShips.ts`, `ringShips.ts` and `warships.ts` in `src/lib/data/orbitalVelocity/` |
| Parts that designs share: engines, wings, fins, cockpits, bridges, small detail | `src/lib/data/orbitalVelocity/shipParts.ts` |
| Faction colors | `src/lib/data/orbitalVelocity/factions.ts` |
| Weapons | `src/lib/data/orbitalVelocity/weapons.ts` |
| Outfits, hardpoints, and what a ship adds up to with them | `src/lib/data/orbitalVelocity/outfits.ts` |
| Shots: firing, aiming turrets, hitting rocks | `src/routes/orbital-velocity/shots.ts` |
| Shield, hull and afterburner charge | `src/routes/orbital-velocity/shipCondition.ts` |
| Bars and target under the radar | `src/routes/orbital-velocity/hud.ts`, `wireframe.ts` |
| Port screen, shipyard and outfitter | `src/routes/orbital-velocity/PortScreen.svelte`, `Shipyard.svelte`, `Outfitter.svelte` |
| Main menu: title screen, and the menu in the game | `src/routes/orbital-velocity/MainMenu.svelte` |
| The title screen's planet | `src/routes/orbital-velocity/menuPlanet.ts` |
| The look of everything that opens over the game | `src/routes/orbital-velocity/gameUi.css` |
| Centered window for game menus | `src/routes/orbital-velocity/GameWindow.svelte` |
| Sidebar for the tuning tools | `src/routes/orbital-velocity/TunePanel.svelte` |
| How rocks break | `src/routes/orbital-velocity/rockPieces.ts`, `ROCK_BREAKUP` in `asteroids.ts` |
| Ships bouncing off rocks | `src/routes/orbital-velocity/collisions.ts`, `ROCK_HITS` in `asteroids.ts` |
| Help panel with the controls | `src/routes/orbital-velocity/GameHelp.svelte` |
| Ship drawing | `src/routes/orbital-velocity/shipRenderer.ts` |
| Effects library: trails and particles | `src/routes/orbital-velocity/effects/` |
| Effect styles, and how ship exhaust becomes them | `src/lib/data/orbitalVelocity/effects.ts` |
| Station classes and `placeStation` | `src/lib/data/orbitalVelocity/stations.ts` |
| Station models | `src/lib/data/orbitalVelocity/stationModels.ts` |
| Hull materials, and the shader that draws them | `src/lib/data/orbitalVelocity/finishes.ts`, `src/routes/orbital-velocity/surface.ts` |
| Debris around damaged stations | `src/routes/orbital-velocity/debris.ts` |
| Named pilots with ships of their own | `src/lib/data/orbitalVelocity/specialPilots.ts` |
| Mouse wheel zoom | `src/routes/orbital-velocity/zoom.ts` |
| Station look controls and checks | `src/lib/data/orbitalVelocity/stationTuning.ts` |
| Station mesh and drawing | `src/routes/orbital-velocity/stationMesh.ts`, `stationRenderer.ts` |
| Building blocks shared by ships and stations | `src/routes/orbital-velocity/modelMesh.ts`, `src/routes/orbital-velocity/damage.ts` |
| Ready-made planet looks to start from | `src/lib/data/orbitalVelocity/planets.ts` |
| Which look settings can be edited, and their limits | `src/lib/data/orbitalVelocity/lookTuning.ts` |
| Look controls in the Edit objects panel | `src/routes/orbital-velocity/LookEditor.svelte` |
| Planet types: what each one generates from its settings | `src/routes/orbital-velocity/planetTypes.ts`, `planetBakes.ts` |
| Planet drawing: surface, atmosphere, rings, star | `src/routes/orbital-velocity/planetRenderer.ts`, `planetShaders.ts` |
| Targeting and landing rules, brackets | `src/routes/orbital-velocity/targeting.ts` |
| Solar flares: when they happen and how they're drawn | `src/routes/orbital-velocity/solarFlares.ts` |
| Light from stars on ships | `src/routes/orbital-velocity/starLight.ts` |
| Sunlight and shadows on everything | `src/routes/orbital-velocity/lighting.ts` |
| A system's light: defaults, limits, editor and save endpoint | `src/lib/data/orbitalVelocity/lighting.ts`, `src/routes/orbital-velocity/LightEditor.svelte`, `src/routes/api/orbital-velocity/lighting/+server.ts` |
| Camera lean, render scale and the light part of every shader | `src/routes/orbital-velocity/view.ts` |
| Player options: list, defaults, limits and presets | `src/lib/data/orbitalVelocity/options.ts` |
| Saved pilots | `src/lib/data/orbitalVelocity/pilotSave.ts`, `src/lib/server/games/saves.ts` |
| Options panel, and saving to the account and browser | `src/routes/orbital-velocity/OptionsPanel.svelte`, `playerOptions.svelte.ts` |
| The options in force, read by the renderers | `src/routes/orbital-velocity/graphics.ts` |
| Saved options on the server | `src/lib/server/games/options.ts`, `src/routes/api/orbital-velocity/options/+server.ts` |
| Sky: nebula, the stars in front of it, and the fog over them | `src/routes/orbital-velocity/spaceBackdrop.ts`, `starField.ts`, `fog.ts` |
| Drawing only the part of an object that's in view | `src/routes/orbital-velocity/crop.ts` |
| Cookie that remembers the small view | `src/lib/data/orbitalVelocity/viewSize.ts` |
| Asteroid sizes and materials shared by every system | `src/lib/data/orbitalVelocity/asteroids.ts` |
| Asteroid shapes and placement | `src/routes/orbital-velocity/asteroids.ts` |
| Asteroid WebGL drawing | `src/routes/orbital-velocity/asteroidRenderer.ts` |
| Token endpoint | `src/routes/api/games/token/+server.ts` |
| Production attach | `init` in `src/hooks.server.ts` |
| Dev attach | `gameHub()` plugin in `vite.config.ts` |

### Hub basics

- Sockets connect to `/ws/games/<slug>` and must send `{ type: 'auth', token }` within 10 seconds. The token comes from `POST /api/games/token` and lasts 5 minutes.
- One connection per player per game. A new tab replaces the old one (close code 4002).
- **Shared games** (`shared: true`) put everyone in one room, `MAIN`. **Lobby games** use 4-letter room codes with create, join, leave, a public room list, a host and a room status.
- A dropped player keeps their seat for `reconnectGraceMs`: 60 seconds by default for lobbies, none for shared rooms.
- Limits: 20 messages per second per player by default (going over 3× that closes the socket), 16 KB per message, 500 connections in total, 100 rooms per game.
- A game's code throwing is logged and contained. A `tick` that throws closes that room.

### Adding a game

1. Write a `GameDefinition` in `src/lib/server/games/<game>.ts` and add it to `registry.ts`.
2. Put the message types in `src/lib/types/<game>.ts`.
3. On the page, use `connectGame(slug, handlers, { guest })` from `$lib/client/gameSocket`.
4. Validate every client message on the server, the way `readShip` does.
5. Games that run heavy simulation on the server should use a `worker_thread`, so they can't slow page rendering.

## Orbital Velocity details

- **Flight:** turn rate, acceleration and top speed come from the ship's class, and there's no drag. The numbers are in `shipStats.json`. The system edge (radius 5000) stops ships.
- **Controls:** arrows or WASD. Down/S turns to face against your momentum (EV's reverse), or brakes without turning with retro thrusters fitted. Space fires while held, and Z lights the afterburner. Tab cycles the ships from the closest on, then the objects, then no target, and Shift+Tab leaves the game view. Clicking or tapping an object or ship targets it too, and double-clicking an object flies there. Clicking empty space flies to that spot. The mouse wheel zooms from half size to four times (`Zoom`), and catches for a moment at normal size. L lands, docks or takes off. Esc closes whatever is in front, takes off when in port, and otherwise opens the menu. M opens and closes the map, J jumps, Y hails the targeted ship, and H opens and closes the help. A new control also goes in `GameHelp.svelte`. On phones: ◀, Reverse, Thrust, ▶, Fire, Boost (if fitted), Target, Hail, Land, Jump.
- **Targeting and landing:** `targeting.ts` has the rules. Names of traders only show while targeted or under the mouse; other players always have theirs. The target gets corner brackets around its edges, with corners the same size for every object, on the radar too, and a line at the bottom shows its distance or what to do. L lands on the target when the ship is within 40 px of its edge and under 100 px/s; from farther away it targets the closest `landable` object instead. A landed ship stops, hides from everyone and sends the object's ID as `landed`, and the port card shows its name and description. The server checks that the ID can be landed on, but not how close the ship was, so trading must check that first.
- **HUD:** under the radar are bars for the shield, hull and afterburner (if fitted), then the target as a turning wireframe with its name, kind and distance, like EV's sidebar. `Wireframes` finds the edges in the same meshes the renderers use, a few milliseconds at a time, and keeps them. There's no fuel bar until fuel does something.
- **Radar:** 150 px across, 110 on narrow screens. Ships are all the same dot until the ship has a mass scanner (dots sized by mass) or a faction scanner (colored by who they fly for).
- **Hailing:** Y or Hail in the right-click menu calls the targeted ship. Traders always answer with a line from `greetingFrom`, and named pilots have their own. Other players don't answer yet. Choices such as asking for fuel would go in `HailWindow`.
- **Shield and hull:** `Condition` is the own ship's only, and not saved or sent. Hitting a rock takes it off the shield, then the hull, which always keeps its last point because ships can't be destroyed yet. While the shield is up, a hit lights a shell that follows the outline of the ship, brightest on the side that was hit (`ShipRenderer.hitShield`). It's made from the ship's own mesh, so new ships get one by themselves. The shield recharges by itself, and docking restores both. Before players can hurt each other, this has to move to the server.
- **Weapons:** a `Weapon` has EV's numbers: reload, how long a shot lives, speed, separate shield and hull damage, spread and impact. Shots keep the ship's speed on top of their own. Guns fire straight ahead; turrets turn to the closest rock in range and aim ahead of it. Rocks wear down until they've taken `ROCK_STRENGTH` for their size, then break like any other. Shots are only on the player's own screen. They stop at other ships and light their shield, but do no damage yet.
  - **Muzzles:** every fitted weapon is drawn on its hardpoint, and shots start from the end of its barrel as it looks on screen (`ShipRenderer.muzzle`), with a flash and a kick back. Nothing should ever fire from thin air, so a hardpoint has to sit on the hull with the gun visible from above: a gun's height is the hull's top at that spot, with nothing in front of it.
- **Outfits and hardpoints:** each ship model lists places for guns and turrets, and a ship has as many as its specs allow (`hardpointsOf`). What it carries is a `ShipFit`: an outfit or null for each hardpoint, and a list of equipment. Outfits weigh tons out of `upgradeSpace` and add to the ship's mass. `readFit` checks one, and the server only takes a new one from a ship landed at an object with `outfitter: true` (anywhere in dev). New ships come with `stockFit`. To add an outfit, add its ID to `OutfitId` and an entry to `OUTFITS`. A new kind of effect goes in `OutfitEffects` and `effectsOf`.
  - The afterburner is a burst of `AFTERBURNER.seconds` that has to recharge fully. The server allows a ship with one a higher top speed.
  - The mass damper makes part of the ship's mass not count for jumping.
  - An outfit with `needs` only fits ships with that flag. Retro thrusters need `canUseRetroThrusters`, which the largest ships have, along with small nozzles at the front (`retroDrive` in `shipParts.ts`). They brake at the ship's normal acceleration until it stands still, and `retro` in the ship's updates shows the flames to everyone.
- **Traders:** the server flies them in any system that has a player in it, and forgets them when the last one leaves. One jumps in from a linked system, docks at a station (or a planet, if there are none), waits, flies out and jumps away. A new system starts a minute in, so some are already under way. They use the same `Autopilot`, `Jump` and limits as players, at 45% of their top speed, and follow ports as they orbit. Ports that move faster than 60% of a trader's speed are skipped, and a trader gives up after three minutes. They brake well before a port and settle over the middle of it at walking pace, then fade as they land. `traffic` on a system sets how many, how often, which ships and which factions. They ignore rocks, as the server has no field. Each has its own colors and details from `randomShipLook`, seeded with its ID so that everyone sees the same ship. Snapshots carry them like players but with a `name`, ten times a second, and they don't count as pilots.
  - **Fleets:** `FLEETS` are groups like EV Nova's `flët`: a leader with escorts of set classes, such as a cruiser with two or three corvettes. `traffic.fleets` is the chance that an arrival is one. Escorts fly in formation behind the leader, dock when it docks and jump when it jumps, and the leader holds back so the slowest can keep up. Leaders with `patrols` fly a loop through the system instead of docking.
  - **Named pilots:** `SPECIAL_PILOTS` are EV Nova's `përs`: a name and a ship that always looks the same. `traffic.pilots` is the chance that an arrival is one, and each can only be in a system once. Snapshots send a `pilot` ID, and the look comes from `specialLook`.
- **Flying by click:** `Autopilot` turns, burns, flips over and brakes within the ship's own limits, so it's no faster than flying by hand. It follows objects that move and steers around larger rocks, though it doesn't plan a whole route and can still clip one. Any flight key takes over, and landing or jumping ends it. Clicks don't fly anywhere while the Edit objects panel is open, where they pick and drag.
- **Right-click menu:** `openSpaceMenu` lists what can be done with whatever is under the pointer: target, fly there, land or dock (which flies there first), or break a rock. In dev it also opens the Edit objects, Edit lighting and Tune ship panels. New actions on things in space go here.
- **Map:** shows every system, with links as lines and each system's nebula color as a glow. Systems the player has been to are filled in and list their objects; the rest are hollow and say "Not explored yet". That's kept in the browser (`localStorage`). Clicking systems one after another adds each to the course, like EV. One that isn't linked to the last is reached by the shortest path (`pathBetween`), and clicking the last one takes it off. The next stop loads as soon as a jump is done. Dotted lines are gateways, which a course never uses. The map scrolls where it doesn't fit. The Jump button closes the map and jumps, or leaves the course set if the ship is too close to the middle. While a course is set, the radar shows its direction and the circle to get out of for this ship, and the bottom line shows the distance left.
- **Jumping:** J, again, calls it off until the ship launches. The distance grows with the cube root of mass (`jumpDistanceOf`): about 640 px for a scout, 1000 for a courier, 2500 for a cruiser. The stars start to stretch while the ship charges (`Jump.rush`), and smoothly turn from dots into streaks. The distance is only checked when J is pressed, since a ship can drift back inside while it brakes. The phases are in `Jump`: it turns against its momentum, brakes to a stop with its own engines, turns toward the next system, charges, rushes off (1.5 s), spends 2.2 s in hyperspace, and comes in on the near side of the next system heading for its middle, 1250 px out or 250 px past its own jump distance. The next system's `SystemScene` starts generating once the ship has stopped and turned, so any stutter happens while nothing is moving. The charge is that loading progress (`SystemScene.progress`), shown as a ring around the ship and a percentage, and the ship leaves when it's full. It takes at least 1.4 s, and gives up waiting after 30 s. The system just left is kept, so jumping straight back generates nothing. Only those two are ever kept: each uses up to four WebGL canvases and browsers allow about 16 on a page. Anything a scene generates should do a few milliseconds of work between calls to its `pause`: `afterPaint` while the page loads, which waits for idle time, and `nextFrame` while charging, which is many times faster. The effect takes its colors from the two systems' nebulae. People who prefer reduced motion get a plain fade.
- **Systems on the server:** each update carries the system's ID, or `null` in hyperspace, where nobody sees the ship. `jumping` lets a ship go past its top speed and the system edge, and the server only accepts it from about the ship's jump distance out. A change of system needs a jumping ship and a link between the two. The first update after connecting can name any system. A page reload picks up from the saved pilot.
- **Adding a system:** write `systems/<id>.ts` and `systems/<id>.json` like Ashfall's, add it to `SYSTEMS`, and list the link in both systems' `links`. Object IDs must be unique across all systems. The save endpoint and `quietGameTuning` find the files by the system's ID.
  - **From a seed:** add a recipe to `RANDOM_SYSTEMS` with how many planets, stations and asteroids, and an empty `systems/<id>.json`. `generateSystem` makes the star, planets (hot ones close in), moons, stations and sky, always the same for the same seed. `middle` and `extras` are placed by hand. Editing an object in the game saves it in the JSON, which then wins over the seed. Changing the seed or the generator moves everything that wasn't saved.
  - **Sol** is written by hand, with sizes and distances in the right order but not to scale.
- **Gateways:** any object with a `gateway` (`{ system, object }`) can be flown into, with L or Enter in the right-click menu. The ship comes out of the object at the other end, which has to point back. The natural ones are wormholes. The `gate` station is a powered ring with a wormhole in the middle. They use a `Jump` too (`Jump.through`), without the charging and the distance, and the other side starts loading when a targeted gateway is near. The server lets a ship near a gateway jump. Reaching a system that isn't next on the course clears the course.
- **Phenomena:** objects of the kind `phenomenon`: `neutron-star`, `black-hole`, `wormhole`, `remnant` and `comet`. `PHENOMENA` has the sliders, colors and starting look of each, and each has a fragment shader with a uniform for every setting (`disk` is `uDisk`). To add one, add it to `PhenomenonId` and to both.
  - Those that bend light read `Stage.copy()`, a copy of what's been drawn so far, so they only bend what's behind them. The black hole follows the light back around the hole in up to 110 steps, only where its disk can be.
  - `isSun` decides what lights a system: stars, neutron stars and black holes.
- **Port screen:** landing opens `PortScreen`: a picture of the port, its description and a tile for each service. Trade and Missions are there but closed. A new place to visit is a `PortView`, a service in the list and a component.
- **Shipyard:** any object with `shipyard: true` gets a Shipyard tile (`Shipyard.svelte`), with bars that compare each ship to the one you have. It lists everything in `SHIPS` and swapping is free for now. The server only accepts a different ship class from a player who is landed at a shipyard, otherwise they keep the one they had. Outside dev, their first update after connecting has to name the ship on their account.
- **Network:** clients send 15 updates a second while moving and one a second while idle. The server relays at 20 a second, stamping each update with the time it arrived. Clients draw other ships 150 ms behind, blending with velocity (Hermite).
- **Look:** 3D shuttles, a nebula and stars on black, a planet in the centre with a station beside it, and a radar.
- **Asteroids:** `asteroidCounts` has the usual amounts (none, few, some, many, dense), `belt` keeps them between two distances, and Edit system has sliders for each size that save to the system's file. about 715 across the home system in three size classes (6 to 115 px radius), none near the planet or station. Each class generates a few shapes: a sphere with noise lumps, sheared faces, craters and a squash. Every asteroid then gets its own size, spin and color. Change the system's `asteroids.seed` for a new field.
- **Space backdrop:** the nebula is generated once in WebGL from the system's `sky` settings (seed, brightness, zoom, softness, three colors, star density) and kept as an image, with tiny distant stars baked in where the gas is brightest. Four layers of stars move in front of it at their own speeds; most are faint, and the far ones gather in clusters. `StarField` draws each layer as one WebGL batch, on the same canvas that made the nebula, so a wide view costs about the same as a small one. Never draw them one by one in 2D: on a 3072 px wide view that took 8 ms a frame instead of 0.3. Stars twinkle in the vertex shader, each on its own timing; the distant ones baked into the nebula don't. `Fog` (`fog.ts`) then lays a faint, slowly changing glow over them in the nebula's colors, on the same canvas, from a small noise texture made once. The system's `sky.fog` sets how thick it is, and a sky without a nebula has none. At 3840 px wide the stars and fog together take about 0.1 ms of GPU time on an RTX 3080 Ti. With reduced motion both hold still. Without WebGL 2 only the distant stars show. Keep it dim enough that ships and asteroids stand out.
- **Planets:** a `PlanetLook` is a surface, an atmosphere and rings, each with its own settings and draw pass. The last two can be `null`. The surface's `type` picks how it's generated and which settings it has: `terran` (land and sea, also the water world), `gas` (bands, turbulence, storms), `cratered`, `dunes`, `lava`, `ice` and `star`. All have a seed, a scale and their own named colors, usually `primary` and `secondary` first. `PLANET_LOOKS` has ready-made looks to start from, and each planet's own look is in its system's JSON file with its other data. The atmosphere (`PlanetAtmosphere`) has haze, an edge glow and optional clouds. Surfaces and clouds are generated from seeds into cube maps at load, one planet at a time in the system's order, then only turned. Gas bands also slide past each other, and stars boil and make their own light. Rings and planet shade each other. Rings follow the planet's equator until their `tilt` or `angle` is changed. Planets over 130 px in radius get maps twice as wide, and stars over 400 px twice that again. Clouds drift over the ground, their detail at a slightly different speed from their shapes so they slowly change, and they shade the ground. Drawing one takes 1 to 2 ms.
- **Adding a planet type:** add its settings to `PlanetSurface`, a height and a color bake to `planetBakes.ts`, a case in `planetRecipe` and controls in `lookTuning.ts`. The type check asks for the last two.
  - **Cities:** `cities` in a look (or `null`) covers part of the land with towns: gray blocks by day and lights on the dark side. `cover` goes from a few towns to nearly everywhere. They're baked once into a map of their own.
  - The atmosphere can also have a `shell`: a see-through layer with its own color above the clouds. Looks saved before it existed have none (`placePlanet` fills in `null`), so their files don't need changing.
- **Hitting rocks:** ships bounce off rocks, and both are pushed by how their weights compare (`collide`). A ship's weight is `mass` in its specs, read with `massOf`, which includes its outfits and is also what its jump distance comes from. A rock's comes from its size (`ROCK_HITS.density`).
  - A rock breaks when the speed they meet at, times the square root of the ship's share of the two weights, passes `ROCK_HITS.breakSpeed`. A shuttle only breaks small rocks, a fighter at speed breaks medium ones, and a light freighter can break the smaller of the large ones.
- **Breaking rocks:** "Break it up" in the right-click menu also breaks a rock. Pieces keep the rock's color and grain, fly apart, slow down and can be broken again; the smallest crumble away. It's only on the player's own screen so far: nothing is sent to the server, and the field is whole again once its scene is remade.
- **Stars:** besides its surface, a `StarSurface` has its light and its flares, all on the Look tab.
  - `starLightAt` adds up the light from every star that reaches a ship, strongest at the surface and gone at `lightReach`. It comes from the star's direction, on top of the usual sunlight. Only ships get it, not stations, asteroids or other planets.
  - Flares (`plumesAt`) follow from the clock and the star's seed, so every player sees the same ones. Each plume is a small quad of its own, at most 16 flares at once. Reduced motion turns them off.
- **Game UI theme:** everything that opens over the game uses the classes in `gameUi.css` inside `.game-ui`: `game-frame` (dark panel with bright corners like the target brackets), `game-title`, `game-kicker` (the small line over a title), `game-streak` and `game-text` (the display font). The site's buttons and tabs are restyled in there, so keep using `btn-primary` and the rest. Names and hints drawn on the canvas use the same font.
  - Menus for players (landing, shipyard, options, help) are a centered `GameWindow`. The map has the same frame but is larger. Tools that tune the game are a left sidebar, `TunePanel`, so the view stays visible.
- **Saved pilots:** a member's system, where they're landed and their ship are in `game_saves` (`PilotSave`, checked by `readPilotSave`), one row per member and game. The page loads it, and the game starts there.
  - The game server writes it, from what it already accepts about each ship, so a browser can't send a made-up save. It does so when one of those changes, at most once a second, and as a player leaves. Guests aren't saved, and nothing is written if reading failed.
  - The exact place in space isn't saved: a pilot who wasn't landed starts next to the system's first object. A system or ship that no longer exists goes back to the start, such as the Testbed in production.
  - `ship.stats` holds only the stats that differ from the ship's class, so tuning a class still reaches everyone. Nothing changes them yet. Read a pilot's stats with `statsOf`, not from `SHIPS`, so that upgrades work once they exist. Swapping ships clears them.
- **Title planet:** `menuPlanet.ts` picks a ready-made look and randomizes it each time the title screen opens, always at the same size. Double-clicking it fades it out slowly while the next one is made, then fades that in. Rings, flames and flares are kept short enough to stay clear of the menu.
- **Main menu:** the page opens on a title screen. Start game loads the game, with the loading bar under the title, then goes straight in. With the `autoLoad` option on, loading starts when the page opens and Start game only hides the menu. Without an account (guest accounts don't count) it says Log in to start and goes to `/login`, which comes back here. Return to main menu throws the whole game away by remounting `GameCanvas` (the `{#key}` in `+page.svelte`), and never auto-loads. Esc or the Menu button brings it back, lying over the game, which keeps running since other players are in it. Esc closes whatever is in front first: a panel, the map, then the menu.
  - Anything that used to be a button under the game goes in `menuItems` in `GameCanvas.svelte`; only Menu and the phone's flight buttons stay at the bottom. The title screen leaves out what needs the game: the map and the dev tools. Help and Options open in front of it there. In the game, picking a panel closes the menu, so changes can be seen.
  - Items sit along a planet's orbit, and a small ship follows the ring to the one that's picked. Up and Down work wherever the focus is, other than in a field or dialog. Places on the ring come from CSS `sqrt()` and `asin()`. Reduced motion stops the moon and the ship's glide.
  - The title screen's planet is `PLANET_LOOKS.earthlike` from the game's own `PlanetRenderer`, with its own `Stage` that's released once the game starts. It's made alongside the first system and fades in when it's done.
  - The layout follows the size of the game view, not the window, with container queries. From 70rem wide it's centered, at the same size however large the view is (the maintainer's preference); below that the planet sits partly off the left edge, mirrored so its lit side shows, and on a phone the title goes on top.
  - Everything behind the menu is `inert`, so it can't take clicks or the focus. `focusGame` waits a tick for that to lift.
- **Options:** Options in the menu or O opens graphics settings for every player, applied as they change. Low, Medium and High set the ones that affect speed or looks (`GraphicsQuality`); the frame rate limit, performance numbers and reduced motion are left alone. The ones that help the most are the resolution, Smooth edges and Ship detail. Defaults are High, which is how the game is meant to look.
  - Signed-in players' options are in `game_options`, one row per member and game, so another game can use the same table. Changes are sent 0.6 s after the last one. The browser keeps a copy for guests, and for changes that hadn't reached the account when the page closed: those are marked with the account's ID and win over the account's on the next load.
  - Renderers read `graphics` (`graphics.ts`) each frame, so nothing has to be made again. Use `isCalm()` there for reduced motion, never `matchMedia`: the option follows the device until the player changes it.
  - A new option goes in `GameOptions`, and the type check then fails until it has a default and a check in `options.ts`. `readOptions` fills in whatever a save is missing, so old saves keep working. Add it to the panel too.
  - Resolution scales the whole view, so a low one also softens the names and the radar.
  - Half resolution (`pixelated`) draws at exactly half the screen's pixels, shows them as squares and skips edge smoothing. Names, markers, the radar and the numbers are on the canvas above at full resolution, so they stay readable. The quality presets leave it alone. Use `viewScale` for the size to draw at.
- **Orbits:** any planet or station can have an `orbit` around another object in its system, or around the middle of it (`parent: null`). A parent can orbit too, so a station can circle a moon that circles a planet that circles a star. An orbit has a distance, a speed, a tilt that turns the circle into an oval, an angle that turns the oval on screen, and a starting point. Positions come only from those and the clock, like spin, so nothing is sent or saved and planets keep moving while nobody plays. A player whose computer clock is off sees objects slightly ahead or behind.
  - `moveObjects` runs at the start of every frame and writes the current place into each object's `x` and `y`, so everything else (drawing, radar, targeting) just reads those. `restingPlace` is where the object is without its orbit, which is what the file keeps. Change an orbit with `setOrbit`, not by assigning it.
  - `motionOf` gives an object's velocity and depth. Landing compares the ship's speed with the object's, a landed ship is carried along, and it takes off at the object's speed. Objects are drawn back to front, so on a tilted orbit they pass behind the parent.
  - Asteroids stay clear of everywhere an orbiting object can ever be (`sweptAreas`), not just where it is now, since the field has to come out the same for every player. A wide orbit leaves an empty lane around the system.
- **Light in a system:** `light` in `StarSystem`, edited with Edit system (dev only) and saved under `light` in the system's file. A system without one uses `DEFAULT_LIGHT`.
  - With Global light on, the same light falls on everything, with its own color, brightness and direction. With it off, light only comes from the system's stars: each thing is lit by the star that looks the largest from there, in that star's light color. A system without a star is then dark.
  - `sunlightAt` gives the light at a place, and also finds a planet between that place and the light. Planets and stations get that shadow per pixel, so its edge moves across them; ships and asteroids get it all at once. Shadows reach about seven planet radii. Stars cast none, and stations are too small to.
  - A station's lamps and windows get up to 45% brighter in the dark (`DARK_GLOW`).
- **Testbed:** a system one jump from Home with a row of eight planets, one of each look, and above it two rows of stations, one of each class but the ring, plus a wrecked one for the debris. Fleets and named pilots are more common there. It only exists in development: `SYSTEMS` and Home's `links` leave it out of production builds, so players never load it. Everything there is tuned by hand in `systems/testbed.json` with the Edit objects panel like any other. Try new looks and classes there rather than in a real system, since every object adds to its system's loading time and graphics memory.
- **Stations:** `STATIONS` is the collection: each `StationClass` has a model, description, size, tilt and spin. A system adds one with `placeStation('ring', { id, name, x, y })` and can override anything but the model, such as `radius`, `axis`, `spin` or parts of its `look`. Changing a class changes every station that uses it. To add one, add its ID to `StationClassId` and an entry to `STATIONS`. A `StationModel` has `colors`, `counts` (the parts a station can have more or fewer of, with their limits) and `parts`, a function from those counts to a list of parts, each a `lathe` (a round or many-sided profile), `block`, `truss` or `rock`. A part can be moved, turned, mirrored and repeated `around` the axis, and `spins` makes it turn while the rest stays still. Setting `windows` gives it panel seams and that share of lit windows, spaced by the model's `detail`: the bigger the station should look, the higher it goes. 1 unit is the station's radius, which is also its docking edge, though thin parts can stick out. A part's color is either fixed or one of the station's own: `hull`, `plating`, `frame`, `accent` or `lights`. Stations with the same class and counts share a mesh. The classes are ring, outpost, depot, market, shipyard, mine, habitat, fortress, observatory, spaceport and hulk.
- **Ships:** `SHIPS` has a `ShipClass` for each kind of ship: its stats, how far it leans into turns, and its model. Every ship update carries the class ID, so the server limits each ship to its own top speed and everyone sees the right model. To add a ship, add its ID to `ShipClassId`, an entry to each `ship*.json` file (`{}` is enough in `shipLooks.json`) and a design to `SHIPS` from the file it fits in, with hardpoints for at least as many guns and turrets as its specs have. It then shows up in every shipyard. Once ships are bought, the server must remember which ones a player owns. A `ShipModel` is a list of parts plus engine positions, so a new ship is only data. A part is a block (box, wedge or cylinder along y, which can be beveled or hollow), a plate (any outline from above, such as a wing) or a slab (any outline from the side, such as a fin). Outlines can't have dents: split those in two. Use the helpers in `shipParts.ts` for engines, wings, fins, cockpits, bridges and clutter, so ships look like they come from the same kind of shipyards. Its `details` are the sliders for its shape, such as wingspan or rows of containers, and `build` makes the parts from them. Parts name a color from `ShipColors` rather than having their own. The accent color is blue on your own ship, orange on other players' and green on traders.
  - **Detail levels:** each design has three meshes (`DETAIL_LEVELS`), which leave out small parts and round things less. Which one is drawn follows from how many pixels long the ship is on screen (`DETAIL_PIXELS`) and the Ship detail option.
  - **Bridges:** the largest ships have rows of windows one deck high (`deckWindows`), so their size shows. See-through cockpits are for smaller ships.
  - **Engines:** `drive(type, spots)` makes the nozzles, with any mix of sizes. The five types (bells, drums, slots, spikes and clusters) are a detail of every model, so traders vary in them too. A detail with `names` is a choice, shown as a list instead of a slider.
  - **Faction markings:** parts with the color `faction` (wing tips, stripes) take the color of whoever the ship flies for, and the accent color when it flies for nobody. The four factions are stand-ins named after their colors. The server gives each trader one and sends it as `faction`. Players have none yet. Tune ship can try them on under Visual, which isn't saved.
  - **Style:** human-built and practical, like something from a shipyard. No alien or spiky designs.
  - **Materials:** `finish` in a look is what the hull is made of: plated, armored, bodywork (smooth paint) or brushed metal, and `texture` is how strongly it shows. They're drawn in the fragment shader (`SURFACE_GLSL`, shared with stations), with no textures to load. Parts can also have a surface of their own whatever the finish: `container` gives corrugated walls, a frame and doors, and trim and machinery are bare metal. Panel lines are a separate setting, and look like graph paper when strong.
  - **Dreadnought:** a test of a very large ship, 1000 px long with 8 guns and 24 turrets. It's meant to get a hangar and launch fighters that protect it, so it has `canHaveHangarBay` set and a launch deck between its prongs. Single traders never fly one, but it can lead a fleet.
  - Ships are drawn in a square that just fits them (`reachOf`), at most 2048 px across.

  Ships roll into turns, worked out from how fast the heading changes. Engines always glow a little, and flare with flames that also light the hull when thrusting. The model's heading is corrected for the camera lean so the nose points exactly where the ship flies.

- **Drawing order:** nebula, stars, asteroids, objects from back to front (remnants, other phenomena, planets, stations), effects, shots, ships. All of it is drawn on the one WebGL canvas of the `Stage`. Names, brackets, the radar and the bars are on a 2D canvas above it.
- **Stage:** copying between canvases was by far the slowest part of a frame, so nothing but the stage may have a WebGL canvas. What can be drawn flat goes straight on it after `startFull`. Models need depth and smooth edges, so they're drawn as a small picture first (`startPicture`, then `paint`), and only the part in view (`cropToView`). Every drawer calls one of those two first, as they undo what the last one set. `print` draws on a 2D canvas instead, for the pictures in menus, and is slow. At 1920 × 1000 in headless Firefox on the dev machine, a frame with nothing but the system in view went from 74 ms to 5.
- **Effects:** `Effects` draws every glow, spark and trail straight on the stage, and nothing at all when there's nothing to show. It has two building blocks, each drawn as one batch:
  - **Particles** (`effects.burst(style, {...})`): thrown out once, then the graphics card works out their movement, so they cost no script while they fly. There can be 16,384 at once; past that, new ones replace the oldest. A steady stream is a small burst each frame with `over` set to the frame's length.
  - **Trails** (`new Trail(style)`, `trail.push(...)` and `effects.trail(...)` every frame): a ribbon through where something came out, which bends when its source turns. Places are relative to whatever it's drawn around: a ship for exhaust, or (0, 0) for something that stays behind in the system, such as a missile's trail.
- **Adding an effect:** put its `ParticleStyle` or `TrailStyle` in `effects.ts` and call it from whatever causes it. An `opacity` of 0 is pure light; smoke needs close to 1. Effects are drawn under the ships for now, so explosions will need a second layer on top. Muzzle flashes are drawn by `Shots` over the ships. Beams would be a third building block beside trails and particles.
- **Exhaust:** the first effect. `ShipRenderer.exhaust` adds a trail and a few sparks for each engine, and the light around the nozzles is still drawn with the ship. Each ship's `ShipExhaust` in `shipExhaust.json` sets its colors, trail and sparks. It drifts back from the ship rather than from where the ship was, so it looks the same at any speed and through jumps.
- **What effects and ships cost** (measured December 2026 on the dev machine): 200 thrusting ships and 12,000 extra particles take about 1.7 ms a frame for the effects. Hulls cost more, as each is drawn alone and copied over: 10 take about 2.5 ms with the GPU's share, 50 about 10 ms and 200 about 42 ms. The more detailed ships (1,000 to 6,000 triangles, 10,000 for the dreadnought) cost about the same, as the picture around each got smaller: 10 shuttles 2.2 ms, one of each of the other 17 classes 4.6 ms, and the dreadnought with all its weapons 0.6 ms. A new look takes 2 to 8 ms to build. Drawing all the ships on one canvas is the next step when there are that many.
- **Change log:** the title screen lists `CHANGELOG`, newest first. Each commit that finishes a phase adds an entry with the version, date and a few plain lines about what players will notice, and nothing about dev tools.
- **Version:** `VERSION` in `version.ts` is shown at the bottom of the game and the menu, such as "v0.004.11 prototype". It's mostly for show. Each commit that finishes a phase raises the last number, as part of that commit. The maintainer decides when the other numbers or the word at the end change.
- **Page layout:** the game fills the window under the site header, with no footer and no text around it. `fillPage` from the page's `+page.server.ts` makes the site layout do that. The canvas covers the whole area, and the panels, the port card, the map and the buttons lie on top of it. The help panel has the page's name and controls, and opens by itself on a player's first visit.
- **View sizes:** View on the title screen has Small, Screen (fills the page) and Full (full screen). The menu in the game only has Exit full screen, so nobody gets stuck.
- **Small view:** puts the game in a page like the site's others, 65% of the window high, with the page header, the footer, and the Menu button under it. The choice is kept in a cookie rather than `localStorage`, so the server sends the right layout from the start. Switching keeps the game running, so `GameCanvas` must stay in the same place in `+page.svelte` in both views.
- **Loading during a jump:** the next system starts loading as soon as a course is set, while the player flies. Pressing J before it's ready shows "Plotting the jump" with a percentage, and the jump begins by itself once it is, so nothing loads during the animation.
  - It uses the `gentle` pause: everything waits in one line, and one step goes ahead at a time once the frames have recovered from the last. Up to three planet shaders compile at once. At the end everything is drawn once on a spare canvas (`SystemScene.rehearse`), as graphics cards put off some work until then.
  - Measured on the Testbed at 3072 × 1729 and 144 Hz, loading takes about 4 seconds, or 6.5 with no shaders cached, with no frame over 28 ms. During the jump itself no frame went over 17 ms.
  - New loading work should check `pause.gentle` and split anything over a few milliseconds.
- **First load:** loading begins with Start game, or when the page opens with `autoLoad` on. The title screen covers the view, and Start game stays off, until the starting system and the ships are ready, using `SystemScene.progress`, and the ship can't fly until then. It waits for the page transition and then loads with the shortest pauses (`nextFrame`), since nothing is moving behind it.
- **Full screen:** picked with View on the title screen. Returning to the main menu leaves it. Esc would normally leave full screen, so browsers that allow it (Chrome, Edge) hand Esc to the game, and holding it leaves. Elsewhere the first Esc leaves full screen and the next opens the menu. Where a page can't go full screen (iPhones), the view fills the browser window as a popover instead, and the menu's Exit full screen closes it. A bigger view shows more of the system, which will matter once there's combat.
- **Tuning ships:** the Tune ship button (dev only) opens sliders for the ship you're flying, and its ship picker changes ships anywhere (the server allows that in dev only; elsewhere it takes a shipyard). It has five tabs. Ship has the speed, turning and size. Visual has the `ShipLook`: colors, the model's details, lights, shine, panel lines, wear and damage, with a Randomize button that leaves the lights, wear and damage alone. Stats has the `ShipSpecs` and Flags the `ShipFlags`; nothing in the game uses either yet, and the numbers are placeholders. Engines has the exhaust, where the engines look like they're burning so changes can be seen without flying (a checkbox turns that off). Changes apply to your ship at once. Reset only changes the open tab, while Save writes all of them to the `ship*.json` files. `shipLooks.json` only keeps what differs from how the model starts out. The files are the game's own data for every player, not a personal setting, and reaches the live site when it's committed and deployed. The maintainer tunes ships there by hand, so never overwrite those values when adding ships or testing; Reset goes back to the last save. Until a change is saved, the server still holds your speed to the old limit for other players, and their pages show the old size and lean until they reload. The endpoint only answers local dev requests. Keep the panel complete: every new ship number goes in `ShipStats`, and the type check then fails until it has a slider in `shipTuning.ts` and a value for every ship in the file. The same goes for `ShipExhaust`, `ShipLook`, `ShipSpecs` and `ShipFlags`. Replace a ship's `exhaust` or `look` rather than changing it in place, as that's how `ShipRenderer` notices. When something in the game starts using a spec or flag, update the note at the top of those tabs. `quietGameTuning` in `vite.config.ts` stops a save from reloading the game.
- **Station looks:** a `StationLook` is whether the lights are on, the share of lit windows, damage, colors and part counts. Damage is done in the fragment shader from noise on the model's own coordinates: it burns the surface, puts out windows and lamps, and cuts holes with glowing edges that show the dark far side. Rock only burns. The seed moves where it falls. It's only a look so far: a wrecked station can still be docked at. Pieces of hull drift around a damaged station (`DEBRIS`), more of them the worse it is. Changing a count builds a new mesh while the old one stays on screen; everything else is a uniform and shows at once.
- **Editing the system:** the Edit objects button (dev only) edits the object you have targeted, so clicking one on the map, Tab or the panel's picker all choose it. While the panel is open, objects can also be dragged on the map; where two overlap, the targeted one moves. It covers everything in `ObjectProps`: name, description, flags, place, size, spin and axis. Changes show at once; Save writes them to the system's own file (`systems/home.json`), the game's own data like `shipStats.json`, and those values are tuned by hand too, so don't overwrite them. A station's file entry leaves out whatever matches its class. A new shared property goes in `SystemObjectBase`, and the type check then fails until it has a control in `objectTuning.ts`. The Orbit tab picks what the object orbits and sets the path, which is drawn as a dashed line. Picking a parent starts from where the object is now, changing the speed doesn't move it, and dragging an orbiting object changes its distance and place along the path. The save endpoint refuses objects that would orbit each other. Planets also have a Look tab with the type, colors and settings of the surface, atmosphere, clouds and rings. Picking another type starts from that type's ready-made look. A station's Look tab has its `StationLook`, with the counts its class has and only the colors it uses, and its file entry keeps only what differs from the class. Reset and Randomize only change the open tab, while Save writes both. Randomizing a look (`randomize.ts`) keeps its type and its switches, strays from the type's ready-made settings and turns all its colors about the same way around the color wheel. Randomizing a station's look changes its colors and counts, not its lights or damage. Randomizing an object changes its size, spin and axis. The renderer notices when a planet's `surface` object is replaced and makes its maps again while the old ones stay on screen, so replace it rather than changing it in place. The sky and the asteroids are still edited in the system's `.ts` file. The panel always edits the system you're in. Its picker and arrows also center the view on the object until you fly, jump or close the panel; dragging holds the view still. Asteroids only move out of an object's way on the next reload, and changing spin makes the object jump, since its angle comes from the clock.
- **Debug plate:** left of the radar, or under the bars on a phone (`frameStats.ts`), with the numbers updated twice a second. From the top:
  - FPS, the average FPS of the slowest 1% of the last 1,440 frames, and the longest gap between frames.
  - A graph of the last 10 seconds (`frameGraph.ts`), with lines at 30 and 60 FPS. Late frames are orange when the game's script took most of the time, and red when something else did: the GPU, the browser or the rest of the computer.
  - GPU and script time per frame, then the three renderers that use the most GPU time. Browsers without the timer extension, such as Firefox, show only script time.
  - Draw calls and triangles.
  - Graphics memory, an estimate from the sizes of the WebGL canvases, textures and buffers (browsers don't report the real figure), and how many WebGL canvases are open, which should be 1 in the game.
  - Memory used by scripts (Chrome only), and the size of the view in real pixels with what's in it.
- **Measuring a new renderer:** call `startGpu(gl, label)` and `finishGpu(gl)` (`gpuMeter.ts`) around its drawing.

## Ideas and next steps

Rough and unordered; move items up into Status when they're done.

- Map zoom and dragging, and fuel (100 per jump in EV Nova).
- **Nebulae on the map**, large ones that cover several systems. A system's position decides its sky: inside a nebula it takes that nebula's colors, stronger toward the middle, fading to plain black space outside, and blending where two overlap. The map would produce the `SystemSky` that `SpaceBackdrop` already takes, so neighbouring systems look related, and a system could still override parts of it. EV Nova's `nëbu` nebulae were only map pictures, with matching systems set by hand.
- Asteroid collisions that every player sees, or mining. The server would need the field too, so `scatterAsteroids` would move somewhere shared. EV Nova's `röid` is a good guide: strength, mass, what cargo it yields and how much, and which smaller types it breaks into.
- More per-system settings from EV Nova's `sÿst`: background color, murk (haze over everything), sensor interference (static on the radar), owning government, traffic.
- **Ship ladder**, modelled on how EV steps up: small all-rounders first, then a split between traders that get bigger and slower and fighters that get quicker and tougher, meeting again in big expensive ships. Each needs a reason to exist, so the traders wait for cargo and the fighters for combat. Use our own names and designs.

  | Tier | Ships | What sets them apart |
  | --- | --- | --- |
  | 1 | Shuttle (done) | Where everyone starts; does a bit of everything badly |
  | 2 | Scout (done) | Quick and nimble, hardly any cargo |
  | 2 | Courier (done) | Some cargo, still fairly quick |
  | 3 | Light freighter (done) | Lots of cargo, slow to turn |
  | 3 | Fighter (done) | The most agile, guns, no cargo |
  | 3 | Gunboat (done) | Four guns and a bit of armor |
  | 3 | Heavy fighter (done) | Tougher and slower than the fighter, built around two cannons |
  | 3 | Miner (done) | For mining, once there is any |
  | 4 | Kestrel (done) | A narrow strike ship, nearly as fast as a fighter. Modelled on the one in EV |
  | 4 | Blockade runner (done) | Cargo, speed and guns in one, for the less legal jobs |
  | 4 | Liner (done) | Passengers |
  | 4 | Tanker (done) | Bulk cargo, a little quicker than the heavy freighter |
  | 4 | Clipper (done) | Fast cargo over long distances |
  | 4 | Corvette (done) | Guns, shields and some cargo |
  | 4 | Heavy freighter (done) | Lots of containers, very slow |
  | 4 | Pathfinder (done) | A long-range explorer with a ring around its engines |
  | 5 | Bulk hauler (done) | The most cargo of all, in rings around its spine |
  | 5 | Destroyer (done) | Four long guns and turrets, quicker than the cruiser |
  | 5 | Cruiser (done) | Turrets, costs a fortune; its hangar does nothing yet |
  | 5 | Battlecruiser (done) | Long, narrow and quick for a capital ship |
  | 6 | Dreadnought (test) | 32 hardpoints, barely turns |

- More ship classes. EV Nova's `shïp` resource also has a tech level that decides where a ship is sold. Cargo, fuel and price in `ShipSpecs` are waiting for something to use them.
- Trade and missions in port, each a flag on the object like `shipyard`.
- Shots that everyone sees and that damage ships. The server already flies the traders, so they're the natural first target.
- Traders that fight or flee, like the AI types of EV's `düde`.
- Missiles, and weapons that need ammunition or energy.
- Ship prices, and choosing which ships each shipyard sells.
- Commodities and prices per planet (the Bible's `spöb`), and more systems.
- Saving more per account: credits, cargo, fuel and damage, in `PilotSave`.
- Name tags with account avatars; a chat line.
- More to say when hailing: asking for fuel, being hostile, talking to other players.
- Lobby games on the hub: Gartic Phone style drawing, a shared Wordle, a Cards Against Humanity style game.

## Gotchas

- **Shaders that repeat noise compile very slowly on Windows.** The planet's ground shader froze the page for 8 to 10 seconds when it worked out the height four times in one pass. Bake a value once and read it back instead, and use `compileInBackground` for anything heavy. The browser caches compiled shaders, so only the first load shows the problem.

- **localhost and IPv6:** browsers may try `::1` first for `localhost`. The dev server uses `host: true` so both IPv4 and IPv6 work; with `0.0.0.0`, page loads worked but every WebSocket failed.
- **Stuck on Connecting…:** the game still flies without its socket, but there are no traders, no other players and no saves. NoScript blocks WebSockets on sites it doesn't trust, even while the page itself works, and Vite's own socket fails in the console too. Trusting the site in NoScript fixes it.
- **One dev server at a time:** two Vite dev servers in this folder share `node_modules/.vite` and break each other ("504 Outdated Optimize Dep", 500s, the header popping). Test against the running one. If it breaks, restart with `npx vite dev --force`.
- **Local builds are dev builds:** the local `.env` has `NODE_ENV=development`, so `npm run build` here compiles `dev` as `true`. The hub doesn't rely on `dev`; the Vite plugin leaves a marker instead.
- **Vite restarts keep the HTTP server:** the plugin swaps out its previous `upgrade` listener, or each socket would be handled twice.
- **Node's built-in WebSocket client** fires `error` but never `close` when a handshake is refused. Browsers do get the close.
- **The Claude browser pane** doesn't run animation frames while its window is covered, so the game stands still. Replacing `requestAnimationFrame` and `requestIdleCallback` with timers before the game loads gets it going. Check smoothness numerically or in a real browser.

## References

- Matt Burch's resource Bibles (EV Nova and EV Override) in `data/ev-bible/`, with sources in `SOURCES.md`. All of `data/` is gitignored, so they stay local.
- EV data extraction tools: https://andrews05.github.io/evstuff/#utilities
- The Cythera Guides archive of Ambrosia add-ons: http://www.cytheraguides.com/archives/ambrosia_addons/
