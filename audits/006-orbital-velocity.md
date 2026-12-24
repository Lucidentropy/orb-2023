# Audit 006: Orbital Velocity

**Date:** 2026-12-23
**Scope:** All of Orbital Velocity: `src/routes/orbital-velocity`, `src/lib/data/orbitalVelocity`, `src/lib/orbitalVelocity`, its types, its files in `src/lib/server/games`, its API endpoints, its static audio and its tests.
**State audited:** branch `main`, commit `6897119`. The tree was clean at the start. Helmet work by another session appeared in it during the audit and isn't covered. Line numbers are for `6897119`.
**Result:** report only. No code was changed and nothing listed here is fixed.
**Checks run:**

- All 186 tests, both suite by suite and as one run.
- `svelte-check` (0 errors, 13 warnings) and ESLint on Orbital Velocity code (1 error).
- A production build of a scratch copy, with every module in the page's bundle measured.
- Every ship, station, weapon and helmet model built, with its triangles counted at each detail level.
- A script checking every ship, outfit, weapon, system and space object for missing properties and dangling ids.
- Eleven deliberate breakages in a scratch copy, to see whether the tests notice.
- Reading the code paths behind the features added in December, with small simulations of the riskier ones.

Evidence is marked **proven** (ran it), **read** (followed it through the code) or **simulated** (ran the module on its own, not the whole game). Nothing was tried on clanorb.com, and no saved pilots were read.

## Short answers

| # | Question | Answer |
| --- | --- | --- |
| 1 | Well programmed, scalable, ready to grow? | Mostly. The data, server rules and renderers are in good shape. `GameCanvas.svelte` (6,368 lines) is the main obstacle, and several of the bugs below come from it. |
| 2 | Reusable models, no redundant data, EV Bible? | Yes, this is the strongest area. No dangling ids, little copied code, and in places better than the Bible. A few things the Bible keeps as data are still written into code. |
| 3 | Appropriate tests? | Not yet. The 180 passing tests are useful, but 6 fail, most December features have none, money is almost unchecked and nothing runs them automatically. |
| 4 | Admin or dev code exposed? | No admin or dev **ability** is exposed. The **code and text** of the editors are: every visitor downloads them. |
| 5 | Logical places, static files? | Imports point the right way and nothing in `static/` is there by mistake. The folders are flat and very large, and rules are mixed in with data. |
| 6 | Ships out of tune for polycount? | A few. The problem is ships that barely simplify at a distance, plus stations, which have no detail levels at all. |
| 7 | Newer features work together? | Mostly. Eleven combinations go wrong, listed in section 3. |
| 8 | All ships and objects have the new properties? | Ships, yes: all 124 are complete. The gaps are 25 planet styles with no science text, 5 ships with no `purpose`, the Spearhead's turret count, and a fuel stat that does nothing. |

## Fix first

1. **01** One malformed connection request can stop the whole site.
2. **02** Retuning a ship can delete equipment players bought for it.
3. **03** A failed database read can wipe the market's saved prices.
4. **13** and **14** Repair the 6 failing tests, and keep test runs away from any real database.
5. **04** to **07** The four combat bugs players are most likely to meet.

## Findings

### 1. Server and saved data

**01 · High · A malformed upgrade request stops the site process (proven)**

- **Where:** `handleGameUpgrade`, `src/lib/server/games/hub.ts:97`.
- **Precondition:** production, and a request that reaches Node with an address `new URL` can't read. No login is needed. Whether Cloudflare cleans up or rejects such a request first is unknown.
- **Consequence:** the error isn't caught and nothing in `src` handles uncaught ones, so Node exits. That takes down the site, Orbot and every game until PM2 restarts it. Reproduced with the real `hub.ts` on a throwaway local server. The dev server's own listener catches it, so it never shows in development.
- **Correction:** catch the parsing error and close the socket. Do the same around the production listener as a second layer.
- **Done when:** a test sends a malformed upgrade to the hub, and the process stays up and closes that socket.
- **Earlier audit:** 005 GAME-01 recommended handling malformed upgrades. That part is still open.

**02 · High · Retuning a ship can delete equipment players bought (proven)**

