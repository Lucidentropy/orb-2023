import type {
	HelmetId,
	LinearColor,
	Planet,
	PilotHelmet,
	ShipClassId,
	ShipMakerId,
	SystemObject,
	WeaponId
} from '$lib/types/orbitalVelocity';
import type { AmmoShape } from './ammo';
import type { CodexEdit, EditableKind } from './codexEdits';

/** What stands for an entry on its card, and large on its page. */
export type CodexPicture =
	| { kind: 'ship'; id: ShipClassId }
	| { kind: 'weapon'; id: WeaponId }
	| { kind: 'helmet'; id: HelmetId }
	| { kind: 'pilot'; helmet: PilotHelmet }
	| { kind: 'maker'; id: ShipMakerId }
	| { kind: 'ammo'; shape: AmmoShape }
	| { kind: 'place'; object: SystemObject; planet?: Planet }
	/** A drawing on a 24 by 24 grid. */
	| { kind: 'drawing'; shape: string; tone?: string }
	| { kind: 'color'; color: LinearColor };

interface CodexTable {
	title: string;
	head: string[];
	rows: string[][];
	/** Shown under it. */
	note?: string;
}

export interface CodexEntry {
	id: string;
	name: string;
	description?: string;
	/** A second, quieter paragraph. */
	note?: string;
	/** The rest of the page, a paragraph each. */
	text?: string[];
	/** Short label and value pairs. */
	/** What a creator wrote for its page, in paragraphs. */
	story?: string[];
	facts: [string, string][];
	tables?: CodexTable[];
	/** The heading it's listed under in its section. */
	group?: string;
	picture?: CodexPicture;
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
	about: string;
	entries: CodexEntry[];
	/** How many more there are that the player hasn't come across. */
	unseen?: number;
}
