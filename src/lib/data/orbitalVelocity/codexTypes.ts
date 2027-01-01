import type {
	Asteroid,
	HelmetId,
	OutfitId,
	PilotHelmet,
	ShipClassId,
	ShipMakerId,
	SystemObject,
	WeaponId
} from '$lib/types/orbitalVelocity';
import type { AmmoId, AmmoShape } from './ammo';
import type { CodexEdit, EditableKind } from './codexEdits';
import type { CodexPage } from './codexLinks';
import type { CardId } from '$lib/types/ovArcadian';
import type { Science } from './objectScience';

/** What stands for an entry on its card, and large on its page. */
export type CodexPicture =
	| { kind: 'ship'; id: ShipClassId; /** Whose paint it's in. */ captain?: string }
	| { kind: 'weapon'; id: WeaponId }
	| { kind: 'helmet'; id: HelmetId }
	| { kind: 'pilot'; helmet: PilotHelmet }
	| { kind: 'maker'; id: ShipMakerId }
	| { kind: 'ammo'; id: AmmoId; shape: AmmoShape }
	| {
			kind: 'place';
			object: SystemObject | Asteroid;
			/** The ready-made picture of its kind, by `tileOf`. */
			tile: string;
			/** How much room it takes up, in the units of its radius. */
			width: number;
			height: number;
			/** How many of those the height of the page shows, the same for everything like it. It's made to fit if left out. */
			view?: number;
	  }
	/** A drawing on a 24 by 24 grid. */
	| { kind: 'drawing'; shape: string; tone?: string }
	| { kind: 'color'; color: string };

export interface CodexTable {
	title: string;
	head: string[];
	rows: string[][];
	/** Shown under it. */
	note?: string;
}

/** What something does for a player and what it costs them. */
export interface CodexNotes {
	good?: string[];
	bad?: string[];
}

export interface CodexEntry {
	id: string;
	name: string;
	description?: string;
	/** A second, quieter paragraph. */
	note?: string;
	/** The rest of the page, a paragraph each. */
	text?: string[];
	/** What a creator wrote for its page, in paragraphs. */
	story?: string[];
	/** Shown under the description. */
	notes?: CodexNotes[];
	/** Short label and value pairs. */
	facts: [string, string][];
	/** Where a fact's value leads, by the value, if it isn't just the name of another entry. */
	leads?: Record<string, CodexPage>;
	/** The weapon that's shown firing, or the ship system that's shown at work. */
	shows?: OutfitId;
	/** The ship that a captain flies. */
	flies?: ShipClassId;
	/** IDs of the captains who fly a ship. */
	captains?: string[];
	/** Their own card in the card game, the ID of who they play as if they do, and whether their deck is a secret until they're beaten. */
	cards?: { own?: CardId; player?: string; unbeaten?: boolean };
	/** What the real thing is like. */
	science?: Science;
	tables?: CodexTable[];
	/** The heading it's listed under in its section. */
	group?: string;
	picture?: CodexPicture;
	/** The word behind its picture, if it isn't its section's. */
	tag?: string;
	/** What its card says under the name, and in which color, if it isn't its first fact. */
	line?: { text: string; tone?: string };
	/** The letter of the smallest size class of ship that takes it, for its card's corner. */
	corner?: string;
	/** Only the admin's Codex has it. */
	secret?: boolean;
	/** Set when the entry can be changed from the Codex, with what it has now. */
	edit?: EditableKind;
	values?: CodexEdit;
	/** For a weapon, so it can be shown. */
	weapon?: WeaponId;
}

export type ChapterId = 'ships' | 'gear' | 'worlds' | 'people' | 'trade' | 'pilot' | 'play';

export interface CodexSection {
	id: string;
	chapter: ChapterId;
	title: string;
	/** What one of its entries is, such as "ship". */
	noun: string;
	/** The word behind the pictures of its entries. */
	tag?: string;
	about: string;
	/** What its own page says in place of `about`, a paragraph each. */
	intro?: string[];
	entries: CodexEntry[];
	/** How many more there are that the player hasn't come across. */
	unseen?: number;
}
