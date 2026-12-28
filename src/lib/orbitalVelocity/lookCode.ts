import { ASTEROID_COUNTS, ASTEROID_LAYER_AMOUNTS } from '$lib/data/orbitalVelocity/asteroids';
import { ASTEROID_SETUPS, rocksFrom } from '$lib/data/orbitalVelocity/asteroidSetups';
import { LIGHT_NUMBERS } from '$lib/data/orbitalVelocity/lighting';
import {
	LOOK_CONTROLS,
	SEED,
	STARTING_CITIES,
	STARTING_MOONLETS,
	STARTING_SHELL,
	startingLook,
	SURFACE_TYPES,
	surfaceControls,
	type LookControls,
	type SurfaceType
} from '$lib/data/orbitalVelocity/lookTuning';
import { AXIS_CONTROL, OBJECT_FIELDS } from '$lib/data/orbitalVelocity/objectTuning';
import { PHENOMENA, startingPhenomenon } from '$lib/data/orbitalVelocity/phenomena';
import { NO_FEATURES } from '$lib/data/orbitalVelocity/planets';
import { RING_STYLES } from '$lib/data/orbitalVelocity/ringLooks';
import {
	NEBULA_COLORS,
	NEBULA_NUMBERS,
	SKY_NUMBERS,
	STARTING_NEBULA
} from '$lib/data/orbitalVelocity/skyTuning';
import { toStored, type NumberControl } from '$lib/data/orbitalVelocity/tuning';
import type {
	AsteroidField,
	AsteroidSetupId,
	LinearColor,
	PhenomenonId,
	PhenomenonLook,
	Planet,
	PlanetLook,
	SystemLight,
	SystemSky
} from '$lib/types/orbitalVelocity';
import table1 from '$lib/data/orbitalVelocity/seedTable1.json';
import table2 from '$lib/data/orbitalVelocity/seedTable2.json';
import table3 from '$lib/data/orbitalVelocity/seedTable3.json';
import { fromHex, toHex } from './colors';
import { hashText } from './random';

export interface TunedPlanet {
	look: PlanetLook;
	spin: number;
	axis: Planet['axis'];
}

export interface Scenery {
	sky: SystemSky;
	light: SystemLight;
	rocks: AsteroidField | null;
}

type Tree = Record<string, unknown>;
type Field =
	| { kind: 'part'; path: string[]; start: object }
	| {
			kind: 'number';
			path: string[];
			least: number;
			most: number;
			control: Pick<NumberControl, 'min' | 'max' | 'step' | 'degrees'>;
	  }
	| { kind: 'color'; path: string[] };

const DIGITS = 4;
const MOST_PLACES = 7;
const LEAST_GAP = 0.01;

const SPIN = OBJECT_FIELDS.flatMap(([key, field]) =>
	key === 'spin' && field.kind === 'number' ? [field] : []
)[0];

function numberField(path: string[], control: NumberControl): Field {
	const ends = [toStored(control, control.min), toStored(control, control.max)];
	return { kind: 'number', path, least: Math.min(...ends), most: Math.max(...ends), control };
}

function fieldsOf(path: string[], { numbers, colors }: LookControls, colorPath = path): Field[] {
	return [
		...Object.entries(numbers).map(([key, control]) => numberField([...path, key], control)),
		...Object.keys(colors).map((key): Field => ({ kind: 'color', path: [...colorPath, key] }))
	];
}

