import type { ShipClassId } from '$lib/types/orbitalVelocity';

/**
 * What each ordinary ship should look and feel like, in a sentence, to steer its model as it's
 * reworked. The game never imports this, which keeps it out of what visitors download. Special ships
 * and escorts have none.
 */
export const SHIP_IDENTITIES: Partial<Record<ShipClassId, string>> = {
	shuttle:
		'A used cargo van that flies: a square box with a two-seat cab, a sliding door from another van, a loaded roof rack, back doors with a step, and an engine bolted to each side. Hyper practical, a bit scuffed, and somebody’s first ship.',
	'tide-hop': 'A harbor catamaran with a raised two-seat wheelhouse, pale sponsons, exposed braces and long skids.',
	foldwing: 'A low commuter wedge with a raked canopy, thin swept shoulders and recessed slot drives.',
	clinker: 'A foundry runabout with an offset cab, exposed cargo cassette and a heavy striped loading bumper.',
	scout:
		'A one-seat runabout with nothing to spare: a glass ball of a cab with a bunk, lockers and a telescope around the seat, an open frame, four round fuel tanks (one of them off another ship), a dish on a post, landing skids and an engine far too big for it. Small, cheap and quick, and nothing like an airplane.',
	courier:
		'A plain, practical delivery ship: a blunt cab with a wide windscreen and two headlights, a square hold behind it, and a long row of parcel lockers built into each side with one mismatched orange door. No wings and no fins.',
	fighter:
		'The fastest navy dogfighter: two engine pods nearly as big as the rest of it, a third engine on its back, stubby forward-swept wings with a gun on each tip and a needle of a nose. All engine and no armor.',
	'heavy-fighter':
		'A brutish twin-boom fighter, the cockpit wedged between two fat engines that each have three barrels through the middle, the outer two turned out to fire a fan. A blue coil glows behind the seat.',
	gunboat:
		'A wide flying wing with a gun pod on each tip, a bomb tube for a nose and a violet light held in five claws on its back, which keeps others from jumping. Racks of mines sit beside the engines.',
	miner:
		'An industrial grinder with a ship attached: a huge toothed intake drum up front, hoppers and gravel tanks behind, dusty and dented work paint.',
	'light-freighter':
		'A compact workhorse hauler with a central keel and boxy cargo pods clamped along it, plain plates and visible bolts.',
	kestrel:
		'An elite hunter in dark brushed steel, after the one in Escape Velocity: a smooth pod of a bridge with a red slit down each side on a long thin neck, and a round stern with three long straight-edged wings, two low ones that reach forward to a gun on each tip and a tall tail that leans back. Two Windhovers launch from the stern.',
	lighter:
		'A harbor freight lighter: a small pressure cabin and two tall drives straddling an open cradle that holds one detachable cargo block, pale shell over dark frame.',
	moth: 'Two long, pale pressure bottles strapped side by side ahead of a tiny tug, joined by an open dark truss with the pilot peering through the gap.',
	puffin:
		'A stubby, cheerful fishing boat with an orange nose, two long outriggers, a net on a big drum under a stern gantry and fish hatches in the deck, pale with a blue drive band.',
	clipper:
		'A sleek silver trader that sits like a jet: a dark blue canopy up front, wide sickle wings with a broad blue stripe, upright wingtips and one big engine with a scorched copper tail.',
	'blockade-runner':
		'A rounded, lathe-smooth smuggler in near black, with a band of gold cockpit glass around its nose, wings that angle down and four big engines with steel-ringed intakes for leaving early.',
	corvette:
		'A small, scrappy warship with a hammerhead bow and a glass visor across it, a blue and a thin red stripe, armored casemates down both sides, a little bridge and a gun at each end of the hammer.',
	lancet:
		'One very long rail gun with a ship built around it: a slender spine, the cockpit perched over the breech and stabilizing fans in the shoulders.',
	parallax:
		'A small telescope with a ship attached: a big dish of gold six-sided mirrors on a stack of foil sunshields, a short cabin for three up front, a sensor ball out on a long boom each side, and the engines kept well behind the foil.',
	nacre:
		'An explorer built around five pearl-like sensor balls in hoops: the largest held in an open shell at the bow, the rest in a lit trench along its back, with foil-wrapped drives and radiator wings, pale and watchful.',
	petrel:
		'A mid-size passenger ship: a long white cabin with framed windows and a garden under a glass roof along its back, twin intakes on its shoulders, wide wings and a broad tail stabilizer.',
	excursion:
		'A small cruise ship: a long white tube with a tapered nose full of framed navy windows, a glass hall with two pools joined on by open trusses, and a big wheel of lit cabins that turns around the hull ahead of its engines.',
	belvedere:
		'A twin-hulled cruise ship: two long, thin white hulls of lit cabins in sections joined by open trusses, with a straight glass hall full of lodges and trees between them and a glazed nose at its front.',
	liner:
		'A big, stately luxury cruise ship in white with a tapered nose of navy glass, a stepped bridge behind it, decks of lit windows, fine gold scrollwork, a small town under a long glass roof, and four open-fronted pods with gold bands around one enormous engine.',
	tanker:
		'A long central pipe threaded through rings of round pressure tanks, with a faceted stern, three shrouded engines and radiator fins: hazardous and careful.',
	'heavy-freighter':
		'A huge, slow hauler: a long open ribcage of frames packed with stacks of real-sized containers, a loading crane on top and a small cab at the front.',
	magpie:
		'A car factory’s robot bay turned loose on dead ships: an open deck between two heavy beams, big orange arms with claws standing along both sides and reaching over the bow, half a hull held up in the middle, rollers behind it, and bins of neatly pressed scrap down to a boxy stern with a tow hook.',
	grizzly:
		'A quarry machine that happens to fly: a toothed bucket under a gantry of cutting lasers, sloping bars that sort the rock, spiked rollers, and six open bins of ore down the sides of a belt, with the cab stuck on one corner and a crane on the other.',
	pathfinder:
		'A long-range explorer built around a giant antenna ring the size of a house, lit in ice blue and edged with a crown of aerials, with a compact habitat hull through its middle, precise and curious.',
	destroyer:
		'A blunt navy gun platform: four long parallel gun barrels with a reactor and a crew section bolted behind them, all business.',
	'bulk-hauler':
		'A line of enormous pressurized rings strung along one spine, each big enough to get lost in, with a tiny crew section at the small end.',
	longhaul:
		'A long, black armed freighter with a sloped split nose, seven cargo bays with big doors along its back, gun decks down each side and its engines set into an armored recess.',
	battlecruiser:
		'The patrol fleet’s largest ship, fast and mostly engine: a hooked prow with a dark visor, two rows of pale armored blocks along a bare spine, blue and thin red patrol stripes, and a massive drive block with a bridge and a light bar on top.',
	cruiser:
		'A long grey wedge of a line warship, covered in turrets, with stepped decks and a bridge tower, the kind of ship others make way for.',
	sounding:
		'A science and survey cruiser with a deep scanner of glowing rings running down its axis and two outriggers carrying the drives clear of the instrument bay.',
	perennial:
		'An experimental colony ship the size of a town, meant for trips that take lifetimes: a shield of six-sided plates at the bow, six glasshouses full of trees along an open spine, a turning drum with three green valleys behind glass, and a ring of coils around the engines.',
	waybill:
		'A container train: four tractor pods at the front pulling a long row of sealed cassettes that unload sideways, practical and railway-like.',
	hinterland:
		'A ship that keeps planets fed, wide and flat like a clam: two broad cream hulls with a lit gap between them full of shelved containers, a bow split into two prongs around an open dock, a deep slot down its back with a line of landers that each hold an enormous drum, open holds of stacked containers on both shoulders under two orange cranes as wide as the ship, silos, a tall stepped bridge at the stern, and two finned engine houses around one giant bell.',
	vise:
		'A foundry’s tongs grown to the size of a street: two long ochre jaws on hinge pins as thick as houses, clamped around five enormous cast vaults, two of them still glowing, with a humped body, a bridge sunk between two hoods that look out over the load, and radiator blades on its back.',
	wolverine:
		'A mine and a breaker’s yard sharing one hole: two toothed bucket wheels out on a heavy neck, broad armored shoulders with six orange arms and two cutters standing over decks where dead ships get pulled apart, a glowing crusher pit in the middle that everything goes down, ore in open bins on one side and pressed scrap on the other, and a furnace with lit stacks at the back. Dark brown with a pale stripe down each flank, like its namesake.',
	overburden:
		'A whole mine in one hull: a wide open mouth that looks as if it could fly over rocks and eat them, with a row of upright spiked crushers down each arm turning inward, a toothed ramp and a glowing grate between them, twenty-eight open bins under a travelling crane, tanks, lit stacks and a furnace at the back, and an off-center tower of bunks with a glazed bridge on top.',
	mantle:
		'A broadside warship in heavy armor: flat, sharp-edged plating, an armor belt along its decks, stepped plates down its spine and open gun wells down both sides.',
	caliper:
		'An assault warship with hooked jaws: bow batteries on separate spars reaching forward, and recessed service bays sheltering flight crews behind them.',
	dreadnought:
		'A fleet flagship the size of a district: two long prongs around a launch deck, stepped armored decks, gun batteries down both sides, a command tower and a massive drum-engine block.',
	anvil:
		'Harrow’s flagship, as long as the Dreadnought and nothing like it: a rust-red fortress with a ram at the bow and five gun decks stepping back from it on each side, two tiers of broadside guns run out down each flank, a slot of furnace light along the spine, a stepped citadel amidships with lit stacks behind it, and a wide engine block between two tail blades.',
	breakwater:
		'A fleet carrier and artillery ship: launch lanes down both sides, a citadel amidships with four frighteningly large artillery turrets trained out to the sides, drone works fore and aft of it, an island crowded with radar set well aft, and a row of drive bells under an armored hood.',
	spearhead:
		'A colossal flying arrowhead with a long hangar down its back, crowded with deck detail and fighters, overwhelming in scale.',
	dinghy:
		'A tiny inflatable life raft with a little tent over it and one small drive: soft, orange and hopeful.',
	onesie:
		'One person in a white spacesuit with a gold visor and a small jet pack, standing upright with both arms straight out to the sides.',
	jitney:
		'A stretched white passenger shuttle with red stripes, a long row of windows down both sides and a smooth roof with a skylight, like a bus that learned to fly.',
	handcart:
		'A cab, a bare spine and six plain cargo boxes clamped along it: about as simple as a working ship gets.',
	doorstop:
		'A small, stubborn bomber: a thick wedge of armor plate with a single seat buried in it, a bomb tube for a nose, short thick wings with two big bombs on each, and mines racked at the stern.',
	azimuth:
		'A hyper fast, expensive courier: smooth pale shells with gold edges over a dark teardrop cabin, closed but for one tiny window over the nose, with a round parcel door like a safe’s and an open waist where gold coils show inside a cage of spars. Arched struts hold it between two engine nacelles, each with a gold-tipped cone in its intake, a lit grille on both flanks, gold coils in the open and a stack of cooling rings. No wings and no fins.',
	zenith:
		'A Burch interceptor built like the sun it’s named after: a round drive lying flat in the middle, glowing rose and gold under two rows of swept blades, in a housing of separate armor plates with cooling rays fanned around the stern. Two long horns in lengths of armor curve forward to a gun on each tip, and a small capsule with a wraparound visor of dark panes hangs between them with a small coil behind it. Each horn ends in three barrels. One big engine and two small ones. No wings and no fins.',
	picket:
		'A small carrier fighter from the same family as the Kestrel: a dark steel pod with a red slit down each side, a ribbed collar, two folding wings that reach forward to a long gun on each tip, and a pair of short fins leaning back over one big engine.',
	sledge:
		'A slab-sided Harrow bomber that holds two launch rails as long as itself in ten jointed legs, like a spider with its catch. Flat armored faces, a drum of launch tubes on its back and no wings, slow and unbothered.',
	kraken:
		'A dark, faceted infiltrator shaped like a squid swimming nose first: a long arrowhead of a body split by one gun, swept plates at its sides and four jointed arms trailing around the engines, lit by thin violet lines. Quiet, patient and a little wrong.',
	transit:
		'A small, quick passenger ship: a round white cabin with five big windows a side, an open truss behind it, and wings that bend down at the ends, painted red and blue with a gun on each tip.',
	sextant:
		'The top of the Burch catalog: the same rounded lines with a long gun boom along each side of the bow, a bounty hunter’s gunship.',
	chandler:
		'A boxy, armored military transport with a gun tub on each corner, four holds under hatch covers, rows of portholes for the troops, bolted plates, patrol stripes and a light bar on its bridge.',
	warden:
		'A navy frigate with clean lines, a bridge with a light bar, a blue and a red stripe around its bow, turret mounts and escort lights: the smallest ship that looks like it can hold a system alone.',
	drover:
		'A sleek private jet of a freighter in glossy pale paint over graphite, with a tinted glass band, slim nacelles and twelve sealed canisters slung along its sides.',
	mortar:
		'A Harrow siege gunship: six long guns in two stepped galleries on a thick, flat-faced armored hull with no wings.',
	caravan:
		'A broad freighter with three landing pads on its roof and its sides lined with rows of small fighter bays, each closed by a glowing blue forcefield.',
	crucible:
		'A massive Harrow armored cruiser with a separate armored hull on each side to take the first hits, flat faces, thick plate and no wings.',
	nutcracker:
		'A heavy dark gray warship under a smooth, curved shell, split at the bow into two tall, arched jaws full of guns, with ribbed galleries on their outer sides, a narrow waist, a blocky drive section and a small sensor tower with two ears.',
	truncheon:
		'A hunched gray patrol gunship: a bow of dark framed glass that hooks down to a low point, a blue and a thin red stripe behind it, a tall sensor block with a light bar on its back, a stern that thins to a boom and narrow wings that sweep back and droop.',
	bellwether:
		'A fleet command ship like a great pale bird: a smooth curved beak over a dark jaw, two pale capsules along its back, and dark ribbed wings that end in curved blades.'
};