- **Where:** `readShip`, `src/lib/data/orbitalVelocity/pilotSave.ts`; `readFit`, `src/lib/data/orbitalVelocity/outfits.ts:1790`.
- **Precondition:** a ship loses a gun, turret, secondary or upgrade space, or a weapon gets heavier, and a pilot's saved ship no longer fits.
- **Consequence:** `readFit` rejects the whole loadout and `readShip` swaps in the stock one. A corvette with a 28,000 credit shield booster lost it when the class had one gun fewer: no refund, no message, nothing in spares. Ships left in a hangar load the same way. The stock loadout is saved over the old one the next time anything on that pilot changes, so undoing the tuning doesn't bring it back. `shipSpecs.json` changes often, so some pilots may already be affected.
- **Correction:** read a loadout one item at a time, keep what still fits, and move the rest to spares or refund it. Tell the pilot when that happens.
- **Done when:** a test removes a gun and some upgrade space from a class and no outfit's value disappears.
- **Until then:** don't deploy changes that take hardpoints or space away.

**03 · Medium · A failed read lets new trades overwrite the saved market (read)**

- **Where:** `Markets.load`, `src/lib/server/games/ovMarkets.ts`.
- **Precondition:** the database is unreachable when the server starts and comes back later.
- **Consequence:** `loaded` becomes true even when the read fails. Prices start from their usual level, and each trade writes over the good saved row. Pilot saves already guard against this with `keeps`.
- **Correction:** keep trading closed and retry, or trade without saving until a read has worked.
- **Done when:** a test makes the first read fail and no saved row is overwritten.

**Smaller server notes**

- Credits and the market are shared, but the server trusts the browser on kills, plunder and captures. Plunder accepts a ship that never existed. The doc records this as a deliberate choice for now. It's the main thing to change before opening the game to more people. (005 GAME-02, still open.)
- An error in the room's `tick` closes the room for everyone in it.
- A right taken away from someone lasts until they reconnect.
- `REPORT_GAP` (`src/lib/server/games/orbitalVelocity.ts:156`) drops a second kill of the same sort within 400 ms, so two quick kills count as one.

### 2. Data that does nothing or misleads

**08 · Medium · The fuel stat does nothing (proven)**

- **Where:** `BASE_FUEL`, `src/lib/data/orbitalVelocity/outfits.ts:1580`; `src/lib/data/orbitalVelocity/shipBars.ts:14`.
- **Consequence:** every ship is tuned with a `fuel` value and the Codex and Ships screens show it as a bar, but every ship really holds 400 plus its fuel tanks, which is 4 jumps.
- **Correction:** use the stat for capacity, or remove it and its bar.
- **Done when:** the bar and the ship's real range agree for every ship.

**09 · Low · The Spearhead promises 34 turrets and has 32 (proven)**

- **Where:** `src/lib/data/orbitalVelocity/shipSpecs.json`, `spearhead`. `hardpointsOf` drops the other two without a word.
- **Correction:** set it to 32, or add two mounts to the model. Then run the hardpoint test over all of `SHIPS`, as today it covers only some families.

### 3. Features that don't work together

These are in `src/routes/orbital-velocity`. GC is `GameCanvas.svelte` and NC is `npcCombat.ts`.

