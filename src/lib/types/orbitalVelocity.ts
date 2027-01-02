import type { KitId } from '$lib/data/orbitalVelocity/loadouts';
import type { ElitesAway } from '$lib/data/orbitalVelocity/elites';
import type {
	BattleEvent,
	BattleOrder,
	BattleResult,
	BattleView,
	CardAsk,
	CardBook,
	CardId,
	CardInvite,
	DuelState
} from './ovArcadian';
import type { PuckWin } from '$lib/orbitalVelocity/puckTable';
import type { PuckAction, PuckMessage } from './ovPuck';
import type { Flag } from './auth';
import type { LanguageId, Voice } from './ovLanguages';
import type { LogEntry } from './ovLog';

/** Every kind of ship. Each has an entry in `SHIPS`. */
export type ShipClassId =
	| 'patchbay'
	| 'marquee'
	| 'binrunner'
	| 'cleathand'
	| 'pallet-mite'
	| 'lift-shoe'
	| 'foamwatch'
	| 'waymark'
	| 'dustskim'
	| 'umbilical'
	| 'freelancer'
	| 'night-dial'
	| 'rock-auger'
	| 'switchback'
	| 'afterlight'
	| 'red-kite'
	| 'iron-squall'
	| 'piggyback'
	| 'blue-sound'
	| 'rose-arc'
	| 'cinnabar'
	| 'gimcrack'
	| 'reprieve'
	| 'sun-streak'
	| 'last-watch'
	| 'skylark'
	| 'long-exposure'
	| 'cleft'
	| 'driftwood'
	| 'dawn-wheel'
	| 'dinghy'
	| 'onesie'
	| 'jitney'
	| 'handcart'
	| 'doorstop'
	| 'azimuth'
	| 'zenith'
	| 'picket'
	| 'sledge'
	| 'transit'
	| 'sextant'
	| 'chandler'
	| 'warden'
	| 'drover'
	| 'mortar'
	| 'caravan'
	| 'crucible'
	| 'nutcracker'
	| 'truncheon'
	| 'bellwether'
	| 'late-show'
	| 'double-lift'
	| 'crossjack'
	| 'turnstone'
	| 'brass-tacks'
	| 'snowline'
	| 'lockbox'
	| 'offcut'
	| 'quill'
	| 'hall-pass'
	| 'long-weekend'
	| 'far-shore'
	| 'paperweight'
	| 'long-way-home'
	| 'allotment'
	| 'lost-property'
	| 'high-water'
	| 'hazard-pay'
	| 'lighter'
	| 'sounding'
	| 'parallax'
	| 'perennial'
	| 'waybill'
	| 'hinterland'
	| 'vise'
	| 'lancet'
	| 'breakwater'
	| 'moth'
	| 'nacre'
	| 'petrel'
	| 'mantle'
	| 'caliper'
	| 'puffin'
	| 'shuttle'
	| 'tide-hop'
	| 'foldwing'
	| 'clinker'
	| 'scout'
	| 'courier'
	| 'fighter'
	| 'bobcat'
	| 'kraken'
	| 'light-freighter'
	| 'heavy-fighter'
	| 'kestrel'
	| 'miner'
	| 'grizzly'
	| 'magpie'
	| 'wolverine'
	| 'overburden'
	| 'gunboat'
	| 'clipper'
	| 'blockade-runner'
	| 'excursion'
	| 'belvedere'
	| 'liner'
	| 'tanker'
	| 'corvette'
	| 'heavy-freighter'
	| 'destroyer'
	| 'pathfinder'
	| 'bulk-hauler'
	| 'longhaul'
	| 'battlecruiser'
	| 'cruiser'
	| 'dreadnought'
	| 'anvil'
	| 'spearhead'
	| 'threshold'
	| 'wren'
	| 'parcel'
	| 'pigeon'
	| 'field-trip'
	| 'milk-run'
	| 'night-mail'
	| 'slow-goods'
	| 'kingfisher'
	| 'bulwark'
	| 'camper'
	| 'jawbone'
	| 'knucklebone'
	| 'wishbone'
	| 'hambone'
	| 'fairwind'
	| 'evensong'
	| 'blargh-cube'
	| 'the-orb'
	| 'chaperone'
	| 'extra-wing'
	| 'toe-stubber'
	| 'toe-fighter'
	| 'toe-biter'
	| 'spring-clean'
	| 'maiden-voyage'
	| 'space-robot'
	| 'brick'
	| 'defense-platform'
	| 'drone'
	| 'fender-drone'
	| 'spar-drone'
	| 'mole-drone';

/** Who a ship flies for, which sets the color of its markings. */
export type FactionId =
	| 'blue'
	| 'red'
	| 'gold'
	| 'white'
	| 'pirates'
	| 'green'
	| 'rose'
	| 'teal';

export interface Faction {
	id: FactionId;
	name: string;
	/** What sort of outfit it is, such as a trading house. */
	kind: string;
	/** Who they are, in a line or two. */
	description: string;
	/** How they came to be and what they're after. */
	background: string;
	/** Where it's run from. */
	seat: string;
	/** What it puts on its letterhead. */
	slogan?: string;
	/** The jobs it has for a pilot, for its missions to draw on. */
	work: string[];
	color: LinearColor;
	/** The paint schemes its ships fly in. None leaves them in their own colors. */
	liveries: Palette[];
	law: FactionLaw;
}

/** How a faction keeps order and how its ships fight, like the settings of EV's `gövt`. */
export interface FactionLaw {
	/** The standing a new pilot has with it. */
	start: number;
	/** At or below this standing its ports turn a pilot away and its warships open fire. */
	hostile: number;
	/** At or below this it sends ships after them wherever its space reaches. */
	hunted: number;
	/** A fine is the contraband's worth times this, and at least so much. */
	fine: number;
	leastFine: number;
	/** Standing lost for each thing done to it or its ships. */
	penalties: Record<'caught' | 'robbed' | 'disabled' | 'destroyed' | 'boarded' | 'captured', number>;
	/**
	 * How many times its own strength it will take on unprovoked: at 1 its ships only start a
	 * fight they're at least even in, and at 3 they do when outmatched three to one.
	 */
	odds: number;
	/** Multiplies how quickly its pilots speed up and turn. */
	skill: number;
	/** What every one of its warships jams, before any jammer of its own. */
	jam: Jamming;
}

/** The parts of a ship a palette can paint, in the order they're shown. */
export type PaletteSlot = 'hull' | 'plating' | 'trim' | 'marking' | 'crates' | 'otherCrates';

/** A color, or whatever color the ship's faction has. */
export type PaletteColor = LinearColor | 'faction';

/** One paint scheme. A slot that's left out keeps the ship's own color. */
export interface Palette {
	/** How often it's picked compared to the faction's others. */
	weight: number;
	colors: Partial<Record<PaletteSlot, PaletteColor>>;
}

export interface ShipState {
	shipClass: ShipClassId;
	x: number;
	y: number;
	vx: number;
	vy: number;
	/** Radians, clockwise from up. */
	angle: number;
	thrust: boolean;
	/** Whether its afterburner is on. */
	boost: boolean;
	/** Whether its retro thrusters are slowing it down. */
	retro: boolean;
	/** The ID of the object the ship is landed on or docked at. */
	landed: string | null;
	/** From starting to slow down for a jump until arriving, when it can go far past its top speed. */
	jumping: boolean;
	enginesLit?: boolean;
	/** Whether its shield is down, so that shots reach its hull. Only players' ships say. */
	unshielded?: boolean;
}

/**
 * `system` is null in hyperspace, where nobody sees anyone. `fit` is only sent while landed. A trade
 * buys `tons`, or sells them when it's below 0. Missions are taken from the board or the bar of the
 * port the pilot is landed at, or from a ship that offered one, and can be given up anywhere. Fights
 * run in the pilots' browsers, so what became of a mission's ships is taken on trust.
 */
export type OrbitalVelocityClientMessage =
	| ({ type: 'puck' } & PuckAction)
	| OvShipMessage
	| { type: 'trade'; good: GoodId; tons: number }
	| { type: 'mission'; accept: string }
	/** Starts any mission in the game, for testers in port, by its ID in `TESTER_MISSIONS`. */
	| { type: 'mission'; test: string }
	| { type: 'mission'; abandon: string }
	/** The pilot is following a ship nobody is playing, which is jumping out, so it should be in the next system too. */
	| { type: 'chase'; ship: string }
	/** Turns down a mission someone offered in person. */
	| { type: 'mission'; refuse: string }
	/** The pilot hailed a ship nobody is playing, which may have a job for them. */
	| { type: 'mission'; hail: string }
	/** A ship with a job is calling the pilot, and should wait around for an answer. */
	| { type: 'mission'; calling: string }
	/** The pilot boarded a ship without power. `hostile` ones had been fighting them, or are pirates. */
	| { type: 'mission'; boarded: string; shipClass: ShipClassId; hostile: boolean }
	/**
	 * A mission's ships have been dealt with, or `lost` in a way that ends it. Or whoever it set on
	 * the pilot has been destroyed.
	 */
	| { type: 'mission'; ships: string; lost?: boolean }
	| { type: 'mission'; hunter: string }
	/** Whoever was sent after the ship the pilot kept has turned up. */
	| { type: 'mission'; grudge: true }
	/** The pilot hooked a mission's stranded ship to a tow line, or let go of it where they are. */
	| { type: 'mission'; tow: string; hook: boolean }
	/** The pilot has been through a ship's hold for a patrol mission. `faction` is whose ship it is. */
	| {
			type: 'mission';
			patrol: string;
			searched: string;
			shipClass: ShipClassId;
			faction: FactionId | null;
	  }
	/** The hull took damage with volatile cargo aboard, and it all went off. */
	| { type: 'mission'; blown: true }
	/** There was fighting around passengers who pay more for a trip without any. */
	| { type: 'mission'; fought: true }
	/** The hull took damage with tourists aboard. */
	| { type: 'mission'; bumped: true }
	/** Tourists have had a good look at something in the system. */
	| { type: 'mission'; sight: string }
	/** Buys rounds in port to fill up one kind of ammunition, or every kind. */
	| { type: 'rearm'; ammo?: string }
	/** Fills the tanks in port. */
	| { type: 'refuel' }
	/** Hires a pilot from the bar of the port the pilot is landed at, for a contract or for good. */
	| { type: 'escort'; hire: string; keep: boolean }
	/** A boarded ship was taken over. Fights run in the pilots' browsers, so it's taken on trust. */
	| { type: 'escort'; capture: Pick<SavedEscort, 'shipClass' | 'name' | 'faction' | 'look'> }
	/** Lets an escort go, or says that one was lost. */
	| { type: 'escort'; release: string; lost?: boolean }
	/** Pays, in port, to have a disabled escort flying again. */
	| { type: 'escort'; revive: string }
	/** Takes on someone in the bar, or in port puts one of the crew in a seat or takes them out of it. */
	| { type: 'crew'; join: CrewId }
	| { type: 'crew'; seat: CrewId }
	| { type: 'crew'; rest: CrewId }
	/** A boarding party looked around a ship without power, which may have had someone aboard. */
	| { type: 'crew'; searched: string; faction: FactionId | null }
	/**
	 * Something the pilot did in a fight, with the faction of the ship it was done to, and its class
	 * when it was destroyed.
	 */
	| {
			type: 'record';
			event: CombatRecord;
			faction?: FactionId | null;
			shipClass?: ShipClassId;
			/** What destroyed the pilot's own ship, when it's `lost`. */
			report?: DeathReport;
			/** Where the rock was, when it's `rock`. */
			x?: number;
			y?: number;
	  }
	/** The pilot has their ship back after losing it, at a friendly port they picked if there's an `at`. */
	| { type: 'respawned'; at?: PortPlace }
	/** Leaves a message beacon near the ship, or takes one away. */
	| { type: 'beacon'; leave: string; x: number; y: number }
	| { type: 'beacon'; remove: string }
	/** The pilot's probes have covered a planet in the system they're in, which is taken on trust. */
	| { type: 'survey'; object: string }
	/** The pilot opened a letter at a post office. */
	| { type: 'mail'; read: MailId }
	/** Picks a choice of the event that's waiting for the pilot, by its place in the list. */
	| { type: 'event'; answer: StoryEventId; choice: number }
	/** At the prison colony: a shift the pilot has worked, or a way they want to leave. */
	| { type: 'prison'; work: PrisonJobId }
	| { type: 'prison'; leave: PrisonExit }
	/** Asks who's playing and where they are. */
	| { type: 'who' }
	/** The pilot's ship sent out a radar ping. */
	| { type: 'ping' }
	/** The ship is close enough to what a hidden signal came from to pick it up. */
	| { type: 'signal'; found: string }
	/** A new pilot has been through the introduction, and whether they took the job in it. */
	| { type: 'introduced'; job: boolean }
	/** The pilot put on another helmet, or changed its colors. */
	| { type: 'helmet'; helmet: PilotHelmet }
	/** The pilot picked one of the titles they've earned, or none. */
	| { type: 'title'; title: DeedId | null }
	/** The pilot said which country they're from, or took it off again. */
	| { type: 'country'; country: CountryId | null }
	/** The pilot raised their country's flag for everyone in the system to see. */
	| { type: 'flag' }
	| { type: 'cosmetic'; buy: CosmeticId }
	| { type: 'cosmetic'; wear: CosmeticId; on: boolean }
	| { type: 'confetti' }
	/** An admin starts as a new pilot, with nothing saved. Sent on connecting, before anything else. */
	| { type: 'trial'; ship: ShipClassId }
	/**
	 * At a shipyard: buys a ship and leaves the one the pilot flies there, flies one that was left
	 * there and leaves the other in its place, or sells one that was left there.
	 */
	| { type: 'hangar'; keep: ShipClassId }
	| { type: 'hangar'; fly: string }
	| { type: 'hangar'; sell: string }
	/** Names one of the pilot's ships: `flown`, or the ID of one kept at a yard. Empty takes the name off. */
	| { type: 'hangar'; rename: string; name: string }
	/** At an outfitter: buys equipment to store there, moves it between the ship, its hold and the pilot's storage, or sells it. */
	| ({ type: 'spares' } & SpareChange)
	/**
	 * At a port with an arena: starts a bout in a lent ship, says that the next wave is dealt with, ends
	 * the bout, or asks for the high scores.
	 */
	| { type: 'arena'; enter: ShipClassId }
	/** The arena has loaded, so the time counts from now. */
	| { type: 'arena'; began: true }
	| { type: 'arena'; cleared: number }
	| { type: 'arena'; leave: true }
	| { type: 'arena'; scores: true }
	/**
	 * The card game in bars: sits down with someone, gives a turn's orders, gives up, or changes the deck. A deck of null goes back to the starter cards.
	 */
	| { type: 'cards'; play: string }
	| { type: 'cards'; orders: BattleOrder[]; discard?: number[] }
	| { type: 'cards'; concede: true }
	| { type: 'cards'; deck: CardId[] | null }
	/** A named pilot answered a hail: the ID of their ship, or Hector's own, as the server doesn't fly her. */
	| { type: 'cards'; hailed: string }
	/** Asks the named pilot of a ship to a game in the nearest bar. */
	| { type: 'cards'; meet: string }
	/** Asks another player in any bar for a game, by their ID, or answers one who asked. */
	| { type: 'cards'; challenge: string; starter: boolean }
	| { type: 'cards'; answer: string; yes: boolean }
	/** Takes the pilot's own challenge back. */
	| { type: 'cards'; withdraw: true }
	/** Watches the game that another player in the same bar is in, by their ID, or stops with null. */
	| { type: 'cards'; watch: string | null }
	| OvDealing;

/** A ship the arena lends, and what it's like to fight in. */
export interface ArenaShip {
	shipClass: ShipClassId;
	about: string;
}

/** A pilot's bout in the arena: the last wave they cleared, their points, and the credits they've won. */
export interface ArenaBout {
	wave: number;
	score: number;
	prize: number;
}

/** `best` is when it beat the pilot's own best score. */
export interface ArenaResult extends ArenaBout {
	best: boolean;
}

/** A line of the arena's high scores. */
export interface ArenaScore {
	id: string;
	name: string;
	score: number;
	wave: number;
}

/** What a boarding party can carry off. */
export type PlunderKind = 'credits' | 'cargo' | 'fuel' | 'ammo' | 'gear';

/** A piece of equipment that isn't on a ship. */
export interface Spare {
	id: OutfitId;
	edition?: WeaponEditionId;
}

/** What a pilot has stored with one outfitter. */
export interface SpareStore {
	system: string;
	port: string;
	spares: Spare[];
}

/** Where a spare is kept: the hold of the pilot's ship, or the port they're landed at. */
export type SparePlace = 'hold' | 'port';

/** A change to a pilot's spares. `index` is the hardpoint, for what goes on one. */
export type SpareChange =
	/** Buys one and leaves it in storage. */
	| { do: 'buy'; id: OutfitId }
	| { do: 'stow'; id: OutfitId; index?: number; to: SparePlace }
	| { do: 'fit'; spare: Spare; from: SparePlace; index?: number }
	| { do: 'move'; spare: Spare; from: SparePlace }
	| { do: 'sell'; spare: Spare; from: SparePlace };

/** What a pilot pays a ship for. */
export type PayReason = 'bribe' | 'fuel' | 'repairs';

/**
 * Dealings with ports, patrols and other ships: buying a license, paying a port to land or to
 * forget, being scanned, plundering a boarded ship, cargo put out of the hold or taken in from
 * space, paying off or robbing a ship, demanding tribute from a port, learning and speaking other
 * people's languages, and a game in the bar. What happens in space only happens in the pilot's own
 * browser, so it's taken on trust.
 */
export type OvDealing =
	| { type: 'license'; license: string }
	/** Pays a port in the system the pilot is in to let them land. */
	| { type: 'bribe'; port: string }
	/** Pays to have the faction that runs the port the pilot is landed at forget what they did. */
	| { type: 'pardon' }
	/** A patrol of this faction finished scanning the pilot's hold. */
	| { type: 'scanned'; faction: FactionId }
	| {
			type: 'plunder';
			ship: string;
			shipClass: ShipClassId;
			faction?: FactionId | null;
			take: PlunderKind;
			/** Which piece of the ship's equipment, for `gear`. */
			piece?: number;
	  }
	/** The pilot came across a language for the first time. */
	| { type: 'met'; language: LanguageId }
	/** The pilot has sat through all the talk in the bar they're in. */
	| { type: 'heard'; turn: number }
	/** Asks a ship to teach the pilot some of its crew's language. */
	| { type: 'lesson'; ship: string; faction: FactionId }
	/** Asks a ship to put the pilot's notes in its crew's language into Common. */
	| { type: 'translate'; ship: string; faction: FactionId }
	/** Tries to win over a ship, or the port it names, in its own language. */
	| { type: 'speak'; ship: string; faction: FactionId }
	| { type: 'speak'; port: string }
	| { type: 'jettison'; good: GoodId; tons: number }
	/** Takes aboard what came out of a rock, or one of the crates that everyone in the system sees. */
	| { type: 'scoop'; good: GoodId; tons: number }
	| { type: 'scoop'; crate: string }
	/** Where a crate is that the pilot's tractor beam has hold of. */
	| ({ type: 'haul'; crate: string } & CrateMotion)
	/** A ship leaves its cargo adrift: some of it once it has blown up, or all it hands over. */
	| ({ type: 'spill'; handed: boolean } & LostShip)
	/** A ship starts to break up, or the pilot's own does when it doesn't say which. */
	| ({ type: 'breakup' } & LostShip)
	| { type: 'breakup' }
	/** Tons the pilot's tools have cut out of a wreck since the last time. */
	| { type: 'salvage'; hulk: string; cut: number }
	/** Hooks a wreck to the pilot's tow line, or lets go of it where it is. */
	| ({ type: 'salvage'; hulk: string; hook: boolean; angle: number } & CrateMotion)
	/** Clears away the crates and wrecks, which only the Sandbox can do. */
	| { type: 'sweep' }
	/** The pilot clicked the bobber while something was on the line. */
	| { type: 'fish' }
	/** Sells every space fish aboard to whoever buys them in the bar. */
	| { type: 'sell-fish' }
	/** Buys everyone in the bar a drink. */
	| { type: 'round' }
	/** Pays a ship that's attacking to leave, or a ship nobody is playing for fuel or repairs. */
	| { type: 'pay'; ship: string; shipClass: ShipClassId; faction?: FactionId | null; why: PayReason }
	/** Takes a bribe from a ship with contraband aboard, as a patrol captain. */
	| { type: 'shakedown'; ship: string; shipClass: ShipClassId; faction?: FactionId | null }
	/** The pilot made a ship hand over its cargo. */
	| { type: 'robbed'; faction?: FactionId | null }
	/** Demands tribute from a port, says its defenders are beaten, or lets it go again. */
	| { type: 'tribute'; port: string; step: 'demand' | 'won' | 'release' }
	/** Throws the dice at a table in the bar. Its number is what the rules there follow from. */
	| { type: 'gamble'; stake: number; table: number }
	/**
	 * Writes down something heard in the bar of the port they're at, a letter at its post office, or
	 * what a ship or a port said when it was hailed, throws a note away, or pins or unpins one.
	 */
	| { type: 'note'; turn: number; line: number }
	| { type: 'note'; letter: MailId }
	| ({ type: 'note' } & HailSaid)
	| { type: 'note'; forget: string }
	| { type: 'note'; pin: string; on: boolean }
	/** Asks whether the server has the pilot and can save them. */
	| { type: 'check' }
	/** Asks for the credits or cards that admins or testers can give themselves. */
	| { type: 'gift'; from: 'admin' | 'test'; what?: 'cards' }
	| { type: 'reset-standing' }
	/** Asks for the market of the port they're at. */
	| { type: 'market' }
	/** What the pilot is up to in port, or null on its main page and out of port. */
	| { type: 'spot'; spot: PortSpot | null };

export type OvShipMessage = {
	type: 'ship';
	system: string | null;
	fit?: ShipFit;
	/** Fuel left in the tanks. */
	fuel?: number;
	/** The pilot wants fuel bought for them on landing and on leaving. */
	autoFuel?: boolean;
	/** The pilot wants their magazines filled up on landing. */
	autoAmmo?: boolean;
	/** Rounds fired from each hardpoint since the last update, by its index. */
	spent?: number[];
	/** How many of the ship's fighters or drones are lost, if it can carry any. */
	craftLost?: number;
	/** A tester's change of ship that isn't a purchase. */
	gratis?: boolean;
	/** The pilot lost their ship and has come back at a port, maybe from another system. */
	returned?: boolean;
	/** The last change of ships at a yard that the game has heard of, from the server's `yours`. */
	swap?: number;
	/** What's going on in the pilot's fights, while there's anyone else to see them. */
	fight?: FightReport;
	/** The ships nobody is playing that are in a fight here, while there are crates or wrecks adrift. */
	busy?: string[];
	/** Where the ships are that are fighting in this browser. */
	brawl?: [x: number, y: number][];
} & ShipState;

/** A ship nobody is playing that's in a fight, as the browser that runs it tells the others. */
export interface FightShip {
	id: string;
	shipClass: ShipClassId;
	name: string;
	faction?: FactionId;
	pilot?: string;
	behaviorClass: BehaviorClassId;
	kit?: KitId;
	/** What to paint it from, when that isn't its own ID. */
	look?: string;
	/** For a craft, the ship it came from. */
	carrier?: string;
	/** Whether it's one of the pilot's own or their mission's, which nobody takes over. */
	own?: boolean;
	/** Whether it fights on the pilot's side. */
	friend?: boolean;
	/** The players it's fighting. */
	foes: string[];
	/** Whether it's fighting ships of factions its own is at odds with. */
	feuding?: boolean;
	/** Taken over from whoever ran it, as when the pilot boards it. */
	taken?: boolean;
}

