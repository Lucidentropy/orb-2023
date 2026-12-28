import { hashText } from '$lib/orbitalVelocity/random';
import type { ShipClass, StarSystem, SystemObject } from '$lib/types/orbitalVelocity';
import { ownRadius } from './planets';
import { projectAt } from './projects';
import { SHIPS } from './ships';
import { SYSTEMS } from './systems';

export type DatedKind = 'ships' | 'systems' | 'places';

export interface Dates {
	name: string;
	added: string;
	modified: string;
	/** Stands for everything about it that players could notice, so a change to it shows. */
	print: string;
}

export interface Removed {
	kind: DatedKind;
	id: string;
	name: string;
	added: string;
	removed: string;
}

/** When everything was added and last changed, and what's gone. `scripts/dates.mjs` keeps `dates.json` up to date. */
export type DateBook = Record<DatedKind, Record<string, Dates>> & { removed: Removed[] };

export interface DateChanges {
	added: string[];
	modified: string[];
	removed: string[];
}

export const DATED_KINDS: { id: DatedKind; label: string }[] = [
	{ id: 'ships', label: 'Ships' },
	{ id: 'systems', label: 'Systems' },
	{ id: 'places', label: 'Places' }
];

const NOTES = ['reference', 'purpose'];

/** Notes for admins, and what's off, empty or zero, are left out, so a new setting that isn't used changes nothing. */
function kept(key: string, value: unknown): unknown {
	if (NOTES.includes(key)) return undefined;
	if (typeof value === 'number') return Number(value.toPrecision(6)) || undefined;
	return value || undefined;
}
const printOf = (thing: object) => hashText(JSON.stringify(thing, kept)).toString(36);

function shipPrint({ model, ...ship }: ShipClass): string {
	const { colors, finish, build } = model;
	return printOf({ ...ship, colors, finish, shape: build(ship.look.details) });
}

const systemPrint = ({ objects, ...system }: StarSystem) =>
	printOf({ ...system, objects: objects.map(({ id }) => id) });

/** Orbits move places around, players rebuild stations and `PLANET_SIZE` and `STAR_SIZE` grow them all, so none of that counts. */
function placePrint(object: SystemObject): string {
	const { orbit, x, y, ...place } = object;
	const radius = ownRadius(object);
	const rebuilt = projectAt(place) && {
		description: '',
		outfitter: false,
		powered: false,
		litWindows: 0,
		damage: 0,
		wear: 0
	};
	return printOf({ ...place, radius, ...rebuilt, orbit, ...(!orbit && { x, y }) });
}

type Dated = Record<DatedKind, Map<string, { name: string; print: string }>>;

function everything(): Dated {
	return {
		ships: new Map(
			Object.values(SHIPS).map((ship) => [ship.id, { name: ship.name, print: shipPrint(ship) }])
		),
		systems: new Map(
			SYSTEMS.map((system) => [system.id, { name: system.name, print: systemPrint(system) }])
		),
		places: new Map(
			SYSTEMS.flatMap(({ objects }) =>
				objects.map((place) => [place.id, { name: place.name, print: placePrint(place) }] as const)
			)
		)
	};
}

/**
 * The book with whatever was added, changed or removed since it was last brought up to date marked
 * as of `now`. With `sameThings`, changes only count as a new way of writing down the same thing.
 */
export function broughtUpToDate(
	book: DateBook,
	now: string,
	sameThings = false
): { book: DateBook; changes: DateChanges } {
	const things = everything();
	const changes: DateChanges = { added: [], modified: [], removed: [] };
	const removed = [...book.removed];
	const datesFor = (kind: DatedKind): Record<string, Dates> => {
		for (const [id, { name, added }] of Object.entries(book[kind]))
			if (!things[kind].has(id)) {
				changes.removed.push(`${kind}: ${name}`);
				removed.push({ kind, id, name, added, removed: now });
			}
		return Object.fromEntries(
			[...things[kind]].map(([id, { name, print }]) => {
				const known = book[kind][id];
				if (!known) changes.added.push(`${kind}: ${name}`);
				const changed = !!known && known.print !== print && !sameThings;
				if (changed) changes.modified.push(`${kind}: ${name}`);
				const { added = now, modified = now } = known ?? {};
				return [id, { name, added, modified: changed ? now : modified, print }];
			})
		);
	};
	const [ships, systems, places] = [datesFor('ships'), datesFor('systems'), datesFor('places')];
	return { book: { ships, systems, places, removed }, changes };
}

const CLOCK = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });
export const dateText = (time: string): string => CLOCK.format(new Date(time));