| ID | Severity | What happens | Cause | Correction | Evidence |
| --- | --- | --- | --- | --- | --- |
| 04 | Medium | A ship brought down by burning or acid gets its power back straight away, with no cost. | `derelictHit` (GC 546) is only set by a direct hit (GC 2054), so the 30 second wait in `checkOwnShip` (GC 4290) counts from 0. | Set it whenever the ship becomes derelict, whatever did it. | Read |
| 05 | Medium | NPC ships and escorts burned down to no hull keep flying and shooting. | `recover` (NC 1701) applies burn but never calls `sink`. | Check the hull after wear and sink the ship. | Simulated |
| 06 | Medium | Pressing J makes the ship untouchable from the first moment of braking, and calling the jump off is free. | `away` (GC 1428) is true for the whole jump, not just the part in hyperspace. | Count only the part after the ship leaves. Check first that this isn't intended. | Read |
| 07 | Medium | Capturing a ship that a mission or siege is counting leaves the count one short, so clearing the rest doesn't finish it. | `capturable` (NC 791) allows it, and the capture (NC 674) marks the ship gone without going through `destroyed`, which does the counting. | Count a captured ship as dealt with, or don't let those be captured. | Read |
| 10 | Medium | While you're cloaked, or just after a tow, your escorts shoot mission ships that don't fight back. | `markFor` (NC 1413) returns nothing as soon as the player isn't a target, before looking at escorts. | Look for escorts first. | Read |
| 11 | Medium | Your fighters jump away instead of docking when you fade, cloak or land. | `carry(null)` (NC 551) recalls them and then forgets the carrier they should return to. | Keep the carrier until they're aboard. | Simulated |
| 12 | Medium | A ship too big to land can start a jump while its shuttle is going down, then find itself in port. | `startJump` (GC 3643) doesn't check `shuttle`, and `moveShuttle` (GC 2550) opens the port later. | Refuse the jump, or call the shuttle back. | Read |
| 12a | Low | Going to the title screen and back refills magazines. | `quit` doesn't pass on what's left in them. | Pass it. | Read |
| 12b | Low | Landing during a reload costs a round. | An unfinished reload counts as a round used (`npcWeapons.ts:233`). | Start from what's really loaded. | Simulated |
| 12c | Medium | Shooting your own escorts counts as kills, so a combat rating can be farmed. Your escorts' own kills count for nothing, which may be intended. | The kill record (GC 2083) doesn't check whether the target is an escort. | Skip own escorts and fighters. | Read |
| 12d | Low | A cloaked ship that loses power stays cloaked, and the Echo anomaly doesn't react to a cloak. | Neither place checks for it. | Drop the cloak with the power, and end the Echo on cloak. | Read |

**Done when:** each has a test in the combat suite, or, where the logic is only in `GameCanvas.svelte`, a repeatable Sandbox case.

**Checked and fine together:** heat with NPCs, escorts, turrets, ports, tows, ship swaps, jumps, the afterburner and captures; star heat with jumps; weapon slots with swaps and jammers; J with the autopilot; tows with hunters, missions, cargo, passengers and escorts; escorts with jumps; cloaks with scans, the law, ambushes and pings; hails with jumps and attacks; anomalies and the whale with targeting and collisions; ship names with refits.

### 4. Tests

**13 · Medium · Six tests fail, all out of date (proven)**

- **Where:** `tests/orbital-velocity/bar.mjs` (lines 30, 47, 61, 161, 207) and `encounters.mjs:358`.
- **Cause:** commit `a20bc76` rewrote the bar's dice rules and small talk and changed no tests. It renamed `steps` to `reckoning` and `articles` to `phases`, cut `NOTE_TURNS` from 6 to 2, and made talk last until the next half hour instead of two days. The game is right and the tests are stale: checked again by hand, the house edge, the rules on the page and the note languages all still hold.
- **Consequence:** seven commits, counting the current one, have landed since. A new failure is easy to miss among six expected ones.
- **Done when:** all 186 pass.

**14 · Medium · Tests can reach a real database (proven with a stand-in server)**

- **Where:** `src/lib/server/games/ovMarkets.ts` (`new Markets(false)`), `tests/orbital-velocity/game.mjs`.
- **Cause:** every test room makes a `Markets`, which runs the site's migrations. The tests set an empty `DATABASE_URL`, and the Postgres library then falls back to the local machine and the current user name.
- **Consequence:** nothing happens where there's no local Postgres, only connection errors. On a machine that has one and accepts that login, such as possibly the laptop, a test run would start applying migrations to it. The tests' README says no database is needed.
- **Correction:** replace the database module in the test loader, as `storage.mjs` already does for saves. Do this **before** adding tests to the deploy hook.
- **Done when:** a test run opens no network connections.

**15 · Medium · Most newer features, and money, have no tests (proven)**

- Eleven deliberate breakages caused no new failure in the suites run against each: free ships and refits, free licenses, no mission pay, worthless trade-ins, no ship cooling, no afterburner heat, no daily salary or tribute, no bar hires, no event effects, and looser admin and tester rights. A control breakage was caught.
- **Well covered:** fuel, ship names, spare equipment, licenses (apart from their cost), helmets, languages, gateways, anomalies, defense turrets, orbits, title screen access.
- **Partly covered:** heat, weapon slots, plunder, law, missions and mission chains, hails, bar dice, rights, shipyard and outfitter.
- **Not covered:** boarding and capture, cloaks, pings, jamming, bribes, tribute, contraband scans, market trades, hired escorts, ships left at yards, trade-ins, surveys and probes, map discovery, adrift wormholes, solar flares, system events, planet likes, tows, Star guides, Sandbox commands, all 13 API endpoints and nearly all of `npcCombat.ts`.
- **Weak spots in existing tests:** a few compare a function with itself, one accepts almost any page containing "planet", and several depend on exact tuned numbers.

