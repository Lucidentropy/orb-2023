# Orbital Velocity: homage ships

A list of ships from films, TV, comics, toys, art books and games that could get a nod in Orbital Velocity, the way the Fortnight Pigeon does. It's a pool to pick from, not a promise to build them all.

## Rules

- **Keep:** the outline, the proportions, and the one or two colors people remember it by.
- **Leave out:** names, emblems, lettering, faction markings and exact panel layouts. Each ship gets our own name, maker and story.
- **Make it ours:** same detail level, lighting and materials as the rest of the fleet. If a ship is still very well known, borrow its shape loosely or mix it with others.
- **Toys and cartoons:** redraw them as working ships. No studs, stickers, chrome or bright plastic.
- **Fill in `reference`:** when a ship is built, set its `reference` in `codexEdits.json` to what inspired it, as "Planet Express from Futurama". It's a note for us: only admins see it, and the game never mentions it. This is the one place the original's name goes.
- **Before building:** gather several pictures from different angles, as with the Pigeon.

## Reading the tables

- **Class** is a suggested size class (`sizeClasses.ts`).
- **Fit:** **A** sits beside our ships as it is. **B** needs toning down or restyling. **C** would stand out or overlaps a ship we have, so it's a joke, a one-off or a pass.
- **Checked:** **Yes** means its shape and color were checked against pictures. **Partly** means the pictures were small, few or disagreed. **No** means it's written from memory, so look it up first; details may be wrong.

## Built as special ships

Use Tune ship on the development server to fly these ships. Each of the first seventeen has a file of its own (`hallPass.ts` to `hazardPay.ts`, then `doubleLift.ts` to `quill.ts`), re-exported from `vintageShips.ts` and `facetShips.ts` so `ships.ts` finds them as before. Round originals are built from `form` and `drum` slices with low roundness, seams and ribs, so they read as plated rather than inflated. Flat-sided ones use `prismHull` (`prismHull.ts`): a hull through eight-cornered frames, with bands of paint, flat panels, ribs and windows laid on its faces, and `dressed` for wings and fins. Cockpits are sized to the ship's length, so big ships get narrow strips of glass rather than a canopy. The wing hinges, pod pivots and salvage arms are static.