function planetFields({ look }: TunedPlanet): Field[] {
	const { type } = look.surface;
	const air = startingLook('terran').atmosphere!;
	const part = (path: string[], start: object, controls: LookControls, grouped: boolean) => [
		{ kind: 'part', path, start } as Field,
		...fieldsOf(path, controls, grouped ? [...path, 'colors'] : path)
	];
	const { atmosphere, clouds, shell, rings, cities, moonlets, features } = LOOK_CONTROLS;
	return [
		...fieldsOf(['look', 'surface'], surfaceControls(type), ['look', 'surface', 'colors']),
		...part(['look', 'atmosphere'], air, atmosphere, false),
		...part(['look', 'atmosphere', 'clouds'], air.clouds!, clouds, false),
		...part(['look', 'atmosphere', 'shell'], STARTING_SHELL, shell, false),
		...part(['look', 'rings'], RING_STYLES.banded.look, rings, true),
		...part(['look', 'cities'], STARTING_CITIES, cities, false),
		...part(['look', 'moonlets'], STARTING_MOONLETS, moonlets, true),
		...part(['look', 'features'], NO_FEATURES, features, true),
		numberField(['spin'], SPIN),
		...['0', '1', '2'].map((index) => numberField(['axis', index], { label: '', ...AXIS_CONTROL }))
	];
}

function phenomenonFields({ phenomenon }: PhenomenonLook): Field[] {
	const { controls, colors } = PHENOMENA[phenomenon];
	const numbers = Object.fromEntries(Object.entries(controls).filter(([key]) => key !== 'seed'));
	return fieldsOf(['settings'], { numbers, colors: colors as Record<string, string> }, ['colors']);
}

const idOf = ({ path }: Field) => hashText(path.join('.')) & 0xffff;

export const holderOf = (tree: object, path: string[]) =>
	path
		.slice(0, -1)
		.reduce<Tree | null>((at, key) => (at?.[key] ?? null) as Tree | null, tree as Tree);

function packNumber(value: number): number[] {
	const rounded = Number(value.toPrecision(DIGITS));
	let places = 0;
	while (places < MOST_PLACES && Number(rounded.toFixed(places)) !== rounded) places++;
	const whole = Math.round(rounded * 10 ** places);
	let left = (whole < 0 ? -whole * 2 - 1 : whole * 2) * 8 + places;
	const bytes: number[] = [];
	for (; left > 127; left = Math.floor(left / 128)) bytes.push((left % 128) + 128);
	return [...bytes, left];
}

function packColor(color: LinearColor): number[] {
	const hex = toHex(fromHex(toHex(color)));
	return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
}

function pack({ kind }: Field, value: unknown): number[] {
	if (kind === 'part') return [value ? 1 : 0];
	return kind === 'number' ? packNumber(value as number) : packColor(value as LinearColor);
}

function unpack(field: Field, take: () => number): unknown {
	if (field.kind === 'part') return take() ? structuredClone(field.start) : null;
	if (field.kind === 'color')
		return fromHex(
			'#' + [take(), take(), take()].map((n) => n.toString(16).padStart(2, '0')).join('')
		);
	let packed = 0;
	for (let size = 1; ; size *= 128) {
		const byte = take();
		packed += (byte % 128) * size;
		if (byte < 128) break;
	}
	const whole = Math.floor(packed / 8);
	const value = (whole % 2 ? -(whole + 1) / 2 : whole / 2) / 10 ** (packed % 8);
	return Math.min(field.most, Math.max(field.least, value));
}

const checkOf = (bytes: number[]) => hashText(bytes.join()) & 0xff;