Most valuable tests to add, in order:

1. Exact credits after buying, refitting, trading in, licenses and mission pay.
2. A loadout surviving a change to its ship (02).
3. Each role's rights, and every editing endpoint answering 404 away from localhost.
4. Market prices moving and recovering, and surviving a failed read (03).
5. Taking, finishing, failing and abandoning missions.
6. Keeping, flying and selling owned ships, with none lost or doubled.
7. Contraband, fines, bribes and pardons.
8. Plunder once per wreck, captures, the escort limit and hire cost.
9. Cooling, the coolant flush, cloak and ping timing.
10. Tribute, surveys and dice stakes.

**16 · Medium · Nothing runs the tests (read)**

- There's no `test` script in `package.json`, no CI and no git hook. By `CLAUDE.md`, a deploy runs only `npm install` and `npm run build`, so neither failing tests nor type errors stop one. `CLAUDE.md` also still says "There are no tests."
- **Correction:** add `npm test`, then run it before a push or in the deploy hook, once 14 is done. The full run takes about 48 seconds, 17 of them in one mesh test that mostly repeats another.

### 5. Structure and room to grow

**17 · Medium · `GameCanvas.svelte` does about 15 jobs (measured)**

- 6,368 lines, 213 functions and 151 `let`s. `load` alone is 608 lines and holds the frame loop.
- Bugs 04, 12, 12a and 12b all come from the own ship's state being spread across it. Two hand-kept lists of what to reset (around GC 3737 and in `clearSandboxShips`, GC 3992) have already drifted apart. Tows and map discovery can't be tested while they live here.
- **Take out, in this order:** an `OwnShip` class (condition, magazines, heat, cloak, derelict and tow), hailing with boarding and plunder (about 1,000 lines), the Sandbox controls, sieges and mission ships, then the frame loop.
- **Done when:** the own ship's rules run in a test without a canvas.

**18 · Medium · Things the EV Bible keeps as data are in code (read)**

| What | Now | Better |
| --- | --- | --- |
| Carriers and their craft | `WING`, `WINGS` and `DRONE_KITS` in `npcCombat.ts:94, 345, 360`, by ship id. A new carrier silently gets the general rules. `fitsInHangarBay` is only shown, never used. | A `wing` on `ShipClass`, or a file in the data folder |
| Outlaws | 21 comparisons with `'pirates'` in 11 files. A second outlaw faction would count as lawful in all of them. | A flag on `Faction`, as `gövt` has |
| How a ship fights | Worked out from which traffic groups list it, which also changes its stock weapons and price. Adding a ship to a group, even with weight 0, can change what it costs. | A `temperament` on `ShipClass`, which a group can override |

**19 · Low · Easy to forget when adding something (read)**

Types catch most omissions. These they don't:

- **Ship:** its own arms, traffic groups, `identity`, `purpose` and wing. A missing `shipLooks.json` entry crashes on load, as the file is cast past the type check (`ships.ts:125`).
- **Weapon:** ammo (left out, it never runs out), lock type, tier arms, NPC loadouts.
- **Outfit effect:** its line in `effectsOf`. Left out, the outfit does nothing.
- **System:** its region. Left out, it has no owner.

One test that every ship, launcher, effect and system has these, or is on a list of exceptions, would cover all of them.

**20 · Low · Ready for more players and ships? (measured)**

One step of NPC combat takes about 2.7 ms with 25 ships, 4.6 ms with 50 and 12.3 ms with 100, as every ship looks at every other. That's fine at today's numbers. Fleet battles of 100 would need a spatial grid or less frequent target searches.

### 6. Reuse, redundancy and the EV Bible

**What's good:** all references resolve across 124 ships, 134 outfits, 76 weapons and 38 systems. Exact copies are about 1.4% of the code. System links go both ways, every stock loadout is legal, and license, tech level and size class are worked out rather than stored. `shipLooks.json` and the system files keep only what differs from the default.