| In game | Reference | Length | Identifying features |
| --- | --- | ---: | --- |
| Hall Pass | Seeker | 102 | White tube with a sloped nose and visor slit, red waist band, ribbed drive section and one big yellow engine |
| Long Weekend | Dark Star | 126 | Flat wedge with a side channel, a small dome near the stern and an open bomb bay |
| Far Shore | Leif Ericson | 276 | Needle nose, long round hull, swept drooping wings with tip pods, dorsal fin and boat bay |
| Paperweight | Comet | 98 | White ball with a yellow eye in dark rings, thin spine, crossbar and three engines on a Y of arms |
| Long Way Home | Odyssey | 882 | Eye-shaped segmented ring with towers at the tips around a sphere with a green window |
| Allotment | Valley Forge | 766 | Six geodesic forest domes around a red lattice spine, white command block aft |
| Lost Property | Earthship Ark | 1540 | A lit spine with a honeycomb of 32 cells either side, each domed above and below |
| High Water | Phoenix | 148 | White fluted cone with a yellow tip and dark collar, four lobes each ending in a bell |
| Hazard Pay | Striped hull paintings | 386 | Fat yellow hull with black checks and chevrons, one tall fin, side drive pods and tow gear |
| Double Lift | Zero-X | 464 | Blue box hull, broad silver bow body with a dark mouth, two pairs of finned wings with pods, tall tail |
| Crossjack | X-Bomber | 268 | Long gray neck, deep hull with brown inlays, four vanes in an X with forward-hooked tips |
| Turnstone | Valkyrie | 234 | Long fish of a gray-green hull, wide windscreen, two drive banks on pylons with whip aerials |
| Brass Tacks | Scorpio | 193 | Low bronze wedge with cream stripes, side channels, raised flight deck and a mast on a stalk |
| Snowline | Minerva | 215 | Blue prow, white hull, red stern band and canted fins |
| Lockbox | Turtle | 184 | White armor slabs in a row with red shoulders, gold hexagons on top and a bridge block |
| Offcut | Toy Box | 158 | Fat quilted capsule, two tanks below, radiator comb, folded arms and a patched hull |
| Quill | Britannia II | 936 | Twin silver blades, a bridge tower between them and a fan of thin vanes at the stern |
| Late Show | Satellite of Love (MST3K) | 244 | Four faceted pressure halls, ribbed tunnel and offset dish in `lateShow.ts` |
| Field Trip | Protostar (*Star Trek: Prodigy*) | 340 | Tiered teardrop saucer, lit spine and two long flattened nacelles with light bars on thin swept pylons in `fieldTrip.ts` |
| Blargh Cube | Borg cube (*Star Trek*) | 420 | A cube layered in dark plates and conduits with green lights, in `homageShips.ts` like the six below |
| The Orb | Death Star (*Star Wars*) | 560 | Gray sphere with a trench around the middle and one large dish |
| Chaperone | V-GINY (*Futurama*) | 440 | Pale teal sphere crusted with machinery, eight stub cones, a blank name plate and a dish tower |
| Extra Wing | X-wing (*Star Wars*) | 54 | Long nose, four engines and gun-tipped wings, with a third pair of wings added |
| Toe Stubber | TIE bomber (*Star Wars*) | 40 | Two pods side by side between bent dark panels |
| Toe Fighter | TIE fighter (*Star Wars*) | 30 | A ball cockpit with a spoked window between two tall, flat six-sided panels |
| Toe Biter | TIE interceptor (*Star Wars*) | 34 | The same ball between panels cut into four blades that point ahead like open jaws, a gun at each tip |
| Spring Clean | Mega Maid (*Spaceballs*) | 700 | A maid lying flat, head first: cap, apron bow, pleated skirt, and a vacuum held out ahead with its canister at her side |
| Giant Space Robot | Giant robots of mecha anime | 300 | A white, blue, red and yellow robot flying head first, with a rifle, a shield and a winged pack |
| Maiden Voyage | Titanic (*Futurama*) | 880 | An ocean liner in space: dark hull with a gold line, a wooden deck, white decks under a glass dome, teal lights, four short raked yellow funnels with violet hoops floating over them, a raked bow with a big lamp and swept vanes on each side, and at the stern a ballast ball on a stalk each side, swept fins and three engines set out behind the transom so they show from above |
| Reprieve | Liberator from Blake’s 7 | 518 | Three needle pods around a white spindle and emerald stern |
| Sun Streak | Fireball XL5 | 127 | Silver rocket with blue bands and scarlet and yellow fins |
| Last Watch | Gunstar from The Last Starfighter | 71 | Four outboard drives, gunner station and swept armored shoulders |
| Skylark | Star Bird from Milton Bradley | 69 | Red visor, narrow white neck and a forked gray tail |
| Long Exposure | Pilgrim Observer from MPC | 454 | Three radial habitat arms, exposed reactor and solar panels |
| Cleft | Nadesico from Martian Successor Nadesico | 818 | Two long white bow blades, crimson tips and a recessed central battery |
| Driftwood | USS Palomino from The Black Hole | 144 | Stacked silver drums, dark observation belt and three outriggers |
| Dawn Wheel | Zarya from Moscow-Cassiopeia | 412 | Three blue pressure tubes behind a red-banded spoked wheel |
| Night Dial | Orion from Raumpatrouille | 242 | Stepped silver disc, dark rim, radial hatches and crystal mast |
| Rock Auger | Gohten from The War in Space | 483 | Turning spiral drill, red keel and paired broadside batteries |
| Switchback | Swift from Space: 1999 | 122 | White command module, twin dorsal tanks and four folding struts |
| Afterlight | Altares from The Day After Tomorrow | 294 | Blue tanks, framed solar arrays and engines on pylons |
| Red Kite | Starwolf from Starcom | 64 | White delta, black visor and scarlet wing pods |
| Iron Squall | Tornado Gunship from Starcom | 101 | Teal slab armor, dark center and open missile racks |
| Piggyback | Orbital Transport from Estes | 139 | White carrier rocket, red twin fins and a dorsal return glider |
| Blue Sound | Blue Noah from Space Carrier Blue Noah | 944 | Blue naval flight deck, yellow bow ducts and a deep red keel |
| Rose Arc | Lovely Angel from Dirty Pair | 112 | Rose saucer, drooping wings, blue tips and a ventral pod |
| Cinnabar | Nell from Battle Beyond the Stars | 108 | Rust-orange hull with twin low lobes, high open-frame wings and three drives in a triangle |

Reprieve through Dawn Wheel share `campaignParts.ts`. The main shell uses one continuous skin per drum. Plates, vents and conduit clips are close-up geometry. Long Exposure rotates its three habitat arms together and Dawn Wheel rotates the forward wheel. Include both assemblies with `atRest` when measuring triangle counts.

## First picks

Strong outlines, good fit, and different from what we already have.

