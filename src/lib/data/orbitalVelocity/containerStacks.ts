import { seededRandom } from '$lib/orbitalVelocity/random';
import type { ModelPart } from '$lib/types/orbitalVelocity';
import { block, MIRROR, plate, ROUND } from './shipParts';

type Paint = ModelPart['color'];

/** A standard container's width and height in model units, about 2.4 m, and the room it takes up. */
const WIDE = 0.052;
const TALL = 0.054;
const COLUMN = 0.057;
/** Along the ship, a bay fits one 40 ft container or two of 20 ft, and the lashing bridge behind it. */
const BAY = 0.26;
const LONG = 0.236;
const SHORT = 0.116;
/** The hold's front end, and the deck that everything stands on. */
const FRONT = 0.7;
const DECK = -0.052;
const AISLE = 0.052;
/** Stacks on each side, bay by bay from the bow. The hull narrows toward it. */
const COLUMNS = [4, 6, 6, 6, 6];

const fine = { closeUp: true };
const lamp = { closeUp: true, light: 'steady' } as const;
const columnAt = (side: number, column: number) => side * (AISLE + COLUMN * (column + 0.5));

/** Boxes of one line tend to be loaded together. */
const LINES: Paint[] = [
	'otherCrates',
	'crates',
	'hull',
	'trim',
	'plating',
	'otherCrates',
	'faction',
	'trim'
];

const box = (paint: Paint, x: number, y: number, z: number, length: number, height = TALL) =>
	block(paint, [x, y, z + height / 2], [WIDE, length, height - 0.002], { container: true });

/** A pressure tank in an open frame the size of a 20 ft container. */
function tank(paint: Paint, x: number, y: number, z: number): ModelPart[] {
	const middle = z + TALL / 2;
	const edge = SHORT / 2 - 0.003;
	return [
		block(paint, [x, y, middle], [0.045, SHORT - 0.012, 0.045], { ...ROUND, segments: 14 }),
		block('plating', [x, y, z + 0.004], [WIDE, SHORT, 0.007]),
		block('crates', [x, y, middle], [0.047, 0.012, 0.047], { ...ROUND, segments: 14, ...fine }),
		block('trim', [x, y, z + TALL - 0.003], [0.012, SHORT * 0.7, 0.006], fine),
		...[-1, 1].flatMap((end) => [
			...[-1, 1].map((side) =>
				block(
					'plating',
					[x + side * (WIDE / 2 - 0.003), y + end * edge, middle],
					[0.006, 0.006, TALL - 0.002],
					fine
				)
			),
			block('plating', [x, y + end * edge, z + TALL - 0.005], [WIDE, 0.006, 0.006], fine)
		])
	];
}

/** A low open-topped container with its load under a tarp. */
const tarped = (paint: Paint, x: number, y: number, z: number): ModelPart[] => [
	box(paint, x, y, z, LONG, TALL * 0.62),
	block('plating', [x, y, z + TALL * 0.68], [WIDE * 0.9, LONG * 0.95, TALL * 0.5], {
		bevel: 0.013
	}),
	...[-0.3, -0.1, 0.1, 0.3].map((share) =>
		block('trim', [x, y + share * LONG, z + TALL * 0.68], [WIDE * 0.93, 0.004, TALL * 0.53], {
			bevel: 0.013,
			...fine
		})
	)
];

/** A white refrigerated container with its cooling unit on the front. */
const reefer = (x: number, y: number, z: number): ModelPart[] => [
	box('hull', x, y - 0.007, z, LONG - 0.014),
	block('plating', [x, y + LONG / 2 - 0.007, z + TALL / 2], [WIDE * 0.94, 0.014, TALL * 0.9]),
	block('windows', [x, y + LONG / 2 - 0.007, z + TALL * 0.96], [0.012, 0.006, 0.004], lamp)
];