function changesIn(fields: Field[], start: object, now: object, all = false): string {
	const built = structuredClone(start);
	const bytes: number[] = [];
	for (const field of fields) {
		const key = field.path.at(-1)!;
		const [from, to] = [holderOf(built, field.path), holderOf(now, field.path)];
		if (!from || !to) continue;
		const packed = pack(field, to[key]);
		if (!all && pack(field, from[key]).join() === packed.join()) continue;
		const id = idOf(field);
		bytes.push(id >> 8, id & 0xff, ...packed);
		if (field.kind === 'part') from[key] = to[key] ? structuredClone(field.start) : null;
	}
	if (!bytes.length) return '';
	return btoa(String.fromCharCode(checkOf(bytes), ...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replaceAll('=', '');
}

function withChanges<T extends object>(fields: Field[], start: T, code: string): T | null {
	const next = structuredClone(start);
	if (!code) return next;
	try {
		const text = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
		const [check, ...bytes] = Array.from(text, (letter) => letter.charCodeAt(0));
		if (check !== checkOf(bytes)) return null;
		const known = new Map(fields.map((field) => [idOf(field), field]));
		let at = 0;
		const take = () => {
			if (at >= bytes.length) throw new RangeError('The code ends too early');
			return bytes[at++];
		};
		while (at < bytes.length) {
			const field = known.get(take() * 256 + take());
			if (!field) return null;
			const value = unpack(field, take);
			const holder = holderOf(next, field.path);
			if (!holder) return null;
			holder[field.path.at(-1)!] = value;
		}
		return next;
	} catch {
		return null;
	}
}

function apart(part: { inner: number; outer: number } | null) {
	if (part) part.outer = Math.max(part.outer, part.inner + LEAST_GAP);
}

export const planetChanges = (start: TunedPlanet, now: TunedPlanet, all = false): string =>
	changesIn(planetFields(start), start, now, all);

export function changedPlanet(start: TunedPlanet, code: string): TunedPlanet | null {
	const next = withChanges(planetFields(start), start, code);
	if (!next || next.axis.every((part) => part === 0)) return null;
	if (code) {
		apart(next.look.rings);
		apart(next.look.moonlets);
	}
	return next;
}

export const phenomenonChanges = (
	start: PhenomenonLook,
	now: PhenomenonLook,
	all = false
): string => changesIn(phenomenonFields(start), start, now, all);

export const changedPhenomenon = (start: PhenomenonLook, code: string): PhenomenonLook | null =>
	withChanges(phenomenonFields(start), start, code);

const SETUPS = Object.keys(ASTEROID_SETUPS) as AsteroidSetupId[];
const EVEN_LAYERS = { back: 1, level: 1, front: 1 };

function codedRocks({ seed, counts, layers, materials }: AsteroidField) {
	const same = JSON.stringify(materials);
	const kind = SETUPS.findIndex((id) => JSON.stringify(ASTEROID_SETUPS[id].materials) === same);
	return { seed, counts, layers: { ...EVEN_LAYERS, ...layers }, kind: Math.max(0, kind) };
}

const coded = ({ sky, light, rocks }: Scenery) => ({
	sky,
	light,
	rocks: rocks && codedRocks(rocks)
});

function sceneryFields(): Field[] {
	const rocks = codedRocks({ seed: 1, ...rocksFrom('mixed', 'many') });
	return [
		...fieldsOf(['sky'], { numbers: SKY_NUMBERS, colors: {} }),
		{ kind: 'part', path: ['sky', 'nebula'], start: STARTING_NEBULA },
		...fieldsOf(['sky', 'nebula'], { numbers: NEBULA_NUMBERS, colors: NEBULA_COLORS }),
		...fieldsOf(['light'], { numbers: LIGHT_NUMBERS, colors: { color: '' } }),
		{ kind: 'part', path: ['rocks'], start: rocks },
		numberField(['rocks', 'kind'], { label: '', min: 0, max: SETUPS.length - 1, step: 1 }),
		numberField(['rocks', 'seed'], SEED),
		...fieldsOf(['rocks', 'counts'], { numbers: ASTEROID_COUNTS, colors: {} }),
		...fieldsOf(['rocks', 'layers'], { numbers: ASTEROID_LAYER_AMOUNTS, colors: {} })
	];
}

export const sceneryChanges = (start: Scenery, now: Scenery, all = false): string =>
	changesIn(sceneryFields(), coded(start), coded(now), all);

function decoded(next: ReturnType<typeof coded>): Scenery {
	const { sky, light, rocks } = next;
	if (!rocks) return { sky, light, rocks };
	const { kind, ...field } = rocks;
	const { materials } = ASTEROID_SETUPS[SETUPS[Math.round(kind)]];
	return { sky, light, rocks: { ...field, materials: { ...materials } } };
}

export function changedScenery(start: Scenery, code: string): Scenery | null {
	const next = withChanges(sceneryFields(), coded(start), code);
	return next && decoded(next);
}

export type Slot = [path: string, kind: 'part' | 'color'] | [path: string, ...range: number[]];

interface SeedTable {
	surfaces: Record<string, Slot[]>;
	planet: Slot[];
	phenomena: Record<string, Slot[]>;
	scenery: Slot[];
}

/** Without anything a button randomized, planets from before `VERSION` still get their old seeds. */
const PLAIN_VERSION = 3;
/** Seeds from here on know which numbers the Randomize buttons used. */
const FIRST_ROLLED = 4;
export const VERSION = 4;
const TABLES: Record<number, SeedTable> = {
	1: table1 as unknown as SeedTable,
	2: table2 as unknown as SeedTable,
	3: table3 as unknown as SeedTable,
	4: table3 as unknown as SeedTable
};
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const FINER = 4;
const DEGREES = 180 / Math.PI;
const COLORS = 2 ** 24;

const slotOf = (field: Field): Slot => {
	const path = field.path.join('.');
	if (field.kind !== 'number') return [path, field.kind];
	const { min, max, step, degrees } = field.control;
	return [path, min, max, step, degrees ? 1 : 0];
};

export function currentSeedTable(): SeedTable {
	const slots = (type: SurfaceType) =>
		planetFields({ look: startingLook(type), spin: 0, axis: [0, 1, 0] }).map(slotOf);
	const ground = ([path]: Slot) => path.startsWith('look.surface.');
	return {
		surfaces: Object.fromEntries(
			SURFACE_TYPES.map(({ type }) => [type, slots(type).filter(ground)])
		),
		planet: slots('terran').filter((slot) => !ground(slot)),
		phenomena: Object.fromEntries(
			(Object.keys(PHENOMENA) as PhenomenonId[]).map((id) => [
				id,
				phenomenonFields(startingPhenomenon(id)).map(slotOf)
			])
		),
		scenery: sceneryFields().map(slotOf)
	};
}

function scaleOf([, min, max, step, degrees]: number[]) {
	const parts = Number.isInteger(step) && !degrees ? step : FINER;
	const unit = step / parts;
	const count = Math.round((max - min) / unit) + 1;
	return {
		count,
		toIndex: (value: number) => {
			const shown = degrees ? value * DEGREES : value;
			return Math.min(count - 1, Math.max(0, Math.round((shown - min) / unit)));
		},
		toValue: (index: number) => {
			const shown = Number((min + index * unit).toFixed(6));
			return degrees ? Number((shown / DEGREES).toFixed(5)) : shown;
		}
	};
}

const isRange = (slot: Slot) => typeof slot[1] === 'number';
const colorNumber = (color: LinearColor) => parseInt(toHex(fromHex(toHex(color))).slice(1), 16);
const colorOf = (number: number) => fromHex('#' + number.toString(16).padStart(6, '0'));

function squeeze(slots: Slot[], parts: Map<string, object>, start: object, now: object): string {
	const built = structuredClone(start);
	const digits: [value: number, base: number][] = [];
	for (const slot of slots) {
		const path = slot[0].split('.');
		const key = path.at(-1)!;
		const [from, to] = [holderOf(built, path), holderOf(now, path)];
		if (!from || !to) continue;
		if (slot[1] === 'part') {
			digits.push([to[key] ? 1 : 0, 2]);
			if (!to[key]) from[key] = null;
			else from[key] ??= structuredClone(parts.get(slot[0]));
			continue;
		}
		const scale = isRange(slot) ? scaleOf(slot as unknown as number[]) : null;
		const read = (value: unknown) =>
			scale ? scale.toIndex(value as number) : colorNumber(value as LinearColor);
		const [was, is] = [read(from[key]), read(to[key])];
		digits.push([was === is ? 0 : 1, 2]);
		if (was !== is) digits.push([is, scale?.count ?? COLORS]);
	}
	let packed = 0n;
	for (const [value, base] of digits.toReversed()) packed = packed * BigInt(base) + BigInt(value);
	packed = packed * 256n + BigInt(checkOf(digits.map(([value]) => value)));
	let text = '';
	for (; packed; packed /= 64n) text += ALPHABET[Number(packed % 64n)];
	return ALPHABET[PLAIN_VERSION] + text;
}

function unsqueeze<T extends object>(
	tableOf: (table: SeedTable) => Slot[] | undefined,
	parts: Map<string, object>,
	start: T,
	code: string
): T | null {
	const [version, ...letters] = [...code].map((letter) => ALPHABET.indexOf(letter));
	const table = version < FIRST_ROLLED ? TABLES[version] : null;
	const slots = table && tableOf(table);
	if (!slots || letters.includes(-1)) return null;
	let packed = letters.reduceRight((sum, letter) => sum * 64n + BigInt(letter), 0n);
	const take = (base: number) => {
		const value = Number(packed % BigInt(base));
		packed /= BigInt(base);
		return value;
	};
	const check = take(256);
	const values: number[] = [];
	const next = structuredClone(start);
	for (const slot of slots) {
		const path = slot[0].split('.');
		const key = path.at(-1)!;
		const holder = holderOf(next, path);
		if (!holder) continue;
		const flag = take(2);
		values.push(flag);
		if (slot[1] === 'part') {
			if (!flag) holder[key] = null;
			else holder[key] ??= structuredClone(parts.get(slot[0]));
			continue;
		}
		if (!flag) continue;
		const scale = isRange(slot) ? scaleOf(slot as unknown as number[]) : null;
		const value = take(scale?.count ?? COLORS);
		values.push(value);
		holder[key] = scale ? scale.toValue(value) : colorOf(value);
	}
	return packed === 0n && check === checkOf(values) ? next : null;
}

const partsOf = (fields: Field[]) =>
	new Map(
		fields.flatMap((field) => (field.kind === 'part' ? [[field.path.join('.'), field.start]] : []))
	);

const planetSlots =
	({ look }: TunedPlanet) =>
	({ surfaces, planet }: SeedTable) => [...surfaces[look.surface.type], ...planet];

const phenomenonSlots =
	({ phenomenon }: PhenomenonLook) =>
	({ phenomena }: SeedTable) =>
		phenomena[phenomenon];

export const packPlanet = (start: TunedPlanet, now: TunedPlanet): string =>
	squeeze(planetSlots(start)(TABLES[PLAIN_VERSION]), partsOf(planetFields(start)), start, now);

export function unpackPlanet(start: TunedPlanet, code: string): TunedPlanet | null {
	const next = unsqueeze(planetSlots(start), partsOf(planetFields(start)), start, code);
	if (!next || next.axis.every((part) => part === 0)) return null;
	apart(next.look.rings);
	apart(next.look.moonlets);
	return next;
}

export const packPhenomenon = (start: PhenomenonLook, now: PhenomenonLook): string =>
	squeeze(phenomenonSlots(start)(TABLES[PLAIN_VERSION]), new Map(), start, now);

export const unpackPhenomenon = (start: PhenomenonLook, code: string): PhenomenonLook | null =>
	unsqueeze(phenomenonSlots(start), new Map(), start, code);

export const packScenery = (start: Scenery, now: Scenery): string =>
	squeeze(TABLES[PLAIN_VERSION].scenery, partsOf(sceneryFields()), coded(start), coded(now));

export function unpackScenery(start: Scenery, code: string): Scenery | null {
	const next = unsqueeze(({ scenery }) => scenery, partsOf(sceneryFields()), coded(start), code);
	return next && decoded(next);
}

export const ROLL_KINDS = ['surface', 'colors', 'effects'] as const;
export const ROLLS = 2 ** 18;
/** A Randomize button, and the number it picked its values from. */
export type Roll = [kind: (typeof ROLL_KINDS)[number], number: number];

/** What a look was made from, before any changes by hand. */
export interface Origin {
	/** The version whose settings are randomized. */
	version: number;
	/** Whether the seed itself randomizes every setting, or gives the title screen's planet. */
	fresh: boolean;
	rolls: Roll[];
}

export const PLAIN_ORIGIN: Origin = { version: VERSION, fresh: false, rolls: [] };
export const FRESH_ORIGIN: Origin = { ...PLAIN_ORIGIN, fresh: true };
export const isPlain = ({ fresh, rolls }: Origin) => !fresh && !rolls.length;

export function slotsOf(version: number): SurfaceType[];
export function slotsOf(version: number, type: SurfaceType | PhenomenonId): Slot[];
export function slotsOf(version: number, type?: SurfaceType | PhenomenonId) {
	const { surfaces, planet, phenomena } = TABLES[version];
	if (!type) return Object.keys(surfaces);
	return phenomena[type] ?? [...surfaces[type], ...planet];
}

type Digit = [value: bigint, base: bigint];

function chosen(from: number, count: number): bigint {
	let ways = 1n;
	for (let i = 0; i < count; i++) ways = (ways * BigInt(from - i)) / BigInt(i + 1);
	return ways;
}

const checkDigits = (digits: Digit[]) => BigInt(hashText(digits.join()) & 0xff);

function originDigits({ version, fresh, rolls }: Origin): Digit[] {
	const digits: Digit[] = [
		[BigInt(version - FIRST_ROLLED), BigInt(VERSION - FIRST_ROLLED + 1)],
		[fresh ? 1n : 0n, 2n]
	];
	const kinds = BigInt(ROLL_KINDS.length + 1);
	for (const [kind, number] of rolls)
		digits.push([BigInt(ROLL_KINDS.indexOf(kind) + 1), kinds], [BigInt(number), BigInt(ROLLS)]);
	return [...digits, [0n, kinds]];
}

/** Which settings differ goes first, as one number, and then the value of each. */
function packRolled(
	slots: Slot[],
	parts: Map<string, object>,
	origin: Origin,
	start: object,
	now: object
): string {
	const built = structuredClone(start);
	const values: Digit[] = [];
	let which = 0n;
	let changed = 0;
	slots.forEach((slot, at) => {
		const path = slot[0].split('.');
		const key = path.at(-1)!;
		const [from, to] = [holderOf(built, path), holderOf(now, path)];
		if (!from || !to) return;
		const scale = isRange(slot) ? scaleOf(slot as unknown as number[]) : null;
		const read = (value: unknown) => {
			if (slot[1] === 'part') return value ? 1 : 0;
			return scale ? scale.toIndex(value as number) : colorNumber(value as LinearColor);
		};
		const is = read(to[key]);
		if (read(from[key]) === is) return;
		which += chosen(at, ++changed);
		if (slot[1] === 'part') from[key] = is ? structuredClone(parts.get(slot[0])) : null;
		else values.push([BigInt(is), BigInt(scale?.count ?? COLORS)]);
	});
	const digits: Digit[] = [
		...originDigits(origin),
		[BigInt(changed), BigInt(slots.length + 1)],
		[which, chosen(slots.length, changed)],
		...values
	];
	let packed = 0n;
	for (const [value, base] of digits.toReversed()) packed = packed * base + value;
	packed = packed * 256n + checkDigits(digits);
	let text = '';
	for (; packed; packed /= 64n) text += ALPHABET[Number(packed % 64n)];
	return ALPHABET[VERSION] + text;
}

export interface Unpacked<T> {
	origin: Origin;
	look: T;
}

function unpackRolled<T extends object>(
	code: string,
	startOf: (origin: Origin) => T,
	slotsFor: (start: T, version: number) => Slot[],
	partsFor: (start: T) => Map<string, object>
): Unpacked<T> | null {
	const [written, ...letters] = [...code].map((letter) => ALPHABET.indexOf(letter));
	if (!(written >= FIRST_ROLLED && TABLES[written]) || letters.includes(-1)) return null;
	let packed = letters.reduceRight((sum, letter) => sum * 64n + BigInt(letter), 0n);
	const check = packed % 256n;
	packed /= 256n;
	const digits: Digit[] = [];
	const take = (base: number | bigint) => {
		const value = packed % BigInt(base);
		packed /= BigInt(base);
		digits.push([value, BigInt(base)]);
		return Number(value);
	};
	const version = FIRST_ROLLED + take(written - FIRST_ROLLED + 1);
	const origin: Origin = { version, fresh: take(2) === 1, rolls: [] };
	for (let kind = take(ROLL_KINDS.length + 1); kind; kind = take(ROLL_KINDS.length + 1)) {
		if (origin.rolls.length === ROLL_KINDS.length) return null;
		origin.rolls.push([ROLL_KINDS[kind - 1], take(ROLLS)]);
	}
	const next = structuredClone(startOf(origin));
	const slots = slotsFor(next, written);
	const parts = partsFor(next);
	const count = take(slots.length + 1);
	take(chosen(slots.length, count));
	let [which] = digits.at(-1)!;
	const changed = new Set<Slot>();
	for (let left = count, at = slots.length - 1; left; at--) {
		const ways = chosen(at, left);
		if (which < ways) continue;
		which -= ways;
		left--;
		changed.add(slots[at]);
	}
	for (const slot of slots) {
		if (!changed.has(slot)) continue;
		const path = slot[0].split('.');
		const key = path.at(-1)!;
		const holder = holderOf(next, path);
		if (!holder) return null;
		if (slot[1] === 'part') {
			holder[key] = holder[key] ? null : structuredClone(parts.get(slot[0]));
			continue;
		}
		const scale = isRange(slot) ? scaleOf(slot as unknown as number[]) : null;
		const value = take(scale?.count ?? COLORS);
		holder[key] = scale ? scale.toValue(value) : colorOf(value);
	}
	return packed === 0n && check === checkDigits(digits) ? { origin, look: next } : null;
}

export const isRolledCode = (code: string) => ALPHABET.indexOf(code[0]) >= FIRST_ROLLED;

export const packRolledPlanet = (origin: Origin, start: TunedPlanet, now: TunedPlanet): string =>
	packRolled(
		slotsOf(VERSION, start.look.surface.type),
		partsOf(planetFields(start)),
		origin,
		start,
		now
	);

export function unpackRolledPlanet(
	code: string,
	startOf: (origin: Origin) => TunedPlanet
): Unpacked<TunedPlanet> | null {
	const made = unpackRolled(
		code,
		startOf,
		({ look }, version) => slotsOf(version, look.surface.type),
		(start) => partsOf(planetFields(start))
	);
	if (!made || made.look.axis.every((part) => part === 0)) return null;
	apart(made.look.look.rings);
	apart(made.look.look.moonlets);
	return made;
}

export const packRolledPhenomenon = (
	origin: Origin,
	start: PhenomenonLook,
	now: PhenomenonLook
): string => packRolled(slotsOf(VERSION, start.phenomenon), new Map(), origin, start, now);

export const unpackRolledPhenomenon = (
	code: string,
	startOf: (origin: Origin) => PhenomenonLook
): Unpacked<PhenomenonLook> | null =>
	unpackRolled(
		code,
		startOf,
		({ phenomenon }, version) => slotsOf(version, phenomenon),
		() => new Map()
	);