| Ship | Why | Working name | Class |
| --- | --- | --- | --- |
| Seeker (*Space Academy*) | Simple, chunky white shuttle that nobody else pays homage to | Hall Pass | Light |
| Dark Star (*Dark Star*) | One flat, pointed wedge; quick to build | Long Weekend | Light |
| Sanitation cruiser (*Quark*) | A garbage ship gives us a job and a joke | Bin Day | Medium |
| Leif Ericson (AMT model kit) | Long neck, belly hangar, swept tail; a proper lost classic | Far Shore | Medium |
| Comet (*Captain Future*) | A ball on a spine with three arms, unlike anything in our fleet | Paperweight | Light |
| Odyssey (*Ulysses 31*) | A huge eye-shaped ring with a sphere at its center | Long Way Home | Capital |
| Valley Forge (*Silent Running*) | Garden domes on a girder spine | Allotment | Capital |
| Earthship Ark (*The Starlost*) | Dozens of domes joined by tubes; could drift as a derelict | Lost Property | Supercapital |
| Striped hulls (Chris Foss paintings) | Fat hulls in bold stripes; could be a whole maker | Wasp Works (maker) | Any |
| Kuun-Lan (*Homeworld: Cataclysm*) | Lopsided mining ship with a hammer head | Nightshift | Heavy |
| Eluder (*Star Control 2*) | A ball with smaller balls on rods, unlike anything in our fleet | Cold Feet | Light |
| Galaxy (*Wing Commander: Privateer*) | A trader's ship through and through, easy to know by its four engine arms | Second Mortgage | Medium |
| Manticore (*EV Nova*) | A big ship with an unusual front: a giant spoked drum | Rolling Pin | Capital |

## Film and TV, 1950s to 1970s

| Ship | From | Shape and color to keep | Class | Fit | Checked |
| --- | --- | --- | --- | --- | --- |
| Kosmokrator | *First Spaceship on Venus*, 1960 | Tall central spire with three slim rocket pods around it on swept wings | Medium | B | Partly, posters only |
| Ikarie XB-1 | *Ikarie XB-1*, 1963 | Low, flat hull with domes and a lattice mast; pictures disagree on the rest | Heavy | B | Partly |
| Phoenix | *Doppelgänger*, 1969 | Fat white ribbed cone with slim boosters strapped around it | Light | A | Yes |
| Moon 02 | *Moon Zero Two*, 1969 | Bare moon ferry: open frame, legs and a round cabin | Small craft | A | Partly |
| Valley Forge | *Silent Running*, 1972 | Long red and white girder spine with a cluster of green glass domes at one end | Capital | A | Yes |
| Earthship Ark | *The Starlost*, 1973 | Dozens of domes in rows, joined by tubes | Supercapital | A | Yes |
| Zarya | *Moscow-Cassiopeia*, 1974 | Three blue cylinders in a cluster with a ring wheel at the front and red accents | Heavy | A | Partly, fan renders |
| Dark Star | *Dark Star*, 1974 | Flat white wedge like a surfboard, blunt stern, bomb bay underneath | Light | A | Yes |
| Seeker | *Space Academy*, 1977 | White, blunt sloped nose with dark windows, red band at the waist, swept tail fin, one big yellow engine | Light | A | Yes |
| Sanitation cruiser | *Quark*, 1977 | Pale gray-green cigar with a slim engine on each side and grabber arms underneath | Medium | A | Yes |
| Liabe | *Message from Space*, 1978 | Stocky white ship with big drum pods and small fighters docked on it | Medium | A | Yes |
| Galaxy Runner | *Message from Space*, 1978 | White, slim beaked nose, long swept wings held high | Small craft | A | Yes |
| Emeralida | *Message from Space*, 1978 | Sailing galleon in space | Light | C, we have the Fairwind | Yes |
| Murray Leinster | *Starcrash*, 1978 | Long gray hull covered in pipes, narrowing to a spike | Heavy | B | Yes |
| Liberator | *Blake's 7*, 1978 | White central hull, three spiked pods on arms, glowing green ball at the stern | Heavy | B, known to fans | Yes |
| Palomino | *The Black Hole*, 1979 | Silver stacked drums with a dark window band, standing on legs | Light | A | Yes |
| Jupiter ship | *Conquest of Space*, 1955 | White winged rocket beside a spoked wheel station | Medium | B | No |
| Orbit Jet | *Rocky Jones, Space Ranger*, 1954 | Silver needle rocket with three tail fins | Light | B | No |
| Metaluna saucer | *This Island Earth*, 1955 | Smooth, thick silver saucer with a raised rim | Medium | B | No |
| JX-1 Hawk | *Gorath*, 1962 | Slim white and silver rocket with ringed boosters | Medium | B | No |
| Argos | *Planet of the Vampires*, 1965 | Dark horseshoe hull that stands on thick legs | Heavy | A | No |
| Zero-X | *Thunderbirds Are Go*, 1966 | Long body that splits into a nose craft and two lifting wings | Heavy | A | No |
| Fireball XL5 | *Fireball XL5*, 1962 | Silver rocket, yellow and red tail fins, blue bands, nose that detaches | Light | B | Yes |

