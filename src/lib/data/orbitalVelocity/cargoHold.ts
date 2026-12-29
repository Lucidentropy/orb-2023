import { seededRandom } from '$lib/orbitalVelocity/random';
import type { BlockPart, ModelPart } from '$lib/types/orbitalVelocity';
import { hallamPaint } from './hallam';
import { manifest, stow, UNLIT, type Kind, type Slot } from './loads';
import { block, MIRROR, plate } from './shipParts';

type Paint = ModelPart['color'];

/** `otherCrates` is the light of the seals here. */
export const holdPaint = {
	...hallamPaint,
	otherCrates: [0.05, 0.6, 0.85] as typeof hallamPaint.hull
};

/** A cell is a hexagon lying along the ship, flat side up. Every other column sits half a cell higher. */
const WIDE = 0.11;
const TALL = (WIDE * Math.sqrt(3)) / 2 + 0.001;
const COLUMN = WIDE * 0.75 + 0.0015;
/** Along the ship, a bay fits one long cell or two short ones, and the rib behind it. */
const BAY = 0.26;
const LONG = 0.23;
const SHORT = 0.113;
const FRONT = 0.7;
const BACK = -0.64;
const DECK = -0.052;
/** How far out the ribs reach at the bow and along the rest of the hold. */
const NARROW = 0.325;
const FULL = 0.44;
/** Half the width of the deck. The cargo hangs over its edges. */
const KEEL = 0.27;
const BAYS = 5;
/** The bays that carry liquids and gas in spheres. */
const TANKS = [1, 3];

const fine = { closeUp: true };
const glow = { light: 'steady' } as const;
const reachAt = (bay: number) => (bay ? FULL : NARROW);
const heightAt = (bay: number, layers: number) => (layers * TALL + 0.04) * (bay ? 1 : 0.86);
const middleOf = (bay: number) => FRONT - BAY * (bay + 0.5);

const FREIGHT: Kind[] = ['tank', 'spheres', 'pipes', 'hopper', 'tarp', 'drums', 'machine', 'rover'];

/** A sealed cell with tapered ends. One that's buried under others is only a plain shell. */
function cell(
	paint: Paint,
	[x, y, z]: [number, number, number],
	length: number,
	open: boolean
): ModelPart[] {
	const hexagon = (
		color: Paint,
		dy: number,
		size: number,
		long: number,
		more: Partial<BlockPart> = {}
	) => block(color, [x, y + dy, z], [size, long, size], { round: true, segments: 6, ...more });
	const cap = 0.02;
	const body = length - cap * 2;
	const shell = hexagon(paint, 0, WIDE - 0.003, body);
	const ends = [
		hexagon('plating', (length - cap) / 2, WIDE - 0.007, cap, { front: [0.72, 0.72] }),
		hexagon('plating', (cap - length) / 2, WIDE * 0.7, cap, { front: [1.34, 1.34] })
	];
	if (!open) return [hexagon('plating', 0, WIDE - 0.005, length)];
	const top = z + TALL / 2 - 0.001;
	const seam = length === LONG ? -0.27 : 0;
	return [
		shell,
		...ends,
		hexagon('nozzles', seam * length, WIDE + 0.002, 0.02),
		hexagon('otherCrates', seam * length, WIDE + 0.004, 0.005, glow),
		// The coupling that a loading arm takes hold of, and the readout beside it.
		...(length === LONG
			? [
					block('plating', [x, y, top], [0.034, 0.062, 0.008], { bevel: 0.002 }),
					block('trim', [x, y, top + 0.004], [0.018, 0.042, 0.006], fine),
					block('otherCrates', [x, y + 0.026, top + 0.005], [0.018, 0.004, 0.003], {
						...glow,
						...fine
					})
				]
			: [block('plating', [x, y + 0.027, top], [0.03, 0.014, 0.006], fine)])
	];
}

/** How many cells fit on top of each other in a column under the curve of the ribs. */
function stackUnder(column: number, bay: number, layers: number): number {
	const x = (Math.abs(column) * COLUMN + WIDE / 4) / reachAt(bay);
	if (x >= 0.9) return 0;
	const room = heightAt(bay, layers) * Math.sqrt(1 - x * x) - raised(column);
	return Math.max(1, Math.floor(room / TALL));
}
const raised = (column: number) => (column % 2 ? TALL / 2 : 0);

