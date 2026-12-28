import { OWN_PROJECTS, setProjects } from '$lib/data/orbitalVelocity/projects';
import { setRoamers } from '$lib/data/orbitalVelocity/roamers';
import { setEvents } from '$lib/data/orbitalVelocity/systemEvents';
import { sql } from '$lib/server/db';
import { gameEdits, onEdits } from '$lib/server/games/ovEdits';
import { runMigrations } from '$lib/server/migrate';
import type {
	RoamerMove,
	SharedProject,
	SystemEvent,
	WorldChanges
} from '$lib/types/orbitalVelocity';

/** A project as it's kept, with whether an admin ended it. */
export type KeptProject = SharedProject & { ended?: boolean };

interface Kept {
	project: KeptProject;
	event: SystemEvent;
	roamer: RoamerMove;
}

/** How long it waits before reading the changes again after that failed, in ms. */
const RETRY_MS = 30_000;
/** How long an event that's over is kept, so that the clock's own version of it doesn't come back. */
const EVENT_KEPT_MS = 24 * 3600_000;

const kept: { [Kind in keyof Kept]: Map<string, Kept[Kind]> } = {
	project: new Map(),
	event: new Map(),
	roamer: new Map()
};
const listeners = new Set<(news?: string) => void>();
let loading: Promise<void> | null = null;
let triedAt = 0;
let loaded = false;

export const worldLoaded = () => loaded;

/** Every project, with the ones that were ended. */
export const keptProjects = (): Record<string, KeptProject> => ({
	...OWN_PROJECTS,
	...Object.fromEntries(kept.project)
});

/** What players' games are told. */
export function worldChanges(now = Date.now()): WorldChanges {
	const projects = Object.entries(keptProjects()).filter(([, { ended }]) => !ended);
	return {
		projects: Object.fromEntries(projects),
		events: [...kept.event.values()].filter(({ end }) => end > now - EVENT_KEPT_MS),
		roamers: Object.fromEntries(kept.roamer),
		edits: gameEdits()
	};
}

function apply(news?: string): void {
	const { projects, events, roamers } = worldChanges();
	setProjects(projects);
	setEvents(events);
	setRoamers(roamers);
	for (const tell of listeners) tell(news);
}

onEdits(() => apply());

/** Calls back whenever an admin changes something, with any news of it for players. */
export function onWorldChange(tell: (news?: string) => void): () => void {
	listeners.add(tell);
	return () => listeners.delete(tell);
}

async function read(): Promise<void> {
	triedAt = Date.now();
	await runMigrations();
	const rows = await sql<{ kind: keyof Kept; id: string; value: never }[]>`
		SELECT kind, id, value FROM ov_world
	`;
	for (const { kind, id, value } of rows) kept[kind]?.set(id, value);
	loaded = true;
	apply();
}

/** Reads what was changed, once. Throws if it can't be, and a later call tries again. */
export function loadWorld(): Promise<void> {
	if (loaded) return Promise.resolve();
	loading ??= read().finally(() => (loading = null));
	return loading;
}

/** Tries that again if it failed a while ago. */
export function retryWorld(now = Date.now()): void {
	if (loaded || loading || now - triedAt < RETRY_MS) return;
	loadWorld().catch((err) => console.error('[orbital-velocity] reading the world failed:', err));
}

/** Writes a change down, and then makes it. */
export async function keepChange<Kind extends keyof Kept>(
	kind: Kind,
	id: string,
	value: Kept[Kind],
	by: string | null,
	news?: string
): Promise<void> {
	await loadWorld();
	await sql`
		INSERT INTO ov_world (kind, id, value, changed_by)
		VALUES (${kind}, ${id}, ${sql.json(value as never)}, (SELECT id FROM users WHERE id = ${by}))
		ON CONFLICT (kind, id) DO UPDATE
		SET value = excluded.value, changed_by = excluded.changed_by, changed_at = now()
	`;
	kept[kind].set(id, value);
	apply(news);
}

/** Undoes a change for good. */
export async function dropChange(kind: keyof Kept, id: string): Promise<void> {
	await loadWorld();
	await sql`DELETE FROM ov_world WHERE kind = ${kind} AND id = ${id}`;
	kept[kind].delete(id);
	apply();
}

export const keptEvent = (id: string): SystemEvent | undefined => kept.event.get(id);