## Film and TV, 1980s onward

| Ship | From | Shape and color to keep | Class | Fit | Checked |
| --- | --- | --- | --- | --- | --- |
| X-Bomber | *Star Fleet*, 1980 | Tan-white, long neck, folding wings, blunt tail | Medium | A | Yes |
| Spacehawk | *Terrahawks*, 1983 | Long gray hull with orange rings and a big engine block | Heavy | A | Yes |
| Pirate ship | *The Ice Pirates*, 1984 | Boxy cross, blunt at every end | Light | A | Partly |
| Third Planet saucer | *The Mystery of the Third Planet*, 1981 | Open saucer in orange and yellow stripes | Small craft | B | Yes |
| Earth Star Voyager | *Earth Star Voyager*, 1988 | Long white hull with separate modules and big engines | Capital | A | No |
| Gunstar | *The Last Starfighter*, 1984 | Pale, wide fighter with four big engine blocks and a gunner's ball | Small craft | B | No |
| Lexx | *Lexx*, 1997 | Giant wingless dragonfly in brown and green | Supercapital | C, too alive | No |
| Valkyrie | *Titan A.E.*, 2000 | Worn gray-green freighter with a long nose and engines that swing | Medium | A | No |
| Resolute | *Exosquad*, 1993 | Long blue-gray carrier with launch bays along its sides | Capital | A | No |
| Ranger One | *The Adventures of the Galaxy Rangers*, 1986 | Sleek white ship with blue trim | Light | A | No |
| Protector | *Galaxy Quest*, 1999 | Rounded white hull with a wide, swept tail | Heavy | C, too close to its own parody | No |
| Scorpio | *Blake's 7*, 1981 | Drab wedge freighter with a stubby body | Medium | A | No |

## Anime

| Ship | From | Shape and color to keep | Class | Fit | Checked |
| --- | --- | --- | --- | --- | --- |
| Comet | *Captain Future*, 1978 | White ball with an eye-like window and a red stripe, long thin spine, three engines on arms | Light | A | Yes |
| Odyssey | *Ulysses 31*, 1981 | Silver ring shaped like an eye, spokes, a sphere in the middle and a tower at each end | Capital | A | Yes |
| Turtle | *Space Cobra*, 1982 | Squat, angular shell of white and gray slabs | Medium | A | Yes |
| Minerva | *Crusher Joe*, 1983 | Slim white hull, blue nose, red ring near the stern, canted fins | Medium | A | Yes |
| Britannia II | *Lensman*, 1984 | Long silver blade with a spray of spines at the stern | Capital | A | Yes |
| Soyokaze | *Irresponsible Captain Tylor*, 1993 | Old, tired destroyer in blue-gray | Heavy | A | No |
| Outlaw Star | *Outlaw Star*, 1998 | Slim red and white hull with folding arms | Light | B | No |
| Nadesico | *Martian Successor Nadesico*, 1996 | White, two long prongs forward and one hull behind | Capital | B | No |
| Ryvius | *Infinite Ryvius*, 1999 | Dark hull wrapped around a hidden inner ship | Capital | A | No |
| Soul fleet cruiser | *Crest of the Stars*, 1999 | Smooth, pale, lens-shaped hull with almost no detail | Heavy | B | No |
| Toy Box | *Planetes*, 2003 | Shabby debris collector: boxy, patched, with arms | Medium | A | No |

## Comics and book art

