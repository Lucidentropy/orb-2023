# Orbital Velocity tests

From the Clan Orb repository root, with the project's development dependencies installed and Node 20 or newer active, run

```sh
npm test
```

That is short for `node --test tests/orbital-velocity.test.mjs`. The command runs only the Orbital Velocity suites. A clean run ends with zero failures and exit code 0. A failure names the behavior and reports the assertion or load error. For a focused rerun, use a single file such as `node --test tests/orbital-velocity/combat.mjs`.

If PowerShell finds an old Node version, check `node -v`. With the local Node 22 installation used during development you can also run

```powershell
& "$HOME/.nvm/versions/node/v22.17.0/bin/node.exe" --test tests/orbital-velocity.test.mjs
```

## When to run

Run the suite before and after a refactor and before shipping gameplay, data or editor changes. It runs independently of `npm run build` and `npm run check`. For a build that stops if the tests fail, use the following command in Bash, Command Prompt or PowerShell 7+ with a compatible Node version active.

```sh
node --test tests/orbital-velocity.test.mjs && npm run build
```

For consistent automatic enforcement, put the test command in CI before the build. This directory adds no build hooks or CI jobs. An assistant can run the suite during a coding task. A future session may need the command pointed out to it.

## Scenarios to play through

The Sandbox's Tests tab (`/orbital-velocity/test`) sets up a scene for each mechanic in one click. The list is `SANDBOX_SCENARIOS` in `src/lib/data/orbitalVelocity/sandboxScenarios.ts`. `sandbox.mjs` checks that every scenario still sets up, but not that the mechanic plays right. Add one for each new or reworked mechanic. Playing through the whole list is a regression test to do when asked.

## What the suites protect

