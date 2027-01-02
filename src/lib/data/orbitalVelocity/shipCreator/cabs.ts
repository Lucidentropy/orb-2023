import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between } from '$lib/orbitalVelocity/random';
import { LIT, near } from '../hullForms';
import { section, stationAt } from '../prismHull';
import { block, GLASS, mast, MIRROR } from '../shipParts';
import {
	add,
	blend,
	cross,
	minus,
	sheet,
	solid,
	unit,
	type Paint,
	type Point
} from '../solidParts';
import { rod } from '../workboatParts';
import type { Hull } from './hull';
import { isOpen, OPEN_BAY, type Span } from './sections';
import { shipRandom, type ShipPlan } from './settings';

interface Cab {
	long: number;
	high: number;
	/** How much of the deck's width it takes. */
	beam: number;
	/** The width of the windscreen as a share of the cab's. */
	front: number;
	/** How far back the corner panes run, as a share of its length. */
	cheek: number;
	/** How tall the panes are as a share of its height. */
	glass: number;
	/** How far the roof's front edge leans, in pane heights: back below 0, out over the bow above. */
	lean: number;
	/** The width of the roof as a share of the width at the sill. */
	roof: number;
	/** How far the nose in front of it rises to meet the sill, in cab heights. */
	hood: number;
	/** How far the fairing behind it runs, in cab lengths. */
	tail: number;
	/** Panes across the front, the corners and the sides. */
	panes: [front: number, corner: number, side: number];
	/** How far the side panes run back. */
	back: number;
}

const CABS: Record<Exclude<ShipPlan['cockpit'], 'tower'>, Cab> = {
	canopy: {
		long: 0.25,
		high: 0.92,
		beam: 0.72,
		front: 0.5,
		cheek: 0.34,
		glass: 0.74,
		lean: -1.25,
		roof: 0.62,
		hood: 1.1,
		tail: 0.9,
		panes: [1, 1, 2],
		back: 0.94
	},
	cab: {
		long: 0.25,
		high: 0.9,
		beam: 1,
		front: 0.62,
		cheek: 0.34,
		glass: 0.56,
		lean: -0.2,
		roof: 0.94,
		hood: 0.9,
		tail: 0.7,
		panes: [3, 1, 2],
		back: 0.9
	},
	split: {
		long: 0.23,
		high: 1.08,
		beam: 0.94,
		front: 0.86,
		cheek: 0.1,
		glass: 0.56,
		lean: -0.62,
		roof: 0.86,
		hood: 0.9,
		tail: 0.35,
		panes: [2, 0, 1],
		back: 0.62
	},
	visor: {
		long: 0.24,
		high: 0.6,
		beam: 1.08,
		front: 0.56,
		cheek: 0.5,
		glass: 0.5,
		lean: -0.9,
		roof: 0.84,
		hood: 1.2,
		tail: 1,
		panes: [2, 2, 1],
		back: 0.6
	},
	bridge: {
		long: 0.19,
		high: 1.16,
		beam: 0.92,
		front: 0.58,
		cheek: 0.36,
		glass: 0.24,
		lean: -0.3,
		roof: 0.88,
		hood: 0.35,
		tail: 0.5,
		panes: [3, 2, 2],
		back: 0.8
	}
};

/** Six corners seen from above: the windscreen's two, then clockwise. */
const outline = (
	front: number,
	half: number,
	rear: number,
	narrow: number,
	cheek: number,
	z: number
): Point[] => [
	[-half * narrow, front, z],
	[half * narrow, front, z],
	[half, front - cheek, z],
	[half, rear, z],
	[-half, rear, z],
	[-half, front - cheek, z]
];

/** A plate on the wall between two outlines, placed by shares along one of its sides and up it. */
function plate(
	color: Paint,
	low: Point[],
	high: Point[],
	side: number,
	[left, right]: Span,
	[from, to]: Span,
	lift: number,
	more = {}
): ModelPart {
	const next = (side + 1) % low.length;
	const mix = (a: Point, b: Point, share: number) =>
		a.map((value, i) => blend(value, b[i], share)) as Point;
	const at = (u: number, v: number) =>
		mix(mix(low[side], low[next], u), mix(high[side], high[next], u), v);
	const corners = [at(left, from), at(right, from), at(right, to), at(left, to)];
	const facing = unit(cross(minus(corners[1], corners[0]), minus(corners[3], corners[0])));
	const middle = mix(low[0], low[3], 0.5);
	const out = minus(corners[0], middle);
	const away = facing[0] * out[0] + facing[1] * out[1] + facing[2] * out[2] < 0 ? -1 : 1;
	return sheet(
		color,
		corners.map((corner) => add(corner, facing, away * lift)),
		0.004,
		{ mirror: false, ...more }
	);
}

