import type { ModelPart } from '$lib/types/orbitalVelocity';
import { between } from '$lib/orbitalVelocity/random';
import { block, fin, MIRROR } from '../shipParts';
import { blend, sheet, solid, type Paint, type Point } from '../solidParts';
import type { Hull } from './hull';
import { shipRandom, type ShipPlan } from './settings';

type Profile = [span: number, aft: number, fore: number, rise: number, thick: number];
type Section = [x: number, aft: number, fore: number, z: number, thick: number];

// The root is buried in the hull. Breaks in span mark spars, changes in sweep, and fold joints.
const AIRFOILS: Record<Exclude<ShipPlan['wings'], 'none'>, Profile[]> = {
	swept: [
		[0, -0.52, 0.18, 0, 0.082],
		[0.4, -0.54, -0.01, 0.017, 0.052],
		[1, -0.68, -0.47, 0.049, 0.025]
	],
	delta: [
		[0, -0.53, 0.36, 0, 0.104],
		[0.41, -0.53, 0.1, 0.008, 0.06],
		[1, -0.61, -0.46, -0.024, 0.024]
	],
	shoulder: [
		[0, -0.45, 0.23, 0, 0.106],
		[0.61, -0.45, 0.15, 0.013, 0.073],
		[1, -0.42, -0.02, 0.012, 0.031]
	],
	outrigger: [
		[0, -0.49, 0.15, 0, 0.09],
		[0.41, -0.45, 0.029, 0.014, 0.063],
		[1, -0.48, -0.2, 0.06, 0.025]
	],
	taper: [
		[0, -0.55, 0.19, 0, 0.084],
		[0.45, -0.51, 0.11, 0.016, 0.064],
		[0.84, -0.45, -0.018, 0.028, 0.034],
		[1, -0.43, -0.18, 0.032, 0.022]
	],
	crank: [
		[0, -0.58, 0.38, 0, 0.093],
		[0.36, -0.59, 0.07, 0.014, 0.074],
		[0.76, -0.43, -0.05, 0.038, 0.043],
		[1, -0.53, -0.32, 0.08, 0.023]
	],
	forward: [
		[0, -0.55, 0.04, 0, 0.085],
		[0.38, -0.5, 0.06, -0.012, 0.066],
		[1, -0.16, 0.18, 0.019, 0.022]
	],
	gull: [
		[0, -0.54, 0.18, 0, 0.096],
		[0.4, -0.46, 0.11, 0.16, 0.069],
		[0.69, -0.44, -0.07, 0.126, 0.04],
		[1, -0.47, -0.3, 0.079, 0.021]
	],
	stub: [
		[0, -0.49, 0.24, 0, 0.113],
		[0.68, -0.5, 0.19, -0.033, 0.073],
		[1, -0.42, -0.01, -0.054, 0.038]
	],
	tandem: [
		[0, -0.57, -0.07, 0, 0.077],
		[0.48, -0.58, -0.22, 0.02, 0.055],
		[1, -0.67, -0.46, 0.054, 0.025]
	]
};

const SPANS = {
	swept: 0.35,
	delta: 0.49,
	shoulder: 0.22,
	outrigger: 0.45,
	taper: 0.39,
	crank: 0.53,
	forward: 0.37,
	gull: 0.42,
	stub: 0.21,
	tandem: 0.34
} satisfies Record<Exclude<ShipPlan['wings'], 'none'>, number>;

const sectionAt = (a: Section, b: Section, share: number): Section => [
	blend(a[0], b[0], share),
	blend(a[1], b[1], share),
	blend(a[2], b[2], share),
	blend(a[3], b[3], share),
	blend(a[4], b[4], share)
];