/**
 * How one of those ships is doing. `ship` is its place in the list of them and `flags` has a bit for
 * each of `FIGHT_FLAGS` in `sharedFights.ts`. Shield and hull are 0 to 1, and `target` is who it's going for.
 */
export type FightMove = [
	ship: number,
	x: number,
	y: number,
	vx: number,
	vy: number,
	angle: number,
	flags: number,
	shield: number,
	hull: number,
	target: string | null
];

/** A ship's place in the list, then the hardpoints it has fired since the last report. */
export type FightShots = [ship: number, ...hardpoints: number[]];

/** What a pilot's shots did to a ship that another browser runs, whose ID is `to`. */
export interface FightHit {
	to: string;
	id: string;
	weapon: WeaponId;
	share: number;
	/** The zone of its shield. */
	zone: number | null;
	/** The ship nobody is playing that fired it, if it wasn't the pilot's side. */
	from?: string;
}

/** What happened in one pilot's fights since their last report. */
export interface FightNews {
	/** The list of ships that this goes by. */
	list: number;
	moves: FightMove[];
	shots: FightShots[];
	/** The hardpoints the pilot's own ship has fired, and the ship it has targeted. */
	own: number[];
	/** The spots that any of those were plotted at, by hardpoint. */
	plotted?: [hardpoint: number, x: number, y: number][];
	/** The side that the player has fired a broadside off. */
	broadside?: 1 | -1;
	/** The same as `plotted` for the ships nobody is playing, each with its place in the list. */
	plots?: [ship: number, hardpoint: number, x: number, y: number][];
	/** Those of them that have fired a broadside, and off which side: 1 is the right and -1 the left. */
	broadsides?: [ship: number, side: 1 | -1][];
	aim: string | null;
	/** Whether the pilot can't be fought just now, as while docked or faded out. */
	out: boolean;
}

export interface FightReport extends FightNews {
	/** The ships the pilot's browser runs, when that has changed and now and then. */
	ships?: FightShip[];
	hits?: FightHit[];
}

export type CosmeticId =
	| 'rainbow-exhaust'
	| 'party-exhaust'
	| 'gold-exhaust'
	| 'gold-plating'
	| 'pink-lacquer'
	| 'confetti-cannon'
	| 'vintage-viewscreen'
	| 'plain-rock'
	| 'star-deed'
	| 'jar-of-space';

export type CosmeticKind = 'exhaust' | 'paint' | 'screen' | 'gadget' | 'keepsake';

export interface PilotCosmetics {
	owned: CosmeticId[];
	worn: CosmeticId[];
}

/** What a pilot has that only the server changes. */
export type PilotHoldings = Pick<
	PilotSave,
	| 'credits'
	| 'cargo'
	| 'ages'
	| 'fish'
	| 'missions'
	| 'standing'
	| 'record'
	| 'day'
	| 'surveys'
	| 'artifacts'
	| 'stamps'
	| 'goldStamps'
	| 'licenses'
	| 'dominated'
	| 'hangar'
	| 'quest'
	| 'spares'
	| 'storage'
	| 'deals'
	| 'languages'
	| 'notes'
	| 'talk'
	| 'rounds'
	| 'puckWins'
	| 'helmet'
	| 'helmets'
	| 'title'
	| 'cosmetics'
	| 'deeds'
	| 'runs'
	| 'visited'
	| 'dissonant'
	| 'country'
	| 'crew'
	| 'cards'
	| 'mail'
	| 'events'
	| 'sentence'
	| 'escorts'
	| 'grudge'
>;

/** `stuck` is tried again until it works. `unread` pilots aren't saved until the game reconnects. */
export type SavingState = 'works' | 'stuck' | 'unread';

export type OrbitalVelocityServerMessage =
	| PuckMessage
	| OvShipsMessage
	| OvMovesMessage
	| OvFightMessage
	/** Another player hit ships that this browser runs. */
	| { type: 'hits'; by: string; hits: FightHit[] }
	/** The player `from`, who ran these ships, has gone, and this browser goes on with them. */
	| { type: 'inherit'; from: string; ships: string[] }
	/** What the clock doesn't tell about the elite ships, and any news of one. */
	| { type: 'elites'; away: ElitesAway; news?: string }
	/**
	 * The market and mission board of the port the pilot is landed at, and the missions people in its
	 * bar have, sent on landing, when any of them changes and when asked for. `prices` is null while
	 * the server can't read them.
	 */
	| {
			type: 'port';
			port: string;
			prices: MarketPrice[] | null;
			offers: MissionOffer[];
			bar: MissionOffer[];
	  }
	/** The answer to `check`. `saves` is false if the pilot's progress would be lost. */
	| { type: 'ready'; saves: boolean }
	/** Whether the pilot is being saved, whenever that changes. */
	| { type: 'saving'; saving: SavingState }
	/** The pilot's log from an entry on, which replaces whatever the browser has from there. */
	| { type: 'log'; from: number; entries: LogEntry[] }
	/** A sealed copy of the pilot's save, made at `at`, for the browser to keep. */
	| { type: 'copy'; at: number; copy: string }
	/** `now` is the server's time in ms. */
	| ({ type: 'pilot'; now: number } & PilotHoldings)
	| ({ type: 'missions' } & MissionNews)
	/** What admins have changed about the world, and any news of it. */
	| { type: 'world'; world: WorldChanges; news?: string }
	/** How many deliveries each shared project has had, and the one that was just finished, if any. */
	| { type: 'projects'; delivered: Partial<Record<ProjectId, number>>; finished?: ProjectId }
	/** A mission offered by a ship that was hailed or boarded. */
	| { type: 'offer'; ship: string; offer: MissionOffer }
	/** A trade or mission that didn't go through, and why. */
	| { type: 'refused'; text: string }
	/** The ship can't have got to where the game says it is, so its updates are ignored until it reconnects. */
	| { type: 'astray' }
	/** The ship's rounds after buying some. `auto` is what it cost when the pilot didn't have to ask. */
	| { type: 'rounds'; rounds: SavedShip['rounds']; auto?: number }
	/** The port filled the tanks up to this for the cost, or as far as the pilot could pay for. */
	| { type: 'fuel'; fuel: number; cost: number; full: boolean }
	/** A planet's survey was taken, and what it paid: nothing if the pilot had surveyed it before. */
	| { type: 'surveyed'; object: string; pay: number }
	/**
	 * The ships that fly with the pilot, the names of those whose contracts just ran out, and the tons
	 * of cargo there's no room for without the ones that are gone.
	 */
	| { type: 'escorts'; escorts: SavedEscort[]; left?: string[]; spilled?: number }
	/** Someone has joined the pilot's crew for good. */
	| { type: 'joined'; crew: CrewId }
	/** Letters have been sent to the pilot. */
	| { type: 'mail'; letters: LetterId[] }
	/** The pilots for hire in the bar of the port the pilot is landed at. */
	| { type: 'hires'; port: string; pilots: EscortOffer[] }
	/**
	 * The pilot's ship as the server has it, after a purchase it didn't allow, or with a `swap` after
	 * they changed ships at a yard or got into or out of a quest ship, which `note` tells them of. The
	 * server takes no change of ship or fit from the game until its updates carry that `swap`.
	 */
	| { type: 'yours'; ship: SavedShip; swap?: number; note?: string }
	/** The ship the pilot flies has a new name, or none. */
	| { type: 'named'; name?: string }
	/** How the pilot's bout in the arena is going, how it ended, or the high scores. */
	| { type: 'arena'; bout: ArenaBout }
	| { type: 'arena'; over: ArenaResult }
	| { type: 'arena'; scores: ArenaScore[] }
	/** How the pilot's card game stands, with what happened in the turn just played, or how it ended. */
	| { type: 'battle'; view: BattleView; events?: BattleEvent[] }
	| { type: 'battle'; over: BattleResult; events: BattleEvent[] }
	| { type: 'battle'; off: true }
	/** How far the turn is in a game between two players. */
	| { type: 'duel'; duel: DuelState }
	/** Every challenge to a card game that's waiting for an answer, from the pilot or to them. */
	| { type: 'card-asks'; asks: CardAsk[] }
	/** What a named pilot said to a game: where they'll be, or null if there's no bar for it. */
	| { type: 'meet'; ship: string; invite: CardInvite | null }
	/** Cards the pilot has just got. */
	| { type: 'found'; cards: CardId[] }
	/** Everyone playing, in every system. */
	| { type: 'online'; pilots: OnlinePilot[] }
	/** Every hidden signal there is for the pilot in the system they're in, sent on arriving and when one changes. */
	| { type: 'signals'; system: string; signals: Signal[] }
	/** Another pilot in the same system sent out a radar ping. */
	| { type: 'pinged'; id: string; ping: PingStats }
	/** A pilot in the same system raised their flag. The only time anyone is told another pilot's country. */
	| { type: 'flag'; id: string; country: CountryId }
	| { type: 'confetti'; id: string }
	/** An anomaly starts now. */
	| { type: 'anomaly'; anomaly: Anomaly }
	/** The whale was called up, which only happens in the Sandbox. */
	| { type: 'whale'; visit: WhaleVisit }
	/** Every message beacon in the system the pilot is in, sent on arriving and when one changes. */
	| { type: 'beacons'; system: string; beacons: Beacon[] }
	/** What's in the Sandbox, sent to everyone there on arriving and after every change. */
	| { type: 'sandbox'; scene: ShownSandbox }
	/** Crates set adrift in the system the pilot is in, or with `all`, every one that's there. */
	| { type: 'crates'; system: string; crates: AdriftCrate[]; all?: boolean }
	/** Someone took a crate aboard, or has it in a tractor beam. `by` is the ship, if nobody is playing it. */
	| { type: 'crate'; id: string; to: CrateMotion | null; by?: string }
	/** Wrecks that are new or have changed in the system the pilot is in, and those that are gone. With `all`, every one that's there. */
	| { type: 'hulks'; system: string; hulks: Hulk[]; gone?: string[]; all?: boolean }
	/** A ship that another pilot sees is breaking up. */
	| { type: 'breakup'; by: string; lost: LostShip }
	/** Another pilot's ship is breaking up, or they have it back. */
	| { type: 'fallen'; id: string; back: boolean }
	| OvOutcome;

export type CrateMotion = Pick<ShipState, 'x' | 'y' | 'vx' | 'vy'>;

/** A crate drifting in space, which everyone in the system sees. */
export interface AdriftCrate extends CrateMotion {
	id: string;
	good: GoodId;
	tons: number;
	/** Equipment, for a crate that has that in it and none of the good. */
	spare?: Spare;
	/** Seconds since it was set adrift. */
	age: number;
	/** The ID of the pilot who put it out of their hold. */
	by?: string;
	/** Whether it was cut off a wreck, and drifts to the ship that did that by itself. */
	salvaged?: boolean;
	/** Something rare that was in a rock, in place of any goods. */
	find?: RockFind;
	/** The ID of the only pilot who sees it and can pick it up. */
	finder?: string;
}

/** What's left of a ship after its last blast, adrift for everyone in the system. */
export interface Hulk extends CrateMotion {
	id: string;
	/** The ship it was, for one that broke up while pilots were around. */
	from?: string;
	shipClass: ShipClassId;
	faction: FactionId | null;
	name: string;
	angle: number;
	/** Radians a second it turns. */
	spin: number;
	/** The share of it that hasn't been cut away. */
	left: number;
	/** Seconds since it broke up. Below 0 while it still is. */
	age: number;
	/** Whether it was already there when the pilots came. */
	old?: boolean;
	/** The ID of the ship or pilot towing it. */
	tow?: string;
	/** The IDs of the computer-flown ships that are cutting it up. */
	by?: string[];
}

/** What a rock has in it once in a long while. */
export type RockFind = { card: CardId } | { helmet: HelmetId };

/** A computer-flown ship that was destroyed or robbed, as the pilot who did it saw it. */
export interface LostShip extends CrateMotion {
	ship: string;
	name: string;
	shipClass: ShipClassId;
	faction: FactionId | null;
	angle: number;
}

/** A message that a pilot left floating in space. */
export interface Beacon {
	id: string;
	/** The ID and name of who left it. */
	by: string;
	name: string;
	text: string;
	x: number;
	y: number;
	/** When it was left, in ms. */
	at: number;
}

export type SignalKind = 'artifact' | 'strongbox' | 'recorder' | 'wreck' | 'equipment';

/** Something adrift that only shows once the pilot has tracked it down with pings. */
export interface Signal {
	id: string;
	kind: SignalKind;
	x: number;
	y: number;
}

/** The kinds of star there's a stamp for. Each has an entry in `STAR_STAMPS`. */
export type StarStampKind =
	| 'yellow'
	| 'orange'
	| 'red'
	| 'blue'
	| 'red-dwarf'
	| 'white-dwarf'
	| 'red-giant'
	| 'blue-giant'
	| 'double'
	| 'feeding'
	| 'flattened'
	| 'young'
	| 'dusty'
	| 'nova'
	| 'dimming'
	| 'neutron-star'
	| 'black-hole'
	| 'microquasar'
	| 'planetary-nebula'
	| 'lobed-nebula'
	| 'pinwheel'
	| 'remnant';

/** A stamp for a kind of star, or for a station by its ID. */
export type StampId = `star:${StarStampKind}` | `port:${string}`;

/** Whoever made some of the artifacts. */
export type ArtifactMakerId = 'lamplighters' | 'quiet' | 'countkeepers';

/** Things left behind by those who were here before. Each has an entry in `ARTIFACTS`. */
export type ArtifactId =
	| 'cold-lantern'
	| 'wick-spool'
	| 'caged-star'
	| 'snuffer'
	| 'still-bell'
	| 'listening-horn'
	| 'soft-fork'
	| 'sealed-drum'
	| 'nothing-weight'
	| 'day-ring'
	| 'plumb-bob'
	| 'counting-rods';

/** What a ship's radar ping can do. */
export interface PingStats {
	/** Scales how far it goes and how hard it bends what it passes, 1 for a mid-sized ship. */
	strength: number;
	/** How far it reads ships and rocks, and how far it finds cloaked ships, in pixels. */
	reach: number;
	finds: number;
	/** Seconds until the ship can send another. */
	rest: number;
	/** Whether it finds ore in rocks. */
	ore: boolean;
}

/** What a pilot can be up to in port. */
export type PortSpot =
	| 'shipyard'
	| 'outfitter'
	| 'ammo'
	| 'trade'
	| 'missions'
	| 'arena'
	| 'bout'
	| 'mail'
	| 'office'
	| 'room'
	| 'person'
	| 'talk'
	| 'pilots'
	| 'bartender'
	| 'dice'
	| 'cards'
	| 'deck'
	| 'watch'
	| 'puck'
	| 'cell';

/** Someone playing, for the list of who's online. */
export interface OnlinePilot {
	id: string;
	name: string;
	/** Null until their game has said where they are. Their `system` is null in hyperspace. */
	at: (Pick<ShipState, 'shipClass' | 'landed' | 'jumping'> & { system: string | null }) | null;
	/** What they're up to in port. Left out on its main page and out of port. */
	spot?: PortSpot;
	/** Who they're playing cards with: another player's ID, or null for someone who isn't one. Left out without a game. */
	rival?: string | null;
	/** Set for someone who's in the Sandbox rather than the game. */
	sandbox?: boolean;
	/** Left out until they've picked one. */
	helmet?: PilotHelmet;
	/** What earned the title they go by, if they do. */
	title?: DeedId;
	/** The labels their account has for good, such as 'OV_ALPHA'. */
	labels?: Flag[];
}

/** A country in the real world. */
export type CountryId = 'us' | 'mx' | 'ca' | 'gb';

export type HelmetId =
	| 'standard'
	| 'fishbowl'
	| 'welder'
	| 'bucket'
	| 'wasp'
	| 'diver'
	| 'rally'
	| 'parade'
	| 'test'
	| 'heron'
	| 'fighter'
	| 'trooper'
	| 'trucker'
	| 'prospector'
	| 'lab'
	| 'cat'
	| 'ace'
	| 'stargazer'
	| 'corsair'
	| 'die'
	| 'winged'
	| 'admiral'
	| 'dingo'
	| 'coronet'
	| 'moon'
	| 'robot'
	| 'riot'
	| 'canary'
	| 'safe'
	| 'cabinet'
	| 'kraken'
	| 'flowerpot'
	| 'dish'
	| 'drill'
	| 'dummy'
	| 'boulder'
	| 'mailbox'
	| 'magnet'
	| 'warlord'
	| 'owl'
	| 'birdcage'
	| 'bulb'
	| 'can'
	| 'cone'
	| 'shark'
	| 'duck'
	| 'pumpkin'
	| 'frog'
	| 'burger'
	| 'globe'
	| 'tophat'
	| 'angler'
	| 'raccoon'
	| 'dragon'
	| 'roach'
	| 'skull'
	| 'lighthouse'
	| 'underdog'
	| 'clock'
	| 'snail'
	| 'eightball'
	| 'teapot'
	| 'crate'
	| 'gramophone'
	| 'twoface'
	| 'piggy'
	| 'cards'
	| 'turret'
	| 'geode';

/** Milestones add up while playing. */
export type MilestoneId =
	| 'destroy-ships'
	| 'survey-planets'
	| 'plunder-ships'
	| 'play-dice'
	| 'make-jumps'
	| 'lose-ships'
	| 'break-rocks'
	| 'finish-missions'
	| 'scoop-cargo'
	| 'take-tribute'
	| 'fly-minutes'
	| 'get-fined'
	| 'disable-ships'
	| 'sell-goods'
	| 'land'
	| 'capture-ships'
	| 'hire-escorts'
	| 'visit-systems'
	| 'mission-pay'
	| 'catch-fish'
	| 'rob-ships'
	| 'combat-rating'
	| 'win-cards'
	| `standing-${FactionId}`;

/** Achievements that are counted as they go, most of which start over when something goes wrong. */
export type RunId =
	| 'days-alive'
	| 'pirates-in-a-row'
	| 'never-dark'
	| 'giant-killer'
	| 'on-time'
	| 'no-stops'
	| 'hot-hand'
	| 'no-harm'
	| 'smuggler'
	| 'shuttle-pay'
	| 'escorts-home'
	| 'solo-tribute'
	| 'big-sale'
	| 'card-streak'
	| 'porch-light';

/** Achievements are hard to pull off, however long someone plays. */
export type AchievementId = RunId | 'polyglot' | 'both-sides' | 'card-sharks' | 'captain-cards';

export type DeedId = MilestoneId | AchievementId;

/** Something a pilot can get done, and how far they have to get. */
export interface Deed {
	id: DeedId;
	kind: 'milestone' | 'achievement';
	/** Only achievements have one. */
	name?: string;
	/** What to do, as an instruction. */
	how: string;
	count: number;
	/** Where it's counted. `state` works it out from what the pilot has. */
	by:
		| { record: RecordId }
		| { standing: FactionId }
		| { run: RunId }
		| {
				state: (
					pilot: Pick<PilotSave, 'standing' | 'languages' | 'visited' | 'cards' | 'crew'>
				) => number;
		  };
	/** The helmet that comes with it. */
	helmet?: HelmetId;
}

export interface HelmetType {
	name: string;
	about: string;
	/** What earns it, for one that has to be earned first. */
	unlock?: DeedId;
	/** Where it turns up, for one that's only found by luck. */
	found?: string;
	/** Nobody has it on without picking it, crews included. */
	picked?: boolean;
	/** Made for one of the pilots with a name of their own. Players never get to wear it. */
	reserved?: boolean;
}

/** The parts of a pilot's portrait that have a color of their own. */
export type HelmetColor = 'shell' | 'trim' | 'visor' | 'suit';

/** What a pilot looks like: a helmet, and the colors of it and the suit under it, as hex codes. */
export interface PilotHelmet {
	id: HelmetId;
	colors: Record<HelmetColor, string>;
}

/** What came of one of the pilot's dealings, for the game to act on and to say. */
export type OvOutcome =
	/** A port will let the pilot land for the rest of this visit to its system. */
	| { type: 'cleared'; port: string }
	/** A patrol found contraband, took it and fined the pilot. With no tons, it found nothing. */
	| { type: 'fined'; faction: FactionId; fine: number; tons: number }
	/** What a boarding party came back with. `fuel` is for the game to put in its tanks. */
	| {
			type: 'plundered';
			ship: string;
			take: PlunderKind;
			text: string;
			fuel?: number;
			emptied?: boolean;
			piece?: number;
	  }
	/** What came of a lesson: the pilot's skill in the language now, and a word they learned with what it is in it. */
	| {
			type: 'taught';
			ship: string;
			language: LanguageId;
			skill: number;
			word?: { word: string; said: string };
			/** How many of the pilot's notes they put into Common, if that's what was asked. */
			notes?: number;
	  }
	/** How trying to speak their language went down with a ship or a port. */
	| { type: 'spoke'; to: string; language: LanguageId; worked: boolean }
	/** Cargo left the hold for space, or came in from it. */
	| { type: 'jettisoned'; good: GoodId; tons: number }
	| { type: 'scooped'; good: GoodId; tons: number; spare?: Spare; find?: RockFind }
	/** Someone else already had the crate. */
	| { type: 'missed' }
	/** A space fish came aboard, or there was no room for it. */
	| { type: 'caught'; kept: boolean }
	/** A ship took the pilot's money for something. */
	| { type: 'paid'; ship: string; why: PayReason; cost: number }
	/** A ship paid a patrol captain to forget what's in its hold. */
	| { type: 'bribed'; ship: string; credits: number }
	/** A port's answer to a demand for tribute: it sends its defenders, gives in, or is let go. */
	| { type: 'tribute'; port: string; step: 'defended' | 'won' | 'released' }
	/** A throw of the dice in a bar, with what's on top of each, from 1 to 6. */
	| {
			type: 'gambled';
			table: number;
			/** What the dice roll by, which decides how they land. */
			seed: number;
			stake: number;
			faces: [number, number, number];
			/** The symbols on any more dice that came in, one list for each time some did. */
			late: number[][];
			/** Which of the first three dice didn't stay, from 0 to 2, if one went, and what took it. */
			lost: { die: number; how: 'exploded' | 'beamed' | 'portal' } | null;
			won: number;
			/** What the table made of it, and how it was worked out. */
			tally: number;
			reckoning: string;
			text: string;
	  };

/**
 * Every ship in the player's own system. `now` and each ship's `at` are server times in ms; `at` is
 * when that update arrived. Only ships that nobody is playing come with a `name`, and
 * maybe a `faction`. Those with a `pilot` are one of `SPECIAL_PILOTS`, and `plain` ones look like
 * any other ship of their class. It's sent when anything but their movement changes, and now and
 * then anyway. `OvMovesMessage` has the rest, for the list with the same `roster`.
 */
export type OvShipsMessage = {
	type: 'ships';
	system: string;
	now: number;
	roster: number;
	ships: (ShipState & {
		id: string;
		at: number;
		name?: string;
		/** What a player calls their ship, if they've named it. */
		shipName?: string;
		/** What earned the title a player goes by, if they do. */
		title?: DeedId;
		worn?: CosmeticId[];
		faction?: FactionId;
		pilot?: string;
		plain?: boolean;
		/** For a ship nobody is playing. */
		behaviorClass?: BehaviorClassId;
		/** What's on a player's ship. */
		fit?: ShipFit;
		full?: number;
		/** The ships a player's browser runs. Null ones are run by someone else already. */
		fight?: { list: number; ships: (FightShip | null)[] };
	})[];
};

