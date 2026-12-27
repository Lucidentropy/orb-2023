import type { ShipMakerId } from '$lib/types/orbitalVelocity';
import saved from './codexEdits.json';
import { isRarity } from './rarities';

/** Every maker's ID, kept here rather than read from `SHIP_MAKERS`, which applies these edits itself. */
const MAKER_IDS: Record<ShipMakerId, true> = {
	hallam: true,
	vey: true,
	corran: true,
	tessaly: true,
	nightjar: true,
	sund: true,
	marlow: true,
	meridian: true,
	harrow: true
};
export const MAKERS = Object.keys(MAKER_IDS) as ShipMakerId[];

/** The kinds of Codex entries that can be changed, and what can be changed about each. */
export const EDITABLE = {
	ship: {
		name: 'text',
		description: 'long',
		tier: 'number',
		maker: 'maker',
		purpose: 'text',
		reference: 'text'
	},
	outfit: { name: 'text', description: 'long', mass: 'number', price: 'number' },
	maker: { name: 'text', description: 'long', background: 'long' },
	faction: { name: 'text', description: 'long', background: 'long' },
	pilot: { name: 'text', greeting: 'long', rarity: 'rarity' }
} as const satisfies Record<
	string,
	Record<string, 'text' | 'long' | 'number' | 'maker' | 'rarity'>
>;

export type EditableKind = keyof typeof EDITABLE;
export type CodexEdit = Record<string, string | number>;
export type CodexEdits = Partial<Record<EditableKind, Record<string, CodexEdit>>>;

export const CODEX_EDITS: CodexEdits = saved;

export const isEditableKind = (kind: unknown): kind is EditableKind =>
	typeof kind === 'string' && Object.hasOwn(EDITABLE, kind);

/** Puts the saved Codex edits over the entries of one kind, where they're defined in code. */
export function applyCodexEdits<T extends object>(
	kind: EditableKind,
	records: Record<string, T> | (T & { id: string })[]
): void {
	const edits = CODEX_EDITS[kind] ?? {};
	for (const [id, edit] of Object.entries(edits)) {
		const record = Array.isArray(records)
			? records.find((entry) => entry.id === id)
			: Object.hasOwn(records, id)
				? records[id]
				: undefined;
		if (record) Object.assign(record, edit);
	}
}

/** Reads one entry's edits from a request: only its kind's fields, each of the right type. Null if anything's wrong. */
export function readCodexEdit(kind: EditableKind, value: unknown): CodexEdit | null {
	if (!value || typeof value !== 'object') return null;
	const fields: Record<string, string> = EDITABLE[kind];
	const edit: CodexEdit = {};
	for (const [field, given] of Object.entries(value)) {
		const type = fields[field];
		if (!type) return null;
		if (type === 'maker') {
			if (!MAKERS.includes(given as ShipMakerId)) return null;
		} else if (type === 'rarity') {
			if (!isRarity(given)) return null;
		} else if (type === 'number') {
			if (typeof given !== 'number' || !Number.isFinite(given) || given < 0) return null;
		} else if (typeof given !== 'string' || !given.trim() || given.length > 600) return null;
		edit[field] = typeof given === 'string' ? given.trim() : given;
	}
	return edit;
}