**Better than the Bible:** readable ids instead of numbers, named outfit effects instead of ModTypes, damage types, weapon editions, law per faction, and licenses that list what they open.

**21 · Low · Repeated data (measured)**

- `shipExhaust.json`: 87% of its values are the most common value, the maker's own drive color or a copy of another field. `shipFlags.json` has 14 distinct entries for 124 ships. Saving only differences, as `shipLooks.json` does, would fix both. Today, changing one maker's drive color means over 220 edits.
- 15 special ships carry a near-copy of another ship's numbers. The Sun Streak is 127 long but keeps the 70-long courier's mass. A "variant of" field, which the doc already lists as an idea, fits here.
- The own-loadout fields in `holdings`, `EASE` (two files) and the set of launched weapons (three files, one of which differs) are each written more than once.

**22 · Low · Loose references (read)**

- A hull's finish is saved as a position in a list. Adding one in the middle would repaint ships. Use an id.
- `MissionShips.squad` and `MissionHunter.squad` are plain strings although `MissionSquadId` exists.
- Fleets have no id and are found by lead ship. There are two destroyer fleets, so one can't be picked.

**23 · Low · The doc's comparison with the Bible is generous (read)**

In `docs/orbital-velocity.md`:

- `përs` is marked "Good", but special pilots have no loadout, temper, grudge or linked mission of their own.
- `chär` is marked "Good", but there's one kind of new pilot.
- `mïsn`, EV's largest resource, has no row.
- Some built features are still listed as missing, such as fuel per jump and prices for ships and outfits.
- Its triangle figures for ships are far below today's.
- One design limit to know about: only mission story steps can read or set story progress. Ships, outfits, fleets and systems can't depend on it yet, and in EV they can.

**24 · Low · Dead code (read)**

- Used nowhere: `launchBay` (which the doc recommends), `standingHere`, `systemsOf`, `roamersIn`, and `lathe` imported in `fieldTrip.ts:3` (the ESLint error).
- 48 of 69 special ships aren't used by any traffic, pilot, mission or escort list, so players probably never see them.

### 7. Admin and dev code

**No ability is exposed.** Every editing endpoint answers 404 unless the request comes straight from the dev machine. The Sandbox isn't registered in production. Rights are signed into the game token and checked on the server. Saving tuning, time control and test ships all need rights the server gives out.

**25 · Low · Editors and private notes ship to everyone (measured)**

- **Where:** static imports in `GameCanvas.svelte`. The game has no dynamic imports at all.
- About 260 KB of the page's 3,759 KB of source is admin or dev tools: Sandbox panel, system, look, livery, light, weapon, class, orbit and traffic editors, interface guide, frame graphs. With them go the endpoint names, special ships and `shipIdentities.ts`, whose own comment says its text is never shown in the game.
- **Consequence:** no security risk, but a curious visitor can read spoilers and private notes, and everyone downloads code they can't use.
- **Correction:** load each editor with `import()` once the server has given the right to use it. Keep `identity` and `purpose` out of the public ship data and fetch them for admins.
- **Done when:** a search of the built client files finds no editor and no identity text in what a logged-out visitor loads.

**26 · Medium · The title screen downloads the whole game (measured)**

- A logged-out visitor loads 21 files, 2,290 KB (817 KB compressed), plus a 631 KB (210 KB compressed) worker when ships are built.
- **Correction:** the change in 25, then the same for Star guides, the bar, the shipyard and the changelog (50 KB).

### 8. Where code lives

**Good:** nothing in `lib` imports from `routes`, and data never imports server or client code. Server files stay on the server.

**27 · Low · Flat folders, and rules mixed with data (measured)**

- `src/lib/data/orbitalVelocity` has 222 entries in one folder, and 112 of its files export functions. Much of that is rules (missions, prices, law, dice), while `src/lib/orbitalVelocity` is the folder for rules and the two import each other.
- `src/routes/orbital-velocity` has about 170 files side by side: screens, renderers, shaders and combat.
- Shared model parts live inside ship files. 42 files import `sund.ts`, a file of ships, for its helpers.
- **Suggested layout:** `data/orbitalVelocity/{ships,weapons,outfits,systems,story}`, with rules moved to `lib/orbitalVelocity`; and `routes/orbital-velocity/{screens,render,combat,editors}`. `editors` would also make 25 easy to check.
- The types file is 3,298 lines but tidy. Splitting it by topic can wait.