/** What happened in another player's fights, as it comes in. */
export type OvFightMessage = {
	type: 'fight';
	system: string;
	now: number;
	by: string;
	news: FightNews;
};

/** The ships that have moved since the last message. */
export type OvMovesMessage = {
	type: 'moves';
	system: string;
	now: number;
	roster: number;
	moves: ShipMove[];
};

/** `ship` is its place in the last list, `flags` has a bit for each of `FLAGS` in `shipMoves.ts`, and `ago` is in ms before `now`. */
export type ShipMove = [
	ship: number,
	x: number,
	y: number,
	vx: number,
	vy: number,
	angle: number,
	flags: number,
	ago: number
];

export type AsteroidSize = 'huge' | 'large' | 'medium' | 'small';

export type AsteroidMaterial =
	| 'stone'
	| 'brown'
	| 'rust'
	| 'carbon'
	| 'ice'
	| 'metal'
	| 'copper'
	| 'crystal';

export type AsteroidStyle = 'lumpy' | 'smooth' | 'faceted' | 'double' | 'slab' | 'long';

export interface RockKind {
	name: string;
	gloss: number;
	tough: number;
	styles: AsteroidStyle[];
}

export type AsteroidLayerId = 'back' | 'level' | 'front';

export type AsteroidSetupId =
	| 'mixed'
	| 'stony'
	| 'iron'
	| 'copper'
	| 'coal'
	| 'icy'
	| 'crystal'
	| 'boulders'
	| 'rubble'
	| 'thick'
	| 'distant'
	| 'passing';

export type RockSettings = Pick<AsteroidField, 'counts' | 'materials' | 'layers'>;

/** A system's asteroids. The same settings always give the same field. */
export interface AsteroidField {
	seed: number;
	/** How many of each size to scatter over the system, before `layers`. */
	counts: Record<AsteroidSize, number>;
	layers?: Record<AsteroidLayerId, number>;
	/** Keeps them between two distances from the middle, in pixels. Anywhere if left out. */
	belt?: [number, number];
	/** Relative share of each material. Ones left out don't appear. */
	materials: Partial<Record<AsteroidMaterial, number>>;
	/** Exactly these rocks, instead of scattering any. */
	placed?: Asteroid[];
}

/** One size class of asteroid. Ranges are [min, max] and each asteroid or shape picks its own values from them. */
export interface AsteroidClass {
	/** Pixels. */
	radius: [number, number];
	/** Different shapes to generate. Asteroids of the class share them, each with its own size, spin and color. */
	shapes: number;
	styles: AsteroidStyle[];
	/** Icosphere subdivisions. Each step has four times the triangles. */
	detail: number;
	/** Height of the large lumps, as a share of the radius. */
	lumps: [number, number];
	/** Number of flat faces sheared off the rock. */
	cuts: [number, number];
	craters: [number, number];
	/** Shortest axis as a share of the longest. */
	squash: [number, number];
	/** Radians per second. */
	spin: [number, number];
}

export interface Asteroid {
	x: number;
	y: number;
	radius: number;
	/** Index into the generated shapes. */
	shape: number;
	axis: [number, number, number];
	spin: number;
	phase: number;
	color: [number, number, number];
	material?: AsteroidMaterial;
	mixed?: AsteroidMaterial;
	vein?: LinearColor;
	/** How far it moves for each pixel the ship does. Only rocks at 1, the default, can be hit. */
	depth?: number;
}

/** Linear RGB. */
export type LinearColor = [number, number, number];

interface PartBase {
	/** The accent tells your own ship from everyone else's, and the faction is who it flies for. */
	color: keyof ShipColors | 'accent' | 'faction';
	/** Adds the same piece on the other side, or has it `only` there. */
	mirror?: boolean | 'only';
	/**
	 * Glows on its own, like a navigation light. On a weapon, `pulse` swells and fades as a charge
	 * does, `flow` runs toward the muzzle in bands, and `fired` is dark until the weapon fires.
	 * `blips` goes on and off at its own pace, like one lamp in a bank of indicators, and `arc`
	 * flashes in fits, like welding.
	 */
	light?: 'steady' | 'blink' | 'pulse' | 'flow' | 'fired' | 'blips' | 'arc';
	/** 0 is matte, 1 is glass. */
	gloss?: number;
	/** Drawn as folded sheet metal in a frame. Only for boxes. */
	container?: boolean;
	/** Fine features repeated across a face, below the scale of the solid parts. */
	surface?: 'ports' | 'radiator' | 'bell' | 'rough' | 'gold';
	/** A window pane that shows what's behind it. */
	clear?: boolean;
	/** Omit disconnected fine detail when drawing the simplified hulls. */
	closeUp?: boolean;
}

/** A box, wedge or cylinder along y. */
export interface BlockPart extends PartBase {
	/** Middle of the piece. */
	at: [number, number, number];
	size: [number, number, number];
	/** Width and height of the front end as a share of the back, for wedges. */
	front?: [number, number];
	/** How far the front end sits below the back. */
	drop?: number;
	/** A cylinder rather than a box. */
	round?: boolean;
	/** Sides of a round section at full detail. */
	segments?: number;
	/** How much is cut off a box's long edges. */
	bevel?: number;
	/** Opens one end, with a hole this share of its size. */
	hollow?: number;
	/** The end that's open, the back one unless this says otherwise. */
	open?: 'front' | 'back';
}

/** A flat piece with any outline seen from above, such as a wing. The outline can't have dents. */
export interface PlatePart extends PartBase {
	plan: [number, number][];
	/** Bottom and top. */
	z: [number, number];
	/** Bottom and top where it's furthest from the middle of the ship, if that differs. */
	outer?: [number, number];
	/** Size of its top as a share of its bottom. */
	top?: number;
}

/** A flat piece with any outline seen from the side, such as a fin. The outline can't have dents. */
export interface SlabPart extends PartBase {
	/** Each corner's y and z. */
	side: [number, number][];
	x: number;
	thick: number;
	/** How far it leans outward for each unit up from `foot`. */
	lean?: number;
	/** The height that `x` is measured at. */
	foot?: number;
}

/** A hoop around y, or part of one. */
export interface RingPart extends PartBase {
	/** Distance from its middle to the middle of its tube. */
	ring: number;
	at: [number, number, number];
	/** The tube's thickness going outward, and its length along y. */
	tube: [number, number];
	/** A round tube, like a tire, rather than a flat band. */
	round?: boolean;
	/** Only part of the way around, as shares of a full turn. 0 is on the right, and it goes up and over. */
	arc?: [number, number];
	/** Its height as a share of its width. */
	squash?: number;
}

/** A smooth body turned around a line along y, like a fuselage or a nacelle. */
export interface LathePart extends PartBase {
	/** Where its middle line crosses x and z. */
	at: [number, number];
	/** Its radius at each y, from the back to the front. A radius of 0 closes it to a point. */
	profile: [number, number][];
	/** Its height as a share of its width. */
	squash?: number;
}

/** A piece between two outlines with as many corners, for spikes, facets and sheets at any angle. */
export interface SolidPart extends PartBase {
	/** Neither outline can have dents, and their corners go in the same order. */
	low: [number, number, number][];
	high: [number, number, number][];
}

/** See-through solar fabric that glows in its own color, shifting toward its edge. */
export interface SailPart extends PartBase {
	/** Rows of points from where the sail is held out to its edge, all with as many points. */
	cloth: [number, number, number][][];
	/** How many panels it's sewn from, side by side. */
	panels: number;
}

/** A smooth surface through a grid of points, for bodies and fins that curve both ways. */
export interface SkinPart extends PartBase {
	/**
	 * Rows of points, all with as many. Seen from outside with the next row up, each row runs from
	 * left to right. Rows that end where they start are shaded as a loop.
	 */
	skin: [number, number, number][][];
}

/** One piece of a ship. Coordinates are x right, y toward the nose, z up. */
export type ModelPart =
	| BlockPart
	| PlatePart
	| SlabPart
	| RingPart
	| LathePart
	| SolidPart
	| SkinPart
	| SailPart;

/** A glowing disc inside a nozzle. */
export interface ShipEngine {
	at: [number, number, number];
	radius: number;
	/** Match the disc to a high-resolution nozzle. */
	segments?: number;
}

/** A small nozzle that slows the ship down. */
export interface ShipRetro {
	at: [number, number, number];
	radius: number;
	/** The way it points, in radians clockwise from the nose. */
	heading: number;
}

/** A soft glow around a lamp, hidden by whatever is in front of it. */
export interface ShipLamp {
	at: [number, number, number];
	/** How far its light reaches, in the model's units. */
	radius: number;
	color: LinearColor;
	/** 1 if left out. */
	strength?: number;
	/** For a lamp that sweeps around, how fast, in radians per second. */
	turns?: number;
}

/** What moves together on a robot arm, from the turntable to what's in its claw. */
export type ArmGroup =
	| 'base'
	| 'upper'
	| 'upperRam'
	| 'fore'
	| 'foreRam'
	| 'hand'
	| 'claw'
	| 'load';

export interface ShipArm {
	/** Its shoulder, elbow, wrist and the end of its claw while it's at rest. */
	joints: [number, number, number][];
	/** Ends in a cutting laser instead of a claw. */
	torch?: boolean;
	/** Where the end of it waits while the gear is on and there's nothing to work on. */
	ready: [number, number, number];
	/** Where it lets go of what it took. */
	drop: [number, number, number];
	/** One list for each of `ARM_GROUPS`. */
	parts: ModelPart[][];
}

export interface ShipShape {
	/** Drawn 2 units long, from -1 at the tail to 1 at the nose. */
	parts: ModelPart[];
	centerHull?: ModelPart[];
	/** Parts that turn around the ship's long axis, and how fast, in radians per second. */
	spinning?: { parts: ModelPart[]; speed: number };
	/** Parts that turn flat on the deck around a line straight up through their pivot, all the time or only while its gear is on (`geared`). */
	turning?: ({ parts: ModelPart[]; at: [number, number] } &
		({ speed: number; geared?: boolean; sweep?: never } | { speed?: never; sweep: number }))[];
	/** Arms that reach for the wreck its salvage arms work on. */
	arms?: ShipArm[];
	/** Rollers that turn while its gear is on, around a line across the ship through `at` (y, z), in radians per second. */
	rolling?: { parts: ModelPart[]; at: [number, number]; speed: number }[];
	/**
	 * A belt that runs aft while its gear is on, in equal stretches from its front to its back end at
	 * height `z`. `speed` is in half ship lengths per second.
	 */
	belt?: { stretches: { parts: ModelPart[] }[]; span: [aft: number, fore: number]; z: number; speed: number };
	/** Lights that go around while its gear is on. */
	beacons?: Hardpoint['at'][];
	/** Places that throw off a few sparks now and then, like a welder at work. */
	sparks?: Hardpoint['at'][];
	engines: ShipEngine[];
	retros?: ShipRetro[];
	lamps?: ShipLamp[];
	/** Shades only what lies flat, for a boxy ship whose walls would look smudged. */
	flatShade?: boolean;
	/** Shades the underside like the decks of large ships, for one with detail there. */
	bellyShade?: boolean;
	/** Taller than it is long, like someone standing up, so its lower parts aren’t shaded as a deck would be. */
	upright?: boolean;
	/** How many times finer its panel lines are than usual, for a ship built to look larger than it is. */
	panels?: number;
	/** Where weapons can go. A ship only has as many as its specs allow, the first ones first. */
	hardpoints: {
		guns: Hardpoint['at'][];
		turrets: Hardpoint['at'][];
		/** Its main battery. A ship always has all of these. */
		heavy?: Omit<Hardpoint, 'mount'>[];
		/** How large its guns and turrets are drawn, in the model's units. By the ship's length if left out. */
		size?: number;
	};
}

/**
 * Guns fire straight ahead, and turrets turn to aim. Heavy mounts are turrets for a ship's main
 * battery. Secondaries are inside the hull, and take what's launched, dropped or sent out.
 */
export type MountKind = 'gun' | 'turret' | 'heavy' | 'secondary';

/** How a pilot's hardpoint fires: with the trigger, by itself as well at what it can go after, or not at all. */
export type FireMode = 'manual' | 'auto' | 'hold';

/** A place on a ship for a weapon, in the model's coordinates. */
export interface Hardpoint {
	mount: MountKind;
	at: [number, number, number];
	/** How large its weapon is drawn, in the model's units. By the ship's length if left out. */
	size?: number;
	/** How far a turret can turn to either side of where it faces, in radians. All the way around if left out. */
	arc?: number;
	/** Where a turret points at rest, in radians clockwise from the nose. The nose if left out. */
	facing?: number;
	/** What a heavy mount comes with. A naval battery if left out. */
	outfit?: OutfitId;
}

export type WeaponId =
	| 'yellow-bolt'
	| 'blue-bolt'
	| 'blue-fan'
	| 'slow-bomb'
	| 'fast-bomb'
	| 'emp-bomb'
	| 'cockpit-mine'
	| 'cockpit-emp-mine'
	| 'burst'
	| 'repel'
	| 'antiwarp'
	| 'decoy'
	| 'laser'
	| 'pulse-laser'
	| 'heavy-laser'
	| 'particle-beam'
	| 'lance'
	| 'ion-cannon'
	| 'plasma-cannon'
	| 'autocannon'
	| 'rotary-cannon'
	| 'mass-driver'
	| 'scatter-gun'
	| 'railgun'
	| 'laser-turret'
	| 'point-defense'
	| 'autocannon-turret'
	| 'beam-turret'
	| 'flak-turret'
	| 'ion-turret'
	| 'plasma-turret'
	| 'missile-turret'
	| 'rail-turret'
	| 'naval-gun'
	| 'rail-battery'
	| 'lance-battery'
	| 'mortar-battery'
	| 'artillery'
	| 'rocket'
	| 'hammer-rocket'
	| 'missile'
	| 'dart-missile'
	| 'stiletto'
	| 'swarm'
	| 'deluge'
	| 'torpedo'
	| 'heavy-torpedo'
	| 'emp-torpedo'
	| 'disabling-torpedo'
	| 'interceptor'
	| 'cluster'
	| 'bomblet'
	| 'bomb'
	| 'mine'
	| 'mining-laser'
	| 'mining-turret'
	| 'heavy-mining-laser'
	| 'heavy-mining-turret'
	| 'breaching-charge'
	| 'repulsor'
	| 'hornet'
	| 'cruise-missile'
	| 'javelin'
	| 'breaker'
	| 'emp-missile'
	| 'scorcher'
	| 'snare'
	| 'anchor'
	| 'phase-cannon'
	| 'phase-turret'
	| 'needler'
	| 'scrambler'
	| 'corroder'
	| 'tank-piercer'
	| 'disruptor'
	| 'breach-turret'
	| 'shadow-rail'
	| 'shadow-turret'
	| 'furnace-cannon'
	| 'furnace-turret'
	| 'slag-gun'
	| 'melter'
	| 'melter-turret'
	| 'prism-turret'
	| 'longbow'
	| 'helix-turret'
	| 'tractor-beam'
	| 'tractor-turret'
	| 'tractor-beam-b'
	| 'tractor-turret-b'
	| 'salvage-cutter'
	| 'salvage-turret'
	| 'salvage-arm'
	| 'repair-turret'
	| 'emp-mine'
	| 'repair-bot';

/**
 * How a shot travels, after Escape Velocity's guidance modes. A bolt flies straight at its speed, a beam
 * reaches its whole range at once, a rocket speeds up as it goes, a missile also steers for a target,
 * a torpedo is a slow and heavy one that only bothers with large targets, and a bomb drifts off with
 * the ship's speed until something comes near. A drone stays with the ship that sent it out.
 */
export type WeaponGuidance = 'bolt' | 'beam' | 'rocket' | 'missile' | 'torpedo' | 'bomb' | 'drone';

/** What a hit is made of. Each has an entry in `DAMAGE_TYPES`, which says how shields and hulls show it. */
export type DamageType = 'energy' | 'kinetic' | 'explosive' | 'thermal' | 'emp';

/** How a shot is drawn on its way, and what its muzzle flash looks like. */
export type ShotLook =
	| 'bolt'
	| 'pulse'
	| 'slug'
	| 'shell'
	| 'rail'
	| 'plasma'
	| 'ion'
	| 'flak'
	| 'rocket'
	| 'missile'
	| 'torpedo'
	| 'bomb'
	| 'mine'
	| 'beam'
	| 'lance'
	| 'mining'
	| 'repulsor'
	| 'phase'
	| 'flechette'
	| 'melt'
	| 'prism'
	| 'needle'
	| 'helix'
	| 'tractor'
	| 'grab'
	| 'repair'
	| 'drone'
	| 'dark'
	| 'hot';

/** What a missile's body looks like on its way. */
export type MissileBody = 'standard' | 'micro' | 'dart' | 'cruise' | 'sprint' | 'warhead';

/** Every model a shot can be drawn with: the missile bodies, and those of torpedoes, mines, bombs, drones, the bobber on a fishing line and message beacons. */
export type ShotModelId = MissileBody | 'torpedo' | 'mine' | 'bomb' | 'drone' | 'sputnik' | 'beacon' | 'crate' | FindModelId;

/** Those of what hidden signals come from, of each artifact, and of what rocks have in them once in a long while. */
export type FindModelId =
	| ArtifactId
	| 'relic'
	| 'strongbox'
	| 'recorder'
	| 'stars-card'
	| 'stray-helmet';

/**
 * What a part of a shot's model is painted with. `warhead` is the weapon's own color, `lamp` a light
 * in that color that can blink, and `motor` the glow of its engine.
 */
export type ShotPaint = 'steel' | 'dark' | 'pale' | 'black' | 'warhead' | 'lamp' | 'motor';

/**
 * A round piece: rings of [how far along its axis, radius]. Left alone it runs back from the nose,
 * where along is in lengths of the shot and the radius in its widths.
 */
export interface ShotLathe {
	lathe: [number, number][];
	paint: ShotPaint;
	/** Where it starts and the way it runs, for pieces that stick out of the body. */
	at?: [number, number, number];
	axis?: [number, number, number];
	/** How many flat sides it has around, where the usual is too many or too few. */
	sides?: number;
}

/** A flat piece standing out from the body: its outline as [how far back, how far out], once for each turn around the body. */
export interface ShotFin {
	fin: [number, number][];
	paint: ShotPaint;
	/** Degrees around the body, from straight up. */
	turns: number[];
}

/** A block, by its width, length and height, with its middle at `at`. */
export interface ShotBox {
	box: [number, number, number];
	paint: ShotPaint;
	at?: [number, number, number];
}

export interface ShotModel {
	parts: (ShotLathe | ShotFin | ShotBox)[];
	/** Whether the shot's place is its middle, as for things that are dropped, and not the tip of its nose. */
	centered?: boolean;
	/** How wide it's drawn, as a share of the weapon's `width`, which also decides how easily it's shot down. */
	girth?: number;
	/** How far it reaches from its middle at most, in its lengths, for things that aren't shaped like a missile. */
	reach?: number;
	/** Radians a second that it rolls around its length on its way. */
	roll?: number;
	/** Radians a second that it turns end over end, for things that drift. */
	tumble?: number;
}

/** What a hit can do to a ship for a while, besides damage. */
export type ShipPart = 'engines' | 'steering' | 'weapons' | 'generator' | 'internals';

export type AilmentKind =
	| 'emp'
	| 'slow'
	| 'interdict'
	| 'scramble'
	| 'corrode'
	| 'leak'
	| 'disrupt';

/**
 * What a weapon leaves a ship with. EMP takes its weapons offline, slow holds back its engines, an
 * interdictor keeps it out of hyperspace, and a scrambler fuzzes its instruments and throws off its
 * aim. Corrosion eats its hull, a leak loses it fuel and some thrust, and a disrupted shield loses
 * more to each hit.
 */
export interface WeaponEffect {
	kind: AilmentKind;
	/** How long it lasts. With 0, each hit adds `strength` and it wears off by itself, as a tractor's hold does. */
	seconds: number;
	/** 0 to 1, for those that come in degrees. 1 if left out. */
	strength?: number;
}

/** How a hit shows on a shield, where that isn't just by its kind of damage. */
export type ShieldSting = 'breaker' | 'phase' | 'soft';

/** Which model a weapon is drawn with on its hardpoint. Each has an entry in `WEAPON_MODELS`. */
export type WeaponLook =
	| 'gun'
	| 'pulse'
	| 'heavy-gun'
	| 'emitter'
	| 'lance'
	| 'ion'
	| 'plasma'
	| 'cannon'
	| 'rotary'
	| 'driver'
	| 'scatter'
	| 'rail'
	| 'turret'
	| 'mini'
	| 'cannon-turret'
	| 'beam-turret'
	| 'flak-turret'
	| 'ion-turret'
	| 'plasma-turret'
	| 'missile-turret'
	| 'rail-turret'
	| 'drill-turret'
	| 'grabber'
	| 'battery'
	| 'rail-battery'
	| 'lance-battery'
	| 'mortar-battery'
	| 'artillery'
	| 'pod'
	| 'heavy-pod'
	| 'launcher'
	| 'seeker'
	| 'swarm'
	| 'deluge'
	| 'tube'
	| 'heavy-tube'
	| 'interceptor'
	| 'cluster'
	| 'rack'
	| 'mine-rack'
	| 'drill'
	| 'repulsor';

/** What a missile or torpedo can go after. */
export interface WeaponSeeker {
	/** The closest rock ahead, when station defenses fire it. */
	rocks: boolean;
	/** The ship that's targeted. It never picks one by itself. */
	ships: boolean;
	/** Missiles and torpedoes coming the other way, for ones made to stop them. */
	shots?: boolean;
	/** The smallest thing it can follow, in pixels across. */
	smallest: number;
	/** The largest ship it bothers with, in pixels long, for ones made to catch fighters. Any size if left out. */
	largest?: number;
	/** How far off its nose it can see, in radians. It loses whatever gets outside of that. */
	view: number;
}

/** What a guided missile follows to its target. A jammer works against one of them. */
export type LockKind = 'heat' | 'radar' | 'wake' | 'field';

/** How strongly a ship jams each kind, 0 to 1. */
export type Jamming = Partial<Record<LockKind, number>>;

/** How a turret turns and picks what to fire at. Angles are in radians. */
export interface TurretHandling {
	/** The fastest it turns in a second. */
	turn: number;
	/** How much faster it turns each second, up to that. It slows down the same way. At once if left out. */
	gain?: number;
	/** How close to its aim it has to be to fire. */
	aim: number;
	/** Goes for small rocks first, or stays on the largest one. The closest if left out. */
	prefers?: 'small' | 'large';
	/** What it aims at: only rocks, as mining tools do, or only ships. Left out, it's ships, and rocks too on station defenses. */
	targets?: 'rocks' | 'ships';
	/** Shoots at missiles and torpedoes coming in, before anything else. */
	intercepts?: boolean;
	/** How far the weapon itself can turn to either side, whatever its hardpoint allows. */
	arc?: number;
}

/** The smoke a rocket, missile or torpedo leaves behind. */
export interface WeaponSmoke {
	/** Seconds until it's gone, so faster ones have longer trails. */
	life: number;
	/** Half its width in pixels, when new and when gone. */
	width: number;
	endWidth: number;
	/** 0 for none, 1 for thick. */
	density: number;
	color: LinearColor;
}

/** Several shots from one pull of the trigger, one after another. */
export interface WeaponSalvo {
	count: number;
	/** Seconds between two of them. */
	gap: number;
	/** How far apart the first and last leave, in radians. */
	fan: number;
}