function foil(
	profile: Profile[],
	body: Hull,
	spread: number,
	detail: number
): { parts: ModelPart[]; tip: Section } {
	const { at, depth } = body;
	const [, aft, fore] = profile[0];
	const root = Math.min(at(aft)[1], at(fore)[1]) * 0.79;
	const attach = at((aft + fore) / 2);
	const outer = Math.max(attach[1], at(aft)[1], at(fore)[1]) + spread;
	const z = attach[3] * 0.39 + attach[2] * 0.16;
	const sections: Section[] = profile.map(([span, rear, front, rise, thick]) => [
		blend(root, outer, span),
		rear,
		front,
		z + rise * depth,
		thick * Math.min(1.17, depth)
	]);
	const top = (chord: number) =>
		chord <= 0.17
			? blend(0.01, 0.69, chord / 0.17)
			: chord <= 0.69
				? blend(0.69, 0.58, (chord - 0.17) / 0.52)
				: blend(0.58, 0.04, (chord - 0.69) / 0.31);
	const spot = (
		[x, rear, front, center, thick]: Section,
		chord: number,
		side = 1,
		lift = 0
	): Point => [
		x,
		blend(rear, front, chord),
		center + (top(chord) * thick * (side === 1 ? 1 : -0.7) + side * lift)
	];
	const outline = (at: Section) => [
		spot(at, 0),
		spot(at, 0.17),
		spot(at, 0.69),
		spot(at, 1),
		spot(at, 0.69, -1),
		spot(at, 0.17, -1)
	];
	const parts: ModelPart[] = [];
	for (let i = 1; i < sections.length; i++) {
		const [a, b] = [sections[i - 1], sections[i]];
		const last = i === sections.length - 1;
		const panel = (
			color: Paint,
			from: number,
			to: number,
			rear: number,
			front: number,
			lift = 0.003,
			side = 1
		) => {
			const left = sectionAt(a, b, from);
			const right = sectionAt(a, b, to);
			return sheet(
				color,
				[
					spot(left, rear, side, lift),
					spot(right, rear, side, lift),
					spot(right, front, side, lift),
					spot(left, front, side, lift)
				],
				0.004,
				MIRROR
			);
		};
		parts.push(solid('hull', outline(a), outline(b), MIRROR));
		parts.push(panel('trim', 0.07, 0.93, 0.75, 0.96), panel('plating', 0.09, 0.94, 0.025, 0.137));
		parts.push(panel(last ? 'faction' : 'plating', last ? 0.65 : 0.09, 0.93, 0.19, 0.66));
		if (detail > 22) {
			parts.push(
				panel('hull', 0.18, 0.48, 0.28, 0.55, 0.008),
				panel('trim', 0.16, 0.83, 0.21, 0.24, 0.006),
				panel('plating', 0.15, 0.88, 0.25, 0.59, 0.004, -1)
			);
		}
		if (detail > 52) {
			parts.push(
				panel('nozzles', 0.34, 0.51, 0.36, 0.4, 0.012),
				panel('trim', 0.37, 0.46, 0.37, 0.39, 0.015)
			);
		}
	}
	return { parts, tip: sections.at(-1)! };
}

export function airfoils(plan: ShipPlan, body: Hull): ModelPart[] {
	if (plan.wings === 'none') return [];
	const random = shipRandom(plan.seeds.hull, 'airfoil proportions');
	const spread =
		(SPANS[plan.wings] * body.breadth * between(random, [0.88, 1.16]) * plan.span) / 100;
	const { parts, tip } = foil(AIRFOILS[plan.wings], body, spread, plan.detail);
	const [x, aft, fore, z, thick] = tip;
	const y = blend(aft, fore, 0.54);
	const size = plan.meters < 70 ? 0.025 : 0.017;
	parts.push(
		block('rightLight', [x - size * 0.33, y, z + thick * 0.42], [size, size * 1.6, size * 0.49], {
			light: 'steady'
		}),
		block('leftLight', [-x + size * 0.33, y, z + thick * 0.42], [size, size * 1.6, size * 0.49], {
			light: 'steady'
		})
	);
	if (plan.wings === 'gull' || plan.wings === 'crank') {
		parts.push(
			...fin(Math.min(0.085, spread * 0.23), {
				x: x - 0.029,
				z,
				rear: aft + 0.018,
				front: fore - 0.025,
				thick: 0.019,
				lean: 0.014,
				sweep: 0.035
			})
		);
	}
	if (plan.wings === 'outrigger') {
		parts.push(
			block('plating', [x - 0.018, y, z], [0.075, (fore - aft) * 1.42, 0.069], {
				...MIRROR,
				bevel: 0.019,
				front: [0.61, 0.73]
			}),
			block('trim', [x - 0.015, y, z + 0.037], [0.028, (fore - aft) * 0.61, 0.012], MIRROR)
		);
	}
	if (plan.wings === 'tandem') {
		parts.push(
			...foil(
				[
					[0, 0.18, 0.52, 0, 0.061],
					[0.55, 0.12, 0.39, 0.019, 0.037],
					[1, 0.073, 0.24, 0.036, 0.019]
				],
				body,
				spread * 0.46,
				plan.detail
			).parts
		);
	}
	return parts;
}