/** A bay of cells nested like honeycomb. */
function honeycomb(bay: number, layers: number, seed: number): ModelPart[] {
	const random = seededRandom(311 + bay * 17 + seed * 101);
	const middle = middleOf(bay);
	const paints: Paint[] = ['hull', 'hull', 'hull', 'hull', 'trim', 'crates'];
	const ends = [0.5, -0.5].map((end) => middle + end * (SHORT + 0.004));
	const parts: ModelPart[] = [];
	for (let column = -4; column <= 4; column++) {
		const x = column * COLUMN;
		const count = stackUnder(column, bay, layers);
		for (let tier = 0; tier < count; tier++) {
			const z = DECK + raised(column) + TALL * (tier + 0.5);
			const open = tier === count - 1 || Math.abs(column) === 4;
			const paint = () => paints[Math.floor(random() * paints.length)];
			const split = random() < 0.3;
			if (split) for (const y of ends) parts.push(...cell(paint(), [x, y, z], SHORT, open));
			else parts.push(...cell(paint(), [x, middle, z], LONG, open));
		}
	}
	return parts;
}

function deckLoad(bay: number, layers: number, slot: Slot): ModelPart[] {
	const reach = reachAt(bay);
	const wide = 0.146;
	const columns = bay ? [-2, -1, 0, 1, 2] : [-1, 0, 1];
	return columns.flatMap((column) => {
		const share = (Math.abs(column) * wide + wide * 0.42) / reach;
		const tall = Math.min(0.24, heightAt(bay, layers) * Math.sqrt(1 - share * share) - 0.012);
		return stow(
			slot,
			[column * wide, middleOf(bay), DECK + tall / 2],
			[wide * 0.94, LONG * 0.98, tall]
		);
	});
}

/** Pressure spheres in cradles, each with a belt around it and a valve on top. */
function spheres(bay: number, layers: number): ModelPart[] {
	const y = middleOf(bay);
	const radius = Math.min(0.12, heightAt(bay, layers) * 0.44);
	const z = DECK + radius + 0.012;
	return [0, 0.252].flatMap((x): ModelPart[] => {
		const both = { mirror: x !== 0 };
		const disc = (color: Paint, size: number, from: number, to: number, more = {}) =>
			plate(
				color,
				Array.from({ length: 12 }, (_, i): [number, number] => [
					x + size * Math.cos((i * Math.PI) / 6),
					y + size * Math.sin((i * Math.PI) / 6)
				]),
				[z + from, z + to],
				{ ...both, ...more }
			);
		return [
			{
				color: x ? 'hull' : 'trim',
				at: [x, z],
				profile: Array.from({ length: 13 }, (_, i): [number, number] => {
					const angle = (i / 12 - 0.5) * Math.PI;
					return [y + Math.sin(angle) * radius, Math.max(0, Math.cos(angle) * radius)];
				}),
				...both
			},
			{ color: 'plating', ring: radius, at: [x, y, z], tube: [0.012, 0.036], ...both },
			{
				color: 'crates',
				ring: radius + 0.003,
				at: [x, y + 0.03, z],
				tube: [0.008, 0.008],
				...both
			},
			{
				color: 'otherCrates',
				ring: radius + 0.005,
				at: [x, y, z],
				tube: [0.006, 0.006],
				...glow,
				...both
			},
			disc('plating', radius + 0.012, -radius * 0.55, -radius * 0.3),
			disc('plating', radius * 0.34, radius - 0.01, radius + 0.012),
			disc('trim', radius * 0.22, radius + 0.012, radius + 0.019, fine),
			disc('otherCrates', radius * 0.1, radius + 0.019, radius + 0.022, { ...glow, ...fine })
		];
	});
}

/** A curved rib over the hold on arms from the deck, with lights along it. */
function rib(y: number, reach: number, height: number): ModelPart[] {
	const squash = height / reach;
	const arch = (
		color: Paint,
		out: number,
		tube: [number, number],
		arc: [number, number],
		more = {}
	) => ({ color, ring: reach + out, at: [0, y, DECK], tube, arc, squash, ...more }) as ModelPart;
	return [
		arch('hull', 0.004, [0.024, 0.02], [0, 0.5]),
		arch('plating', 0.006, [0.03, 0.027], [0.21, 0.29]),
		...[
			[0.12, 0.15],
			[0.35, 0.38]
		].map(([from, to]) =>
			arch('otherCrates', 0.018, [0.004, 0.006], [from, to], { ...glow, ...fine })
		),
		block('plating', [reach / 2 + 0.1, y, DECK - 0.034], [reach - 0.2, 0.042, 0.05], {
			...MIRROR,
			bevel: 0.012
		}),
		block('hull', [reach, y, DECK - 0.012], [0.056, 0.062, 0.1], { ...MIRROR, bevel: 0.014 }),
		block('crates', [reach + 0.026, y, DECK - 0.012], [0.008, 0.034, 0.03], MIRROR)
	];
}