/** A shot that breaks up into smaller ones. */
export interface WeaponSplit {
	into: WeaponId;
	count: number;
	/** How close to its target it breaks up, in pixels. It also does at the end of its flight. */
	near: number;
	/** How far apart the pieces leave, in radians. */
	fan: number;
}

/** How a weapon fires. Times are in seconds and speeds in pixels per second. */
export interface Weapon {
	id: WeaponId;
	guidance: WeaponGuidance;
	look: WeaponLook;
	/** What its damage is made of. */
	type: DamageType;
	/** How its shots are drawn. */
	shot: ShotLook;
	/** Between two shots. */
	reload: number;
	/** How long a shot flies before it's gone. For a beam, how long it shows. */
	life: number;
	/** On top of the ship's own. */
	speed: number;
	/** How far a beam reaches, in pixels, where that isn't its speed times its life. */
	reach?: number;
	/** Shields have to be down before the hull takes any. Rocks only take hull damage. */
	damage: { shield: number; hull: number };
	/** How many times harder it wears down rocks than hulls, for mining tools. */
	rocks?: number;
	/** The most a shot strays to either side, in radians. */
	spread: number;
	/** How hard it pushes what it hits, in tons times pixels per second. */
	impact: number;
	color: LinearColor;
	/** Of a shot, in pixels. */
	length: number;
	width: number;
	/** How bright its muzzle flash is, where 1 is ordinary. */
	flash?: number;
	/** Seconds for its barrels to slide back out after a shot, if it's not a light weapon. */
	recoil?: number;
	/** For weapons on turrets. */
	turret?: TurretHandling;
	/** Rockets and missiles: how fast they speed up. */
	acceleration?: number;
	/** Missiles and torpedoes: radians a second they turn toward their target. */
	homing?: number;
	seeker?: WeaponSeeker;
	smoke?: WeaponSmoke;
	/** How far its blast reaches, for those that explode. */
	blast?: number;
	/** How many shots it takes to stop it on its way, for missiles and torpedoes. One if left out. */
	durability?: number;
	/** Goes off this close to what it's after, in pixels, rather than having to touch it. */
	fuse?: number;
	/** Shots that leave at once, each with the weapon's damage, like a shotgun. */
	pellets?: number;
	salvo?: WeaponSalvo;
	/** How far missiles swing from side to side on their way, in radians. */
	weave?: number;
	/** For missiles thrown out sideways before they turn in: seconds they coast, and how fast, in pixels per second. */
	swirl?: { seconds: number; speed: number };
	/** Goes on through what it hits, keeping this share of its damage each time. */
	pierce?: number;
	splits?: WeaponSplit;
	/** Seconds that a hit keeps a shield from recharging. */
	stall?: number;
	/** Goes on a secondary, and is fired with its key rather than with the guns. */
	secondary?: boolean;
	/** Fires by itself whenever it has something to go after. */
	auto?: boolean;
	/** How a missile's body is drawn. By its kind of shot if left out. */
	body?: MissileBody;
	/**
	 * Missiles that drift out slowly while they turn to where their target will be, then light up
	 * `delay` seconds in and fly there in a straight line at `speed`.
	 */
	sprint?: { delay: number; speed: number; acceleration: number };
	/** The share of its hull damage that goes off behind a shield that holds. */
	bypass?: number;
	/** How many times harder than usual it heats the zone of the shield it hits. */
	strain?: number;
	/** How many times its hull damage it does through a zone of the shield that has broken. */
	breach?: number;
	/** Glances off a shield that holds and flies on, doing only this share of its shield damage. */
	ricochet?: number;
	/** Does no hull damage to a ship that has lost its power, so it never breaks one up. */
	sparesWrecks?: boolean;
	/** Keeps burning on a bare hull: this much hull damage in all, over `seconds`. */
	burn?: { seconds: number; hull: number };
	effect?: WeaponEffect;
	/** Heat a hit adds to the ship, on top of what its damage does. */
	heat?: number;
	/** How hard a tractor beam pulls, in tons times pixels per second for each hit. */
	tractor?: number;
	/** For tractor beams that pull in ships. The others only pull in crates. */
	pullsShips?: boolean;
	/** For tools that take wrecks apart: tons each hit cuts off, the chance that a piece of equipment comes out in one piece, and whether it draws the wreck in. */
	salvage?: { tons: number; care: number; draws?: boolean };
	/** Mends the ship it's pointed at instead of harming it, this much for each hit. */
	mends?: { shield: number; hull: number };
	/** For drones: the share of its own ship's hull that one mends before it's spent. Less on long ships. */
	repairs?: number;
	/** For beams: the shares of its damage it does right at the barrel and at the end of its reach. */
	falloff?: [near: number, far: number];
	/** More colors for shots that have several, after `color`. */
	colors?: LinearColor[];
	sting?: ShieldSting;
	/** What a shot takes out of a fighter's bar, where that isn't by its damage. */
	energy?: number;
	/** Pixels per second it throws a small ship away at. */
	push?: number;
	/** Pixels per second that firing it throws its own ship back at. */
	kick?: number;
	/** Seconds after it's fired before it can hit anything. */
	arms?: number;
	/** Goes off around the ship, so there's nothing to aim. */
	around?: boolean;
}

/** How one kind of damage shows, and what it's called. */
export interface DamageKind {
	id: DamageType;
	name: string;
	description: string;
	/** The light a shield gives off when hit by it, which is mixed with the weapon's own color. */
	shield: LinearColor;
	/** The color of its name in lists, easier to tell apart than the light. */
	tone: string;
}

/** A weapon that isn't quite like the others of its kind. Each has an entry in `WEAPON_EDITIONS`. */
export type WeaponEditionId =
	| 'gold'
	| 'damaged'
	| 'salvaged'
	| 'smuggled'
	| 'tuned'
	| 'military'
	| 'experimental';

/** What an edition changes about a weapon. Each number multiplies the weapon's own, so 1 changes nothing. */
export interface WeaponEdition {
	id: WeaponEditionId;
	/** Goes in front of the weapon's name. */
	name: string;
	description: string;
	damage: number;
	/** Seconds between shots, so below 1 is faster. */
	reload: number;
	range: number;
	/** How far shots stray, so below 1 is more accurate. */
	spread: number;
	/** How fast a turret turns and a missile steers. */
	handling: number;
	mass: number;
	price: number;
}

export type OutfitId =
	| 'yellow-bolt'
	| 'blue-bolt'
	| 'blue-fan'
	| 'slow-bomb'
	| 'fast-bomb'
	| 'emp-bomb'
	| 'cockpit-mine'
	| 'cockpit-emp-mine'
	| 'burst'
	| 'repel'
	| 'antiwarp'
	| 'decoy'
	| 'laser'
	| 'laser-turret'
	| 'point-defense'
	| 'naval-battery'
	| 'particle-beam'
	| 'rocket-pod'
	| 'missile-launcher'
	| 'dart-launcher'
	| 'torpedo-tube'
	| 'bomb-rack'
	| 'afterburner'
	| 'mass-damper'
	| 'shield-booster'
	| 'hull-plating'
	| 'mass-scanner'
	| 'faction-scanner'
	| 'threat-analyzer'
	| 'retro-thrusters'
	| 'inertia-dampeners'
	| 'fuel-tank'
	| 'fuel-scoop'
	| 'engine-tune'
	| 'overdrive'
	| 'vectored-thrusters'
	| 'repair-drones'
	| 'shield-capacitor'
	| 'hyperspace-computer'
	| 'fade'
	| 'pulse-laser'
	| 'heavy-laser'
	| 'lance'
	| 'ion-cannon'
	| 'plasma-cannon'
	| 'autocannon'
	| 'rotary-cannon'
	| 'mass-driver'
	| 'scatter-gun'
	| 'railgun'
	| 'autocannon-turret'
	| 'beam-turret'
	| 'flak-turret'
	| 'ion-turret'
	| 'plasma-turret'
	| 'missile-turret'
	| 'rail-turret'
	| 'rail-battery'
	| 'lance-battery'
	| 'mortar-battery'
	| 'artillery-battery'
	| 'hammer-rockets'
	| 'stiletto-launcher'
	| 'swarm-rack'
	| 'deluge-rack'
	| 'heavy-torpedo-tube'
	| 'emp-torpedo-tube'
	| 'disabling-torpedo-tube'
	| 'interceptor-launcher'
	| 'cluster-launcher'
	| 'mine-layer'
	| 'mining-laser'
	| 'mining-turret'
	| 'heavy-mining-laser'
	| 'heavy-mining-turret'
	| 'breaching-charges'
	| 'repulsor'
	| 'reactive-armor'
	| 'hardened-circuits'
	| 'heat-sink'
	| 'radiators'
	| 'reflective-plating'
	| 'coolant-flush'
	| 'escape-pod'
	| 'inertialess-drive'
	| 'running-start'
	| 'fold-coil'
	| 'area-map'
	| 'extra-racking'
	| 'hornet-pod'
	| 'cruise-launcher'
	| 'javelin-launcher'
	| 'breaker-launcher'
	| 'emp-launcher'
	| 'scorcher-launcher'
	| 'snare-launcher'
	| 'anchor-launcher'
	| 'phase-cannon'
	| 'phase-turret'
	| 'needler'
	| 'scrambler'
	| 'corroder'
	| 'tank-piercer'
	| 'disruptor'
	| 'breach-turret'
	| 'shadow-rail'
	| 'shadow-turret'
	| 'furnace-cannon'
	| 'furnace-turret'
	| 'slag-gun'
	| 'melter'
	| 'melter-turret'
	| 'prism-turret'
	| 'longbow'
	| 'helix-turret'
	| 'tractor-beam'
	| 'tractor-turret'
	| 'tractor-beam-b'
	| 'tractor-turret-b'
	| 'salvage-cutter'
	| 'salvage-turret'
	| 'salvage-arm'
	| 'repair-turret'
	| 'survey-probes'
	| 'survey-probes-2'
	| 'survey-probes-3'
	| 'cloaking-device'
	| 'shroud'
	| 'cloak-scanner'
	| 'ping-amplifier'
	| 'ping-capacitor'
	| 'ore-pinger'
	| 'cargo-scoop'
	| 'bulk-scoop'
	| 'gas-scoop'
	| 'lightning-rod'
	| 'signal-filter'
	| 'boarding-crew'
	| 'hold-extension'
	| 'cloak-relay'
	| 'map-inner'
	| 'map-hallam-reach'
	| 'map-cordon'
	| 'map-array'
	| 'map-orchard'
	| 'map-shoals'
	| 'map-free'
	| 'map-gutter'
	| 'map-border'
	| 'cargo-scanner'
	| 'contraband-scanner'
	| 'flare-launcher'
	| 'radar-jammer'
	| 'wake-masker'
	| 'field-damper'
	| 'ecm-suite'
	| 'passenger-cabin'
	| 'cabin-block'
	| 'passenger-deck'
	| 'passenger-wing'
	| 'emp-mine-layer'
	| 'repair-bot-bay';

/** What an outfit changes about the ship it's on. */
export interface OutfitEffects {
	afterburner?: boolean;
	/** Share of the ship's mass that still counts for how far out it has to be to jump. */
	jumpMass?: number;
	/** Added to the ship's specs. */
	shield?: number;
	shieldRecharge?: number;
	health?: number;
	/** The radar shows how heavy ships are. */
	scanMass?: boolean;
	/** The radar shows who ships fly for. */
	scanFaction?: boolean;
	/** The radar shows whether ships are friends. */
	scanThreats?: boolean;
	/** Slows the ship down without turning it around first. */
	retroThrusters?: boolean;
	/** Slows the ship down on its own whenever the engines are off. */
	inertiaDampeners?: boolean;
	/** The ship always moves the way it points, and brakes without turning around. */
	inertialess?: boolean;
	/** Jumps without stopping first. */
	runningJump?: boolean;
	/** Multiplies the time that charging and hyperspace take, so below 1 is quicker. */
	jumpTime?: number;
	/** How many jumps away the map fills systems in without the player having been there. */
	charts?: number;
	/** The regions it has a map of, which shows more than an area map does, but only there. */
	zoneMaps?: string[];
	/** Share added to the ship's upgrade space, where 0.1 is 10% more. */
	space?: number;
	/** Tons added to the hold. */
	cargo?: number;
	/** The ship's cloak hides the escorts flying with it too. */
	cloakEscorts?: boolean;
	/** Extra fuel the ship can carry. */
	fuel?: number;
	/** How many more passengers the ship has room for. */
	passengers?: number;
	/** Fuel gathered each second far from any star. See `scoopRate` for close to one. */
	fuelRegen?: number;
	/** Shares added to the ship's top speed, acceleration and turning, where 0.1 is 10% more. */
	speed?: number;
	acceleration?: number;
	turning?: number;
	/** Hull mended each second. */
	healthRepair?: number;
	autoJump?: boolean;
	/** F fades the ship out of sight for a moment, and everyone after it loses track of it. */
	fade?: boolean;
	/** P launches survey probes at planets. The grade, 1 to 3: a higher one scans more of a big planet. */
	probes?: number;
	/** F hides the ship for as long as it can pay for it. */
	cloak?: CloakEffect | null;
	/** Shows cloaked ships. */
	seesCloaked?: boolean;
	/** Share added to the strength of the ship's radar ping, where 0.1 is 10% more. */
	pingPower?: number;
	/** Multiplies the time between pings, so below 1 is quicker. */
	pingRest?: number;
	/** Pings mark the rocks that have ore in them. */
	pingOre?: boolean;
	/** Rocks the ship breaks leave what's in them, which it pulls in from this many pixels off its hull. */
	scoop?: number;
	/** The ship takes in gas from this many pixels off its hull as it flies through a cloud. */
	gasScoop?: number;
	/** Lightning that hits the ship does nothing to it, and some of it ends up in the hold. */
	catchesLightning?: boolean;
	/** The share of a system's sensor interference this takes away, 0 to 1. */
	clearsInterference?: number;
	/** Added to the chance of capturing a boarded ship, where 0.1 is ten points more. */
	boarding?: number;
	/** The target readout shows what a ship is carrying. */
	scanCargo?: boolean;
	/** Staying close to a targeted ship shows whether it carries anything illegal. */
	scanContraband?: boolean;
	/** Shakes off missiles that are after the ship, by what they follow. */
	jam?: Jamming;
	/** The share of each kind of damage that the ship shrugs off, where 0.25 is a quarter less. */
	resist?: Partial<Record<DamageType, number>>;
	/** Shares added to how much heat the ship holds and how fast it cools, where 0.1 is 10% more. */
	heatRoom?: number;
	cooling?: number;
	/** The share of the heat from hits that the ship shrugs off. */
	heatResist?: number;
	/** V gets rid of this share of the ship's heat at once. */
	coolantFlush?: number;
	/** Carries the pilot clear when the ship is destroyed, which then comes back in better shape. */
	escapePod?: boolean;
}

/** How a cloaking device works, each drawback its own switch as in EV Nova. */
export interface CloakEffect {
	/** Fuel it burns each second, and the share of the full shield it eats each second. */
	fuel: number;
	shield: number;
	/** Seconds to fade out, and back in. */
	fade: number;
	/** The shield drops while it's on. */
	dropsShield: boolean;
	/** A hit knocks it off. */
	breaksOnHit: boolean;
}

/** The outfitter's sections, in order. */
export type OutfitGroup =
	| 'guns'
	| 'turrets'
	| 'launchers'
	| 'tools'
	| 'defense'
	| 'engines'
	| 'electronics'
	| 'cabins';

export interface Outfit {
	id: OutfitId;
	group: OutfitGroup;
	name: string;
	description: string;
	/** In tons, out of the ship's `upgradeSpace`. */
	mass: number;
	/** In credits. */
	price: number;
	/** The kind of hardpoint it takes, or null for equipment inside the ship. */
	mount: MountKind | null;
	weapon: WeaponId | null;
	/** Only fits ships with this flag. */
	needs?: keyof ShipFlags;
	/** The only ships it goes on, for a weapon built into one design. Any ship with the hardpoint if left out. */
	onlyOn?: ShipClassId[];
	/** The only classes whose ships it goes on. Ships of any class if left out. */
	careers?: CareerId[];
	/** The lowest tech level of a port that sells it. Worked out from its price if left out. */
	tech?: number;
	/** The class of ship it's made for. Worked out from its weight if left out. */
	sizeClass?: SizeClassId;
	/** Factions whose patrols fine a pilot they find carrying it. */
	illegal?: FactionId[];
	/** The only places that sell it, by region or by who runs them, and the standing it takes. Always in stock there. */
	soldBy?: { region?: string; faction?: FactionId; standing?: number };
	/** Never sold at an outfitter or found aboard a ship. */
	notSold?: boolean;
	/** The Codex only shows it to admins. */
	secret?: boolean;
	effects: OutfitEffects;
}

/** Something a pilot is allowed to do: buy a class of ship or weapon, or anything in `opens`. */
export type LicenseId =
	| 'ordnance'
	| 'heavy-weapons'
	| 'heavy-ships'
	| 'capital-ships'
	| 'mail-corps'
	| 'gutter-pass'
	| 'freight-license'
	| 'tally-staff'
	| 'navy-commission'
	| 'research-pass';

export interface License {
	name: string;
	about: string;
	/** What a Port office asks for it. Null is only earned from a mission. */
	price: number | null;
	/** The one faction whose Port offices sell it, and the standing it takes. Any will do if left out. */
	from?: { faction: FactionId; standing: number };
	/** The class of ship it takes to get it, and to use it. */
	career?: CareerId;
	/** Things that take this license, by ID. Whatever no license lists is open to everyone. */
	opens?: {
		/** Ships that shipyards only sell to holders. */
		ships?: ShipClassId[];
		/** Planets and stations that only let holders land. */
		ports?: string[];
		/** Gateways and wormholes that only let holders through. */
		gates?: string[];
		/** Factions whose ships don't start fights with holders. */
		truce?: FactionId[];
	};
}

/** What a ship is fitted with. */
export interface ShipFit {
	/** One for each of the ship's hardpoints, its guns and then its turrets. Null is empty. */
	mounts: (OutfitId | null)[];
	/** Equipment that doesn't take a hardpoint, at most one of each. */
	outfits: OutfitId[];
	/** Which edition the weapon on each hardpoint is, for those that aren't the usual one. */
	editions?: (WeaponEditionId | null)[];
}

/** Something about a ship's shape that can be changed, such as its wingspan. */
export interface ShipDetail {
	label: string;
	min: number;
	max: number;
	step: number;
	start: number;
	/** What each value is called, from 0 up, for a detail that's a choice rather than an amount. */
	names?: string[];
	usual?: number[];
}

export type Capacity = 'cargo' | 'passengers' | 'fuel';

export interface CapacityGraphic {
	of: Capacity;
	detail: string;
	mix?: string;
}

export interface ShipModel {
	/** Those that differ from the colors other ships start with. */
	colors?: Partial<ShipColors>;
	/** Index into `FINISHES`. 0 if left out. */
	finish?: number;
	details: Record<string, ShipDetail>;
	capacity?: CapacityGraphic;
	/** Called with a value for each of the details. */
	build: (details: Record<string, number>) => ShipShape;
}

export interface ShipColors {
	hull: LinearColor;
	plating: LinearColor;
	trim: LinearColor;
	nozzles: LinearColor;
	glass: LinearColor;
	windows: LinearColor;
	crates: LinearColor;
	otherCrates: LinearColor;
	leftLight: LinearColor;
	rightLight: LinearColor;
}

export interface ShipLook {
	/** Whether the navigation lights are on. */
	powered: boolean;
	/** Multiplies how shiny each part is. */
	shine: number;
	/** What the hull is made of, as an index into `FINISHES`. */
	finish: number;
	/** How strongly that material shows, 0 to 1. */
	texture: number;
	/** How dark the gaps between plates are, 0 to 1. */
	panelLines: number;
	/** Dirt and faded paint, 0 to 1. */
	wear: number;
	/** 0 is intact, 1 is full of holes. */
	damage: number;
	/** Where the wear and damage are. */
	seed: number;
	colors: ShipColors;
	/** A value for each of its model's `details`. */
	details: Record<string, number>;
}

/** What a ship can take and carry. */
export interface ShipSpecs {
	health: number;
	/** Regained each second, like `shieldRecharge`. */
	healthRepair: number;
	shield: number;
	shieldRecharge: number;
	/** In tons, like `mass` and `upgradeSpace`. */
	cargo: number;
	/** How many people it has room for besides its crew, before any cabins are fitted. */
	passengers: number;
	/** In jumps. */
	fuel: number;
	mass: number;
	upgradeSpace: number;
	/** How many hardpoints it has of each kind. */
	guns: number;
	turrets: number;
	/** How many secondaries it has, up to 4. */
	secondaries: number;
	/** In credits. */
	price: number;
	/** The goods that take less space in its hold. */
	specialty: CargoGroupId;
	/** How many tons of them take the space of one. */
	specialtyRoom: number;
}

export interface ShipFlags {
	canHaveHangarBay: boolean;
	/** Small enough to be carried in another ship's hangar bay. */
	fitsInHangarBay: boolean;
	/** Has nozzles that can be fitted with retro thrusters. */
	canUseRetroThrusters: boolean;
	/** Comes with retro thrusters, so they never need fitting. */
	hasRetroThrusters: boolean;
	/** Slows down on its own whenever the engines are off. */
	hasInertiaDampeners: boolean;
	/** Built like a ship but hardly moves once it's somewhere, such as a floating city. */
	stationary: boolean;
	/** Only there to be seen: it can't be targeted, aimed at or hit. */
	untargetable: boolean;
	/** Ships nobody is playing may fly it in random colors when no faction paints it. */
	allowRandomPalette: boolean;
	/** Takes the paint scheme of the faction it flies for. */
	takesLivery: boolean;
}

export interface ShipStats {
	/** Pixels per second. */
	maxSpeed: number;
	/** Pixels per second, gained each second of thrust. */
	acceleration: number;
	/** Radians per second. */
	turnRate: number;
	/** How far it rolls in a full-speed turn, in radians. Only for looks. */
	lean: number;
	/** Nose to tail in pixels. */
	length: number;
}

/** A pilot's own ship. */
export interface SavedShip extends ShipFit {
	shipClass: ShipClassId;
	/** What the pilot calls it. Left out, it goes by its class. */
	name?: string;
	/** Only those that differ from the ship's class, so that retuning a class reaches everyone who flies it. */
	stats: Partial<Pick<ShipStats, 'maxSpeed' | 'acceleration' | 'turnRate'>>;
	/** Fuel left. Left out means full. */
	fuel?: number;
	/** Rounds left on each hardpoint, by its index. Null, or left out, is full. */
	rounds?: (number | null)[];
	/** How many of its fighters or drones it has lost since it last landed. Left out means none. */
	craftLost?: number;
	/** No yard takes it, and it doesn't count toward how many ships a pilot can own. */
	notForSale?: true;
}

/** A ship the pilot owns and isn't flying, at the shipyard where they left it. */
export interface StoredShip {
	id: string;
	ship: SavedShip;
	system: string;
	port: string;
}

/** A ready-made ship for testers, so everyone testing something flies the same thing. */
export interface TestShip {
	id: string;
	name: string;
	/** What it's for testing. */
	purpose: string;
	shipClass: ShipClassId;
	/** Weapons for each kind of hardpoint, repeated in turn across them. Null leaves one empty. */
	gun?: (OutfitId | null)[];
	turret?: (OutfitId | null)[];
	/** Left out, heavy hardpoints keep what the ship comes with. */
	heavy?: (OutfitId | null)[];
	/** Left out, secondaries carry what the ship comes with. */
	secondary?: (OutfitId | null)[];
	outfits: OutfitId[];
}

