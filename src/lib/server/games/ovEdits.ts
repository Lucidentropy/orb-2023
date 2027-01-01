import { codexSections } from '$lib/data/orbitalVelocity/codex';
import {
	editFields,
	isEditKind,
	mayBe,
	mayEdit,
	ownValue,
	recordsOn,
	setGameEdits
} from '$lib/data/orbitalVelocity/gameEdits';
import { SHIPS } from '$lib/data/orbitalVelocity/ships';
import { SYSTEMS } from '$lib/data/orbitalVelocity/systems';
import { sql } from '$lib/server/db';
import { runMigrations } from '$lib/server/migrate';
import type {
	EditKind,
	EditValue,
	GameEdit,
	OvRights,
	PastEdit,
	ShipClassId
} from '$lib/types/orbitalVelocity';

/** Changes made on another server, such as the dev machine, are picked up this long after, in ms. */
const FRESH_MS = 5000;
const HISTORY = 40;

interface Row {
	id: string;
	kind: EditKind;
	record: string;
	field: string;
	value: EditValue | null;
	was: EditValue;
}

const latest = new Map<string, GameEdit>();
const listeners = new Set<() => void>();
let lastId = '0';
let readAt = 0;
let reading: Promise<void> | null = null;

function keep({ id, kind, record, field, value, was }: Row): void {
	const key = JSON.stringify([kind, record, field]);
	if (value === null) latest.delete(key);
	else latest.set(key, { kind, id: record, field, value, was });
	if (BigInt(id) > BigInt(lastId)) lastId = id;
}

async function read(): Promise<void> {
	readAt = Date.now();
	await runMigrations();
	const rows = await sql<Row[]>`
		SELECT DISTINCT ON (kind, record, field) id::text, kind, record, field, value, was
		FROM ov_edits WHERE id > ${lastId}
		ORDER BY kind, record, field, id DESC
	`;
	if (!rows.length) return;
	rows.forEach(keep);
	apply();
}

function apply(): void {
	setGameEdits([...latest.values()]);
	for (const tell of listeners) tell();
}

/** Calls back whenever the game's data changes. */
export function onEdits(tell: () => void): void {
	listeners.add(tell);
}

/** Reads what's changed since the last time. The game goes on with what it has if that fails. */
export async function freshEdits(): Promise<void> {
	if (Date.now() - readAt < FRESH_MS && !reading) return;
	reading ??= read().finally(() => (reading = null));
	await reading.catch((err) => console.error('[orbital-velocity] reading the edits failed:', err));
}

/** What players' games are told. Stories are left out, as only the Codex needs them. */
export const gameEdits = (): GameEdit[] =>
	[...latest.values()].filter(({ kind }) => kind !== 'story');

/** The pages of the Codex a player could come to see, as `section:entry`, with the records on them. */
function openPages(): Map<string, string[]> {
	const explored = SYSTEMS.map(({ id }) => id);
	return new Map(
		codexSections({ admin: false, dates: null, explored }).flatMap(({ id: section, entries }) =>
			entries.map((entry): [string, string[]] => [
				`${section}:${entry.id}`,
				recordsOn(section, entry).map(({ kind, id }) => `${kind} ${id}`)
			])
		)
	);
}

/** Whether a record is on a page that players can see. */
export function isOpen(kind: EditKind, id: string): boolean {
	const record = `${kind === 'parts' ? 'ship' : kind} ${id}`;
	return [...openPages().values()].some((records) => records.includes(record));
}

/** The ships that players can see. */
export function openShips(): ShipClassId[] {
	const open = new Set([...openPages().values()].flat());
	return Object.values(SHIPS).flatMap(({ id }) => (open.has(`ship ${id}`) ? [id] : []));
}

/** The stories for pages of the Codex. Those of secret pages are for admins only. */
export function stories(admin: boolean): Record<string, string> {
	const pages = openPages();
	return Object.fromEntries(
		[...latest.values()]
			.filter(({ kind, id }) => kind === 'story' && (admin || pages.has(id)))
			.map(({ id, value }) => [id, String(value)])
	);
}

/** Writes a change down and makes it, or puts back the game's own value for null. Returns null if it isn't allowed. */
export async function saveEdit(
	given: { kind: unknown; id: unknown; field: unknown; value: unknown },
	by: string | null,
	rights: Pick<OvRights, 'text' | 'tune' | 'admin'>
): Promise<(Omit<GameEdit, 'value'> & { value: EditValue | null }) | null> {
	const { kind, id, value } = given;
	const { admin } = rights;
	if (!isEditKind(kind) || typeof id !== 'string') return null;
	await runMigrations();
	const field = editFields(kind, id).find(({ path }) => path === given.field);
	if (!field || (value !== null && !mayBe(field, value))) return null;
	if (!admin && (field.hidden || !isOpen(kind, id))) return null;
	if (admin && kind === 'story' && !isPage(id)) return null;
	const was = ownValue(kind, id, field.path);
	if (!mayEdit(kind, was, rights)) return null;
	const kept = value === was || value === '' ? null : value;
	await sql`
		INSERT INTO ov_edits (kind, record, field, value, was, changed_by)
		VALUES (${kind}, ${id}, ${field.path},
			${kept === null ? null : sql.json(kept)}, ${sql.json(was)},
			(SELECT id FROM users WHERE id = ${by}))
	`;
	const edit = { kind, id, field: field.path, value: kept ?? was, was };
	const key = JSON.stringify([kind, id, field.path]);
	if (kept === null) latest.delete(key);
	else latest.set(key, edit);
	apply();
	return kept === null ? { ...edit, value: null } : edit;
}

/** Whether players could come to see a page of the Codex, given as `section:entry`. */
export const isOpenPage = (id: string): boolean => openPages().has(id);

/** Whether there's such a page of the Codex, secret or not. */
export function isPage(id: string): boolean {
	const explored = SYSTEMS.map((system) => system.id);
	return codexSections({ admin: true, dates: null, explored }).some(({ id: section, entries }) =>
		entries.some((entry) => `${section}:${entry.id}` === id)
	);
}

/** The latest changes to a record, newest first, each with what the field was before it. */
export async function editHistory(kind: EditKind, id: string): Promise<PastEdit[]> {
	await runMigrations();
	return sql<PastEdit[]>`
		SELECT past.id::text, past.field, past.value, past.was, past.before,
			users.display_name AS "by", past.changed_at AS "at"
		FROM (
			SELECT *, lag(value) OVER (PARTITION BY field ORDER BY id) AS before
			FROM ov_edits WHERE kind = ${kind} AND record = ${id}
		) past
		LEFT JOIN users ON users.id = past.changed_by
		ORDER BY past.id DESC LIMIT ${HISTORY}
	`;
}
