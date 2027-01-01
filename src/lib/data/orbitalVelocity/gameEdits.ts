import { AMMO } from './ammo';
import { BEHAVIOR_CLASSES } from './behaviorClasses';
import { CAREERS } from './careers';
import { CARGO_GROUPS } from './cargoGroups';
import { CREW } from './crew';
import { DEEDS } from './deeds';
import { FACTIONS } from './factions';
import { GOODS } from './goods';
import { HELMETS } from './helmets';
import { LANGUAGES } from './languages';
import { isObject } from './lookTuning';
import { SHIP_MAKERS } from './makers';
import { OUTFITS } from './outfits';
import { PART_MOVES } from './partMoves';
import { forgetShipPrices } from './prices';
import { REGIONS } from './regions';
import { SHIPS } from './ships';
import { LOOK_NUMBERS, SPEC_NUMBERS, STAT_NUMBERS } from './shipTuning';
import { SIZE_CLASSES } from './sizeClasses';
import { SPECIAL_PILOTS } from './specialPilots';
import { isAllowed, type NumberControl } from './tuning';
import { WEAPONS } from './weapons';
import { weaponControls } from './weaponTuning';
import type { EditKind, EditValue, GameEdit, OvRights, Weapon } from '$lib/types/orbitalVelocity';

/** A field of a record that can be changed, by its path in it, such as `specs.shield`. */
export interface EditField {
	path: string;
	label: string;
	type: 'text' | 'long' | 'story' | 'number';
	control?: NumberControl;
	/** Only for admins, in the Ship Studio. */
	hidden?: true;
}

const LENGTHS = { text: 200, long: 2000, story: 40_000 };

const TEXTS: Record<string, string> = {
	name: 'Name',
	one: 'Name of one',
	kind: 'Kind',
	role: 'Role',
	slogan: 'Slogan',
	purpose: 'Intended purpose',
	reference: 'Reference'
};
const LONG_TEXTS: Record<string, string> = {
	description: 'Description',
	about: 'About',
	background: 'Background',
	plays: 'How it plays',
	how: 'How to earn it',
	hint: 'Hint',
	quote: 'Quote',
	greeting: 'Greeting',
	opener: 'First words',
	farewell: 'Farewell'
};

const under = (part: string, controls: Record<string, NumberControl>) =>
	Object.fromEntries(Object.entries(controls).map(([key, control]) => [`${part}.${key}`, control]));

const byId = <T extends { id: string }>(list: T[]): Record<string, T> =>
	Object.fromEntries(list.map((entry) => [entry.id, entry]));

const price: NumberControl = { label: 'Price (credits)', min: 0, max: 100_000_000, step: 1 };

interface EditableRecords {
	records: Record<string, object>;
	/** Texts and numbers it has that can be changed. Anything a record lacks is left out. */
	texts: string[];
	/** Short texts that only admins see, which a record can be without. */
	hidden?: string[];
	numbers?: Record<string, NumberControl>;
	/** Parts whose numbers can all be changed, whatever they are. */
	parts?: string[];
}

/** The story written for each page of the Codex, by `section:entry`. */
export const STORIES: Record<string, { story: string }> = {};

const stats = Object.fromEntries(
	Object.entries(STAT_NUMBERS).filter(([key]) => key !== 'length')
);

for (const id of Object.keys(SHIPS)) PART_MOVES[id] ??= { moves: '' };

const EDITABLE: Record<Exclude<EditKind, 'story'>, EditableRecords> = {
	ship: {
		records: SHIPS,
		texts: ['name', 'description'],
		hidden: ['purpose', 'reference'],
		numbers: {
			tier: { label: 'Tier', min: 0, max: 20, step: 1 },
			...under('stats', stats),
			...under('specs', SPEC_NUMBERS),
			...under('look', { wear: LOOK_NUMBERS.wear, seed: LOOK_NUMBERS.seed })
		}
	},
	parts: { records: PART_MOVES, texts: [] },
	outfit: {
		records: OUTFITS,
		texts: ['name', 'description'],
		numbers: { price, mass: { label: 'Mass (tons)', min: 0, max: 5000, step: 0.1 } },
		parts: ['effects']
	},
	weapon: { records: WEAPONS, texts: [] },
	ammo: { records: AMMO, texts: ['name', 'one'], numbers: { price } },
	maker: { records: SHIP_MAKERS, texts: ['name', 'slogan', 'description', 'background'] },
	faction: {
		records: FACTIONS,
		texts: ['name', 'kind', 'slogan', 'description', 'background'],
		parts: ['law']
	},
	pilot: {
		records: byId(SPECIAL_PILOTS),
		texts: ['name', 'greeting', 'opener', 'farewell']
	},
	crew: { records: CREW, texts: ['name', 'role', 'about', 'hint', 'quote'], parts: ['bonus'] },
	language: { records: LANGUAGES, texts: ['name', 'about', 'background'] },
	behavior: {
		records: BEHAVIOR_CLASSES,
		texts: ['name', 'description'],
		parts: ['fights']
	},
	good: {
		records: GOODS,
		texts: ['name', 'description'],
		numbers: { base: { ...price, label: 'Usual price of a ton (credits)', min: 1 } }
	},
	cargo: { records: CARGO_GROUPS, texts: ['name'] },
	helmet: { records: HELMETS, texts: ['name', 'about'] },
	deed: { records: DEEDS, texts: ['name', 'how'] },
	career: { records: byId(CAREERS), texts: ['name', 'about', 'plays'] },
	size: { records: byId(SIZE_CLASSES), texts: ['name', 'description'] },
	region: { records: byId(REGIONS), texts: ['name', 'description'] }
};