/** What a visitor may do in the game, from their account's flags. */
export interface OvRights {
	play: boolean;
	/** Testing bypasses: swapping and refitting ships anywhere, special ships, skipping a course. */
	test: boolean;
	/** Changing names, descriptions and other texts. */
	text: boolean;
	/** Changing prices, stats and other numbers, and ships' looks. */
	tune: boolean;
	/** Admin views, such as each ship's purpose. */
	admin: boolean;
	/** The editors, which write the game's source files, so only on the dev machine. */
	edit: boolean;
	/** Everyone's accounts and what they may do in the game, for the site's owner. */
	accounts: boolean;
}

/** Who or what did damage to the own ship, as it was when it did. */
export interface DamageSource {
	name: string;
	/** Its class and who it flies for. */
	detail: string;
	shipClass?: ShipClassId;
}

/** What one weapon of one ship has taken off the own ship. */
export interface DamageEntry extends DamageSource {
	weapon: string;
	shield: number;
	hull: number;
}

/** A ship that hurt the own one, and how much damage it did in all. */
export interface Attacker {
	shipClass: ShipClassId;
	damage: number;
}

/** How the own ship was lost, for the window that says so. */
export interface DeathReport {
	/** What did the last of the damage, if anything is known to have. */
	killer: DamageEntry | null;
	shield: number;
	hull: number;
	/** Hull damage past what it took to destroy the ship. */
	overkill: number;
	/** Everything that did damage, the worst first. */
	entries: DamageEntry[];
	/** The damage that the ship that destroyed it did in all, 0 if it wasn't a ship. */
	dealt: number;
	/** The other ships that did damage, the worst first. */
	ships: Attacker[];
}

/** A ship that was destroyed, until its pilot respawns. */
export interface ShipLoss {
	/** They left in an escape pod. */
	pod: boolean;
	/** Where they are now, in the system they're saved in. */
	x: number;
	y: number;
	report: DeathReport;
	/** Credits that getting the ship back took, and tons of trade goods that went down with it. */
	fee: number;
	tons: number;
}

/** A port, by the IDs of its system and itself. */
export interface PortPlace {
	system: string;
	port: string;
}

/** What's kept on a member's account between visits. */
export interface PilotSave {
	system: string;
	/** The ID of the object they're landed on or docked at. */
	landed: string | null;
	/** Where they last landed, which is where they come back after losing a ship without an escape pod. */
	lastPort: PortPlace;
	/** The last ship they lost, until they respawn. */
	loss: ShipLoss | null;
	/** How well the ship's internals work, 0 to 1, after it lost power or was destroyed. Landing mends them. */
	internals: number;
	ship: SavedShip;
	/** Set while `ship` is one the pilot only has for a while, with their own waiting. */
	quest: QuestFlight | null;
	credits: number;
	/** Tons of each good in the hold, not counting mission cargo. */
	cargo: Partial<Record<GoodId, number>>;
	/** How many days old the goods that turn into something else are, on average. */
	ages: Partial<Record<GoodId, number>>;
	/** How many space fish are in the hold. */
	fish: number;
	missions: Mission[];
	/** How each faction feels about the pilot, from -100 to 100. Left out is 0. */
	standing: Partial<Record<FactionId, number>>;
	/** Counts kept over the pilot's whole career. */
	record: PilotRecord;
	/** The ships that fly with the pilot. */
	escorts: SavedEscort[];
	/** The date, counted in days from 1. Every jump takes a day. */
	day: number;
	/** Story steps the pilot has finished, like the Bible's control bits. */
	bits: string[];
	/** The IDs of the planets the pilot has surveyed. */
	surveys: string[];
	/** The artifacts the pilot has found, oldest first. */
	artifacts: ArtifactId[];
	/** The stamps the pilot has, with the day they got each. 0 is from before there were stamps. */
	stamps: Partial<Record<StampId, number>>;
	/** The ones they also have in gold, from being there in a nomad's ship, with the day. */
	goldStamps: Partial<Record<StampId, number>>;
	/** The IDs of the hidden signals the pilot has already found, the latest ones. */
	signals: string[];
	/** The licenses the pilot holds. */
	licenses: LicenseId[];
	/** The IDs of the ports that pay the pilot tribute. */
	dominated: string[];
	/** The ships the pilot owns besides the one they fly. */
	hangar: StoredShip[];
	/** Equipment in the hold, and what the pilot has stored with outfitters. */
	spares: Spare[];
	storage: SpareStore[];
	/** What the pilot paid for each of the outfits they own that they got for less than the full price, lowest first. */
	deals: Partial<Record<OutfitId, number[]>>;
	/**
	 * How much of each language the pilot knows, from 0 to 100. Those they've never come across
	 * aren't in it. Everyone knows Common.
	 */
	languages: Partial<Record<LanguageId, number>>;
	/** What the pilot wrote down from the talk in bars, oldest first. */
	notes: BarNote[];
	/** The talk the pilot has heard all of lately, and won't have to wait for again. */
	talk: HeardTalk[];
	/** The bars where the pilot has bought everyone a round, with the turn of the talk they last did. */
	rounds: HeardTalk[];
	puckWins: PuckWin[];
	/** Null until the pilot has picked one. Until then their name decides. */
	helmet: PilotHelmet | null;
	/** The helmets the pilot has earned. They keep them whatever happens to their standing. */
	helmets: HelmetId[];
	/** The milestone or achievement whose title the pilot goes by, if any. */
	title: DeedId | null;
	cosmetics: PilotCosmetics;
	/** The milestones and achievements the pilot has reached, for good. */
	deeds: DeedId[];
	/** How far along the pilot is with the achievements that are counted as they go. */
	runs: Partial<Record<RunId, number>>;
	/** The IDs of the systems the pilot has been to. */
	visited: string[];
	/** The IDs of the first systems past the ways into dissonant space and the settled ones there that the pilot has been to, and whether they've been told where they are. */
	dissonant: { found: string[]; told: boolean };
	/** The country the player is from, or null if they haven't said. Others only see it when they raise its flag. */
	country: CountryId | null;
	crew: CrewBook;
	cards: CardBook;
	/** The letters the pilot has had, oldest first. They can read them at a post office. */
	mail: ReceivedLetter[];
	/** The captain's log, oldest first. */
	log: LogEntry[];
	/** What the pilot has yet to answer, the first one first. */
	events: PendingEvent[];
	/** Set while the pilot is locked up at a prison colony. */
	sentence: Sentence | null;
	/** False until a new pilot has been through the introduction. */
	introduced: boolean;
	/** Set once the pilot has kept a ship that somebody wants back: since which day, and whether the one sent after it has turned up. */
	grudge: { since: number; met?: true } | null;
}

/** Everything that can ask the pilot something. Each has an entry in `STORY_EVENTS`. */
export type StoryEventId =
	| 'sample-notice'
	| 'sample-choice'
	| 'sample-thanks'
	| 'arrested-crate'
	| 'arrested-contraband'
	| 'prison-wrench'
	| 'prison-tray'
	| 'prison-letter'
	| 'prison-parade'
	| 'prison-vote'
	| 'prison-coin'
	| 'prison-plant'
	| 'prison-caller'
	| 'prison-meter'
	| 'freed'
	| 'fine-paid'
	| 'escaped'
	| 'escaped-shuttle'
	| 'escaped-courier'
	| 'escaped-barge'
	| 'artifact-found'
	| 'recorder-found'
	| 'dissonant-space'
	| 'dissonant-settled'
	| 'wreck-found'
	| 'stranger-asks'
	| 'pathfinder-stays'
	| 'equipment-found'
	| 'farcall-tracker'
	| 'farcall-thanks'
	| 'clipper-crate'
	| 'clipper-choice'
	| 'clipper-again'
	| 'clipper-reported'
	| 'dov-returned'
	| 'dov-kept'
	| 'dov-reported'
	| AllyEventId
	| EncounterEventId;

/** Someone who offers to fly with the pilot for a while. */
export type AllyEventId = 'allies-pair' | 'allies-hauler' | 'allies-patrol';

/** What a pilot can run into on the way. Each has an entry in `ENCOUNTERS`. */
export type EncounterId =
	| 'encounter-stalled'
	| 'encounter-pod'
	| 'encounter-derelict'
	| 'encounter-derelict-inside'
	| 'encounter-toll'
	| 'encounter-form'
	| 'encounter-fever'
	| 'encounter-race'
	| 'encounter-crates'
	| 'encounter-pilgrims'
	| 'encounter-box'
	| 'encounter-countdown'
	| 'encounter-captains'
	| 'encounter-thirsty'
	| 'encounter-stowaway'
	| 'encounter-tanker'
	| 'encounter-collector';

/** Those, and the dialog that says how one went. */
export type EncounterEventId = EncounterId | 'encounter-over';

/** What a pilot at a prison colony still has to do to get out. */
export interface Sentence {
	/** Who locked them up. */
	faction: FactionId | null;
	/** Days left, and how many it was. They only pass by working. */
	days: number;
	of: number;
	/** How many people there owe the pilot one. */
	favors: number;
	shifts: number;
	/** The work there is and the way to sneak out, both drawn when they were locked up. */
	jobs: PrisonJobId[];
	escape: PrisonEscapeId;
}

export type PrisonJobId =
	| 'quarry'
	| 'laundry'
	| 'kitchen'
	| 'march'
	| 'boots'
	| 'minutes'
	| 'coins'
	| 'receipts'
	| 'weeds'
	| 'tasting'
	| 'calls'
	| 'dishes'
	| 'drill'
	| 'store'
	| 'pile'
	| 'fence'
	| 'hole'
	| 'potatoes'
	| 'mop'
	| 'buttons'
	| 'books'
	| 'haircuts'
	| 'socks';

export type PrisonEscapeId = 'laundry' | 'shuttle' | 'courier' | 'barge';

/** Paying the rest of the sentence off, or sneaking out. */
export type PrisonExit = 'fine' | 'escape';

/** Where a faction locks people up. */
export interface PrisonColony {
	name: string;
	description: string;
	/** The planet it's on, or one of its own that isn't on any map. */
	place: { system: string; object: string } | Planet;
	/** Work that only this one has, besides the common jobs. */
	jobs?: PrisonJobId[];
	/** What only goes wrong at this one. */
	incident?: StoryEventId;
}

export interface PrisonJob {
	name: string;
	about: string;
	/** Shown while the shift lasts. */
	busy: string;
	seconds: number;
	/** The days it takes off, and the favors it's good for. */
	days: number;
	favors: number;
}

export interface StoryChoice {
	label: string;
	/** What comes of it, in a few words. */
	note?: string;
	/** What it changes, on the server, or why the pilot can't pick it. `words` are those the event was sent with. Left out, it only closes the dialog. */
	does?: (save: PilotSave, words: Record<string, string>) => PilotSave | string;
}

/** Something that happens to the pilot, in a dialog they have to answer. */
export interface StoryEvent {
	title: string;
	/** A short line over the title. */
	kicker?: string;
	/** Its paragraphs. `{word}` is filled in from the words it was sent with. */
	text: string[];
	/** What whoever is talking wears, if someone is. */
	helmet?: PilotHelmet;
	/** Shows the artifact that the word `artifact` names. */
	artifact?: boolean;
	/** Offers a mission, so it's in the color of one. */
	mission?: boolean;
	/** The port whose bar the pilot has to walk into before it comes up. Others don't wait for it. */
	bar?: string;
	/** At least one has to work whatever the pilot has. */
	choices: [StoryChoice, StoryChoice?, StoryChoice?];
}

/** An event the pilot hasn't answered yet, and the words for the gaps in its text. */
export interface PendingEvent {
	id: StoryEventId;
	words?: Record<string, string>;
}

/** When a mission can have an event. `late` is when a timed delivery runs out of time. */
export type MissionMoment = 'taken' | 'arrived' | 'late' | 'done' | 'failed';

/** A flight in a ship that isn't the pilot's, and what waits for them until it's over. */
export interface QuestFlight {
	/** The mission it's for, which gives the pilot their own ship back when it ends. Null if something else does. */
	mission: string | null;
	/** When the pilot was last in the game, in ms. */
	seenAt: number;
	/** The ship is still theirs to fly however long they're gone. */
	waits?: true;
	/** What the pilot left behind, on which day, and the port they last landed at in their own ship. */
	kept: Pick<
		PilotSave,
		| 'ship'
		| 'cargo'
		| 'ages'
		| 'fish'
		| 'spares'
		| 'escorts'
		| 'missions'
		| 'internals'
		| 'day'
		| 'lastPort'
	>;
}

/** A ship that comes with a mission. Without `mounts` and `outfits` it's as the shipyard fits it. */
export interface LentShip extends Partial<ShipFit> {
	shipClass: ShipClassId;
	name?: string;
	/** Leaving the game doesn't end the loan. */
	waits?: true;
}

/** Every letter there is. Each has an entry in `LETTERS`. */
export type LetterId =
	| 'welcome'
	| 'alpha'
	| 'tester'
	| 'tester-careers'
	| 'editor'
	| 'tuner'
	| 'first-job'
	| 'first-loss'
	| 'relay'
	| 'pip'
	| 'clipper-papers';

export interface Letter {
	from: string;
	/** What they do, or where. */
	role: string;
	subject: string;
	/** Its paragraphs. */
	text: string[];
	/** Money in with it, which the pilot gets when they first open it. */
	credits?: number;
	/** Whether this pilot, with these rights, should have it by now. Left out, only a mission sends it. */
	when?: (save: PilotSave, rights: readonly string[]) => boolean;
}

/** Thanks for issue reports that have been fixed, with the first one's number in the ID. */
export type BountyId = `bounty-${number}`;

export type MailId = LetterId | BountyId;

export interface FixedReport {
	id: number;
	summary: string;
}

/** A letter in a pilot's mailbox, and the day it was sent. */
export type ReceivedLetter = { day: number; read: boolean } & (
	| { id: LetterId }
	/** `each` is what a report paid when the letter was sent. */
	| { id: BountyId; reports: FixedReport[]; each: number }
);

export type CrewId =
	| 'sam'
	| 'marta'
	| 'greta'
	| 'milo'
	| 'ingrid'
	| 'bruno'
	| 'fenn'
	| 'hattie'
	| 'dill'
	| 'ada'
	| 'per'
	| 'bo'
	| 'lev'
	| 'oona'
	| 'perpetua'
	| 'benno'
	| 'wes'
	| 'cora'
	| 'oswin'
	| 'alder'
	| 'dov';

export type CrewBonusId =
	| 'reload'
	| 'power'
	| 'shields'
	| 'hull'
	| 'armor'
	| 'cooling'
	| 'speed'
	| 'acceleration'
	| 'turning'
	| 'fuel'
	| 'afterburner'
	| 'capture'
	| 'plunder'
	| 'scans'
	| 'fines'
	| 'profit'
	| 'missions'
	| 'surveys'
	| 'lessons'
	| 'income'
	| 'pings';

/** How a crew member is found: in a story, in a bar, or by chance each time, and for certain by the `sure`th. */
export type CrewFind =
	| { in: 'story' }
	| {
			in: 'bar';
			port: string;
			/** Whether they'd join this pilot, and what they say if not. */
			when: (pilot: Pick<PilotSave, 'record' | 'languages'>) => boolean;
			waits: string;
	  }
	| ({ chance: number; sure: number } & (
			| { in: 'boarding'; faction: FactionId }
			| { in: 'missions'; kinds: MissionKind[] }
			| { in: 'record'; count: RecordId }
	  ));

/** One of the fixed set of people who can join a pilot's crew. */
export interface CrewMember {
	name: string;
	role: string;
	about: string;
	helmet: PilotHelmet;
	/** A share that grows from `from` to `to` with the days they spend in a seat. */
	bonus: { kind: CrewBonusId; from: number; to: number };
	/** With them aboard, pirates leave the pilot alone. */
	truce?: boolean;
	find: CrewFind;
	/** How to find them, for the Crew tab. */
	hint: string;
	/** What they say on joining. */
	quote: string;
}

/** The crew members a pilot has found, and what it takes to keep track of them. */
export interface CrewBook {
	/** Everyone found, with the days they've spent in a seat. */
	days: Partial<Record<CrewId, number>>;
	/** Who has a seat, in order. A smaller ship only has room for the first of them. */
	seats: CrewId[];
	/** How often the pilot has missed each of those still out there. */
	tries: Partial<Record<CrewId, number>>;
	/** What the pilot paid for the goods in the hold, which profit is counted from. */
	paid: Partial<Record<GoodId, number>>;
}

/**
 * What a note is about, or where it came from: a letter, or an answer to a hail. `talk` is of no use
 * to anyone.
 */
export type NoteKind = 'sighting' | 'event' | 'price' | 'run' | 'talk' | 'letter' | 'hail';

/** What a ship or a port said when it was hailed, and what it speaks. */
export interface HailSaid {
	said: string;
	from: string;
	voice: Voice | null;
	/** The pilot has been told what it means. */
	translated: boolean;
}

/** The talk in a port's bar, by the turn it's from. */
export interface HeardTalk {
	port: string;
	turn: number;
}

export interface BarNote {
	id: string;
	kind: NoteKind;
	/** Who wrote or said it, where that's known. */
	from?: string;
	/** In Common. What the pilot gets to read depends on how much of the language they know. */
	text: string;
	/** What it was said in, or null for Common. */
	language: LanguageId | null;
	/** How much Common a hailed crew mixed in. Left out for talk that wasn't meant for the pilot. */
	common?: Voice['common'];
	/** Someone has put it into Common for the pilot. */
	translated: boolean;
	/** The IDs of the systems it's about. */
	systems: string[];
	/** The port and system it was heard in, by name. */
	where: string;
	/** The date it was heard. */
	day: number;
	/** Stays when the notes are full, where the oldest of the others makes room for a new one. */
	pinned?: boolean;
}

/** Something a new pilot can say to the dockmaster. */
export interface IntroChoice {
	label: string;
	/** What the dockmaster says to it, before the next step. */
	reply?: string;
	/** Ends the introduction on this screen of the port. */
	opens?: 'port' | 'missions';
	/** Takes the dockmaster's delivery. */
	takesJob?: boolean;
}

/** One screen of the introduction. */
export interface IntroStep {
	shows: 'port' | 'ship' | 'credits' | 'job';
	says: string;
	/** A quieter line under it. */
	note?: string;
	keys?: { actions: KeyAction[]; does: string }[];
	/** The same with the mouse. */
	mouse?: { how: string; does: string }[];
	choices: IntroChoice[];
}

/** How an escort came to fly with a pilot: on a contract, for good, as a captured ship, or for a mission. */
export type EscortKind = 'contract' | 'permanent' | 'captured' | 'mission';

/** A ship that flies with a pilot and fights on their side. */
export interface SavedEscort {
	/** Letters only, and the pilot's own: no two of their escorts share one. */
	id: string;
	shipClass: ShipClassId;
	name: string;
	faction?: FactionId;
	/** What its paint and weapons are worked out from, so it looks the same every time. */
	look: string;
	kind: EscortKind;
	/** Jumps left on a contract. Null for the rest. */
	jumps: number | null;
	/** It was destroyed or left behind, and stays out of the sky until the pilot pays for it. */
	disabled?: true;
	broken?: true;
	/** It has no engines and has to be towed: from the system it's adrift in, once it's `hooked` to the pilot's ship. */
	tow?: { mission: string; system: string; hooked: boolean };
}

/** A ship that flies with the pilot for as long as a mission lasts, on top of their own escorts. */
export interface MissionEscort {
	shipClass: ShipClassId;
	name: string;
	faction?: FactionId;
	/** It has no shield or guns left and only part of its hull, and no port on the way can fix that. */
	broken?: true;
}

/** A pilot for hire in a bar. */
export interface EscortOffer {
	/** The same for everyone who sees them, until the bar's crowd changes. */
	id: string;
	name: string;
	shipClass: ShipClassId;
	look: string;
	/** What they're like, in a sentence. */
	about: string;
	/** Credits for a contract, and how many jumps it lasts. */
	fee: number;
	jumps: number;
	/** Credits to take them on for good. */
	keep: number;
}

/** What a pilot has told their escorts to do. */
export type EscortOrder = 'engage' | 'form' | 'hold';

/** The shape that ships flying together keep. */
export type FormationId = 'vee' | 'vanguard' | 'line' | 'column' | 'echelon' | 'ring' | 'none';

/** A ship's place in a formation, in pixels to the right of its leader and behind them. */
export interface FormationPlace {
	right: number;
	behind: number;
}

/** Things a pilot has done, counted since they started. */
export type RecordId =
	| 'shipsDestroyed'
	| 'shipsDisabled'
	| 'shipsBoarded'
	| 'shipsCaptured'
	| 'escortsHired'
	| 'escortsLost'
	| 'escortPay'
	| 'piratesDestroyed'
	| 'rocksBroken'
	| 'timesDisabled'
	| 'timesDestroyed'
	| 'jumps'
	| 'landings'
	| 'missionsDone'
	| 'missionsFailed'
	| 'missionPay'
	| 'tonsBought'
	| 'tonsSold'
	| 'tradeSpent'
	| 'tradeEarned'
	| 'roundsBought'
	| 'ammoSpent'
	| 'fuelSpent'
	| 'planetsSurveyed'
	| 'surveyPay'
	| 'minutesPlayed'
	| 'killPoints'
	| 'shipsPlundered'
	| 'plunderTaken'
	| 'shipsRobbed'
	| 'tonsScooped'
	| 'tonsJettisoned'
	| 'timesFined'
	| 'finesPaid'
	| 'bribesPaid'
	| 'portsDominated'
	| 'tributePaid'
	| 'salaryPaid'
	| 'shipsBought'
	| 'shipSpend'
	| 'outfitSpend'
	| 'gamesPlayed'
	| 'gambleWon'
	| 'gambleLost'
	| 'duelsWon'
	| 'duelsLost'
	| 'fishCaught'
	| 'arenaScore'
	| 'arenaWave';

export type PilotRecord = Partial<Record<RecordId, number>>;

/** Something that happened in a fight, which only the pilot's own browser sees and reports. */
export type CombatRecord =
	| 'destroyed'
	| 'disabled'
	| 'boarded'
	| 'captured'
	| 'rock'
	| 'downed'
	| 'lost';

/** What's only ever mined. Ports buy these and don't sell them. */
export type MineralId =
	| 'copper'
	| 'titanium'
	| 'helium'
	| 'earths'
	| 'gemstones'
	| 'platinum'
	| 'voidglass'
	/** Cut out of wrecks. */
	| 'scrap'
	| GasId;

/** What's scooped out of gas clouds. */
export type GasId = 'hydrogen' | 'xenon' | 'plasma';

/** What a lightning rod puts in the hold. */
export type CaughtGoodId = 'fusedplasma';

export type GoodId = TradeGoodId | MineralId | AgingGoodId | RareGoodId | CaughtGoodId;

/** Goods that turn into something else in the hold after a while, and what they turn into. */
export type AgingGoodId = 'fruit' | 'compost' | 'wine' | 'vintage' | 'vinegar';

/** Goods that only one port sells, and never much of. */
export type RareGoodId =
	| 'hotsauce'
	| 'gaugeblocks'
	| 'singingsalt'
	| 'lanternglass'
	| 'bluehoney'
	| 'papercharts'
	| 'pickles'
	| 'trucequilts';

/** The goods that are bought as well as sold, which missions and freighters carry. */
export type TradeGoodId =
	| 'food'
	| 'water'
	| 'textiles'
	| 'ore'
	| 'metals'
	| 'chemicals'
	| 'machinery'
	| 'electronics'
	| 'medical'
	| 'luxuries'
	| 'arms'
	| 'stims'
	| 'seed'
	| 'relics';