| Ship | From | Shape and color to keep | Class | Fit | Checked |
| --- | --- | --- | --- | --- | --- |
| Anastasia | *Dan Dare*, 1950s | Rounded silver-blue body with a glass nose, short wings and a tail | Light | B | Yes |
| Astroship XB982 | *Valérian and Laureline*, 1970s | Thick, rounded saucer with a forked front | Medium | C, close to the Pigeon | Partly |
| Vinean ship | *Yoko Tsuno*, 1970s | Pale gold, long and pointed, engines in a cluster | Medium | A | Partly |
| Green-nosed cruiser | *Spacecraft 2000 to 2100 AD*, 1978 | Long blue-gray barrel, green glass nose, red fittings, yellow escorts | Heavy | A | Yes |
| Checkered rocket | *Spacecraft 2000 to 2100 AD*, 1978 | Stubby rocket in orange and white checks | Light | A | Yes |
| Spotted fighter | *Spacecraft 2000 to 2100 AD*, 1978 | Yellow teardrop with black patches | Small craft | A | Yes |
| Stepped liner | *Spacecraft 2000 to 2100 AD*, 1978 | White and violet passenger ship with decks like a wedding cake laid flat | Capital | A | Yes |
| Striped hulls | Chris Foss, 1970s | Fat, rounded hulls in yellow and black stripes, small windows, odd fins | Any | A | Yes |
| Checkered hauler | Chris Foss, 1970s | Blocky ship in red and white checks | Heavy | A | Yes |
| Crab lifter | Chris Foss, 1970s | Orange, squat, with claw-like front arms | Medium | A | Yes |
| Peter Elson ships | Book covers, 1970s and 80s | Long, colorful hulls with fins, domes and bold bands | Any | A | No |
| Free trader | *Traveller* RPG, 1977 | White, flat, rounded wedge with a red stripe and engines tucked in the stern | Light | A | Yes |
| Scout | *Traveller* RPG, 1977 | Plain, sharp arrowhead | Small craft | A | Yes |

## Toys and model kits

| Ship | From | Shape and color to keep | Class | Fit | Checked |
| --- | --- | --- | --- | --- | --- |
| Leif Ericson | AMT model kit, 1968 or 69 | White, long neck, open hangar in the belly, wide swept tail with an engine at each tip | Medium | A | Yes |
| Star Bird | Milton Bradley, 1978 | White, wedge cockpit in dark red glass, thin neck, gray fins at the back | Small craft | A | Yes |
| Battle Force ship | Manta Force, 1980s | Broad white manta ray, blue around the windscreen and underside | Medium | A | Yes |
| Red Venom | Manta Force, 1980s | Black arrowhead with red claws; suits the pirates | Medium | A | Yes |
| Hornetroid | Micronauts, 1979 | Black and red mechanical wasp with violet wings | Small craft | C, too much of a bug | Yes |
| Starship Vega | Estes model rocket | Slim white rocket with side pods | Light | B | Partly |
| Pilgrim Observer | MPC model kit, 1970 | Realistic white ship with three long arms that spin | Heavy | A | No |
| Interplanetary UFO | AMT model kit, 1968 | Smooth flat saucer with a tall bubble | Light | B | No |

## Forgotten games

| Ship | From | Shape and color to keep | Class | Fit | Checked |
| --- | --- | --- | --- | --- | --- |
| Moths | *Hardwar*, 1998 | Fat, insect-like flying trucks in worn, bright paint | Small craft | A | Yes |
| Corvette | *Independence War 2*, 2001 | Dark, compact body with a cluster of arms and thrusters | Light | A | Partly |
| Dreadnaught | *Independence War*, 1997 | Long, plain gray warship with a detachable command section | Heavy | A | No |
| Angelwing | *Nexus: The Jupiter Incident*, 2004 | Long gray-green hull with layered plates and a split tail | Heavy | A | Yes |
| League capital ship | *Colony Wars*, 1997 | Dark, arched hull with a line of lights and yellow marks | Capital | A | Partly |
| Pronged battleship | *Infinite Space*, 2009 | Pale hull ending in several long parallel prongs | Capital | A | Yes |
| Tarsus | *Wing Commander: Privateer*, 1993 | Long gray brick with a sloped, blunt nose and engines along its sides, ugly on purpose | Light | A | Yes |
| Galaxy | *Wing Commander: Privateer*, 1993 | Small gray body, long neck with a small cockpit, engine pods out on four arms | Medium | A | Yes |
| Mako | *Tachyon: The Fringe*, 2000 | Small, rough fighter from the frontier | Small craft | A | No |
| Starbridge | *Escape Velocity*, 1996 | Broad, plated shield shape with a rounded front, as in *EV Nova*; the 1996 one may differ | Light | A | Partly, fan models |
| Vic Viper | *Gradius*, 1985 | White, two long prongs forward, blue trim | Small craft | B, known to fans | Yes |
| R-9 | *R-Type*, 1987 | White, big glass cockpit, one round engine, orb held in front | Small craft | B, known to fans | No |
| Boron ships | *X* series, 1999 | Smooth green hulls like sea animals | Medium | B | Partly |
| Frontier cruisers | *Conquest: Frontier Wars*, 2001 | Stubby gray human warships | Heavy | A | No |