export const isEditKind = (kind: unknown): kind is EditKind =>
	typeof kind === 'string' && (kind === 'story' || Object.hasOwn(EDITABLE, kind));

function recordOf(kind: EditKind, id: string): object | undefined {
	const records = kind === 'story' ? STORIES : EDITABLE[kind].records;
	return Object.hasOwn(records, id) ? records[id] : undefined;
}

function valueAt(record: object, path: string): unknown {
	return path
		.split('.')
		.reduce<unknown>(
			(part, key) => (isObject(part) && Object.hasOwn(part, key) ? part[key] : undefined),
			record
		);
}

function putAt(record: object, path: string, value: EditValue): void {
	const keys = path.split('.');
	const last = keys.pop()!;
	const part = keys.length ? valueAt(record, keys.join('.')) : record;
	if (isObject(part)) part[last] = value;
}

const spaced = (key: string) =>
	key.charAt(0).toUpperCase() +
	key.slice(1).replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);

/** Limits for a number that has no slider anywhere: up to ten times what it is, and below zero only if it is already. */
function looseControl(label: string, own: number): NumberControl {
	const most = Math.max(Math.abs(own) * 10, Number.isInteger(own) ? 10 : 1);
	return {
		label,
		min: own < 0 ? -most : 0,
		max: most,
		step: Number.isInteger(own) ? 1 : 0.001
	};
}

function looseFields(record: object, part: string, name: string): EditField[] {
	const value = valueAt(record, part);
	if (!isObject(value)) return [];
	return Object.entries(value).flatMap(([key, inner]): EditField[] => {
		const path = `${part}.${key}`;
		const label = name ? `${name}: ${spaced(key).toLowerCase()}` : spaced(key);
		return typeof inner === 'number'
			? [{ path, label, type: 'number', control: looseControl(label, inner) }]
			: looseFields(record, path, label);
	});
}

const keyOf = ({ kind, id, field }: Pick<GameEdit, 'kind' | 'id' | 'field'>) =>
	JSON.stringify([kind, id, field]);
/** The game's own value of everything that's changed now. */
const own = new Map<string, { edit: GameEdit; value: EditValue }>();

export function ownValue(kind: EditKind, id: string, field: string): EditValue {
	const kept = own.get(keyOf({ kind, id, field }));
	if (kept) return kept.value;
	const record = recordOf(kind, id);
	return (record && (valueAt(record, field) as EditValue)) ?? '';
}

export function currentValue(kind: EditKind, id: string, field: string): EditValue {
	const record = recordOf(kind, id);
	return (record && (valueAt(record, field) as EditValue)) ?? '';
}

/** Everything about a record that can be changed. */
export function editFields(kind: EditKind, id: string): EditField[] {
	if (kind === 'story') return [{ path: 'story', label: 'Story', type: 'story' }];
	const record = recordOf(kind, id);
	if (!record) return [];
	if (kind === 'parts') return [{ path: 'moves', label: 'Moved parts', type: 'story' }];
	const { texts, hidden = [], numbers = {}, parts = [] } = EDITABLE[kind];
	const controls =
		kind === 'weapon' ? weaponControls(record as Weapon).numbers : Object.entries(numbers);
	return [
		...texts
			.filter((path) => typeof valueAt(record, path) === 'string')
			.map((path): EditField => {
				const long = LONG_TEXTS[path];
				return { path, label: long ?? TEXTS[path], type: long ? 'long' : 'text' };
			}),
		...hidden.map((path): EditField => ({
			path,
			label: TEXTS[path],
			type: 'text',
			hidden: true
		})),
		...controls
			.filter(([path]) => typeof valueAt(record, path) === 'number')
			.map(([path, control]): EditField => ({
				path,
				label: control.label,
				type: 'number',
				control
			})),
		...parts
			.flatMap((part) => looseFields(record, part, ''))
			.map((field) => ({
				...field,
				control: looseControl(field.label, Number(ownValue(kind, id, field.path)))
			}))
	];
}