/** Goods that need the same kind of hold. */
export type CargoGroupId =
	| 'minerals'
	| 'liquids'
	| 'provisions'
	| 'equipment'
	| 'valuables'
	| 'contraband'
	| 'salvage'
	| 'fish';

export interface Good {
	id: GoodId;
	name: string;
	/** Usual price per ton, in credits. */
	base: number;
	description: string;
	/** Factions whose patrols fine a pilot they find carrying it. Only a few ports deal in it. */
	illegal?: FactionId[];
	mined?: boolean;
	/** It's scooped out of gas clouds, not rocks. */
	gas?: boolean;
	/** No port buys or sells it, and the Codex only shows it to admins. */
	notTraded?: boolean;
	/** Only comes from another good that turned into it. Ports buy it but never sell it. */
	made?: boolean;
	/** What it turns into after so many days in the hold, and the word for that: "Spoils". */
	turns?: { into: GoodId; days: number; label: string };
	/** The only port that sells it, and the most tons it has. Others pay more the farther away they are. */
	rare?: { system: string; port: string; stock: number };
}

/** How a port's price for a good compares to the usual one: low where it's made, high where it's wanted. */
export type PriceLevel = 'low' | 'medium' | 'high';

/** One good at one port, as players see it. */
export interface MarketPrice {
	good: GoodId;
	level: PriceLevel;
	/** How far trading has pushed the price from its level, as a share: 0.2 is 20% dearer. */
	pressure: number;
	/** Credits per ton right now. */
	price: number;
	/** Tons of a rare good left, at the port that sells it. */
	left?: number;
}

/** Where a mission starts or ends. */
export interface MissionPlace {
	system: string;
	port: string;
}

/** What kind of job a mission is, for its label. What it asks for is in its other fields. */
export type MissionKind =
	| 'delivery'
	| 'bulk'
	| 'smuggling'
	| 'passengers'
	| 'bounty'
	| 'strike'
	| 'repair'
	| 'service'
	| 'salvage'
	| 'capture'
	| 'survey'
	| 'patrol'
	| 'search'
	| 'tour'
	| 'escort'
	| 'tow'
	| 'story'
	| 'project';

/** A shared project: one of the game's own, or one an admin added. */
export type ProjectId = string;

/** What a project changes about its station. */
export type ProjectStage = Pick<
	Station,
	'description' | 'outfitter' | 'powered' | 'litWindows' | 'damage' | 'wear'
>;

/** Deliveries to a station that all players make together, such as to rebuild it. */
export interface SharedProject {
	/** What a delivery is called on a mission board, and what it's for. */
	title: string;
	about: string;
	/** The station's ID. */
	port: string;
	/** How many deliveries it takes, from anyone. */
	needs: number;
	/** How many jumps away a port has to be to have deliveries for it, and how many it can be at most. */
	nearest: number;
	reach: number;
	/** What one delivery weighs, and what it can be. */
	tons: number;
	supplies: string[];
	/** Paid for a delivery on top of what any ship gets for the trip. */
	bonus: number;
	/** The station is a wreck with nothing open until it's finished. */
	closes: boolean;
	/** The station's own wreck, and what it's like after. Any other goes back to how it was. */
	derelict?: ProjectStage;
	rebuilt?: ProjectStage;
	/** When an admin last set how far along it is, in ms, and to what. Only deliveries after that add to it. */
	since?: number;
	base?: number;
}

/** Where a mission is offered, like the Bible's `AvailLoc`. */
export type MissionSource = 'board' | 'bar' | 'ship' | 'boarding' | 'capture';

/**
 * What a mission has the ship carry: goods, which go in the hold, or passengers, who take up
 * passenger space instead. It comes aboard when the mission is taken, at the place the mission goes to, or off the mission's ship when it's boarded.
 * Cargo taken on at the start is dropped where the mission goes; the rest where it ends.
 */
export type MissionCargo = {
	/** What it's called in a sentence, such as "medical supplies" or "a survey team". */
	name: string;
	pickup: 'start' | 'travel' | 'ship';
} & (
	| {
			kind: 'goods';
			/** For goods that markets deal in. */
			good?: GoodId;
			tons: number;
			trait?: CargoTrait;
			/** Tons when it came aboard, for cargo that grows or shrinks. */
			start?: number;
	  }
	| { kind: 'passengers'; count: number }
);

/** What some mission cargo does on the way (`CARGO_TRAITS`). */
export type CargoTrait = 'breeds' | 'melts' | 'volatile';

/** What has to happen to a mission's ships. The Bible has more goals than these two. */
export type MissionShipGoal = 'destroy' | 'board';

/** Ships a mission brings in, like the Bible's special ships. */
export interface MissionShips {
	/** An entry in `MISSION_SQUADS`. */
	squad: string;
	/** Who leads them. */
	name: string;
	/** The system they wait in. */
	system: string;
	goal: MissionShipGoal;
}

/** Someone who comes after the pilot in every system for as long as the mission lasts. */
export interface MissionHunter {
	squad: string;
	name: string;
	/** Beating them only lasts until the next system, as there are more of them. */
	returns?: true;
}

/** A planet a mission wants surveyed with probes. */
export interface MissionScan {
	system: string;
	object: string;
}

/** Ships to go through with a contraband scanner until one is carrying something illegal. */
export interface MissionPatrol {
	system: string;
	/** How many it takes at the most. The last of them is always carrying something. */
	searches: number;
}

/** A ship without engines to tow to where the mission goes, and the system it's adrift in until then. */
export interface MissionTow {
	system: string;
	name: string;
	shipClass: ShipClassId;
}

/** A port on the trail of a search, and what's said to send the pilot there. */
export interface SearchStop extends MissionPlace {
	/** Never names the port or its system. */
	clue: string;
}

/**
 * Someone or something to look for from port to port. Nothing in the game shows where the next one
 * is: the pilot only has its clue. The mission is over at the last.
 */
export interface MissionSearch {
	/** What to look for, as it's called in a sentence. */
	who: string;
	trail: SearchStop[];
}

/** Sights that passengers want to be flown past, in any order, before going back. */
export interface MissionTour {
	stops: MissionScan[];
	/** Paid on top if nobody complains. */
	tip: number;
	/** Days before they want to be home. */
	days: number;
}

/** What tourists complain about. Each has an entry in `COMPLAINTS`. */
export type TourComplaint = 'fight' | 'hull' | 'late';

/** Someone offering a mission in person: in a bar, over the radio or aboard a ship. */
export interface MissionGiver {
	name: string;
	/** What they look like or how they come across, in a sentence. */
	look: string;
	/** For those who always wear the same one. */
	helmet?: PilotHelmet;
}

/** Someone in a bar who buys space fish. */
export interface FishBuyer extends MissionGiver {
	/** Credits for one fish. */
	price: number;
	/** What they say to a pilot with fish aboard, to one without, and after buying some. */
	quote: string;
	empty: string;
	thanks: string;
}

/** How big a kind of ship is, from the smallest to the biggest. See `SIZE_CLASSES`. */
export type SizeClassId = 'small' | 'light' | 'medium' | 'heavy' | 'capital' | 'supercapital';

/** Someone who went into a black hole, and where it is. */
export interface MissionRescue extends MissionScan {
	who: string;
}

/** A mission that's on offer. */
export interface MissionOffer {
	/** The same for everyone who sees the board, until the board changes. */
	id: string;
	kind: MissionKind;
	source: MissionSource;
	title: string;
	description: string;
	/** Said when it's finished, and when it fails. */
	done: string;
	failed?: string;
	/** Said at the place it goes to, when there's more to do after that. */
	arrived?: string;
	/** Said when its ships have been dealt with. */
	afterShips?: string;
	giver?: MissionGiver;
	from: MissionPlace;
	/** Where to go, if anywhere. */
	to: MissionPlace | null;
	/** Where to come back to for the pay. Null pays at `to`, or on the spot if that's null too. */
	back: MissionPlace | null;
	cargo: MissionCargo | null;
	ships: MissionShips | null;
	hunter: MissionHunter | null;
	scan: MissionScan | null;
	patrol?: MissionPatrol;
	search?: MissionSearch;
	tour?: MissionTour;
	/** Losing the ship fails the mission. */
	tow?: MissionTow;
	rescue?: MissionRescue;
	/** Paid at the end, in credits. */
	pay: number;
	/** Standing gained with a faction at the end. Failing or giving up loses half of it. */
	favor: { faction: FactionId; amount: number } | null;
	/** A license the pilot gets at the end. */
	license?: LicenseId;
	/** The class of ship it takes, which a bigger one will do for. Null is for any ship. */
	sizeClass: SizeClassId | null;
	/** The only career whose ships can take it. */
	career?: CareerId;
	/** Jumps to where it goes, or to its ships. */
	jumps: number;
	/** Days the pilot has once they take it. A jump takes a day. Null has no deadline. */
	days: number | null;
	/** Seconds of play to get there in for the full pay, for timed deliveries. */
	seconds?: number;
	/** Paid on top if there's no fighting while the passengers are aboard. */
	calm?: number;
	/** False for missions that can't be given up. */
	canAbort: boolean;
	/** The story step this is, which is marked as done when it's finished. */
	story?: string;
	/** The shared project it's a delivery for. */
	project?: ProjectId;
	/** A letter the pilot gets once it's finished. */
	letter?: LetterId;
	/** The ship the pilot flies until the mission is over, while their own waits. */
	lends?: LentShip;
	/** The ships that fly with the pilot until the mission is over. Losing one fails it. */
	escorts?: MissionEscort[];
	/** What comes up in a dialog along the way. */
	events?: Partial<Record<MissionMoment, StoryEventId>>;
}

/** A mission a pilot has taken on, and how far along it is. */
export interface Mission extends MissionOffer {
	/** The last day it can be finished on, or null for none. */
	deadline: number | null;
	/** Whether its cargo is aboard. */
	loaded: boolean;
	/** Whether the pilot has been to where it goes. */
	visited: boolean;
	shipsDone: boolean;
	scanDone: boolean;
	/** The ships that have been searched for a patrol, by ID, and whether one had contraband. */
	searched?: string[];
	patrolDone?: boolean;
	/** Whether the ship to tow is hooked to the pilot's. */
	towed?: boolean;
	/** Whether whoever was lost is aboard. */
	rescued?: boolean;
	/** How many ports on the trail of a search the pilot has found. */
	found?: number;
	/** The sights a tour's passengers have been shown, by ID, what they've complained about, and the last day they're happy to be away. */
	seen?: string[];
	complaints?: TourComplaint[];
	homeBy?: number;
	/** Whether whoever was after the pilot has been dealt with for good. */
	hunterDone: boolean;
	/** Seconds left for the full pay. At 0 it's late. */
	secondsLeft?: number;
	/** Whether the passengers have been through a fight, so there's no `calm` pay. */
	disturbed?: boolean;
}

/** What happened to a pilot's missions: on landing, after a jump or when their ships are dealt with. */
export interface MissionNews {
	done: Mission[];
	failed: Mission[];
	/** Things said along the way, such as passengers coming aboard. */
	notes: string[];
	/** News that isn't about a mission, such as mail. */
	asides?: string[];
}

/** What comes out of a ship's engines. Widths are in engine radii and times in seconds. */
export interface ShipExhaust {
	color: LinearColor;
	/** In model units, where the ship is 2 long. */
	length: number;
	/** How long the trail takes to fade. Longer bends it more in a turn, as it remembers further back. */
	life: number;
	/** Half the trail's width at the engine, and at the far end. */
	width: number;
	endWidth: number;
	/** Higher fades sooner along the trail. */
	falloff: number;
	brightness: number;
	/** How white the middle gets, 0 to 1. */
	heat: number;
	/** How much the strength varies from moment to moment, 0 to 1. */
	flicker: number;
	/** Strength of the light around the engines. */
	glow: number;
	/** How many sparks each engine gives off in a second. */
	sparks: number;
	sparkColor: LinearColor;
	/** The longest a spark lasts. */
	sparkLife: number;
	sparkSize: number;
	/** Radians to either side. */
	sparkSpread: number;
	sparkBrightness: number;
}

export type ShipMakerId = 'hallam' | 'vey' | 'corran' | 'tessaly' | 'nightjar' | 'marlow' | 'sund' | 'meridian' | 'harrow';

export interface ShipMaker {
	name: string;
	/** What its ships are like, in a line or two. */
	description: string;
	/** How it came to be, and who buys from it. */
	background: string;
	/** Where it builds. */
	seat: string;
	/** What it puts on its brochures. */
	slogan: string;
	/** The color of the drives it fits, so its ships can be told apart by their trails. */
	drive: { name: string; color: LinearColor };
}

/** What the ship catalog shows: the regular ships, the special ones, or the regular ones by career. */
export type ShipView = 'regular' | 'special' | 'careers';

/** A way to make a living, described in `careers.ts`. */
export type CareerId =
	| 'nomad'
	| 'miner'
	| 'trader'
	| 'freight-baron'
	| 'passengers'
	| 'explorer'
	| 'freelancer'
	| 'fighter-pilot'
	| 'patrol-captain'
	| 'commander'
	| 'fleet-captain';

export interface CareerTask {
	name: string;
	/** The reputation it earns. */
	points: number;
}

export interface CareerReward {
	text: string;
	/** Not in the game yet. */
	planned?: boolean;
}

export interface CareerTier {
	tier: number;
	/** The reputation it takes. */
	reputation: number;
	/** What it takes besides, or null. */
	needs: string | null;
	rewards: CareerReward[];
}

/** How a career is worked up through, described in `careerTracks.ts`. */
export interface CareerTrack {
	tasks: CareerTask[];
	tiers: CareerTier[];
}

export interface ShipClass {
	id: ShipClassId;
	name: string;
	/** Who builds it, which explains its style. */
	maker: ShipMakerId;
	/** How strong it is next to all other ships, from 1. It sets weapons and combat rating, and players see `tierOf` instead. */
	tier: number;
	description: string;
	/** The role it's designed for, in a few words. Only admins see it in the game, but it's on the Ships poster. */
	purpose?: string;
	/** The career it's built for, from `shipCareers.ts`, or null if it isn't for any. */
	career?: CareerId | null;
	/** How far up that career it is, from 1 to 6, from `shipCareers.ts`. */
	careerTier?: number;
	/** What inspired it, such as “Planet Express from Futurama”. Like `purpose`, only admins see it. */
	reference?: string;
	/** How long it really is, in meters, from `shipMeters.ts`. `stats.length` is how big it's drawn. */
	meters: number;
	stats: ShipStats;
	exhaust: ShipExhaust;
	look: ShipLook;
	specs: ShipSpecs;
	flags: ShipFlags;
	model: ShipModel;
	/**
	 * Kept out of shipyards, traffic and the Codex, for missions, particular pilots and very rare
	 * sightings to bring in by name. Admins still see it in the Codex and Tune ship.
	 */
	special?: boolean;
	/** Kept out of shipyards but nowhere else, such as an escape pod. */
	notSold?: boolean;
	/** Flown by NPCs only, as it's on no career's way up. That makes it `notSold` too, but it can be captured. */
	npcOnly?: boolean;
	/** A background craft that flies between a system's ports, on top of its traffic (`WORKBOATS`). */
	portWorkboat?: boolean;
	/** For ships that only one faction flies. */
	faction?: FactionId;
	/** What it counts for in a fight and toward a combat rating. Worked out from its tier if left out. */
	strength?: number;
	/** How many people fly it. A ship with none can't be boarded. Worked out from its length if left out. */
	crew?: number;
	/** How far its pilots' skill strays from the usual either way, where 0.1 is 10%. `SKILL.varies` if left out. */
	skillVaries?: number;
	/**
	 * The ship it escorts. An escort only ever flies beside that ship, in its fleet, and is never
	 * sold or flown alone, so it’s `special` too. The Ship catalog shows it under the ship it escorts.
	 */
	escortOf?: ShipClassId;
	/** The ship whose fighter it is. The Ship catalog shows it under that ship, and nothing else changes. */
	launchedBy?: ShipClassId;
}

/** The parts of a ship that can be tuned in the game. */
export type ShipTuning = Pick<ShipClass, 'stats' | 'exhaust' | 'look' | 'specs' | 'flags'>;

/** A player's own settings. Amounts are percentages, where 100 is how the game is meant to look. */
export interface GameOptions {
	resolution: number;
	/** Millions of pixels drawn at most, however large or sharp the screen is, or 0 for no limit. */
	pixelLimit: number;
	/** Draws at half the screen's resolution, whatever `resolution` says, and shows the pixels. */
	pixelated: boolean;
	/** Smooths the edges of ships, stations and rocks. */
	smoothing: boolean;
	/** How detailed ships stay as they get smaller on screen, 1 for the most. */
	shipDetail: number;
	/** Whether ships cast shadows on each other. */
	shadows: boolean;
	/** How sharp planets and stars are drawn, as a share of the view's own sharpness. */
	planetDetail: number;
	/** Frames per second at most, or 0 for as many as the screen shows. */
	frameLimit: number;
	/** Holds the game still and draws nothing while its window isn't the one in use. */
	pauseUnfocused: boolean;
	nebula: number;
	stars: number;
	fog: number;
	sparks: number;
	twinkle: boolean;
	asteroids: boolean;
	/** The frame rate and other performance numbers under the radar. */
	metrics: boolean;
	/** How big the radar and everything under it are, 1 for the normal size. */
	hudSize: number;
	/** Draws a ring around the pilot's own ship. */
	ownRing: boolean;
	/** Shows the pilot's own ship among the instruments with its nose down. */
	shipFlipped: boolean;
	radarRange: RadarRange;
	/** A controller's stick or D-pad points where the ship goes. Otherwise it turns the ship, like the arrow keys. */
	directional: boolean;
	/** Clicking or holding the mouse in space flies the ship there. */
	clickToFly: boolean;
	/** Loads the game as soon as the page opens, rather than when it's started. */
	autoLoad: boolean;
	/** Null follows the device. */
	reducedMotion: boolean | null;
	flightMusic: number;
	/** The ID of the station the radio is tuned to. */
	station: string;
	/** How loud the music in bars is, 0 to 100. */
	music: number;
	/** How loud the people in bars are, 0 to 100. */
	crowd: number;
	/** How the pilot's escorts fly with them, and how strictly, 0 to 1. */
	formation: FormationId;
	discipline: number;
	/** Buys fuel on landing and on leaving. */
	autoFuel: boolean;
	/** Buys ammunition on landing. */
	autoAmmo: boolean;
	/** Whether ships that nobody is playing may hail the pilot or say hello. */
	comms: boolean;
	keys: KeyBindings;
	padButtons: PadBindings;
}

/** What a key can be set to do. */
export type KeyAction =
	| 'thrust'
	| 'left'
	| 'right'
	| 'reverse'
	| 'boost'
	| 'fire'
	| 'slot1'
	| 'slot2'
	| 'slot3'
	| 'slot4'
	| 'slot5'
	| 'craft'
	| 'vent'
	| 'cloak'
	| 'ping'
	| 'probe'
	| 'fish'
	| 'ring'
	| 'land'
	| 'map'
	| 'jump'
	| 'next'
	| 'hostile'
	| 'targets'
	| 'hail'
	| 'board'
	| 'order'
	| 'escorts'
	| 'status'
	| 'missions'
	| 'online'
	| 'radio'
	| 'options'
	| 'controls'
	| 'codex';

/** The two keys an action can have. Each is an event's `key`, in lower case, with `Shift+` before it if needed. */
export type KeyPair = [string | null, string | null];

/** The keys of the actions that the player changed. */
export type KeyBindings = Partial<Record<KeyAction, KeyPair>>;

/** A controller's buttons that can trade places. */
export type PadChoice =
	| 'a'
	| 'b'
	| 'x'
	| 'y'
	| 'lb'
	| 'rb'
	| 'lt'
	| 'rt'
	| 'view'
	| 'menu'
	| 'l3'
	| 'r3';

/** The button that now does what each of these did, for those the player changed. */
export type PadBindings = Partial<Record<PadChoice, PadChoice>>;

/** How far the radar looks: by the ship's speed, or always close by or as far as it can. */
export type RadarRange = 'auto' | 'close' | 'wide';

/** The options that a quality preset decides. */
export type GraphicsQuality = Omit<
	GameOptions,
	| 'formation'
	| 'discipline'
	| 'autoFuel'
	| 'autoAmmo'
	| 'pixelated'
	| 'frameLimit'
	| 'pauseUnfocused'
	| 'metrics'
	| 'hudSize'
	| 'ownRing'
	| 'shipFlipped'
	| 'radarRange'
	| 'directional'
	| 'clickToFly'
	| 'autoLoad'
	| 'reducedMotion'
	| 'flightMusic'
	| 'station'
	| 'music'
	| 'crowd'
	| 'comms'
	| 'keys'
	| 'padButtons'
>;

/** What the space behind a system looks like. The same settings always give the same sky. */
export interface SystemSky {
	seed: number;
	/** Null for black space with only stars. */
	nebula: {
		/** 0 is plain black space, 1 is the normal strength. */
		brightness: number;
		/** Higher makes the clouds larger. */
		zoom: number;
		/** 0 keeps every fine wisp, 1 leaves only smooth gradients. */
		softness: number;
		cloud: LinearColor;
		accent: LinearColor;
		/** Small hot spots. */
		core: LinearColor;
	} | null;
	/** Slowly moving glow over the stars, in the nebula's colors. 0 is none, 1 is thick. */
	fog: number;
	/** Multiplies the number of stars in every layer. 0 hides them. */
	starDensity: number;
}

/** The solid layer of a planet. The same settings always give the same map. */
interface SurfaceBase {
	seed: number;
	/** Higher makes smaller, more numerous features. */
	scale: number;
}

/** Land and sea, from nearly dry to nearly all water. */
export interface TerranSurface extends SurfaceBase {
	type: 'terran';
	/** Roughly the share covered by sea, 0 to 1. */
	water: number;
	/** 0 is no ice caps, 1 reaches far from the poles. */
	iceCaps: number;
	/** How high the long mountain chains stand, 0 to 1. 0 is none. */
	ranges: number;
	/** How far down the mountains the snow comes, 0 to 1. */
	snow: number;
	/** How many rivers and lakes the land has, 0 to 1. */
	rivers: number;
	/** How far from the poles the cold, bare ground reaches, 0 to 1. */
	tundra: number;
	/** How much the seas mirror the sun and the sky. */
	shine: number;
	/** How much the sea shows where it meets land: pale shelf water, silt and surf. */
	coasts: number;
	colors: Record<'deep' | 'shallow' | 'sand' | 'lush' | 'dry' | 'rock' | 'ice', LinearColor>;
}

/** Bands of swirling gas with storms. */
export interface GasSurface extends SurfaceBase {
	type: 'gas';
	/** Higher makes more, thinner bands. */
	bands: number;
	/** 0 is smooth bands, 1 is heavily swirled. */
	turbulence: number;
	/** The first is the big one. */
	storms: number;
	/** How far the bands slide past each other, in radians. */
	flow: number;
	/** How clearly a six-sided jet and a vortex show at each pole, 0 to 1. */
	polar: number;
	/** How much a high haze hides the bands, 0 to 1, as on an ice giant. */
	haze: number;
	/** How many bright streaks of cloud ride over everything else, 0 to 1. */
	streaks: number;
	colors: Record<'primary' | 'secondary' | 'accent' | 'storm', LinearColor>;
}