/** How many containers are in each stack, by bay, side and column. Outer stacks tend to be lower. */
function loadPlan(bays: number, layers: number, random: () => number): number[][][] {
	return Array.from({ length: bays }, (_, bay) =>
		[-1, 1].map(() =>
			Array.from({ length: COLUMNS[bay] }, (_, column) => {
				const roll = random() + (column >= COLUMNS[bay] - 2 ? 0.25 : 0);
				return Math.max(1, layers - (roll < 0.55 ? 0 : roll < 0.95 ? 1 : 2));
			})
		)
	);
}

/** The stacks themselves. Boxes surrounded by others as high are left out, since nobody sees them. */
function stacks(slots: number, layers: number): ModelPart[] {
	const random = seededRandom(2417);
	const pick = () => LINES[Math.floor(random() * LINES.length)];
	const plan = loadPlan(Math.ceil(slots / 2), layers, random);
	const load = (bay: number, side: number, column: number, line: Paint): ModelPart[] => {
		const heights = plan[bay][side];
		const x = columnAt(side ? 1 : -1, column);
		const middle = FRONT - BAY * (bay + 0.5);
		const [fore, aft] = [0.5, -0.5].map((end) => middle + end * (SHORT + 0.004));
		const hidden = Math.min(
			heights[column - 1] ?? 0,
			heights[column + 1] ?? 0,
			plan[bay - 1]?.[side][column] ?? 0,
			plan[bay + 1]?.[side][column] ?? 0
		);
		return Array.from({ length: heights[column] }, (_, tier): ModelPart[] => {
			const [first, second] = [0, 1].map(() => (random() < 0.45 ? line : pick()));
			const kind = random();
			const top = tier === heights[column] - 1;
			const z = DECK + tier * TALL;
			if (!top && tier < hidden) return [];
			if (slots - bay * 2 === 1) return [box(first, x, fore, z, SHORT)];
			if (top && kind < 0.1) return [...tank('trim', x, fore, z), ...tank('hull', x, aft, z)];
			if (top && kind < 0.18) return tarped(first, x, middle, z);
			if (kind < 0.32) return reefer(x, middle, z);
			if (kind < 0.55) return [box(first, x, fore, z, SHORT), box(second, x, aft, z, SHORT)];
			return [box(first, x, middle, z, LONG)];
		}).flat();
	};
	return plan.flatMap((sides, bay) =>
		sides.flatMap((heights, side) => {
			const line = pick();
			return heights.flatMap((_, column) => load(bay, side, column, line));
		})
	);
}

/** A walkway across the hold between two bays, for the crew that locks the stacks down. */
function lashingBridge(y: number, columns: number, height: number): ModelPart[] {
	const width = columns * COLUMN;
	const x = AISLE + width / 2;
	const top = DECK + height;
	return [
		block('plating', [x, y, top], [width, 0.018, 0.006], MIRROR),
		block('crates', [x, y, top + 0.014], [width, 0.004, 0.004], MIRROR),
		...Array.from({ length: columns / 2 + 1 }, (_, i) =>
			block(
				'trim',
				[AISLE + i * COLUMN * 2, y, DECK + height / 2 + 0.007],
				[0.007, 0.014, height + 0.014],
				MIRROR
			)
		),
		block('windows', [AISLE + width, y, top + 0.018], [0.008, 0.008, 0.006], {
			...MIRROR,
			...lamp
		})
	];
}