/** The long beams that tie the ribs together, with a feed line in the top one. */
function beams(layers: number): ModelPart[] {
	const waist = FRONT - BAY;
	const [y, length] = [(waist + BACK) / 2, waist - BACK];
	const height = heightAt(1, layers);
	const along = (share: number): [number, number] => [
		(FULL + 0.004) * Math.cos(share * Math.PI * 2),
		DECK + (height + 0.004) * Math.sin(share * Math.PI * 2)
	];
	const [x, z] = along(0.085);
	return [
		block('hull', [0, y, DECK + height + 0.006], [0.03, length, 0.018], { bevel: 0.005 }),
		block('otherCrates', [0, y, DECK + height + 0.016], [0.005, length * 0.97, 0.003], {
			...glow,
			...fine
		}),
		block('plating', [x, y, z], [0.014, length, 0.014], { ...MIRROR, bevel: 0.004 })
	];
}

/** The narrow deck under the cargo, with cradles where nothing is loaded. */
function deck(loaded: boolean[]): ModelPart[] {
	const waist = FRONT - BAY;
	const [middle, length] = [(waist + BACK) / 2, waist - BACK];
	const outline = (inset: number): [number, number][] => [
		[0, BACK],
		[KEEL - inset, BACK],
		[KEEL - inset, waist],
		[KEEL - 0.05 - inset, FRONT],
		[0, FRONT]
	];
	const cradles = Array.from({ length: BAYS * 2 }, (_, slot) => {
		const bay = Math.floor(slot / 2);
		if (loaded[bay]) return [];
		const y = middleOf(bay) + (slot % 2 ? -0.5 : 0.5) * (SHORT + 0.004);
		return [0, 1, 2, 3]
			.filter((column) => stackUnder(column, bay, 2))
			.flatMap((column) => {
				const both = { mirror: column > 0 };
				const lift = raised(column) + 0.012;
				return [
					block('plating', [column * COLUMN, y, DECK + lift / 2], [WIDE * 0.5, 0.07, lift], {
						...both,
						bevel: 0.005
					}),
					block('otherCrates', [column * COLUMN, y, DECK + lift], [0.03, 0.006, 0.004], {
						...both,
						...glow,
						...fine
					})
				];
			});
	}).flat();
	return [
		plate('plating', outline(0.06), [-0.165, -0.115], MIRROR),
		plate('hull', outline(0), [-0.12, -0.066], MIRROR),
		plate('plating', outline(0.01), [-0.066, DECK], MIRROR),
		block('crates', [KEEL, middle, -0.074], [0.006, length, 0.01], MIRROR),
		block('windows', [KEEL + 0.001, middle, -0.1], [0.005, length * 0.96, 0.008], {
			...MIRROR,
			...fine,
			surface: 'ports'
		}),
		...cradles
	];
}

/**
 * Sealed cells, pressure spheres and other freight held under curved ribs. `load` is how many bays
 * are full, and `layers` how many cells high it is in the middle.
 */
export function cargoHold(load: number, layers: number, seed: number): ModelPart[] {
	const bays = manifest({ load, seed }, BAYS, { own: 0.45, kinds: FREIGHT, paints: UNLIT });
	return [
		...deck(bays.map(({ aboard }) => aboard)),
		...bays.flatMap((slot, bay) => {
			if (!slot.aboard) return [];
			const round = seed ? slot.kind === 'spheres' : TANKS.includes(bay);
			if (round) return spheres(bay, layers);
			return slot.kind === 'own' ? honeycomb(bay, layers, seed) : deckLoad(bay, layers, slot);
		}),
		...rib(FRONT - 0.008, NARROW, heightAt(0, layers)),
		...Array.from({ length: BAYS }, (_, i) =>
			rib(FRONT - BAY * (i + 1), FULL, heightAt(1, layers))
		).flat(),
		...beams(layers)
	];
}