## Trading and exploring games of EV's era

Ships from the games in `orbital-velocity-mechanics.md` and their neighbors. "Fan models" means the shape was checked on fan remakes, not the game's own art.

| Ship | From | Shape and color to keep | Class | Fit | Checked |
| --- | --- | --- | --- | --- | --- |
| Fury | *Star Control 2*, 1992 | Slim silver rocket with three pairs of striped blue wings, like an insect | Light | A | Yes |
| Earthling Cruiser | *Star Control*, 1990 | White teardrop head with a blue window, thin spine, four side pods | Heavy | A | Yes |
| Precursor flagship | *Star Control 2*, 1992 | Blue segmented spine in an open frame, a long pod down each side | Capital | A | Yes |
| Torch | *Star Control 2*, 1992 | Gray, skull-like hull between four glowing globes | Light | B | Yes |
| Nemesis | *Star Control 2*, 1992 | Blue crescent wings swept back around a round turret | Medium | A | Yes |
| Terminator | *Star Control*, 1990 | Wide blue wing with a gun pod at each tip | Medium | A | Yes |
| Jugger | *Star Control 2*, 1992 | Dark cage around a glowing red core | Heavy | A | Yes |
| Melnorme Trader | *Star Control 2*, 1992 | Gray banded sphere covered in antennas; suits a trader in information | Heavy | A | Yes |
| Mauler | *Star Control 2*, 1992 | One huge cannon with an engine on the end | Medium | A | Yes |
| Podship | *Star Control*, 1990 | Ball of cracked, glowing lava | Medium | C, too alive | Yes |
| Slylandro Probe | *Star Control 2*, 1992 | Red balls on a thin cross, wrapped in lightning | Small craft | C, mostly an effect | Yes |
| Centurion | *Wing Commander: Privateer*, 1993 | Gray arrowhead with two big engines on its back | Light | A | Yes |
| Orion | *Wing Commander: Privateer*, 1993 | Heavy gray body with a wide, low cockpit and two engines on each side | Medium | A | Yes |
| Asp | *Elite*, 1984 | Flat, faceted hull, six-sided from above | Light | A | Yes |
| Fer-de-Lance | *Elite*, 1984 | Long, sharp spearhead with bold stripes; a rich pilot's ship | Light | A | Yes |
| Thargoid | *Elite*, 1984 | Flat eight-sided saucer that launches small drones | Heavy | B | Yes |
| Sabre | *Freelancer*, 2003 | Blue-gray needle nose over an open, angular ring of wings | Small craft | A | Yes |
| Eagle | *Freelancer*, 2003 | Tan, egg-shaped nose with forward-swept wings | Small craft | A | Yes |
| Titan | *Freelancer*, 2003 | Rusty brown, four blades in a cross | Small craft | A | Yes |
| Dromedary | *Freelancer*, 2003 | Blue-gray freighter with a humped back and pods underneath | Light | A | Yes |
| Manticore | *EV Nova*, 2002 | Giant drum with a spoked front face, machinery trailing behind | Capital | A | Partly, fan models |
| Thunderhead | *EV Nova*, 2002 | Two long gun pods joined by a small body | Small craft | A | Partly, fan models |
| Leviathan | *EV Nova*, 2002 | Fat, ribbed cylinder | Capital | A | Partly, fan models |
| Crescent Warship | *EV Override*, 1998 | No picture found yet | Heavy | A | No |

## Notable ships from space games

These turn up on nearly every comparison chart, and players will recognize them. Borrow the outline loosely and use our own colors and details.