| File              | Coverage                                                                                                          |
| ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| `flight.mjs`      | Flight, docking against moving targets, hidden ports, target selection, autopilot convergence, jumps and gateways |
| `gravity.mjs`     | What pulls on ships in a system with gravity, how it fades, and that any ship can get away from it                |
| `stars.mjs`       | Novas and dimming stars, which go by the clock                                                                    |
| `ships.mjs`       | Pilot saves, options, ship tuning, hardpoints, outfit limits, damage, fuel, repair and afterburner                |
| `systems.mjs`     | Map references, pathfinding, generated systems, orbits, object editing, asteroid placement and mesh integrity     |
| `combat.mjs`      | Collisions, breakup, weapon tuning, turret state, reloads, hit ordering, beams, bombs and homing                  |
| `fights.mjs`      | Ships that burn out, captured mission ships, who's shot at while the player is hidden, and fighters docking       |
| `fleetCommand.mjs` | The Breakwater's command grid: arcs, plotted salvos, broadsides, what others see of them, drone and escort orders, readouts, captains nobody plays, circles where hostile shells land, and old saves with fixed guns |
| `passives.mjs`    | Shakedown, Battle Hardened, Flagship, Fresh Wings, lost fighters, and refunds for old fishing rigs                |
| `behavior.mjs`    | Behavior classes: that every ship has one, what each does on its way through a system, and reading them from others |
| `helpers.mjs`     | Ships that help: who does and when, patrols for lost pilots, captains who protect them, and going back afterward  |
| `multiplayer.mjs` | Remote interpolation, NPC traffic, room updates, travel, refitting and save behavior                              |
| `server.mjs`      | Malformed connections, editors closed on the live site, market prices while the database is down, whether a pilot can be saved, and equipment on ships whose class has changed |
| `saves.mjs`       | A pilot opened on two servers, saving again after the database fails, new pilots, reconnecting, guests and trials, and earlier copies |
| `connection.mjs`  | The latency next to FPS: steady, uneven, late and slow connections, slow pages, counting traffic, and ships fading without a connection |
| `licenses.mjs`    | What licenses open, earning them from missions and the wormholes that take a pass                                 |
| `money.mjs`       | Prices paid for ships, equipment, licenses, rounds and escorts, trading, mission pay, fines, bribes and plunder   |
| `tribute.mjs`     | Which stations can be made to pay, the rating it takes, their defenders, pay and discount, and the server’s checks |
| `encounters.mjs`  | Stars and scoops, spare equipment, plundered equipment, effects of hits and languages                             |
| `bar.mjs`         | Dice odds under any house rules, dice that land on the thrown faces, five different things to overhear, how long heard talk lasts, and notes |
| `puck.mjs`        | Cyberpuck 2070: paddles, rails, scoring, serves, opponents, difficulty, saved wins, and games between two players  |
| `music.mjs`       | Radio credits, stations, what's on live, Manual, shuffle, repeat, bars, volume and unavailable tracks             |
| `arcadian.mjs`    | Arcadian Stars: battle rules, what each kind of card does, decks, opponents, where cards come from, and saves     |
| `duels.mjs`       | Arcadian Stars between two players: both sides alike, positions, hidden hands, challenges, decks, different ports, watching, the turn clock, and leaving |
| `helmets.mjs`     | Random, saved and named pilots' helmets, who sees them, and models that are whole and fit the picture              |
| `crew.mjs`        | Crew: finding people, seats, how bonuses grow and what they do, profit on goods, and saves                         |
| `codex.mjs`       | The Codex: a page for everything, its + and − lines, what players may not see, and changes made in it             |
| `comments.mjs`    | Comments in the Codex: who can read, write and remove them, spoilers, limits, and pages that only admins see      |
| `mail.mjs`        | Mail: when letters are sent, where post offices are, reading at one, letters from missions, and saves              |
| `deeds.mjs`       | Achievements and milestones: what counts, what starts a run over, old saves, and the helmets and titles they give  |
| `flags.mjs`       | Pilots’ countries, who sees a raised flag and when, how it swings up, and its place on every ship                  |
| `page.mjs`        | Page loading, signed-in and anonymous title screens, port services, shipyard and outfitter controls               |
| `sandbox.mjs`     | Sandbox commands that set the law, owner, events, pilot and ship, saved setups, a game's answer to `play`, and sessions kept apart |
| `testerMissions.mjs` | The Tester Missions tab: that it lists every kind of mission and story step, that each can be started, and who may |
| `mining.mjs`      | Rock setups, layers, styles and mixed rocks, what rocks hold, what a scoop pulls in, and who buys minerals          |
| `cargo.mjs`       | Goods that spoil or age, cargo that grows, melts or blows up, timed deliveries, and pay for a trip without fighting |
| `bulk.mjs`        | Freight barons: holds, prices and pay per trip, and the contracts only they can take                              |
| `smuggling.mjs`   | Smuggling jobs: where they go, pay, deadlines and warnings, and ships that patrols and customs can’t scan         |
| `debris.mjs`      | Crates adrift: what ships leave, sharing them between players, tractor beams, breakups others see, escape pods      |
| `controls.mjs`    | Keys that players choose: what's allowed, one job per key, Shift, and the names in hints                       |
| `gamepad.mjs`     | The controller: what each button does in each mode, what's held when a window opens, and which control is next |
| `radial.mjs`      | The radial menu: which place is pointed at, and what goes under More when a ring is full                             |
| `beacons.mjs`     | Message beacons: allowed text, limits, storage, who can remove one, who sees them and reading them out            |
| `projects.mjs`    | Derelict stations, deliveries from different pilots adding up, what opens after the last one, and saving them      |
| `world.mjs`       | What admins change: community goals, events and travelling pilots, what’s refused, and who hears about it            |
| `merchant.mjs`    | The travelling merchant: random jumps, no gossip about him, buying from him, and what other pilots see              |
| `questShip.mjs`   | Borrowed ships: what waits with the pilot’s own, getting it back, losing the borrowed one and leaving the game      |
| `lentClipper.mjs` | The borrowed Clipper: the offer, patrols on the way, the three choices, what follows each, and a full library       |
| `arena.mjs`       | The arena: getting in and out, counting waves, points and prizes, high scores, and dropping out of a bout            |
| `towing.mjs`      | Ships to tow: what boards offer, attaching and letting go of the line, how it pulls, jumps, landing and losing one |
| `patrols.mjs`     | Patrol missions: who offers them, which ships carry contraband, counting searches and getting paid                |
| `searches.mjs`    | Search missions: how far trails go, that nothing shows or names the next port, clues in turn, and getting paid     |
| `tours.mjs`       | Sightseeing tours: which sights and groups come up, showing them, complaints, the tip, and saves                    |
| `prison.mjs`      | The prison colony: who gets arrested, that everyone gets out, the ways to leave, what’s closed to them meanwhile, and the patrols, transports and warnings in prison systems |
| `events.mjs`      | Event dialogs: what each choice does, saving the ones still waiting, and missions that bring them up               |
| `spaceEncounters.mjs` | Encounters on the way: filled in texts, what choices cost and give, who has to be aboard, and no ambushes near home |
| `signals.mjs`     | Hidden signals: where they are, what’s in them, finding each once, and artifacts by region and in saves            |
| `stamps.mjs`      | Stamps for kinds of star and faraway stations: that each can be had, when they’re given, and in saves              |
| `captainsLog.mjs` | The captain’s log: what gets written and when, adding up, firsts, saves, and what the server sends            |
| `fishing.mjs`     | When a fishing line bites, clicks in time, early and late, how far it reaches, and space fish and who buys them   |
| `gasClouds.mjs`   | Gas clouds: which systems have them, ships clearing them, the gas coming back, and the weather inside nebulae           |
| `dissonant.mjs`   | Dissonant space: every system can be reached, nothing else picks one, lanes and wormholes, what saves keep, and its dangers |

Node's built-in test runner reports results. The project's existing Vite and Svelte dependencies load the source files in memory, including JSON and Svelte components. `game.mjs` supplies the loader and shared fixtures. `storage.mjs` stands in for reading and writing pilots, and `database.mjs` for the rest of the database, so a run opens no connections to one. The tests use production game rules with developer overrides disabled. They require no running site, database, account, browser, GPU or extra test framework.

Most tests exercise one rule. A few run related modules together, such as steering and movement or saving a refit on disconnect. Catalog tests automatically check newly registered ships, weapons and systems. Some examples intentionally use today's shuttle capacity, equipment bonuses, port services and map routes. When changing those rules, inspect any failure before updating the expected behavior.

## Extending coverage

- Add a regression test for each fixed gameplay bug. Reproduce it first, then verify that the fix makes the same test pass.
- Prefer observable results, bounded simulations and seeded randomness. Keep test data independent of player accounts and avoid modifying shared catalog objects.
- Add cases to the closest suite. Register a new suite with an import in the parent `orbital-velocity.test.mjs` entry point.
- Keep a browser playthrough for input, focus, resizing, actual WebGL output, shaders and frame pacing. Use two clients and a disposable test account to verify live socket behavior and database persistence. Server-rendered HTML and in-memory room tests cannot verify those paths.
