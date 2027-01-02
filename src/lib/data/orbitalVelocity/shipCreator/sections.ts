import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between } from '$lib/orbitalVelocity/random';
import { trussJoint } from '../passengerLook';
import { section, stationAt, type Station } from '../prismHull';
import { beam, type Point } from '../solidParts';
import { hullOf, type Hull as Skin } from '../workboatParts';
import { sideRows, type Hull } from './hull';
import { shipRandom, type ShipPlan } from './settings';
import { shellFor } from './shell';

export type Span = [number, number];
export type { Skin };

/** A length of hull with its own shell, so panels and machinery can follow its faces. */
export interface Section {
	kind: 'bow' | 'body' | 'stern' | 'side';
	skin: Skin;
}

/** The flat-sided hull that the workboats' fittings are made for, or its rounded version. */
export function skinFor(plan: ShipPlan, rows: Station[], x = 0, softening = 1): Skin {
	const flat = hullOf(rows, x);
	if (plan.rounding === 0) return flat;
	const shell = shellFor(plan, rows, x, softening);
	return {
		...flat,
		...shell,
		run: (color, range, face, across, lift, more) => [
			shell.panel(color, range, face, across, lift, more)
		],
		slash: (color, y, wide, _slant, face, across, lift, more) =>
			shell.panel(color, [y, y + wide], face, across, lift, more)
	} as Skin;
}

export const cutRows = (rows: Station[], [aft, fore]: Span): Station[] => [
	stationAt(rows, fore),
	...rows.filter(([y]) => y < fore - 0.012 && y > aft + 0.012),
	stationAt(rows, aft)
];

/** Where each frame can come apart into lengths, from the bow back. */
const BREAKS: Record<ShipPlan['hull'], [Span, Span] | [Span]> = {
	capsule: [
		[0.4, 0.5],
		[-0.44, -0.3]
	],
	wedge: [[-0.42, -0.28]],
	clipper: [
		[0.34, 0.44],
		[-0.42, -0.3]
	],
	bastion: [
		[0.4, 0.48],
		[-0.42, -0.24]
	],
	spindle: [
		[0.3, 0.4],
		[-0.34, -0.22]
	],
	fork: [[-0.38, -0.2]],
	booms: [[0.14, 0.24]],
	cabover: [
		[0.3, 0.4],
		[-0.42, -0.34]
	],
	catamaran: [[-0.34, -0.2]],
	needle: [
		[0.28, 0.38],
		[-0.4, -0.3]
	],
	spine: [[0.58, 0.58]],
	flatbed: [[0.6, 0.6]],
	hammer: [
		[0.5, 0.54],
		[-0.24, -0.14]
	],
	layered: [[-0.4, -0.32]],
	drums: [
		[0.28, 0.42],
		[-0.3, -0.12]
	],
	ring: [
		[0.36, 0.42],
		[-0.36, -0.32]
	],
	manta: [[-0.46, -0.4]]
};

/** The stretch between the cab and the drives that an open frame fills with what it carries. */
export const OPEN_BAY: Span = [-0.35, 0.59];
export const isOpen = (plan: ShipPlan) => plan.hull === 'spine' || plan.hull === 'flatbed';

export function joint(
	plan: ShipPlan,
	rows: Station[],
	[aft, fore]: Span,
	x = 0,
	struts = false
): ModelPart[] {
	if (struts && plan.rounding > 50) {
		const [, w, top, bottom] = stationAt(rows, (aft + fore) / 2);
		return trussJoint([x, (top + bottom) / 2], Math.min(w, (top - bottom) / 2) * 0.96, [aft, fore]);
	}
	const more = x ? { mirror: true } : {};
	const slim = struts ? 0.6 : 0.9;
	const end = (y: number, share: number): Station => {
		const [, w, top, bottom, cut] = stationAt(rows, y);
		const middle = (top + bottom) / 2;
		return [y, w * share, middle + (top - middle) * share, middle + (bottom - middle) * share, cut];
	};
	const core = skinFor(plan, [end(fore + 0.012, slim), end(aft - 0.012, slim)], x);
	const parts: ModelPart[] = [...core.body(struts ? 'plating' : 'nozzles')];
	if (!struts) {
		for (const face of [0, 1, 2, 4, 6, 7])
			parts.push(
				...core.ribs(
					'trim',
					1,
					[(aft + fore) / 2, fore],
					face,
					[0.2, 0.8],
					(fore - aft) * 0.3,
					0.008
				)
			);
		return parts;
	}
	const [front, back] = [section(end(fore, 0.95), x), section(end(aft, 0.95), x)];
	const middle = (a: Point[], i: number): Point =>
		a[i].map((value, n) => (value + a[(i + 1) % 8][n]) / 2) as Point;
	for (let i = 0; i < 8; i++)
		parts.push(
			beam('trim', front[i], middle(back, i), 0.007, 0.007, more),
			beam('trim', front[(i + 1) % 8], middle(back, i), 0.007, 0.007, more)
		);
	return parts;
}

/** Cuts a frame into lengths with machinery showing in the gaps. */
export function sectionsFor(
	plan: ShipPlan,
	body: Hull
): { sections: Section[]; joints: ModelPart[]; stops: number[] } {
	const random = shipRandom(plan.seeds.hull, 'sections');
	const { rows } = body;
	const [bow, stern] = [rows[0][0], rows[rows.length - 1][0]];
	const side = sideRows(plan, body);
	const sides: Section[] = side
		? [{ kind: 'side', skin: skinFor(plan, side.rows, side.x, side.softening) }]
		: [];
	if (isOpen(plan)) {
		const [aft, fore] = OPEN_BAY;
		return {
			sections: [
				{ kind: 'bow', skin: skinFor(plan, cutRows(rows, [fore + 0.02, bow])) },
				{ kind: 'stern', skin: skinFor(plan, cutRows(rows, [stern, aft - 0.01])) }
			],
			joints: [],
			stops: [fore, aft]
		};
	}
	const struts = plan.hull === 'drums' || (plan.hull === 'ring' && random() < 0.6);
	const gap = struts ? 0.075 : between(random, [0.018, 0.034]);
	const stops = BREAKS[plan.hull].map((range) => between(random, range));
	const edges = [bow, ...stops.flatMap((y): Span => [y + gap / 2, y - gap / 2]), stern];
	const kinds =
		stops.length > 1 ? (['bow', 'body', 'stern'] as const) : (['bow', 'stern'] as const);
	return {
		sections: [
			...kinds.map(
				(kind, i): Section => ({
					kind,
					skin: skinFor(plan, cutRows(rows, [edges[i * 2 + 1], edges[i * 2]]))
				})
			),
			...sides
		],
		joints: stops.flatMap((y) => joint(plan, rows, [y - gap / 2, y + gap / 2], 0, struts)),
		stops
	};
}
