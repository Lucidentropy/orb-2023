import type { CrewId, PilotHelmet, ShipClassId, WeaponId } from './orbitalVelocity';

export type CardId = string;
export type CardKind =
	| 'cannon'
	| 'repeater'
	| 'torpedo'
	| 'heavy'
	| 'guard'
	| 'repair'
	| 'crew'
	| 'maneuver';
export type CardRarity = 'common' | 'uncommon' | 'rare' | 'legendary';

/** What helps the ship it's on, and what's wrong with it. */
export type HelpKind =
	| 'boost'
	| 'aim'
	| 'dodge'
	| 'guard'
	| 'mend'
	| 'calm'
	| 'decoy'
	| 'mirror'
	| 'hard'
	| 'twist';
export type HurtKind = 'jam' | 'burn' | 'leak' | 'blind' | 'crack' | 'pin';
/** A captain's own rule. The first ones are for the ship they're on, and those from `underdog` on for both. */
export type TwistId =
	| 'late'
	| 'scrap'
	| 'lives'
	| 'twice'
	| 'coin'
	| 'kind'
	| 'even'
	| 'toll'
	| 'certain'
	| 'opposite'
	| 'again'
	| 'leech'
	| 'once'
	| 'parcel'
	| 'underdog'
	| 'squawk';
export type LastingKind = HelpKind | HurtKind;

/** Where each gunner works, which is what they're better at. */
export type PostId = 'captain' | 'guns' | 'engineer' | 'comms';
/** What a gunner has learned in this battle: more damage, better aim, better repairs and cheaper orders. */
export type Training = Record<'power' | 'aim' | 'care' | 'thrift', number>;

/** What a card does besides firing. Shares are 0 to 1. */
export type CardEffect =
	| { kind: 'repair' | 'charge' | 'drain' | 'steal' | 'absorb' | 'strain' | 'ram'; by: number }
	| { kind: Exclude<LastingKind, 'jam' | 'calm' | 'twist'>; by: number; rounds: number }
	/** Their orders do nothing for that many rounds, from the next one. */
	| { kind: 'jam'; rounds: number }
	| { kind: 'opening' | 'gun'; rounds: number }
	/** A target lock in the round that was picked and those after it. */
	| { kind: 'mark'; rounds: number }
	/** Repairs after so many rounds, unless more than `limit` gets through to the hull before then. */
	| { kind: 'calm'; by: number; rounds: number; limit: number }
	/** `scramble` ends whatever is helping the other ship, and `cleanse` whatever is wrong with your own. */
	| { kind: 'intercept' | 'reverse' | 'scramble' | 'cleanse' }
	| { kind: 'twist'; twist: TwistId; rounds: number }
	/** Draws cards at once, or takes them from the other captain. */
	| { kind: 'deal' | 'snatch'; by: number }
	/** Makes whoever plays it better for the rest of the battle. */
	| { kind: 'train'; skill: keyof Training; by: number }
	/** `swap` is for what's on the ships, `trade` for charge, `now` for every shot on its way and `echo` for their last card. */
	| { kind: 'swap' | 'trade' | 'now' | 'echo' }
	/** Changes how both ships fly for a few turns, from the next one. */
	| { kind: 'maneuver'; maneuver: ManeuverId };

export interface ArcadianCard {
	name: string;
	kind: CardKind;
	rarity: CardRarity;
	cost: number;
	text: string;
	/** Damage of each hit, and the chance that one lands. */
	power?: number;
	aim?: number;
	hits?: number;
	/** The most rounds a repeater can fire for. Each costs the card's cost again. */
	most?: number;
	/** How many rounds later it can land, at least and at most, for torpedoes and `mark`. */
	reach?: [number, number];
	/** Goes through a brace. */
	pierces?: boolean;
	effects?: CardEffect[];
	/** Has to be the only order of its turn. */
	alone?: boolean;
	/** It belongs to a captain, and does something no other card does. There's only one of it. */
	captain?: boolean;
	/** The special pilot or crew member it belongs to. */
	pilot?: string;
	crew?: CrewId;
	/** Or the opponent, for someone who's only ever at a card table. */
	player?: string;
	weapon?: WeaponId;
	/** Electronic warfare, which has a look of its own whatever kind of card it is, and knocks out shields. */
	electronic?: boolean;
}

export type BasicOrder = 'charge' | 'brace';

/** What one gun crew does in one round of a turn. Rounds go from 0, and `lands` counts from the start of this turn. */
export interface BattleOrder {
	row: number;
	round: number;
	/** The card's place in the hand, or an order that needs none: a basic one or one of `STANDING`. */
	card: number | BasicOrder | CardId;
	lands?: number;
	rounds?: number;
}

export type Danger = 'quiet' | 'medium' | 'heavy';

export interface ForecastRound {
	/**
	 * How much fire is coming in. Between two players it's the ship's position instead: in cover, in the
	 * open, or with the other one's target lock on it.
	 */
	danger: Danger;
	opening: boolean;
	gun: boolean;
	/** Against anyone who isn't a player: the other captain has a target lock on the player, and who's in cover. */
	exposed?: boolean;
	cover?: Record<BattleSide, boolean>;
	/** The other player's position, the same way. */
	theirs?: Danger;
}

export type BattleSide = 'me' | 'foe';

export interface Lasting {
	kind: LastingKind;
	by: number;
	/** The first and the last round it counts in, from the start of the battle. */
	from: number;
	until: number;
	/** For `calm`, the damage that can still get through. */
	left?: number;
	/** For `twist`, which one and whose card it's from. */
	twist?: TwistId;
	card?: CardId;
}