/** A loading crane that straddles the stacks, on rails along the edges of the deck. */
function gantry(y: number, height: number): ModelPart[] {
	const top = DECK + height;
	const rail = 0.425;
	return [
		...[-1, 1].flatMap((end) => [
			block('trim', [rail, y + end * 0.036, DECK + height / 2], [0.014, 0.012, height], MIRROR),
			block('trim', [0, y + end * 0.03, top], [rail * 2 + 0.03, 0.013, 0.02])
		]),
		block('plating', [rail, y, DECK + 0.01], [0.026, 0.115, 0.022], { ...MIRROR, bevel: 0.005 }),
		block('trim', [rail, y, top], [0.016, 0.07, 0.016], MIRROR),
		// The trolley, its cab, and the spreader that grabs a container by its corners.
		block('crates', [0.2, y, top + 0.012], [0.06, 0.084, 0.016], { bevel: 0.004 }),
		block('trim', [0.2, y, top + 0.024], [0.026, 0.05, 0.014], ROUND),
		block('hull', [0.248, y, top - 0.008], [0.03, 0.038, 0.034], { bevel: 0.006 }),
		block('glass', [0.248, y + 0.018, top - 0.01], [0.024, 0.008, 0.018], { gloss: 1, ...fine }),
		block('trim', [0.2, y, top - 0.02], [WIDE * 0.8, SHORT, 0.008]),
		block('windows', [rail, y, top + 0.013], [0.01, 0.01, 0.008], { ...MIRROR, light: 'blink' })
	];
}

/** The cargo deck: a narrowing hull with rails along its edges and sockets where nothing is loaded. */
function deck(slots: number): ModelPart[] {
	const waist = FRONT - BAY;
	const back = -0.64;
	const [middle, length] = [(waist + back) / 2, waist - back];
	const outline = (inset: number): [number, number][] => [
		[0.05, back],
		[0.435 - inset, back],
		[0.435 - inset, waist],
		[0.315 - inset, FRONT],
		[0.05, FRONT]
	];
	const lit = { ...MIRROR, surface: 'ports', closeUp: true } as const;
	const sockets = COLUMNS.flatMap((columns, bay) =>
		[0, 1].flatMap((half) => {
			if (bay * 2 + half < slots) return [];
			const y = FRONT - BAY * (bay + 0.5) + (half ? -0.5 : 0.5) * (SHORT + 0.004);
			return Array.from({ length: columns }, (_, column) => [
				block('trim', [columnAt(1, column), y, DECK], [WIDE * 0.86, SHORT * 0.94, 0.008], MIRROR),
				block('nozzles', [columnAt(1, column), y, DECK + 0.004], [WIDE * 0.6, SHORT * 0.8, 0.004], {
					...MIRROR,
					...fine
				})
			]).flat();
		})
	);
	return [
		plate('plating', outline(0.05), [-0.165, -0.115], MIRROR),
		plate('hull', outline(0), [-0.12, -0.066], MIRROR),
		plate('plating', outline(0.008), [-0.066, DECK - 0.002], MIRROR),
		block('crates', [0.436, middle, -0.078], [0.006, length, 0.012], MIRROR),
		block('trim', [0.425, middle, DECK], [0.008, length, 0.008], MIRROR),
		block('windows', [0.437, middle, -0.101], [0.005, length * 0.96, 0.008], lit),
		...COLUMNS.slice(1).map((_, i) =>
			block('plating', [0.434, waist - BAY * i, -0.092], [0.02, 0.03, 0.07], {
				...MIRROR,
				bevel: 0.006
			})
		),
		// The walkway down the middle, over the keel's pipes.
		block('plating', [0, 0.05, -0.04], [0.034, 1.3, 0.006]),
		block('windows', [0.02, 0.05, -0.037], [0.004, 1.26, 0.004], lit),
		...sockets
	];
}

/**
 * Containers stacked on an open deck, sized to match the ship's own windows. `slots` is how many
 * 20 ft lengths are loaded from the bow back, and `layers` how high.
 */
export function containerHold(slots: number, layers: number): ModelPart[] {
	return [
		...deck(slots),
		...stacks(slots, layers),
		...COLUMNS.slice(1).flatMap((_, i) =>
			lashingBridge(FRONT - BAY * (i + 1), COLUMNS[i], Math.max(1, layers - 1) * TALL)
		),
		...gantry(FRONT - BAY * 3, layers * TALL + 0.045)
	];
}