const walls = (color: Paint, low: Point[], high: Point[]): ModelPart =>
	solid(color, low, high, { mirror: false });

/** A cockpit that grows out of the nose: a hood up to the sill, panes with posts, a roof and a fairing. */
export function cab(plan: ShipPlan, body: Hull): ModelPart[] {
	const kind = plan.cockpit === 'tower' ? 'bridge' : plan.cockpit;
	const shape = CABS[kind];
	const random = shipRandom(plan.seeds.hull, 'cab');
	const scale = plan.meters < 30 ? 1 : plan.meters < 100 ? 0.8 : plan.meters < 250 ? 0.62 : 0.48;
	const top = (y: number) => stationAt(body.rows, y)[2];
	const deckHalf = (y: number) => section(stationAt(body.rows, y))[1][0];
	const bow =
		{ fork: 0.56, catamaran: 0.62, hammer: 0.84, flatbed: 0.86, spine: 0.84, layered: 0.92 }[
			plan.hull as 'fork' | 'catamaran' | 'hammer' | 'flatbed' | 'spine' | 'layered'
		] ?? 0.76;
	const front = bow - between(random, [0, 0.04]);
	const long = Math.min(
		shape.long * scale * between(random, [0.92, 1.12]),
		isOpen(plan) || plan.hull === 'layered' ? 0.17 : 1
	);
	const rear = front - long;
	const high =
		0.112 * scale ** 0.8 * shape.high * Math.min(1.12, body.depth) * between(random, [0.92, 1.1]);
	const half = Math.min(deckHalf(front - long * 0.6) * 0.98, 0.17 * scale ** 0.7) * shape.beam;
	const narrow = Math.min(shape.front, (stationAt(body.rows, front)[1] * 0.86) / half);
	const crown = Math.max(top(rear) + high * 0.56, top(front) + high);
	const head = crown - high * 0.14;
	const pane = high * shape.glass;
	const sill = head - pane;
	const nose = front + shape.hood * high;
	const cheek = long * shape.cheek;
	const foot = Math.min(top(nose), top(rear)) - 0.03;
	const lean = shape.lean * pane;
	const base = outline(nose, half * 1.06, rear - 0.006, narrow * 0.94, cheek + nose - front, foot);
	const belt = outline(front, half, rear, narrow, cheek, sill);
	const brow = outline(front + lean, half * shape.roof, rear, narrow, cheek * 0.9, head);
	const roofHalf = half * shape.roof * 0.86;
	const lid = outline(
		front + lean - high * 0.16,
		roofHalf,
		rear + 0.002,
		narrow,
		cheek * 0.84,
		crown
	);
	const parts: ModelPart[] = [
		walls('hull', base, belt),
		walls('plating', belt, brow),
		walls('hull', brow, lid)
	];
	const [across, corner, along] = shape.panes;
	const many = plan.meters >= 250 ? 2 : 1;
	const row = (side: number, count: number, [from, to]: Span) => {
		const pitch = (to - from) / count;
		for (let i = 0; i < count; i++)
			parts.push(
				plate(
					'glass',
					belt,
					brow,
					side,
					[from + pitch * (i + 0.05), from + pitch * (i + 0.95)],
					[0.09, 0.91],
					0.002,
					GLASS
				)
			);
	};
	row(0, across * many, [0.03, 0.97]);
	if (corner) {
		row(1, corner * many, [0.04, 0.96]);
		row(5, corner * many, [0.04, 0.96]);
	}
	row(2, along * many, [0.03, shape.back]);
	row(4, along * many, [1 - shape.back, 0.97]);

	const edge = (from: Point[], to: Point[], lift: number, color: Paint, lane: Span) => {
		for (const side of [0, 1, 2, 4, 5])
			parts.push(plate(color, from, to, side, [0, 1], lane, lift));
	};
	edge(base, belt, 0.003, kind === 'bridge' ? 'plating' : 'trim', [0.88, 0.99]);
	if (kind === 'canopy') {
		const roof = lid.map(([x, y, z]): Point => [x * 0.84, y, z]);
		parts.push(
			sheet(
				'glass',
				[roof[5], roof[0], roof[1], roof[2]].map(([x, y]): Point => [x, y - high * 0.06, crown]),
				0.006,
				{ ...GLASS, mirror: false }
			),
			block('hull', [0, (front + lean + rear) / 2, crown], [half * 0.07, long * 0.5, 0.012], {
				mirror: false
			})
		);
	} else {
		const over = kind === 'cab' ? 0.01 : 0.006;
		const thick = high * (kind === 'bridge' ? 0.16 : 0.07);
		const shelf = (z: number) =>
			outline(
				front + lean + over * scale,
				half * shape.roof + over * 0.6 * scale,
				rear + long * 0.1,
				narrow,
				cheek * 0.92,
				z
			);
		parts.push(walls('plating', shelf(head - 0.001), shelf(head + thick)));
	}
	if (kind === 'split')
		parts.push(
			plate('hull', belt, brow, 0, [0.465, 0.535], [0, 1], 0.007),
			...[-1, 1].map((side) =>
				rod(
					'nozzles',
					[side * half * 0.1, front + 0.006, sill + 0.002],
					[side * half * 0.42, front + lean * 0.5 + 0.01, sill + pane * 0.5],
					0.0016,
					{ mirror: false, ...near },
					4
				)
			)
		);
	if (kind === 'bridge')
		for (const side of [1, 2, 4, 5])
			parts.push(
				plate('plating', base, belt, side, [0.08, 0.92], [0.3, 0.84], 0.008),
				plate('hull', base, belt, side, [0.14, 0.86], [0.4, 0.76], 0.013)
			);
	const door = plate(
		'trim',
		base,
		belt,
		2,
		[shape.back * 0.72, shape.back * 0.72 + 0.16],
		[0.3, 0.86],
		0.004
	);
	if (kind !== 'bridge' && sill - foot > 0.05) parts.push({ ...door, mirror: true });

	const limit = isOpen(plan) ? OPEN_BAY[1] + 0.025 : plan.hull === 'layered' ? 0.72 : -1;
	const end = Math.max(rear - long * shape.tail, limit);
	if (rear - end > 0.02) {
		const ground = top(end);
		const fairing = (share: number): Point[] => {
			const y = blend(rear + 0.004, end, share);
			const z = blend(crown - 0.002, ground + 0.006, share ** 0.8);
			const w = blend(roofHalf, half * 0.5, share);
			const low = Math.min(ground, top(rear)) - 0.03;
			return [
				[-w, y, z],
				[w, y, z],
				[blend(half, half * 0.72, share), y, low],
				[-blend(half, half * 0.72, share), y, low]
			];
		};
		const [near0, far] = [fairing(0), fairing(1)];
		parts.push(solid('hull', far, near0, { mirror: false }));
		const slats = Math.max(2, Math.round((rear - end) / 0.022));
		for (let i = 0; i < slats; i++) {
			const share = 0.16 + (i / slats) * 0.62;
			const [a, b] = [fairing(share), fairing(share + 0.3 / slats)];
			parts.push(
				sheet(
					'nozzles',
					[a[0], a[1], b[1], b[0]].map(([x, y, z]): Point => [x * 0.62, y, blend(z, z + 0.004, 1)]),
					0.005,
					{ mirror: false, ...near }
				)
			);
		}
	}
	const lamp = Math.min(0.012, half * 0.12);
	parts.push(
		block(
			'plating',
			[half * narrow * 0.8, nose - lamp, top(nose) + lamp * 0.5],
			[lamp * 2.4, lamp * 3, lamp * 1.8],
			{
				...MIRROR,
				bevel: lamp * 0.3
			}
		),
		block(
			'windows',
			[half * narrow * 0.8, nose + lamp * 0.6, top(nose) + lamp * 0.6],
			[lamp * 1.8, lamp * 0.3, lamp],
			{ ...MIRROR, ...LIT }
		)
	);
	if (kind !== 'canopy' && plan.detail > 30) {
		const y = rear + long * 0.3;
		parts.push(
			block('trim', [0, y, crown + 0.003], [roofHalf * 0.7, long * 0.26, 0.008], {
				mirror: false,
				bevel: 0.002
			}),
			mast([roofHalf * 0.7, y - long * 0.1, crown], high * 0.7, { mirror: false }),
			mast([-roofHalf * 0.7, y, crown], high * 0.4, { mirror: false })
		);
	}
	return parts;
}