**Static files:** only the bar's audio is there, `static/audio/bar-murmur.mp3` (1.4 MB) and 8 tracks in `static/audio/night-sky-lofi/` (about 52 MB). All are used and load only in bars. No game data, dumps or dev files are served. The tracks are 5 to 9.5 MB each and could be smaller in Opus.

### 9. Polycounts

Triangles close up, at medium distance and far away. A ship switches at 240 and 100 pixels on screen.

| Class | Ships | Median close | Median medium | Median far |
| --- | --- | --- | --- | --- |
| Small | 29 | 7,166 | 2,556 | 1,904 |
| Light | 33 | 17,144 | 4,220 | 2,932 |
| Medium | 29 | 27,044 | 6,424 | 4,318 |
| Heavy | 21 | 40,666 | 6,554 | 4,072 |
| Capital | 10 | 40,840 | 7,278 | 3,928 |
| Supercapital | 2 | 74,702 | 18,338 | 14,666 |

**28 · Medium · Ships that barely simplify at a distance (measured)**

Small on screen is where ships are most numerous, so this matters more than the close-up count.

| Ship | Close | Medium | Far | Note |
| --- | --- | --- | --- | --- |
| Heavy freighter | 33,098 | 17,410 | 10,876 | Ordinary traffic, so fix first |
| Longhaul | 55,772 | 26,288 | 13,964 | Ordinary ship |
| Dinghy | 29,704 | 13,256 | 8,946 | 20 long, 4 to 5 times its class |
| Maiden Voyage | 44,956 | 29,692 | 24,962 | Special, over 6 times its class |
| Slow Goods | 73,540 | 25,312 | 20,624 | Special |
| Night Mail | 57,176 | 21,208 | 19,524 | Special |

Pigeon, Fairwind and Camper are milder cases. **Done when:** a test keeps each ship's far model under about twice its class median, with named exceptions.

**29 · Low · Very dense for their size close up (measured)**

- Last Watch (64,838 at 71 long), Red Kite (52,692 at 64) and Skylark (50,794 at 69) are 7 to 9 times their class. They simplify well, so this mostly costs building time and memory. The heavy fighter is 3 times its class.
- **Too plain:** the Battlecruiser has 9,808 at 480 long, a quarter of its class, and is one of the dearest ships on sale. The Corvette (10,098) is also light. Several special ships are simple on purpose.
- The two largest, Breakwater and Spearhead at about 75,000, are fine for their size.

**30 · Medium · Stations have no detail levels (measured)**

- **Where:** `src/routes/orbital-velocity/stationRenderer.ts`.
- The refinery has 121,156 triangles (23.6 MB), the market 98,160 and the depot 79,104, at any distance. Ships already do this well, so the same approach should carry over.
- **Done when:** a station under 100 pixels draws a fraction of its full model.

Helmets run from 9,696 (bucket) to 61,216 (moon) with 38,856 more for the shoulders, which is a lot for a small portrait. They're being reworked now, so measure again afterwards.

### 10. Properties

- **Ships:** all 124 have complete stats, specs, flags, looks and exhaust, and work with heat, toughness, mass and jumping. All 55 ordinary ships have an `identity`. `purpose` is missing for the Jawbone, Knucklebone, Wishbone, Hambone and defense platform.
- **Weapon slots:** every armed ship from tier 3 up has secondaries. The shuttle, dinghy, Onesie, Brick and two drones have none, which looks intended.
- **Space objects:** all 142 planets, 46 stations and 15 phenomena have the basic properties.
- **31 · Low:** 25 of 34 planet styles have no entry in `objectScience.ts`, so their cards on the Space objects poster have no science text.
- **Low:** `standing` is set on 1 of 46 stations and can't be set in the object editor. Fortress, starbase, shipyard, hulk and drydock stations are defined but in no system.

## Earlier findings (audit 005)