| Ship | From | Shape and color to keep | Class | Fit | Checked |
| --- | --- | --- | --- | --- | --- |
| Mothership | *Homeworld*, 1999 | Tall, curved hull that flies upright, gray with rust and yellow panels | Supercapital | A | Yes |
| Kuun-Lan | *Homeworld: Cataclysm*, 2000 | Lopsided hammer in blue or orange, chevrons, green-lit bay | Heavy | A | Yes |
| Resource collector | *Homeworld*, 1999 | Yellow and gray slab with an open mouth | Medium | A | Yes |
| Needleship | *Homeworld*, 1999 | Enormous thin spindle | Supercapital | A | No |
| Rifter | *EVE Online*, 2003 | Rusty, uneven, with long blades of scrap metal | Light | A | Yes |
| Megathron (built as the Nutcracker, an ordinary ship) | *EVE Online*, 2003 | Heavy gray-green hull with a split, open jaw | Heavy | A | Yes |
| Machariel | *EVE Online*, 2003 | Long, hunched, dark hull with a hooked nose | Heavy | A | Yes |
| Avatar | *EVE Online*, 2005 | Bronze dome on a thick stalk, like a mushroom on its side | Supercapital | B | Yes |
| Colossus | *FreeSpace 2*, 1999 | Dark green, thick forward body, narrow waist and heavy stern | Supercapital | A | Yes |
| Sathanas | *FreeSpace 2*, 1999 | Black and red hull with four long, curved claws forward | Supercapital | B | Yes |
| Orion destroyer | *FreeSpace*, 1998 | Long, blocky brown-gray warship | Capital | A | Yes |
| Pillar of Autumn | *Halo*, 2001 | Brown-gray, shaped like a rifle, flat sides and a heavy stern | Capital | A | Yes |
| Covenant cruiser | *Halo*, 2001 | Smooth violet hull with a bulb head and a wide tail | Capital | B | Yes |
| Destiny Ascension | *Mass Effect*, 2007 | Four blue-violet arms in a cross around an open center | Supercapital | A | Yes |
| Normandy | *Mass Effect*, 2007 | White and black dart, engines on swept wings | Medium | C, too well known | No |
| Ishimura | *Dead Space*, 2008 | Dark ribs along a long body, engine block behind; a planet miner | Supercapital | A | Yes |
| Battlecruiser | *StarCraft*, 1998 | Hammer head on a long neck, wide engine block | Capital | B | Yes |
| Carrier | *StarCraft*, 1998 | Gold curved shell around a blue glow | Capital | B | Yes |
| Marza Dreadnought | *Sins of a Solar Empire*, 2008 | Dark, layered slab with guns along the sides | Capital | A | Yes |
| Eradica | *Sins of a Solar Empire*, 2012 | Pale blue figure with long blades like wings | Supercapital | C, too fantastical | Yes |
| Dreadnought | *Star Control*, 1990 | Green, broad blocky head, thick body, a long pod on a pylon at each side | Heavy | A | Yes |
| Eluder | *Star Control 2*, 1992 | Faceted red ball with five smaller colored balls on rods; paint them as worn fuel tanks | Light | A | Yes |
| Cobra Mk III | *Elite*, 1984 | Flat, wide wedge with plain facets | Light | A | Yes |
| Anaconda | *Elite*, 1984 | Long, sharp, faceted hull | Capital | A | No |
| Kestrel | *FTL*, 2012 | Light gray with orange stripes, blunt nose, two side blocks | Medium | A | Yes |
| Anubis | *Freelancer*, 2003 | Dark, bird-like fighter with raised, bent wings | Small craft | A | Yes |
| Train freighter | *Freelancer*, 2003 | Tug pulling a string of yellow cargo sections | Capital | A | Partly |
| Ralari destroyer | *Wing Commander*, 1990 | Orange and gray, pointed, with forward spikes | Heavy | A | Yes |
| Hiigaran carrier | *Homeworld 2*, 2003 | Broad blue-gray slab with a launch deck through it | Capital | A | No |

## From the size comparison chart

Hard-surfaced ships from Dirk Loechel's chart (linked under "Where to look next") that aren't listed above. The chart shows each ship from the side only, so "Partly" here means the other angles still need looking up. Most of the chart was passed over: nearly all of Star Wars and the main Star Trek ships are too well known, the Warhammer 40,000 cathedral ships and the pyramid ships are too odd a style, and many of the rest look grown, not built.