/** Bare rock covered in impacts. */
export interface CrateredSurface extends SurfaceBase {
	type: 'cratered';
	craters: number;
	/** Radius of the biggest, as a share of the planet's. */
	largest: number;
	/** Extra young craters with bright rays. */
	fresh: number;
	roughness: number;
	/** Roughly how much is smooth plain that has covered its craters over, 0 to 1. */
	smooth: number;
	/** How much the ground shines like bare metal, 0 to 1. */
	metal: number;
	/** The size of one giant impact basin with rings of mountains around it, 0 to 1. 0 is none. */
	basin: number;
	/** Highlands, the dark plains between them, and freshly thrown dust. */
	colors: Record<'primary' | 'secondary' | 'dust', LinearColor>;
}

/** Sand seas with bare rock showing through. */
export interface DuneSurface extends SurfaceBase {
	type: 'dunes';
	/** Higher makes more, closer dunes. */
	dunes: number;
	/** Roughly how much bare rock there is, 0 to 1. */
	rock: number;
	craters: number;
	/** How deep the long rifts are cut, 0 to 1. 0 is none. */
	canyons: number;
	/** How many wide volcanoes there are. */
	volcanoes: number;
	/** Roughly how much is pale, cracked salt flat where a sea dried up, 0 to 1. */
	flats: number;
	colors: Record<'primary' | 'secondary' | 'crest' | 'rock', LinearColor>;
}

/** Dark crust in plates, glowing where it has split. */
export interface LavaSurface extends SurfaceBase {
	type: 'lava';
	plates: number;
	/** Roughly how much of it is lava lakes, 0 to 1. */
	molten: number;
	colors: Record<'primary' | 'secondary' | 'glow', LinearColor>;
}

/** Smooth ice crossed by long cracks. */
export interface IceSurface extends SurfaceBase {
	type: 'ice';
	cracks: number;
	/** How clearly a set of long parallel fractures shows near the south pole, 0 to 1. */
	stripes: number;
	/** How much of the ice is broken into jumbled blocks, 0 to 1. */
	chaos: number;
	colors: Record<'primary' | 'secondary' | 'crack', LinearColor>;
}

/** Glowing plasma. It ignores the sunlight and the atmosphere settings. */
export interface StarSurface extends SurfaceBase {
	type: 'star';
	/** How far its flames reach, as a share of the radius. */
	corona: number;
	/** How brightly it lights ships, where 1 is about as strong as normal sunlight. */
	light: number;
	/** How far from its surface the light reaches, in its radii. */
	lightReach: number;
	/** Solar flares a minute. 0 is none. */
	flares: number;
	/** How many plumes each flare throws up. */
	flarePlumes: number;
	/** The tallest a plume gets, in its radii. */
	flareHeight: number;
	/** About half a plume's width, in its radii. */
	flareWidth: number;
	/** Seconds a flare lasts, give or take. */
	flareTime: number;
	/** How much of it is dark spots, 0 to 1. */
	spots: number;
	/** How far spinning fast has flattened it, as a share of its height. Its poles are hotter than its middle. */
	oblate: number;
	/** How thick a disc of gas and dust circles it, 0 to 1, and how far out the disc reaches, in its radii. */
	disc: number;
	discSize: number;
	/** The radius of a small star that circles it, in its radii, and how far out. 0 is none. */
	companion: number;
	companionFar: number;
	/** How much gas the small star pulls off it, 0 to 1. */
	stream: number;
	/** The companion's color, from red at just over 0 to blue at 1. At 0 it's plain white-hot, for a tiny one. */
	companionHeat: number;
	/** How thick the wide disc of dust around it is, 0 to 1, how far out that reaches, in its radii, and how many gaps it has. */
	dust: number;
	dustSize: number;
	dustGaps: number;
	/** Minutes from one nova to the next. 0 is never. */
	nova: number;
	/** How much of its light passing clouds of dust keep off, 0 to 1. */
	dips: number;
	colors: Record<'hot' | 'primary' | 'secondary' | 'light', LinearColor>;
}

export type PlanetSurface =
	| TerranSurface
	| GasSurface
	| CrateredSurface
	| DuneSurface
	| LavaSurface
	| IceSurface
	| StarSurface;

/** Flat rings around the planet. Distances are in planet radii and angles in radians. */
export interface PlanetRings {
	seed: number;
	inner: number;
	outer: number;
	/** Where the widest gap is, 0 at the inner edge and 1 at the outer. */
	gap: number;
	/** As a share of the rings' width. 0 is no gap. */
	gapWidth: number;
	/** Roughly how many broad bands the rings have, each made of finer ones. */
	ringlets: number;
	opacity: number;
	/** How gradually the inner and outer edges fade out. */
	softness: number;
	/** 0 is one even sheet, 0.5 is bands and 1 is thin hoops with nothing between them. */
	contrast: number;
	/** How many narrow gaps there are besides the widest one. */
	gaps: number;
	/** How many of the bands have the accent color, 0 to 1. */
	accents: number;
	/** How uneven they are along the way around. 1 leaves only arcs. */
	clumps: number;
	/** How strongly arms wind out through the rings, and how many of them. */
	waves: number;
	arms: number;
	/** How many rocks circle in the rings, 0 to 1, and how large the largest are, in planet radii. */
	rocks: number;
	rockSize: number;
	/** How much ice glitters in them. */
	sparkle: number;
	/** How much they shine by themselves, also in the planet's shadow. */
	glow: number;
	/** How dark the smudges are that reach across the rings like spokes, 0 to 1. */
	spokes: number;
	/** How big a moon rides in the widest gap, 0 to 1, rippling the gap's edges behind it. 0 is none. */
	shepherd: number;
	/** Leans the rings toward the viewer, away from the planet's equator. */
	tilt: number;
	/** Turns them clockwise on screen. */
	angle: number;
	colors: Record<'primary' | 'secondary' | 'accent', LinearColor>;
}

/** Everything about how a planet looks. */
export interface PlanetLook {
	surface: PlanetSurface;
	atmosphere: PlanetAtmosphere | null;
	rings: PlanetRings | null;
	/** Null for a planet that nobody lives on, or that keeps its lights off. */
	cities: PlanetCities | null;
	moonlets: PlanetMoonlets | null;
	features: PlanetFeatures | null;
}

/**
 * Things only some planets have, on top of any type of ground. Each one is off at 0. Stars have
 * none of them.
 */
export interface PlanetFeatures {
	seed: number;
	/** How far caps reach from the poles toward the equator, 0 to 1. */
	caps: number;
	/** How large the patch is on the side that faces the sun, 0 to 1, for a planet that never turns away from it. */
	sunSide: number;
	/** How much that patch glows, for one that's molten rather than thawed. */
	sunSideGlow: number;
	/** How ragged the edges of the caps and the patch are, 0 to 1. */
	ragged: number;
	/** How bright the lights around the poles are. */
	aurora: number;
	/** How much the planet glows with its own heat. */
	heat: number;
	/** How often lightning flashes on the dark side, 0 to 1. */
	lightning: number;
	/** How many vents throw plumes up, and how high the tallest gets, in planet radii. */
	plumes: number;
	plumeHeight: number;
	/** How much the poles and patches of the ground are stained, 0 to 1. */
	stain: number;
	/** How dark one half of the planet is next to the other, 0 to 1. */
	twoFaced: number;
	/** How bright the seas, or the ground where there are none, glow on the dark side. */
	nightGlow: number;
	/** How bright a thin glow is along the dark edge of the air. */
	airglow: number;
	/** How long a tail of gas streams away from the star, in planet radii. */
	escape: number;
	/** How many small moons circle close by, up to 3. Their shadows cross the planet. */
	moons: number;
	/** The radius of the largest of them, in planet radii. */
	moonSize: number;
	/** How many old impact craters mark the ground, up to 3, whatever the ground is. */
	impacts: number;
	/** How wide the largest of them is, in planet radii. */
	impactSize: number;
	/** How large a piece of the planet has been torn off, 0 to 1. */
	broken: number;
	/** How much of that piece still floats around the gap, 0 to 1. */
	debris: number;
	/** How much the rock deep inside the gap still glows, 0 to 1. */
	embers: number;
	colors: Record<
		| 'caps'
		| 'sunSide'
		| 'aurora'
		| 'heat'
		| 'plumes'
		| 'stain'
		| 'darkFace'
		| 'nightGlow'
		| 'airglow'
		| 'escape'
		| 'moons'
		| 'inside'
		| 'embers',
		LinearColor
	>;
}

/**
 * Rocks and wreckage that circle a planet for show. They're part of how it looks: nothing can
 * target, hit or land on them. Distances are in planet radii and angles in radians.
 */
export interface PlanetMoonlets {
	seed: number;
	count: number;
	/** The nearest and the furthest any of them is from the planet's middle. */
	inner: number;
	outer: number;
	/** The radius of the largest. Most are much smaller. */
	size: number;
	/** How far their paths lean out of one plane: 0 is a flat disc and 1 is all around the planet. */
	spread: number;
	/** Radians per second at the inner edge. Further out they go slower, and below 0 the other way. */
	speed: number;
	/** How many are wreckage rather than rock, 0 to 1. */
	scrap: number;
	/** Leans their plane toward the viewer, away from the planet's equator. */
	tilt: number;
	/** Turns it clockwise on screen. */
	angle: number;
	colors: Record<'rock' | 'scrap', LinearColor>;
}

/** Built-up areas on dry land, which light up at night. */
export interface PlanetCities {
	seed: number;
	/** 0 is a few towns, 1 covers nearly all of the land. */
	cover: number;
	/** Higher makes more, smaller cities. */
	scale: number;
	/** How much the buildings show by day, 0 to 1. */
	buildings: number;
	/** How bright the lights are at night. */
	lights: number;
	color: LinearColor;
}

/** The layer over the surface: haze around the edge, and clouds that turn on their own. */
export interface PlanetAtmosphere {
	color: LinearColor;
	/** How far the glow reaches past the edge, as a share of the radius. */
	thickness: number;
	/** Strength of the haze, 0 to 1. */
	haze: number;
	/** How much the air hides the ground, 0 to 1. At 1 only the top of the air shows. */
	veil: number;
	/** How clearly that air shows in layers, 0 to 1. */
	layers: number;
	/** How much of the ground dust storms hide, 0 to 1. At 1 the whole planet is under one. */
	dust: number;
	/** How red the light is along the edge of day, 0 to 1. */
	sunset: number;
	clouds: {
		seed: number;
		/** 0 is nearly clear, 1 is overcast. */
		cover: number;
		color: LinearColor;
		/** Radians per second on top of the planet's own spin. */
		drift: number;
		/** How many spiral storms there are. */
		cyclones: number;
		/** How much the clouds gather into belts around the equator and the middle latitudes, 0 to 1. */
		bands: number;
		/** How much thin, streaky cloud rides above the rest at its own speed, 0 to 1. */
		high: number;
		/** How much the clouds slowly churn on their own, 0 to 1. */
		churn: number;
		/** How far the clouds range from their color into greys and warmer and cooler whites, 0 to 1. */
		tones: number;
		/** How many storms travel across the planet at a time, each turning as it goes, up to 3. */
		storms: number;
	} | null;
	/** A see-through layer around everything else, the clouds included. */
	shell: {
		color: LinearColor;
		/** How far above the ground it is, as a share of the radius. */
		height: number;
		/** How much it covers where the viewer looks straight through it, 0 to 1. */
		opacity: number;
		/** How much it covers along its edge, 0 to 1. */
		edge: number;
		/** How far the edge reaches in over the planet and fades out around it, 0 to 1. */
		softness: number;
		/** How much still shows on the night side, 0 to 1. */
		glow: number;
	} | null;
}

/** A path around another object. Where the object is along it comes from the clock. Angles are in radians. */
export interface ObjectOrbit {
	/** The ID of an object in the same system, or null for the middle of the system. */
	parent: string | null;
	/** Pixels from the middle of the parent. */
	distance: number;
	/** Radians per second, clockwise on screen. */
	speed: number;
	/** How far around it starts. */
	start: number;
	/** 0 is seen from straight above, a circle. Leaning it makes an oval that passes behind the parent. */
	tilt: number;
	/** Turns the oval clockwise on screen. */
	angle: number;
}

export type MarketSize = 'big' | 'small' | 'none';
/** `auto` is wherever someone is around to sell it. */
export type FuelSale = 'auto' | 'yes' | 'no';

/** What every object in a system has, whatever its kind. */
interface SystemObjectBase {
	/** Unique across all systems, so saved data can refer to it. Don't change it once it's in use. */
	id: string;
	name: string;
	/** Shown to players who land there. */
	description: string;
	landable: boolean;
	/** Players who land here can change ships. */
	shipyard: boolean;
	/** Players who land here can change what their ship is fitted with. */
	outfitter: boolean;
	/** Players who land here can read their mail. */
	postOffice: boolean;
	/** Nobody's around, so there's no bar and no mission board. */
	quiet?: boolean;
	/** Someone lives here and sees to fuel and repairs, though there's nothing else. */
	waystation?: boolean;
	/** Whether it sells fuel. The same as `auto` if left out. */
	fuel?: FuelSale;
	/** How much it trades: many goods, a few that suit the kind of place it is, or none. Many if left out. */
	market?: MarketSize;
	/** Contraband this port has for sale on top of what its kind of place sells. */
	sells?: TradeGoodId[];
	/** Who runs it, where that isn't whoever runs the system. */
	faction?: FactionId;
	/** What its name comes from, such as “Caladan from Dune”. Only admins see it. */
	reference?: string;
	/**
	 * The standing a pilot needs with whoever runs it to land, like the MinStatus of EV's `spöb`.
	 * Left out, it only turns away pilots that faction has down as hostile.
	 */
	standing?: number;
	/** Pixels from the middle of the system, y down the screen. An orbit keeps changing these. */
	x: number;
	y: number;
	/** Null stays in place. */
	orbit: ObjectOrbit | null;
	/** Pixels from its middle to its edge. */
	radius: number;
	/** Spin axis: x right, y up the screen, z toward the viewer. */
	axis: [number, number, number];
	/** Radians per second. */
	spin: number;
	/** Radians all of it is turned around its axis, on top of its spin. None if left out. */
	turn?: number;
	/** Where flying into it comes out. It has to lead back here. */
	gateway?: Gateway;
	/** For a hypergate: the other places it comes out, which the pilot picks between. */
	gates?: Gateway[];
	/**
	 * A wormhole that comes out of any other one like it, a different one each time. Its `gateway`
	 * is only where it leads when there's no other.
	 */
	adrift?: boolean;
	/** Only there to be seen: Tab, clicks and L pass it by. */
	untargetable?: boolean;
}

/** The far end of a wormhole: an object in another system. */
export interface Gateway {
	system: string;
	object: string;
}

/** The properties every kind of object shares, which can be edited in the game. */
export type ObjectProps = Omit<
	SystemObjectBase,
	| 'id'
	| 'orbit'
	| 'gateway'
	| 'gates'
	| 'adrift'
	| 'waystation'
	| 'standing'
	| 'turn'
	| 'sells'
	| 'faction'
>;

export interface Planet extends SystemObjectBase, PlanetLook {
	kind: 'planet';
}

export type StationShape =
	/** A profile swept around the y axis. */
	| {
			kind: 'lathe';
			/** Distance from the axis and height, going up the outside so the surface faces out. */
			profile: [number, number][];
			/** Rounds the profile off too, for domes and tanks. */
			smooth?: boolean;
			/** This many flat sides instead of a circle. */
			sides?: number;
			/** Only part of the way around, as shares of a full turn. */
			arc?: [number, number];
	  }
	/** A box, with `front` the width and depth of its top end as a share of the bottom. */
	| { kind: 'block'; size: [number, number, number]; front?: [number, number] }
	/** An open lattice girder along the y axis. */
	| { kind: 'truss'; length: number; width: number; bays: number }
	/** A whole asteroid, up to `size` from its middle. */
	| { kind: 'rock'; seed: number; size: number };

/** One piece of a station. Coordinates are x right, y along the station's axis, z toward the viewer. */
export type StationPart = StationShape & {
	/** A name takes the station's own color. */
	color: LinearColor | StationPaint;
	/** Glows on its own, like a navigation light. `chase` runs in pulses toward the middle of the station, like approach lights. `flame` wavers. */
	light?: 'steady' | 'blink' | 'chase' | 'flame';
	/** 0 is matte, 1 is glass. */
	gloss?: number;
	/** Panel seams, with this share of the windows between them lit. 0 is only the panels. */
	windows?: number;
	at?: [number, number, number];
	/** Radians turned around x, then y, then z, before it's moved into place. */
	turn?: [number, number, number];
	/** Adds the same piece on the other side. */
	mirror?: boolean;
	/** Drawn as folded sheet metal in a frame. Only for boxes. */
	container?: boolean;
	/** Yellow and black warning stripes, for docking collars, pad edges and clamps. */
	hazard?: boolean;
	/** What the outside is like. A painted pressure hull with a few long seams unless it says otherwise. */
	skin?: StationSkin;
	/** Repeats it this many times, evenly around the axis. */
	around?: number;
	/** Turns with the station's spin instead of staying still. */
	spins?: boolean;
	/**
	 * Moves on its own, on top of any spin. Parts given the same object move as one, and each object
	 * is another draw call. `around` and `mirror` copies would move with the first, so leave them out.
	 */
	moves?: StationMove;
};

/** How a dish, a crane or a tug on a station moves while nothing else happens. */
export type StationMove =
	/** Round and round. `speed` is in radians per second. */
	| { kind: 'turn'; at: [number, number, number]; axis: [number, number, number]; speed: number }
	/** Back and forth by `angle`, resting at both ends. `seconds` is there and back. */
	| {
			kind: 'sway';
			at: [number, number, number];
			axis: [number, number, number];
			angle: number;
			seconds: number;
			phase?: number;
	  }
	/** The same in a straight line, as far as `by`. */
	| { kind: 'slide'; by: [number, number, number]; seconds: number; phase?: number };

/** A station along the y axis. 1 is the station's radius, though thin pieces can reach further. */
export interface StationModel {
	colors: StationColors;
	/** Index into `FINISHES`. 0 if left out. */
	finish?: number;
	wear?: number;
	/** Windows per unit of length. Bigger stations need more to look their size. */
	detail: number;
	/** Parts that a station can have more or fewer of. */
	counts: Record<string, StationCount>;
	parts: (counts: Record<string, number>) => StationPart[];
}

export interface StationCount {
	label: string;
	min: number;
	max: number;
	/** How many there are unless a station says otherwise. */
	start: number;
}

/** The surfaces a station part can have: hull is painted with a few long seams, bare has none. */
export type StationSkin = 'hull' | 'plates' | 'solar' | 'blanket' | 'ribbed' | 'bare';

export type StationPaint = 'hull' | 'plating' | 'frame' | 'accent' | 'lights';

export type StationColors = Record<StationPaint | 'windows', LinearColor>;

/** Everything about how a station looks, apart from its model. */
export interface StationLook {
	/** Off leaves every window and light dark. */
	powered: boolean;
	/** Multiplies the share of windows that are lit. */
	litWindows: number;
	/** 0 is intact, 1 is a wreck full of holes. */
	damage: number;
	/** What the hull is made of, as an index into `FINISHES`. */
	finish: number;
	/** How strongly that material shows, 0 to 1. */
	texture: number;
	/** Dirt and faded paint, 0 to 1. */
	wear: number;
	/** Where the wear and damage are. */
	seed: number;
	colors: StationColors;
	/** How many of each part in its model's `counts`. */
	counts: Record<string, number>;
}

/** Every kind of station. Each has an entry in `STATIONS`. */
export type StationClassId =
	| 'ring'
	| 'outpost'
	| 'depot'
	| 'market'
	| 'shipyard'
	| 'mine'
	| 'habitat'
	| 'fortress'
	| 'observatory'
	| 'spaceport'
	| 'hulk'
	| 'diner'
	| 'wheel'
	| 'relay'
	| 'refinery'
	| 'starbase'
	| 'drydock'
	| 'gate'
	| 'beacon'
	| RelicId;

export type RelicId = 'voyager-1' | 'voyager-2' | 'voyager-3' | 'orbiter';

/** A kind of station, with the settings each one starts from. */
export interface StationClass
	extends Pick<
		SystemObjectBase,
		| 'description'
		| 'landable'
		| 'shipyard'
		| 'outfitter'
		| 'postOffice'
		| 'radius'
		| 'axis'
		| 'spin'
	> {
	model: StationModel;
}

/** A station placed in a system. The parts that spin turn around its axis, and the rest stays still. */
export interface Station extends SystemObjectBase, StationLook {
	kind: 'station';
	stationClass: StationClassId;
	/** The gun platforms guarding it. */
	defenses?: DefenseTurret[];
	/** Who put it up, for a beacon. */
	placedBy?: string;
	/** Answers hails with its description, as beacons always do. */
	recording?: boolean;
}

/**
 * A gun platform guarding a station. It is never taken away: once destroyed it stays where it was,
 * broken. Its faction is set but doesn't change what it does yet, so for now it only shoots rocks.
 */
export interface DefenseTurret {
	weapon: WeaponId;
	faction: FactionId;
	/** Where it sits: radians clockwise from up around the station, and pixels out from its middle. */
	angle: number;
	distance: number;
	/** Multipliers on its weapon, where 1 leaves it as it is. */
	damage: number;
	range: number;
	speed: number;
	broken: boolean;
}

/** Things in space that aren't solid. Each has an entry in `PHENOMENA`. */
export type PhenomenonId =
	| 'neutron-star'
	| 'black-hole'
	| 'microquasar'
	| 'wormhole'
	| 'remnant'
	| 'planetary-nebula'
	| 'lobed-nebula'
	| 'pinwheel'
	| 'comet';

/** `fade` and `core` are only used by the kinds that have them. */
export type PhenomenonColors = Record<'primary' | 'secondary' | 'light', LinearColor> & {
	fade?: LinearColor;
	core?: LinearColor;
};

export interface PhenomenonLook {
	phenomenon: PhenomenonId;
	/** A value for each of its kind's `controls`. */
	settings: Record<string, number>;
	colors: PhenomenonColors;
}

export interface Phenomenon extends SystemObjectBase, PhenomenonLook {
	kind: 'phenomenon';
}

export type SystemObject = Planet | Station | Phenomenon;

/** What lights up a system's objects and ships. */
export interface SystemLight {
	/** The same light on everything, from one side. Otherwise only the system's stars give light. */
	global: boolean;
	color: LinearColor;
	strength: number;
	/** Where the global light comes from, in radians clockwise from up. */
	angle: number;
}

/** Ships that nobody is playing, which jump in, dock somewhere and leave again. */
export interface SystemTraffic {
	/** The most at once. */
	most: number;
	/** Seconds between two arrivals, [min, max]. */
	every: [number, number];
	/** How common each class is. Those left out get rarer with their tier, and 0 is never. */
	ships: Partial<Record<ShipClassId, number>>;
	/** How common ships of each faction are. Those left out don't come here. */
	factions: Partial<Record<FactionId, number>>;
	/** The share of arrivals, 0 to 1, that are a group flying together. */
	fleets: number;
	/** The share of arrivals, 0 to 1, that are a pilot with a name and a ship of their own. */
	pilots: number;
	/** Groups of ships the system leans toward, and how strongly next to everyone else (1 is as often). */
	groups?: Partial<Record<ShipGroupId, number>>;
}

export type ShipGroupId =
	| 'traders-light'
	| 'traders-heavy'
	| 'port-services'
	| 'passengers'
	| 'miners'
	| 'explorers'
	| 'smugglers'
	| 'attack-raiders'
	| 'military-patrols'
	| 'capital-fleets';

/** The parts of how a ship takes to a fight that several behavior classes share. */
export type TemperamentId = 'warship' | 'raider' | 'trader' | 'hauler' | 'civilian';

