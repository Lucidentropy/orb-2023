# Orbital Velocity issues

Next number: 4

## Open

### 1 · Rename your own ships

- Status: Review
- Asked: once you own a ship you should be able to, within the shipyard, click the name and rename it to whatever you please, and this is transmitted to other players if they target you in this same ship
- Files: docs/orbital-velocity.md, src/lib/data/orbitalVelocity/{changelog,hangar,pilotSave,spares,version}.ts, src/lib/server/games/{orbitalVelocity,sandboxPlayers}.ts, src/lib/types/orbitalVelocity.ts, src/routes/orbital-velocity/{GameCanvas,PortScreen,ShipStatus,Shipyard}.svelte, tests/orbital-velocity/multiplayer.mjs
- Try: in a shipyard, open Your ships and click the ship's name. In the Sandbox, target Sim Juniper to see another player's named ship
- Log:
  - 2026-12-23: names up to 24 characters, saved with each ship. An empty name goes back to the class. The target box shows the ship's name with the pilot's under it. Simulated players name theirs after docking

### 2 · Undock only from the port's main page

- Status: Review
- Asked: can we remove undock from sub-menus of the landing pages - i.e. if you're in outfitter you need to go back to main page and then undock - to prevent accidental undocking
- Files: docs/orbital-velocity.md, src/lib/data/orbitalVelocity/{changelog,version}.ts, src/routes/orbital-velocity/{GameCanvas,PortScreen}.svelte, tests/orbital-velocity/page.mjs
- Try: dock, open the outfitter and press L, then go back to the port and press it again
- Log:
  - 2026-12-23: the Undock button and L only work on the port's main page. Other pages only have Back to port

### 3 · Stations around moons

- Status: Queued
- Asked: "can we do recursive orbiting objects? like a station that orbits a moon that orbits a planet that orbits the center star?", then "make that a future task list item to add"
- Findings:
  - Confirmed: the game already handles orbits inside orbits to any depth (`moveObjects` and `placeAt` in `src/lib/data/orbitalVelocity/orbits.ts`), and `ORBIT_GROWTH` applies at each level. "Orbits around" in Edit system can already be set to a moon
  - Confirmed: no system uses it. The deepest is two levels, such as Sun > Earth > Moon. The generators only pick planets with a radius of 60 or more in their file as hosts (`hosts` in `systems/generate.ts:483` and `systems/charted.ts:503`), and their moons are 14 to 30
  - Such a station needs a small radius, about 10 to 20, and a tight orbit, as moons are close to their planet
  - The random numbers for it should be ones of their own, or everything else in the generated systems moves
- Files: none yet
- Try:
- Log:
  - 2026-12-27: added from the chat about doubling planet sizes. Not decided: have the generators do it now and then, or place one by hand first to see how it looks

## Done