| Finding | Status |
| --- | --- |
| OV-01 Comparison planets in the Home system | Fixed: they're gone |
| OV-02 Planet generation | Improved: it runs in a worker and a planet that fails is skipped. GPU cost not measured again |
| OV-03 Duplicate graphics contexts | Mostly fixed: one shared canvas (`stage.ts`). Bars and helmets add one each while open |
| OV-04 Ships and stations drawn too finely | Fixed for ships by detail levels. Open for stations (30) |
| OV-05 Reversed `smoothstep` edges | Open: 17 calls in `blasts.ts`, `helmetRenderer.ts`, `phenomenonShaders.ts`, `planetBakes.ts`, `planetShaders.ts` and `shield.ts`. The result is undefined in GLSL and can differ between graphics cards |
| OV-06 Planet editing stuck after a failure | Fixed: `remaking` is always cleared |
| OV-07 Losing the graphics context | Partly: the player is told to reload. Nothing recovers by itself |
| GAME-01 WebSocket hardening | Partly: the Sandbox isn't registered in production. Malformed upgrades (01) and an origin check are open, though every connection still needs a signed token |
| GAME-02 Server trusts the client | Open and documented |
| GAME-03 Repeated serialization | Fixed: `sendAll` serializes once |
| GAME-04 Tuning files written unsafely | Open: `src/lib/server/tuningFile.ts` writes in place. Dev machine only. The Sandbox's own file is already written safely |

## Site-wide checks

| Area | Result |
| --- | --- |
| Secrets in git and served files | None found for Orbital Velocity. `.env`, `/data` and build output are ignored. No source maps in the build |
| Data leaked to the browser | See 25 |
| Reliance on outside services | Only the Rajdhani font, from Google Fonts. The game works without it |
| Staleness | See 03. Pilot saves are safe: a failed load never overwrites one |
| 3D background and failure | Black background before loading, and a plain message when WebGL 2 is missing or lost |
| Lowest settings on mobile | **Missing.** Everyone starts on High (`DEFAULT_OPTIONS` in `options.ts`), phones included. Start touch or low-memory devices on Low, and keep the player's own choice |
| Reduced motion | Follows the device, with its own option |

## Defenses that held

- Every editing endpoint is closed away from the dev machine, and hidden the same way as a page that doesn't exist.
- Game tokens are signed and short-lived and carry the player's rights.
- Pilot saves are checked field by field on load, and a failed read never overwrites a save.
- The hub limits connections, message size and message rate, and drops dead connections.
- Planet likes are rate limited and their seeds range-checked.
- Players' input never decides which outside address is fetched.

## Left as is

- **Plunder, kills and captures on trust.** Deliberate and documented, for a game among friends.
- **Simple special ships.** Their plainness is the point.
- **48 exports used only in their own file.** Harmless.

## Limits of this review

- No full playthrough in a browser. Section 3 comes from reading and small simulations, so try each one in the Sandbox before fixing it.
- GPU cost, frame rate and phones weren't measured. Triangle counts stand in for them.
- Finding 01 wasn't tried through Cloudflare, and the laptop wasn't inspected.
- Not examined: balance, bar and helmet text, and similar model geometry that differs only in its numbers.

## Mistakes to avoid

- **Changing a feature without its tests.** One commit left six failing and seven commits went by. Run the suites that cover a file before committing it.
- **Rejecting a whole save because one part no longer fits.** Keep what's valid and give the rest back.
- **Marking something as loaded in the failure path.** It turns an outage into lost data.
- **Tying a consequence to one cause.** "Derelict" and "sunk" were handled where shots land, so burning skipped them. Put it where the state changes.
- **Ending something in a second place.** Capture, fade and cloak each skip bookkeeping that the usual route does.
- **A production path that differs from the dev one.** The dev listener caught an error the production one doesn't.
- **Static imports for admin tools.** Hiding a panel doesn't keep it out of the download.
- **When auditing:** `hardpointsOf` caches by its `specs` object, so changing a ship's numbers in place in a script shows no effect. Swap the file's contents before loading instead.

## Inconsistencies noted

- Ships have detail levels and stations don't.
- `shipLooks.json` saves only differences, while exhaust and flags save everything.
- The Sandbox file is written safely and tuning files aren't.
- Pilot saves guard against failed reads and markets don't.
- `CLAUDE.md` says there are no tests, and the tests' README says they need no database.
- `vite.config.ts` still allows `stage.clanorb.com`, a leftover.
- Server files are named three ways: `orbitalVelocity*`, `ov*` and `sandbox*`.