export type BehaviorClassId =
	| 'merchant'
	| 'hauler'
	| 'smuggler'
	| 'passenger'
	| 'cruise'
	| 'port-service'
	| 'miner'
	| 'salvager'
	| 'survey'
	| 'patrol'
	| 'navy'
	| 'raider'
	| 'bounty-hunter'
	| 'rescue'
	| 'guardian'
	| 'craft';

/**
 * One thing a ship does in a system, with distances in pixels and times in seconds: dock at a port, fly
 * by a few places, or pass slowly along the bright side of planets and stars.
 */
export type Leg =
	| { go: 'port'; stay: [number, number] }
	| {
			go: 'around';
			stops: [number, number];
			/** How far from the middle of the system the places are. */
			within: [number, number];
			/** How long it stops at each. It only flies by if left out. */
			stay?: [number, number];
			/** How far each place is from the last, in place of anywhere within reach. */
			hops?: [number, number];
			/** Only where there are asteroids, and in their belt if they have one. */
			rocks?: boolean;
	  }
	| {
			go: 'sights';
			stops: [number, number];
			/** How fast it goes by, as a share of its usual speed. */
			pace: number;
	  };

/** Everything about how a ship that nobody is playing behaves. */
export interface BehaviorClass {
	id: BehaviorClassId;
	name: string;
	description: string;
	/** How it takes to a fight. */
	temperament: TemperamentId;
	/** What sets it apart from others with its temperament. */
	fights?: Partial<Record<'joins' | 'runs' | 'breaks' | 'patience' | 'temper', number>>;
	/** Multiplies how quickly it speeds up and turns in a fight. */
	skill?: number;
	/** How it goes about a fight with guns, in place of what its ship suggests: `stalk` stays behind its target. */
	moves?: 'stalk';
	/** What it does between jumping in and jumping out, in order. */
	routine: Leg[];
	/** How far it keeps from players' ships, in pixels. */
	shuns?: number;
	/** What it sends pings for. */
	pings?: 'survey';
	/** What it does for pilots its faction likes: fight on their side, or bring fuel and a charge for the shield. */
	helps?: ('defend' | 'supply')[];
	/** Only ever comes to a player, whose own browser flies it. */
	seeks?: true;
	/** What the Sandbox shows it with. */
	show?: { ship: ShipClassId; faction?: FactionId };
}

/** Ships that tend to turn up in the same kind of system. */
export interface ShipGroup {
	name: string;
	description: string;
	/** How common each class is within the group. */
	ships: Partial<Record<ShipClassId, number>>;
	/** Fleets led by these come more often where the group is wanted. */
	fleets?: ShipClassId[];
}

/** Ships that travel together. */
export interface Fleet {
	lead: ShipClassId;
	escorts: { ship: ShipClassId; count: [number, number] }[];
	/** How common it is next to the others. */
	share: number;
	/** Whose it can be. Anyone's if left out. */
	factions?: FactionId[];
	/**
	 * Only comes to systems that its faction has this to do with: its own, an ally's, or an
	 * enemy's, as a raid. Like the LinkSyst of EV's `flët`. Anywhere if left out.
	 */
	visits?: 'own' | 'allied' | 'enemy';
	/**
	 * How strictly the escorts keep their places, 0 to 1. At 1 they hold the formation rigidly, and
	 * lower they meander around the leader more and more. 1 if left out.
	 */
	discipline?: number;
	/** The shape they fly in, a vee if left out. */
	formation?: FormationId;
}

/** The parts of dissonant space, which each have a look and an effect of their own. */
export type SectorId =
	| 'null'
	| 'barren'
	| 'abyss'
	| 'absent'
	| 'void'
	| 'forsaken'
	| 'lacuna'
	| 'blank';

export interface StarSystem {
	id: string;
	name: string;
	/** Where it is on the map, y down. Ships leave for another system in the direction it has here. */
	map: { x: number; y: number };
	/** IDs of the systems ships can jump to from here. */
	links: string[];
	/** Who runs it, which the map's Factions view shows. Its region's if left out, and nobody's if that has none. */
	faction?: FactionId;
	/** What its name comes from, such as “Hoth from Star Wars”. Only admins see it. */
	reference?: string;
	/** Planets, stations and so on, usually 0 to 6, drawn in this order. Ships start near the first they can land on. */
	objects: SystemObject[];
	light: SystemLight;
	/** How hard large objects pull on the player's ship, 0 to 4. None if left out. */
	gravity?: number;
	/** How far from its middle ships can go, in place of what its star gives it. */
	radius?: number;
	/** Null for a system that only players visit. */
	traffic: SystemTraffic | null;
	classes: SystemClasses;
	sky: SystemSky;
	/** Null for a system without any. */
	asteroids: AsteroidField | null;
	/** Null for none. Left out, it has those of the nebula it's in on the map. */
	clouds?: GasClouds | null;
}

/** What it's like inside a nebula: lightning, gas too dark to see through, or currents. */
export type NebulaWeather = 'storm' | 'murk' | 'gale';

/** Clouds of gas that ships clear as they fly through. */
export interface GasClouds {
	seed: number;
	/** How much there is, 0 to 1: a few faint wisps at 0.2, and at 1 it's all around and ships vanish in it. */
	amount: number;
	color: LinearColor;
	accent: LinearColor;
	/** What a gas scoop gets out of them. */
	gas: GasId;
	weather: NebulaWeather | null;
	/** Another kind of weather that goes on at the same time. */
	more?: NebulaWeather;
	/** How it differs from the gas of a nebula on the map. */
	mix?: GasMix;
}

/** One mass, torn bands, scattered islands, a ring with an open middle, or a mass with a ring around it. */
export type GasShape = 'mass' | 'bands' | 'islands' | 'ring' | 'hollow';

export interface GasMix {
	sector: SectorId;
	shape: GasShape;
	/** A color that shows in patches, the share of the gas that has it, and how sharp the change is, 0 to 1. */
	odd: LinearColor;
	odds: number;
	sharp: number;
	/** Degrees that the hue strays either way, and how much paler or richer it gets in places. */
	stray: number;
	rich: number;
	/** How many times as fast it moves, and how bright it is. */
	churn: number;
	light: number;
	/** What makes it unlike the rest of its sector, if anything. */
	oddity?: 'clash' | 'faded' | 'clear';
}

/** The size classes of what a system's ports sell and offer. What's for any ship is always there. */
export interface SystemClasses {
	ships: SizeClassId[];
	outfits: SizeClassId[];
	missions: SizeClassId[];
}

/** What ships spawned in the Sandbox do: go for the player, sit still until provoked, or fly with the player. */
export type SpawnStance = 'attack' | 'idle' | 'ally';

/** How ships turn up in the Sandbox: there at once in rows, out of hyperspace as a squadron, or there at once in random places. */
export type SpawnArrival = 'spawn' | 'jump' | 'random';

/** Ships to put in the Sandbox. */
export interface ShipSpawn {
	ship: ShipClassId;
	faction: FactionId | null;
	count: number;
	stance: SpawnStance;
	arrival: SpawnArrival;
	/** Pixels between the player's ship and the closest of them. */
	distance: number;
	/** Which way they are from the player, in degrees clockwise from up. Anywhere if left out, and unused for `random`. */
	bearing?: number;
	/** What they're armed from, in place of what their class and faction give them. */
	kit?: KitId;
	/** How they behave, if not as others of their class do. */
	behaviorClass?: BehaviorClassId;
	/** Whether they're all civilians with contraband hidden aboard. */
	illicit?: boolean;
	/** The ID of one of `SPECIAL_PILOTS`, who comes alone in their own ship. */
	pilot?: string;
}

/** How many of the Sandbox's ships to blow up: the closest one, a random half or all of them. */
export type SpawnKill = 'one' | 'half' | 'all';

export type SpawnCommand = ({ do: 'spawn' } & ShipSpawn) | { do: 'kill'; which: SpawnKill };

/** A ship put in an exact place in the Sandbox. */
export interface SandboxShip {
	/** Its number decides its guns and paint, as with any ship nobody is playing. */
	id: string;
	name: string;
	ship: ShipClassId;
	/** One of `SPECIAL_PILOTS`, whose look it has. */
	pilot?: string;
	faction: FactionId | null;
	stance: SpawnStance;
	kit?: KitId;
	/** Drifting without power, to be boarded. */
	derelict?: boolean;
	/** Its whole look, in place of the one it would get. */
	look?: ShipLook;
	x: number;
	y: number;
	/** Degrees clockwise from up. */
	angle: number;
}

/** What a simulated player does with their time. */
export type SandboxDoing =
	| 'circle'
	| 'follow'
	| 'wander'
	| 'dock'
	| 'cards'
	| 'duel'
	| 'bar'
	| 'jump'
	| 'wait';

/** Someone in the Sandbox who isn't there, but plays over a connection like anyone else. */
export interface SandboxPlayer {
	/** Made like a user's ID, but nobody has it. */
	id: string;
	name: string;
	ship: ShipClassId;
	doing: SandboxDoing;
	/** Where they start, and what they circle or stay around. */
	x: number;
	y: number;
	/** How late their messages get to the server on average, in ms. */
	lag: number;
	/** About how many seconds they stay connected at a time. 0 never drops them. */
	drops: number;
	/** Sends out radar pings now and then. */
	pings: boolean;
}

/** Part of the Sandbox to fit in the view, in pixels around its middle. */
export interface SandboxView {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** Things that happen once in the Sandbox. Everything else about it is in its scene. */
/** What ends running ahead: a fight being over, the player's ship losing power, or the game having something to tell. */
export type SandboxUntil = 'fight' | 'down' | 'news';

export type SandboxAction =
	| SpawnCommand
	/** Takes away every ship and wreck, and puts back those in the scene. */
	| { do: 'reset' }
	| { do: 'destroy'; ids: string[] }
	/** Null goes back to the player's ship. */
	| { do: 'view'; view: SandboxView | null }
	| { do: 'player'; ship?: ShipClassId; fit?: ShipFit; x?: number; y?: number; angle?: number }
	| { do: 'condition'; condition: SandboxCondition }
	| { do: 'play'; command: string; args: unknown[] }
	/** Lets days go by, for deadlines. */
	| { do: 'days'; count: number }
	/** How many times faster than usual the game goes, 0 to pause it. */
	| { do: 'speed'; speed: number }
	/** Runs ahead by some seconds as fast as it can, then pauses unless it's to `resume`. */
	| { do: 'run'; seconds: number; until?: SandboxUntil; resume?: boolean }
	| { do: 'pilot'; pilot: Partial<SandboxPilot>; reset?: boolean }
	/** Has an anomaly happen next to the player's ship. */
	| { do: 'anomaly'; what: AnomalyId }
	/** Has one of `SPECIAL_PILOTS` jump in and go about their business, as in the game. */
	| { do: 'visit'; pilot: string }
	/** Has a ship of a behavior class jump in and go about its business. */
	| { do: 'class'; what: BehaviorClassId }
	| { do: 'event'; what: StoryEventId }
	/** Hides a signal somewhere around each pilot's ship. */
	| { do: 'signal'; what: SignalKind };

/** What the Sandbox starts its pilot with. The rest is as for any new pilot. */
export type SandboxPilot = Pick<
	PilotSave,
	| 'credits'
	| 'standing'
	| 'licenses'
	| 'day'
	| 'cargo'
	| 'record'
	| 'escorts'
	| 'surveys'
	| 'dominated'
	| 'languages'
	| 'spares'
	| 'helmets'
	| 'deeds'
	| 'runs'
	| 'bits'
	| 'cards'
	| 'crew'
	| 'mail'
	| 'cosmetics'
	| 'grudge'
>;

export interface SandboxCondition {
	repair?: boolean;
	shield?: number;
	hull?: number;
	fuel?: number;
	heat?: number;
	parts?: Partial<Record<ShipPart, number>>;
	ailments?: Partial<Record<AilmentKind, number>>;
	fire?: number;
}

export type SavedSandbox = Omit<
	SandboxScene,
	'count' | 'status' | 'actions' | 'saved' | 'flags'
>;

export type ShownSandbox = Omit<SandboxScene, 'saved'> & { saved: string[] };

/** A mission being tried out in the Sandbox, with copies of its places standing there. */
export interface SandboxMission {
	/** Goes up each time it's started over. */
	run: number;
	offer: MissionOffer;
	/** The ship that offers it, once hailed or boarded. Null when it's offered in port. */
	giver: string | null;
	/** Where the player's ship waits. */
	start: { x: number; y: number; angle: number };
	/**
	 * The player has it from the start. With `there` they've already been to where it goes, and with
	 * one of the others they've also picked what to do with the Clipper.
	 */
	taken?: 'start' | 'there' | 'clipper-returned' | 'clipper-kept' | 'clipper-reported';
}

/** What whoever changes the Sandbox from outside the game says about it. */
export interface SandboxStatus {
	/** What they're up to, or empty if they didn't say. */
	note: string;
	/** When they last changed something, in ms. */
	at: number;
}

/** Everything in the Sandbox, the dev-only space for looking at anything in the game. */
/** What pilots are let off. */
export interface GameRules {
	/** Buying something a pilot can't afford goes through, and leaves them with nothing. */
	freeShops: boolean;
	/** Losing a ship costs nothing. */
	freeLosses: boolean;
	/** Every ship can fade without the outfit for it. */
	allFade: boolean;
}

export interface SandboxScene {
	/** Goes up with everything that's made or done, so no ID is used twice. */
	count: number;
	/** Written like the objects added to a system's data file. */
	objects: Record<string, object>;
	ships: SandboxShip[];
	rocks: Record<string, Asteroid>;
	/** Rocks scattered about, which only show without any in `rocks`. */
	asteroids: AsteroidField | null;
	light: SystemLight;
	gravity: number;
	sky: SystemSky;
	clouds: GasClouds | null;
	sector: SectorId | null;
	/** Whether people settled there, which makes what the sector does mild. */
	settled: boolean;
	view: SandboxView | null;
	/** Leaves the player's own ship out of the picture. */
	hidePlayer: boolean;
	/** Ships that come and go by themselves, as in any other system. */
	traffic: SystemTraffic | null;
	/** Heavy squads of hunters keep coming for the player. */
	raid: boolean;
	law: boolean;
	rules: GameRules;
	faction: FactionId | null;
	events: SystemEventId[];
	mission: SandboxMission | null;
	players: SandboxPlayer[];
	/** Who the pilot is at the start and each time a mission starts over. */
	pilot: SandboxPilot;
	status: SandboxStatus | null;
	/** Tests marked in yellow until others are, by ID, each with why or an empty text. */
	flags: Record<string, string>;
	saved: Record<string, SavedSandbox>;
	/** The last few, so that a game can tell which it hasn't done yet. */
	actions: { id: number; action: SandboxAction }[];
}

export type AnomalyId =
	| 'whale'
	| 'fold'
	| 'lens'
	| 'whirlpool'
	| 'shatter'
	| 'wake'
	| 'echo'
	| 'delorean'
	| 'prism'
	| 'glass-flock'
	| 'starfall'
	| 'compass-drift'
	| 'threadlight'
	| 'pale-bloom'
	| 'ghost-rings'
	| 'star-stitch'
	| 'far-thunder'
	| 'moire-tide';

/** A rare thing to see, which changes nothing else in the game. */
export type AnomalyKind = {
	name: string;
	description: string;
} & (
	/** It has a schedule of its own, which every browser works out from the clock. */
	| { scheduled: true }
	| {
			scheduled?: false;
			/** Only the pilot it happens to sees it, instead of everyone in the system. */
			private?: boolean;
			/** How long it lasts. */
			seconds: [number, number];
			/** Pixels from the pilot's ship. */
			away: [number, number];
			/** How often it's the one that happens, next to the others. */
			weight: number;
			/** What the pilot it happens to is told. Nothing if left out. */
			says?: string;
	  }
);

/** An anomaly that happens near a pilot. */
export interface Anomaly {
	id: AnomalyId;
	/** Whose ship it's near. */
	pilot: string;
	seconds: number;
	x: number;
	y: number;
	angle: number;
}

/** One time that the whale from the fourth dimension comes up into a system, and the circle it swims there. */
export interface WhaleVisit {
	system: string;
	/** Milliseconds since 1970. */
	start: number;
	seconds: number;
	/** The middle of its circle. */
	x: number;
	y: number;
	radius: number;
	/** Where on the circle it starts, in radians, and which way it goes around. */
	from: number;
	turn: 1 | -1;
}

/** Where the whale is, and how it lies in four dimensions. Angles are in radians. */
export interface WhalePose {
	x: number;
	y: number;
	/** Clockwise from up. */
	heading: number;
	/** How far along the fourth axis its middle is from our space, in halves of its length. */
	depth: number;
	/** How far its nose is turned toward the fourth axis. */
	lean: number;
	/** How far it has rolled between sideways and the fourth axis. */
	roll: number;
	/** How far along the beat of its tail is. */
	stroke: number;
	/** How much it's disturbing space on its way through, 0 to 1. */
	breaking: number;
}

/** What sort of place a region is, which decides its usual traffic. */
export type RegionKind =
	| 'core'
	| 'maker'
	| 'military'
	| 'lawless'
	| 'frontier'
	| 'science'
	| 'farm'
	| 'free'
	| 'border';

/** A stretch of the map with its own owners and traffic, like a government's space in EV Nova. */
export interface MapRegion {
	id: string;
	name: string;
	description: string;
	kind: RegionKind;
	/** Its color on the map. */
	color: LinearColor;
	/** Who runs it, if anyone. */
	faction?: FactionId;
	/** A yard whose ships make up most of the traffic, and their share of it, 0 to 1. */
	maker?: { id: ShipMakerId; share: number };
	/** Pirates here pick fights with the player unprovoked, and hunter squads come looking. */
	hostile?: {
		/** The chance each second that a pirate within reach comes for the player. */
		ambush: number;
	};
	/** IDs of the only systems here that pirates come to. Anywhere, if left out. */
	raided?: string[];
	/** IDs of its systems. */
	systems: string[];
}

/** A cloud of gas on the map, drawn behind the systems. Systems inside it take its colors. */
export interface MapNebula {
	id: string;
	name: string;
	/** Its middle and size, in map units. */
	x: number;
	y: number;
	radius: number;
	/** How much longer than wide, 1 or more, and which way the long side points, in radians. */
	stretch: number;
	angle: number;
	seed: number;
	/** Brightest at 1. */
	color: LinearColor;
	accent: LinearColor;
}

/** A stretch of the map with one kind of rock. Systems inside it have that kind unless they set their own. */
export interface RockZone extends Pick<MapNebula, 'id' | 'name' | 'x' | 'y' | 'radius' | 'stretch' | 'angle'> {
	rocks: AsteroidSetupId;
	color: LinearColor;
}

export type SystemEventId =
	| 'civil-war'
	| 'pirate-raid'
	| 'blockade'
	| 'gold-rush'
	| 'festival'
	| 'quarantine'
	| 'ion-storm';

/** Something that happens in a system for a few hours, such as a civil war. */
export interface SystemEventKind {
	name: string;
	description: string;
	/** How it shows on the map: red for trouble, amber for caution, blue for the rest. */
	tone: 'danger' | 'warning' | 'calm';
	/** Ship groups it brings, added to the system's own. */
	groups: Partial<Record<ShipGroupId, number>>;
	/** Times as many ships at once as usual, 1 if left out. */
	busy?: number;
	/** The kinds of region it can happen in. */
	regions: RegionKind[];
	/** How long it lasts. */
	hours: [number, number];
	/** How often it's picked next to the others. */
	weight: number;
}

/** One event going on somewhere. Times are milliseconds since 1970. */
export interface SystemEvent {
	id: string;
	kind: SystemEventId;
	system: string;
	start: number;
	end: number;
	/** Everyone who's playing is told when it begins. */
	announce?: boolean;
}

/** Where an admin sent a travelling pilot, and when. Without a system, they're gone until they're brought back. */
export interface RoamerMove {
	system: string | null;
	at: number;
}

/** What admins have changed about the world that everyone shares. */
export interface WorldChanges {
	/** Every shared project there is. */
	projects: Record<ProjectId, SharedProject>;
	/** Events of their own, and ones the clock brings that they changed, which have the same ID. */
	events: SystemEvent[];
	/** By the pilot's ID. */
	roamers: Record<string, RoamerMove>;
	edits: GameEdit[];
}

/** The kinds of records that editors and tuners can change in the Codex. A story is what's written for a page of it. */
export type EditKind =
	| 'ship'
	/** Where a ship's parts have been moved to. */
	| 'parts'
	| 'outfit'
	| 'weapon'
	| 'ammo'
	| 'maker'
	| 'faction'
	| 'pilot'
	| 'crew'
	| 'language'
	| 'behavior'
	| 'good'
	| 'cargo'
	| 'helmet'
	| 'deed'
	| 'career'
	| 'size'
	| 'region'
	| 'story';

export type EditValue = string | number;

/** A field of the game's data that's different from what's in the code. */
export interface GameEdit {
	kind: EditKind;
	id: string;
	/** Where it is in the record, such as `specs.shield`. */
	field: string;
	value: EditValue;
	/** What it was in the code. Once that's something else, the change no longer counts. */
	was: EditValue;
}

export interface PastEdit {
	id: string;
	field: string;
	/** Null where the game's own value was put back. */
	value: EditValue | null;
	was: EditValue;
	/** The value before it, or null if that was the game's own. */
	before: EditValue | null;
	by: string | null;
	at: string;
}

export interface StarLayer {
	/** How far it moves for each pixel the ship does: near 0 is far away, 1 is level with the ship. */
	depth: number;
	count: number;
	size: [number, number];
	alpha: [number, number];
	/** Share of stars that gather in clusters rather than anywhere. */
	clustered: number;
	/** Share of stars that are bright with a soft halo. */
	glow: number;
}

/** What every effect has in common. */
interface EffectStyle {
	/** How much of what's behind it an effect hides: 0 is pure light, 1 is solid, as for smoke. */
	opacity: number;
	/** How much of the middle turns white, 0 to 1. */
	heat: number;
}

/** A ribbon drawn through everywhere something came out, such as engine exhaust. */
export interface TrailStyle extends EffectStyle {
	/** Seconds until a point of it is gone. */
	life: number;
	/** Half its width when new and just before it's gone, as a share of the width it's drawn with. */
	width: [number, number];
	/** Higher fades sooner. 1 is even. */
	falloff: number;
	brightness: number;
}

/** Small glowing dots. Ranges are [min, max], and each particle picks its own. */
export interface ParticleStyle extends EffectStyle {
	/** Seconds. */
	life: [number, number];
	/** Pixels per second away from where it starts. */
	speed: [number, number];
	/** How far to either side of its heading a particle can leave, in radians. π is every direction. */
	spread: number;
	/** Radius in pixels, when new and when gone. */
	size: [number, number];
	/** Share of its speed lost each second, roughly. 0 keeps going. */
	drag: number;
	brightness: number;
	twinkle?: number;
}

export type IssueKind = 'bug' | 'looks' | 'slow' | 'balance' | 'idea' | 'other';
export type IssueArea =
	| 'flight'
	| 'combat'
	| 'ships'
	| 'npcs'
	| 'landing'
	| 'jumping'
	| 'space'
	| 'interface'
	| 'other';
export type IssueSeverity = 'minor' | 'annoying' | 'blocking' | 'crash';
export type IssueHappens = 'once' | 'sometimes' | 'always' | 'na';

export interface TopReporter {
	name: string;
	reports: number;
}

/** A problem a tester reported from the game, with what the game knew at the time in `context`. */
export interface IssueReport {
	kind: IssueKind;
	areas: IssueArea[];
	severity: IssueSeverity;
	happens: IssueHappens;
	summary: string;
	details: string;
	context: Record<string, unknown>;
}
