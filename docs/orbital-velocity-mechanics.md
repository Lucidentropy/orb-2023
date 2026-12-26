# Orbital Velocity: mechanics from other games

Mechanics from space games of Escape Velocity's era (mid-1980s to early 2000s) that EV didn't have. It's a pool to pick from, not a promise to build them all.

## Reading this

- Claims come from manuals, Wikipedia, fan guides and reviews, not from playing the games. Look a mechanic up again before copying its details.
- **†** means written from memory, not checked.
- **Thin sources:** Space Rangers and Independence War 2.
- **Already in EV Nova**, so not listed here: tractor beams, cloaking, ionization, point defense, boarding and capture, hired escorts, planet domination, contraband scans and temporary "disaster" events. Most are built, and what's still missing is tracked under Parity with Escape Velocity in `docs/orbital-velocity.md`. Checked against the Bible in `data/ev-bible/`.

## First picks

Judged for 4 to 10 players and traders flown by the server.

| Mechanic | From | Why it fits | Needs first |
| --- | --- | --- | --- |
| Prices that react to deliveries | X: Beyond the Frontier, Hardwar | Cheapest to design in before trading exists. Traders can move stock too, so shortages appear on their own | Commodities |
| Message beacons | TradeWars 2002 | Players affect each other without being online together | Saved data per system |
| Toll and guard fighters | TradeWars 2002 | Lets a player hold a system while away | Combat, credits |
| Selling discoveries | Star Control II, Starflight | Visited systems are already tracked, so it could be the first way to earn credits | Credits |
| Shared energy, on some ships or weapons | SubSpace | One answer to weapons that need ammunition or energy. Most ships keep separate shields and hull, for the EV feel | Combat |
| Dropping cargo to escape pirates | SunDog | A choice besides fighting or fleeing, and work for scavengers | Cargo, pirates |
| Attaching to a friend's ship as a turret | SubSpace | A new player can join someone's bigger ship | Combat the server can check |

## Be careful with

- **Planet gravity:** the EV Nova Bible calls its own gravity setting "mostly here for laughs", because it confuses the AI. A light pull near large objects everywhere was tried and didn't work well, so only black holes have it unless a system is given gravity of its own. It only pulls on the player's ship.
- **Full power management:** a player review of Solar Winds complains about how many keys it takes.
- **Cargo only in hired freighters:** a player review of Privateer 2 calls its routine repetitive. Keep it optional.

## Closest relatives

| Game | Mechanics |
| --- | --- |
| **SubSpace** (mid-90s, online, top-down) | [One energy bar](https://en.wikipedia.org/wiki/SubSpace_(video_game)) is both health and ammo, so careless firing can get you killed. Ships attach to a teammate as a turret and give up their own thrust. Bounty rises with kills. |
| **Solar Winds** (1993, top-down) | [Power is split](https://en.wikipedia.org/wiki/Solar_Winds) between shields, weapons, engines, sensors and life support. Sensor power sets how far you can zoom out, life support sets repair speed. Shield and laser waveforms counter each other. |
| **Star Control II** (1992) | [Planet gravity](https://wiki.uqm.stack.nl/Combat_mechanics) matters in fights, and whipping around a planet beats your top speed. The Melnorme [buy information](https://crpgaddict.blogspot.com/2019/04/star-control-ii-first-contacts.html) and sell fuel to stranded ships. |
| **Ares** (1998, later published by Ambrosia) | You fly one ship while [building and commanding others](https://en.wikipedia.org/wiki/Ares_(video_game)), zooming smoothly from dogfight to whole map. |
| **Space Rangers** (2002, turn-based) | [Wars run unscripted](https://en.wikipedia.org/wiki/Space_Rangers_(video_game)) and computer pilots have their own goals. Prices follow supply and demand. Text adventures. |
| **Netrek** (late 80s, online) | [Teams capture planets](https://en.wikipedia.org/wiki/Netrek) by landing armies, and kills decide how many you can carry. Engines [heat up](https://netrek.org/clueguides/redshirtguides/gameworkings.php) with speed and tractor use. |

## Trading and living worlds

- **TradeWars 2002** (BBS), from its [manual](https://bearstrong.net/tekst97/data/spill/twinstr/):
  - fighters left in a sector to defend it, attack intruders or charge a toll
  - message beacons and scouting probes
  - towing other players, and a ship that stops enemies from warping out
  - planets that players create and build up
- **Hardwar** (1998): players [buy hangars](https://en.wikipedia.org/wiki/Hardwar_(video_game)), set their own prices and make goods from scrap. Computer pilots queue up or go elsewhere depending on the price, and scavengers pick up dropped cargo.
- **X: Beyond the Frontier** (1999): selling a lot of one good at a station [lowers its price](https://en.wikipedia.org/wiki/X:_Beyond_the_Frontier). Players can own factories.
- **Privateer 2** (1996): cargo travels only in a [freighter you hire](https://wikipedia.com/wiki/Privateer_2) and escort.
- **Frontier: Elite II** (1993): a ship's [jump cloud](https://www.frontierastro.co.uk/Problems/problems.html) shows where it meant to go, so you can follow and ambush it on arrival. A badly serviced drive can misjump.

## Exploration and ship life

- **Starflight** (1986): [crew have trainable skills](https://en.wikipedia.org/wiki/Starflight), and how you hail aliens changes their mood. The best money is in recommending planets for colonies.
- **Nomad** (1993): you can [ask aliens](https://en.wikipedia.org/wiki/Nomad_(video_game)) about anything you've already come across, and send robots down to mine or spy.
- **SunDog** (1984): [broken components](https://en.wikipedia.org/wiki/SunDog:_Frozen_Legacy) are replaced one at a time, or patched with [shunts](https://www.lukin.com/sundog/original/manual.html) that work less well. Dumping cargo makes pirates lose interest.
- **Strange Adventures in Infinite Space** (2002): a whole [randomized voyage](https://en.wikipedia.org/wiki/Strange_Adventures_in_Infinite_Space) takes 3 to 20 minutes.
- **Independence War 2** (2001): you raid freighters [from a pirate base](https://www.mobygames.com/game/4416/independence-war-2-edge-of-chaos/), and can knock ships out of fast travel†.