export type EditRights = Pick<OvRights, 'text' | 'tune'>;

/** Whether someone may change a value: texts and numbers are separate rights, and a ship's moved parts go with the numbers. */
export const mayEdit = (kind: EditKind, value: EditValue, { text, tune }: EditRights): boolean =>
	kind === 'parts' || typeof value === 'number' ? tune : text;

/** Whether there's anything about these records that someone may change. */
export const hasEdits = (records: { kind: EditKind; id: string }[], rights: EditRights): boolean =>
	records.some(({ kind, id }) =>
		editFields(kind, id).some(
			({ path, hidden }) => !hidden && mayEdit(kind, ownValue(kind, id, path), rights)
		)
	);

/** Whether a field may have this value. */
export function mayBe(field: EditField, value: unknown): value is EditValue {
	if (field.type === 'number') return isAllowed(field.control!, value);
	if (typeof value !== 'string' || value.length > LENGTHS[field.type]) return false;
	return field.type === 'story' || !!value.trim();
}

/** Puts the game's data back as it is in the code, and then makes these changes to it. */
export function setGameEdits(edits: GameEdit[]): void {
	for (const { edit, value } of own.values()) {
		const record = recordOf(edit.kind, edit.id);
		if (record) putAt(record, edit.field, value);
	}
	own.clear();
	for (const edit of edits) {
		const { kind, id, field, value, was } = edit;
		if (!isEditKind(kind)) continue;
		if (kind === 'story' && id.includes(':')) STORIES[id] ??= { story: '' };
		const record = recordOf(kind, id);
		const known = record && editFields(kind, id).find(({ path }) => path === field);
		if (!known || !mayBe(known, value)) continue;
		const now = (valueAt(record, field) ?? '') as EditValue;
		// The code has changed since, so the code is the newer one.
		if (now !== was) continue;
		own.set(keyOf(edit), { edit, value: now });
		putAt(record, field, value);
	}
	forgetShipPrices();
}

/** The changes that count at the moment. */
export const activeEdits = (): GameEdit[] => [...own.values()].map(({ edit }) => edit);

export const isEdited = (kind: EditKind, id: string, field: string): boolean =>
	own.has(keyOf({ kind, id, field }));

const isStory = ({ kind }: GameEdit) => kind === 'story';

/** Takes the changes the server tells every game about, which leave out the stories. */
export const setSharedEdits = (edits: GameEdit[]): void =>
	setGameEdits([...edits, ...activeEdits().filter(isStory)]);

/** Takes the stories for the Codex, by `section:entry`. */
export const setStories = (stories: Record<string, string>): void =>
	setGameEdits([
		...activeEdits().filter((edit) => !isStory(edit)),
		...Object.entries(stories).map(([id, value]): GameEdit => ({
			kind: 'story',
			id,
			field: 'story',
			value,
			was: ''
		}))
	]);

/** Makes one more change, or undoes it if there's no value. */
export function setGameEdit(edit: Omit<GameEdit, 'value'> & { value: EditValue | null }): void {
	const others = activeEdits().filter((other) => keyOf(other) !== keyOf(edit));
	setGameEdits(edit.value === null ? others : [...others, edit as GameEdit]);
}

const SECTION_KINDS: Record<string, EditKind> = {
	ships: 'ship',
	classes: 'career',
	sizes: 'size',
	makers: 'maker',
	weapons: 'outfit',
	outfitting: 'outfit',
	ammunition: 'ammo',
	regions: 'region',
	factions: 'faction',
	pilots: 'pilot',
	crew: 'crew',
	languages: 'language',
	behaviors: 'behavior',
	goods: 'good',
	cargo: 'cargo',
	helmets: 'helmet',
	achievements: 'deed'
};

/** The records a page of the Codex shows, in the order they're edited in. */
export function recordsOn(
	section: string,
	{ id, weapon }: { id: string; weapon?: string }
): { kind: EditKind; id: string }[] {
	const kind = SECTION_KINDS[section];
	return [
		...(kind && recordOf(kind, id) ? [{ kind, id }] : []),
		...(weapon ? [{ kind: 'weapon' as const, id: weapon }] : []),
		{ kind: 'story', id: `${section}:${id}` }
	];
}