| Ship | From | Shape and color to keep | Class | Fit | Checked |
| --- | --- | --- | --- | --- | --- |
| Cygnus | *The Black Hole*, 1979 | Long glass-and-girder lattice lit from inside, with a tower amidships | Capital | A | Partly |
| Icarus II | *Sunshine*, 2007 | Huge gold shield disc flown face-first, thin truss ship hiding behind it | Heavy | A | Partly |
| Bebop | *Cowboy Bebop*, 1998 | Squat blue-gray trawler, flat landing deck forward, bridge tower, spinning ring | Light | B, known to fans | Partly |
| JumpShip | *BattleTech*, 1984 | Thin needle with a bulb bow and egg-shaped dropships docked on collars | Heavy | A | Partly |
| Omega destroyer | *Babylon 5*, 1994 | Gray girder hull with a boxy rotating section in the middle | Capital | A | Partly |
| Tohoku cruiser | *Firefly*, 2002 | Cluster of towers like a flying skyline, taller than it is long | Capital | B | Partly |
| Titan | *Titan A.E.*, 2000 | Bronze sphere ringed by fat cylinder tanks; pairs with the Turnstone | Capital | A | Partly |
| Alliance battleship | *Legend of the Galactic Heroes*, 1988 | Long olive-green box, guns on the blunt bow face, engine block behind | Heavy | A | Partly |
| Ship of the wall | Honorverse novels, 1993 | White spindle with a flared hammerhead at each end and banded rings | Capital | A | Partly |
| Albatross freighter | *X3: Reunion*, 2005 | Teal-gray blocks stacked in tiers; a merchant race's hauler | Heavy | A | Partly |
| Heighliner | *Dune*, 1984 | Enormous plain dark tube with a ribbed collar | Supercapital | A | Partly |
| Red Dwarf | *Red Dwarf*, 1988 | Long red brick with a scoop under the bow; a mining ship | Supercapital | B, well known | Partly |
| Nostromo | *Alien*, 1979 | Small tug towing a huge refinery topped with spires | Capital | B, well known | Partly |
| Malon freighter | *Star Trek: Voyager*, 1998 | Brown waste hauler with ball tanks; pairs with Bin Day | Heavy | A | Partly |
| Iteron | *EVE Online*, 2003 | Hauler built as a row of matching segments | Medium | A | Partly |
| Jupitris | *Zeta Gundam*, 1985 | Two-kilometer helium tanker with clustered tanks | Supercapital | A | Partly |
| Leonov | *2010*, 1984 | Truss with a spinning section and engines on arms | Medium | A, pick this or the Venture Star | Partly |
| Venture Star | *Avatar*, 2009 | Long truss pulled by engines on forward arms, shield at the stern | Capital | A, pick this or the Leonov | Partly |
| Sulaco | *Aliens*, 1986 | Gunmetal hull shaped like a rifle, antennas forward | Heavy | B, close to the Pillar of Autumn | Partly |
| Daedalus | *Stargate*, 2004 | Gray blocky cruiser with a hangar pod on each side | Heavy | A | Partly |
| Bengal carrier | *Wing Commander*, 1990 | Gray-green carrier with a long flight deck | Capital | A | Partly |
| Rodger Young | *Starship Troopers*, 1997 | Gray hull with a forward tower and a bulbous engine cluster | Heavy | A | Partly |
| Naglfar | *EVE Online*, 2003 | Rusty tower of a warship that flies upright | Capital | A | Partly |
| Turanic Raider carrier | *Homeworld*, 1999 | Rakish red-brown hull with spikes; suits the pirates | Heavy | A | Partly |
| Python | *X3: Reunion*, 2005 | Red-brown hull with long forward prongs; suits the pirates | Heavy | A | Partly |
| Zephyr | *Battlestar Galactica*, 2003 | Passenger spindle through one big ring | Heavy | B, close to the Long Way Home | Partly |
| D'Kyr | *Star Trek: Enterprise*, 2001 | Needle hull through a ring | Medium | B, close to the Long Way Home | Partly |
| Liveship | *Mass Effect 3*, 2012 | Large sphere on an arm with a ring; a farm ship | Supercapital | A | Partly |
| Varro generation ship | *Star Trek: Voyager*, 1999 | Nine-kilometer chain of linked pods | Supercapital | A | Partly |

## Where they could turn up

- **Rare traffic:** a named pilot flies through in one, like Shortcut Cass in the Pigeon.
- **Derelicts:** the Ark, the Valley Forge, the Odyssey and the Cygnus suit an old ship found drifting.
- **Pirates:** Red Venom, the Rifter, the Turanic Raider carrier and the pirate ship from *The Ice Pirates* suit the Jawbone's company.
- **A maker of its own:** the striped and checkered painted ships share enough to be one shipyard's catalog.

## Where to look next

- Dirk Loechel's [size comparison chart](https://www.deviantart.com/dirkloechel/art/Size-Comparison---Science-Fiction-Spaceships-398790051), the best known one.
- Moreorlesser's charts of [small craft](https://www.deviantart.com/moreorlesser/art/Small-Spacecraft-Size-Comparison-980471696) and [ships from 50 to 1,000 meters](https://www.deviantart.com/moreorlesser/art/Spaceship-Size-Comparison-%2850-meters---1000meters%29-1079104568), which cover far more obscure series. Open them full size to read the labels.
- [Fantastic Plastic](https://fantastic-plastic.com/), a catalog of kits of forgotten ships.
- [Starship Modeler](https://starshipmodeler.com/other/otrintro.htm), for builds photographed from several angles.
- Wikipedia's [list of fictional spacecraft](https://en.wikipedia.org/wiki/List_of_fictional_spacecraft).
