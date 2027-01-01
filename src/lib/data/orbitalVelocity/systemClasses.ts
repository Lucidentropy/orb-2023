import type {
	Outfit,
	SizeClassId,
	StarSystem,
	SystemClasses
} from '$lib/types/orbitalVelocity';
import { SIZE_CLASSES } from './sizeClasses';

/** What a system's classes can be set for, and what it's called in Edit system. */
export const CLASS_LISTS: Record<keyof SystemClasses, string> = {
	ships: 'Ships for sale',
	outfits: 'Outfits for sale',
	missions: 'Missions'
};

const LISTS = Object.keys(CLASS_LISTS) as (keyof SystemClasses)[];

/** The most an outfit of each class weighs, in tons. */
const OUTFIT_MASS: [SizeClassId, number][] = [
	['small', 4],
	['light', 7],
	['medium', 14],
	['heavy', 30],
	['capital', Infinity]
];

const ALL = SIZE_CLASSES.map(({ id }) => id);

/** The classes there are of each. No outfit is made for supercapitals alone. */
export const CLASSES_OF: SystemClasses = {
	ships: ALL,
	outfits: OUTFIT_MASS.map(([id]) => id),
	missions: ALL
};

/** Reads a system's classes from a request or a file, or null if any are missing or unknown. */
export function readClasses(value: unknown): SystemClasses | null {
	if (!value || typeof value !== 'object') return null;
	const lists = value as Record<string, unknown>;
	const known = (id: unknown) => ALL.some((other) => other === id);
	if (!LISTS.every((list) => Array.isArray(lists[list]) && (lists[list] as unknown[]).every(known)))
		return null;
	const read = (list: keyof SystemClasses) =>
		CLASSES_OF[list].filter((id) => (lists[list] as unknown[]).includes(id));
	return { ships: read('ships'), outfits: read('outfits'), missions: read('missions') };
}

/** A system's classes with what's saved in its data file, or every class of everything. */
export const savedClasses = (saved: object): SystemClasses =>
	readClasses((saved as { classes?: unknown }).classes) ?? CLASSES_OF;

/** Whether a system deals in something of a class. What has no class is everywhere. */
export const hasClass = (
	system: StarSystem | null,
	list: keyof SystemClasses,
	id: SizeClassId | null
): boolean => !id || !system || system.classes[list].includes(id);

/** The classes a system deals in for a sentence, such as "A, B and C", or null when it's all of them. */
export function classesNamed(system: StarSystem | null, list: keyof SystemClasses): string | null {
	const missing = CLASSES_OF[list].some((id) => !hasClass(system, list, id));
	if (!missing) return null;
	const letters = SIZE_CLASSES.filter(
		({ id }) => CLASSES_OF[list].includes(id) && hasClass(system, list, id)
	).map(({ letter }) => letter);
	return new Intl.ListFormat('en-GB').format(letters);
}

/**
 * The class of ship an outfit is made for: its own, or one worked out from its weight. Null for
 * what's the same on any ship: electronics other than cloaks, escape pods, and equipment for
 * picking up cargo and finding ore. It decides where an outfit is sold, not which ships it goes on.
 */
export function outfitClass({ sizeClass, group, mass, effects }: Outfit): SizeClassId | null {
	if (sizeClass) return sizeClass;
	if (group === 'electronics' && !effects.cloak) return null;
	if (effects.scoop || effects.gasScoop || effects.pingOre || effects.escapePod) return null;
	return OUTFIT_MASS.find(([, most]) => mass <= most)![0];
}
