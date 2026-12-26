import { savedGravity } from '$lib/orbitalVelocity/gravity';
import type { StarSystem } from '$lib/types/orbitalVelocity';
import type { AsteroidAmount } from '../asteroids';
import { generateSystem, type SystemRecipe } from './generate';
import saved from './systemMap.json';

/** A system added on the map in the Codex, made up from its recipe like the other random ones. */
export type AddedSystem = Pick<
	SystemRecipe,
	'id' | 'name' | 'map' | 'links' | 'seed' | 'planets' | 'stations' | 'asteroids'
>;

/** What the map in the Codex changes: where systems are and what they link to, and systems added or taken away. */
export interface SystemLayout {
	edits: Record<string, Partial<Pick<StarSystem, 'name' | 'map' | 'links'>>>;
	added: AddedSystem[];
	removed: string[];
}

export const SYSTEM_LAYOUT = saved as SystemLayout;

export const ASTEROID_AMOUNTS: AsteroidAmount[] = ['none', 'few', 'some', 'many', 'dense'];

/** Every system file's edits, so added systems keep theirs like the others do. */
const FILES = import.meta.glob<object>('./*.json', { eager: true, import: 'default' });

/** Lays the map's changes over the systems that are defined in code. */
export function laidOut(systems: StarSystem[]): StarSystem[] {
	const { edits, added, removed } = SYSTEM_LAYOUT;
	const all = [
		...systems,
		...added.map((recipe) => generateSystem(recipe, FILES[`./${recipe.id}.json`] ?? {}))
	].filter(({ id }) => !removed.includes(id));
	const ids = new Set(all.map(({ id }) => id));
	for (const system of all) {
		Object.assign(system, edits[system.id]);
		system.gravity = savedGravity(FILES[`./${system.id}.json`] ?? {});
		system.links = system.links.filter((link) => ids.has(link));
	}
	return all;
}