/** Someone who said they'd come to a port's bar for a game. */
export interface CardInvite {
	opponent: string;
	port: string;
	/** Milliseconds since 1970. */
	until: number;
}

export interface Shot {
	card: CardId;
	row: number;
	/** The round it lands in, from the start of the battle. */
	lands: number;
	fired: number;
	/** How much more or less it does, for one that was made to land early. */
	force?: number;
	/** It missed, and has another go. */
	again?: boolean;
}

export interface BattleEvent {
	round: number;
	side: BattleSide;
	what:
		| 'charge'
		| 'brace'
		| 'fire'
		| 'launch'
		| 'play'
		| 'spent'
		| 'jammed'
		| 'hit'
		| 'miss'
		| 'intercepted'
		| 'repair'
		| 'undone'
		| 'burn'
		| 'mirrored'
		| 'saved'
		| 'down';
	card?: CardId;
	row?: number;
	amount?: number;
	opening?: boolean;
	braced?: boolean;
	/** The ship that was hit was in cover. */
	covered?: boolean;
	/** What's on each ship after it, with rounds from the start of this turn. */
	lasting: Record<BattleSide, Lasting[]>;
	hull: Record<BattleSide, number>;
	charge: number;
	shield: Record<BattleSide, number>;
}

/** Each is also the ID of its card. */
export type ManeuverId = 'close-in' | 'pull-away' | 'get-behind' | 'into-clouds' | 'hold-steady';

/** The maneuver that's on for both ships, with who played it and how many turns are left, this one included. */
export interface ManeuverView {
	id: ManeuverId;
	side: BattleSide;
	left: number;
}

/** Another player across the table. */
export type CardRival = Pick<Opponent, 'id' | 'name' | 'helmet' | 'shipClass'>;

/** A challenge to a game that hasn't been answered, with who it's to or from. */
export interface CardAsk {
	id: string;
	name: string;
	helmet: PilotHelmet;
	/** It's the pilot's own. */
	mine: boolean;
	/** Both would play the starter deck. */
	starter: boolean;
	/** The name of the port they're at, when it's another one than the pilot's. */
	port?: string;
}

/** Where a game between two players is at, apart from the table. */
export interface DuelState {
	/** Who has ended their turn. */
	done: Record<BattleSide, boolean>;
	/** Milliseconds until the game goes on without whoever it's waiting for, or null while there's no hurry. */
	left: number | null;
	/** The other player has lost their connection. */
	away: boolean;
}

/** The same in the browser, with when the time runs out by its own clock. */
export type DuelClock = Omit<DuelState, 'left'> & { until: number | null };

/** How a game between two players ended early: whoever lost gave up, left, lost their connection or stopped playing. */
export type DuelEnd = 'forfeit' | 'left' | 'gone' | 'idle';

/** A battle as its player sees it, without what the other captain has planned. */
export interface BattleView {
	id: number;
	opponent: string;
	/** Set when that's another player. */
	rival?: CardRival;
	/** Who `me` is, for someone who's only watching. */
	host?: CardRival;
	/** Both players have the starter deck. */
	starter?: boolean;
	turn: number;
	hull: Record<BattleSide, number>;
	most: Record<BattleSide, number>;
	shield: Record<BattleSide, number>;
	charge: number;
	hand: CardId[];
	/** What each of the player's gunners has learned, by row. */
	trained: Training[];
	/** Cards left to draw. */
	pile: number;
	forecast: ForecastRound[];
	/** Shots still on their way, with `lands` from the start of this turn. */
	flying: (Shot & { side: BattleSide })[];
	lasting: Record<BattleSide, Lasting[]>;
	maneuver: ManeuverView | null;
}

export interface BattleResult {
	opponent: string;
	rival?: CardRival;
	/** Who played them, for someone who was only watching. */
	host?: CardRival;
	won: boolean;
	/** Nobody won, which only happens between two players. */
	even?: boolean;
	why?: DuelEnd;
	turns: number;
	/** The card the player got for it. */
	card: CardId | null;
}

/** What a card shark has going for them in every battle, from the start to the end. */
export type AceId = 'chaff' | 'thief' | 'fixer' | 'plates' | 'shields' | 'warheads';

/** Someone in a bar who plays. */
export interface Opponent {
	id: string;
	name: string;
	about: string;
	helmet: PilotHelmet;
	shipClass: ShipClassId;
	/** How hard they are to beat, 1 to 5. */
	level: number;
	hull: number;
	/** Charge that comes in each turn. */
	reactor: number;
	deck: CardId[];
	opener: string;
	wins: string;
	loses: string;
	/** The port whose bar they always play in. */
	port?: string;
	/** One of the few who are much harder to beat than anyone else. Their card can only be won. */
	shark?: boolean;
	ace?: AceId;
	/** Their own card, which only they have. */
	prize?: CardId;
}

/** A pilot's cards. The starter deck and those of their crew aren't in it, as everyone who can has them. */
export interface CardBook {
	found: Record<CardId, number>;
	/** Null until they've changed it. */
	deck: CardId[] | null;
	/** How many times they've beaten each opponent with a card of their own. */
	beaten: Record<string, number>;
}

/** The game that's on, or how the last one ended, with what happened in the turn just played. */
export interface CardTable {
	view?: BattleView;
	over?: BattleResult;
	events?: BattleEvent[];
}
