# Escape Velocity outfit catalog (research notes)

The ship systems, upgrades and passes in Escape Velocity (1996), EV Override (1998) and EV Nova (2002), checked against what Orbital Velocity has. Weapons, ammunition and fighter bays are left out unless they work like a ship system. Our outfits have their own names, numbers and descriptions; nothing here is copied into the game.

## Sources

- **Every effect the engines support:** the outfit sections of the two Resource Bibles in `data/ev-bible/`. Nova numbers its effects 1 to 50 (10 and 26 do nothing).
- **Nova's own outfits:** [Nova:Outfits](https://evnova.miraheze.org/wiki/Nova:Outfits) and the item pages on the same wiki, for numbers and how each is unlocked.
- **Override's own outfits:** the [EVO Outfits Guide](https://docmaker.whpress.com/files/evo-outfits-guide/), a fan guide to the standard outfits.
- **The 1996 game:** the weakest source. No full list could be read, so this comes from the [EscapeVelocity remake](https://github.com/jblyne/EscapeVelocity), which reads the original data, and from what the Override guide says about it. The original has 54 outfit records counting weapons and ammunition, so a small item could be missing. Every system found there also exists in Override or Nova.

## Already in Orbital Velocity

| Effect | Ours | In the EV games |
| --- | --- | --- |
| Shield size and recharge | Shield booster, shield capacitor | Shield Booster, Shield Buffer, Shield Recharger, Shield Generator |
| Armor | Hull plating | Dospect Armor, Bronev Plating, Matrix Steel, Carbon Fiber |
| Hull repair in flight | Repair drones | Nova's effect 29. No item we looked at uses it |
| Speed, acceleration, turning | Engine tune-up, overdrive, vectored thrusters | Port & Polish, Overdrive, Vectored Thrust, Override's thrust, RCS and engine upgrades |
| Afterburner | Afterburner | Same. Theirs burns fuel for as long as it's held |
| Fuel | Fuel tank, fuel scoop | Battery Pack, Solar Panels, reactors, Fuel Scoop |
| Jumping from closer in | Mass damper | Horizontal Booster (500 off the usual 1000) |
| Radar by mass | Mass scanner | Density Scanner, Gravimetric Sensors |
| Radar by who they are | Faction scanner, Threat analyzer | IFF Decoder. The Threat analyzer shows friend or foe as theirs does, the faction scanner shows the faction |
| Mining | Mining laser and turret | Asteroid Mining Laser |
| Less ion damage | Hardened circuits | Ion Dissipator, partly: it also sheds charge faster and holds more |
| No drifting | Inertialess drive | An effect Nova allows on an outfit |
| Jumping without stopping | Running start | Tunnelling Organ, Wraith Fast Jump: late in Nova's Polaris story |
| Quicker hyperspace | Fold coil | Sutherland Alluvial Dampener: a day less per jump, after rescuing its inventor's family |
| Maps | Area map | Area map, exploration map. The engine can also reveal all inhabited independent systems, or a faction's |
| More outfit space | Extra racking | Mass Addition (Sigma): 5 tons more, twice at most |

Ours with no matching item in EV: nav computer, retro thrusters, inertia dampeners, reactive armor.

Not needed: Auto-recharger and Autorefueler, since landing already refuels for free. They'd make sense once fuel costs something.

## Missing: changes how the game plays

These change what a player can do, rather than a number. **Ready** means no other system has to be built first.

| Item | What it does | How rare in EV | For us |
| --- | --- | --- | --- |
| Multi-jump (Multi-Jumping Organ) | Up to 10 jumps of a course as one, for one jump's fuel and time | 280 days after a Polaris mission | **Nearly.** Courses already chain, but the server only accepts a move to a linked system |
| Cloak | Hides the ship. In Nova, missiles lose it and enemies forget about it | Mostly a mission reward, in all three games | Needs ships that hunt you, and the server to hide you from other players. Variants below |
| Firing while cloaked | Special versions of the Polaris weapons | Late Polaris story | After cloaking. Would suit a weapon edition |
| Cloak scanner | Shows cloaked ships on the radar or the screen, or lets you target them. Separate switches | An effect only | After cloaking |
| Jammers (Needle Jammer, ECM, Zidagar ECM, civilian and military jammers) | Missiles lose their way. Four kinds of guidance to jam, so one jammer needn't stop everything | Weak ones in shops, strong ones from missions | Needs missiles aimed at players |
| Tractor beam | Holds a ship in place or slows it | A shop item in Override. In the first game too | Could pull rocks now, as the repulsor pushes them. Ships need combat |
| IFF projector | One faction takes you for a friend until you shoot | Given during Nova's Heraan story, with no replacement | Needs hostile factions |
| Transmission jammer | Nobody can call reinforcements while you're there | Same Heraan mission | Needs reinforcements |
| Sensor boost, Nebula Penetration Device | Clears radar static and haze in a system | Shops, or a gift for exploring nebulae | Needs systems with static or murk |
| Asteroid scoop | Picks up what broken rocks leave | Shop | Needs cargo |
| Marines | A better chance of capturing a ship | Shop, not always in stock | Needs boarding |
| Repair droids | Can bring your ship back when it's disabled | After the same rescue | Needs disabled ships. Not the same as our repair drones |
| Gravity and hazard protection | Resists gravity, and planets or stars that kill on touch | Effects only | Needs those hazards. Would suit the black hole and neutron star systems |

### Kinds of cloak

Nova's cloak has a switch for each drawback, so several can exist: slow or fast to fade, seen on radar or not, drops the shields or not, ends when hit or not, and drains fuel or shields. An **area cloak** also covers ships flying in formation, which would suit groups of friends.

| Nova's | Drawbacks |
| --- | --- |
| Federation | 15 tons, drops the shields, ends when hit, can't be sold. Stays when changing ship |
| Rebel | 15 tons, drops the shields, but survives being hit |
| Polaris, first version | 1 ton, quick, still on radar, ends when hit, drains 8 shield a second |
| Polaris, second version | 1 ton, off the radar, drains 4 shield a second |
| Wraith | The wiki calls it perfect |

## Missing: makes a ship more your own

| Item | What it does | For us |
| --- | --- | --- |
| Mount Reinforcement (Sigma) | 4 more guns and 2 more turrets, without the space for them | **Ready** on hulls whose model lists more hardpoints than the ship uses. Mounts are saved by position, so older saves need care |
| Mass Expansion, Cargo Expansion | Swap 15 tons of one for 10 of the other | Needs cargo |
| Mass Retool, Cargo Retool | A better swap, 12 for 10, but permanent | Needs cargo |
| Freighter to Warship (Override) | 100 tons of cargo for 85 of outfit space, once | Needs cargo |
| Tune-up packages (Sigma) | One item that does several things: speed, acceleration, turning and fuel, or shield, recharge and sensors | **Ready**, as an outfit can have several effects |
| Hull upgrades (Chrome Valkyrie, Rebel and Pirate Starbridge) | Turns your ship into a better version of the same ship | Needs variants of one hull |
| Paint | Changes the ship's color | **Ready** on your own screen. Others seeing it needs the color sent along |
| Raised limits | Owning one item lets you fit more of another | We allow one of each, so that rule would change first |

## Missing: safety, maps and paperwork

| Item | What it does | For us |
| --- | --- | --- |
| Escape pod | Survives losing the ship | Done, with the Dinghy as the pod |
| Auto-eject | Launches the pod for you. Needs the pod | Ours always launches by itself |
| Fake ID | Wipes your record with one faction, or all. Also wipes a good one | Needs reputation |
| Licenses (heavy weapons, missiles, fighter bays, protective tech, capital ships, capital warships, exotic) | Allows buying a whole class of thing | Needs credits, or can be handed out |
| Forged license | From a shady seller. Some of the forgeries are useless, or a trap | Same |
| Illegal versions | No license needed, but patrols that scan you will mind | Needs scans |
| Cheap reactor, cheap carbon fiber | A bargain that wears out, dies or blows up later | Close to our Damaged and Salvaged weapon editions |

## What makes an item rare

Nova has these as settings on any item. Ours have none of them yet, and they do as much as the effects to make something worth wanting:

- **Stays with you** when you change ship.
- **Can't be sold**, or can be sold anywhere.
- **Hidden** until you've earned it, or shown but not for sale.
- **Only in some places**, by tech level or faction.
- **Not always in stock**, by a chance per day.
- **Illegal** to certain factions.
- **Price or weight that grows with the ship**, so a big ship pays more for the same benefit.
- **Used up on purchase**, for maps, fake IDs and permits.
- **Unlocks other items**, which is all a license is.
- **Taken from a named pilot's ship** when boarded.

## Our own ideas

Not from the EV games. Most are choices about how to play, so they work as rewards without making a ship much stronger.

- **Flight computer:** a key that switches between drifting, dampened and inertialess flight.
- **Course computer:** flies a whole course on its own, jump after jump. Fits beside the nav computer.
- **Dock clearance:** landing from farther out or at a higher speed.
- **Long-range scanner:** shows what's in the next system before jumping there.
- **Gateway pass:** plots courses through gateways, which a course never uses now.
- **Exhaust colors:** goes with paint.
- **Shop card:** a permanent discount. A Nova plug-in, ExtraOutfits, has one at 10%.

## Suggested order

1. "Stays with you" and "hidden until earned", so the ones above can be made rare.
2. Multi-jump and Mount Reinforcement, which touch the server and saved ships.
3. Cloak, jammers and tractor beam, along with combat.
4. Fake IDs, licenses and IFF projectors, along with reputation.
