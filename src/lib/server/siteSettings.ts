import { sql } from '$lib/server/db';
import {
	DEFAULT_DISABLED_HEADER_EFFECTS,
	HEADER_EFFECTS,
	type HeaderEffectName
} from '$lib/data/pageHeader/effects';

const KEY = 'header_effects_disabled';

// Read on every page load, so kept in memory and only refreshed when it is changed.
const store = globalThis as typeof globalThis & { orbDisabledHeaderEffects?: HeaderEffectName[] };

function clean(list: unknown): HeaderEffectName[] {
	if (!Array.isArray(list)) return [...DEFAULT_DISABLED_HEADER_EFFECTS];
	return HEADER_EFFECTS.filter((effect) => list.includes(effect));
}

/** Header effects left out of the random rotation. Falls back to the defaults if the database is down. */
export async function getDisabledHeaderEffects(): Promise<HeaderEffectName[]> {
	if (store.orbDisabledHeaderEffects) return store.orbDisabledHeaderEffects;
	try {
		const [row] = await sql<{ value: unknown }[]>`SELECT value FROM site_settings WHERE key = ${KEY}`;
		store.orbDisabledHeaderEffects = row ? clean(row.value) : [...DEFAULT_DISABLED_HEADER_EFFECTS];
		return store.orbDisabledHeaderEffects;
	} catch (err) {
		console.error('[siteSettings] header effects lookup failed:', err);
		return [...DEFAULT_DISABLED_HEADER_EFFECTS];
	}
}

export async function setDisabledHeaderEffects(list: unknown): Promise<HeaderEffectName[]> {
	const disabled = clean(list);
	await sql`
		INSERT INTO site_settings (key, value, updated_at)
		VALUES (${KEY}, ${sql.json(disabled as string[])}, now())
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()
	`;
	store.orbDisabledHeaderEffects = disabled;
	return disabled;
}
